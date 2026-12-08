// Everything on screen, drawn on one canvas: the stands and crowd, the
// striped pitch with its markings, both goals, the two teams, the ball
// (with its shadow and the lift of a rising shot), the scoreboard and clock,
// and the title, pause, goal and full-time screens.

import {
  CENTER,
  DISPLAY_FONT,
  FIELD,
  FONT,
  GOAL,
  PALETTE,
  PITCH,
} from './config.js';
import { SCREEN_CELEBRATION, SCREEN_FULLTIME, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, clockText, possession } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let crowdDots = [];
  let time = 0;

  function seedCrowd(random) {
    crowdDots = [];
    for (let i = 0; i < 900; i++) {
      // Dots fill the stands ring around the pitch, not the pitch itself.
      const side = Math.floor(random.next() * 4);
      let x;
      let y;
      if (side === 0) {
        x = random.range(8, FIELD.width - 8);
        y = random.range(10, PITCH.top - 14);
      } else if (side === 1) {
        x = random.range(8, FIELD.width - 8);
        y = random.range(PITCH.bottom + 14, FIELD.height - 10);
      } else if (side === 2) {
        x = random.range(10, PITCH.left - 14);
        y = random.range(PITCH.top, PITCH.bottom);
      } else {
        x = random.range(PITCH.right + 14, FIELD.width - 10);
        y = random.range(PITCH.top, PITCH.bottom);
      }
      crowdDots.push({
        x,
        y,
        color: random.pick([PALETTE.crowdA, PALETTE.crowdB, PALETTE.crowdC, PALETTE.crowdD]),
        phase: random.range(0, Math.PI * 2),
        size: random.range(2.2, 3.6),
      });
    }
  }

  function drawCrowd(state) {
    ctx.fillStyle = PALETTE.stand;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const excitement = 0.25 + state.crowd * 1.6;
    for (const dot of crowdDots) {
      const bounce = Math.abs(Math.sin(time * 2.2 + dot.phase)) * excitement * 3;
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y - bounce, dot.size, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stand boards.
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, PITCH.top - 12, FIELD.width, 6);
    ctx.fillRect(0, PITCH.bottom + 6, FIELD.width, 6);
    ctx.fillRect(PITCH.left - 12, PITCH.top, 6, PITCH.bottom - PITCH.top);
    ctx.fillRect(PITCH.right + 6, PITCH.top, 6, PITCH.bottom - PITCH.top);
  }

  function drawPitch() {
    // Mowing stripes.
    const stripes = 12;
    const stripeWidth = (PITCH.right - PITCH.left) / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
      ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.bottom - PITCH.top);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(CENTER.x, PITCH.top);
    ctx.lineTo(CENTER.x, PITCH.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const side of [-1, 1]) {
      const boxX = side === -1 ? PITCH.left : PITCH.right - 150;
      ctx.strokeRect(boxX, CENTER.y - 130, 150, 260);
      const sixX = side === -1 ? PITCH.left : PITCH.right - 62;
      ctx.strokeRect(sixX, CENTER.y - 72, 62, 144);
      // Penalty spot.
      ctx.beginPath();
      ctx.arc(side === -1 ? PITCH.left + 104 : PITCH.right - 104, CENTER.y, 4, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs.
      const cornerY = side === -1 ? PITCH.top : PITCH.bottom;
      ctx.beginPath();
      ctx.arc(PITCH.left, cornerY, 14, side === -1 ? 0 : Math.PI, side === -1 ? Math.PI / 2 : Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(PITCH.right, cornerY, 14, side === -1 ? Math.PI / 2 : Math.PI, side === -1 ? Math.PI : Math.PI * 1.5);
      ctx.stroke();
    }
  }

  function drawGoals() {
    for (const side of [-1, 1]) {
      const mouthX = side === -1 ? PITCH.left : PITCH.right;
      const netX = side === -1 ? mouthX - GOAL.depth : mouthX;
      // Net: a pale box behind the line with a mesh.
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(netX, CENTER.y - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
      ctx.strokeStyle = PALETTE.net;
      ctx.lineWidth = 1;
      for (let i = 0; i <= 6; i++) {
        const y = CENTER.y - GOAL.halfHeight + (i * GOAL.halfHeight * 2) / 6;
        ctx.beginPath();
        ctx.moveTo(netX, y);
        ctx.lineTo(netX + GOAL.depth, y);
        ctx.stroke();
      }
      for (let i = 0; i <= 3; i++) {
        const x = netX + (i * GOAL.depth) / 3;
        ctx.beginPath();
        ctx.moveTo(x, CENTER.y - GOAL.halfHeight);
        ctx.lineTo(x, CENTER.y + GOAL.halfHeight);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.fillStyle = PALETTE.post;
      ctx.fillRect(mouthX - 3, CENTER.y - GOAL.halfHeight - 4, 6, GOAL.halfHeight * 2 + 8);
    }
  }

  function drawPlayer(player, team, isControlled, isBallOwner) {
    const { x, y } = player;
    // Drop shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 10, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Control ring under the player's feet.
    if (isControlled) {
      ctx.strokeStyle = PALETTE.controlRing;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y + 10, 18, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Direction arrow.
      ctx.fillStyle = PALETTE.controlRing;
      ctx.beginPath();
      ctx.moveTo(x + player.faceX * 26, y + player.faceY * 26);
      ctx.lineTo(x + player.faceX * 18 - player.faceY * 6, y + player.faceY * 18 + player.faceX * 6);
      ctx.lineTo(x + player.faceX * 18 + player.faceY * 6, y + player.faceY * 18 - player.faceX * 6);
      ctx.closePath();
      ctx.fill();
    }
    // Body: kit circle with trim ring, head, number.
    ctx.fillStyle = team.kit;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.kitTrim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), x, y + 0.5);
    // Stamina bar, only for the controlled player and only when drained.
    if (isControlled && player.stamina < 99) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, x - 18, y - 26, 36, 6, 3);
      ctx.fill();
      ctx.fillStyle = player.stamina > 30 ? '#4ade80' : '#f87171';
      roundRect(ctx, x - 17, y - 25, 34 * (player.stamina / 100), 4, 2);
      ctx.fill();
    }
    // Tackle lunge flash.
    if (player.lungeTimer > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    void isBallOwner;
  }

  function drawBall(ball) {
    // Shadow stays on the grass; the ball lifts with z.
    const lift = ball.z;
    ctx.fillStyle = PALETTE.ballShadow;
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 6, 10 - Math.min(4, lift * 0.05), 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const scale = 1 + lift / 160;
    const bx = ball.x;
    const by = ball.y - lift;
    ctx.fillStyle = PALETTE.ball;
    ctx.beginPath();
    ctx.arc(bx, by, 9 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(bx, by, 3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - 5 * scale, by - 4 * scale, 1.6, 0, Math.PI * 2);
    ctx.arc(bx + 5 * scale, by + 3 * scale, 1.6, 0, Math.PI * 2);
    ctx.arc(bx + 2 * scale, by - 6 * scale, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawConfetti(state) {
    for (const piece of state.confetti) {
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.angle);
      ctx.globalAlpha = Math.max(0, Math.min(1, piece.life));
      ctx.fillStyle = piece.color;
      ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawScoreboard(state, muted) {
    const { blue, red } = state;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, CENTER.x - 210, 14, 420, 56, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = blue.kit;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(blue.short, CENTER.x - 168, 42);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${DISPLAY_FONT}`;
    ctx.fillText(`${state.score.blue}  –  ${state.score.red}`, CENTER.x, 42);
    ctx.fillStyle = red.kit;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(red.short, CENTER.x + 168, 42);
    void muted;
  }

  function drawClockAndHints(state) {
    // Clock chip, top centre under the scoreboard.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, CENTER.x - 52, 76, 104, 28, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(clockText(state), CENTER.x, 91);
    // Controls hint, bottom left.
    ctx.fillStyle = 'rgba(8,20,13,0.72)';
    roundRect(ctx, 12, FIELD.height - 34, 560, 24, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('WASD / arrows move · X or click pass · C shoot · Z tackle · Shift sprint · P pause · M mute', 22, FIELD.height - 21);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(6, 16, 10, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `64px ${DISPLAY_FONT}`;
    ctx.fillText("STRIKER'S CUP", CENTER.x, 218);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('Azure FC  vs  Crimson FC — 2-minute match, 5-a-side', CENTER.x, 268);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('Pass, press, sprint and shoot. First to the final whistle wins — goals decide everything.', CENTER.x, 302);
    // Controls card.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, CENTER.x - 300, 336, 600, 118, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText('Move  WASD / arrows      Pass  X or click      Shoot  C / Space', CENTER.x, 372);
    ctx.fillText('Tackle  Z      Sprint  Shift (stamina)      Pause  P      Mute  M', CENTER.x, 402);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText('You control the ringed Azure player — control switches to the Azure player nearest the ball.', CENTER.x, 432);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 26px ${DISPLAY_FONT}`;
    ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', CENTER.x, 512);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `15px ${FONT}`;
      ctx.fillText(`Best result so far: ${best}`, CENTER.x, 552);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('A tiny original arcade football game — no real clubs, no licensed anything.', CENTER.x, 690);
  }

  function drawPause() {
    ctx.fillStyle = 'rgba(6, 16, 10, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `48px ${DISPLAY_FONT}`;
    ctx.fillText('PAUSED', CENTER.x, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Press P or Enter to resume', CENTER.x, 380);
  }

  function drawCelebration(state) {
    const scorer = state.celebrationScorer === 'blue' ? state.blue : state.red;
    const pulse = 1 + Math.sin(time * 10) * 0.05;
    ctx.save();
    ctx.translate(CENTER.x, 300);
    ctx.scale(pulse, pulse);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, -230, -58, 460, 116, 16);
    ctx.fill();
    ctx.fillStyle = PALETTE.banner;
    ctx.font = `64px ${DISPLAY_FONT}`;
    ctx.fillText('GOAL!', 0, 6);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(`${scorer.name} — ${state.score.blue} : ${state.score.red}`, 0, 44);
    ctx.restore();
  }

  function drawFullTime(state, best) {
    ctx.fillStyle = 'rgba(6, 16, 10, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    const { blue, red } = state.score;
    const result = blue > red ? 'AZURE FC WIN!' : blue < red ? 'CRIMSON FC WIN!' : 'A DRAW!';
    ctx.fillStyle = blue > red ? '#60a5fa' : blue < red ? '#f87171' : PALETTE.gold;
    ctx.font = `56px ${DISPLAY_FONT}`;
    ctx.fillText('FULL TIME', CENTER.x, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(result, CENTER.x, 244);
    ctx.font = `bold 44px ${DISPLAY_FONT}`;
    ctx.fillText(`${state.blue.short}  ${blue}  –  ${red}  ${state.red.short}`, CENTER.x, 312);
    // Stats table.
    const poss = possession(state);
    const rows = [
      ['Shots', state.stats.shots.blue, state.stats.shots.red],
      ['Passes', state.stats.passes.blue, state.stats.passes.red],
      ['Tackles', state.stats.tackles.blue, state.stats.tackles.red],
      ['Possession', `${Math.round(poss.blue * 100)}%`, `${Math.round(poss.red * 100)}%`],
    ];
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, CENTER.x - 260, 350, 520, 30 + rows.length * 34, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.font = `bold 16px ${FONT}`;
    rows.forEach(([label, b, r], i) => {
      const y = 392 + i * 34;
      ctx.fillStyle = '#60a5fa';
      ctx.textAlign = 'right';
      ctx.fillText(String(b), CENTER.x - 90, y);
      ctx.fillStyle = PALETTE.muted;
      ctx.textAlign = 'center';
      ctx.fillText(label, CENTER.x, y);
      ctx.fillStyle = '#f87171';
      ctx.textAlign = 'left';
      ctx.fillText(String(r), CENTER.x + 90, y);
    });
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 22px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PRESS ENTER TO PLAY AGAIN', CENTER.x, 560);
    if (best) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `15px ${FONT}`;
      ctx.fillText(best, CENTER.x, 596);
    }
  }

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = FIELD.width * scale * (window.devicePixelRatio || 1);
    canvas.height = FIELD.height * scale * (window.devicePixelRatio || 1);
    canvas.style.width = `${FIELD.width * scale}px`;
    canvas.style.height = `${FIELD.height * scale}px`;
    ctx.setTransform((window.devicePixelRatio || 1) * scale, 0, 0, (window.devicePixelRatio || 1) * scale, 0, 0);
  }

  return {
    seedCrowd,
    resize: fitCanvas,
    draw(state, screen, best) {
      time += 1 / 60;
      fitCanvas();
      drawCrowd(state);
      drawPitch();
      drawGoals();
      // Players sorted so lower ones draw over higher ones.
      const players = [...state.blue.players, ...state.red.players].sort((a, b) => a.y - b.y);
      for (const player of players) {
        const team = player.team === 'blue' ? state.blue : state.red;
        drawPlayer(player, team, player === state.controlled && screen === SCREEN_PLAY, player === state.ball.owner);
      }
      drawBall(state.ball);
      drawConfetti(state);
      if (screen === SCREEN_TITLE) {
        drawTitle(state, best);
        return;
      }
      drawScoreboard(state);
      drawClockAndHints(state);
      if (screen === SCREEN_CELEBRATION) drawCelebration(state);
      if (screen === SCREEN_PAUSED) drawPause();
      if (screen === SCREEN_FULLTIME) drawFullTime(state, best);
    },
  };
}
