import { createCropCatalog, FIELD, acreCenter, cropYield } from './crops.js';
import { makeAnimal, nextAnimalId } from './animals.js';
import { machineCatalog } from './machines.js';
import { SEASONS, FESTIVALS, festivalOn } from './calendar.js';

export function craft(s,c,k) {
  const recipe = c.artisan[k], amount = recipe ? availableStock(s, recipe.input) : 0;
  if (!amount) return failure('No unreserved ingredients');
  if (recipe.premium >= 1.6 && !s.upgrades.mill) return failure('Install Mill Press for +60% recipes');
  s.inventory[recipe.input] -= amount; s.inventory[k] += amount; s.revision++;
  return { ok: true, amount, text: recipe.name.toUpperCase() + ' +' + amount + ' / VALUE +' + Math.round((recipe.premium - 1) * 100) + '%' };
}
function failure(text) { return { ok: false, text }; }

export function createCatalog() {
  return {
    crops: createCropCatalog(), machines: machineCatalog(), seasons: SEASONS, festivals: FESTIVALS,
    artisan: Object.fromEntries([
      ['flour', 'Golden Flour', 'wheat', 1.45], ['bread', 'Country Bread', 'flour', 1.6],
      ['cheese', 'Farmhouse Cheese', 'milk', 1.45], ['butter', 'Churned Butter', 'milk', 1.5],
      ['preserves', 'Berry Preserves', 'strawberry', 1.45], ['pie', 'Spiced Pumpkin Pie', 'pumpkin', 1.6],
      ['ham', 'Smoked Ham', 'meat', 1.45], ['cloth', 'Woven Wool Cloth', 'wool', 1.6],
      ['oil', 'Pressed Sunflower Oil', 'sunflower', 1.5], ['tea', 'Royal Saffron Tea', 'saffron', 1.6],
      ['pickles', 'Pickled Turnips', 'turnip', 1.45], ['roast', 'Roasted Herb Potato', 'potato', 1.5],
    ].map(([key, name, input, premium]) => [key, { name, input, premium }])),
    tools: ['Hoe', 'Seeds', 'Water', 'Fertilize', 'Sickle', 'Feed', 'Key'],
    modes: ['PLOW / SOW', 'FERTILIZE', 'WATER', 'HARVEST'],
    animalPrices: { hen: 45, pig: 110, cow: 240, sheep: 160 },
    goodsPrices: { eggs: 6, meat: 32, milk: 11, wool: 28 },
    storage: 3600, dayLength: 180, cellSize: FIELD.pitch,
  };
}
export function upgradeCatalog() {
  return [
    ...machineCatalog().map((m, value) => ({ id: 'machine' + value, name: m.name + ' / ' + m.width + ' ROW', price: m.price, kind: 'machine', value })),
    ...Array.from({ length: 6 }, (_, i) => ({ id: 'acre' + (i + 4), name: 'East Meadow Deed / ACRE ' + (i + 4), price: 300 + i * 100, kind: 'land', value: i + 4 })),
    ...[
      ['greenhouse', 'Heated Winter Greenhouse', 180, 'Winter / Acre 1'],
      ['trough', 'Auto-Feed Trough', 90, '48 rations'],
      ['sprinkler', 'Canal Sprinkler', 260, '+0.6 moisture/day'],
      ['tools', 'Forged Brass Hand Tools', 120, 'Faster swing'],
      ['silo', 'Granary Silo Expansion', 240, '+2,400 storage'],
      ['mill', 'Artisan Mill Press', 220, 'Unlock +60% recipes'],
      ['loft', 'Barn Loft', 160, '+20% animal production'],
      ['lanterns', 'Solar Lanterns', 100, 'Brighter nights'],
      ['rotation', 'Soil Rotation Kit', 150, 'Nitrogen / +25% yield'],
    ].map(([id, name, price, benefit]) => ({ id, name, price, benefit, kind: id })),
  ];
}
export function createGameState(seed = 1210) {
  const catalog = createCatalog();
  const state = {
    version: 6, seed: seed >>> 0, randomState: seed >>> 0,
    started: false, money: 100, diesel: 25, acres: 3, day: 1, minute: 510,
    speed: 1, season: 0, weather: 'Sunny', tool: 4, upgrades: {},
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
    for (let row = 0; row < 16; row++) for (let col = 0; col < 12; col++) {
      const crop = acre === 0 ? (row < 8 ? null : 'wheat') : acre === 1 ? (row < 8 ? 'corn' : 'strawberry') : acre === 2 ? (col < 8 ? 'wheat' : 'pumpkin') : null;
      state.cells.push({ id: state.cells.length, acre, row, col,
        x: center.x + (col - 5.5) * 4.6, z: center.z + (row - 7.5) * 4.6,
        unlocked: acre < 3, tilled: true, crop, growth: acre === 2 ? 1 : acre === 1 ? .68 : crop ? .16 : 0,
        moisture: .65, fertility: 0, harvests: 0, nitrogen: .7, lastCrop: null,
        fallow: 0, rotationBonus: 1, greenhouse: false });
    }
  }
  state.animals = [makeAnimal('pig', 0), makeAnimal('hen', 1)];
  return state;
}
export function randomUnit(state) {
  let value = state.randomState >>> 0;
  value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
  state.randomState = value >>> 0; return state.randomState / 4294967296;
}
export function announce(state, text) { state.notice = text; state.noticeTime = 4; }
export function formatMoney(value) { return '$' + Math.floor(value).toLocaleString('en-US'); }
export function assertState(state) {
  if (![state.money, state.diesel, state.minute, state.day, state.player.pitch].every(Number.isFinite)) throw Error('Non-finite farm state');
  if (state.money < 0 || state.diesel < 0 || state.acres < 3 || state.acres > 9) throw Error('Invalid resources');
  if (Object.values(state.inventory).some(n => !Number.isFinite(n) || n < 0)) throw Error('Invalid inventory');
  if (state.cells.length !== 1728 || state.cells.filter(c => c.unlocked).length !== state.acres * 192) throw Error('Invalid fields');
  return true;
}
export function marketPrice(state, catalog, good) {
  const recipe = catalog.artisan[good];
  if (recipe) return Math.round(marketPrice(state, catalog, recipe.input) * recipe.premium * 100) / 100;
  const base = catalog.crops[good]?.price || catalog.goodsPrices[good] || 0, fair = festivalOn(state.day, catalog);
  const premium = fair && (fair.good === good || fair.good === 'all') ? fair.premium : 1;
  return Math.round(base * [1, 1.12, 1.25, 1.4][state.season] * (1 + Math.sin(state.day * 1.7 + good.length) * .08) * premium);
}
export function transact(state, amount) {
  if (!Number.isFinite(amount) || state.money + amount < 0) return false;
  state.money = Math.round((state.money + amount) * 100) / 100;
  const key = amount >= 0 ? 'earned' : 'spent';
  state.daily[key] += Math.abs(amount); state.lifetime[key] += Math.abs(amount); state.revision++; return true;
}
export function availableStock(state, good, exceptId) {
  const reserved = state.contracts.filter(c => c.status === 'accepted' && c.id !== exceptId).reduce((n, c) =>
    n + ((c.items || { [c.good]: c.quantity })[good] || 0), 0);
  return Math.max(0, (state.inventory[good] || 0) - reserved);
}
export function sellProduce(state, catalog, good, quantity = Infinity) {
  if (!marketPrice(state, catalog, good)) return failure('Not a market good');
  const amount = Math.min(availableStock(state, good), Math.floor(quantity));
  if (!(amount > 0)) return failure('No unreserved stock to sell');
  const value = amount * marketPrice(state, catalog, good);
  state.inventory[good] -= amount; transact(state, value);
  return { ok: true, text: 'SOLD +' + value, amount, value };
}
export function buySupply(state, catalog, kind, key, quantity = 1) {
  if (!Number.isInteger(quantity) || quantity < 1) return failure('Invalid quantity');
  let cost, room;
  if (kind === 'seed') { cost = catalog.crops[key]?.seed; room = Infinity; }
  else if (key === 'diesel') { cost = 3; room = catalog.machines[state.vehicleTier].tank - state.diesel; }
  else if (['feed', 'fertilizer'].includes(key)) {
    cost = key === 'feed' ? 2 : 3;
    room = catalog.storage + (state.upgrades.silo ? 2400 : 0) - Object.values(state.inventory).reduce((a, b) => a + b, 0);
  }
  if (!cost || room < .001) return failure('No storage space');
  const amount = Math.min(quantity, room);
  if (!transact(state, -cost * amount)) return failure('Not enough cash');
  if (kind === 'seed') state.seeds[key] += amount;
  else if (key === 'diesel') state.diesel += amount;
  else state.inventory[key] += amount;
  return { ok: true, text: 'SUPPLIES PURCHASED', amount };
}
export function buyUpgrade(state, catalog, kind, value) {
  const fail = failure;
  let price, spec;
  if (kind === 'animal') {
    price = catalog.animalPrices[value];
    if (!price || state.animals.length >= 24) return fail('Barn capacity reached');
  } else {
    spec = upgradeCatalog().find(u => kind === 'land' ? u.id === 'acre' + (value || state.acres + 1) : kind === 'machine' ? u.id === 'machine' + value : u.id === kind);
    if (!spec) return fail('Unknown upgrade');
    if (kind === 'land' && (spec.value !== state.acres + 1 || state.acres >= 9)) return fail('Buy the next adjacent Acre');
    if (kind === 'machine' && spec.value <= state.vehicleTier) return fail('Machine already owned');
    if (!['land', 'machine'].includes(kind) && state.upgrades[kind]) return fail('Upgrade already owned');
    price = spec.price - (kind === 'machine' ? catalog.machines[state.vehicleTier].price * .5 : 0);
  }
  if (!transact(state, -price)) return fail('Not enough cash');
  if (kind === 'land') { state.acres++; state.cells.forEach(c => { c.unlocked = c.acre < state.acres; }); }
  else if (kind === 'machine') { state.vehicleTier = spec.value; state.working = false; }
  else if (kind === 'animal') state.animals.push(makeAnimal(value, nextAnimalId(state)));
  else {
    state.upgrades[kind] = true;
    if (kind === 'greenhouse') state.cells.filter(c => c.acre === 0).forEach(c => { c.greenhouse = true; });
    if (kind === 'rotation') state.cells.forEach(c => { c.nitrogen = 1; c.fallow = Math.max(1, c.fallow); });
  }
  return { ok: true, text: 'UPGRADE READY' };
}
export function synchronizeContracts(state) {
  const year = Math.floor((state.day - 1) / 48), first = year * 48;
  for (const c of state.contracts) if (c.deadline < state.day && ['open', 'accepted'].includes(c.status)) c.status = 'expired';
  if (state.contracts.some(c => c.year === year)) return;
  const baskets = [
    ['Spring Fair Basket', 7, { pumpkin: 4, cheese: 2, eggs: 3 }, 360],
    ['Blossom Picnic', 12, { pea: 8, bread: 2, preserves: 2 }, 420],
    ['Summer Sun Basket', 20, { melon: 6, oil: 3, butter: 2 }, 690],
    ['Autumn Hearth', 30, { pie: 3, roast: 4, meat: 3 }, 780],
    ['Winter Wool Drive', 38, { cloth: 4, pickles: 4 }, 640],
    ['Lantern Feast', 48, { tea: 4, ham: 3, kale: 6 }, 1200],
  ];
  baskets.forEach(([name, deadline, items, reward], i) => state.contracts.push({ id: year + '-basket-' + i, year, name, items, reward, deadline: first + deadline, status: 'open' }));
  state.contracts = state.contracts.slice(-12); state.revision++;
}
export function actOnContract(state, id, action) {
  const contract = state.contracts.find(c => c.id === id);
  if (!contract || contract.deadline < state.day) return failure('Contract expired');
  if (action === 'accept' && contract.status === 'open') contract.status = 'accepted';
  else if (action === 'deliver' && contract.status === 'accepted') {
    const items = contract.items || { [contract.good]: contract.quantity };
    if (Object.entries(items).some(([k, n]) => availableStock(state, k, id) < n)) return failure('Gather every basket ingredient');
    Object.entries(items).forEach(([k, n]) => { state.inventory[k] -= n; });
    transact(state, contract.reward); contract.status = 'complete';
  } else if (action === 'cancel' && contract.status === 'accepted') contract.status = 'open';
  else return failure('Order unavailable');
  state.revision++; return { ok: true, text: 'TOWN ORDER ' + contract.status.toUpperCase() };
}
export function granaryInventory(state, catalog) {
  const rows = Object.entries(state.inventory).map(([key, quantity]) => {
    const price = marketPrice(state, catalog, key); return { key, quantity, price, value: quantity * price };
  });
  return { rows, used: rows.reduce((n, r) => n + r.quantity, 0), capacity: catalog.storage + (state.upgrades.silo ? 2400 : 0),
    value: rows.reduce((n, r) => n + r.value, 0), grain: Object.keys(catalog.crops).reduce((n, k) => n + state.inventory[k], 0) };
}
export function farmNetWorth(state, catalog) {
  const animals = state.animals.reduce((n, a) => n + catalog.animalPrices[a.type] * .75, 0);
  const standing = state.cells.filter(c => c.unlocked && c.crop).reduce((n, c) => n + cropYield(c, catalog.crops[c.crop]) * c.growth * marketPrice(state, catalog, c.crop), 0);
  const nursery = state.cells.filter(c => c.unlocked && c.greenhouse).length / 192 * 135;
  return Math.floor(state.money + granaryInventory(state, catalog).value + state.acres * 180 + animals + standing + nursery + catalog.machines[state.vehicleTier].price * .75);
}
export function seasonTally(state, catalog) {
  const returns = catalog.seasons.map(season => ({ season, net: Math.round(state.ledger.filter(e => e.season === season).reduce((n, e) => n + e.net, 0) * 100) / 100 }));
  const netWorth = farmNetWorth(state, catalog);
  const score = Math.min(100, Math.floor(netWorth / 150) + Math.min(20, state.acres * 3) + Math.min(20, state.lifetime.harvested / 20));
  return { returns, netWorth, score, grade: score >= 85 ? 'S' : score >= 65 ? 'A' : score >= 45 ? 'B' : 'C', crops: granaryInventory(state, catalog).grain,
    barn: ['eggs', 'meat', 'milk', 'wool'].map(key => ({ key, quantity: state.inventory[key], value: state.inventory[key] * marketPrice(state, catalog, key) })) };
}
export function snapshot(state) {
  return { ...structuredClone(state), locked: false, aimObject: null, screenshot: '', panel: null, working: false };
}
export function createSaveStorage(storage) {
  const key = 'harvest-horizon-save';
  return {
    save(state) { try { storage?.setItem(key, JSON.stringify(snapshot(state))); return Boolean(storage); } catch { return false; } },
    load() {
      try {
        const data = JSON.parse(storage?.getItem(key) || 'null');
        if (!data || ![4.1, 6].includes(data.version)) return null;
        const base = createGameState(data.seed), result = { ...base, ...data, upgrades: { ...base.upgrades, ...data.upgrades },
          player: { ...base.player, ...data.player }, inventory: { ...base.inventory, ...data.inventory }, seeds: { ...base.seeds, ...data.seeds } };
        if (data.version !== 6) result.contracts = [];
        Object.assign(result, { version: 6, locked: false, panel: null, screenshot: '', aimObject: null, working: false });
        result.vehicle.velocity = 0; assertState(result);
        if (!result.cells.every(c => Number.isFinite(c.moisture) && c.moisture >= 0 && c.moisture <= 1)) return null;
        return result;
      } catch { return null; }
    },
  };
}
export function safeStorage() { try { return localStorage; } catch { return null; } }
export function downloadJson(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
