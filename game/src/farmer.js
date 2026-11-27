// The farmer: a patrolling guard with a vision cone and four states.
//   patrol     — walks a loop of waypoints, watching the farm.
//   suspicious — something caught his eye; he walks toward it to look.
//   chase      — the turkey is clearly in sight; he runs it down and corners it.
//   search     — he lost the bird and pokes around where he last saw it.
// Farmers remember the last seen spot, so two of them can close in from both sides.

import { FARMER } from './config.js';
import { angleDelta, clamp, distance, segmentHitsRect, turnToward } from './util.js';

export const FARMER_PATROL = 'patrol';
export const FARMER_SUSPICIOUS = 'suspicious';
export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';

export function createFarmer(waypoints, startIndex) {
  const start = waypoints[startIndex % waypoints.length];
  return {
    x: start.x,
    y: start.y,
    r: FARMER.radius,
    waypoints,
    waypointIndex: (startIndex + 1) % waypoints.length,
    /** Where the farmer is looking, radians. */
    facing: 0,
    state: FARMER_PATROL,
    /** 0..1; crossing the thresholds moves the farmer between states. */
    suspicion: 0,
    lastSeenX: start.x,
    lastSeenY: start.y,
    /** Seconds since the turkey was last clearly seen. */
    sinceSeen: 99,
    /** Seconds left of the current search. */
    searchTimeLeft: 0,
    /** Walk-cycle phase for the farmer's stride. */
    walkPhase: 0,
    /** Seconds until the farmer may turn again (keeps patrol turns from jittering). */
    turnPause: 0,
  };
}

/** Can this farmer see the turkey right now? Cones, range, haystacks and walls all count. */
export function farmerCanSee(farmer, turkey, obstacles) {
  if (turkey.hidden || turkey.invulnerable > 0) return false;
  const dx = turkey.x - farmer.x;
  const dy = turkey.y - farmer.y;
  const dist = Math.hypot(dx, dy);
  if (dist > FARMER.sightRange) return false;
  const angleTo = Math.atan2(dy, dx);
  if (Math.abs(angleDelta(farmer.facing, angleTo)) > FARMER.sightHalfAngle) return false;
  for (const obstacle of obstacles) {
    if (obstacle.blocksSight && segmentHitsRect(farmer.x, farmer.y, turkey.x, turkey.y, obstacle)) {
      return false;
    }
  }
  return true;
}

/**
 * One step of one farmer. Returns 'spotted' the first frame suspicion crosses into a
 * chase (so the caller can sound the alarm), or null.
 */
