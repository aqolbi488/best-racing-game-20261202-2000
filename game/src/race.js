// race.js — the race itself: grid, countdown, laps counted through checkpoint gates in
// order, live positions from lap-plus-distance progress, and the finish. The start/finish
// line only counts once every checkpoint of the lap has been crossed, so cutting across
// the infield never gains a lap.

import { RACE, PLAYER_CARS, RIVAL_CARS } from './config.js';
import { createTrack, gridPose, nearestSample, isOnTrack } from './track.js';
import { createCar, stepCar, collideCars } from './car.js';
import { aiControls, rubberBandFor } from './ai.js';
import { randomRange } from './random.js';

export const PHASE_GRID = 'grid';
export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACING = 'racing';
export const PHASE_FINISHED = 'finished';

export function createRace(nextRandom) {
  const state = {
    trackIndex: 0,
    carIndex: 0,
    track: null,
    cars: [],
    player: null,
    phase: PHASE_GRID,
    countdown: RACE.countdownSeconds,
    time: 0,
    skids: [],
    events: [],
  };

  function buildField() {
    state.track = createTrack(state.trackIndex);
    state.cars = [];
    const playerSpec = { ...PLAYER_CARS[state.carIndex] };
    const player = createCar(playerSpec, gridPose(state.track, 5), true);
    player.laneOffset = 0;
    player.drifty = false;
    state.player = player;
    state.cars.push(player);
    RIVAL_CARS.forEach((rival, i) => {
      const spec = {
        name: rival.name,
        topSpeed: 330 * rival.pace + randomRange(nextRandom, -4, 4),
        accel: 232 * rival.pace,
        brake: 330,
        grip: 7.4,
        turnRate: 3.05,
        color: rival.color,
        dark: rival.dark,
        shape: rival.shape,
      };
      const car = createCar(spec, gridPose(state.track, i), false);
      car.skill = rival.pace;
      car.laneOffset = randomRange(nextRandom, -16, 16);
      car.drifty = i === 2;
      state.cars.push(car);
    });
    for (const car of state.cars) {
      const near = nearestSample(state.track, car.x, car.y, car.sampleIndex);
      car.sampleIndex = near.index;
      car.distFromCentre = near.distance;
      car.onTrack = isOnTrack(state.track, near.distance);
      car.progress = progressOf(car);
    }
  }

  function progressOf(car) {
    const sample = state.track.samples[car.sampleIndex];
    const lapBase = (car.lap - 1) * state.track.length;
    const beforeLine = sample.s > state.track.length * 0.8 && car.nextCheckpoint === 0 && car.lap === 1 && state.time < 2;
    return lapBase + sample.s - (beforeLine ? state.track.length : 0);
  }

  function updateProgress(car) {
    const near = nearestSample(state.track, car.x, car.y, car.sampleIndex);
    car.sampleIndex = near.index;
    car.distFromCentre = near.distance;
    car.onTrack = isOnTrack(state.track, near.distance);
    const gates = state.track.checkpoints;
    if (car.nextCheckpoint < gates.length) {
      if (Math.abs(near.index - gates[car.nextCheckpoint]) <= 3) car.nextCheckpoint += 1;
    } else if (near.index <= 3 || near.index >= state.track.samples.length - 2) {
      car.nextCheckpoint = 0;
      const lapTime = state.time - car.lapStartTime;
      car.lastLapTime = lapTime;
      if (car.bestLapTime === 0 || lapTime < car.bestLapTime) car.bestLapTime = lapTime;
      car.lapStartTime = state.time;
      if (car.lap >= RACE.laps) {
        car.finished = true;
        car.finishTime = state.time;
        if (car.isPlayer) {
          state.phase = PHASE_FINISHED;
          state.events.push('player-finished');
        }
      } else {
        car.lap += 1;
        if (car.isPlayer) state.events.push('lap');
      }
    }
    car.progress = progressOf(car);
  }

  function standings() {
    return [...state.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
  }

  function playerPosition() {
    return standings().indexOf(state.player) + 1;
  }

  function reset(trackIndex, carIndex) {
    state.trackIndex = trackIndex;
    state.carIndex = carIndex;
    state.phase = PHASE_COUNTDOWN;
    state.countdown = RACE.countdownSeconds;
    state.time = 0;
    state.skids = [];
    state.events = [];
    buildField();
  }

  function step(dt, playerControls, autopilotPlayer) {
    state.events = [];
    if (state.phase === PHASE_COUNTDOWN) {
      state.countdown -= dt;
      if (state.countdown <= 0) {
        state.phase = PHASE_RACING;
        state.events.push('go');
        for (const car of state.cars) car.lapStartTime = 0;
      }
      return;
    }
    if (state.phase !== PHASE_RACING && state.phase !== PHASE_FINISHED) return;
    state.time += dt;
    const playerProgress = state.player.progress;
    for (const car of state.cars) {
      let controls;
      if (car.isPlayer && !autopilotPlayer) {
        controls = playerControls;
      } else {
        const skill = car.isPlayer ? 0.985 : car.skill;
        const band = car.isPlayer ? 1 : rubberBandFor(car.progress, playerProgress, state.track.length);
        controls = aiControls(car, state.track, skill, band);
      }
      if (state.phase === PHASE_FINISHED && car.isPlayer) {
        controls = { throttle: 0, steer: controls.steer, handbrake: false };
      }
      stepCar(car, controls, dt, state.skids);
    }
    for (let i = 0; i < state.cars.length; i += 1) {
      for (let j = i + 1; j < state.cars.length; j += 1) collideCars(state.cars[i], state.cars[j]);
    }
    for (const car of state.cars) updateProgress(car);
    for (const skid of state.skids) skid.life -= dt * 0.05;
    state.skids = state.skids.filter((s) => s.life > 0).slice(-900);
  }

  buildField();
  return { state, reset, step, standings, playerPosition };
}

export function formatRaceTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.-';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  const whole = Math.floor(rest);
  const tenth = Math.floor((rest - whole) * 10);
  return minutes + ':' + String(whole).padStart(2, '0') + '.' + tenth;
}
