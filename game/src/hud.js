// The heads-up display: score, distance, lives, zone, corn and the dash meter, drawn
// as one top bar over the game. It reads the world's state and nothing else, so the
// screenshot scenes get the same HUD a player sees.

import { FIELD, FONT, FONT_DISPLAY, LIVES, PALETTE, TURKEY, ZONE_NAMES, ZONE_TOTAL_CORN } from './config.js';

function drawHeart(ctx, x, y, filled, size) {
  ctx.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.35);
  ctx.bezierCurveTo(x - size * 0.55, y - size * 0.25, x - size * 0.2, y - size * 0.6, x, y - size * 0.15);
  ctx.bezierCurveTo(x + size * 0.2, y - size * 0.6, x + size * 0.55, y - size * 0.25, x, y + size * 0.35);
  ctx.fill();
}

function drawCornIcon(ctx, x, y) {
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(x, y, 6, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 6);
  ctx.quadraticCurveTo(x - 8, y + 14, x - 2, y + 13);
  ctx.lineTo(x, y + 5);
  ctx.closePath();
  ctx.fill();
}

export function drawHud(ctx, state, muted) {
  const barH = 52;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, barH);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, barH - 2, FIELD.width, 2);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Score, big and first — the number the player is running for.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 24px ${FONT_DISPLAY}`;
  ctx.fillText(`SCORE ${state.score}`, 18, 34);

  // Distance run, in metres.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `19px ${FONT}`;
  ctx.fillText(`${Math.floor(state.turkey.distanceMetres)} m`, 210, 33);

  // Lives as hearts.
  for (let i = 0; i < LIVES; i += 1) {
    drawHeart(ctx, 330 + i * 30, 26, i < state.lives, 26);
  }

  // Zone name, centred.
  ctx.fillStyle = PALETTE.hayLight;
  ctx.font = `bold 22px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${state.zoneIndex + 1} · ${ZONE_NAMES[state.zoneIndex].toUpperCase()}`, 640, 34);

  // Corn collected, right of centre.
  ctx.textAlign = 'left';
  drawCornIcon(ctx, 800, 24);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(`${state.cornCollected} / ${ZONE_TOTAL_CORN}`, 812, 32);

  // Dash meter: green when ready, filling while it cools down.
  const ready = state.turkey.dashCooldown <= 0;
  const fill = ready ? 1 : 1 - state.turkey.dashCooldown / TURKEY.dashCooldown;
  ctx.fillStyle = 'rgba(245, 234, 208, 0.25)';
  ctx.fillRect(950, 18, 110, 14);
  ctx.fillStyle = ready ? PALETTE.dashReady : PALETTE.dashCool;
  ctx.fillRect(950, 18, 110 * fill, 14);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(ready ? 'DASH READY' : 'DASH…', 1070, 31);

  // Heat warning, when the oven is cooking the turkey.
  if (state.turkey.heat > 0.05) {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`TOO HOT ${Math.round(state.turkey.heat * 100)}%`, 1262, 33);
    ctx.textAlign = 'left';
  } else if (muted) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('MUTED', 1262, 33);
    ctx.textAlign = 'left';
  }

  // "Hidden" whisper, while the turkey is tucked in a haystack.
  if (state.turkey.hidden) {
    ctx.fillStyle = PALETTE.hayLight;
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN IN THE HAY', 640, 84);
    ctx.textAlign = 'left';
  }
}
