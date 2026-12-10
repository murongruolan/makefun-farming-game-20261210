export function applyFarmTool(state, catalog, cell, tool = state.tool) {
  if (!cell || !cell.unlocked) {
    return { ok: false, reason: 'Aim at an owned field' };
  }
  if (tool === 0) {
    if (cell.crop) return fail('Harvest before tilling');
    cell.tilled = true;
    cell.moisture = Math.max(cell.moisture, 0.15);
    return success(state, 'Soil prepared', cell);
  }
  if (tool === 1) {
    const crop = state.selectedCrop;
    if (cell.crop) return fail('This row is already planted');
    if (!cell.tilled) return fail('Till the soil first');
    if (state.seeds[crop] <= 0) return fail('Buy seeds at the co-op');
    if (!canPlantInClimate(state, catalog, cell, crop)) {
      return fail('Crop is out of season');
    }
    state.seeds[crop] -= 1;
    beginCropRotation(cell, crop);
    cell.crop = crop;
    cell.growth = 0.01;
    return success(state, 'Seed planted', cell);
  }
  if (tool === 2) {
    if (cell.moisture >= 0.98) return fail('Soil already watered');
    cell.moisture = 1;
    return success(state, 'Watered', cell);
  }
  if (tool === 3) {
    if (cell.fertility > 0) return fail('Already nourished');
    if (state.inventory.fertilizer <= 0) return fail('Fertilizer needed');
    state.inventory.fertilizer -= 1;
    cell.fertility = 1;
    replenishNitrogen(cell);
    return success(state, '+50% growth and yield', cell);
  }
  if (tool === 4) {
    if (!cell.crop || cell.growth < 1) return fail('Crop is not ripe yet');
    const crop = catalog.crops[cell.crop];
    const amount = rotationYield(cell, crop.yield);
    const stored = Object.values(state.inventory).reduce((a, b) => a + b, 0);
    if (stored + amount > catalog.storage) return fail('Granary is full');
    state.inventory[cell.crop] += amount;
    state.daily.harvested += amount;
    state.lifetime.harvested += amount;
    cell.harvests += 1;
    const name = cell.crop;
    completeCropRotation(cell, name, state.day);
    cell.crop = null;
    cell.growth = 0;
    cell.fertility = 0;
    cell.tilled = false;
    return success(state, '+' + amount + ' BU ' + crop.name, cell, {
      amount,
      crop: name,
      value: amount * crop.price,
    });
  }
  return fail('Use feed at the livestock pen');
}

export function advanceCropGrowth(state, catalog, days) {
  if (days <= 0) return;
  let changed = false;
  for (const cell of state.cells) {
    if (!cell.unlocked) continue;
    const before = cropStage(cell);
    const wasWet = cell.moisture > 0.45;
    if (cell.crop && cell.growth < 1) {
      const crop = catalog.crops[cell.crop];
      const inSeason = crop.season.includes(state.season);
      const water = cell.moisture > 0.05 ? 1 : 0.12;
      const fertility = cell.fertility ? 1.5 : 1;
      const climate = state.season === 3 ? greenhouseGrowthFactor(state, cell) : inSeason ? 1 : 0.35;
      cell.growth = Math.min(1, cell.growth + days / crop.days * water * fertility * climate);
    }
    if (before !== cropStage(cell) || wasWet !== (cell.moisture > 0.45)) {
      changed = true;
    }
  }
  advanceSoilHydrology(state, days, 'evaporate');
  advanceFallowRecovery(state, days);
  if (changed) state.revision += 1;
}

export function farmReadiness(state) {
  const cells = state.cells.filter((cell) => cell.unlocked);
  return {
    ripe: cells.filter((cell) => cell.growth >= 1 && cell.crop).length,
    dry: cells.filter((cell) => cell.moisture < 0.2 && cell.crop).length,
    empty: cells.filter((cell) => !cell.crop).length,
    boosted: cells.filter((cell) => cell.fertility > 0).length,
  };
}

export function soilReport(state) {
  const owned = state.cells.filter((cell) => cell.unlocked);
  const moisture = owned.reduce((sum, cell) => sum + cell.moisture, 0);
  const boosted = owned.filter((cell) => cell.fertility > 0).length;
  return {
    cells: owned.length,
    averageMoisture: owned.length ? moisture / owned.length : 0,
    boosted,
    tilled: owned.filter((cell) => cell.tilled).length,
    thirsty: owned.filter((cell) => cell.crop && cell.moisture < 0.2).length,
  };
}

export function estimatedCropDays(cell, catalog) {
  if (!cell.crop || cell.growth >= 1) return 0;
  const speed = cell.fertility ? 1.5 : 1;
  return (1 - cell.growth) * catalog.crops[cell.crop].days / speed;
}

function fail(reason) {
  return { ok: false, reason };
}

function success(state, text, cell, extra = {}) {
  state.revision += 1;
  return { ok: true, text, x: cell.x, z: cell.z, ...extra };
}

import { cropStage } from '../core/catalog.js';
import { beginCropRotation, completeCropRotation, rotationYield, replenishNitrogen, advanceFallowRecovery } from './soil-crop-rotation-bonus.js';
import { canPlantInClimate, greenhouseGrowthFactor, advanceSoilHydrology } from './weather-soil-hydrology.js';
