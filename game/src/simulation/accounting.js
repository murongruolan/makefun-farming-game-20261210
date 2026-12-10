import { marketPrice } from './market.js';
import { FIELD } from '../core/catalog.js';
import { cropYield } from './crops.js';

export function granaryInventory(state, catalog) {
  const rows = Object.entries(state.inventory).map(([key, quantity]) => {
    const price = marketPrice(state, catalog, key); return { key, quantity, price, value: quantity * price };
  });
  return { rows, used: rows.reduce((n, r) => n + r.quantity, 0), capacity: catalog.storage,
    value: rows.reduce((n, r) => n + r.value, 0),
    grain: Object.keys(catalog.crops).reduce((n, k) => n + state.inventory[k], 0) };
}

export function farmNetWorth(state, catalog) {
  const animals = state.animals.reduce((n, a) => n + catalog.animalPrices[a.type] * .75, 0);
  const standing = state.cells.filter(c => c.unlocked && c.crop).reduce((n, c) => n + cropYield(c, catalog.crops[c.crop]) * c.growth * marketPrice(state, catalog, c.crop), 0);
  const nursery = state.cells.filter(c => c.unlocked && c.greenhouse).length / (FIELD.rows * FIELD.cols) * 135;
  return Math.floor(state.money + granaryInventory(state, catalog).value + state.acres * 180 + animals + standing + nursery + catalog.machines[state.vehicleTier].price * .75);
}

export function seasonTally(state, catalog) {
  const returns = catalog.seasons.map(season => ({ season,
    net: Math.round(state.ledger.filter(e => e.season === season).reduce((n, e) => n + e.net, 0) * 100) / 100 }));
  const netWorth = farmNetWorth(state, catalog);
  const score = Math.min(100, Math.floor(netWorth / 150) + Math.min(20, state.acres * 3) + Math.min(20, state.lifetime.harvested / 20));
  return { returns, netWorth, score, grade: score >= 85 ? 'S' : score >= 65 ? 'A' : score >= 45 ? 'B' : 'C',
    crops: granaryInventory(state, catalog).grain,
    barn: ['eggs', 'meat', 'milk', 'wool'].map(key => ({ key, quantity: state.inventory[key], value: state.inventory[key] * marketPrice(state, catalog, key) })) };
}
