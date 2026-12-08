// Screenshot staging: ?shot=start|play|end (with &seed=N) pushes the match
// into that scene using only the game's own rules, paints it, and sets
// window.__shotReady. Nothing here changes the rules — it only stages a
// state the game can reach by playing.

import { CENTER, GOAL, PITCH } from './config.js';
import {
  SCREEN_CELEBRATION,
  SCREEN_FULLTIME,
  SCREEN_PLAY,
  SCREEN_TITLE,
  startMatch,
} from './world.js';

function placeForPlay(world) {
  const { state } = world;
  startMatch(world);
  // A minute in, Azure ahead 1–0, ball at the feet of the controlled
  // forward near the red box, a red defender closing in.
  state.clock = 83;
  state.score = { blue: 1, red: 0 };
  const striker = state.blue.players[4];
  const midfielder = state.blue.players[3];
  const defender = state.red.players[1];
  striker.x = PITCH.right - 260;
  striker.y = CENTER.y - 40;
  midfielder.x = PITCH.right - 430;
  midfielder.y = CENTER.y + 90;
  defender.x = PITCH.right - 210;
  defender.y = CENTER.y + 30;
  state.red.players[4].x = PITCH.right - 380;
  state.red.players[4].y = CENTER.y - 110;
  state.ball.owner = striker;
  striker.hasBall = true;
  state.ball.x = striker.x + 16;
  state.ball.y = striker.y;
  state.controlled = striker;
  state.stats.passes.blue = 14;
  state.stats.passes.red = 11;
  state.stats.shots.blue = 5;
  state.stats.shots.red = 3;
  state.stats.possessionTicks.blue = 2600;
  state.stats.possessionTicks.red = 2100;
  state.crowd = 0.5;
}

function placeForEnd(world) {
  const { state } = world;
  startMatch(world);
  state.clock = 0;
  state.score = { blue: 2, red: 1 };
  state.stats.passes = { blue: 31, red: 27 };
  state.stats.shots = { blue: 9, red: 6 };
  state.stats.tackles = { blue: 7, red: 5 };
  state.stats.possessionTicks = { blue: 5400, red: 4200 };
  state.screen = SCREEN_FULLTIME;
}

function placeForGoal(world) {
  const { state } = world;
  startMatch(world);
  state.clock = 96;
  state.score = { blue: 1, red: 0 };
  state.screen = SCREEN_CELEBRATION;
  state.celebration = 1.8;
  state.celebrationScorer = 'blue';
  state.crowd = 1;
  state.message = 'GOAL! Azure FC scores!';
  // Scatter the confetti where the goal went in.
  for (let i = 0; i < 120; i++) {
    state.confetti.push({
      x: PITCH.right + state.random.range(-60, 20),
      y: CENTER.y + state.random.range(-GOAL.halfHeight, GOAL.halfHeight),
      vx: state.random.range(-260, 60),
      vy: state.random.range(-320, -40),
      size: state.random.range(4, 9),
      color: state.random.pick(['#fbbf24', '#f8fafc', '#38bdf8', '#f87171', '#4ade80']),
      spin: state.random.range(-6, 6),
      angle: state.random.range(0, Math.PI * 2),
      life: state.random.range(1.2, 2.4),
    });
  }
}

/** Stage a named scene on the world. Returns the screen to paint. */
export function stageShot(name, world) {
  if (name === 'play') {
    placeForPlay(world);
    return { screen: SCREEN_PLAY, best: '' };
  }
  if (name === 'end') {
    placeForEnd(world);
    return { screen: SCREEN_FULLTIME, best: 'Best result so far: Azure FC 2 – 1 Crimson FC' };
  }
  if (name === 'goal') {
    placeForGoal(world);
    return { screen: SCREEN_CELEBRATION, best: '' };
  }
  world.state.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE, best: '' };
}
