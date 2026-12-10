export function createSaveStorage(storage = globalThis.localStorage) {
  const key = 'harvest-horizon-save-v1';
  let available = Boolean(storage);
  let lastError = '';
  function save(state) {
    if (!available || state.screenshot) return false;
    try {
      storage.setItem(key, JSON.stringify(savePayload(state)));
      return true;
    } catch (error) {
      lastError = String(error.message || error);
      available = false;
      return false;
    }
  }
  function load() {
    if (!available) return null;
    try {
      const text = storage.getItem(key);
      if (!text) return null;
      const data = JSON.parse(text);
      return validSave(data) ? data : null;
    } catch (error) {
      lastError = String(error.message || error);
      return null;
    }
  }
  function clear() {
    try {
      storage?.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }
  return {
    save,
    load,
    clear,
    status: () => ({ available, lastError }),
  };
}

export function savePayload(state) {
  const payload = structuredClone(state);
  payload.panel = null;
  payload.screenshot = '';
  payload.working = false;
  payload.started = false;
  payload.vehicle.velocity = 0;
  payload.player.swing = 0;
  payload.events = [];
  return payload;
}

export function validSave(data) {
  if (!data || data.version !== 1) return false;
  if (!Number.isInteger(data.day) || data.day < 1) return false;
  if (data.seasonDays !== undefined && data.seasonDays !== SEASON_DAYS) return false;
  if (!Number.isInteger(data.acres) || data.acres < 3 || data.acres > 9) return false;
  if (!Number.isFinite(data.money) || data.money < 0) return false;
  if (!Number.isFinite(data.diesel) || data.diesel < 0 || data.diesel > 140) return false;
  if (!Number.isInteger(data.vehicleTier) || data.vehicleTier < 0 || data.vehicleTier > 2) return false;
  if (!Array.isArray(data.cells) || data.cells.length !== 432) return false;
  if (!Array.isArray(data.animals) || data.animals.length > 12) return false;
  if (!data.inventory || !data.seeds || !data.player || !data.vehicle) return false;
  if (!Number.isInteger(data.season) || data.season < 0 || data.season > 3) return false;
  if (![0, 1, 2, 4].includes(data.speed)) return false;
  if (!Number.isFinite(data.minute) || data.minute < 0 || data.minute > 1470) return false;
  for (const actor of [data.player, data.vehicle]) {
    for (const key of ['x', 'z', 'yaw']) {
      if (!Number.isFinite(actor[key])) return false;
    }
  }
  for (const count of Object.values(data.seeds)) {
    if (!Number.isInteger(count) || count < 0) return false;
  }
  for (const value of Object.values(data.inventory)) {
    if (!Number.isFinite(value) || value < 0) return false;
  }
  for (const cell of data.cells) {
    if (cell.crop && !['wheat', 'turnip', 'corn', 'pumpkin', 'strawberry'].includes(cell.crop)) return false;
    if (!Number.isFinite(cell.growth) || cell.growth < 0 || cell.growth > 1) return false;
    if (!Number.isFinite(cell.moisture) || cell.moisture < 0 || cell.moisture > 1) return false;
    if (!validSoilExtension(cell)) return false;
  }
  for (const animal of data.animals) {
    if (!['hen', 'pig', 'cow', 'sheep'].includes(animal.kind)) return false;
    if (!Number.isFinite(animal.hunger) || animal.hunger < 0 || animal.hunger > 1) return false;
    if (!Number.isFinite(animal.progress) || animal.progress < 0 || animal.progress >= 1) return false;
    if (!Number.isInteger(animal.ready) || animal.ready < 0) return false;
    if (!Number.isFinite(animal.happiness) || animal.happiness < 0 || animal.happiness > 1) return false;
    if (!Number.isFinite(animal.age) || animal.age < 0) return false;
  }
  if (new Set(data.animals.map((animal) => animal.id)).size !== data.animals.length) return false;
  if (!validContractExtension(data)) return false;
  return true;
}

export function restoreSave(state, data) {
  if (!validSave(data)) return false;
  const seed = state.seed;
  Object.assign(state, structuredClone(data));
  if (data.seasonDays !== SEASON_DAYS) {
    // Preserve the old season and its elapsed days without losing farm assets.
    const migrateDay = (day) => Math.floor((day - 1) / 7) * SEASON_DAYS + (day - 1) % 7 + 1;
    state.day = migrateDay(data.day);
    state.ledger.forEach((entry) => { entry.day = migrateDay(entry.day); });
    if (state.lastBreedingDay > 0) state.lastBreedingDay = migrateDay(state.lastBreedingDay);
    state.cells.forEach((cell) => {
      cell.rotationHistory?.forEach((entry) => { entry.day = migrateDay(entry.day); });
    });
    state.contracts?.forEach((contract) => {
      contract.opened = migrateDay(contract.opened);
      contract.deadline = Math.floor((contract.deadline - 1) / 7) * SEASON_DAYS + SEASON_DAYS;
      if (contract.completedDay) contract.completedDay = migrateDay(contract.completedDay);
    });
  }
  state.seasonDays = SEASON_DAYS;
  state.season = Math.floor((state.day - 1) / SEASON_DAYS) % 4;
  state.inventory.wool ??= 0;
  state.contracts ??= [];
  state.trough ??= 0;
  state.seed = seed;
  state.started = false;
  state.panel = null;
  state.working = false;
  state.revision += 1;
  return true;
}

export function shouldAutosave(state) {
  if (!state.started || state.screenshot) return false;
  return state.totalTime - state.autosaveAt >= 15;
}

export function autosave(state, storage) {
  if (!shouldAutosave(state)) return false;
  state.autosaveAt = state.totalTime;
  return storage.save(state);
}

export function safeStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function validSoilExtension(cell) {
  if (cell.nitrogen !== undefined && (!Number.isFinite(cell.nitrogen) || cell.nitrogen < 0 || cell.nitrogen > 1)) return false;
  if (cell.rotationBonus !== undefined && ![1, 1.25].includes(cell.rotationBonus)) return false;
  if (cell.fallowDays !== undefined && (!Number.isFinite(cell.fallowDays) || cell.fallowDays < 0)) return false;
  if (cell.snowpack !== undefined && (!Number.isFinite(cell.snowpack) || cell.snowpack < 0 || cell.snowpack > 2)) return false;
  if (cell.greenhouse !== undefined && typeof cell.greenhouse !== 'boolean') return false;
  if (cell.rotationHistory !== undefined) {
    if (!Array.isArray(cell.rotationHistory) || cell.rotationHistory.length > 4) return false;
    for (const entry of cell.rotationHistory) {
      if (!entry || !['wheat', 'corn', 'turnip', 'pumpkin', 'strawberry'].includes(entry.crop)) return false;
      if (!Number.isInteger(entry.day) || entry.day < 1) return false;
      if (![1, 1.25].includes(entry.bonus)) return false;
    }
  }
  return true;
}

function validContractExtension(data) {
  if (data.trough !== undefined && (!Number.isFinite(data.trough) || data.trough < 0 || data.trough > 24)) return false;
  if (data.contracts === undefined) return true;
  if (!Array.isArray(data.contracts) || data.contracts.length > 12) return false;
  const ids = new Set();
  for (const contract of data.contracts) {
    if (!contract || typeof contract.id !== 'string' || ids.has(contract.id)) return false;
    ids.add(contract.id);
    if (!['offered', 'accepted', 'expired', 'complete'].includes(contract.status)) return false;
    if (!['wheat', 'turnip', 'corn', 'pumpkin', 'strawberry', 'eggs', 'meat', 'milk', 'wool'].includes(contract.good)) return false;
    if (!Number.isInteger(contract.quantity) || contract.quantity <= 0) return false;
    if (!Number.isInteger(contract.opened) || !Number.isInteger(contract.deadline) || contract.deadline < contract.opened) return false;
    if (!Number.isFinite(contract.unitPrice) || contract.unitPrice < 0) return false;
    if (!Number.isFinite(contract.bonus) || contract.bonus < 0) return false;
    if (contract.status === 'complete' && contract.receipt !== contract.quantity * contract.unitPrice + contract.bonus) return false;
  }
  return true;
}

import { SEASON_DAYS } from '../simulation/calendar.js';
