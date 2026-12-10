import { createGameState, assertState, makeAnimal } from './state.js';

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
        if (!data || ![1, 4, 4.1].includes(data.version)) return null;
        const base = createGameState(data.seed);
        const result = { ...base, ...data, player: { ...base.player, ...data.player },
          inventory: { ...base.inventory, ...data.inventory }, seeds: { ...base.seeds, ...data.seeds } };
        if (data.version !== 4.1) {
          if (data.cells.length !== 432) return null;
          result.cells = base.cells.map(cell => {
            const old = data.cells[cell.acre * 48 + Math.floor(cell.row / 2) * 6 + Math.floor(cell.col / 2)];
            const { id, acre, row, col, x, z, unlocked, ...soil } = old;
            return { ...cell, ...soil, unlocked: cell.acre < result.acres };
          });
          Object.assign(result.player, { x: base.player.x, z: base.player.z });
          Object.assign(result.vehicle, { x: base.vehicle.x, z: base.vehicle.z });
          result.animals = result.animals.map(a => ({ ...a, x: makeAnimal(a.type, a.id).x, z: makeAnimal(a.type, a.id).z }));
        }
        Object.assign(result, { version: 4.1, locked: false, panel: null, screenshot: '', aimObject: null, working: false });
        result.vehicle.velocity = 0;
        assertState(result);
        if (!result.cells.every(c => Number.isFinite(c.moisture) && c.moisture >= 0 && c.moisture <= 1)) return null;
        return result;
      } catch { return null; }
    },
  };
}

export function snapshot(state) {
  return { ...structuredClone(state), locked: false, aimObject: null, screenshot: '', panel: null, working: false };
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
