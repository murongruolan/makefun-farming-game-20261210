import { applyFarmTool } from '../simulation/crops.js';
import { farmNetWorth } from '../simulation/accounting.js';
import { makeAnimal } from '../core/state.js';
import { SITES } from '../core/catalog.js';

export function configureScreenshotStage(state, catalog, query) {
  const shot = query.get('shot');
  if (!['cover', 'cab', 'market', 'ledger'].includes(shot)) return;
  state.screenshot = shot; state.started = true; state.speed = 1;
  state.minute = shot === 'cab' || shot === 'ledger' ? 1065 : 510;
  state.weather = state.minute > 1000 ? 'Golden Dusk' : 'Sunny';
  state.tool = 2; state.aim = 377; state.player.swing = .58;
  Object.assign(state.player, { x: -2, z: 101, yaw: 0 });
  Object.assign(state.vehicle, { x: 31, z: 13, yaw: -.45 });
  for (const cell of state.cells) {
    if (cell.acre === 1 && cell.row >= 8) { cell.crop = 'strawberry'; cell.growth = 1; }
    if (cell.acre === 2) cell.crop = cell.row > 10 ? 'pumpkin' : 'wheat';
  }
  if (shot === 'cover') {
    state.money = 245;
    for (let id = 384; id < 390; id++) applyFarmTool(state, catalog, state.cells[id], 4);
    for (const id of [365, 366, 377]) {
      state.cells[id].growth = .16;
      applyFarmTool(state, catalog, state.cells[id], 2);
    }
    state.inventory.eggs = 2; state.inventory.meat = 1;
    state.animals.find(a => a.type === 'hen').ready = 3;
  }
  if (shot === 'cab') {
    state.vehicleTier = 2; state.driving = true; state.firstPerson = false; state.mode = 3; state.working = true;
    state.money = 1980; state.diesel = 112;
    Object.assign(state.vehicle, { x: 62, z: 72, yaw: Math.PI - .12, velocity: 10.4 });
    for (const cell of state.cells.filter(c => c.unlocked)) {
      cell.crop = cell.acre === 2 && cell.col < 2 ? 'pumpkin' : 'wheat'; cell.growth = 1;
    }
    for (let i = 0; i < 16; i++) {
      const cell = state.cells[384 + i]; cell.crop = i < 10 ? 'wheat' : 'turnip';
      applyFarmTool(state, catalog, cell, 4);
    }
    for (const cell of state.cells) {
      const dx = cell.x - state.vehicle.x, dz = cell.z - state.vehicle.z;
      if (Math.abs(dx) < 18.4 && dz > -26 && dz < 10) { cell.crop = null; cell.growth = 0; cell.tilled = false; }
    }
  }
  if (shot === 'market') { state.panel = 'almanac'; state.money = 2260; }
  if (shot === 'ledger') {
    state.day = 36; state.season = 2; state.acres = 6; state.panel = 'granary';
    state.cells.forEach(c => {
      c.unlocked = c.acre < 6;
      c.crop = c.acre === 0 ? 'wheat' : c.acre === 1 ? 'corn' : null;
      c.growth = c.acre === 0 ? 1 : .01;
    });
    state.cells.slice(384, 396).forEach(c => { c.crop = null; c.growth = 0; c.tilled = false; });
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
    floating.add('IRRIGATED / 3 PLOTS', -2, 6, 96, true, 'action-label');
    floating.add('RIPE / PUMPKIN READY', 55, 4, 82, true);
    floating.add('EGGS READY +$18', SITES.pen.x, 12, SITES.pen.z, true);
  }
  if (state.screenshot === 'cab') floating.add('WIDE HARVEST +$360 (+42 BU)', 62, 10, 67, true, 'harvest-banner');
  let elapsed = 0;
  return { update(delta) {
    if (!state.screenshot) return;
    elapsed += delta;
    if (state.screenshot === 'cover') state.player.swing = .58;
    if (elapsed > .12 && ['cover', 'cab'].includes(state.screenshot)) {
      elapsed = 0;
      if (state.screenshot === 'cover') effects.emit(-2.3, 1.8, 94.5, 2, 12);
      else effects.emit(state.vehicle.x, 2.8, state.vehicle.z - 4, 4, 35);
    }
  } };
}
