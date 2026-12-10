export function createFarmTelemetryDiagnostics(state, catalog, services = {}) {
  let checks = 0;
  function validate() {
    checks += 1;
    const failures = farmInvariantFailures(state, catalog);
    return { ok: failures.length === 0, failures, checks };
  }
  function report() {
    return {
      ...validate(),
      deterministic: deterministicFarmFingerprint(state),
      rotation: rotationReport(state),
      hydrology: hydrologyReport(state),
      contracts: contractLedger(state),
      dairy: dairyIncomeProjection(state, catalog),
      welfare: herdWelfareReport(state),
      storage: farmStorageAudit(state, catalog),
      cropStages: farmStageCounts(state),
      machinery: { tier: state.vehicleTier, rows: catalog.machines[state.vehicleTier].width, fuel: state.diesel },
      resources: { money: state.money, acres: state.acres, inventory: { ...state.inventory } },
      production: Object.fromEntries(Object.entries(services).filter(([, service]) => typeof service?.diagnostics === 'function').map(([key, service]) => [key, service.diagnostics()])),
    };
  }
  return {
    validate, report,
    download() {
      const blob = new Blob([JSON.stringify(report(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'harvest-horizon-v2-diagnostics.json';
      anchor.click();
      anchor.blur();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  };
}

export function farmInvariantFailures(state, catalog) {
  const errors = [];
  if (!Number.isFinite(state.money) || state.money < 0) errors.push('INVALID_CASH');
  if (!Number.isInteger(state.day) || state.day < 1) errors.push('INVALID_DAY');
  if (!Number.isInteger(state.acres) || state.acres < 3 || state.acres > 9) errors.push('INVALID_ACRES');
  if (state.cells.length !== 432) errors.push('INVALID_CELL_COUNT');
  const tank = catalog.machines[state.vehicleTier]?.tank;
  if (!tank || state.diesel < 0 || state.diesel > tank || !Number.isFinite(state.diesel)) errors.push('INVALID_DIESEL');
  if (![0, 1, 2, 4].includes(state.speed)) errors.push('INVALID_SPEED');
  for (const [good, quantity] of Object.entries(state.inventory)) {
    if (!Number.isFinite(quantity) || quantity < 0) errors.push('INVENTORY_' + good);
  }
  for (const [crop, quantity] of Object.entries(state.seeds)) {
    if (!catalog.crops[crop] || !Number.isInteger(quantity) || quantity < 0) errors.push('SEED_' + crop);
  }
  for (const cell of state.cells) {
    if (cell.unlocked !== (cell.acre < state.acres)) errors.push('DEED_' + cell.id);
    if (cell.crop && !catalog.crops[cell.crop]) errors.push('CROP_' + cell.id);
    if (!inUnitRange(cell.growth) || !inUnitRange(cell.moisture)) errors.push('SOIL_' + cell.id);
    if (cell.nitrogen !== undefined && !inUnitRange(cell.nitrogen)) errors.push('NITROGEN_' + cell.id);
    if (![1, 1.25].includes(cell.rotationBonus ?? 1)) errors.push('ROTATION_' + cell.id);
  }
  const animalIds = new Set();
  for (const animal of state.animals) {
    if (animalIds.has(animal.id)) errors.push('ANIMAL_DUPLICATE_' + animal.id);
    animalIds.add(animal.id);
    if (!catalog.animalPrices[animal.kind]) errors.push('ANIMAL_KIND_' + animal.id);
    if (!inUnitRange(animal.hunger) || !inUnitRange(animal.happiness)) errors.push('ANIMAL_HEALTH_' + animal.id);
    if (!Number.isInteger(animal.ready) || animal.ready < 0) errors.push('ANIMAL_READY_' + animal.id);
  }
  for (const contract of state.contracts || []) {
    if (!['offered', 'accepted', 'expired', 'complete'].includes(contract.status)) errors.push('ORDER_STATUS_' + contract.id);
    if (contract.status === 'complete' && contract.receipt !== contract.unitPrice * contract.quantity + contract.bonus) errors.push('ORDER_RECEIPT_' + contract.id);
  }
  errors.push(...validateExpansionSave(state));
  return errors;
}

export function deterministicFarmFingerprint(state) {
  const payload = {
    seed: state.seed,
    day: state.day,
    season: state.season,
    money: state.money,
    diesel: state.diesel,
    acres: state.acres,
    inventory: state.inventory,
    seeds: state.seeds,
    cells: state.cells.map((cell) => [cell.id, cell.crop, cell.growth, cell.moisture, cell.nitrogen ?? 0.65, cell.rotationBonus ?? 1, Boolean(cell.greenhouse)]),
    animals: state.animals.map((animal) => [animal.id, animal.kind, animal.hunger, animal.progress, animal.ready, animal.age]),
    contracts: state.contracts || [],
    trough: state.trough || 0,
    weather: state.weather,
    vehicleTier: state.vehicleTier,
    mode: state.mode,
    actor: { x: state.player.x, z: state.player.z, yaw: state.player.yaw },
    vehicle: { ...state.vehicle },
  };
  const text = JSON.stringify(payload);
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function farmStageCounts(state) {
  const stages = { soil: 0, shoots: 0, flowering: 0, ripe: 0 };
  for (const cell of state.cells.filter((cell) => cell.unlocked)) {
    const key = !cell.crop ? 'soil' : cell.growth >= 1 ? 'ripe' : cell.growth >= 0.4 ? 'flowering' : 'shoots';
    stages[key] += 1;
  }
  return stages;
}

export function compareFarmReplay(first, second) {
  const a = deterministicFarmFingerprint(first);
  const b = deterministicFarmFingerprint(second);
  return { equal: a === b, first: a, second: b };
}

export function sceneDeliveryChecklist(state, diagnostics) {
  const counts = farmStageCounts(state);
  return {
    tilledSoil: counts.soil > 0,
    growingCrops: counts.shoots + counts.flowering > 0,
    harvestReady: counts.ripe > 0,
    seedsVisible: Object.values(state.seeds).some((count) => count > 0),
    harvestStored: Object.keys(state.seeds).some((crop) => state.inventory[crop] > 0),
    livestock: state.animals.length > 0,
    fourStepMachine: diagnostics.machinery?.rows >= 2,
    currentDay: state.day,
  };
}

function inUnitRange(value) {
  return Number.isFinite(value) && value >= 0 && value <= 1;
}

export function farmStorageAudit(state, catalog) {
  const used = Object.values(state.inventory).reduce((sum, count) => sum + count, 0);
  const pending = state.animals.reduce((sum, animal) => sum + animal.ready, 0);
  return {
    used,
    capacity: catalog.storage,
    free: Math.max(0, catalog.storage - used),
    animalProduceWaiting: pending,
    collectionFits: used + pending <= catalog.storage,
    cargoIsCounter: true,
  };
}

export function validateExpansionSave(state) {
  const errors = [];
  if (!Number.isFinite(state.trough || 0) || state.trough < 0 || state.trough > 24) errors.push('INVALID_TROUGH');
  const ids = new Set();
  for (const order of state.contracts || []) {
    if (ids.has(order.id)) errors.push('DUPLICATE_ORDER');
    ids.add(order.id);
    if (!Number.isInteger(order.quantity) || order.quantity < 1) errors.push('INVALID_ORDER_QUANTITY');
    if (!Number.isFinite(order.bonus) || order.bonus < 0) errors.push('INVALID_ORDER_BONUS');
    if (!Number.isInteger(order.deadline) || order.deadline < order.opened) errors.push('INVALID_ORDER_DEADLINE');
  }
  for (const cell of state.cells) {
    if (!Number.isFinite(cell.fallowDays || 0) || cell.fallowDays < 0) errors.push('INVALID_FALLOW_' + cell.id);
    if (cell.rotationHistory?.length > 4) errors.push('ROTATION_HISTORY_' + cell.id);
  }
  return errors;
}

export function telemetrySceneSummary(state) {
  return {
    scene: state.screenshot || 'LIVE GAME',
    day: state.day,
    season: state.season,
    runningSpeed: state.speed,
    driving: state.driving,
    firstPerson: state.firstPerson,
    panel: state.panel,
    aim: state.aim,
  };
}

import { rotationReport } from '../simulation/soil-crop-rotation-bonus.js';
import { hydrologyReport } from '../simulation/weather-soil-hydrology.js';
import { contractLedger } from '../simulation/seasonal-market-contracts.js';
import { dairyIncomeProjection, herdWelfareReport } from '../simulation/livestock-breeding-dairy.js';
