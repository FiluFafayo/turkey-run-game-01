// Every pixel of Cranberry Hollow, drawn in code: the dusk farm, the barn, the kitchen,
// Giblet the turkey, the farmers and their vision cones, the ovens, the knives, the corn
// and the haystacks, plus the title, pause and end screens. No image is ever loaded.

import { CORN, FARMER, FIELD, FONT, FONT_DISPLAY, GAME_SUBTITLE, GAME_TITLE, OVEN, PALETTE, ZONE_NAMES } from './config.js';
import { clamp } from './util.js';
import { FARMER_CHASE, FARMER_PATROL, FARMER_SEARCH, FARMER_SUSPICIOUS } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function drawGround(ctx, zone, time) {
  const ground = zone.ground;
  const base = ground === 'farm' ? PALETTE.groundFarm : ground === 'barn' ? PALETTE.groundBarn : PALETTE.groundKitchen;
  const dark = ground === 'farm' ? PALETTE.groundFarmDark : ground === 'barn' ? PALETTE.groundBarnDark : PALETTE.groundKitchenDark;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  if (ground === 'farm') {
    // Dry autumn grass: wide mown stripes and scattered tufts.
    ctx.fillStyle = dark;
    for (let i = 0; i < 9; i += 1) {
      if (i % 2 === 0) ctx.fillRect(0, i * 80, FIELD.width, 40);
    }
    ctx.strokeStyle = PALETTE.grassTuft;
    ctx.lineWidth = 2;
    for (const tuft of zone.deco) {
      const sway = Math.sin(time * 1.2 + tuft.x * 0.05) * 2;
      ctx.beginPath();
      ctx.moveTo(tuft.x, tuft.y);
      ctx.lineTo(tuft.x - 4 * tuft.s + sway, tuft.y - 9 * tuft.s);
      ctx.moveTo(tuft.x + 3, tuft.y);
      ctx.lineTo(tuft.x + 4 * tuft.s + sway, tuft.y - 11 * tuft.s);
      ctx.stroke();
    }
  } else if (ground === 'barn') {
    // Old barn boards running across the floor.
    ctx.fillStyle = dark;
    for (let y = 0; y < FIELD.height; y += 72) ctx.fillRect(0, y, FIELD.width, 5);
    ctx.strokeStyle = PALETTE.plank;
    ctx.lineWidth = 1;
    for (let y = 72; y < FIELD.height; y += 72) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    for (const tuft of zone.deco) ellipse(ctx, tuft.x, tuft.y, 14 * tuft.s, 5 * tuft.s), ctx.fill();
  } else {
    // Kitchen checker tiles, warm and worn.
    ctx.fillStyle = PALETTE.tile;
    const size = 90;
    for (let y = 0; y < FIELD.height; y += size) {
      for (let x = 0; x < FIELD.width; x += size) {
        if (((x + y) / size) % 2 === 0) ctx.fillRect(x, y, size, size);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < FIELD.height; y += size) ctx.fillRect(0, y, FIELD.width, 2);
    for (let x = 0; x < FIELD.width; x += size) ctx.fillRect(x, 0, 2, FIELD.height);
  }
}

function drawObstacle(ctx, obstacle) {
  const { x, y, w, h } = obstacle;
  if (obstacle.kind === 'bale') {
    ctx.fillStyle = PALETTE.hayDark;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.hay;
    roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 8, y + (h / 4) * i);
      ctx.lineTo(x + w - 8, y + (h / 4) * i);
      ctx.stroke();
    }
  } else if (obstacle.kind === 'pond') {
    ctx.fillStyle = '#3a6b8a';
    ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
    ctx.fill();
    ctx.fillStyle = '#5a8aa8';
    ellipse(ctx, x + w / 2 - 14, y + h / 2 - 10, w / 4, h / 4);
    ctx.fill();
    ctx.strokeStyle = '#7aa8c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 8, h / 2 - 8, 0, 0.4, 2.2);
    ctx.stroke();
  } else if (obstacle.kind === 'cart') {
    ctx.fillStyle = PALETTE.fence;
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.fenceTop;
    roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 6);
    ctx.fill();
    ctx.fillStyle = '#2a1a0c';
    ellipse(ctx, x + 22, y + h - 6, 12, 12);
    ctx.fill();
    ellipse(ctx, x + w - 22, y + h - 6, 12, 12);
    ctx.fill();
  } else if (obstacle.kind === 'stall') {
    ctx.fillStyle = PALETTE.plank;
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = '#4a3520';
    ctx.lineWidth = 2;
    for (let i = 1; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x, y + (h / 5) * i);
      ctx.lineTo(x + w, y + (h / 5) * i);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.hay;
    ellipse(ctx, x + w / 2, y + 14, w / 3, 8);
    ctx.fill();
  } else if (obstacle.kind === 'counter') {
    ctx.fillStyle = '#6e4a2e';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#a3805c';
    roundRect(ctx, x + 4, y + 4, w - 8, 18, 6);
    ctx.fill();
    // Pots, plates and a pumpkin waiting to be carved.
    ctx.fillStyle = '#c9a227';
    ellipse(ctx, x + 40, y + 34, 16, 10);
    ctx.fill();
    ctx.fillStyle = '#e07b39';
    ellipse(ctx, x + w - 50, y + 40, 20, 15);
    ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    ellipse(ctx, x + w / 2, y + 36, 22, 7);
    ctx.fill();
  } else if (obstacle.kind === 'table') {
    ctx.fillStyle = '#5a3a1a';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.fillStyle = '#7d5c38';
    roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 8);
    ctx.fill();
    // The Thanksgiving table, set and waiting — for someone else.
    ctx.fillStyle = '#e8e0d0';
    for (let i = 0; i < 4; i += 1) ellipse(ctx, x + 50 + i * 74, y + h / 2, 24, 9), ctx.fill();
    ctx.fillStyle = '#d43d2a';
    ellipse(ctx, x + w / 2, y + h / 2 - 4, 26, 14);
    ctx.fill();
  }
}

