import { announce } from '../core/state.js';
import { snapshot, downloadJson } from '../core/storage.js';
import { setTimeSpeed } from '../simulation/calendar.js';
import { buySupply, sellProduce, processArtisan } from '../simulation/market.js';
import { buyUpgrade } from '../simulation/upgrades.js';
import { actOnContract } from '../simulation/contracts.js';
import { fillTrough, breedLivestock, collectLivestock } from '../simulation/livestock.js';
import { toggleDriving } from '../machinery/physics.js';
import { toggleCamera } from '../machinery/farmer-camera.js';

export function bindHudActions(host, state, catalog, services) {
  const { audio, storage, refresh, camera, useTool, interact, nextDay, diagnostics } = services;
  const actions = {
    start: () => { state.started = true; audio.start(); },
    load: () => {
      const saved = storage.load();
      if (!saved) return { text: 'No valid save available' };
      Object.assign(state, saved, { started: true, revision: state.revision + 1 }); audio.start();
    },
    close: () => { state.panel = null; },
    speed: n => setTimeSpeed(state, +n),
    tool: n => { if (catalog.tools[+n]) state.tool = +n; },
    crop: key => { if (catalog.crops[key]) { state.selectedCrop = key; state.tool = 1; } },
    mode: n => { if ([0, 1, 2, 3].includes(+n)) state.mode = +n; },
    view: () => { toggleCamera(state); camera.snap(); },
    drive: () => !state.panel && toggleDriving(state),
    work: () => { if (!state.panel) { if (state.driving) state.working = !state.working && state.diesel > 0; else useTool(); } },
    interact: () => { if (!state.panel) interact(); },
    night: nextDay,
    buy: (kind, key, n) => buySupply(state, catalog, kind, key, +n),
    sell: key => sellProduce(state, catalog, key),
    process: key => processArtisan(state, catalog, key),
    seedpage: () => { state.seedPage = state.seedPage ? 0 : 1; },
    upgrade: (kind, key) => buyUpgrade(state, catalog, kind, key),
    contract: (kind, id) => actOnContract(state, id, kind),
    trough: () => fillTrough(state),
    breed: key => breedLivestock(state, key),
    collect: () => collectLivestock(state, catalog),
    map: () => { state.mapOpen = !state.mapOpen; },
    mute: () => { state.muted = !state.muted; audio.mute(state.muted); },
    save: () => ({ text: storage.save(state) ? 'FARM SAVED' : 'Save unavailable / export instead' }),
    export: () => downloadJson('harvest-horizon-save.json', snapshot(state)),
    diagnostics: () => downloadJson('harvest-horizon-diagnostics.json', diagnostics()),
  };
  function action(name, value = '') {
    if (['shop', 'almanac', 'granary', 'help'].includes(name)) state.panel = state.panel === name ? null : name;
    const result = actions[name]?.(...value.split(':'));
    if (result?.text) announce(state, result.text);
    state.revision++; refresh();
  }
  host.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    action(button.dataset.action, button.dataset.value || '');
    button.blur(); document.activeElement?.blur?.();
  });
  return { action };
}
