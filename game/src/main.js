// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between five screens:
// title, play, paused, celebration and full time.
//
// ?seed=N fixes the match's randomness. ?shot=start|play|end|goal (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
// window.__probe() reports the live state for automated play-testing.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_FULLTIME, EVENT_GOAL, EVENT_KICKOFF, SCREEN_CELEBRATION, SCREEN_FULLTIME, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, startMatch, stepWorld } from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_MUTE,
  ACTION_PASS,
  ACTION_PAUSE,
  ACTION_SHOOT,
  ACTION_TACKLE,
  createInput,
} from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
renderer.seedCrowd(createRandom(seed + 7));

function readBest() {
  try {
    return window.localStorage.getItem(BEST_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, value);
  } catch {
    // Storage can be off (private windows): the best result then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each goal.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    startMatch(world);
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.whistle(1);
    announce('Kick-off. Azure FC against Crimson FC, two minutes.');
  }

  function endGame() {
    screen = SCREEN_FULLTIME;
    const { blue, red } = world.state.score;
    const result = `Azure FC ${blue} – ${red} Crimson FC`;
    if (blue > red) saveBest(`Best result so far: ${result}`);
    best = readBest();
    audio.whistle(3);
    announce(`Full time. ${result}. Press Enter to play again.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_FULLTIME)) {
      startGame();
      return { pass: false, shoot: false, tackle: false, click: null };
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return { pass: false, shoot: false, tackle: false, click: null };
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return { pass: false, shoot: false, tackle: false, click: null };
    }
    if (click && (screen === SCREEN_TITLE || screen === SCREEN_FULLTIME)) {
      startGame();
      return { pass: false, shoot: false, tackle: false, click: null };
    }
    return {
      pass: Boolean(actions & ACTION_PASS),
      shoot: Boolean(actions & ACTION_SHOOT),
      tackle: Boolean(actions & ACTION_TACKLE),
      click,
    };
  }

  function step(human) {
    if (screen !== SCREEN_PLAY && world.state.screen !== SCREEN_CELEBRATION) return;
    const events = stepWorld(world, human);
    if (events & EVENT_GOAL) {
      screen = SCREEN_CELEBRATION;
      audio.cheer();
      audio.goalHorn();
      announce(world.state.message);
    }
    if (events & EVENT_KICKOFF) screen = SCREEN_PLAY;
    if (events & EVENT_FULLTIME) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const human = handleActions();
    if (screen === SCREEN_PLAY || world.state.screen === SCREEN_CELEBRATION) {
      human.direction = input.direction();
      human.sprinting = input.sprinting();
      while (accumulator >= STEP) {
        step(human);
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY && world.state.screen !== SCREEN_CELEBRATION) {
          accumulator = 0;
          break;
        }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // A probe for automated play-testing: the live state, as plain data.
  window.__probe = () => {
    const s = world.state;
    return {
      screen,
      score: { ...s.score },
      clock: Math.round(s.clock * 10) / 10,
      ball: { x: Math.round(s.ball.x), y: Math.round(s.ball.y), owner: s.ball.owner ? `${s.ball.owner.team}#${s.ball.owner.number}` : null },
      controlled: `blue#${s.controlled.number}`,
      players: [...s.blue.players, ...s.red.players].map((p) => ({
        team: p.team,
        number: p.number,
        x: Math.round(p.x),
        y: Math.round(p.y),
      })),
      stats: JSON.parse(JSON.stringify(s.stats)),
    };
  };

  announce("Striker's Cup. Press Enter or click to kick off.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
