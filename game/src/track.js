// track.js — the two circuits of Harbor Loop GP and the geometry every other file uses.
// A circuit is a closed Catmull-Rom loop through hand-placed control points, sampled into a
// centreline of points with headings and curvature. Cars ask this file where they are on the
// lap, whether they are on the asphalt, and where the start grid and checkpoints sit.

import { RACE } from './config.js';

const SAMPLE_STEP = 7;

const TRACK_DEFS = [
  {
    id: 'harbor',
    name: 'HARBOR LOOP',
    theme: 'harbor',
    points: [
      [470, 608], [700, 616], [920, 592], [1080, 500], [1124, 372], [1040, 248],
      [884, 186], [712, 214], [566, 148], [402, 116], [252, 164], [158, 288],
      [176, 432], [300, 538],
    ],
  },
  {
    id: 'canyon',
    name: 'CANYON SWITCHBACK',
    theme: 'canyon',
    points: [
      [470, 600], [720, 606], [940, 548], [1036, 424], [908, 332], [1030, 222],
      [852, 128], [632, 182], [474, 108], [300, 148], [198, 278], [322, 382],
      [224, 502], [420, 578],
    ],
  },
];

export const TRACK_COUNT = TRACK_DEFS.length;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildCentreline(controlPoints) {
  const raw = [];
  const n = controlPoints.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = controlPoints[(i - 1 + n) % n];
    const p1 = controlPoints[i];
    const p2 = controlPoints[(i + 1) % n];
    const p3 = controlPoints[(i + 2) % n];
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const steps = Math.max(6, Math.round(segLen / SAMPLE_STEP));
    for (let s = 0; s < steps; s += 1) raw.push(catmullRom(p0, p1, p2, p3, s / steps));
  }
  const samples = [];
  let length = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const [x, y] = raw[i];
    const [nx, ny] = raw[(i + 1) % raw.length];
    const seg = Math.hypot(nx - x, ny - y);
    samples.push({ x, y, s: length, heading: Math.atan2(ny - y, nx - x), curve: 0 });
    length += seg;
  }
  for (let i = 0; i < samples.length; i += 1) {
    const ahead = samples[(i + 10) % samples.length];
    let turn = ahead.heading - samples[i].heading;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    samples[i].curve = Math.abs(turn);
  }
  return { samples, length };
}

export function createTrack(index) {
  const def = TRACK_DEFS[((index % TRACK_COUNT) + TRACK_COUNT) % TRACK_COUNT];
  const { samples, length } = buildCentreline(def.points);
  const checkpoints = RACE.checkpointFractions.map((f) => Math.floor(f * samples.length));
  return {
    id: def.id,
    name: def.name,
    theme: def.theme,
    samples,
    length,
    width: RACE.trackWidth,
    checkpoints,
  };
}

/** The centreline sample a given distance along the lap (wraps). */
export function sampleAtDistance(track, distance) {
  const wrapped = ((distance % track.length) + track.length) % track.length;
  let lo = 0;
  let hi = track.samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (track.samples[mid].s <= wrapped) lo = mid;
    else hi = mid - 1;
  }
  return track.samples[lo];
}

/** Nearest centreline sample to (x, y), searching a window around a hint index. */
export function nearestSample(track, x, y, hint) {
  const n = track.samples.length;
  let best = hint;
  let bestDist = Infinity;
  for (let offset = -40; offset <= 40; offset += 1) {
    const i = (((hint + offset) % n) + n) % n;
    const dx = track.samples[i].x - x;
    const dy = track.samples[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return { index: best, distance: Math.sqrt(bestDist) };
}

export function isOnTrack(track, distanceFromCentre) {
  return distanceFromCentre <= track.width / 2;
}

/** Grid slot pose for a car: two columns behind the start line, facing along the track. */
export function gridPose(track, slot) {
  const back = 26 + Math.floor(slot / 2) * 44;
  const side = slot % 2 === 0 ? -20 : 20;
  const sample = sampleAtDistance(track, track.length - back);
  const px = -Math.sin(sample.heading);
  const py = Math.cos(sample.heading);
  return {
    x: sample.x + px * side,
    y: sample.y + py * side,
    heading: sample.heading,
    sampleIndex: track.samples.indexOf(sample),
  };
}

/** Start/finish line endpoints across the track at distance zero. */
export function startLine(track) {
  const sample = track.samples[0];
  const px = -Math.sin(sample.heading);
  const py = Math.cos(sample.heading);
  const half = track.width / 2;
  return {
    x1: sample.x - px * half,
    y1: sample.y - py * half,
    x2: sample.x + px * half,
    y2: sample.y + py * half,
    heading: sample.heading,
  };
}
