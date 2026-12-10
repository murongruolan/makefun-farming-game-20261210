import { applyFarmTool } from '../simulation/crops.js';
import { farmNetWorth } from '../simulation/accounting.js';
import { makeAnimal } from '../core/state.js';

export function configureScreenshotStage(state, catalog, query) {
  const shot = query.get('shot');
  if (!['cover', 'cab', 'market', 'ledger'].includes(shot)) return;
  state.screenshot = shot; state.started = true; state.speed = 1;
  state.minute = shot === 'cab' || shot === 'ledger' ? 1065 : 510;
  state.weather = state.minute > 1000 ? 'Golden Dusk' : 'Sunny';
  state.tool = 2; state.aim = 94; state.player.swing = .58;
  Object.assign(state.player, { x: 12, z: 33, yaw: -.2 });
  Object.assign(state.vehicle, { x: 42, z: -4, yaw: -.45 });
  for (const cell of state.cells) {
    if (cell.acre === 1 && cell.row >= 4) { cell.crop = 'strawberry'; cell.growth = 1; }
    if (cell.acre === 2 && cell.row >= 5) { cell.crop = 'pumpkin'; cell.growth = 1; }
  }
  if (shot === 'cover') {
    state.money = 245;
    for (let id = 96; id < 102; id++) applyFarmTool(state, catalog, state.cells[id], 4);
    for (const id of [93, 94, 95]) {
      state.cells[id].growth = .16;
      applyFarmTool(state, catalog, state.cells[id], 2);
    }
    state.inventory.eggs = 2; state.inventory.meat = 1;
    state.animals.find(a => a.type === 'hen').ready = 3;
  }
  if (shot === 'cab') {
    state.vehicleTier = 2; state.driving = true; state.firstPerson = false; state.mode = 3; state.working = true;
    state.money = 1980; state.diesel = 112;
    Object.assign(state.vehicle, { x: 27, z: 24, yaw: -.12, velocity: 6.4 });
    for (const cell of state.cells.filter(c => c.unlocked)) {
      cell.crop = cell.acre === 2 && cell.col > 3 ? 'pumpkin' : 'wheat'; cell.growth = 1;
    }
    for (let i = 0; i < 16; i++) {
      const cell = state.cells[96 + i]; cell.crop = i < 10 ? 'wheat' : 'turnip';
      applyFarmTool(state, catalog, cell, 4);
    }
    for (const cell of state.cells) {
      const dx = cell.x - state.vehicle.x, dz = cell.z - state.vehicle.z;
      if (Math.abs(dx) < 15.2 && dz > -5 && dz < 15) { cell.crop = null; cell.growth = 0; cell.tilled = false; }
    }
  }
  if (shot === 'market') { state.panel = 'almanac'; state.money = 2260; }
  if (shot === 'ledger') {
    state.day = 36; state.season = 2; state.acres = 6; state.panel = 'granary';
    state.cells.forEach(c => { c.unlocked = c.acre < 6; });
    state.cells.slice(96, 108).forEach(c => { c.crop = null; c.growth = 0; c.tilled = false; });
    state.animals = ['hen', 'hen', 'hen', 'hen', 'pig', 'pig', 'pig', 'cow', 'cow'].map(makeAnimal);
    Object.assign(state.inventory, { wheat: 48, corn: 12, eggs: 14, meat: 4, milk: 8 });
    state.ledger = Array.from({ length: 36 }, (_, i) => {
      const net = [560, 960, 1300][Math.floor(i / 12)] / 12;
      return { day: i + 1, season: catalog.seasons[Math.floor(i / 12)], earned: net + 10, spent: 10, harvested: 12, net };
    });
    state.lifetime.harvested = 424; state.money = 0;
    state.money = 9480 - farmNetWorth(state, catalog);
  }
  state.revision++;
}

export function createScreenshotDirector(state, effects, floating) {
  if (state.screenshot === 'cover') {
    floating.add('IRRIGATED / 3 PLOTS', 7, 7, 30, true, 'action-label');
    floating.add('RIPE / PUMPKIN READY', 34, 4, 26, true);
    floating.add('EGGS READY +$18', -49, 7, -8, true);
  }
  if (state.screenshot === 'cab') floating.add('WIDE HARVEST +$360 (+42 BU)', 27, 10, 21, true, 'harvest-banner');
  let elapsed = 0;
  return { update(delta) {
    if (!state.screenshot) return;
    elapsed += delta;
    if (state.screenshot === 'cover') state.player.swing = .58;
    if (elapsed > .12 && ['cover', 'cab'].includes(state.screenshot)) {
      elapsed = 0;
      if (state.screenshot === 'cover') effects.emit(7.6, 1.8, 30.4, 2, 12);
      else effects.emit(state.vehicle.x, 2.8, state.vehicle.z - 4, 4, 35);
    }
  } };
}
