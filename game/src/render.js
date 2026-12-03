// render.js — paints the circuit and the cars. The whole track fits the frame: grass or
// canyon floor, a kerbed asphalt ribbon following the centreline, a chequered start/finish
// line, direction chevrons, skid marks, and six cars told apart by silhouette and colour.

import { FIELD, PALETTE } from './config.js';
import { startLine } from './track.js';
import { carSpeed } from './car.js';

function traceCentreline(ctx, track, close) {
  const samples = track.samples;
  ctx.beginPath();
  ctx.moveTo(samples[0].x, samples[0].y);
  for (let i = 1; i < samples.length; i += 1) ctx.lineTo(samples[i].x, samples[i].y);
  if (close) ctx.closePath();
}

function drawGround(ctx, track) {
  ctx.fillStyle = track.theme === 'canyon' ? PALETTE.sand : PALETTE.grass;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = track.theme === 'canyon' ? 'rgba(160,110,50,0.25)' : PALETTE.grassDark;
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 173) % FIELD.width;
    const y = (i * 257) % FIELD.height;
    ctx.beginPath();
    ctx.ellipse(x, y, 60 + (i % 4) * 22, 26 + (i % 3) * 10, i * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (track.theme === 'harbor') {
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.ellipse(640, 368, 300, 128, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HARBOR BAY', 640, 374);
  } else {
    ctx.fillStyle = 'rgba(120,70,30,0.35)';
    ctx.beginPath();
    ctx.ellipse(640, 368, 290, 120, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(90,50,20,0.6)';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DRY GULCH', 640, 374);
  }
}

function drawKerbs(ctx, track) {
  const samples = track.samples;
  const half = track.width / 2 + 7;
  ctx.lineWidth = 14;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < samples.length; i += 2) {
      const a = samples[i];
      const b = samples[(i + 2) % samples.length];
      const pax = -Math.sin(a.heading) * half * side;
      const pay = Math.cos(a.heading) * half * side;
      const pbx = -Math.sin(b.heading) * half * side;
      const pby = Math.cos(b.heading) * half * side;
      ctx.strokeStyle = Math.floor(i / 2) % 2 === 0 ? PALETTE.kerbRed : PALETTE.kerbWhite;
      ctx.beginPath();
      ctx.moveTo(a.x + pax, a.y + pay);
      ctx.lineTo(b.x + pbx, b.y + pby);
      ctx.stroke();
    }
  }
}

function drawAsphalt(ctx, track) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  traceCentreline(ctx, track, true);
  ctx.strokeStyle = PALETTE.asphaltEdge;
  ctx.lineWidth = track.width + 6;
  ctx.stroke();
  traceCentreline(ctx, track, true);
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = track.width;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232,230,223,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 22]);
  traceCentreline(ctx, track, true);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawStartFinish(ctx, track) {
  const line = startLine(track);
  const dx = line.x2 - line.x1;
  const dy = line.y2 - line.y1;
  const cols = 8;
  const rows = 2;
  const fx = Math.cos(line.heading);
  const fy = Math.sin(line.heading);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f4f1ea';
      const bx = line.x1 + (dx * c) / cols + fx * (r * 9 - 9);
      const by = line.y1 + (dy * c) / cols + fy * (r * 9 - 9);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + dx / cols, by + dy / cols);
      ctx.lineTo(bx + dx / cols + fx * 9, by + dy / cols + fy * 9);
      ctx.lineTo(bx + fx * 9, by + fy * 9);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(line.x1 + dx / 2, line.y1 + dy / 2);
  ctx.rotate(line.heading);
  ctx.fillText('START / FINISH', 0, -16);
  ctx.restore();
}

function drawChevrons(ctx, track) {
  ctx.fillStyle = 'rgba(255,210,63,0.8)';
  const samples = track.samples;
  for (let i = 12; i < samples.length; i += 42) {
    const s = samples[i];
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.heading);
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawSkids(ctx, skids) {
  ctx.strokeStyle = 'rgba(18,18,22,0.55)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const skid of skids) {
    ctx.globalAlpha = Math.max(0, Math.min(1, skid.life));
    ctx.beginPath();
    ctx.moveTo(skid.x1, skid.y1);
    ctx.lineTo(skid.x2, skid.y2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawCarShape(ctx, car) {
  const spec = car.spec;
  ctx.fillStyle = '#16181d';
  const wheel = (x, y) => ctx.fillRect(x - 4, y - 3, 8, 6);
  wheel(-10, -10);
  wheel(8, -10);
  wheel(-10, 7);
  wheel(8, 7);
  ctx.fillStyle = spec.color;
  ctx.strokeStyle = spec.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (spec.shape === 'wedge') {
    ctx.moveTo(17, 0);
    ctx.lineTo(6, -8);
    ctx.lineTo(-13, -8);
    ctx.lineTo(-15, 0);
    ctx.lineTo(-13, 8);
    ctx.lineTo(6, 8);
  } else if (spec.shape === 'buggy') {
    ctx.moveTo(13, -6);
    ctx.lineTo(13, 6);
    ctx.lineTo(-12, 7);
    ctx.lineTo(-12, -7);
  } else {
    ctx.moveTo(16, -7);
    ctx.lineTo(16, 7);
    ctx.lineTo(-15, 8);
    ctx.lineTo(-15, -8);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = spec.dark;
  if (spec.shape === 'wedge') ctx.fillRect(-4, -5, 9, 10);
  else if (spec.shape === 'buggy') {
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-13, -9, 4, 18);
  } else ctx.fillRect(-9, -6, 12, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(11, -6, 3, 3);
  ctx.fillRect(11, 3, 3, 3);
  if (spec.shape === 'muscle') {
    ctx.fillStyle = spec.dark;
    ctx.fillRect(-16, -9, 4, 18);
  }
}

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  if (car.isPlayer) {
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawCarShape(ctx, car);
  ctx.restore();
  if (car.slip > 60 && carSpeed(car) > 80) {
    ctx.fillStyle = PALETTE.smoke;
    ctx.beginPath();
    ctx.arc(car.x - Math.cos(car.heading) * 14, car.y - Math.sin(car.heading) * 14, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(10,18,24,0.75)';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = car.isPlayer ? 'YOU' : car.spec.name;
  const w = ctx.measureText(label).width + 8;
  ctx.fillRect(car.x - w / 2, car.y - 30, w, 13);
  ctx.fillStyle = car.isPlayer ? PALETTE.accent : PALETTE.text;
  ctx.fillText(label, car.x, car.y - 20);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    return scale;
  }

  function drawWorld(state) {
    const scale = canvas.width / FIELD.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawGround(ctx, state.track);
    drawKerbs(ctx, state.track);
    drawAsphalt(ctx, state.track);
    drawChevrons(ctx, state.track);
    drawStartFinish(ctx, state.track);
    drawSkids(ctx, state.skids);
    const ordered = [...state.cars].sort((a, b) => a.y - b.y);
    for (const car of ordered) drawCar(ctx, car);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { ctx, fitCanvas, drawWorld };
}

export function toLogicalFactory(canvas) {
  return function toLogical(clientX, clientY, rectWidth, rectHeight) {
    return {
      x: (clientX / rectWidth) * FIELD.width,
      y: (clientY / rectHeight) * FIELD.height,
    };
  };
}
