// Cranberry Hollow's rules and state, with no drawing and no browser in it: the three
// zones, the corn and haystacks, the farmers, ovens and knives, the score, the lives and
// the distance. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react (sound, announcements) without the world knowing about screens.
// The zones grow harder from the farmyard to the kitchen, as the bounty asks.

import {
  CORN, CORN_POINTS, ESCAPE_PER_LIFE, ESCAPE_POINTS, FARMER, FIELD, LIVES,
  OVEN, TURKEY, ZONE_POINTS,
} from './config.js';
import { createRandom, clamp, distance, resolveCircleRect } from './util.js';
import { createTurkey, updateHidden, updateTurkey } from './turkey.js';
import { createFarmer, farmerReset, farmerHearDash, updateFarmer } from './farmer.js';
import { createKnife, createOven, knifeTouches, updateKnife, updateOvenHeat } from './hazards.js';

export const EVENT_CORN = 1;
export const EVENT_HIT = 2;
export const EVENT_ZONE = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_CAUGHT = 16;
export const EVENT_SPOTTED = 32;

/** Where the turkey starts each zone: the bottom-left corner, by the fence. */
const START = { x: 90, y: 640 };
/** The gate out of each zone: top-right. Touch it to move on — or to escape. */
const EXIT = { x: 1200, y: 26, w: 64, h: 76 };

// One layout per zone. `blocksSight` walls hide the turkey from a farmer's cone;
// low things (the pond, the kitchen table) block the feet but not the eyes.
const ZONE_DEFS = [
  {
    name: 'Farmyard',
    ground: 'farm',
    obstacles: [
      { x: 300, y: 150, w: 92, h: 62, blocksSight: true, kind: 'bale' },
      { x: 700, y: 420, w: 92, h: 62, blocksSight: true, kind: 'bale' },
      { x: 950, y: 180, w: 92, h: 62, blocksSight: true, kind: 'bale' },
      { x: 180, y: 300, w: 140, h: 92, blocksSight: false, kind: 'pond' },
      { x: 520, y: 96, w: 120, h: 54, blocksSight: true, kind: 'cart' },
    ],
    corn: [{ x: 420, y: 200 }, { x: 880, y: 300 }, { x: 640, y: 560 }, { x: 1120, y: 480 }],
    haystacks: [{ x: 250, y: 520, w: 92, h: 72 }, { x: 1000, y: 320, w: 92, h: 72 }],
    farmers: [
      [{ x: 240, y: 130 }, { x: 620, y: 130 }, { x: 620, y: 330 }, { x: 240, y: 330 }],
      [{ x: 820, y: 480 }, { x: 1120, y: 480 }, { x: 1120, y: 620 }, { x: 820, y: 620 }],
    ],
    knives: [[{ x: 500, y: 380 }, { x: 820, y: 380 }, { x: 820, y: 540 }]],
    ovens: [],
  },
  {
    name: 'Barn',
    ground: 'barn',
    obstacles: [
      { x: 200, y: 120, w: 82, h: 180, blocksSight: true, kind: 'stall' },
      { x: 480, y: 120, w: 82, h: 180, blocksSight: true, kind: 'stall' },
      { x: 760, y: 120, w: 82, h: 180, blocksSight: true, kind: 'stall' },
      { x: 200, y: 420, w: 82, h: 180, blocksSight: true, kind: 'stall' },
      { x: 480, y: 420, w: 82, h: 180, blocksSight: true, kind: 'stall' },
      { x: 760, y: 420, w: 82, h: 180, blocksSight: true, kind: 'stall' },
    ],
    corn: [{ x: 340, y: 210 }, { x: 620, y: 210 }, { x: 900, y: 500 }, { x: 340, y: 590 }],
    haystacks: [{ x: 1020, y: 120, w: 92, h: 72 }, { x: 120, y: 500, w: 92, h: 72 }],
    farmers: [
      [{ x: 340, y: 90 }, { x: 340, y: 620 }, { x: 900, y: 620 }, { x: 900, y: 90 }],
      [{ x: 640, y: 330 }, { x: 1060, y: 330 }, { x: 1060, y: 640 }, { x: 640, y: 640 }],
    ],
    knives: [[{ x: 640, y: 100 }, { x: 640, y: 620 }]],
    ovens: [],
  },
  {
    name: 'Kitchen',
    ground: 'kitchen',
    obstacles: [
      { x: 150, y: 100, w: 260, h: 70, blocksSight: true, kind: 'counter' },
      { x: 500, y: 100, w: 260, h: 70, blocksSight: true, kind: 'counter' },
      { x: 150, y: 560, w: 260, h: 70, blocksSight: true, kind: 'counter' },
      { x: 500, y: 560, w: 260, h: 70, blocksSight: true, kind: 'counter' },
      { x: 480, y: 300, w: 320, h: 92, blocksSight: false, kind: 'table' },
    ],
    corn: [{ x: 300, y: 300 }, { x: 700, y: 460 }, { x: 1120, y: 300 }, { x: 420, y: 470 }],
    haystacks: [{ x: 120, y: 300, w: 92, h: 72 }, { x: 1080, y: 420, w: 92, h: 72 }],
    farmers: [
      [{ x: 240, y: 240 }, { x: 1040, y: 240 }, { x: 1040, y: 500 }, { x: 240, y: 500 }],
    ],
    knives: [
      [{ x: 280, y: 470 }, { x: 1020, y: 470 }],
      [{ x: 880, y: 220 }, { x: 880, y: 520 }],
    ],
    ovens: [
      { x: 900, y: 90, w: 120, h: 90, doorX: 960, doorY: 174 },
      { x: 900, y: 540, w: 120, h: 90, doorX: 960, doorY: 546 },
    ],
  },
];

