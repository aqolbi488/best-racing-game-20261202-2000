// shots.js — the staged scenes behind ?shot=cover|grid|drift|finish. Each scene runs the
// real race forward with the AI driving the player's car too, so every screenshot is a frame
// the game itself produced: the cover mid-race on lap 2, the grid under the countdown
// lights, a handbrake drift laying skid marks, and the finish with the results panel.

import { STEP, RACE } from './config.js';
import { PHASE_COUNTDOWN, PHASE_FINISHED } from './race.js';
import { aiControls } from './ai.js';
import { carSpeed } from './car.js';

const MAX_STEPS = 60 * 240;

function runUntil(race, predicate) {
  for (let i = 0; i < MAX_STEPS; i += 1) {
    race.step(STEP, null, true);
    if (predicate(race.state)) break;
  }
}

function skipCountdown(race) {
  for (let i = 0; i < 60 * 6 && race.state.phase === PHASE_COUNTDOWN; i += 1) {
    race.step(STEP, null, true);
  }
}

/**
 * Stage the named scene in `race` and return the HUD screen to draw over it.
 * Unknown names stage the cover.
 */
export function stageShot(name, race) {
  race.reset(0, 0);
  if (name === 'grid') {
    for (let i = 0; i < 30; i += 1) race.step(STEP, null, true);
    return 'race';
  }
  skipCountdown(race);
  if (name === 'drift') {
    // Drive the player's car with the AI's steering but the handbrake pulled through
    // every real corner, so the frame catches a genuine slide with skid marks down.
    for (let i = 0; i < MAX_STEPS; i += 1) {
      const s = race.state;
      const controls = aiControls(s.player, s.track, 0.985, 1);
      const curve = s.track.samples[s.player.sampleIndex].curve;
      if (curve > 0.3 && carSpeed(s.player) > 115) controls.handbrake = true;
      race.step(STEP, controls, false);
      if (s.time > 6 && s.skids.length > 22 && s.player.slip > 60) break;
    }
    return 'race';
  }
  if (name === 'finish') {
    runUntil(race, (s) => s.phase === PHASE_FINISHED);
    return 'results';
  }
  // Cover: the moment the player crosses the start/finish line to begin lap 2 at speed,
  // with the pack around and every HUD readout live.
  runUntil(race, (s) => s.player.lap >= 2 && s.player.nextCheckpoint === 0);
  for (let i = 0; i < 26; i += 1) race.step(STEP, null, true);
  return 'race';
}

export function autopilotControls(race) {
  return aiControls(race.state.player, race.state.track, 0.985, 1);
}

export { RACE };
