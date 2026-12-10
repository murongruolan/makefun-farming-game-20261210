export function createImplementController(state, catalog, effects, audio, floating) {
  let cooldown = 0;
  const lastCells = new Map();
  function work(delta) {
    cooldown -= delta;
    if (!state.driving || !state.working || !state.started || state.panel) return;
    if (state.diesel <= 0 || cooldown > 0) return;
    cooldown = 0.15;
    const cells = cellsUnderImplement(state, catalog);
    const tools = [1, 3, 2, 4];
    let harvested = 0;
    let value = 0;
    let successes = 0;
    for (const cell of cells) {
      const key = cell.id + ':' + state.mode;
      if (state.totalTime - (lastCells.get(key) ?? -10) < 0.4) continue;
      lastCells.set(key, state.totalTime);
      if (state.mode === 0 && !cell.crop && !cell.tilled) {
        applyFarmTool(state, catalog, cell, 0);
      }
      const result = applyFarmTool(state, catalog, cell, tools[state.mode]);
      if (!result.ok) continue;
      successes += 1;
      harvested += result.amount || 0;
      value += result.value || 0;
      const type = ['soil', 'fertilize', 'water', 'harvest'][state.mode];
      effects.emit(cell.x, state.mode === 2 ? 1.8 : 0.9, cell.z, type, 12);
    }
    if (state.mode === 2) {
      sprinkleBoom(effects, state.vehicle, catalog.machines[state.vehicleTier].width);
    }
    if (harvested) {
      state.vehicle.cargo += harvested;
      floating.add('+' + harvested + ' BU / $' + value, state.vehicle.x, 4, state.vehicle.z, 'gold');
      audio.play('harvest', 0.25);
    }
    if (successes && !harvested) audio.play(['seed', 'soil', 'water'][state.mode], 0.15);
  }
  return {
    update: work,
    reset() {
      cooldown = 0;
      lastCells.clear();
    },
  };
}

export function cellsUnderImplement(state, catalog) {
  const vehicle = state.vehicle;
  const width = catalog.machines[state.vehicleTier].width * 2;
  const sin = Math.sin(vehicle.yaw);
  const cos = Math.cos(vehicle.yaw);
  const front = state.mode === 3 ? 4.25 : -3;
  const centerX = vehicle.x + sin * front;
  const centerZ = vehicle.z - cos * front;
  return state.cells.filter((cell) => {
    if (!cell.unlocked) return false;
    const dx = cell.x - centerX;
    const dz = cell.z - centerZ;
    const lateral = dx * cos + dz * sin;
    const longitudinal = dx * sin - dz * cos;
    return Math.abs(lateral) <= width / 2 && Math.abs(longitudinal) <= 1.1;
  });
}

export function selectImplement(state, mode) {
  if (!Number.isInteger(mode) || mode < 0 || mode > 3) return false;
  state.mode = mode;
  state.working = false;
  state.revision += 1;
  return true;
}

export function implementRequirements(state, catalog) {
  const seed = state.selectedCrop;
  const specs = [
    {
      title: 'SEEDING DRILL',
      resource: state.seeds[seed] + ' ' + seed.toUpperCase() + ' SEEDS',
      available: state.seeds[seed] > 0,
    },
    {
      title: 'FERTILIZER SPREADER',
      resource: state.inventory.fertilizer + ' NUTRIENT BAGS',
      available: state.inventory.fertilizer > 0,
    },
    {
      title: 'BOOM IRRIGATOR',
      resource: 'WELL-FED WATER SUPPLY',
      available: true,
    },
    {
      title: 'COMBINE HARVESTER',
      resource: state.vehicle.cargo + ' BU COLLECTED',
      available: true,
    },
  ];
  return {
    ...specs[state.mode],
    width: catalog.machines[state.vehicleTier].width,
    fuel: state.diesel > 0,
  };
}

export function implementFootprint(state, catalog) {
  const vehicle = state.vehicle;
  const width = catalog.machines[state.vehicleTier].width * 2;
  const offset = state.mode === 3 ? 4.25 : -3;
  const centerX = vehicle.x + Math.sin(vehicle.yaw) * offset;
  const centerZ = vehicle.z - Math.cos(vehicle.yaw) * offset;
  return [-1, 1].flatMap((side) => [-1, 1].map((end) => ({
    x: centerX + Math.cos(vehicle.yaw) * width / 2 * side + Math.sin(vehicle.yaw) * end,
    z: centerZ + Math.sin(vehicle.yaw) * width / 2 * side - Math.cos(vehicle.yaw) * end,
  })));
}

export function implementCoverage(state, catalog) {
  const cells = cellsUnderImplement(state, catalog);
  return {
    cells: cells.length,
    ripe: cells.filter((cell) => cell.crop && cell.growth >= 1).length,
    empty: cells.filter((cell) => !cell.crop).length,
  };
}

import { applyFarmTool } from '../simulation/crops.js';
import { sprinkleBoom } from '../world/effects.js';