export function updateFarmer(farmer, turkey, obstacles, dt) {
  const sees = farmerCanSee(farmer, turkey, obstacles);
  let spotted = null;

  if (sees) {
    const dist = distance(farmer.x, farmer.y, turkey.x, turkey.y);
    // Closer birds are spotted faster: a turkey at arm's length is unmistakable.
    const gain = FARMER.suspicionGain * (1.6 - (dist / FARMER.sightRange) * 0.9);
    farmer.suspicion = clamp(farmer.suspicion + gain * dt, 0, 1);
    farmer.lastSeenX = turkey.x;
    farmer.lastSeenY = turkey.y;
    farmer.sinceSeen = 0;
    if (farmer.suspicion >= FARMER.chaseThreshold && farmer.state !== FARMER_CHASE) {
      farmer.state = FARMER_CHASE;
      spotted = 'spotted';
    } else if (farmer.suspicion >= FARMER.suspiciousThreshold && farmer.state === FARMER_PATROL) {
      farmer.state = FARMER_SUSPICIOUS;
    }
  } else {
    farmer.sinceSeen += dt;
    farmer.suspicion = clamp(farmer.suspicion - FARMER.suspicionDecay * dt, 0, 1);
    if (farmer.state === FARMER_CHASE && farmer.sinceSeen > FARMER.chaseMemory) {
      farmer.state = FARMER_SEARCH;
      farmer.searchTimeLeft = FARMER.searchTime;
    } else if (farmer.state === FARMER_SUSPICIOUS && farmer.suspicion < FARMER.suspiciousThreshold) {
      farmer.state = FARMER_PATROL;
    }
  }

  let targetX = farmer.x;
  let targetY = farmer.y;
  let speed = 0;

  if (farmer.state === FARMER_PATROL) {
    const waypoint = farmer.waypoints[farmer.waypointIndex];
    targetX = waypoint.x;
    targetY = waypoint.y;
    speed = FARMER.patrolSpeed;
    if (distance(farmer.x, farmer.y, targetX, targetY) < 10) {
      farmer.waypointIndex = (farmer.waypointIndex + 1) % farmer.waypoints.length;
      farmer.turnPause = 0.4;
    }
  } else if (farmer.state === FARMER_SUSPICIOUS) {
    targetX = farmer.lastSeenX;
    targetY = farmer.lastSeenY;
    speed = FARMER.suspiciousSpeed;
    if (distance(farmer.x, farmer.y, targetX, targetY) < 14) {
      farmer.state = FARMER_SEARCH;
      farmer.searchTimeLeft = FARMER.searchTime;
    }
  } else if (farmer.state === FARMER_CHASE) {
    // Chase the bird itself while it is seen, else the last seen spot: that is how
    // two farmers corner a turkey, one from each side of the last seen spot.
    if (sees) {
      targetX = turkey.x;
      targetY = turkey.y;
    } else {
      targetX = farmer.lastSeenX;
      targetY = farmer.lastSeenY;
    }
    speed = FARMER.chaseSpeed;
  } else if (farmer.state === FARMER_SEARCH) {
    farmer.searchTimeLeft -= dt;
    targetX = farmer.lastSeenX + Math.sin(farmer.searchTimeLeft * 1.7) * 46;
    targetY = farmer.lastSeenY + Math.cos(farmer.searchTimeLeft * 1.3) * 34;
    speed = FARMER.searchSpeed;
    if (farmer.searchTimeLeft <= 0) {
      farmer.state = FARMER_PATROL;
      farmer.suspicion = 0;
    }
  }

  const dx = targetX - farmer.x;
  const dy = targetY - farmer.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 1 && speed > 0) {
    const step = Math.min(dist, speed * dt);
    farmer.x += (dx / dist) * step;
    farmer.y += (dy / dist) * step;
    farmer.walkPhase += step / 22;
    const wantFacing = Math.atan2(dy, dx);
    farmer.facing = turnToward(farmer.facing, wantFacing, 6 * dt);
  } else if (farmer.turnPause > 0) {
    farmer.turnPause -= dt;
    farmer.facing = turnToward(farmer.facing, farmer.facing + 1.1, 1.6 * dt);
  }
  return spotted;
}

/** A loud dash nearby: every farmer in earshot turns suspicious toward the noise. */
export function farmerHearDash(farmer, x, y) {
  if (distance(farmer.x, farmer.y, x, y) > FARMER.hearRadius) return;
  if (farmer.state === FARMER_CHASE) return;
  farmer.lastSeenX = x;
  farmer.lastSeenY = y;
  farmer.suspicion = Math.max(farmer.suspicion, FARMER.suspiciousThreshold + 0.05);
  if (farmer.state === FARMER_PATROL) farmer.state = FARMER_SUSPICIOUS;
}

/** Send a farmer back to his rounds, suspicion cleared (after a hit or a zone change). */
export function farmerReset(farmer) {
  const start = farmer.waypoints[0];
  farmer.x = start.x;
  farmer.y = start.y;
  farmer.waypointIndex = 1 % farmer.waypoints.length;
  farmer.state = FARMER_PATROL;
  farmer.suspicion = 0;
  farmer.sinceSeen = 99;
  farmer.searchTimeLeft = 0;
}
