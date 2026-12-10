import { createGameState, assertState } from './state.js';

export function createSaveStorage(storage) {
  const key = 'harvest-horizon-save';
  return {
    save(state) {
      try { storage?.setItem(key, JSON.stringify(snapshot(state))); return Boolean(storage); }
      catch { return false; }
    },
    load() {
      try {
        const data = JSON.parse(storage?.getItem(key) || 'null');
        if (!data || ![1, 4].includes(data.version)) return null;
        const base = createGameState(data.seed);
        const result = { ...base, ...data, player: { ...base.player, ...data.player },
          inventory: { ...base.inventory, ...data.inventory }, seeds: { ...base.seeds, ...data.seeds } };
        if (data.version !== 4) {
          result.cells = base.cells.map((cell, i) => ({ ...cell, ...data.cells[i], x: cell.x, z: cell.z }));
          result.player.x *= 1.9; result.player.z *= 1.9;
          result.vehicle.x *= 1.9; result.vehicle.z *= 1.9;
          result.animals.forEach(a => { a.x *= 1.9; a.z *= 1.9; });
        }
        result.version = 4; result.locked = false; result.panel = null; result.screenshot = '';
        result.aimObject = null; result.working = false; result.vehicle.velocity = 0;
        assertState(result);
        if (!result.cells.every(c => Number.isFinite(c.moisture) && c.moisture >= 0 && c.moisture <= 1)) return null;
        return result;
      } catch { return null; }
    },
  };
}

export function snapshot(state) {
  const data = structuredClone(state);
  Object.assign(data, { locked: false, aimObject: null, screenshot: '', panel: null, working: false });
  return data;
}

export function downloadJson(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function safeStorage() {
  try { return localStorage; } catch { return null; }
}
