import { festivalOn } from './calendar.js';

export function marketPrice(state, catalog, good) {
  if (catalog.artisan[good]) return Math.round(marketPrice(state, catalog, catalog.artisan[good].input) * 145) / 100;
  const base = catalog.crops[good]?.price || catalog.goodsPrices[good] || 0;
  const fair = festivalOn(state.day, catalog);
  const premium = fair && (fair.good === good || fair.good === 'all') ? fair.premium : 1;
  return Math.round(base * [1, 1.12, 1.25, 1.4][state.season] * (1 + Math.sin(state.day * 1.7 + good.length) * .08) * premium);
}

export function transact(state, amount) {
  if (!Number.isFinite(amount) || state.money + amount < 0) return false;
  state.money += amount;
  const key = amount >= 0 ? 'earned' : 'spent';
  state.daily[key] += Math.abs(amount); state.lifetime[key] += Math.abs(amount);
  state.revision++;
  return true;
}

export function sellProduce(state, catalog, good, quantity = Infinity) {
  if (!marketPrice(state, catalog, good)) return { ok: false, text: 'Not a market good' };
  const amount = Math.min(availableStock(state, good), Math.floor(quantity));
  if (!(amount > 0)) return { ok: false, text: 'No unreserved stock to sell' };
  const value = amount * marketPrice(state, catalog, good);
  state.inventory[good] -= amount; transact(state, value);
  return { ok: true, text: 'SOLD +' + value, amount, value };
}

export function processArtisan(state, catalog, good) {
  const recipe = catalog.artisan[good];
  const amount = recipe ? availableStock(state, recipe.input) : 0;
  if (!amount) return { ok: false, text: 'No unreserved ingredients' };
  // One-to-one conversion; only sales affect cash.
  state.inventory[recipe.input] -= amount;
  state.inventory[good] += amount; state.revision++;
  return { ok: true, amount, text: recipe.name.toUpperCase() + ' +' + amount + ' / VALUE +45%' };
}

function availableStock(state, good) {
  const reserved = state.contracts.filter(c => c.status === 'accepted' && c.good === good).reduce((n, c) => n + c.quantity, 0);
  return Math.max(0, (state.inventory[good] || 0) - reserved);
}

export function buySupply(state, catalog, kind, key, quantity = 1) {
  if (!Number.isInteger(quantity) || quantity < 1) return { ok: false, text: 'Invalid quantity' };
  let cost, room;
  if (kind === 'seed') { cost = catalog.crops[key]?.seed; room = Infinity; }
  else if (key === 'diesel') { cost = 3; room = catalog.machines[state.vehicleTier].tank - state.diesel; }
  else if (['feed', 'fertilizer'].includes(key)) {
    cost = key === 'feed' ? 2 : 3;
    room = catalog.storage - Object.values(state.inventory).reduce((a, b) => a + b, 0);
  }
  if (!cost || room < .001) return { ok: false, text: 'No storage space' };
  const amount = Math.min(quantity, room);
  if (!transact(state, -cost * amount)) return { ok: false, text: 'Not enough cash' };
  if (kind === 'seed') state.seeds[key] += amount;
  else if (key === 'diesel') state.diesel += amount;
  else state.inventory[key] += amount;
  return { ok: true, text: 'SUPPLIES PURCHASED', amount };
}
