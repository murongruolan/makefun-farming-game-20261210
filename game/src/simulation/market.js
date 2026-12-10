export function marketPrice(state, catalog, good) {
  const crop = catalog.crops[good];
  const base = crop ? crop.price : catalog.goodsPrices[good];
  if (!base) return 0;
  const seasonal = [1.0, 1.12, 1.25, 1.4][state.season];
  const wave = 1 + Math.sin(state.day * 1.7 + good.length) * 0.08;
  const day = (state.day - 1) % YEAR_DAYS + 1;
  const event = catalog.festivals.find((item) => item.day === day && (item.good === good || item.good === 'all'));
  return Math.round(base * seasonal * wave * (event ? event.premium : 1));
}

export function sellGoods(state, catalog, good, requested = Infinity) {
  if (!(good in catalog.crops) && !(good in catalog.goodsPrices)) {
    return { ok: false, text: 'This item is not tradable' };
  }
  const available = Math.max(0, (state.inventory[good] || 0) - reservedContractStock(state, good));
  const count = Math.min(available, Math.max(0, requested));
  const quantity = Math.floor(count);
  if (!quantity) return { ok: false, text: 'Nothing to sell / accepted order stock reserved' };
  const income = quantity * marketPrice(state, catalog, good);
  state.inventory[good] -= quantity;
  credit(state, income);
  return { ok: true, income, text: '+' + formatMoney(income) + ' sold ' + quantity + ' ' + good };
}

export function buySeeds(state, catalog, crop, quantity = 12) {
  const spec = catalog.crops[crop];
  if (!spec || !Number.isInteger(quantity) || quantity <= 0) {
    return { ok: false, text: 'Invalid seed order' };
  }
  const price = spec.seed * quantity;
  if (!debit(state, price)) return { ok: false, text: 'Insufficient cash' };
  state.seeds[crop] += quantity;
  return { ok: true, text: '+' + quantity + ' ' + spec.name + ' seeds' };
}

export function buySupply(state, catalog, kind, quantity = 10) {
  const prices = {
    diesel: catalog.dieselPrice,
    feed: catalog.feedPrice,
    fertilizer: catalog.fertilizerPrice,
  };
  if (!prices[kind] || !Number.isInteger(quantity) || quantity <= 0) {
    return { ok: false, text: 'Invalid supply order' };
  }
  if (kind === 'diesel') {
    const tank = catalog.machines[state.vehicleTier].tank;
    quantity = Math.min(quantity, Math.floor(tank - state.diesel));
  }
  if (!quantity) return { ok: false, text: 'Tank is already full' };
  if (!debit(state, prices[kind] * quantity)) {
    return { ok: false, text: 'Insufficient cash' };
  }
  if (kind === 'diesel') state.diesel += quantity;
  else state.inventory[kind] += quantity;
  return { ok: true, text: '+' + quantity + ' ' + kind.toUpperCase() };
}

export function credit(state, amount) {
  if (!Number.isFinite(amount) || amount <= 0) return false;
  state.money += amount;
  state.daily.earned += amount;
  state.lifetime.earned += amount;
  state.revision += 1;
  return true;
}

export function debit(state, amount) {
  if (!Number.isFinite(amount) || amount < 0 || amount > state.money) return false;
  state.money -= amount;
  state.daily.spent += amount;
  state.lifetime.spent += amount;
  state.revision += 1;
  return true;
}

export function sellAllGoods(state, catalog) {
  let income = 0;
  for (const good of tradableGoods(catalog)) {
    const result = sellGoods(state, catalog, good);
    if (result.ok) income += result.income;
  }
  return { ok: income > 0, income, text: 'Market receipts: ' + formatMoney(income) };
}

export function tradableGoods(catalog) {
  return [...Object.keys(catalog.crops), ...Object.keys(catalog.goodsPrices)];
}

export function marketPremium(state) {
  return Math.round(([1, 1.12, 1.25, 1.4][state.season] - 1) * 100);
}

export function marketQuotes(state, catalog) {
  return tradableGoods(catalog).map((good) => ({
    good,
    amount: state.inventory[good],
    price: marketPrice(state, catalog, good),
    value: marketPrice(state, catalog, good) * state.inventory[good],
    reserved: reservedContractStock(state, good),
    sellable: Math.max(0, state.inventory[good] - reservedContractStock(state, good)),
    unit: catalog.crops[good] ? 'BU' : 'UNITS',
    currency: 'USD',
    marketDay: state.day,
  }));
}

export function cropTradeProjection(state, catalog, cropKey, bags = 12) {
  const crop = catalog.crops[cropKey];
  if (!crop || bags <= 0) return null;
  const seedCost = crop.seed * bags;
  const yieldCount = crop.yield * bags;
  const gross = marketPrice(state, catalog, cropKey) * yieldCount;
  return {
    crop: cropKey,
    seedCost,
    yieldCount,
    gross,
    margin: gross - seedCost,
    days: crop.days,
    affordable: state.money >= seedCost,
  };
}

export function currentSeasonMultiplier(state) {
  return [1, 1.12, 1.25, 1.4][state.season];
}

export function marketPriceOutlook(state, catalog, good, days = 3) {
  return Array.from({ length: days }, (_, offset) => {
    const day = state.day + offset + 1;
    const season = Math.floor((day - 1) / SEASON_DAYS) % 4;
    const projected = { ...state, day, season };
    const price = marketPrice(projected, catalog, good);
    const current = marketPrice(state, catalog, good);
    return {
      day,
      season: catalog.seasons[season],
      price,
      change: price - current,
      premium: Math.round((currentSeasonMultiplier(projected) - 1) * 100),
      crossesSeason: season !== state.season,
    };
  });
}

export function marketStockReservationReport(state, catalog) {
  const rows = marketQuotes(state, catalog);
  return {
    grossValue: rows.reduce((sum, row) => sum + row.value, 0),
    sellableValue: rows.reduce((sum, row) => sum + row.sellable * row.price, 0),
    reservedValue: rows.reduce((sum, row) => sum + Math.min(row.amount, row.reserved) * row.price, 0),
    reservedGoods: rows.filter((row) => row.reserved > 0).map((row) => ({
      good: row.good,
      target: row.reserved,
      stocked: Math.min(row.amount, row.reserved),
      shortfall: Math.max(0, row.reserved - row.amount),
    })),
  };
}

export function marketSaleTooltip(state, catalog, good) {
  const row = marketQuotes(state, catalog).find((quote) => quote.good === good);
  if (!row) return 'NOT TRADED';
  const future = marketPriceOutlook(state, catalog, good);
  return [
    row.sellable + ' AVAILABLE FOR SALE',
    row.reserved + ' RESERVED FOR CO-OP ORDERS',
    'NEXT 3 DAYS: ' + future.map((day) => 'D' + day.day + ' $' + day.price).join(' / '),
  ].join(' / ');
}

import { formatMoney } from '../core/catalog.js';
import { reservedContractStock } from './seasonal-market-contracts.js';
import { SEASON_DAYS, YEAR_DAYS } from './calendar.js';
