export function configureScreenshotStage(state, catalog, query) {
  const name = query.get('shot') || '';
  if (!['cover', 'cab', 'market', 'ledger'].includes(name)) return false;
  state.screenshot = name;
  state.started = true;
  state.speed = 1;
  state.totalTime = 7.25;
  state.player.x = 9;
  state.player.z = 18.8;
  state.player.yaw = 0;
  state.player.swing = 0.58;
  state.aim = 138;
  state.minute = 510;
  if (name === 'cover') {
    state.money = 245;
    state.inventory.wheat = 18;
    state.inventory.eggs = 2;
    state.inventory.meat = 1;
    state.cells.filter((cell) => cell.acre === 2 && cell.row >= 7).forEach((cell) => {
      applyFarmTool(state, catalog, cell, 4);
    });
    state.inventory.wheat = 18;
    state.vehicle.x = 29;
    state.vehicle.z = -1;
    state.vehicle.yaw = -0.65;
    return true;
  }
  if (name === 'cab') configureCab(state, catalog);
  if (name === 'market') configureMarket(state, catalog);
  if (name === 'ledger') configureLedger(state, catalog);
  state.revision += 1;
  return true;
}

function configureCab(state, catalog) {
  state.vehicleTier = 2;
  state.driving = true;
  state.firstPerson = true;
  state.working = true;
  state.mode = 3;
  state.vehicle.x = 15;
  state.vehicle.z = 18.5;
  state.vehicle.yaw = 0;
  state.vehicle.velocity = 6.4;
  state.diesel = 112;
  state.money = 1980;
  for (const cell of state.cells) {
    if (!cell.unlocked) continue;
    cell.crop = 'wheat';
    cell.growth = 1;
    cell.moisture = 0.3;
  }
  const harvest = state.cells.filter((cell) => cell.acre === 2 && cell.row >= 6).slice(0, 10);
  let value = 0;
  harvest.forEach((cell) => {
    const result = applyFarmTool(state, catalog, cell, 4);
    value += result.value || 0;
  });
  state.vehicle.cargo = 30;
  state.stageHarvestValue = value;
}

function configureMarket(state, catalog) {
  state.day = 17;
  state.season = 2;
  state.money = 2260;
  state.inventory.wheat = 84;
  state.inventory.eggs = 18;
  state.inventory.meat = 6;
  state.panel = 'shop';
  state.player.x = 20;
  state.player.z = -7;
}

function configureLedger(state, catalog) {
  state.day = 17;
  state.season = 2;
  state.weather = 'Golden Dusk';
  state.acres = 6;
  state.inventory.wheat = 48;
  state.inventory.corn = 12;
  state.inventory.eggs = 14;
  state.inventory.meat = 4;
  state.inventory.milk = 8;
  state.animals = ['hen', 'hen', 'hen', 'hen', 'pig', 'pig', 'pig', 'cow', 'cow'].map((kind, id) => {
    const animal = createAnimal(kind, id);
    animal.age = 17;
    animal.hunger = 0.95;
    animal.happiness = 0.95;
    return animal;
  });
  for (const cell of state.cells) {
    cell.unlocked = cell.acre < 6;
    if (cell.acre === 1 || cell.acre >= 3) {
      cell.crop = null;
      cell.growth = 0;
    }
    if (cell.acre === 2 && (cell.row < 5 || cell.row === 5 && cell.col < 3)) {
      cell.crop = null;
      cell.growth = 0;
    }
  }
  state.ledger = [
    { day: 7, season: 'SPRING', earned: 820, spent: 260, net: 560, harvested: 96 },
    { day: 14, season: 'SUMMER', earned: 1680, spent: 720, net: 960, harvested: 144 },
    { day: 16, season: 'AUTUMN', earned: 2140, spent: 840, net: 1300, harvested: 184 },
  ];
  state.money = 0;
  state.money = Math.max(0, 4280 - farmValuation(state, catalog).total);
  state.panel = 'granary';
}

export function createScreenshotDirector(host, state, catalog, effects, floating) {
  const root = element('div', 'stage-banner', host);
  root.hidden = !state.screenshot || state.screenshot !== 'cab';
  if (state.screenshot === 'cab') {
    root.innerHTML = `<span>8 ROWS / TERRA-CRAWLER / CAB VIEW</span><strong>VANGUARD TR-9000 / WIDE HARVEST</strong>`;
    const profit = element('div', 'stage-profit', host);
    profit.innerHTML = `<strong>+$${state.stageHarvestValue} <small>(+30 BU)</small></strong><span>GOLDEN GRAIN / HARVEST VALUE</span>`;
  }
  let elapsed = 0;
  return {
    update(delta) {
      if (!state.screenshot) return;
      elapsed += delta;
      if (state.screenshot === 'cover') {
        state.player.swing = 0.58;
        if (elapsed > 0.25) {
          const cell = state.cells[state.aim];
          effects.emit(cell.x, 0.5, cell.z, 'harvest', 5);
          elapsed = 0;
        }
      }
      if (state.screenshot === 'cab' && elapsed > 0.07) {
        elapsed = 0;
        effects.emit(15 + Math.sin(state.totalTime * 3) * 6, 1.4, 13.4, 'harvest', 32);
      }
    },
  };
}

export function screenshotNames() {
  return ['cover', 'cab', 'market', 'ledger'];
}

import { element } from './topbar.js';
import { applyFarmTool } from '../simulation/crops.js';
import { farmValuation } from '../simulation/granary.js';
import { createAnimal } from '../simulation/initialize.js';
