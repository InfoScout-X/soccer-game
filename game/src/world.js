// The match itself: screens, the clock, the score, kick-offs, goals, the
// player-controlled footballer (auto-switched to the nearest blue outfield
// player), stamina, tackling, and the stats the full-time screen shows.
// Physics lives in physics.js, brains in ai.js — this file only decides
// what happens next.

import {
  BALL,
  CELEBRATION_SECONDS,
  CENTER,
  GOAL,
  MATCH_SECONDS,
  PITCH,
  PLAYER,
  STEP,
} from './config.js';
import { createTeam } from './teams.js';
import { aiSteal, aiTarget, aiWithBall, attackGoal, runPlayer } from './ai.js';
import { createBall, dribbleBall, kickBall, looseBall, resetBall, stepBall, tryTakeBall } from './physics.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CELEBRATION = 'celebration';
export const SCREEN_FULLTIME = 'fulltime';

export const EVENT_GOAL = 1;
export const EVENT_KICKOFF = 2;
export const EVENT_FULLTIME = 4;
export const EVENT_TAKE = 8;

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function createWorld(random) {
  const blue = createTeam('blue', true);
  const red = createTeam('red', false);
  const ball = createBall();
  const state = {
    screen: SCREEN_TITLE,
    random,
    blue,
    red,
    ball,
    score: { blue: 0, red: 0 },
    clock: MATCH_SECONDS,
    celebration: 0,
    celebrationScorer: null,
    controlled: blue.players[4],
    stats: {
      passes: { blue: 0, red: 0 },
      shots: { blue: 0, red: 0 },
      tackles: { blue: 0, red: 0 },
      possessionTicks: { blue: 0, red: 0 },
    },
    crowd: 0,
    confetti: [],
    message: '',
    messageTimer: 0,
  };
  resetPositions(state, 'blue');
  return { state, random };
}

export function allPlayers(state) {
  return [...state.blue.players, ...state.red.players];
}

/** Line both teams up for a kick-off; `kickingOff` takes the ball at centre. */
export function resetPositions(state, kickingOff) {
  const { blue, red, ball } = state;
  for (const team of [blue, red]) {
    for (const player of team.players) {
      player.x = player.homeX;
      player.y = player.homeY;
      player.vx = 0;
      player.vy = 0;
      player.faceX = team.attacksRight ? 1 : -1;
      player.faceY = 0;
      player.stamina = 100;
      player.hasBall = false;
      player.tackleTimer = 0;
      player.lungeTimer = 0;
      player.holdTimer = 0;
      player.pressureTimer = 0;
    }
  }
  resetBall(ball);
  const kickoffTeam = kickingOff === 'red' ? red : blue;
  const striker = kickoffTeam.players[4];
  striker.x = CENTER.x - (kickoffTeam.attacksRight ? 30 : -30);
  striker.y = CENTER.y;
  const support = kickoffTeam.players[3];
  support.x = CENTER.x - (kickoffTeam.attacksRight ? 70 : -70);
  support.y = CENTER.y + 46;
  ball.owner = striker;
  ball.lastTouchPlayer = null;
  striker.hasBall = true;
  state.controlled = kickingOff === 'red' ? state.blue.players[4] : striker;
  state.ball.x = striker.x + striker.faceX * 16;
  state.ball.y = striker.y;
}

export function startMatch(world) {
  const { state } = world;
  state.score = { blue: 0, red: 0 };
  state.clock = MATCH_SECONDS;
  state.stats = {
    passes: { blue: 0, red: 0 },
    shots: { blue: 0, red: 0 },
    tackles: { blue: 0, red: 0 },
    possessionTicks: { blue: 0, red: 0 },
  };
  state.confetti = [];
  state.crowd = 0;
  state.celebration = 0;
  state.celebrationScorer = null;
  resetPositions(state, 'blue');
  state.screen = SCREEN_PLAY;
}

