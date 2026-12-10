export function granaryInventory(state, catalog) {
  const rows = marketQuotes(state, catalog);
  const grain = Object.keys(catalog.crops).reduce((sum, key) => {
    return sum + state.inventory[key];
  }, 0);
  const used = Object.values(state.inventory).reduce((sum, count) => sum + count, 0);
  const value = rows.reduce((sum, row) => sum + row.value, 0);
  return {
    rows,
    grain,
    used,
    capacity: catalog.storage,
    percent: used / catalog.storage,
    value,
    eggs: state.inventory.eggs,
    meat: state.inventory.meat,
    milk: state.inventory.milk,
    feed: state.inventory.feed,
    fertilizer: state.inventory.fertilizer,
  };
}

export function farmValuation(state, catalog) {
  const granary = granaryInventory(state, catalog);
  const livestock = state.animals.reduce((sum, animal) => {
    return sum + catalog.animalPrices[animal.kind] * 0.75;
  }, 0);
  const land = landEquity(state) + greenhouseAssetValue(state);
  const equipment = equipmentEquity(state, catalog);
  const crops = standingCropValue(state, catalog);
  const cash = state.money;
  return {
    cash,
    livestock,
    land,
    equipment,
    crops,
    inventory: granary.value,
    total: Math.round(cash + livestock + land + equipment + crops + granary.value),
  };
}

export function standingCropValue(state, catalog) {
  let value = 0;
  for (const cell of state.cells) {
    if (!cell.unlocked || !cell.crop) continue;
    const crop = catalog.crops[cell.crop];
    const boost = (cell.fertility ? 1.5 : 1) * (cell.rotationBonus || 1);
    value += crop.yield * marketPrice(state, catalog, cell.crop) * cell.growth * boost;
  }
  return Math.round(value);
}

export function seasonLedger(state, catalog) {
  return catalog.seasons.map((season) => {
    const entries = state.ledger.filter((entry) => entry.season === season);
    return {
      season,
      days: entries.length,
      earned: entries.reduce((sum, entry) => sum + entry.earned, 0),
      spent: entries.reduce((sum, entry) => sum + entry.spent, 0),
      harvest: entries.reduce((sum, entry) => sum + entry.harvested, 0),
      net: entries.reduce((sum, entry) => sum + entry.net, 0),
    };
  });
}

export function storageAvailable(state, catalog) {
  return Math.max(0, catalog.storage - granaryInventory(state, catalog).used);
}

export function inventoryCategories(state, catalog) {
  return [
    {
      name: 'FIELD CROPS / BU',
      items: Object.keys(catalog.crops),
    },
    {
      name: 'LIVESTOCK PRODUCE',
      items: ['eggs', 'meat', 'milk', 'wool'],
    },
    {
      name: 'WORKSHOP SUPPLIES',
      items: ['feed', 'fertilizer'],
    },
  ].map((category) => ({
    ...category,
    rows: category.items.map((key) => ({
      key,
      count: state.inventory[key],
      value: marketPrice(state, catalog, key) * state.inventory[key],
    })),
  }));
}

export function incomePerDay(state) {
  if (!state.ledger.length) return 0;
  return state.ledger.reduce((sum, entry) => sum + entry.net, 0) / state.ledger.length;
}

export function winterReserveReport(state) {
  const animals = state.animals.length;
  const feed = state.inventory.feed;
  return {
    animals,
    feed,
    feedingDays: animals ? Math.floor(feed / animals) : SEASON_DAYS,
    winterRequirement: animals * SEASON_DAYS,
    shortfall: Math.max(0, animals * SEASON_DAYS - feed),
    eggs: state.inventory.eggs,
    meat: state.inventory.meat,
    milk: state.inventory.milk,
  };
}

export function inventoryUnit(catalog, good) {
  return catalog.crops[good] ? 'BU' : 'UNITS';
}

import { marketQuotes, marketPrice } from './market.js';
import { landEquity, equipmentEquity } from './upgrades.js';
import { greenhouseAssetValue } from './weather-soil-hydrology.js';
import { SEASON_DAYS } from './calendar.js';
