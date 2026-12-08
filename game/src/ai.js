// The brains for everyone the player is not controlling: teammates holding
// a shape and offering for a pass, opponents pressing the carrier and
// covering, and goalkeepers guarding their line. Each player re-picks a
// target a few times a second and then just runs at it.

import { AI, BALL, CENTER, GOAL, PITCH, PLAYER, STEP } from './config.js';
import { formationSpot } from './teams.js';
import { kickBall, looseBall } from './physics.js';

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The goal a team attacks: its centre, in pitch coordinates. */
export function attackGoal(team) {
  return team.attacksRight
    ? { x: PITCH.right, y: CENTER.y }
    : { x: PITCH.left, y: CENTER.y };
}

/** The goal a team defends. */
export function defendGoal(team) {
  return team.attacksRight
    ? { x: PITCH.left, y: CENTER.y }
    : { x: PITCH.right, y: CENTER.y };
}

function nearestTeammate(player, team, exclude) {
  let best = null;
  let bestDistance = Infinity;
  for (const mate of team.players) {
    if (mate === player || mate === exclude || mate.role === 'GK') continue;
    const d = distance(player, mate);
    if (d < bestDistance) {
      bestDistance = d;
      best = mate;
    }
  }
  return best;
}

/** Pick the best pass target: the most open teammate up the pitch. */
export function bestPassTarget(player, team, opponents, ball) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of team.players) {
    if (mate === player || mate.role === 'GK') continue;
    const forward = team.attacksRight ? mate.x - player.x : player.x - mate.x;
    const open = Math.min(...opponents.players.map((o) => distance(mate, o)));
    const score = forward * 0.6 + open * 1.4 - distance(player, mate) * 0.2;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/** An AI player with the ball: pass under pressure, shoot in range, else dribble upfield. */
export function aiWithBall(player, team, opponents, ball, random) {
  const goal = attackGoal(team);
  const goalDistance = distance(player, goal);
  const nearestPresser = Math.min(...opponents.players.map((o) => distance(player, o)));

  if (goalDistance < AI.shootRange && Math.abs(player.y - CENTER.y) < 200 && player.holdTimer > 0.35) {
    // Aim inside the posts, with error: not every shot is on target.
    const aimY = goal.y + random.range(-GOAL.halfHeight * 1.05, GOAL.halfHeight * 1.05);
    kickBall(ball, player.x, player.y, goal.x, aimY, BALL.shootSpeed, random.range(20, BALL.shotRise));
    return 'shoot';
  }
  // Pass only under real pressure, or after holding the ball too long —
  // otherwise a presser is never allowed to win a duel. Pressure needs a
  // beat to register, so a presser closing in can still steal the ball.
  if (nearestPresser < AI.pressPassRange) player.pressureTimer += STEP;
  else player.pressureTimer = 0;
  if ((nearestPresser < AI.pressPassRange && player.pressureTimer > 0.3) || player.holdTimer > 2.5) {
    const target = bestPassTarget(player, team, opponents, ball);
    if (target) {
      const leadX = target.x + target.vx * 0.35;
      const leadY = target.y + target.vy * 0.35;
      kickBall(ball, player.x, player.y, leadX, leadY, BALL.passSpeed);
      return 'pass';
    }
  }
  // Dribble toward the goal, veering away from the nearest opponent.
  const presser = opponents.players.reduce((a, b) => (distance(player, a) < distance(player, b) ? a : b));
  let dirX = goal.x - player.x;
  let dirY = goal.y - player.y;
  if (distance(player, presser) < 60) {
    dirX += (player.x - presser.x) * 1.5;
    dirY += (player.y - presser.y) * 1.5;
  }
  const length = Math.hypot(dirX, dirY) || 1;
  player.targetX = player.x + (dirX / length) * 60;
  player.targetY = player.y + (dirY / length) * 60;
  return 'dribble';
}

/** Where an AI player without the ball should run. */
export function aiTarget(player, team, opponents, ball, controlled) {
  const ownGoal = defendGoal(team);
  const ballOwner = ball.owner;
  const weHaveIt = ballOwner && ballOwner.team === team.key;

  if (player.role === 'GK') {
    // Shuffle along the line, tracking the ball; rush out only for a close loose ball.
    const t = Math.max(-1, Math.min(1, (ball.y - CENTER.y) / GOAL.halfHeight));
    const lineX = ownGoal.x + (team.attacksRight ? AI.goalkeeperLine : -AI.goalkeeperLine);
    player.targetX = lineX;
    player.targetY = CENTER.y + t * GOAL.halfHeight * 0.45;
    if (!ballOwner && distance(player, ball) < 130 && Math.abs(ball.x - ownGoal.x) < 200) {
      player.targetX = ball.x;
      player.targetY = ball.y;
    }
    return;
  }

  if (weHaveIt) {
    // Offer for a pass: push up the pitch, away from the carrier.
    const spot = formationSpot(team, player, ball.x);
    const forward = team.attacksRight ? 1 : -1;
    player.targetX = spot.x + forward * 70;
    player.targetY = spot.y + (player.y < CENTER.y ? -30 : 30) * 0.4;
    return;
  }

  if (ballOwner) {
    // They have it: the two nearest press, the rest fall back goal-side.
    const pressers = [...team.players]
      .filter((p) => p.role !== 'GK')
      .sort((a, b) => distance(a, ballOwner) - distance(b, ballOwner));
    if (pressers[0] === player || pressers[1] === player) {
      player.targetX = ballOwner.x;
      player.targetY = ballOwner.y;
      return;
    }
    const spot = formationSpot(team, player, ball.x);
    const goalSide = team.attacksRight ? -1 : 1;
    player.targetX = spot.x + goalSide * 40;
    player.targetY = spot.y;
    return;
  }

  // Loose ball: the nearest chases it, everyone else holds shape.
  const chaser = [...team.players]
    .filter((p) => p.role !== 'GK')
    .sort((a, b) => distance(a, ball) - distance(b, ball) - (a === controlled ? 200 : 0))[0];
  if (chaser === player) {
    player.targetX = ball.x + ball.vx * 0.2;
    player.targetY = ball.y + ball.vy * 0.2;
    return;
  }
  const spot = formationSpot(team, player, ball.x);
  player.targetX = spot.x;
  player.targetY = spot.y;
}

/** Steal attempts: an opponent tight on the carrier pokes the ball loose. */
export function aiSteal(player, ball, random, dt) {
  if (!ball.owner || ball.owner.team === player.team) return false;
  if (distance(player, ball.owner) > BALL.stealRadius + 6) return false;
  if (random.next() < AI.stealRate * dt) {
    const angle = Math.atan2(ball.y - player.y, ball.x - player.x) + random.range(-0.6, 0.6);
    looseBall(ball, player.x, player.y, angle, 300);
    return true;
  }
  return false;
}

/** Run a player toward its target at a speed, with a little separation. */
export function runPlayer(player, speed, dt, others) {
  const dx = player.targetX - player.x;
  const dy = player.targetY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 4) {
    const scale = Math.min(1, dist / 24);
    player.vx = (dx / dist) * speed * scale;
    player.vy = (dy / dist) * speed * scale;
  } else {
    player.vx = 0;
    player.vy = 0;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Gentle separation so players never stack on one spot.
  for (const other of others) {
    if (other === player) continue;
    const ox = player.x - other.x;
    const oy = player.y - other.y;
    const od = Math.hypot(ox, oy);
    if (od > 0.01 && od < PLAYER.radius * 2) {
      const push = (PLAYER.radius * 2 - od) / 2;
      player.x += (ox / od) * push;
      player.y += (oy / od) * push;
    }
  }

  player.x = Math.max(PITCH.left - 8, Math.min(PITCH.right + 8, player.x));
  player.y = Math.max(PITCH.top - 8, Math.min(PITCH.bottom + 8, player.y));
  if (Math.hypot(player.vx, player.vy) > 10) {
    player.faceX = player.vx / Math.hypot(player.vx, player.vy);
    player.faceY = player.vy / Math.hypot(player.vx, player.vy);
  }
}

export { nearestTeammate };
