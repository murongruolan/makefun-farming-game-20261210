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
  const toolIcons = ['hoe', 'seed', 'water', 'shovel', 'sickle', 'bucket'];
  return `
    <div class="toolbar-heading"><strong>FIELD KIT</strong><span>[1-6] TOOLS / [V] ${state.firstPerson ? '1P' : '3P'}</span></div>
    <div class="tool-slots">
      ${catalog.tools.map((name, index) => `
        <button class="tool-slot ${state.tool === index ? 'selected' : ''}" data-action="tool" data-value="${index}" aria-label="${name}" aria-pressed="${state.tool === index}">
          <kbd>${index + 1}</kbd>${icon(toolIcons[index])}<span>${name.toUpperCase()}</span>
        </button>`).join('')}
    </div>
    <div class="inventory-row">
      <button data-action="crop" class="seed-selector">${icon('seed')}<span>${state.selectedCrop.toUpperCase()} <b>${state.seeds[state.selectedCrop]}</b><small>CLICK TO CYCLE SEEDS</small></span></button>
      <div>${icon('wheat')}<span>HARVEST <b>${grainCount(state, catalog)} BU</b><small>STORED IN GRANARY</small></span></div>
    </div>
    <div class="toolbar-actions">
      <button data-action="shop">[B] CO-OP</button>
      <button data-action="granary">[G] GRANARY</button>
      <button data-action="drive">[F] DRIVE</button>
    </div>`;
}

function machineMarkup(state, catalog) {
  const spec = catalog.machines[state.vehicleTier];
  const requirements = implementRequirements(state, catalog);
  return `
    <div class="toolbar-heading"><strong>${spec.name}</strong><button data-action="view">[V] ${state.firstPerson ? '1P CAB' : '3P CHASE'}</button></div>
    <div class="machine-modes">
      ${catalog.modes.map((name, index) => `<button class="${state.mode === index ? 'selected' : ''}" data-action="mode" data-value="${index}"><kbd>${index + 1}</kbd>${name}</button>`).join('')}
    </div>
    <div class="machine-status"><b>${spec.width} ROWS / ${spec.width * 2} FT SWATH</b><span>${requirements.resource}</span></div>
    <div class="fuel-row">${icon('fuel')}<span>DIESEL <b>${state.diesel.toFixed(1)} / ${spec.tank} GAL</b></span><div class="meter"><i style="width:${percent(state.diesel / spec.tank)}"></i></div></div>
    <div class="toolbar-actions">
      <button class="${state.working ? 'selected' : ''}" data-action="work">[SPACE] ${state.working ? 'WORKING' : 'ENGAGE'}</button>
      <button data-action="shop">[B] SUPPLIES</button>
      <button data-action="drive">[F] EXIT</button>
    </div>`;
}

export function createFieldIdentity(host) {
  const root = element('section', 'field-identity', host);
  root.innerHTML = `
    <div class="eyebrow">AN ORIGINAL FARMING SIMULATION</div>
    <h1>HARVEST<br><span>HORIZON</span><sup>3D</sup></h1>
    <p>SMALL BEGINNINGS. WIDE OPEN POSSIBILITIES.</p>`;
  return root;
}

export function createFarmObjective(host, state) {
  const root = element('section', 'farm-objective glass', host);
  root.innerHTML = `
    <span class="eyebrow">YOUR FIRST SEASON</span>
    <strong>GOLD IS READY TO GATHER</strong>
    <p>Harvest ripe wheat. Trade it for tomorrow.</p>
    <div><span class="objective-dot"></span><b id="objective-progress">0 / 12 BU</b><span>FIRST HARVEST</span></div>`;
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
