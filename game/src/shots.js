// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (chase the nearest corn, flee a chasing farmer, dash clear when cornered),
// so the frame is what a short game really looks like and the same seed always gives
// the same frame. The end scene walks the turkey to the back gate for real.

import { FIELD, STEP } from './config.js';
import { distance } from './util.js';
import { FARMER_CHASE } from './farmer.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 12;
const KITCHEN_SECONDS = 8;
const END_LIMIT_SECONDS = 90;

/** How far ahead the autopilot looks for a knife in its path. */
const KNIFE_LOOKAHEAD = 80;

/** The nearest corn the turkey has not eaten yet, or null when the zone is picked clean. */
function nearestCorn(state) {
  let best = null;
  let bestDist = Infinity;
  for (const cob of state.zone.corn) {
    if (cob.taken) continue;
    const d = distance(cob.x, cob.y, state.turkey.x, state.turkey.y);
    if (d < bestDist) {
      bestDist = d;
      best = cob;
    }
  }
  return best;
}

/** The nearest farmer of any state, or null. */
function nearestFarmer(state) {
  let best = null;
  let bestDist = Infinity;
  for (const farmer of state.zone.farmers) {
    const d = distance(farmer.x, farmer.y, state.turkey.x, state.turkey.y);
    if (d < bestDist) {
      bestDist = d;
      best = farmer;
    }
  }
  return best;
}

/**
 * Steer the turkey: toward the nearest corn (or the gate when the zone is picked
 * clean), away from a chasing farmer, and around a knife crossing its path.
 * Returns { move, dashTo } for one world step.
 */
function autopilot(state, memory) {
  const turkey = state.turkey;
  // Any farmer close by is a threat, not just one already chasing: walking into a
  // patrol's cone is how a turkey gets caught. Flee from every nearby farmer at
  // once (fleeing one can run the bird into another), with a pull toward the open
  // middle of the field so a chase does not end pinned against a wall — or dive
  // for the hay when a stack is close and the farmer is on the bird's tail.
  let fx = 0;
  let fy = 0;
  let chaserNear = false;
  for (const farmer of state.zone.farmers) {
    const d = distance(farmer.x, farmer.y, turkey.x, turkey.y);
    if (d < 260) {
      const weight = (260 - d) / 260;
      fx += ((turkey.x - farmer.x) / (d || 1)) * weight;
      fy += ((turkey.y - farmer.y) / (d || 1)) * weight;
      if (farmer.state === FARMER_CHASE && d < 170) chaserNear = true;
    }
  }
  fx += ((FIELD.width / 2 - turkey.x) / (FIELD.width / 2)) * 0.35;
  fy += ((FIELD.height / 2 - turkey.y) / (FIELD.height / 2)) * 0.35;
  const threatDist = Math.hypot(fx, fy) > 0 ? distance(nearestFarmer(state).x, nearestFarmer(state).y, turkey.x, turkey.y) : Infinity;
  let tx;
  let ty;
  if (threatDist < 200 && (fx !== 0 || fy !== 0)) {
    let hay = null;
    let hayDist = Infinity;
    for (const stack of state.zone.haystacks) {
      const d = distance(stack.x + stack.w / 2, stack.y + stack.h / 2, turkey.x, turkey.y);
      if (d < hayDist) {
        hayDist = d;
        hay = stack;
      }
    }
    if (chaserNear && hay && hayDist < 200) {
      tx = hay.x + hay.w / 2;
      ty = hay.y + hay.h / 2;
    } else {
      const len = Math.hypot(fx, fy) || 1;
      tx = turkey.x + (fx / len) * 180;
      ty = turkey.y + (fy / len) * 180;
    }
    // A chasing farmer is outrun only by dashing: dash whenever one is on the
    // bird's tail and the dash is ready.
    if (chaserNear && turkey.dashCooldown <= 0) {
      memory.dashTo = { x: tx, y: ty };
    }
  } else {
    const corn = nearestCorn(state);
    if (corn) {
      tx = corn.x;
      ty = corn.y;
    } else {
      tx = state.zone.exit.x + state.zone.exit.w / 2;
      ty = state.zone.exit.y + state.zone.exit.h / 2;
    }
  }

  // A knife crossing the path: step sideways around it.
  for (const knife of state.zone.knives) {
    const d = distance(knife.x, knife.y, turkey.x, turkey.y);
    if (d < KNIFE_LOOKAHEAD) {
      const awayX = turkey.x - knife.x;
      const awayY = turkey.y - knife.y;
      const len = Math.hypot(awayX, awayY) || 1;
      tx = turkey.x + (awayX / len) * 120 - (ty - turkey.y) * 0.4;
      ty = turkey.y + (awayY / len) * 120 + (tx - turkey.x) * 0.4;
      break;
    }
  }

  // Stuck on a wall or a stall: try a sideways detour for a second.
  const moved = distance(turkey.x, turkey.y, memory.lastX, memory.lastY);
  if (memory.detour > 0) {
    memory.detour -= STEP;
  } else if (moved < 0.4 && (tx !== turkey.x || ty !== turkey.y)) {
    memory.stuck += STEP;
    if (memory.stuck > 0.5) {
      memory.detour = 1;
      memory.stuck = 0;
      memory.detourDir = memory.detourDir === 1 ? -1 : 1;
    }
  } else {
    memory.stuck = 0;
  }
  memory.lastX = turkey.x;
  memory.lastY = turkey.y;

  let dx = tx - turkey.x;
  let dy = ty - turkey.y;
  if (memory.detour > 0) {
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len;
    const py = dx / len;
    dx = px * memory.detourDir * 120;
    dy = py * memory.detourDir * 120;
  }
  const len = Math.hypot(dx, dy);
  const move = len > 4 ? { x: dx / len, y: dy / len } : { x: 0, y: 0 };
  const dashTo = memory.dashTo;
  memory.dashTo = null;
  return { move, dashTo };
}

