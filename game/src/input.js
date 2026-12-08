// Keyboard, mouse and on-screen touch input. Movement is a held vector; shoot and
// pass are edge-triggered and consumed by the main loop each frame. Losing window
// focus releases every held key so a player never runs on unattended.
import { VIEW } from './config.js';

const KEYS = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

export function createInput(canvas) {
  const held = new Set();
  const state = {
    mx: 0,
    my: 0,
    sprint: false,
    shoot: false,
    pass: false,
    confirm: false,
    aim: null,
    pointer: { x: VIEW.width / 2, y: VIEW.height / 2 },
  };

  function updateVector() {
    const left = held.has('left') ? 1 : 0;
    const right = held.has('right') ? 1 : 0;
    const up = held.has('up') ? 1 : 0;
    const down = held.has('down') ? 1 : 0;
    state.mx = right - left;
    state.my = down - up;
  }

  function releaseAll() {
    held.clear();
    state.sprint = false;
    updateVector();
  }

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW.width,
      y: ((clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  function padHit(x, y) {
    const cy = VIEW.height - 96;
    const pads = [
      { key: 'up', x: 96, y: cy - 44 },
      { key: 'down', x: 96, y: cy + 44 },
      { key: 'left', x: 52, y: cy },
      { key: 'right', x: 140, y: cy },
    ];
    for (const pad of pads) {
      if (Math.hypot(x - pad.x, y - pad.y) < 30) return pad.key;
    }
    if (x > VIEW.width - 232 && x < VIEW.width - 148 && y > cy - 26 && y < cy + 26) return 'shootBtn';
    if (x > VIEW.width - 136 && x < VIEW.width - 52 && y > cy - 26 && y < cy + 26) return 'passBtn';
    return null;
  }

  const activePads = new Set();

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const dir = KEYS[event.code];
    if (dir) {
      held.add(dir);
      updateVector();
      event.preventDefault();
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') state.sprint = true;
    if (event.code === 'Space') {
      state.shoot = true;
      state.aim = { ...state.pointer };
      event.preventDefault();
    }
    if (event.code === 'KeyF' || event.code === 'KeyE') state.pass = true;
    if (event.code === 'Enter') state.confirm = true;
  });

  window.addEventListener('keyup', (event) => {
    const dir = KEYS[event.code];
    if (dir) {
      held.delete(dir);
      updateVector();
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') state.sprint = false;
  });

  window.addEventListener('blur', releaseAll);

  canvas.addEventListener('pointermove', (event) => {
    state.pointer = toGame(event.clientX, event.clientY);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toGame(event.clientX, event.clientY);
    state.pointer = point;
    const hit = padHit(point.x, point.y);
    if (hit === 'shootBtn') {
      state.shoot = true;
      state.aim = { ...state.pointer };
    } else if (hit === 'passBtn') {
      state.pass = true;
    } else if (hit) {
      activePads.add(hit);
      held.add(hit);
      updateVector();
    } else {
      // A click on the pitch shoots toward the click; a click on a menu confirms it.
      state.shoot = true;
      state.aim = { ...point };
      state.confirm = true;
    }
  });

  function releasePad(event) {
    const point = toGame(event.clientX, event.clientY);
    const hit = padHit(point.x, point.y);
    if (hit && activePads.has(hit)) {
      activePads.delete(hit);
      held.delete(hit);
      updateVector();
    }
  }
  canvas.addEventListener('pointerup', releasePad);
  canvas.addEventListener('pointercancel', releasePad);
  canvas.addEventListener('pointerleave', () => {
    activePads.clear();
    for (const key of [...held]) {
      if (['up', 'down', 'left', 'right'].includes(key)) held.delete(key);
    }
    updateVector();
  });

  /** Edge-triggered actions, cleared after the main loop reads them. */
  state.consume = function consume() {
    const actions = { shoot: state.shoot, pass: state.pass, confirm: state.confirm, aim: state.aim };
    state.shoot = false;
    state.pass = false;
    state.confirm = false;
    return actions;
  };

  return state;
}
