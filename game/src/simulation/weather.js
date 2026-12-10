export function weatherForDay(seed, day) {
  const season = Math.floor((day - 1) / 12) % 4;
  const roll = ((Math.imul(seed, 31) + day * 17 + 5) >>> 0) % 12;
  if (season === 2 && day % 12 === 0) return 'Frost';
  if (season === 3 && roll < 6) return roll < 4 ? 'Snow' : 'Frost';
  return roll < 3 ? 'Rain' : roll === 3 ? 'Storm' : roll < 5 ? 'Overcast' : 'Sunny';
}

export function beginDayWeather(state) {
  state.weather = weatherForDay(state.seed, state.day);
  state.revision++;
}

export function updateWeather(state, days) {
  if (!['Rain', 'Storm'].includes(state.weather)) return;
  let changed = false;
  for (const cell of state.cells) {
    if (!cell.unlocked || cell.greenhouse) continue;
    const wet = cell.moisture > .45;
    cell.moisture = Math.min(1, cell.moisture + days * (state.weather === 'Storm' ? 3 : 1.6));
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

export function forecast(state, catalog, count = 3) {
  return Array.from({ length: count }, (_, i) => {
    const day = state.day + i;
    const fair = catalog.festivals.find(f => f.day === (day - 1) % 48 + 1);
    return { day, weather: i === 0 ? state.weather : weatherForDay(state.seed, day), fair };
  });
}
