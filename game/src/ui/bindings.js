export function bindHudActions(host, state, catalog, services) {
  function action(name, value = '') {
    if (plannerActionNames().includes(name)) {
      const result = performPlannerAction(state, catalog, name, value);
      if (result?.ok) services.audio.play('trade');
      services.refresh();
      return result;
    }
    if (marketActionNames().includes(name)) {
      const result = performMarketAction(state, catalog, name, value);
      if (result?.ok) services.audio.play('trade');
      services.refresh();
      return result;
    }
    if (name === 'start') startFarming(state, services.audio);
    if (name === 'continue') {
      const saved = services.storage.load();
      if (saved && restoreSave(state, saved)) startFarming(state, services.audio);
    }
    if (!state.started) return;
    if (name === 'speed') setTimeSpeed(state, Number(value));
    if (name === 'tool') {
      state.tool = Number(value);
      state.revision += 1;
    }
    if (name === 'mode') selectImplement(state, Number(value));
    if (name === 'seed-select' && catalog.crops[value]) {
      state.selectedCrop = value; state.tool = 1; state.revision += 1;
    }
    if (name === 'map-toggle') { state.mapOpen = !state.mapOpen; state.revision += 1; }
    if (name === 'crop') {
      const crops = Object.keys(catalog.crops);
      const index = crops.indexOf(state.selectedCrop);
      state.selectedCrop = crops[(index + 1) % crops.length];
      state.tool = 1;
      state.revision += 1;
      announce(state, 'Selected ' + state.selectedCrop.toUpperCase() + ' seeds');
    }
    if (name === 'drive') {
      const result = toggleDriving(state);
      announce(state, result.text);
      services.camera.snap();
    }
    if (name === 'view') {
      announce(state, toggleCamera(state));
      state.revision += 1;
      services.camera.snap();
    }
    if (name === 'shop') togglePanel(state, 'shop');
    if (name === 'almanac') togglePanel(state, 'almanac');
    if (name === 'granary') togglePanel(state, 'granary');
    if (name === 'help') togglePanel(state, 'help');
    if (name === 'close') closePanel(state);
    if (name === 'night') services.nextDay();
    if (name === 'interact') services.interact();
    if (name === 'work') {
      if (state.driving) {
        state.working = !state.working && state.diesel > 0;
        state.revision += 1;
      } else services.useTool();
    }
    if (name === 'feed') announce(state, feedLivestock(state).text);
    if (name === 'collect') announce(state, collectLivestock(state).text);
    if (name === 'mute') {
      const muted = services.audio.toggleMute();
      announce(state, muted ? 'Sound off' : 'Sound on');
    }
    if (name === 'save') {
      announce(state, services.storage.save(state) ? 'Farm saved locally' : 'Storage unavailable: farm stays playable');
    }
    if (name === 'export') services.export();
    if (name === 'diagnostics') services.exportDiagnostics();
    if (state.panel) {
      state.working = false;
      if (document.pointerLockElement) document.exitPointerLock();
    }
    services.refresh();
  }
  function click(event) {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    services.audio.unlock();
    action(button.dataset.action, button.dataset.value);
    button.blur();
    event.stopPropagation();
  }
  host.addEventListener('click', click);
  return {
    action,
    dispose() {
      host.removeEventListener('click', click);
    },
  };
}

export function togglePanel(state, name) {
  state.panel = state.panel === name ? null : name;
  state.revision += 1;
}

export function closePanel(state) {
  state.panel = null;
  state.revision += 1;
}

export function createUtilityButtons(host) {
  const root = element('nav', 'utility-buttons', host);
  root.setAttribute('aria-label', 'Game utilities');
  root.innerHTML = `
    <button data-action="help" title="Field notes [H]">?</button>
    <button data-action="night" title="Sleep and advance day [L]">[L] SLEEP</button>
    <button data-action="mute" title="Toggle sound [M]">${icon('sound')}</button>
    <button data-action="save" title="Save locally">SAVE</button>
    <button data-action="export" title="Export farm snapshot">EXPORT</button>
    <button data-action="diagnostics" title="Export deterministic farm diagnostics">DIAG</button>`;
  return root;
}

export function actionIsTrade(name) {
  return marketActionNames().includes(name);
}

import { element, icon } from './topbar.js';
import { startFarming } from './intro.js';
import { restoreSave } from '../core/storage.js';
import { setTimeSpeed } from '../simulation/calendar.js';
import { selectImplement } from '../machinery/implements.js';
import { toggleDriving } from '../machinery/physics.js';
import { toggleCamera } from '../machinery/farmer-camera.js';
import { announce } from '../core/state.js';
import { marketActionNames, performMarketAction } from './shop.js';
import { feedLivestock, collectLivestock } from '../simulation/livestock.js';
import { plannerActionNames, performPlannerAction } from './contract-calendar-planner.js';
