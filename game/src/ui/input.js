export function createUnifiedInput(canvas, state, dispatch) {
  const keys = new Set();
  const pointer = { x: 0, y: 0, moved: false, right: false };
  const removers = [];
  function bind(target, type, callback, options) {
    target.addEventListener(type, callback, options);
    removers.push(() => target.removeEventListener(type, callback, options));
  }
  function keydown(event) {
    if (event.code === 'Tab' && state.panel) {
      trapModalFocus(event);
      return;
    }
    const supported = ['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyV', 'KeyB', 'KeyG', 'KeyN', 'KeyL', 'KeyE', 'KeyH', 'KeyM', 'Escape', 'BracketLeft', 'BracketRight', 'Digit0', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'];
    if (supported.includes(event.code)) event.preventDefault();
    keys.add(event.code);
    if (event.repeat) return;
    if (!state.started) {
      if (event.code === 'Space') dispatch('start');
      return;
    }
    if (event.code === 'Escape') {
      if (state.panel) dispatch('close');
      else dispatch('speed', state.speed ? '0' : '1');
      return;
    }
    const actions = {
      KeyF: 'drive',
      KeyV: 'view',
      KeyB: 'shop',
      KeyG: 'granary',
      KeyN: 'almanac',
      KeyL: 'night',
      KeyE: 'interact',
      KeyH: 'help',
      KeyM: 'mute',
    };
    if (actions[event.code]) dispatch(actions[event.code]);
    if (state.panel) return;
    if (event.code === 'Space') dispatch('work');
    if (/^Digit[1-6]$/.test(event.code)) {
      const number = Number(event.code.slice(-1)) - 1;
      if (state.driving && number < 4) dispatch('mode', String(number));
      else if (!state.driving && number === 4) dispatch('drive');
      else if (!state.driving) dispatch('tool', String(walkingToolHotkeys()[number]));
    }
    if (event.code === 'Digit0') dispatch('speed', '0');
    if (event.code === 'BracketLeft' || event.code === 'BracketRight') {
      const speeds = [0, 1, 2, 4];
      const direction = event.code === 'BracketRight' ? 1 : -1;
      const index = Math.max(0, Math.min(3, speeds.indexOf(state.speed) + direction));
      dispatch('speed', String(speeds[index]));
    }
  }
  function mousemove(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    pointer.y = -(event.clientY - rect.top) / rect.height * 2 + 1;
    pointer.moved = true;
    if (!state.started || state.panel) return;
    const locked = document.pointerLockElement === canvas;
    if (locked || pointer.right) {
      // Heading uses (sin(yaw), -cos(yaw)): positive yaw looks right.
      state.player.yaw += event.movementX * 0.003;
      state.player.pitch = Math.max(-1.25, Math.min(0.75, state.player.pitch - event.movementY * 0.003));
    }
  }
  bind(window, 'keydown', keydown);
  bind(window, 'keyup', (event) => keys.delete(event.code));
  bind(window, 'blur', () => {
    keys.clear();
    pointer.right = false;
    state.working = false;
  });
  bind(canvas, 'mousemove', mousemove);
  bind(canvas, 'mousedown', (event) => {
    if (event.button === 2) pointer.right = true;
    if (event.button !== 0 || !state.started || state.panel) return;
    if (state.firstPerson && document.pointerLockElement !== canvas) {
      const promise = canvas.requestPointerLock?.();
      promise?.catch?.(() => {});
    }
    dispatch('work');
  });
  bind(window, 'mouseup', () => { pointer.right = false; });
  bind(canvas, 'contextmenu', (event) => event.preventDefault());
  bind(document, 'visibilitychange', () => {
    if (document.hidden) {
      keys.clear();
      state.working = false;
    }
  });
  return {
    keys,
    pointer,
    dispose() {
      removers.forEach((remove) => remove());
      keys.clear();
    },
  };
}

export function hasMovementInput(input) {
  return ['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((key) => input.keys.has(key));
}

export function clearInput(input) {
  input.keys.clear();
  input.pointer.right = false;
}

export function pointerNdc(input, firstPerson) {
  return firstPerson ? { x: 0, y: 0 } : input.pointer;
}

export function trapModalFocus(event) {
  const panel = document.querySelector('.modal.is-open');
  if (!panel) return;
  const buttons = [...panel.querySelectorAll('button:not(:disabled)')];
  if (!buttons.length) return;
  const index = buttons.indexOf(document.activeElement);
  const direction = event.shiftKey ? -1 : 1;
  const next = (index + direction + buttons.length) % buttons.length;
  buttons[next].focus();
  event.preventDefault();
}

import { walkingToolHotkeys } from './toolbar.js';
