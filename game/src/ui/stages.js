export function configureScreenshotStage(state, catalog, query) {
  const name = query.get('shot') || '';
  if (!['cover', 'cab', 'market', 'ledger'].includes(name)) return false;
  state.screenshot = name;
  state.started = true;
  state.speed = 1;
  state.totalTime = 7.25;
  state.player.x = 8.1;
  state.player.z = 10.5;
  state.player.yaw = -0.7;
  state.player.swing = 0.58;
  state.aim = 71;
  state.minute = 510;
  if (name === 'cover') {
    state.tool = 2;
    state.money = 245;
    state.cells.slice(96, 102).forEach((cell) => applyFarmTool(state, catalog, cell, 4));
    state.inventory.eggs = 2;
    state.inventory.meat = 1;
    for (const cell of state.cells) {
      if (cell.acre === 1 && cell.row >= 4 && cell.col < 3) { cell.crop = 'strawberry'; cell.growth = 1; }
      if (cell.acre === 2 && cell.row >= 4 && cell.col < 3) cell.crop = 'pumpkin';
    }
    [70, 71, 77].forEach((id) => { state.cells[id].moisture = 0; applyFarmTool(state, catalog, state.cells[id], 2); });
    state.animals.find((animal) => animal.kind === 'hen').ready = 3;
    state.vehicle.x = 22;
    state.vehicle.z = -3;
    state.vehicle.yaw = -0.65;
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
  state.firstPerson = false;
  state.working = true;
  state.mode = 3;
  state.day = 6;
  state.minute = 1065;
  state.weather = 'Golden Dusk';
  state.vehicle.x = 11;
  state.vehicle.z = 9;
  state.vehicle.yaw = -0.2;
  state.vehicle.velocity = 6.4;
  state.diesel = 112;
  state.money = 1980;
  for (const cell of state.cells) {
    if (!cell.unlocked) continue;
    cell.crop = cell.acre === 2 && cell.col >= 4 ? 'pumpkin' : 'wheat';
    cell.growth = 1;
    cell.moisture = 0.3;
  }
  const harvest = state.cells.filter((cell) => cell.acre === 2 && cell.row >= 5).slice(0, 16);
  let value = 0, quantity = 0;
  harvest.forEach((cell, index) => {
    cell.crop = index < 10 ? 'wheat' : 'turnip';
    const result = applyFarmTool(state, catalog, cell, 4);
    value += result.value || 0;
    quantity += result.amount || 0;
  });
  state.vehicle.cargo = quantity;
  state.stageHarvestValue = value;
  state.stageHarvestQuantity = quantity;
  // The demonstration's previous swath follows the same heading as the cutter.
  state.cells.filter((cell) => {
    const dx = cell.x - state.vehicle.x, dz = cell.z - state.vehicle.z;
    const along = dx * Math.sin(state.vehicle.yaw) - dz * Math.cos(state.vehicle.yaw);
    const lateral = dx * Math.cos(state.vehicle.yaw) + dz * Math.sin(state.vehicle.yaw);
    return cell.unlocked && Math.abs(lateral) < 10 && along < 7.25;
  }).forEach((cell) => {
    cell.crop = null; cell.growth = 0; cell.tilled = false;
  });
}

function configureMarket(state, catalog) {
  state.day = 1;
  state.season = 0;
  state.money = 2260;
  state.inventory.wheat = 84;
  state.inventory.eggs = 18;
  state.inventory.meat = 6;
  state.panel = 'almanac';
  state.player.x = 20;
  state.player.z = -7;
}

function configureLedger(state, catalog) {
  state.day = 36;
  state.season = 2;
  state.weather = 'Golden Dusk';
  state.minute = 1065;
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
  state.ledger = Array.from({ length: 36 }, (_, index) => {
    const season = Math.floor(index / 12), net = [560, 960, 1300][season] / 12;
    const spent = [260, 720, 840][season] / 12;
    return { day: index + 1, season: catalog.seasons[season], earned: net + spent, spent, net, harvested: [96, 144, 184][season] / 12 };
  });
  state.money = 0;
  state.money = Math.max(0, 9480 - farmValuation(state, catalog).total);
  state.panel = 'granary';
}

export function createScreenshotDirector(host, state, catalog, effects, floating) {
  const root = element('div', 'stage-banner', host);
  root.hidden = !state.screenshot || state.screenshot !== 'cab';
  if (state.screenshot === 'cab') {
    root.innerHTML = '';
    const profit = element('div', 'stage-profit', host);
    profit.innerHTML = `<strong>WIDE HARVEST +$${state.stageHarvestValue}</strong><span>+${state.stageHarvestQuantity} BU / GRAIN VALUE / VANGUARD TR-9000</span>`;
  }
  const callouts = [];
  if (state.screenshot === 'cover') {
    for (const [text, x, y, z] of [['IRRIGATED / 3 PLOTS', 7, 4.7, 7], ['RIPE / PUMPKIN READY', 18, 3, 6], ['EGGS READY +$18', -24, 6.3, -11]]) {
      callouts.push({ node: element('div', 'stage-callout', host, text), point: new THREE.Vector3(x, y, z) });
    }
  }
  let elapsed = 0;
  return {
    update(delta) {
      if (!state.screenshot) return;
      elapsed += delta;
      if (state.screenshot === 'cover') {
        state.player.swing = 0.58;
        for (const entry of callouts) {
          const p = entry.point.clone().project(globalThis.harvest?.world.camera || new THREE.PerspectiveCamera());
          entry.node.style.left = (p.x * 0.5 + 0.5) * innerWidth + 'px';
          entry.node.style.top = (-p.y * 0.5 + 0.5) * innerHeight + 'px';
        }
        if (elapsed > 0.25) {
          const cell = state.cells[state.aim];
          effects.emit(cell.x, 1.1, cell.z, 'water', 42);
          elapsed = 0;
        }
      }
      if (state.screenshot === 'cab' && elapsed > 0.07) {
        elapsed = 0;
        const v = state.vehicle, side = Math.sin(state.totalTime * 3) * 6;
        effects.emit(v.x + Math.sin(v.yaw) * 4.8 + Math.cos(v.yaw) * side, 1.5,
          v.z - Math.cos(v.yaw) * 4.8 + Math.sin(v.yaw) * side, 'harvest', 42);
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
import * as THREE from '../../vendor/three.module.min.js';