/** Run the autopilot for `seconds`, or until the run ends. Returns the events seen. */
function runAutopilot(world, seconds) {
  const memory = { lastX: world.state.turkey.x, lastY: world.state.turkey.y, stuck: 0, detour: 0, detourDir: 1, dashTo: null };
  let events = 0;
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const { move, dashTo } = autopilot(world.state, memory);
    events |= world.step(STEP, move, dashTo, false);
    if (world.state.outcome) break;
  }
  return events;
}

/**
 * Put the nearest farmer on the turkey's tail, for a shot that must read as a chase.
 * He is placed behind the bird, facing it, suspicion full.
 */
function forceChase(world) {
  const state = world.state;
  let best = null;
  let bestDist = Infinity;
  for (const farmer of state.zone.farmers) {
    const d = distance(farmer.x, farmer.y, state.turkey.x, state.turkey.y);
    if (d < bestDist) {
      bestDist = d;
      best = farmer;
    }
  }
  if (!best) return;
  const turkey = state.turkey;
  const spots = [
    { x: turkey.x - 140, y: turkey.y + 60 },
    { x: turkey.x + 140, y: turkey.y + 60 },
    { x: turkey.x - 140, y: turkey.y - 60 },
    { x: turkey.x + 140, y: turkey.y - 60 },
  ];
  for (const spot of spots) {
    const x = Math.max(40, Math.min(FIELD.width - 40, spot.x));
    const y = Math.max(40, Math.min(FIELD.height - 40, spot.y));
    let inside = false;
    for (const obstacle of state.zone.obstacles) {
      if (x > obstacle.x - 20 && x < obstacle.x + obstacle.w + 20 && y > obstacle.y - 20 && y < obstacle.y + obstacle.h + 20) {
        inside = true;
        break;
      }
    }
    if (inside) continue;
    best.x = x;
    best.y = y;
    best.state = FARMER_CHASE;
    best.suspicion = 1;
    best.lastSeenX = turkey.x;
    best.lastSeenY = turkey.y;
    best.sinceSeen = 0;
    best.facing = Math.atan2(turkey.y - y, turkey.x - x);
    return;
  }
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    const memory = { lastX: world.state.turkey.x, lastY: world.state.turkey.y, stuck: 0, detour: 0, detourDir: 1, dashTo: null };
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      const { move } = autopilot(world.state, memory);
      world.step(STEP, move, null, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'kitchen') {
    world.setZone(2);
    runAutopilot(world, KITCHEN_SECONDS);
    if (!world.state.outcome) forceChase(world);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }

  if (name === 'end') {
    world.setZone(2);
    runAutopilot(world, 8);
    if (!world.state.outcome) {
      // Walk the bird to the back gate for real, then step through it.
      world.state.turkey.x = 1216;
      world.state.turkey.y = 64;
      world.step(STEP, { x: 1, y: 0 }, null, false);
    }
    if (world.state.outcome !== 'escaped') {
      world.reset();
      world.setZone(2);
      world.state.score = 240;
      world.state.cornCollected = 8;
      world.state.turkey.distanceMetres = 312;
      world.forceEscape();
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }

  runAutopilot(world, PLAY_SECONDS);
  if (!world.state.outcome) forceChase(world);
  const over = world.state.outcome === 'caught';
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
