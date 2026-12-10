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
  }
  for (const animal of data.animals) {
    if (!['hen', 'pig', 'cow'].includes(animal.kind)) return false;
    if (!Number.isFinite(animal.hunger) || animal.hunger < 0 || animal.hunger > 1) return false;
    if (!Number.isFinite(animal.progress) || animal.progress < 0 || animal.progress >= 1) return false;
  }
  return true;
}

export function restoreSave(state, data) {
  if (!validSave(data)) return false;
  const seed = state.seed;
  Object.assign(state, structuredClone(data));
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
