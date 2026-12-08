// The two teams: five players each (a goalkeeper, two defenders, a
// midfielder and a forward) and the formation spots they drift back to.
// Blue attacks right, red attacks left; the formation mirrors per team.

import { CENTER, PITCH, TEAMS } from './config.js';

/** Formation spots as fractions across the pitch, from the team's own goal. */
const FORMATION = [
  { role: 'GK', x: 0.03, y: 0.5, number: 1 },
  { role: 'DF', x: 0.24, y: 0.28, number: 2 },
  { role: 'DF', x: 0.24, y: 0.72, number: 3 },
  { role: 'MF', x: 0.48, y: 0.5, number: 8 },
  { role: 'FW', x: 0.7, y: 0.5, number: 9 },
];

function spotFor(team, formation, ballX) {
  const width = PITCH.right - PITCH.left;
  const height = PITCH.bottom - PITCH.top;
  // The whole shape leans toward the ball: attacking when the ball is up
  // the pitch, compact when it is back. Goalkeepers stay home.
  const lean = formation.role === 'GK' ? 0 : (ballX - CENTER.x) / width;
  const across = formation.role === 'GK' ? formation.x : formation.x + lean * 0.22;
  const x = team.attacksRight
    ? PITCH.left + across * width
    : PITCH.right - across * width;
  return { x, y: PITCH.top + formation.y * height };
}

export function createTeam(teamKey, isPlayerTeam) {
  const team = TEAMS[teamKey];
  return {
    ...team,
    isPlayerTeam,
    players: FORMATION.map((formation) => {
      const spot = spotFor(team, formation, CENTER.x);
      return {
        team: teamKey,
        role: formation.role,
        number: formation.number,
        x: spot.x,
        y: spot.y,
        homeX: spot.x,
        homeY: spot.y,
        vx: 0,
        vy: 0,
        faceX: team.attacksRight ? 1 : -1,
        faceY: 0,
        stamina: 100,
        tackleTimer: 0,
        lungeTimer: 0,
        holdTimer: 0,
        pressureTimer: 0,
        rethinkTimer: 0,
        targetX: spot.x,
        targetY: spot.y,
        hasBall: false,
        flash: 0,
      };
    }),
  };
}

/** Where this player should stand right now, given the ball. */
export function formationSpot(team, player, ballX) {
  const formation = FORMATION.find((f) => f.role === player.role && f.number === player.number);
  return spotFor(team, formation, ballX);
}
