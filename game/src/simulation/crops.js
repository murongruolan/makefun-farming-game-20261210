import { cropStage, FIELD } from '../core/catalog.js';
import { canPlant, evaporateSoil } from './weather.js';

export function applyFarmTool(state, catalog, cell, tool = state.tool) {
  const fail = reason => ({ ok: false, reason });
  if (!cell?.unlocked) return fail('Aim at an owned soil tile');
  let text, extra = {};
  if (tool === 0) {
    if (cell.crop) return fail('Harvest before tilling');
    cell.tilled = true;
    text = 'LOAM PREPARED';
  } else if (tool === 1) {
    const crop = state.selectedCrop;
    if (cell.crop || !cell.tilled) return fail('Prepare an empty row first');
    if (!state.seeds[crop]) return fail('Buy seeds at the co-op');
    if (!canPlant(state, catalog, cell, crop)) return fail('Out of season / greenhouse needed');
    state.seeds[crop]--;
    cell.rotationBonus = rotationBonus(cell, crop);
    cell.crop = crop; cell.growth = .01;
    text = cell.rotationBonus > 1 ? 'SOWN / ROTATION +25%' : 'SEEDS SOWN';
  } else if (tool === 2) {
    if (cell.moisture >= .99) return fail('Already watered');
    cell.moisture = 1; text = 'IRRIGATED / 1 PLOT';
  } else if (tool === 3) {
    if (cell.fertility) return fail('Already nourished');
    if (!state.inventory.fertilizer) return fail('Fertilizer needed');
    state.inventory.fertilizer--; cell.fertility = 1; cell.nitrogen = 1;
    text = 'NOURISHED / +50% GROWTH & YIELD';
  } else if (tool === 4) {
    if (!cell.crop || cell.growth < 1) return fail('Not ripe yet');
    const crop = catalog.crops[cell.crop], amount = cropYield(cell, crop);
    if (Object.values(state.inventory).reduce((a, b) => a + b, 0) + amount > catalog.storage) return fail('Granary full');
    state.inventory[cell.crop] += amount;
    state.daily.harvested += amount; state.lifetime.harvested += amount;
    extra = { amount, crop: cell.crop, value: amount * crop.price };
    cell.lastCrop = cell.crop; cell.harvests++; cell.nitrogen = Math.max(0, cell.nitrogen - .22);
    cell.crop = null; cell.growth = 0; cell.fertility = 0; cell.fallow = 0; cell.tilled = false;
    text = 'HARVEST +' + amount + ' BU';
  } else return fail('Aim at an animal or machine');
  state.revision++;
  return { ok: true, text, x: cell.x, z: cell.z, ...extra };
}

export function rotationBonus(cell, crop) {
  const family = key => ['wheat', 'corn'].includes(key) ? 'grain' : key;
  return cell.nitrogen >= .3 && (cell.fallow >= 1 || (cell.lastCrop && family(cell.lastCrop) !== family(crop))) ? 1.25 : 1;
}

export function aimedCluster(state, cell) {
  if (!cell?.unlocked) return [];
  const row = Math.min(cell.row, FIELD.rows - 2), col = Math.min(cell.col, FIELD.cols - 2);
  const first = cell.acre * FIELD.rows * FIELD.cols + row * FIELD.cols + col;
  return [first, first + 1, first + FIELD.cols, first + FIELD.cols + 1].map(i => state.cells[i]);
}

export function applyHandTool(state, catalog, cell) {
  const cells = aimedCluster(state, cell), results = cells.map(c => applyFarmTool(state, catalog, c));
  const done = results.filter(r => r.ok), amount = done.reduce((n, r) => n + (r.amount || 0), 0);
  if (!done.length) return results[0] || { ok: false, reason: 'Aim at an owned soil tile' };
  const text = amount ? 'HARVEST +' + amount + ' BU' : ['TILLED', 'SOWN', 'IRRIGATED', 'NOURISHED'][state.tool] + ' / ' + done.length + ' PLOTS';
  return { ok: true, text, amount, count: done.length, x: cell.x, z: cell.z, plots: done };
}

export function cropYield(cell, crop) {
  return Math.round(crop.yield * (cell.fertility ? 1.5 : 1) * (cell.rotationBonus || 1));
}

export function advanceCropGrowth(state, catalog, days) {
  if (days <= 0) return;
  let changed = false;
  for (const cell of state.cells) {
    if (!cell.unlocked) continue;
    const before = cropStage(cell), wet = cell.moisture > .45;
    if (cell.crop && cell.growth < 1) {
      const crop = catalog.crops[cell.crop];
      const climate = state.season === 3 ? (cell.greenhouse ? .8 : cell.crop === 'turnip' ? .55 : .08) : crop.season.includes(state.season) ? 1 : .35;
      cell.growth = Math.min(1, cell.growth + days / crop.days * (cell.moisture > .05 ? 1 : .12) * (cell.fertility ? 1.5 : 1) * climate);
    } else if (!cell.crop) {
      cell.fallow += days;
      cell.nitrogen = Math.min(1, cell.nitrogen + days * .16);
    }
    evaporateSoil(state, cell, days);
    changed ||= before !== cropStage(cell) || wet !== (cell.moisture > .45);
  }
  if (changed) state.revision++;
}

export function nearestCell(state, x, z, radius = FIELD.pitch * .72) {
  let best = null, distance = radius;
  for (const cell of state.cells) {
    const d = Math.hypot(cell.x - x, cell.z - z);
    if (cell.unlocked && d < distance) { best = cell; distance = d; }
  }
  return best;
}