function drawExit(ctx, exit, zoneIndex, time) {
  const pulse = 0.5 + Math.sin(time * 3) * 0.5;
  ctx.fillStyle = `rgba(201, 162, 39, ${0.14 + pulse * 0.14})`;
  ellipse(ctx, exit.x + exit.w / 2, exit.y + exit.h / 2, 58, 58);
  ctx.fill();
  ctx.fillStyle = PALETTE.exitGate;
  ctx.fillRect(exit.x, exit.y, exit.w, exit.h);
  ctx.fillStyle = '#8a6d1a';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(exit.x + 8 + i * 15, exit.y + 6, 5, exit.h - 12);
  ctx.fillStyle = PALETTE.textDark;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(zoneIndex === 2 ? 'BACK GATE' : 'GATE', exit.x + exit.w / 2, exit.y + exit.h + 18);
}

function drawHaystack(ctx, hay) {
  ctx.fillStyle = PALETTE.hayDark;
  ellipse(ctx, hay.x + hay.w / 2, hay.y + hay.h / 2 + 4, hay.w / 2 + 4, hay.h / 2 + 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.hay;
  ellipse(ctx, hay.x + hay.w / 2, hay.y + hay.h / 2, hay.w / 2, hay.h / 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hayLight;
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(hay.x + hay.w / 2 + i * 12, hay.y + hay.h / 2 + 8);
    ctx.quadraticCurveTo(hay.x + hay.w / 2 + i * 14, hay.y + 6, hay.x + hay.w / 2 + i * 10, hay.y + 2);
    ctx.stroke();
  }
}

function drawCorn(ctx, cob, time) {
  const bob = Math.sin(time * 2 + cob.x) * 2;
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(cob.x - 12, cob.y + 10 + bob);
  ctx.quadraticCurveTo(cob.x - 18, cob.y + 22 + bob, cob.x - 6, cob.y + 20 + bob);
  ctx.lineTo(cob.x, cob.y + 8 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.corn;
  ellipse(ctx, cob.x, cob.y + bob, 11, 15);
  ctx.fill();
  ctx.strokeStyle = '#d8a92e';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cob.x + i * 5, cob.y - 12 + bob);
    ctx.lineTo(cob.x + i * 5, cob.y + 12 + bob);
    ctx.stroke();
  }
}

