import { weatherForDay } from './weather.js';
import { festivalOn } from './calendar.js';
import { marketPrice } from './market.js';

export function seasonalCalendar(state, catalog) {
  const first = Math.floor((state.day - 1) / 12) * 12 + 1;
  return Array.from({ length: 12 }, (_, i) => ({ day: first + i, number: i + 1,
    today: first + i === state.day, past: first + i < state.day,
    weather: weatherForDay(state.seed, first + i), fair: festivalOn(first + i, catalog) }));
}

export function plantingForecast(state, catalog, key, boosted = false) {
  const crop = catalog.crops[key], days = Math.ceil(crop.days / (boosted ? 1.5 : 1));
  const left = 12 - (state.day - 1) % 12;
  const available = crop.season.includes(state.season);
  return { key, days, ripeDay: state.day + days, safe: available && days <= left,
    label: !available ? 'WAIT / NEXT SEASON' : days <= left ? 'SOW NOW / IN TIME' : 'LATE / USE NURSERY' };
}

export function cropRoi(state, catalog, key) {
  const crop = catalog.crops[key], value = marketPrice(state, catalog, key) * crop.yield;
  return { key, name: crop.name, days: crop.days, cost: crop.seed, value, net: value - crop.seed, daily: (value - crop.seed) / crop.days };
}

export function livestockRoi(state, catalog, type) {
  const good = { hen: 'eggs', pig: 'meat', cow: 'milk', sheep: 'wool' }[type];
  const units = { hen: 1.6, pig: .7, cow: 1.3, sheep: .6 }[type];
  const value = units * marketPrice(state, catalog, good);
  return { key: type, name: { hen: 'Hen', pig: 'Pig', cow: 'Dairy cow', sheep: 'Sheep' }[type],
    days: 1, cost: catalog.animalPrices[type], value, net: value - 2, daily: value - 2 };
}
