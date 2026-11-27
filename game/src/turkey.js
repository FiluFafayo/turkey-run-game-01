// Giblet, the turkey: how it moves, dashes and animates. The turkey is a circle with a
// facing, a walk cycle and a dash; the world owns the score and the lives, this file owns
// only the bird. Movement input is a unit vector plus an optional dash target.

import { TURKEY, FIELD } from './config.js';
import { clamp, distance, resolveCircleRect } from './util.js';

export function createTurkey(startX, startY) {
  return {
    x: startX,
    y: startY,
    r: TURKEY.radius,
    /** Facing angle, radians; the tail fan trails behind it. */
    facing: -Math.PI / 2,
    /** 0..1 walk-cycle phase, advanced by distance covered. */
    walkPhase: 0,
    /** Seconds left of the current dash, 0 when not dashing. */
    dashTime: 0,
    /** Seconds until the next dash is allowed. */
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    /** Seconds of mercy after a hit. */
    invulnerable: 0,
    /** 0..1 oven heat; 1 means a burn hit. */
    heat: 0,
    /** True while the turkey stands inside a haystack. */
    hidden: false,
    /** Metres run so far, as the HUD reports it. */
    distanceMetres: 0,
    /** True on frames where the bird is actually moving (for the waddle). */
    moving: false,
  };
}

/**
 * One step of the turkey. `move` is {x, y} (unit-ish vector, may be zero) and `dashTo`
 * is a point to dash toward, or null. `obstacles` are rectangles the bird cannot cross.
 * Returns the metres covered this step.
 */
export function updateTurkey(turkey, move, dashTo, obstacles, dt) {
  let speed = TURKEY.walkSpeed;
  if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

  if (dashTo && turkey.dashCooldown <= 0 && turkey.dashTime <= 0) {
    const dx = dashTo.x - turkey.x;
    const dy = dashTo.y - turkey.y;
    const len = Math.hypot(dx, dy);
    if (len > 8) {
      turkey.dashDirX = dx / len;
      turkey.dashDirY = dy / len;
      turkey.dashTime = TURKEY.dashTime;
      turkey.dashCooldown = TURKEY.dashCooldown;
      turkey.facing = Math.atan2(dy, dx);
    }
  }

  let vx = 0;
  let vy = 0;
  if (turkey.dashTime > 0) {
    turkey.dashTime -= dt;
    speed = TURKEY.dashSpeed;
    vx = turkey.dashDirX * speed;
    vy = turkey.dashDirY * speed;
  } else if (move.x !== 0 || move.y !== 0) {
    const len = Math.hypot(move.x, move.y);
    vx = (move.x / len) * speed;
    vy = (move.y / len) * speed;
    turkey.facing = Math.atan2(vy, vx);
  }
  turkey.moving = vx !== 0 || vy !== 0;

  const beforeX = turkey.x;
  const beforeY = turkey.y;
  turkey.x = clamp(turkey.x + vx * dt, turkey.r, FIELD.width - turkey.r);
  turkey.y = clamp(turkey.y + vy * dt, turkey.r, FIELD.height - turkey.r);
  for (const obstacle of obstacles) resolveCircleRect(turkey, obstacle);

  const moved = distance(beforeX, beforeY, turkey.x, turkey.y);
  turkey.distanceMetres += moved / TURKEY.pxPerMetre;
  if (moved > 0) turkey.walkPhase += (moved / 26) % 1;
  return moved;
}

/** Is the turkey standing inside any haystack (and so hidden from farmers)? */
export function updateHidden(turkey, haystacks) {
  turkey.hidden = false;
  for (const hay of haystacks) {
    if (
      turkey.x > hay.x - 6 && turkey.x < hay.x + hay.w + 6 &&
      turkey.y > hay.y - 6 && turkey.y < hay.y + hay.h + 6
    ) {
      turkey.hidden = true;
      return;
    }
  }
}
