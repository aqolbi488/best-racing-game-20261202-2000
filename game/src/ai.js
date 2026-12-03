// ai.js — the rival drivers (and the autopilot that stages screenshot scenes).
// Each driver aims at a point ahead on the centreline and brakes early for the curvature
// coming up, so hairpins reward braking before the turn. A gentle rubber band keeps the
// field close for a whole race without ever teleporting anyone.

import { sampleAtDistance } from './track.js';
import { forwardSpeed } from './car.js';

function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

/** Target speed for the curvature ahead: straights flat out, hairpins down to a crawl. */
export function cornerSpeed(car, track) {
  const here = track.samples[car.sampleIndex];
  let worst = 0;
  for (let d = 30; d <= 190; d += 32) {
    const ahead = sampleAtDistance(track, here.s + d);
    worst = Math.max(worst, ahead.curve * (1 - d / 420));
  }
  const hairpin = 118;
  const flat = car.spec.topSpeed;
  return flat - (flat - hairpin) * Math.min(1, worst / 0.85);
}

/**
 * Controls for one AI-driven car. skill scales pace; rubberBand nudges pace toward the
 * player's progress so races stay close (bounded, so a good lap still pulls away).
 */
export function aiControls(car, track, skill, rubberBand) {
  const here = track.samples[car.sampleIndex];
  const speed = forwardSpeed(car);
  const lookahead = 46 + Math.max(0, speed) * 0.42;
  const target = sampleAtDistance(track, here.s + lookahead);
  const laneOffset = car.laneOffset ?? 0;
  const px = -Math.sin(target.heading);
  const py = Math.cos(target.heading);
  const tx = target.x + px * laneOffset;
  const ty = target.y + py * laneOffset;

  const wanted = Math.atan2(ty - car.y, tx - car.x);
  const diff = wrapAngle(wanted - car.heading);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  const pace = skill * rubberBand;
  const targetSpeed = cornerSpeed(car, track) * pace;
  let throttle = 0;
  if (speed < targetSpeed - 6) throttle = 1;
  else if (speed > targetSpeed + 14) throttle = -1;

  const handbrake = Math.abs(diff) > 0.85 && speed > 170 && car.drifty === true;
  return { throttle, steer, handbrake };
}

/** Bounded rubber band: cars far behind gain a little, cars far ahead give a little back. */
export function rubberBandFor(carProgress, playerProgress, trackLength) {
  const gapLaps = (playerProgress - carProgress) / trackLength;
  return 1 + Math.max(-0.045, Math.min(0.06, gapLaps * 0.35));
}
