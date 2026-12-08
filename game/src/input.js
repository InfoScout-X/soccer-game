// Keyboard and mouse, read once a frame. The game is played with both:
// WASD / arrows move, X or click passes, C or Space shoots, Z tackles,
// Shift sprints, P pauses, M mutes, Enter starts.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_PASS = 4;
export const ACTION_SHOOT = 8;
export const ACTION_TACKLE = 16;
export const ACTION_SPRINT = 32;
export const ACTION_MUTE = 64;

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  ' ': ACTION_CONFIRM,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  x: ACTION_PASS,
  X: ACTION_PASS,
  c: ACTION_SHOOT,
  C: ACTION_SHOOT,
  z: ACTION_TACKLE,
  Z: ACTION_TACKLE,
  m: ACTION_MUTE,
  M: ACTION_MUTE,
};

const MOVE_KEYS = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  W: [0, -1],
  S: [0, 1],
  A: [-1, 0],
  D: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let click = null;

  function onKeyDown(event) {
    if (event.repeat) return;
    if (MOVE_KEYS[event.key] || KEY_ACTIONS[event.key] || event.key === 'Shift') {
      event.preventDefault();
    }
    held.add(event.key);
    if (event.key === 'Shift') queued |= ACTION_SPRINT;
    const action = KEY_ACTIONS[event.key];
    if (action) queued |= action;
    // Space doubles as shoot while playing; confirm only handles menus.
    if (event.key === ' ') queued |= ACTION_SHOOT;
  }

  function onKeyUp(event) {
    held.delete(event.key);
    if (event.key === 'Shift') queued &= ~ACTION_SPRINT;
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
    queued |= ACTION_PASS;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    /** Unit movement vector from the keys currently held, or null. */
    direction() {
      let x = 0;
      let y = 0;
      for (const key of held) {
        const move = MOVE_KEYS[key];
        if (move) {
          x += move[0];
          y += move[1];
        }
      }
      if (x === 0 && y === 0) return null;
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length };
    },
    sprinting() {
      return held.has('Shift');
    },
    /** One-shot actions pressed since the last read; reading clears them. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** The last mouse click in logical pitch coordinates, or null. */
    takeClick() {
      const point = click;
      click = null;
      return point;
    },
    /** Where the pointer is now, in logical pitch coordinates. */
    pointer(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * 1280,
        y: ((event.clientY - rect.top) / rect.height) * 720,
      };
    },
  };
}
