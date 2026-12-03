// input.js — keyboard and mouse driving. Arrows or WASD steer and pedal; holding the
// mouse steers the car toward the pointer with the throttle on, so the game plays with
// either hand. Space is the handbrake, Enter confirms, R restarts, P pauses.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const STEER_KEYS = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const PEDAL_KEYS = { ArrowUp: 1, KeyW: 1, ArrowDown: -1, KeyS: -1 };

export function createInput(canvas, toLogical) {
  const held = new Set();
  let pendingActions = 0;
  const mouse = { down: false, x: 0, y: 0, clicked: null };

  function onKeyDown(event) {
    if (event.code in STEER_KEYS || event.code in PEDAL_KEYS || event.code === 'Space') event.preventDefault();
    held.add(event.code);
    if (event.code === 'Enter') pendingActions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') pendingActions |= ACTION_PAUSE;
    if (event.code === 'KeyR') pendingActions |= ACTION_RESTART;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function pointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    return toLogical(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
  }

  function onPointerDown(event) {
    const pos = pointerPos(event);
    mouse.down = true;
    mouse.x = pos.x;
    mouse.y = pos.y;
    mouse.clicked = pos;
    pendingActions |= ACTION_CONFIRM;
  }

  function onPointerMove(event) {
    const pos = pointerPos(event);
    mouse.x = pos.x;
    mouse.y = pos.y;
  }

  function onPointerUp() {
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  function controlsFor(car) {
    let steer = 0;
    let throttle = 0;
    for (const code of held) {
      if (code in STEER_KEYS) steer += STEER_KEYS[code];
      if (code in PEDAL_KEYS) throttle += PEDAL_KEYS[code];
    }
    const handbrake = held.has('Space');
    if (mouse.down && car) {
      const wanted = Math.atan2(mouse.y - car.y, mouse.x - car.x);
      let diff = wanted - car.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      steer = Math.max(-1, Math.min(1, diff * 2.2));
      throttle = Math.abs(diff) > 2.4 ? -0.6 : 1;
    }
    return {
      steer: Math.max(-1, Math.min(1, steer)),
      throttle: Math.max(-1, Math.min(1, throttle)),
      handbrake,
    };
  }

  function takeActions() {
    const actions = pendingActions;
    pendingActions = 0;
    return actions;
  }

  function takeClick() {
    const click = mouse.clicked;
    mouse.clicked = null;
    return click;
  }

  function digitPressed() {
    for (const code of ['Digit1', 'Digit2', 'Digit3']) {
      if (held.has(code)) return Number(code.slice(-1)) - 1;
    }
    return -1;
  }

  function trackTogglePressed() {
    return held.has('KeyT');
  }

  return { controlsFor, takeActions, takeClick, digitPressed, trackTogglePressed };
}
