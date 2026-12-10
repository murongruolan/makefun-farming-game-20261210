import { clamp } from '../core/loop.js';

export function createUnifiedInput(canvas, state, dispatch) {
  const keys = new Set(), pointer = { x: 0, y: 0, moved: false, right: false }, removers = [];
  const bind = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    removers.push(() => target.removeEventListener(type, handler, options));
  };
  function release() {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    state.locked = false; pointer.right = false;
  }
  function lockChange() {
    state.locked = document.pointerLockElement === canvas;
    state.lockNotice = 4;
    if (!state.locked) { pointer.right = false; keys.clear(); }
  }
  function keydown(event) {
    if (event.code === 'Tab' && state.panel) { trapModalFocus(event); return; }
    if (/^(Space|Key[WASDFVBGNLEHM]|Escape|Arrow|Digit|Bracket)/.test(event.code)) event.preventDefault();
    keys.add(event.code);
    if (event.repeat) return;
    if (event.code === 'Escape') { release(); if (state.panel) dispatch('close'); return; }
    if (!state.started) { if (event.code === 'Space') dispatch('start'); return; }
    const action = { KeyF: 'drive', KeyV: 'view', KeyB: 'shop', KeyG: 'granary', KeyN: 'almanac', KeyL: 'night', KeyE: 'interact', KeyH: 'help', KeyM: 'mute', Slash: 'help' }[event.code];
    if (action) dispatch(action);
    if (state.panel) { release(); return; }
    if (event.code === 'Space') dispatch('work');
    if (/^Digit[1-6]$/.test(event.code)) {
      const n = Number(event.code.slice(-1)) - 1;
      if (state.driving && n < 4) dispatch('mode', String(n));
      else if (!state.driving) dispatch('tool', String(TOOL_KEYS[n]));
    }
    if (event.code === 'Digit0') dispatch('speed', '0');
    if (event.code.startsWith('Bracket')) {
      const speeds = [0, 1, 2, 4], i = speeds.indexOf(state.speed) + (event.code === 'BracketRight' ? 1 : -1);
      dispatch('speed', String(speeds[clamp(i, 0, 3)]));
    }
  }
  bind(window, 'keydown', keydown);
  bind(window, 'keyup', event => keys.delete(event.code));
  bind(window, 'blur', () => { keys.clear(); pointer.right = false; state.working = false; });
  bind(document, 'pointerlockchange', lockChange);
  bind(document, 'pointerlockerror', () => { state.locked = false; state.lockNotice = 4; });
  bind(document, 'mousemove', event => {
    const rect = canvas.getBoundingClientRect();
    if (event.target === canvas || state.locked) {
      pointer.x = (event.clientX - rect.left) / rect.width * 2 - 1;
      pointer.y = -(event.clientY - rect.top) / rect.height * 2 + 1; pointer.moved = true;
    }
    if (state.started && !state.panel && (state.locked || pointer.right)) applyMouseLook(state, event.movementX, event.movementY);
  });
  bind(canvas, 'mousedown', event => {
    if (!state.started || state.panel) return;
    if (event.button === 2) pointer.right = true;
    if (event.button !== 0) return;
    if (!state.locked) {
      try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* Drag look remains available. */ }
    }
    dispatch('work');
  });
  bind(window, 'mouseup', () => { pointer.right = false; });
  bind(canvas, 'contextmenu', event => event.preventDefault());
  bind(canvas, 'wheel', event => {
    event.preventDefault();
    if (!state.started || state.panel) return;
    const list = state.driving ? [0, 1, 2, 3] : TOOL_KEYS;
    const current = state.driving ? state.mode : state.tool;
    const next = (Math.max(0, list.indexOf(current)) + (event.deltaY > 0 ? 1 : -1) + list.length) % list.length;
    dispatch(state.driving ? 'mode' : 'tool', String(list[next]));
  }, { passive: false });
  return { keys, pointer, release,
    update(delta) {
      if (state.panel) { release(); keys.clear(); return; }
      if (!state.started) return;
      const dx = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
      const dy = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'));
      if (dx || dy) applyMouseLook(state, dx * delta * 420, dy * delta * 420);
    },
    dispose() { release(); removers.forEach(remove => remove()); keys.clear(); },
  };
}

export function applyMouseLook(state, dx, dy) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
  // Heading is (sin(yaw), -cos(yaw)); positive yaw turns right.
  state.player.yaw += dx * .003;
  if (state.firstPerson) state.player.pitch = clamp(state.player.pitch - dy * .003, -55 * Math.PI / 180, 65 * Math.PI / 180);
  else state.player.orbitPitch = clamp(state.player.orbitPitch + dy * .003, 14 * Math.PI / 180, 62 * Math.PI / 180);
}

export function trapModalFocus(event) {
  const buttons = [...document.querySelectorAll('.modal.is-open button:not(:disabled)')];
  if (!buttons.length) return;
  const i = buttons.indexOf(document.activeElement), direction = event.shiftKey ? -1 : 1;
  buttons[(i + direction + buttons.length) % buttons.length].focus(); event.preventDefault();
}

export const TOOL_KEYS = [0, 2, 4, 5, 6, 3];
