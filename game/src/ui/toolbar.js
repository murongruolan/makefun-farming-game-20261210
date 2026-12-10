export function createAdaptiveToolbar(host, state, catalog) {
  const root = element('aside', 'toolbar glass', host);
  root.setAttribute('aria-label', 'Tools, inventory and machine controls');
  let signature = '';
  function update() {
    const next = [
      state.driving,
      state.tool,
      state.mode,
      state.vehicleTier,
      state.firstPerson,
      state.working,
      state.selectedCrop,
      state.revision,
      Math.floor(state.diesel),
      Math.round(state.vehicle.velocity * 2.237),
    ].join('|');
    if (next === signature) return;
    signature = next;
    root.classList.toggle('driving-toolbar', state.driving);
    root.innerHTML = state.driving ? machineMarkup(state, catalog) : walkingMarkup(state, catalog);
  }
  update();
  return { root, update };
}

function walkingMarkup(state, catalog) {
  const tools = [[0, 'hoe', 'Hoe'], [2, 'water', 'Water'], [4, 'sickle', 'Sickle'], [5, 'bucket', 'Feed']];
  const value = granaryInventory(state, catalog).value;
  return `
    <section class="dock-group tools-group"><div class="dock-label">TOOLS <button data-action="view">[V] ${state.firstPerson ? '1P HANDS' : '3P FARMER'}</button></div>
      <div class="dock-items">${tools.map(([index, symbol, name], hotkey) => `<button class="tool-slot ${state.tool === index ? 'selected' : ''}" data-action="tool" data-value="${index}" aria-pressed="${state.tool === index}" title="${name}"><kbd>${hotkey + 1}</kbd>${icon(symbol)}<span>${name}</span></button>`).join('')}
      <button class="tool-slot" data-action="drive" title="Board nearby tractor [F] / [5]"><kbd>5</kbd>${icon('tractor')}<span>Key</span></button>
      <button class="tool-slot ${state.tool === 3 ? 'selected' : ''}" data-action="tool" data-value="3" title="Fertilizer [6] / +50% growth and yield"><kbd>6</kbd>${icon('shovel')}<span>Fert.</span></button></div>
    </section>
    <section class="dock-group seeds-group"><div class="dock-label">SEEDS <button data-action="crop" title="Cycle all five crops">CYCLE / TURNIP ${state.seeds.turnip}</button></div>
      <div class="dock-items">${['wheat', 'corn', 'pumpkin', 'strawberry'].map((key) => `<button class="seed-pouch ${key} ${state.selectedCrop === key && state.tool === 1 ? 'selected' : ''}" data-action="seed-select" data-value="${key}" aria-label="Sow ${key}">${icon('seed')}<span>${key === 'strawberry' ? 'BERRY' : key.toUpperCase()}<b>${state.seeds[key]}</b></span></button>`).join('')}</div>
    </section>
    <section class="dock-group harvest-group"><div class="dock-label">HARVEST & BARN <b>${formatMoney(value)} VALUE</b></div>
      <div class="dock-items harvest-items"><button data-action="granary">${icon('wheat')}<span><b>${grainCount(state, catalog)} BU</b>HARVEST</span></button><button data-action="collect">${icon('egg')}<span><b>${state.inventory.eggs}</b>EGGS</span></button><button data-action="granary">${icon('produce')}<span><b>${state.inventory.meat}</b>PORK</span></button></div>
    </section>`;
}

function machineMarkup(state, catalog) {
  const spec = catalog.machines[state.vehicleTier];
  const requirements = implementRequirements(state, catalog);
  return `
    <section class="vehicle-name"><small>YOUR DIESEL WORKHORSE</small><strong>${spec.name}</strong><button data-action="view">[V] ${state.firstPerson ? '3P CHASE' : '1P CAB'} &gt;</button></section>
    <div class="machine-modes">
      ${catalog.modes.map((name, index) => `<button class="${state.mode === index ? 'selected' : ''}" data-action="mode" data-value="${index}"><kbd>${index + 1}</kbd>${name}</button>`).join('')}
    </div>
    <div class="machine-readings"><span><b>${Math.round(Math.abs(state.vehicle.velocity) * 2.237)} MPH</b>SPEED</span><span><b>${spec.width} ROWS</b>CUT SWATH</span><span><b>${state.diesel.toFixed(1)} GAL</b>DIESEL</span><div class="meter"><i style="width:${percent(state.diesel / spec.tank)}"></i></div><small>${requirements.resource}</small></div>
    <div class="toolbar-actions">
      <button class="${state.working ? 'selected' : ''}" data-action="work">[SPACE] ${state.working ? 'WORKING' : 'ENGAGE'}</button>
      <button data-action="shop">[B] SUPPLIES</button>
      <button data-action="drive">[F] EXIT</button>
    </div>`;
}

export function createFieldIdentity(host) {
  const root = element('section', 'field-identity', host);
  root.hidden = true;
  return root;
}

export function createFarmObjective(host, state) {
  const root = element('section', 'farm-objective glass', host);
  root.innerHTML = `
    <span class="objective-dot"></span><span>FIRST HARVEST</span><b id="objective-progress">0 / 12 BU</b><button data-action="almanac">PLAN YOUR SEASON &gt;</button>`;
  function update() {
    const done = Math.min(12, state.lifetime.harvested);
    root.querySelector('#objective-progress').textContent = done + ' / 12 BU';
    root.classList.toggle('complete', done >= 12);
    root.hidden = state.driving || Boolean(state.panel);
  }
  return { root, update };
}

export function cropInventoryLabel(state) {
  return state.selectedCrop.toUpperCase() + ' / ' + state.seeds[state.selectedCrop] + ' SEEDS';
}

export function toolbarContext(state, catalog) {
  if (state.driving) {
    return catalog.machines[state.vehicleTier].name + ' / ' + catalog.modes[state.mode];
  }
  return catalog.tools[state.tool].toUpperCase() + ' / CLICK FIELD TO WORK';
}

export function toolHotkey(index) {
  return '[' + (index + 1) + ']';
}

export function toolName(catalog, index) {
  return catalog.tools[index] || 'Hoe';
}

export function selectedSeedSummary(state, catalog) {
  const crop = catalog.crops[state.selectedCrop];
  const count = state.seeds[state.selectedCrop];
  return {
    name: crop.name,
    count,
    potentialYield: count * crop.yield,
    growthDays: crop.days,
    inSeason: crop.season.includes(state.season),
  };
}

export function toolbarFuelWarning(state, catalog) {
  const fraction = state.diesel / catalog.machines[state.vehicleTier].tank;
  return fraction <= 0 ? 'EMPTY' : fraction < 0.2 ? 'LOW' : 'READY';
}

import { element, icon, grainCount, percent } from './topbar.js';
import { implementRequirements } from '../machinery/implements.js';
import { formatMoney } from '../core/catalog.js';
import { granaryInventory } from '../simulation/granary.js';

export function walkingToolHotkeys() {
  return [0, 2, 4, 5, -1, 3];
}
