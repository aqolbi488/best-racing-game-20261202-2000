// car.js — one car's body and arcade physics: throttle, brake and steering feed a velocity
// vector whose sideways part is scrubbed by grip, so hard steering at speed becomes a visible
// drift. Grass drags hard, the handbrake loosens the rear, and sliding lays skid marks.

export function createCar(spec, pose, isPlayer) {
  return {
    spec,
    isPlayer,
    x: pose.x,
    y: pose.y,
    heading: pose.heading,
    vx: 0,
    vy: 0,
    sampleIndex: pose.sampleIndex,
    distFromCentre: 0,
    onTrack: true,
    slip: 0,
    lap: 1,
    nextCheckpoint: 0,
    lapStartTime: 0,
    lastLapTime: 0,
    bestLapTime: 0,
    finished: false,
    finishTime: 0,
    progress: 0,
    skidCooldown: 0,
  };
}

export function carSpeed(car) {
  return Math.hypot(car.vx, car.vy);
}

export function forwardSpeed(car) {
  return car.vx * Math.cos(car.heading) + car.vy * Math.sin(car.heading);
}

/**
 * Advance one car by dt. controls: { throttle: -1..1, steer: -1..1, handbrake: bool }.
 * Returns skid segments to draw when the tyres are sliding.
 */
export function stepCar(car, controls, dt, skids) {
  const spec = car.spec;
  const fx = Math.cos(car.heading);
  const fy = Math.sin(car.heading);
  const fSpeed = car.vx * fx + car.vy * fy;
  const speed = carSpeed(car);

  const steerAuthority = Math.min(1, Math.abs(fSpeed) / 90) * (fSpeed < 0 ? -1 : 1);
  car.heading += controls.steer * spec.turnRate * steerAuthority * dt * (controls.handbrake ? 1.35 : 1);

  const nfx = Math.cos(car.heading);
  const nfy = Math.sin(car.heading);

  if (controls.throttle > 0) {
    const room = Math.max(0, 1 - fSpeed / spec.topSpeed);
    car.vx += nfx * spec.accel * controls.throttle * (0.35 + 0.65 * room) * dt;
    car.vy += nfy * spec.accel * controls.throttle * (0.35 + 0.65 * room) * dt;
  } else if (controls.throttle < 0) {
    if (fSpeed > 12) {
      car.vx -= nfx * spec.brake * dt;
      car.vy -= nfy * spec.brake * dt;
    } else {
      car.vx -= nfx * spec.accel * 0.45 * dt;
      car.vy -= nfy * spec.accel * 0.45 * dt;
    }
  }

  const fwd = car.vx * nfx + car.vy * nfy;
  const latX = car.vx - nfx * fwd;
  const latY = car.vy - nfy * fwd;
  const latSpeed = Math.hypot(latX, latY);
  car.slip = latSpeed;

  let grip = spec.grip;
  if (controls.handbrake) grip *= 0.32;
  if (!car.onTrack) grip *= 0.8;
  const keep = Math.exp(-grip * dt);
  car.vx = nfx * fwd + latX * keep;
  car.vy = nfy * fwd + latY * keep;

  const drag = car.onTrack ? 0.22 : 1.5;
  const dragKeep = Math.exp(-drag * dt);
  car.vx *= dragKeep;
  car.vy *= dragKeep;
  if (!car.onTrack) {
    const cap = spec.topSpeed * 0.42;
    const s = carSpeed(car);
    if (s > cap) {
      car.vx *= cap / s;
      car.vy *= cap / s;
    }
  }

  const oldX = car.x;
  const oldY = car.y;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.x = Math.max(14, Math.min(1266, car.x));
  car.y = Math.max(14, Math.min(706, car.y));

  car.skidCooldown -= dt;
  if (latSpeed > 55 && speed > 70 && car.skidCooldown <= 0) {
    const px = -Math.sin(car.heading);
    const py = Math.cos(car.heading);
    skids.push({ x1: oldX - px * 6, y1: oldY - py * 6, x2: car.x - px * 6, y2: car.y - py * 6, life: 1 });
    skids.push({ x1: oldX + px * 6, y1: oldY + py * 6, x2: car.x + px * 6, y2: car.y + py * 6, life: 1 });
    car.skidCooldown = 0.03;
  }
}

/** Soft circle collision between two cars: they push apart and trade a little speed. */
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = 26;
  if (dist === 0 || dist >= minDist) return;
  const push = (minDist - dist) / 2;
  const ux = dx / dist;
  const uy = dy / dist;
  a.x -= ux * push;
  a.y -= uy * push;
  b.x += ux * push;
  b.y += uy * push;
  const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
  if (rel < 0) {
    const impulse = -rel * 0.45;
    a.vx -= ux * impulse;
    a.vy -= uy * impulse;
    b.vx += ux * impulse;
    b.vy += uy * impulse;
  }
}
