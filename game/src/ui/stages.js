import { applyFarmTool } from '../simulation/crops.js';
import { farmNetWorth } from '../simulation/accounting.js';
import { makeAnimal } from '../core/state.js';

export function configureScreenshotStage(state, catalog, query) {
  const shot = query.get('shot'), index = ['cover', 'cab', 'market', 'ledger'].indexOf(shot);
  if (index < 0) return;
  Object.assign(state, { screenshot: shot, started: true, speed: 1, season: index,
    day: [4, 20, 30, 48][index], minute: [540, 1095, 810, 1110][index],
    weather: ['Sunny', 'Golden Dusk', 'Rain', 'Snow'][index], tool: 2, aim: 230,
    acres: [3, 6, 6, 9][index], money: [245, 1980, 2260, 0][index] });
  Object.assign(state.player, { x: -18, z: 46, yaw: 0, swing: .58 });
  Object.assign(state.vehicle, { x: -42, z: 13, yaw: -.45 });
  const colors = ['wheat', 'pumpkin', 'sunflower', 'saffron', 'corn', 'strawberry', 'potato', 'turnip'];
  for (const c of state.cells) {
    c.unlocked = c.acre < state.acres;
    c.crop = colors[(Math.floor(c.col / 3) + c.acre * 2) % 8]; c.growth = 1;
    if (shot === 'cover' && c.acre === 0) { c.crop = c.row < 5 ? null : 'wheat'; c.growth = .15; }
    if (shot === 'cover' && c.acre === 1 && c.row < 3) c.growth = .65;
    if (shot === 'cover' && c.acre === 1) {
      if (c.col < 3) { c.crop = c.row < 3 ? 'sunflower' : 'pumpkin'; c.growth = 1; }
      if (c.col >= 3 && c.col < 6 && c.row < 3) { c.crop = 'wheat'; c.growth = 1; }
      if (c.col >= 6 && c.col < 9 && c.row > 4) c.crop = 'strawberry';
    }
    if (shot === 'cover' && Math.hypot(c.x + 18, c.z - 46) < 7) c.growth = .12;
    if (shot === 'market') c.moisture = 1;
    if (shot === 'ledger') { c.crop = c.acre === 1 ? 'strawberry' : null; c.growth = .3; c.greenhouse = c.acre === 1; }
  }
  if (shot === 'cover') {
    Object.assign(state.inventory, { wheat: 18, eggs: 2, meat: 1, milk: 2 });
    state.animals.push(makeAnimal('cow', 2));
    state.animals[1].ready = 3;
    for (const id of [230, 231, 242, 243]) {
      const c = state.cells[id]; c.crop = 'corn'; c.growth = .18; c.fertility = 1;
      applyFarmTool(state, catalog, c, 2);
    }
  }
  if (shot === 'cab') {
    Object.assign(state, { vehicleTier: 2, driving: true, firstPerson: false, mode: 3, working: true, diesel: 112 });
    Object.assign(state.vehicle, { x: 36, z: 42, yaw: Math.PI - .12, velocity: 10.4 });
    for (const c of state.cells) {
      c.crop = ['wheat', 'sunflower', 'pumpkin'][c.col < 8 ? 0 : c.col < 10 ? 1 : 2];
      if (Math.abs(c.x - 36) < 18.4 && c.z < 47) { c.crop = null; c.growth = 0; c.tilled = false; }
    }
    state.inventory.wheat = 30; state.inventory.turnip = 12;
  }
  if (shot === 'market') { state.panel = 'almanac'; state.selectedCrop = 'saffron'; }
  if (shot === 'ledger') {
    state.panel = 'granary'; state.vehicleTier = 2;
    state.animals = ['hen', 'hen', 'hen', 'hen', 'pig', 'pig', 'pig', 'cow', 'cow'].map(makeAnimal);
    Object.assign(state.inventory, { wheat: 48, corn: 12, eggs: 14, meat: 4, milk: 8, flour: 24, cheese: 12, preserves: 8, ham: 6 });
    state.ledger = Array.from({ length: 48 }, (_, i) => {
      const net = [560, 1120, 1540, 890][Math.floor(i / 12)] / 12;
      return { day: i + 1, season: catalog.seasons[Math.floor(i / 12)], earned: net + 10, spent: 10, harvested: 12, net };
    });
    state.lifetime.harvested = 724;
    state.money = 16480 - farmNetWorth(state, catalog);
  }
  state.revision++;
}

export function createScreenshotDirector(state, effects, floating) {
  if (state.screenshot === 'cover') {
    floating.add('WATERED 2x2 / +50%', -36, 5, 45, true, 'action-label');
    floating.add('RIPE / PUMPKIN & SUNFLOWER', 43, 5, 36, true);
    floating.add('EGGS & MILK +$40', -67, 9, -5, true);
  }
  if (state.screenshot === 'cab') floating.add('FESTIVAL HARVEST +$504 (+42 BU)', 36, 26, 0, true, 'harvest-banner');
  let elapsed = 0;
  return { update(delta) {
    if (!state.screenshot) return;
    elapsed += delta;
    if (state.screenshot === 'cover') state.player.swing = .58;
    if (elapsed > .12 && ['cover', 'cab'].includes(state.screenshot)) {
      elapsed = 0;
      const cell = state.cells[state.aim];
      if (state.screenshot === 'cover') effects.emit(cell.x, .5, cell.z, 2, 12);
      else effects.emit(state.vehicle.x, 2.8, state.vehicle.z + 4, 4, 35);
    }
  } };
}
