import { marketPrice } from './market.js';

export function plan(s,c) {
  const first = Math.floor((s.day - 1) / 48) * 48 + 1;
  return Array.from({ length: 48 }, (_, i) => ({ day: first + i, number: i % 12 + 1,
    season: Math.floor(i / 12), today: first + i === s.day, past: first + i < s.day,
    weather: weatherForDay(s.seed, first + i), fair: festivalOn(first + i, c) }));
}

export const SEASONS = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];
export const FESTIVALS = [
  { day: 4, name: 'Harvest Fair', good: 'all', premium: 1.4 },
  { day: 8, name: 'Seedling Fair', good: 'all', premium: 1.35 },
  { day: 18, name: 'Summer Table', good: 'corn', premium: 1.5 },
  { day: 20, name: 'Harvest Fair', good: 'all', premium: 1.4 },
  { day: 30, name: 'Harvest Fair', good: 'wheat', premium: 1.6 },
  { day: 32, name: 'Autumn Fair', good: 'all', premium: 1.4 },
  { day: 34, name: 'Orchard Supper', good: 'pumpkin', premium: 1.5 },
  { day: 42, name: 'Winter Pantry', good: 'eggs', premium: 1.6 },
];
export function advanceCalendar(state, catalog, seconds, grow) {
  if (!state.started || !state.speed || state.panel) return false;
  const minutes = Math.min(1470 - state.minute, seconds * state.speed * 1080 / catalog.dayLength);
  grow(minutes / 1080); state.minute += minutes;
  if (state.minute >= 1470) { finishDay(state, catalog, grow); return true; }
  return false;
}
export function finishDay(state, catalog, grow) {
  grow(Math.max(0, (1470 - state.minute) / 1080));
  state.summary = { day: state.day, season: catalog.seasons[state.season], ...state.daily,
    net: state.daily.earned - state.daily.spent };
  state.ledger.push(state.summary);
  if (state.ledger.length > 48) state.ledger.shift();
  state.day++; state.season = Math.floor((state.day - 1) / 12) % 4; state.minute = 390;
  state.daily = { earned: 0, spent: 0, harvested: 0 };
  state.panel = 'summary'; state.revision++;
}
export function clockLabel(state) {
  const minute = Math.floor(state.minute) % 1440;
  return String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
}
export function dayNumber(state) { return (state.day - 1) % 12 + 1; }
export function setTimeSpeed(state, speed) {
  if (![0, 1, 2, 4].includes(speed)) return false;
  state.speed = speed; return true;
}
export function festivalOn(day, catalog) { return catalog.festivals.find(f => f.day === (day - 1) % 48 + 1); }
export function weatherForDay(seed, day) {
  const season = Math.floor((day - 1) / 12) % 4;
  const roll = ((Math.imul(seed, 31) + day * 17 + 3) >>> 0) % 12;
  if (season === 2 && day % 12 === 0) return 'Frost';
  if (season === 3 && roll < 6) return roll < 4 ? 'Snow' : 'Frost';
  return roll < 3 ? 'Rain' : roll === 3 ? 'Storm' : roll < 5 ? 'Overcast' : 'Sunny';
}
export function beginDayWeather(state) { state.weather = weatherForDay(state.seed, state.day); state.revision++; }
export function updateWeather(state, days) {
  const rain = ['Rain', 'Storm'].includes(state.weather), sprinklers = state.upgrades?.sprinkler;
  if (!rain && !sprinklers) return;
  let changed = false;
  for (const cell of state.cells) {
    if (!cell.unlocked || cell.greenhouse) continue;
    const wet = cell.moisture > .45;
    cell.moisture = Math.min(1, cell.moisture + days * (rain ? state.weather === 'Storm' ? 3 : 1.6 : .6));
    changed ||= wet !== (cell.moisture > .45);
  }
  if (changed) state.revision++;
}
export function evaporateSoil(state, cell, days) {
  const rate = [.26, .42, .2, .08][state.season] * (cell.greenhouse ? .45 : 1);
  cell.moisture = Math.max(0, cell.moisture - days * rate);
}
export function canPlant(state, catalog, cell, crop) {
  return Boolean(catalog.crops[crop]?.season.includes(state.season) || (state.season === 3 && cell.greenhouse));
}
export function forecast(state, catalog, count = 5) {
  return Array.from({ length: count }, (_, i) => {
    const day = state.day + i, fair = festivalOn(day, catalog);
    const order = state.contracts.find(c => c.deadline === day && ['open', 'accepted'].includes(c.status));
    return { day, weather: i === 0 ? state.weather : weatherForDay(state.seed, day), fair, order };
  });
}
export function seasonalCalendar(state, catalog, season = state.season) {
  return plan(state, catalog).filter(d => d.season === season);
}
export function plantingForecast(state, catalog, key, boosted = false) {
  const crop = catalog.crops[key], days = Math.ceil(crop.days / (boosted ? 1.5 : 1));
  const left = 11 - (state.day - 1) % 12;
  const covered = state.cells.some(c => c.unlocked && c.greenhouse);
  const available = crop.season.includes(state.season) || (state.season === 3 && covered);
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
  return { key: type, name: { hen: 'Hen', pig: 'Pig', cow: 'Dairy Cow', sheep: 'Sheep' }[type],
    days: 1, cost: catalog.animalPrices[type], value, net: value - 2, daily: value - 2 };
}