function drawOven(ctx, oven, time) {
  const glow = 0.55 + Math.sin(oven.glowPhase) * 0.3;
  // The ring of heat around the door, so the danger reads before it burns.
  ctx.fillStyle = PALETTE.ovenHeat;
  ellipse(ctx, oven.doorX, oven.doorY, OVEN.heatRadius, OVEN.heatRadius * 0.8);
  ctx.fill();
  ctx.fillStyle = PALETTE.ovenBrickDark;
  roundRect(ctx, oven.x, oven.y, oven.w, oven.h, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.ovenBrick;
  roundRect(ctx, oven.x + 5, oven.y + 5, oven.w - 10, oven.h - 10, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ovenBrickDark;
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(oven.x + 6, oven.y + (oven.h / 4) * i);
    ctx.lineTo(oven.x + oven.w - 6, oven.y + (oven.h / 4) * i);
    ctx.stroke();
  }
  const doorW = 52;
  const doorH = 34;
  const doorX = oven.doorX - doorW / 2;
  const doorY = oven.doorY - doorH / 2;
  ctx.fillStyle = '#2a1408';
  roundRect(ctx, doorX, doorY, doorW, doorH, 6);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 122, 42, ${glow})`;
  roundRect(ctx, doorX + 4, doorY + 4, doorW - 8, doorH - 8, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd27a';
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', oven.x + oven.w / 2, oven.y + 16);
}

function drawKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.angle);
  // Carving knife, blade first along its patrol.
  ctx.fillStyle = PALETTE.knifeHandle;
  roundRect(ctx, -26, -4, 16, 8, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-10, -6);
  ctx.lineTo(26, -2);
  ctx.lineTo(30, 0);
  ctx.lineTo(26, 2);
  ctx.lineTo(-10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.knifeEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, 5);
  ctx.lineTo(26, 1);
  ctx.stroke();
  const glint = 0.4 + Math.max(0, Math.sin(knife.glint)) * 0.6;
  ctx.fillStyle = `rgba(255,255,255,${glint})`;
  ctx.beginPath();
  ctx.moveTo(6, -4);
  ctx.lineTo(14, -3);
  ctx.lineTo(10, 3);
  ctx.lineTo(2, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawVisionCone(ctx, farmer) {
  const alert = farmer.state === FARMER_CHASE;
  ctx.fillStyle = alert ? PALETTE.visionConeAlert : PALETTE.visionCone;
  ctx.beginPath();
  ctx.moveTo(farmer.x, farmer.y);
  ctx.arc(farmer.x, farmer.y, FARMER.sightRange, farmer.facing - FARMER.sightHalfAngle, farmer.facing + FARMER.sightHalfAngle);
  ctx.closePath();
  ctx.fill();
}

function drawFarmer(ctx, farmer, time) {
  drawVisionCone(ctx, farmer);
  const stride = Math.sin(farmer.walkPhase * 2) * 4;
  const moving = farmer.state !== FARMER_PATROL || farmer.walkPhase % 1 !== 0;

  // Legs (overalls), striding when he walks.
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(farmer.x - 10, farmer.y + 6, 7, 14 + (moving ? stride : 0));
  ctx.fillRect(farmer.x + 3, farmer.y + 6, 7, 14 - (moving ? stride : 0));
  // Shirt and overalls body.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, farmer.x - 14, farmer.y - 12, 28, 24, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(farmer.x - 14, farmer.y + 2, 28, 12);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, farmer.x, farmer.y - 20, 11, 11);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, farmer.x, farmer.y - 26, 16, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  roundRect(ctx, farmer.x - 9, farmer.y - 36, 18, 11, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHatBand;
  ctx.fillRect(farmer.x - 9, farmer.y - 27, 18, 3);
  // Lantern glow in the dusk.
  ctx.fillStyle = `rgba(242, 201, 76, ${0.10 + Math.sin(time * 2 + farmer.x) * 0.03})`;
  ellipse(ctx, farmer.x, farmer.y, 34, 34);
  ctx.fill();
  ctx.fillStyle = PALETTE.lantern;
  ellipse(ctx, farmer.x + 16, farmer.y + 2, 4, 5);
  ctx.fill();

  // What he is thinking, over his hat: ? when suspicious, ! when chasing.
  if (farmer.state === FARMER_SUSPICIOUS || farmer.state === FARMER_SEARCH) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('?', farmer.x, farmer.y - 44);
  } else if (farmer.state === FARMER_CHASE) {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 30px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('!', farmer.x, farmer.y - 44);
  }
}

function drawTurkey(ctx, turkey, time) {
  const blink = turkey.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.45;
  const waddle = turkey.moving ? Math.sin(turkey.walkPhase * Math.PI * 2) * 3 : 0;
  const backX = Math.cos(turkey.facing + Math.PI);
  const backY = Math.sin(turkey.facing + Math.PI);

  // Oven heat ring: the bird is cooking, and it shows.
  if (turkey.heat > 0.05) {
    ctx.fillStyle = `rgba(255, 122, 42, ${0.12 + turkey.heat * 0.25})`;
    ellipse(ctx, turkey.x, turkey.y, 30 + turkey.heat * 12, 30 + turkey.heat * 12);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(turkey.x, turkey.y + waddle * 0.3);
  ctx.rotate(turkey.facing + Math.PI / 2);

  // Tail fan, fanned behind the body, with a dark rim so the bird reads against
  // a bright vision cone.
  ctx.strokeStyle = 'rgba(42, 26, 12, 0.55)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.fillStyle = PALETTE.turkeyTail[i + 2];
    ctx.save();
    ctx.rotate((i * Math.PI) / 10);
    ctx.beginPath();
    ctx.ellipse(0, -26, 7, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Legs, waddling.
  ctx.strokeStyle = PALETTE.turkeyLeg;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-5, 8);
  ctx.lineTo(-5 + waddle, 18);
  ctx.moveTo(5, 8);
  ctx.lineTo(5 - waddle, 18);
  ctx.stroke();
  // Body, rimmed so the bird never melts into the ground.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, 0, 18, 15);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42, 26, 12, 0.55)';
  ctx.lineWidth = 2;
  ellipse(ctx, 0, 0, 18, 15);
  ctx.stroke();
  ctx.fillStyle = '#a06a42';
  ellipse(ctx, -4, -4, 8, 6);
  ctx.fill();
  // Head, beak and wattle, pointing where the bird runs.
  ctx.fillStyle = PALETTE.turkeyHead;
  ellipse(ctx, 0, -18, 8, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(-4, -22);
  ctx.lineTo(4, -22);
  ctx.lineTo(0, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ellipse(ctx, 2, -12, 3, 5);
  ctx.fill();
  // The eye, always watching the farmer.
  ctx.fillStyle = '#1a120a';
  ellipse(ctx, -3, -20, 1.8, 1.8);
  ctx.fill();
  ctx.restore();

  // Dash streaks while dashing.
  if (turkey.dashTime > 0) {
    ctx.strokeStyle = 'rgba(245, 234, 208, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(turkey.x - backX * i * 14, turkey.y - backY * i * 14);
      ctx.lineTo(turkey.x - backX * (i * 14 + 10), turkey.y - backY * (i * 14 + 10));
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx) {
  const gradient = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
  gradient.addColorStop(0, 'rgba(20, 10, 4, 0)');
  gradient.addColorStop(1, 'rgba(20, 10, 4, 0.42)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24, 16, 10, 0.86)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function titleText(ctx, text, x, y, size, color, align = 'center') {
  ctx.font = `bold ${size}px ${FONT_DISPLAY}`;
  ctx.textAlign = align;
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(42, 26, 12, 0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawWorld(state, time) {
    const zone = state.zone;
    drawGround(ctx, zone, time);
    drawExit(ctx, zone.exit, zone.index, time);
    for (const obstacle of zone.obstacles) drawObstacle(ctx, obstacle);
    for (const hay of zone.haystacks) drawHaystack(ctx, hay);
    for (const cob of zone.corn) if (!cob.taken) drawCorn(ctx, cob, time);
    for (const oven of zone.ovens) drawOven(ctx, oven, time);
    for (const knife of zone.knives) drawKnife(ctx, knife);
    for (const farmer of zone.farmers) drawFarmer(ctx, farmer, time);
    drawTurkey(ctx, state.turkey, time);
    drawParticles(ctx, state.particles);
    drawVignette(ctx);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(212, 61, 42, ${clamp(state.flash * 0.9, 0, 0.45)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(ctx, 190, 96, 900, 528);
    titleText(ctx, GAME_TITLE, 640, 210, 74, PALETTE.hayLight);
    titleText(ctx, GAME_SUBTITLE, 640, 258, 30, PALETTE.text);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Giblet the turkey has one night to get out of Cranberry Hollow', 640, 306);
    ctx.fillText('before the farmer, the oven and the carving knife catch up with him.', 640, 334);
    ctx.fillStyle = PALETTE.corn;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('3 zones  ·  5 farmer patrols  ·  12 corn stashes  ·  6 haystacks  ·  3 lives', 640, 384);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '19px ' + FONT;
    ctx.fillText('WASD / arrows — run      Click — dash toward the cursor', 640, 436);
    ctx.fillText('Hide in haystacks  ·  Mind the oven heat  ·  Dodge the knives', 640, 464);
    ctx.fillText('Enter — start      P — pause      M — mute      R — restart', 640, 492);
    titleText(ctx, 'PRESS ENTER OR CLICK TO RUN', 640, 556, 26, PALETTE.hayLight);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `18px ${FONT}`;
      ctx.fillText(`Best escape so far: ${best} points`, 640, 596);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 10, 4, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(ctx, 440, 260, 400, 180);
    titleText(ctx, 'PAUSED', 640, 330, 44, PALETTE.text);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `19px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('P or Enter to keep running', 640, 380);
    ctx.fillText('R to start over', 640, 408);
  }

  function drawOver(state, best) {
    const escaped = state.outcome === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(30, 40, 10, 0.55)' : 'rgba(40, 10, 6, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(ctx, 240, 130, 800, 460);
    if (escaped) {
      titleText(ctx, 'ESCAPED!', 640, 230, 72, PALETTE.hayLight);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Giblet slipped the back gate and vanished into the November dark.', 640, 282);
      ctx.fillText('The farmer is still looking. The oven is still warm. But tonight,', 640, 312);
      ctx.fillText('the turkey lives to gobble another day.', 640, 342);
    } else {
      titleText(ctx, 'CAUGHT!', 640, 230, 72, PALETTE.danger);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('The farmer got him. The oven was already warm.', 640, 282);
      ctx.fillText('Somewhere, a cranberry sauce is being opened.', 640, 312);
      ctx.fillText('Giblet would like another try.', 640, 342);
    }
    ctx.fillStyle = PALETTE.corn;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Score ${state.score}   ·   ${Math.floor(state.turkey.distanceMetres)} m run   ·   ${state.cornCollected} / 12 corn`, 640, 408);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `19px ${FONT}`;
    ctx.fillText(`Spotted ${state.timesSpotted} time${state.timesSpotted === 1 ? '' : 's'}   ·   Best ${Math.max(best, state.score)}`, 640, 442);
    titleText(ctx, 'PRESS ENTER OR R TO RUN AGAIN', 640, 516, 24, PALETTE.hayLight);
  }

  /**
   * Paint one frame. `screen` is title / play / paused / over; `time` is seconds since
   * boot, for the idle sway and glints.
   */
  function draw(state, screen, best, time) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawWorld(state, time);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, drawWorld };
}
