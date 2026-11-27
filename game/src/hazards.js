// The hazards that are not farmers: the ovens and the carving knives.
//   Ovens stand in the kitchen with a ring of heat around the door; standing in the
//   ring builds heat on the turkey until it burns (a hit).
//   Carving knives patrol a loop of points across the floor, blades glinting; touching
//   one is a hit. Both are pure state and geometry — no drawing here.

import { KNIFE, OVEN } from './config.js';
import { clamp, distance } from './util.js';

export function createOven(x, y, w, h, doorX, doorY) {
  return {
    x, y, w, h,
    /** The mouth of the oven, where the heat pours out. */
    doorX, doorY,
    /** A slow breathing of the glow, for the renderer. */
    glowPhase: Math.random() * Math.PI * 2,
  };
}

/** Heat the turkey gains or loses this step; returns true when the heat boils over. */
export function updateOvenHeat(turkey, ovens, dt) {
  let inside = false;
  for (const oven of ovens) {
    if (distance(turkey.x, turkey.y, oven.doorX, oven.doorY) < OVEN.heatRadius) {
      inside = true;
      break;
    }
  }
  if (inside && turkey.invulnerable <= 0) {
    turkey.heat = clamp(turkey.heat + OVEN.heatGain * dt, 0, 1);
  } else {
    turkey.heat = clamp(turkey.heat - OVEN.heatLoss * dt, 0, 1);
  }
  return turkey.heat >= 1;
}

export function createKnife(points, speed) {
  return {
    points,
    speed,
    /** Which leg of the loop the knife is on. */
    leg: 0,
    /** 0..1 along the current leg. */
    progress: 0,
    x: points[0].x,
    y: points[0].y,
    /** Direction of travel, for the blade's angle. */
    angle: 0,
    /** Glint phase, for the renderer. */
    glint: Math.random() * Math.PI * 2,
  };
}

/** Walk the knife one step along its patrol loop. */
export function updateKnife(knife, dt) {
  const from = knife.points[knife.leg];
  const to = knife.points[(knife.leg + 1) % knife.points.length];
  const legLength = distance(from.x, from.y, to.x, to.y);
  knife.progress += (knife.speed * dt) / Math.max(legLength, 1);
  if (knife.progress >= 1) {
    knife.progress -= 1;
    knife.leg = (knife.leg + 1) % knife.points.length;
  }
  const a = knife.points[knife.leg];
  const b = knife.points[(knife.leg + 1) % knife.points.length];
  knife.x = a.x + (b.x - a.x) * knife.progress;
  knife.y = a.y + (b.y - a.y) * knife.progress;
  knife.angle = Math.atan2(b.y - a.y, b.x - a.x);
  knife.glint += dt * 3;
}

/** Is the turkey touching this knife? */
export function knifeTouches(knife, turkey) {
  return distance(knife.x, knife.y, turkey.x, turkey.y) < KNIFE.radius + turkey.r - 6;
}