function switchControl(state) {
  // Control the nearest blue outfield player to the ball.
  const candidates = state.blue.players.filter((p) => p.role !== 'GK');
  let best = state.controlled;
  let bestDistance = Infinity;
  for (const player of candidates) {
    const d = distance(player, state.ball);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  state.controlled = best;
}

function spawnConfetti(state, scorer) {
  const goalX = scorer === 'blue' ? PITCH.right : PITCH.left;
  for (let i = 0; i < 160; i++) {
    state.confetti.push({
      x: goalX + state.random.range(-40, 40),
      y: CENTER.y + state.random.range(-GOAL.halfHeight, GOAL.halfHeight),
      vx: state.random.range(-260, 260) + (scorer === 'blue' ? -120 : 120),
      vy: state.random.range(-320, -40),
      size: state.random.range(4, 9),
      color: state.random.pick(['#fbbf24', '#f8fafc', '#38bdf8', '#f87171', '#4ade80']),
      spin: state.random.range(-6, 6),
      angle: state.random.range(0, Math.PI * 2),
      life: state.random.range(1.2, 2.4),
    });
  }
}

function onGoal(world, scoringTeam) {
  const { state } = world;
  state.score[scoringTeam] += 1;
  state.screen = SCREEN_CELEBRATION;
  state.celebration = CELEBRATION_SECONDS;
  state.celebrationScorer = scoringTeam;
  state.crowd = 1;
  state.message = scoringTeam === 'blue' ? 'GOAL! Azure FC scores!' : 'GOAL! Crimson FC scores!';
  state.messageTimer = CELEBRATION_SECONDS;
  spawnConfetti(state, scoringTeam);
  return EVENT_GOAL;
}

function stepConfetti(state, dt) {
  for (const piece of state.confetti) {
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.vy += 420 * dt;
    piece.angle += piece.spin * dt;
    piece.life -= dt;
  }
  state.confetti = state.confetti.filter((p) => p.life > 0 && p.y < 720);
}

function stepCrowd(state, dt) {
  const target = state.screen === SCREEN_CELEBRATION ? 1 : state.ball.owner ? 0.35 : 0.15;
  state.crowd += (target - state.crowd) * Math.min(1, dt * 2);
}

/** One fixed step of the match. `human` carries this frame's input. Returns event bits. */
export function stepWorld(world, human) {
  const { state } = world;
  const { ball } = state;
  let events = 0;

  if (state.screen === SCREEN_CELEBRATION) {
    state.celebration -= STEP;
    stepConfetti(state, STEP);
    stepCrowd(state, STEP);
    if (state.celebration <= 0) {
      const conceding = state.celebrationScorer === 'blue' ? 'red' : 'blue';
      resetPositions(state, conceding);
      state.screen = SCREEN_PLAY;
      events |= EVENT_KICKOFF;
    }
    return events;
  }
  if (state.screen !== SCREEN_PLAY) return events;

  // The clock only runs while the ball is in play.
  state.clock -= STEP;
  if (state.clock <= 0) {
    state.clock = 0;
    state.screen = SCREEN_FULLTIME;
    return events | EVENT_FULLTIME;
  }
  if (state.messageTimer > 0) state.messageTimer -= STEP;
  stepCrowd(state, STEP);
  stepConfetti(state, STEP);

  const players = allPlayers(state);
  const controlled = state.controlled;

  // --- The human's player -------------------------------------------------
  const move = human.direction;
  const sprinting = human.sprinting && controlled.stamina > 1 && move;
  if (move) {
    const speed = ball.owner === controlled
      ? PLAYER.dribbleSpeed
      : sprinting
        ? PLAYER.sprintSpeed
        : PLAYER.walkSpeed;
    controlled.vx = move.x * speed;
    controlled.vy = move.y * speed;
    controlled.x += controlled.vx * STEP;
    controlled.y += controlled.vy * STEP;
    controlled.faceX = move.x;
    controlled.faceY = move.y;
    controlled.x = Math.max(PITCH.left - 8, Math.min(PITCH.right + 8, controlled.x));
    controlled.y = Math.max(PITCH.top - 8, Math.min(PITCH.bottom + 8, controlled.y));
  } else {
    controlled.vx = 0;
    controlled.vy = 0;
  }
  controlled.stamina = Math.max(
    0,
    Math.min(PLAYER.staminaMax, controlled.stamina + (sprinting ? -PLAYER.sprintDrain : PLAYER.staminaRegen) * STEP),
  );
  controlled.tackleTimer = Math.max(0, controlled.tackleTimer - STEP);
  controlled.lungeTimer = Math.max(0, controlled.lungeTimer - STEP);

  if (human.tackle && controlled.tackleTimer <= 0 && ball.owner && ball.owner.team !== 'blue') {
    controlled.tackleTimer = PLAYER.tackleCooldown;
    controlled.lungeTimer = 0.22;
    const carrier = ball.owner;
    if (distance(controlled, carrier) < PLAYER.tackleRange + 18) {
      const angle = Math.atan2(carrier.y - controlled.y, carrier.x - controlled.x);
      looseBall(ball, controlled.x, controlled.y, angle + Math.PI / 2, 260);
      state.stats.tackles.blue += 1;
    }
  }
  if (controlled.lungeTimer > 0) {
    controlled.x += controlled.faceX * PLAYER.tackleLunge * STEP;
    controlled.y += controlled.faceY * PLAYER.tackleLunge * STEP;
  }

  // --- Human actions with the ball ----------------------------------------
  if (ball.owner === controlled) {
    if (human.pass) {
      const target = human.click
        ? null
        : bestPassTargetFor(state, controlled);
      if (human.click) {
        kickBall(ball, controlled.x, controlled.y, human.click.x, human.click.y, BALL.passSpeed);
        state.stats.passes.blue += 1;
      } else if (target) {
        kickBall(ball, controlled.x, controlled.y, target.x + target.vx * 0.3, target.y + target.vy * 0.3, BALL.passSpeed);
        state.stats.passes.blue += 1;
      }
    } else if (human.shoot) {
      const goal = attackGoal(state.blue);
      const aimY = goal.y + (human.click ? (human.click.y - goal.y) * 0.4 : state.random.range(-40, 40));
      kickBall(ball, controlled.x, controlled.y, goal.x, aimY, BALL.shootSpeed, state.random.range(24, BALL.shotRise));
      state.stats.shots.blue += 1;
    }
  }

  // --- AI ------------------------------------------------------------------
  for (const player of players) {
    if (player === controlled) continue;
    player.rethinkTimer -= STEP;
    player.tackleTimer = Math.max(0, player.tackleTimer - STEP);
    const team = player.team === 'blue' ? state.blue : state.red;
    const opponents = player.team === 'blue' ? state.red : state.blue;
    if (ball.owner === player) {
      const action = aiWithBall(player, team, opponents, ball, state.random);
      if (action === 'pass') state.stats.passes[player.team] += 1;
      if (action === 'shoot') state.stats.shots[player.team] += 1;
      if (action === 'dribble') runPlayer(player, PLAYER.dribbleSpeed, STEP, players);
    } else {
      if (player.rethinkTimer <= 0) {
        aiTarget(player, team, opponents, ball, controlled);
        player.rethinkTimer = 0.3 + state.random.next() * 0.2;
      }
      const speed = player.role === 'GK' ? PLAYER.walkSpeed * 0.8 : PLAYER.walkSpeed;
      runPlayer(player, speed, STEP, players);
      if (aiSteal(player, ball, state.random, STEP)) {
        state.stats.tackles[player.team] += 1;
      }
    }
    player.stamina = Math.max(0, Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegen * STEP));
  }

  // --- The ball -------------------------------------------------------------
  if (ball.owner) {
    dribbleBall(ball, ball.owner);
    ball.owner.holdTimer += STEP;
    state.stats.possessionTicks[ball.owner.team] += 1;
  } else {
    const scorer = stepBall(ball);
    if (scorer) return events | onGoal(world, scorer);
    // Goalkeeper save: a fast ball toward the goal, inside the keeper's
    // reach, is parried away instead of flying in — but not every time:
    // a well-placed shot beats the keeper.
    for (const team of [state.blue, state.red]) {
      const keeper = team.players[0];
      const goalX = team.attacksRight ? PITCH.left : PITCH.right;
      const towardGoal = team.attacksRight ? ball.vx < -120 : ball.vx > 120;
      if (
        towardGoal &&
        Math.abs(ball.x - goalX) < 110 &&
        distance(keeper, ball) < 44 &&
        ball.z < 40 &&
        state.random.next() < 0.55
      ) {
        const angle = Math.atan2(ball.y - keeper.y, ball.x - keeper.x) + (ball.y < CENTER.y ? -0.9 : 0.9);
        looseBall(ball, keeper.x, keeper.y, angle, 420);
        keeper.flash = 0.4;
        break;
      }
    }
    for (const player of players) {
      if (tryTakeBall(ball, player)) {
        events |= EVENT_TAKE;
        if (player.team === 'blue') switchControl(state);
        break;
      }
    }
  }

  // A loose ball rolling to a stop near a player still gets picked up next step.
  return events;
}

/** Best pass target for the human: the most open teammate ahead of the ball. */
function bestPassTargetFor(state, player) {
  const team = state.blue;
  const opponents = state.red;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of team.players) {
    if (mate === player || mate.role === 'GK') continue;
    const forward = mate.x - player.x;
    const open = Math.min(...opponents.players.map((o) => distance(mate, o)));
    const score = forward * 0.7 + open * 1.3 - distance(player, mate) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/** Possession share, 0..1 per team, from ticks counted while a team owned the ball. */
export function possession(state) {
  const total = state.stats.possessionTicks.blue + state.stats.possessionTicks.red;
  if (total === 0) return { blue: 0.5, red: 0.5 };
  return {
    blue: state.stats.possessionTicks.blue / total,
    red: state.stats.possessionTicks.red / total,
  };
}

/** Clock as M:SS. */
export function clockText(state) {
  const seconds = Math.max(0, Math.ceil(state.clock));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
