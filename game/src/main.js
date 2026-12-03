// main.js — boot and the one loop for Harbor Loop GP. Input is read every frame, the race
// advances in fixed 1/60 s steps, and the renderer paints the circuit, the cars and the HUD.
// Screens: title (pick a car and a track), race (countdown, three laps, finish), paused,
// results. ?seed=N fixes the rivals' pace; ?shot=cover|grid|drift|finish stages a scene
// and sets window.__shotReady for a screenshot. window.__race exposes live state so the
// game can be play-tested automatically (lap counter, speed, phase).

import { STEP, BEST_KEY, PLAYER_CARS } from './config.js';
import { createRandom } from './random.js';
import { createRace, PHASE_FINISHED } from './race.js';
import { TRACK_COUNT } from './track.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART } from './input.js';
import { createRenderer, toLogicalFactory } from './render.js';
import { drawHud, titleClickTarget, SCREEN_TITLE, SCREEN_RACE, SCREEN_PAUSED, SCREEN_RESULTS } from './hud.js';
import { stageShot } from './shots.js';
import { carSpeed } from './car.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const race = createRace(createRandom(seed));
const renderer = createRenderer(canvas);
renderer.fitCanvas();
window.addEventListener('resize', () => renderer.fitCanvas());

window.__race = {
  get state() {
    const s = race.state;
    const here = s.track.samples[s.player.sampleIndex];
    const ahead = s.track.samples[(s.player.sampleIndex + 14) % s.track.samples.length];
    return {
      phase: s.phase,
      time: s.time,
      track: s.track.name,
      playerLap: s.player.lap,
      playerSpeedKmh: Math.round(carSpeed(s.player) * 0.58),
      playerPosition: race.playerPosition(),
      playerFinished: s.player.finished,
      playerBestLap: s.player.bestLapTime,
      playerX: s.player.x,
      playerY: s.player.y,
      playerHeading: s.player.heading,
      playerOnTrack: s.player.onTrack,
      targetX: ahead.x,
      targetY: ahead.y,
      trackLength: s.track.length,
      hereS: here.s,
      cars: s.cars.map((c) => ({ name: c.isPlayer ? 'YOU' : c.spec.name, lap: c.lap, finished: c.finished })),
    };
  },
};

function readBestText() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (!raw) return '';
    const best = JSON.parse(raw);
    return 'Best finish: P' + best.position + ' in ' + best.time + ' (' + best.car + ', ' + best.track + ')';
  } catch {
    return '';
  }
}

function saveBest() {
  try {
    const s = race.state;
    const entry = {
      position: race.playerPosition(),
      time: s.player.finishTime.toFixed(1) + 's',
      car: s.player.spec.name,
      track: s.track.name,
    };
    const raw = window.localStorage.getItem(BEST_KEY);
    const old = raw ? JSON.parse(raw) : null;
    if (!old || entry.position < old.position) window.localStorage.setItem(BEST_KEY, JSON.stringify(entry));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function paint(screen, bestText) {
  renderer.drawWorld(race.state);
  const scale = canvas.width / 1280;
  renderer.ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawHud(renderer.ctx, race, screen, bestText);
  renderer.ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function runShot(name) {
  const screen = stageShot(name, race);
  let painted = 0;
  function frame() {
    paint(screen, '');
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function runGame() {
  const input = createInput(canvas, toLogicalFactory(canvas));
  let screen = SCREEN_TITLE;
  let bestText = readBestText();
  let accumulator = 0;
  let last = performance.now();
  let trackToggleWasDown = false;
  let announcedLap = 1;

  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    race.reset(race.state.trackIndex, race.state.carIndex);
    accumulator = 0;
    announcedLap = 1;
    screen = SCREEN_RACE;
    announce('Countdown. Three laps on ' + race.state.track.name + '.');
  }

  function handleTitleInput() {
    const digit = input.digitPressed();
    if (digit >= 0 && digit < PLAYER_CARS.length) race.state.carIndex = digit;
    const toggle = input.trackTogglePressed();
    if (toggle && !trackToggleWasDown) {
      race.state.trackIndex = (race.state.trackIndex + 1) % TRACK_COUNT;
      race.reset(race.state.trackIndex, race.state.carIndex);
      race.state.phase = 'grid';
    }
    trackToggleWasDown = toggle;
    const click = input.takeClick();
    if (click) {
      const target = titleClickTarget(click.x, click.y);
      if (target.kind === 'car') race.state.carIndex = target.index;
      else if (target.kind === 'track') {
        race.state.trackIndex = (race.state.trackIndex + 1) % TRACK_COUNT;
        race.reset(race.state.trackIndex, race.state.carIndex);
        race.state.phase = 'grid';
      } else startRace();
      input.takeActions();
      return;
    }
    if (input.takeActions() & ACTION_CONFIRM) startRace();
  }

  function handleRaceInput() {
    const actions = input.takeActions();
    input.takeClick();
    if (actions & ACTION_RESTART) {
      startRace();
      return;
    }
    if (screen === SCREEN_RACE && actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
      screen = SCREEN_RACE;
      announce('Racing.');
    } else if (screen === SCREEN_RESULTS && actions & ACTION_CONFIRM) {
      startRace();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_TITLE) {
      handleTitleInput();
      accumulator = 0;
    } else {
      handleRaceInput();
      if (screen === SCREEN_RACE || screen === SCREEN_RESULTS) {
        while (accumulator >= STEP) {
          const controls = input.controlsFor(race.state.player);
          race.step(STEP, controls, false);
          accumulator -= STEP;
          if (race.state.player.lap > announcedLap) {
            announcedLap = race.state.player.lap;
            announce('Lap ' + announcedLap + ' of 3. Position ' + race.playerPosition() + '.');
          }
          if (race.state.phase === PHASE_FINISHED && screen === SCREEN_RACE) {
            screen = SCREEN_RESULTS;
            saveBest();
            bestText = readBestText();
            announce('Finished in position ' + race.playerPosition() + '.');
          }
        }
      } else {
        accumulator = 0;
      }
    }
    paint(screen, bestText);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_RACE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  race.state.phase = 'grid';
  announce('Harbor Loop GP. Pick a car with 1, 2 or 3, then press Enter to race.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
