import { acreCenter, FIELD, SITES, createCatalog } from './catalog.js';

export function createGameState(seed = 1210) {
  const catalog = createCatalog();
  const state = {
    version: 4.1, seasonDays: 12, seed: seed >>> 0, randomState: seed >>> 0,
    started: false, money: 100, diesel: 25, acres: 3, day: 1, minute: 510,
    speed: 1, season: 0, weather: 'Sunny', tool: 4,
    selectedCrop: 'wheat', vehicleTier: 0, driving: false, firstPerson: false,
    mode: 3, working: false, mapOpen: false, locked: false,
    vehicle: { x: 90, z: 105, yaw: 0, velocity: 0, steering: 0, cargo: 0 },
    player: { x: 66, z: 101, yaw: 0, pitch: -.35, orbitPitch: .62, swing: 0, stride: 0 },
    inventory: { ...Object.fromEntries([...Object.keys(catalog.crops), ...Object.keys(catalog.artisan), ...Object.keys(catalog.goodsPrices)].map(k => [k, 0])), feed: 12, fertilizer: 18 },
    seeds: { ...Object.fromEntries(Object.keys(catalog.crops).map(k => [k, 6])), wheat: 36, turnip: 12, corn: 12 },
    cells: [], animals: [], ledger: [], contracts: [], trough: 0,
    daily: { earned: 0, spent: 0, harvested: 0 }, lifetime: { earned: 0, spent: 0, harvested: 0 },
    panel: null, summary: null, revision: 1, aim: -1, aimObject: null,
    notice: '', noticeTime: 0, totalTime: 0, screenshot: '', autosaveAt: 0,
  };
  for (let acre = 0; acre < 9; acre++) {
    const center = acreCenter(acre);
    for (let row = 0; row < FIELD.rows; row++) for (let col = 0; col < FIELD.cols; col++) {
      const crop = acre === 0 ? (row < 8 ? null : 'wheat') : acre === 1 ? (row < 8 ? 'corn' : 'strawberry') : acre === 2 ? (col < 8 ? 'wheat' : 'pumpkin') : null;
      state.cells.push({ id: state.cells.length, acre, row, col,
        x: center.x + (col - 5.5) * FIELD.pitch, z: center.z + (row - 7.5) * FIELD.pitch,
        unlocked: acre < 3, tilled: true, crop, growth: acre === 2 ? 1 : acre === 1 ? .68 : crop ? .16 : 0,
        moisture: .65, fertility: 0, harvests: 0, nitrogen: .7, lastCrop: null,
        fallow: 0, rotationBonus: 1, greenhouse: false,
      });
    }
  }
  state.animals = [makeAnimal('pig', 0), makeAnimal('hen', 1)];
  return state;
}

export function makeAnimal(type, id) {
  return { id, type, x: SITES.pen.x - 2 + id % 4 * 3.2, z: SITES.pen.z + 8 - Math.floor(id / 4) * 3.2,
    hunger: .72, happiness: .7, progress: 0, ready: 0, bredDay: -20, fed: false };
}

export function announce(state, text) {
  state.notice = text;
  state.noticeTime = 4;
}

export function randomUnit(state) {
  let value = state.randomState >>> 0;
  value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
  state.randomState = value >>> 0;
  return state.randomState / 4294967296;
}

export function assertState(state) {
  if (![state.money, state.diesel, state.minute, state.day, state.player.pitch].every(Number.isFinite)) throw Error('Non-finite farm state');
  if (state.money < 0 || state.diesel < 0 || state.acres < 3 || state.acres > 9) throw Error('Invalid resources');
  if (Object.values(state.inventory).some(n => !Number.isFinite(n) || n < 0)) throw Error('Invalid inventory');
  const count = FIELD.cols * FIELD.rows;
  if (state.cells.length !== 9 * count || state.cells.filter(c => c.unlocked).length !== state.acres * count) throw Error('Invalid fields');
  return true;
}
