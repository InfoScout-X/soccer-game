// The ball: how it rolls, bounces, rises on a shot, crosses the line, and
// how a player takes it, passes it and shoots it. Nothing here knows about
// screens or input — only positions, velocities and the pitch.

import { BALL, CENTER, GOAL, PITCH, STEP } from './config.js';

export function createBall() {
  return {
    x: CENTER.x,
    y: CENTER.y,
    vx: 0,
    vy: 0,
    /** Visual height above the grass, for shots that rise. */
    z: 0,
    vz: 0,
    owner: null,
    /** Seconds since the ball was last kicked (a fresh kick cannot be re-taken instantly). */
    freeTimer: 0,
    /** The player who last kicked it: only they are kept off it while freeTimer runs. */
    lastTouchPlayer: null,
  };
}

export function resetBall(ball) {
  ball.x = CENTER.x;
  ball.y = CENTER.y;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.freeTimer = 0;
  ball.lastTouchPlayer = null;
}

function clampSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
}

/**
 * Move the ball one step. Returns 'blue' or 'red' when it crosses that
 * team's goal line inside the mouth, otherwise null. A ball in the air
 * (z > 0) can still cross the line — a rising shot counts.
 */
export function stepBall(ball) {
  ball.freeTimer = Math.max(0, ball.freeTimer - STEP);
  if (ball.owner) return null;

  ball.x += ball.vx * STEP;
  ball.y += ball.vy * STEP;

  // Height: a shot climbs, gravity pulls it back to the grass.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * STEP;
    ball.vz -= BALL.gravity * STEP;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  const drag = Math.pow(ball.z > 0 ? BALL.airFriction : BALL.friction, STEP);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  clampSpeed(ball);

  const inMouth = Math.abs(ball.y - CENTER.y) <= GOAL.halfHeight;
  if (ball.x - BALL.radius <= PITCH.left) {
    if (inMouth && ball.z < 30) return 'red'; // red attacks left: the left goal is theirs to score in
    ball.x = PITCH.left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x + BALL.radius >= PITCH.right) {
    if (inMouth && ball.z < 30) return 'blue';
    ball.x = PITCH.right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y - BALL.radius <= PITCH.top) {
    ball.y = PITCH.top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y + BALL.radius >= PITCH.bottom) {
    ball.y = PITCH.bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  return null;
}

/**
 * A player close enough to a loose ball takes it. Returns true on a take.
 * A just-kicked ball (freeTimer) cannot be re-taken by the kicker themself
 * for a beat, so a pass travels instead of sticking to the passer.
 */
export function tryTakeBall(ball, player) {
  if (ball.owner) return false;
  if (ball.freeTimer > 0 && ball.lastTouchPlayer === player) return false;
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  if (Math.hypot(dx, dy) > BALL.controlRadius + BALL.radius) return false;
  if (ball.z > 26) return false;
  ball.owner = player;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  player.hasBall = true;
  player.holdTimer = 0;
  player.pressureTimer = 0;
  return true;
}

/** The owner dribbles: the ball rides a step ahead of the player's facing. */
export function dribbleBall(ball, player) {
  ball.x = player.x + player.faceX * 16;
  ball.y = player.y + player.faceY * 16;
  ball.z = 0;
}

/** Kick the ball loose from its owner toward a point, at a speed. */
export function kickBall(ball, fromX, fromY, toX, toY, speed, rise = 0) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const length = Math.hypot(dx, dy) || 1;
  ball.lastTouchPlayer = ball.owner;
  ball.owner.hasBall = false;
  ball.owner = null;
  ball.vx = (dx / length) * speed;
  ball.vy = (dy / length) * speed;
  ball.z = 0;
  ball.vz = rise;
  ball.freeTimer = 0.22;
  clampSpeed(ball);
}

/** Knock the ball loose without an owner — a tackle or a steal. */
export function looseBall(ball, fromX, fromY, angle, speed) {
  if (ball.owner) ball.lastTouchPlayer = ball.owner;
  if (ball.owner) ball.owner.hasBall = false;
  ball.owner = null;
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.freeTimer = 0.3;
}
