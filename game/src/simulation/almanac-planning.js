export function seasonalAlmanac(state, catalog) {
  const first = Math.floor((state.day - 1) / SEASON_DAYS) * SEASON_DAYS + 1;
  return Array.from({ length: SEASON_DAYS }, (_, index) => {
    const day = first + index;
    const climate = forecastDay(state, catalog, day);
    return {
      ...climate,
      number: index + 1,
      today: day === state.day,
      past: day < state.day,
      orders: (state.contracts || []).filter((order) => order.deadline === day && order.status === 'accepted'),
    };
  });
}

export function forecastDay(state, catalog, day) {
  const season = Math.floor((day - 1) / SEASON_DAYS) % 4;
  const weather = forecastWeather(day, state.seed, season);
  const event = catalog.festivals.find((fair) => fair.day === (day - 1) % YEAR_DAYS + 1);
  const temperature = nightTemperature(day, season, state.seed);
  const frost = temperature <= 1;
  return {
    day, season, weather, temperature, frost,
    label: frost ? 'Frost Night ' + temperature + 'C' : weather,
    symbol: frost ? 'snow' : weather === 'Rain' ? 'rain' : weather === 'Overcast' ? 'cloud' : 'sun',
    event: event ? event.name + ' +' + Math.round((event.premium - 1) * 100) + '%' : '',
    premium: event?.premium || 1,
    premiumGood: event?.good || null,
  };
}

export function nightTemperature(day, season, seed = 1210) {
  const variation = (Math.imul(day + seed, 73) >>> 0) % 5;
  const late = (day - 1) % SEASON_DAYS >= 10;
  return [late ? 0 : 8, 18, late ? -1 : 5, -5][season] + variation;
}

export function plantingForecast(state, catalog, key, options = {}) {
  const crop = catalog.crops[key];
  if (!crop) return null;
  const greenhouse = options.greenhouse ?? state.cells.some((cell) => cell.unlocked && cell.greenhouse);
  const fertilized = Boolean(options.fertilized);
  const duration = Math.ceil(crop.days / (fertilized ? 1.5 : 1));
  const ripeDay = state.day + duration;
  const daysLeft = SEASON_DAYS - (state.day - 1) % SEASON_DAYS;
  const inSeason = crop.season.includes(state.season) || state.season === 3 && greenhouse;
  const crossesSeason = duration >= daysLeft;
  const nextSeason = (state.season + 1) % 4;
  const nextAllowed = crop.season.includes(nextSeason) || nextSeason === 3 && greenhouse;
  const safe = inSeason && (!crossesSeason || nextAllowed);
  return {
    key, duration, ripeDay, daysLeft, inSeason, crossesSeason, safe,
    frost: forecastDay(state, catalog, ripeDay).frost,
    greenhouse,
    label: !inSeason ? 'OUT OF SEASON' : safe ? 'RIPE D' + ((ripeDay - 1) % SEASON_DAYS + 1) + ' / YES' : 'SEASON ENDS / RISK',
  };
}

export function cropReturnOnInvestment(state, catalog, key) {
  const crop = catalog.crops[key];
  const forecast = plantingForecast(state, catalog, key);
  if (!crop || !forecast) return null;
  const ripeSeason = Math.floor((forecast.ripeDay - 1) / SEASON_DAYS) % 4;
  const price = marketPrice({ ...state, day: forecast.ripeDay, season: ripeSeason }, catalog, key);
  const gross = price * crop.yield;
  return {
    key, name: crop.name, days: crop.days, cost: crop.seed,
    price, quantity: crop.yield, gross, profit: gross - crop.seed,
    profitPerDay: (gross - crop.seed) / crop.days,
    forecast,
  };
}

export function livestockReturnOnInvestment(state, catalog, kind) {
  const species = dairySpecies(kind);
  if (!species) return null;
  const price = marketPrice(state, catalog, species.good);
  const units = species.pace * species.batch;
  // Compare a well-fed animal at neutral happiness, before manual labor.
  const feedCost = species.appetite / 0.3 * catalog.feedPrice;
  const net = price * units - feedCost;
  return {
    kind, name: kind === 'cow' ? 'Dairy cow' : kind === 'hen' ? 'Laying hen' : kind,
    days: 1 / species.pace, cost: catalog.animalPrices[kind], price,
    good: species.good, gross: price * units, profitPerDay: net,
    paybackDays: net > 0 ? Math.ceil(catalog.animalPrices[kind] / net) : null,
  };
}

export function threeDayOutlook(state, catalog) {
  return Array.from({ length: 3 }, (_, offset) => forecastDay(state, catalog, state.day + offset + 1));
}

export function planningRows(state, catalog) {
  return ['wheat', 'corn', 'pumpkin', 'strawberry', 'turnip'].map((key) => cropReturnOnInvestment(state, catalog, key));
}

export function nextFairPlantingAdvice(state, catalog, key) {
  const forecast = plantingForecast(state, catalog, key);
  if (!forecast) return null;
  const fairs = seasonalAlmanac(state, catalog).filter((day) => day.event && day.day >= state.day);
  const fair = fairs.find((day) => day.premiumGood === 'all' || day.premiumGood === key);
  return {
    fair: fair?.event || 'NEXT SEASON',
    day: fair?.day || null,
    canMeet: Boolean(fair && forecast.safe && forecast.ripeDay <= fair.day),
    daysToGrow: forecast.duration,
  };
}

export function seasonalPlantingBudget(state, catalog, plots = 12) {
  return planningRows(state, catalog).map((row) => ({
    key: row.key, plots,
    seedCost: row.cost * plots,
    expectedGross: row.gross * plots,
    expectedProfit: row.profit * plots,
    affordable: state.money >= row.cost * plots,
    safe: row.forecast.safe,
  }));
}

import { SEASON_DAYS, YEAR_DAYS } from './calendar.js';
import { forecastWeather } from './weather.js';
import { marketPrice } from './market.js';
import { dairySpecies } from './livestock-breeding-dairy.js';
