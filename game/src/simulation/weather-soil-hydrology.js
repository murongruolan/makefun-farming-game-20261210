export function advanceSoilHydrology(state, days, phase = 'all') {
  if (!Number.isFinite(days) || days <= 0) return hydrologyReport(state);
  const rates = hydrologyRates(state);
  let changed = false;
  for (const cell of state.cells) {
    if (!cell.unlocked) continue;
    const wet = cell.moisture > 0.45;
    cell.snowpack ??= 0;
    cell.runoff ??= 0;
    if (phase !== 'evaporate') {
      if (state.weather === 'Snow' && !cell.greenhouse) {
        cell.snowpack = Math.min(2, cell.snowpack + days * 0.7);
      }
      const melt = state.season !== 3 ? Math.min(cell.snowpack, days * 0.8) : 0;
      cell.snowpack -= melt;
      const rainfall = state.weather === 'Rain' ? rates.rain * days : 0;
      const coveredRain = cell.greenhouse ? 0 : rainfall;
      const incoming = coveredRain + melt;
      const retained = incoming * infiltrationFraction(cell);
      cell.runoff = Math.max(0, cell.moisture + retained - 1);
      cell.moisture = clampWater(cell.moisture + retained);
    }
    if (phase !== 'rain') {
      const protectedRate = cell.greenhouse ? 0.38 : 1;
      cell.moisture = clampWater(cell.moisture - days * rates.evaporation * protectedRate);
    }
    if (wet !== (cell.moisture > 0.45)) changed = true;
  }
  if (changed) state.revision += 1;
  return hydrologyReport(state);
}

export function hydrologyRates(state) {
  const evaporation = [0.28, 0.52, 0.23, 0.08][state.season];
  const weatherFactor = {
    Sunny: 1,
    Rain: 0.15,
    Overcast: 0.55,
    'Golden Dusk': 0.7,
    Snow: 0.1,
  }[state.weather] ?? 1;
  return {
    rain: 4,
    evaporation: evaporation * weatherFactor,
    temperature: [17, 30, 14, -2][state.season],
  };
}

export function infiltrationFraction(cell) {
  const nitrogen = cell.nitrogen ?? 0.65;
  return Math.min(1, (cell.tilled ? 0.82 : 0.6) + nitrogen * 0.18);
}

export function greenhouseGrowthFactor(state, cell) {
  if (state.season !== 3) return 1;
  return cell.greenhouse ? 1 : 0.35;
}

export function installGreenhouse(state, catalog, acre = 0) {
  if (!Number.isInteger(acre) || acre < 0 || acre >= state.acres) {
    return { ok: false, text: 'Choose an owned acre' };
  }
  const cells = state.cells.filter((cell) => cell.acre === acre && cell.unlocked);
  if (cells.every((cell) => cell.greenhouse)) return { ok: false, text: 'Acre already covered' };
  if (state.money < 180) return { ok: false, text: 'Greenhouse cover costs $180' };
  state.money -= 180;
  state.daily.spent += 180;
  state.lifetime.spent += 180;
  cells.forEach((cell) => { cell.greenhouse = true; });
  state.revision += 1;
  return { ok: true, text: 'ACRE ' + (acre + 1) + ' / WINTER GREENHOUSE INSTALLED' };
}

export function canPlantInClimate(state, catalog, cell, crop) {
  if (!catalog.crops[crop]) return false;
  return catalog.crops[crop].season.includes(state.season) || Boolean(cell.greenhouse && state.season === 3);
}

export function hydrologyReport(state) {
  const owned = state.cells.filter((cell) => cell.unlocked);
  const moisture = owned.reduce((sum, cell) => sum + cell.moisture, 0);
  const snow = owned.reduce((sum, cell) => sum + (cell.snowpack || 0), 0);
  return {
    meanMoisture: owned.length ? moisture / owned.length : 0,
    dry: owned.filter((cell) => cell.crop && cell.moisture < 0.2).length,
    wet: owned.filter((cell) => cell.moisture > 0.45).length,
    greenhouses: new Set(owned.filter((cell) => cell.greenhouse).map((cell) => cell.acre)).size,
    snowWater: snow,
    evaporation: hydrologyRates(state).evaporation,
    outlook: soilWaterOutlook(state),
  };
}

export function irrigationPriority(state) {
  return state.cells.filter((cell) => cell.unlocked && cell.crop && cell.growth < 1)
    .map((cell) => ({ id: cell.id, moisture: cell.moisture, acre: cell.acre }))
    .sort((a, b) => a.moisture - b.moisture || a.id - b.id);
}

export function waterPlanningLabel(state) {
  const report = hydrologyReport(state);
  if (state.weather === 'Rain') return 'RAIN INFILTRATION / SAVE DIESEL';
  if (state.season === 3) return report.greenhouses ? 'GREENHOUSE SEEDLINGS PROTECTED' : 'WINTER / COVER ACRE 1 FOR $180';
  if (report.dry > 0) return report.dry + ' THIRSTY CELLS / IRRIGATE';
  return 'SOIL WATER RESERVE HEALTHY';
}

export function greenhouseAssetValue(state) {
  const acres = new Set(state.cells.filter((cell) => cell.unlocked && cell.greenhouse).map((cell) => cell.acre));
  return acres.size * 135;
}

function clampWater(value) {
  return Math.max(0, Math.min(1, value));
}

export function soilWaterOutlook(state) {
  const rate = hydrologyRates(state).evaporation;
  const owned = state.cells.filter((cell) => cell.unlocked && cell.crop && cell.growth < 1);
  return owned.map((cell) => ({
    cell: cell.id,
    acre: cell.acre,
    dryInDays: rate ? cell.moisture / (rate * (cell.greenhouse ? 0.38 : 1)) : Infinity,
    greenhouse: Boolean(cell.greenhouse),
  })).sort((a, b) => a.dryInDays - b.dryInDays || a.cell - b.cell).slice(0, 8);
}

export function hydrologyBalance(before, after) {
  const previous = before.cells.filter((cell) => cell.unlocked);
  const current = after.cells.filter((cell) => cell.unlocked);
  const total = (cells) => cells.reduce((sum, cell) => sum + cell.moisture + (cell.snowpack || 0), 0);
  return {
    before: total(previous),
    after: total(current),
    retained: total(current) - total(previous),
    runoff: current.reduce((sum, cell) => sum + (cell.runoff || 0), 0),
  };
}

export function greenhousePlantingPlan(state, catalog) {
  const cells = state.cells.filter((cell) => cell.unlocked && cell.greenhouse && !cell.crop);
  return Object.entries(catalog.crops).map(([crop, spec]) => ({
    crop,
    cells: Math.min(cells.length, state.seeds[crop]),
    days: spec.days,
    waterSavings: 0.62,
    protected: state.season === 3,
  }));
}

export function validateHydrologyCell(cell) {
  const moisture = Number.isFinite(cell.moisture) && cell.moisture >= 0 && cell.moisture <= 1;
  const snow = Number.isFinite(cell.snowpack || 0) && (cell.snowpack || 0) >= 0;
  const runoff = Number.isFinite(cell.runoff || 0) && (cell.runoff || 0) >= 0;
  return moisture && snow && runoff;
}
