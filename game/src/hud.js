// hud.js — everything written over the race: lap counter, speed readout, position, race
// clock, countdown lights, title screen with car and track choice, and the results panel.
// Panels sit in the screen corners, off the road.

import { FIELD, PALETTE, FONT, RACE, PLAYER_CARS, SPEED_TO_KMH } from './config.js';
import { formatRaceTime } from './race.js';
import { carSpeed } from './car.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_RACE = 'race';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_RESULTS = 'results';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function drawLapCounter(ctx, state) {
  panel(ctx, 14, 12, 196, 74);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 13px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText(state.track.name, 28, 34);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 30px ' + FONT;
  const lap = Math.min(state.player.lap, RACE.laps);
  ctx.fillText('LAP ' + lap + '/' + RACE.laps, 28, 70);
}

function drawSpeedReadout(ctx, state) {
  panel(ctx, FIELD.width - 216, FIELD.height - 92, 202, 78);
  const kmh = Math.round(carSpeed(state.player) * SPEED_TO_KMH);
  ctx.fillStyle = state.player.onTrack ? PALETTE.muted : '#ff8a7a';
  ctx.font = '700 12px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText(state.player.onTrack ? 'SPEED · ON TRACK' : 'SPEED · OFF TRACK!', FIELD.width - 202, FIELD.height - 66);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 40px ' + FONT;
  ctx.textAlign = 'right';
  ctx.fillText(String(kmh), FIELD.width - 78, FIELD.height - 24);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 16px ' + FONT;
  ctx.fillText('km/h', FIELD.width - 28, FIELD.height - 24);
}

function drawPositionAndClock(ctx, race) {
  const state = race.state;
  panel(ctx, FIELD.width - 216, 12, 202, 74);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 30px ' + FONT;
  ctx.textAlign = 'right';
  ctx.fillText('P' + race.playerPosition() + '/' + RACE.fieldSize, FIELD.width - 28, 48);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 15px ' + FONT;
  ctx.fillText(formatRaceTime(state.time), FIELD.width - 28, 72);
  const order = race.standings();
  panel(ctx, 14, FIELD.height - 150, 196, 136);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 13px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('STANDINGS', 28, FIELD.height - 126);
  ctx.font = '700 13px ' + FONT;
  order.forEach((car, i) => {
    ctx.fillStyle = car.isPlayer ? PALETTE.accent : PALETTE.text;
    const name = car.isPlayer ? 'YOU (' + car.spec.name + ')' : car.spec.name;
    const lapNote = car.finished ? 'FIN' : 'L' + Math.min(car.lap, RACE.laps);
    ctx.fillText((i + 1) + '. ' + name + '  ' + lapNote, 28, FIELD.height - 104 + i * 17);
  });
}

function drawCountdown(ctx, state) {
  const remaining = Math.ceil(state.countdown);
  const label = state.countdown > 0.6 ? String(Math.min(3, remaining)) : 'GO!';
  ctx.fillStyle = 'rgba(10,18,24,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = state.countdown <= 3.6 - i * 1.0 ? '#e5534b' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(FIELD.width / 2 - 60 + i * 60, 250, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '900 110px ' + FONT;
  ctx.fillText(label, FIELD.width / 2, 420);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 20px ' + FONT;
  ctx.fillText(state.track.name + ' — ' + RACE.laps + ' laps, brake early for the hairpins', FIELD.width / 2, 470);
}

function drawTitle(ctx, race, bestText) {
  const state = race.state;
  ctx.fillStyle = 'rgba(8,16,22,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '900 64px ' + FONT;
  ctx.fillText('HARBOR LOOP GP', FIELD.width / 2, 128);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 21px ' + FONT;
  ctx.fillText('Three laps. Six cars. One chequered line that means it.', FIELD.width / 2, 164);
  ctx.font = '600 16px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Drive: Arrows / WASD  ·  Mouse: hold to steer  ·  Space: handbrake drift  ·  P: pause', FIELD.width / 2, 192);

  PLAYER_CARS.forEach((car, i) => {
    const x = FIELD.width / 2 - 330 + i * 230;
    const y = 236;
    const chosen = state.carIndex === i;
    ctx.fillStyle = chosen ? 'rgba(255,210,63,0.22)' : PALETTE.panel;
    ctx.strokeStyle = chosen ? PALETTE.accent : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = chosen ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, 200, 132, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(x + 55, y + 16, 90, 34, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 22px ' + FONT;
    ctx.fillText((i + 1) + ' · ' + car.name, x + 100, y + 82);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 13px ' + FONT;
    ctx.fillText(car.blurb, x + 100, y + 104);
    ctx.fillText('top ' + Math.round(car.topSpeed * SPEED_TO_KMH) + ' km/h · grip ' + car.grip.toFixed(1), x + 100, y + 122);
  });

  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 18px ' + FONT;
  ctx.fillText('Track: ' + state.track.name + '   (T or click to swap)', FIELD.width / 2, 420);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 26px ' + FONT;
  ctx.fillText('Press ENTER or click to start the countdown', FIELD.width / 2, 478);
  if (bestText) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 15px ' + FONT;
    ctx.fillText(bestText, FIELD.width / 2, 512);
  }
}

function drawResults(ctx, race) {
  const state = race.state;
  ctx.fillStyle = 'rgba(8,16,22,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 280, 120, 560, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '900 44px ' + FONT;
  ctx.fillText('FINISH — P' + race.playerPosition(), FIELD.width / 2, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 17px ' + FONT;
  ctx.fillText(
    'Your time ' + formatRaceTime(state.player.finishTime) + ' · best lap ' + formatRaceTime(state.player.bestLapTime),
    FIELD.width / 2,
    224,
  );
  ctx.font = '700 16px ' + FONT;
  race.standings().forEach((car, i) => {
    ctx.fillStyle = car.isPlayer ? PALETTE.accent : PALETTE.text;
    const name = car.isPlayer ? 'YOU (' + car.spec.name + ')' : car.spec.name;
    const time = car.finished ? formatRaceTime(car.finishTime) : 'lap ' + Math.min(car.lap, RACE.laps);
    ctx.fillText('P' + (i + 1) + '  ' + name + '   ' + time, FIELD.width / 2, 268 + i * 30);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 15px ' + FONT;
  ctx.fillText('Press R to race again · ENTER for a fresh countdown', FIELD.width / 2, 500);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,16,22,0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '900 56px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
  ctx.font = '700 18px ' + FONT;
  ctx.fillText('P or ENTER to keep racing', FIELD.width / 2, FIELD.height / 2 + 42);
}

export function drawHud(ctx, race, screen, bestText) {
  const state = race.state;
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, race, bestText);
    return;
  }
  drawLapCounter(ctx, state);
  drawSpeedReadout(ctx, state);
  drawPositionAndClock(ctx, race);
  if (state.phase === 'countdown') drawCountdown(ctx, state);
  if (screen === SCREEN_PAUSED) drawPaused(ctx);
  if (screen === SCREEN_RESULTS) drawResults(ctx, race);
}

/** Click targets on the title screen: three car cards and the track line. */
export function titleClickTarget(x, y) {
  for (let i = 0; i < PLAYER_CARS.length; i += 1) {
    const cx = FIELD.width / 2 - 330 + i * 230;
    if (x >= cx && x <= cx + 200 && y >= 236 && y <= 368) return { kind: 'car', index: i };
  }
  if (y >= 398 && y <= 438 && x >= FIELD.width / 2 - 320 && x <= FIELD.width / 2 + 320) return { kind: 'track' };
  return { kind: 'start' };
}
