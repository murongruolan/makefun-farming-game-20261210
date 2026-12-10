import { announce } from '../core/state.js';
import { snapshot, downloadJson } from '../core/storage.js';
import { setTimeSpeed } from '../simulation/calendar.js';
import { buySupply, sellProduce } from '../simulation/market.js';
import { buyUpgrade } from '../simulation/upgrades.js';
import { actOnContract } from '../simulation/contracts.js';
import { fillTrough, breedLivestock, collectLivestock } from '../simulation/livestock.js';
import { toggleDriving } from '../machinery/physics.js';
import { toggleCamera } from '../machinery/farmer-camera.js';

export function bindHudActions(host, state, catalog, services) {
  function action(name, value = '') {
    let result;
    const parts = value.split(':');
    if (name === 'start') { state.started = true; services.audio.start(); }
    else if (name === 'load') {
      const saved = services.storage.load();
      if (saved) { Object.assign(state, saved, { started: true, revision: state.revision + 1 }); services.audio.start(); }
      else announce(state, 'No valid save available');
    } else if (['shop', 'almanac', 'granary', 'help'].includes(name)) {
      state.panel = state.panel === name ? null : name;
    } else if (name === 'close') state.panel = null;
    else if (name === 'speed') setTimeSpeed(state, Number(value));
    else if (name === 'tool') { if (catalog.tools[Number(value)]) state.tool = Number(value); }
    else if (name === 'crop') { if (catalog.crops[value]) { state.selectedCrop = value; state.tool = 1; } }
    else if (name === 'mode') { if ([0, 1, 2, 3].includes(Number(value))) state.mode = Number(value); }
    else if (name === 'view') { toggleCamera(state); services.camera.snap(); }
    else if (name === 'drive' && !state.panel) result = toggleDriving(state);
    else if (name === 'work' && !state.panel) {
      if (state.driving) state.working = !state.working && state.diesel > 0;
      else services.useTool();
    } else if (name === 'interact' && !state.panel) services.interact();
    else if (name === 'night') services.nextDay();
    else if (name === 'buy') result = buySupply(state, catalog, parts[0], parts[1], Number(parts[2]));
    else if (name === 'sell') result = sellProduce(state, catalog, value);
    else if (name === 'upgrade') result = buyUpgrade(state, catalog, parts[0], parts[1]);
    else if (name === 'contract') result = actOnContract(state, parts[1], parts[0]);
    else if (name === 'trough') result = fillTrough(state);
    else if (name === 'breed') result = breedLivestock(state, value);
    else if (name === 'collect') result = collectLivestock(state, catalog);
    else if (name === 'map') state.mapOpen = !state.mapOpen;
    else if (name === 'mute') { state.muted = !state.muted; services.audio.mute(state.muted); }
    else if (name === 'save') announce(state, services.storage.save(state) ? 'FARM SAVED' : 'Save unavailable / export instead');
    else if (name === 'export') downloadJson('harvest-horizon-save.json', snapshot(state));
    else if (name === 'diagnostics') downloadJson('harvest-horizon-diagnostics.json', services.diagnostics());
    if (result) announce(state, result.text);
    state.revision++; services.refresh();
  }
  host.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    action(button.dataset.action, button.dataset.value || '');
    button.blur(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  return { action };
}
