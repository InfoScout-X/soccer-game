// Striker's Cup — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The pitch itself, inside the crowd stands. */
export const PITCH = { left: 96, top: 96, right: 1184, bottom: 624 };
export const GOAL = { halfHeight: 72, depth: 26 };
export const CENTER = { x: 640, y: 360 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A full match lasts two minutes of playing time. */
export const MATCH_SECONDS = 120;

/** Seconds the GOAL! banner and confetti run before the next kick-off. */
export const CELEBRATION_SECONDS = 2.6;

export const PLAYER = {
  radius: 13,
  walkSpeed: 255,
  sprintSpeed: 355,
  /** Pixels per second the ball carrier is slowed while dribbling. */
  dribbleSpeed: 225,
  /** Stamina 0..100: sprint drains, everything else regens. */
  staminaMax: 100,
  sprintDrain: 34,
  staminaRegen: 16,
  tackleRange: 34,
  tackleCooldown: 0.9,
  tackleLunge: 420,
};

export const BALL = {
  radius: 9,
  /** Rolling friction: velocity kept each second. */
  friction: 0.42,
  /** Extra drag while the ball is in the air. */
  airFriction: 0.12,
  maxSpeed: 900,
  passSpeed: 560,
  shootSpeed: 820,
  /** How high a shot climbs (px of visual height) and how fast it falls back. */
  shotRise: 46,
  gravity: 170,
  /** Distance at which a player can take the ball under control. */
  controlRadius: 26,
  /** Distance at which an opponent can poke the ball loose. */
  stealRadius: 40,
};

export const AI = {
  /** How often each AI player re-picks what it is doing, in seconds. */
  rethinkInterval: 0.35,
  /** Opponent steal attempts per second while in range of the carrier. */
  stealRate: 1.8,
  /** AI shot: shoot when this close to the goal (px) with a clear-ish lane. */
  shootRange: 260,
  /** AI pass: pass when a presser gets this close (px). */
  pressPassRange: 55,
  goalkeeperLine: 26,
};

export const TEAMS = {
  blue: {
    key: 'blue',
    name: 'Azure FC',
    short: 'AZU',
    kit: '#2563eb',
    kitTrim: '#ffffff',
    skin: '#f2c89b',
    attacksRight: true,
  },
  red: {
    key: 'red',
    name: 'Crimson FC',
    short: 'CRI',
    kit: '#dc2626',
    kitTrim: '#ffffff',
    skin: '#8a5a3b',
    attacksRight: false,
  },
};

export const PALETTE = {
  backdrop: '#0c1f14',
  stand: '#12291b',
  crowdA: '#e8b4b8',
  crowdB: '#a7c4e8',
  crowdC: '#f2d38a',
  crowdD: '#b8e6c3',
  grassA: '#2f9e44',
  grassB: '#2b9440',
  line: 'rgba(255,255,255,0.92)',
  lineSoft: 'rgba(255,255,255,0.55)',
  net: 'rgba(255,255,255,0.85)',
  post: '#f8fafc',
  panel: 'rgba(8, 20, 13, 0.88)',
  panelEdge: 'rgba(255,255,255,0.18)',
  text: '#f8fafc',
  muted: '#cbd5e1',
  gold: '#fbbf24',
  controlRing: '#fde047',
  ball: '#f8fafc',
  ballShadow: 'rgba(0,0,0,0.35)',
  banner: '#f59e0b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const DISPLAY_FONT = '"Arial Black", "Archivo Black", system-ui, sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'strikers-cup.best';
