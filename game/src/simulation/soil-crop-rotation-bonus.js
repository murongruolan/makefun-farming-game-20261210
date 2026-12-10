export function initializeCropRotation(state) {
  for (const cell of state.cells) {
    cell.nitrogen ??= 0.65;
    cell.lastCrop ??= null;
    cell.lastFamily ??= null;
    cell.fallowDays ??= 0;
    cell.rotationBonus ??= 1;
    cell.rotationHistory ??= [];
  }
  return rotationReport(state);
}

export function cropFamily(crop) {
  const families = {
    wheat: 'GRAIN',
    corn: 'GRAIN',
    turnip: 'ROOT',
    pumpkin: 'VINE',
    strawberry: 'BERRY',
  };
  return families[crop] || 'FALLOW';
}

export function rotationEligibility(cell, crop) {
  const family = cropFamily(crop);
  const previous = cell.lastFamily || cropFamily(cell.lastCrop);
  const changedFamily = previous !== 'FALLOW' && family !== previous;
  const rested = (cell.fallowDays || 0) >= 2;
  const nitrogen = cell.nitrogen ?? 0.65;
  return {
    family,
    previous,
    changedFamily,
    rested,
    nitrogen,
    eligible: (changedFamily || rested) && nitrogen >= 0.35,
  };
}

export function beginCropRotation(cell, crop) {
  const report = rotationEligibility(cell, crop);
  cell.rotationBonus = report.eligible ? 1.25 : 1;
  cell.fallowDays = 0;
  cell.nitrogen = report.nitrogen;
  return cell.rotationBonus;
}

export function completeCropRotation(cell, crop, day) {
  cell.lastCrop = crop;
  cell.lastFamily = cropFamily(crop);
  const demand = crop === 'corn' ? 0.25 : crop === 'turnip' ? 0.08 : 0.16;
  cell.nitrogen = clampNitrogen((cell.nitrogen ?? 0.65) - demand);
  cell.rotationHistory ??= [];
  cell.rotationHistory.push({ crop, day, bonus: cell.rotationBonus || 1 });
  if (cell.rotationHistory.length > 4) cell.rotationHistory.shift();
  cell.rotationBonus = 1;
  cell.fallowDays = 0;
}

export function advanceFallowRecovery(state, days) {
  if (!Number.isFinite(days) || days <= 0) return;
  for (const cell of state.cells) {
    if (!cell.unlocked || cell.crop) continue;
    cell.fallowDays = (cell.fallowDays || 0) + days;
    cell.nitrogen = clampNitrogen((cell.nitrogen ?? 0.65) + days * 0.12);
  }
}

export function replenishNitrogen(cell) {
  cell.nitrogen = clampNitrogen((cell.nitrogen ?? 0.65) + 0.35);
  return cell.nitrogen;
}

export function rotationYield(cell, baseYield) {
  const fertilizer = cell.fertility > 0 ? 1.5 : 1;
  return Math.round(baseYield * fertilizer * (cell.rotationBonus || 1));
}

export function rotationReport(state) {
  const owned = state.cells.filter((cell) => cell.unlocked);
  const boosted = owned.filter((cell) => cell.crop && cell.rotationBonus === 1.25);
  const resting = owned.filter((cell) => !cell.crop && (cell.fallowDays || 0) >= 2);
  const depleted = owned.filter((cell) => (cell.nitrogen ?? 0.65) < 0.35);
  return {
    boosted: boosted.length,
    resting: resting.length,
    depleted: depleted.length,
    meanNitrogen: owned.length ? owned.reduce((sum, cell) => sum + (cell.nitrogen ?? 0.65), 0) / owned.length : 0,
    yieldMultiplier: 1.25,
    nitrogenBudget: nitrogenBudget(state),
  };
}

export function acreRotationPlan(state, acre, crop) {
  const cells = state.cells.filter((cell) => cell.acre === acre && cell.unlocked);
  const eligible = cells.filter((cell) => !cell.crop && rotationEligibility(cell, crop).eligible);
  const growing = cells.filter((cell) => cell.crop);
  return {
    acre,
    crop,
    eligible: eligible.length,
    growing: growing.length,
    bonus: eligible.length ? '+25% ROTATION YIELD' : 'REST OR CHANGE CROP FAMILY',
  };
}

export function bestRotationCrop(cell, catalog, season) {
  return Object.keys(catalog.crops)
    .filter((crop) => catalog.crops[crop].season.includes(season))
    .map((crop) => ({ crop, ...rotationEligibility(cell, crop) }))
    .sort((a, b) => Number(b.eligible) - Number(a.eligible) || a.crop.localeCompare(b.crop))[0] || null;
}

export function rotationCellLabel(cell) {
  if (cell.rotationBonus === 1.25 && cell.crop) return 'ROTATION +25%';
  if (!cell.crop && (cell.fallowDays || 0) >= 2) return 'RESTED SOIL';
  if ((cell.nitrogen ?? 0.65) < 0.35) return 'LOW NITROGEN';
  return cell.lastFamily ? 'LAST: ' + cell.lastFamily : 'FRESH SOIL';
}

export function rotationHistoryRows(state) {
  return state.cells.filter((cell) => cell.unlocked && cell.rotationHistory?.length).map((cell) => ({
    id: cell.id,
    acre: cell.acre,
    history: cell.rotationHistory.map((entry) => ({ ...entry })),
    nitrogen: cell.nitrogen,
    next: rotationCellLabel(cell),
  }));
}

function clampNitrogen(value) {
  return Math.max(0, Math.min(1, value));
}

export function nitrogenBudget(state) {
  const acres = [];
  for (let acre = 0; acre < state.acres; acre += 1) {
    const cells = state.cells.filter((cell) => cell.acre === acre);
    const reserve = cells.reduce((sum, cell) => sum + (cell.nitrogen ?? 0.65), 0) / cells.length;
    const fallow = cells.filter((cell) => !cell.crop).length;
    acres.push({
      acre: acre + 1,
      reserve,
      fallow,
      recoveryPerDay: fallow * 0.12,
      recommendation: reserve < 0.35 ? 'REST OR FERTILIZE' : 'ROTATE CROP FAMILY',
    });
  }
  return acres;
}

export function rotationHarvestEstimate(cell, catalog, nextCrop) {
  const crop = catalog.crops[nextCrop];
  if (!crop) return null;
  const rotation = rotationEligibility(cell, nextCrop);
  const fertilizer = cell.fertility ? 1.5 : 1;
  const baseline = Math.round(crop.yield * fertilizer);
  const boosted = Math.round(crop.yield * fertilizer * (rotation.eligible ? 1.25 : 1));
  return {
    crop: nextCrop,
    family: cropFamily(nextCrop),
    baseline,
    boosted,
    extra: boosted - baseline,
    nitrogen: rotation.nitrogen,
    eligible: rotation.eligible,
  };
}

export function validateRotationHistory(cell) {
  if (!Array.isArray(cell.rotationHistory)) return false;
  return cell.rotationHistory.length <= 4 && cell.rotationHistory.every((entry) => {
    return cropFamily(entry.crop) !== 'FALLOW' && Number.isInteger(entry.day) && [1, 1.25].includes(entry.bonus);
  });
}
