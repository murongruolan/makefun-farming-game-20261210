export function forecastWeather(day, seed = 1210, season = 0) {
  let hash = Math.imul(day + seed, 1597334677);
  hash = (hash ^ hash >>> 16) >>> 0;
  const chance = hash % 100;
  if (chance < 23) return season === 3 ? 'Snow' : 'Rain';
  if (chance < 40) return 'Overcast';
  if (chance > 87) return 'Golden Dusk';
  return 'Sunny';
}

export function updateWeather(state, days = 0) {
  const revision = state.revision;
  advanceSoilHydrology(state, days, 'rain');
  return state.revision !== revision;
}

export function beginDayWeather(state) {
  state.weather = forecastWeather(state.day, state.seed, state.season);
  state.revision += 1;
  return state.weather;
}

export function weatherForecast(state, count = 3) {
  const days = [];
  for (let offset = 1; offset <= count; offset += 1) {
    const day = state.day + offset;
    const season = Math.floor((day - 1) / SEASON_DAYS) % 4;
    days.push({
      day,
      label: ['TOMORROW', '+2 DAYS', '+3 DAYS'][offset - 1] || '+' + offset,
      weather: forecastWeather(day, state.seed, season),
    });
  }
  return days;
}

export function weatherPalette(state) {
  const palettes = [
    {
      grass: 0x8faf54,
      leaves: 0x67964b,
      sky: 0x318bda,
      fog: 0x8dbfe8,
      sun: 0xfff0cc,
      intensity: 3.1,
    },
    {
      grass: 0x96ab4d,
      leaves: 0x538043,
      sky: 0x277dcd,
      fog: 0x86b9e4,
      sun: 0xffedbe,
      intensity: 3.4,
    },
    {
      grass: 0xab9c4b,
      leaves: 0xcc7138,
      sky: 0x3774b0,
      fog: 0x9cb8d4,
      sun: 0xffc17c,
      intensity: 3.0,
    },
    {
      grass: 0xd8dfcf,
      leaves: 0xb2bba1,
      sky: 0x739fcb,
      fog: 0xbcd7e9,
      sun: 0xe6edff,
      intensity: 2.4,
    },
  ];
  const palette = { ...palettes[state.season] };
  if (state.weather === 'Rain' || state.weather === 'Overcast') {
    palette.intensity *= 0.65;
    palette.sky = 0x758f9e;
    palette.fog = 0xacbec6;
  }
  if (state.weather === 'Golden Dusk') {
    palette.sun = 0xffaa66;
    palette.sky = 0x376f9f;
    palette.fog = 0xabc5dc;
  }
  return palette;
}

export function rainSavings(state, catalog) {
  const count = state.cells.filter((cell) => cell.unlocked && cell.crop).length;
  return {
    cells: count,
    laborSaved: count * 0.6,
    dieselSaved: count / 8 * catalog.machines[state.vehicleTier].burn,
  };
}

export function weatherPlanningAdvice(state) {
  const tomorrow = forecastWeather(state.day + 1, state.seed, state.season);
  if (tomorrow === 'Rain') {
    return { action: 'SAVE FUEL', detail: 'Rain will irrigate your owned fields tomorrow.' };
  }
  if (state.season === 3) {
    return { action: 'MAINTAIN LIVESTOCK', detail: 'Keep a twelve-day feed reserve for winter.' };
  }
  if (state.weather === 'Sunny') {
    return { action: 'CHECK SOIL', detail: 'Water young crops before the next overnight step.' };
  }
  return { action: 'PLAN A HARVEST', detail: 'Watch the co-op calendar for premium crop days.' };
}

export function isFreeIrrigation(weather) {
  return weather === 'Rain';
}

export function dailyWeatherBudget(state) {
  const forecast = weatherForecast(state, 3);
  const wet = forecast.filter((day) => day.weather === 'Rain');
  return {
    freeIrrigationDays: wet.length,
    nextRain: wet[0]?.day || null,
    winterCoverRecommended: state.season === 3,
    snowStoredUntilThaw: state.weather === 'Snow',
  };
}

import { advanceSoilHydrology } from './weather-soil-hydrology.js';
import { SEASON_DAYS } from './calendar.js';