function buildZone(index, random) {
  const def = ZONE_DEFS[index];
  const zone = {
    index,
    name: def.name,
    ground: def.ground,
    obstacles: def.obstacles,
    exit: EXIT,
    haystacks: def.haystacks,
    corn: def.corn.map((spot) => ({ x: spot.x, y: spot.y, taken: false })),
    farmers: def.farmers.map((waypoints, i) => createFarmer(waypoints, i)),
    knives: def.knives.map((points) => createKnife(points, index === 2 ? 150 : 125)),
    ovens: def.ovens.map((o) => createOven(o.x, o.y, o.w, o.h, o.doorX, o.doorY)),
    /** Deterministic floor decoration, so every seed replays the same farm. */
    deco: [],
  };
  const tufts = zone.ground === 'farm' ? 46 : zone.ground === 'barn' ? 26 : 0;
  for (let i = 0; i < tufts; i += 1) {
    zone.deco.push({ x: 30 + random() * (FIELD.width - 60), y: 30 + random() * (FIELD.height - 60), s: 0.6 + random() * 0.9 });
  }
  return zone;
}

export function createWorld(random) {
  const state = {
    zoneIndex: 0,
    zone: null,
    turkey: createTurkey(START.x, START.y),
    score: 0,
    lives: LIVES,
    cornCollected: 0,
    elapsed: 0,
    /** null while running, 'escaped' or 'caught' at the end. */
    outcome: null,
    /** Seconds left of the red flash after a hit. */
    flash: 0,
    particles: [],
    /** How many times the turkey has been spotted (for the end screen's tale). */
    timesSpotted: 0,
  };

  function loadZone(index) {
    state.zoneIndex = index;
    state.zone = buildZone(index, random);
    state.turkey.x = START.x;
    state.turkey.y = START.y;
    state.turkey.heat = 0;
    state.turkey.hidden = false;
    state.turkey.invulnerable = 0;
    state.turkey.dashTime = 0;
    state.turkey.dashCooldown = 0;
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.cornCollected = 0;
    state.elapsed = 0;
    state.outcome = null;
    state.flash = 0;
    state.particles = [];
    state.timesSpotted = 0;
    state.turkey = createTurkey(START.x, START.y);
    loadZone(0);
  }

  function spawnParticles(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 30,
        life: 0.5 + random() * 0.4,
        maxLife: 0.9,
        color,
        size: 2 + random() * 4,
      });
    }
  }

  function loseLife() {
    state.lives -= 1;
    state.flash = 0.4;
    state.turkey.heat = 0;
    spawnParticles(state.turkey.x, state.turkey.y, '#e8e0d0', 22, 170);
    spawnParticles(state.turkey.x, state.turkey.y, '#8a5230', 12, 120);
    if (state.lives <= 0) {
      state.outcome = 'caught';
      return EVENT_HIT | EVENT_CAUGHT;
    }
    // A narrow escape is fair: the turkey scrambles back to the zone's start and
    // the farmers go back to their rounds, suspicion cleared.
    state.turkey.x = START.x;
    state.turkey.y = START.y;
    state.turkey.invulnerable = TURKEY.invulnerable;
    state.turkey.dashTime = 0;
    for (const farmer of state.zone.farmers) farmerReset(farmer);
    return EVENT_HIT;
  }

  function clearZone() {
    state.score += ZONE_POINTS;
    if (state.zoneIndex >= ZONE_DEFS.length - 1) {
      state.score += ESCAPE_POINTS + state.lives * ESCAPE_PER_LIFE;
      state.outcome = 'escaped';
      spawnParticles(state.turkey.x, state.turkey.y, '#f2c94c', 40, 220);
      return EVENT_ZONE | EVENT_ESCAPED;
    }
    loadZone(state.zoneIndex + 1);
    return EVENT_ZONE;
  }

  /**
   * One fixed step. `move` is {x, y}; `dashTo` a point or null. With `harmless` set
   * (the title screen's backdrop) things move but nothing scores and nothing hurts.
   */
  function step(dt, move, dashTo, harmless) {
    let events = 0;
    if (state.outcome) return events;
    state.elapsed += dt;
    if (state.flash > 0) state.flash -= dt;

    const turkey = state.turkey;
    const wasDashing = turkey.dashTime > 0;
    updateTurkey(turkey, move, dashTo, state.zone.obstacles, dt);
    if (!wasDashing && turkey.dashTime > 0) {
      // A fresh dash is loud: farmers in earshot come to look.
      for (const farmer of state.zone.farmers) farmerHearDash(farmer, turkey.x, turkey.y);
    }
    updateHidden(turkey, state.zone.haystacks);

    for (const knife of state.zone.knives) updateKnife(knife, dt);
    for (const oven of state.zone.ovens) oven.glowPhase += dt * 2;

    if (!harmless) {
      for (const farmer of state.zone.farmers) {
        if (updateFarmer(farmer, turkey, state.zone.obstacles, dt) === 'spotted') {
          state.timesSpotted += 1;
          events |= EVENT_SPOTTED;
        }
        if (
          turkey.invulnerable <= 0 && !turkey.hidden &&
          distance(farmer.x, farmer.y, turkey.x, turkey.y) < FARMER.catchDistance
        ) {
          events |= loseLife();
          if (state.outcome) break;
        }
      }
    } else {
      for (const farmer of state.zone.farmers) updateFarmer(farmer, turkey, state.zone.obstacles, dt);
    }
    if (state.outcome) return events;

    if (!harmless && turkey.invulnerable <= 0) {
      for (const knife of state.zone.knives) {
        if (knifeTouches(knife, turkey)) {
          events |= loseLife();
          break;
        }
      }
      if (!state.outcome && updateOvenHeat(turkey, state.zone.ovens, dt)) {
        events |= loseLife();
      }
    } else {
      updateOvenHeat(turkey, state.zone.ovens, dt);
    }
    if (state.outcome) return events;

    if (!harmless) {
      for (const cob of state.zone.corn) {
        if (!cob.taken && distance(cob.x, cob.y, turkey.x, turkey.y) < CORN.radius + turkey.r - 4) {
          cob.taken = true;
          state.cornCollected += 1;
          state.score += CORN_POINTS;
          events |= EVENT_CORN;
          spawnParticles(cob.x, cob.y, '#f2c94c', 10, 110);
        }
      }
      const exit = state.zone.exit;
      if (turkey.x > exit.x - 10 && turkey.x < exit.x + exit.w + 10 && turkey.y > exit.y - 10 && turkey.y < exit.y + exit.h + 10) {
        events |= clearZone();
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    return events;
  }

  /** Jump to a zone (screenshot staging, or a debug start). Score and lives are kept. */
  function setZone(index) {
    loadZone(index);
  }

  /** Stage the escaped ending (screenshot staging): the turkey is through the gate. */
  function forceEscape() {
    if (state.outcome) return;
    state.score += ESCAPE_POINTS + state.lives * ESCAPE_PER_LIFE;
    state.outcome = 'escaped';
  }

  reset();
  return { state, reset, step, setZone, forceEscape, ZONE_DEFS };
}

export function createWorldWithSeed(seed) {
  return createWorld(createRandom(seed));
}
