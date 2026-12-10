import { applyFarmTool } from '../simulation/crops.js';

export function createImplementController(state, catalog, effects, audio, floating) {
  let elapsed = 0;
  function update(delta) {
    if (!state.started || state.panel || !state.driving || !state.working || state.diesel <= 0) return;
    elapsed += delta;
    if (elapsed < .16) return;
    elapsed = 0;
    const v = state.vehicle;
    const mode = state.mode, forward = (mode === 3 ? 4.25 : -3) * (state.vehicleTier === 2 ? 1.7 : 1);
    const x = v.x + Math.sin(v.yaw) * forward, z = v.z - Math.cos(v.yaw) * forward;
    let amount = 0, value = 0, plots = 0;
    for (const cell of swathCells(state, catalog, x, z)) {
      if (mode === 0 && !cell.tilled && !cell.crop) applyFarmTool(state, catalog, cell, 0);
      const result = applyFarmTool(state, catalog, cell, [1, 3, 2, 4][mode]);
      if (!result.ok) continue;
      plots++; amount += result.amount || 0; value += result.value || 0;
      effects.emit(cell.x, mode === 2 ? 2 : .7, cell.z, [1, 3, 2, 4][mode], 10);
    }
    if (plots) {
      audio.play(mode === 3 ? 4 : mode);
      state.vehicle.cargo += amount;
      floating.add(mode === 3 ? 'WIDE HARVEST +$' + value + ' (+' + amount + ' BU)' : catalog.modes[mode] + ' / ' + plots + ' PLOTS', x, 4, z);
    }
    if (state.working && Math.abs(v.velocity) > .5) effects.emit(x, 1.4, z, [1, 3, 2, 4][mode], 5);
  }
  return { update };
}

export function swathCells(state, catalog, x, z) {
  const yaw = state.vehicle.yaw, width = catalog.machines[state.vehicleTier].width * catalog.cellSize;
  return state.cells.filter(cell => {
    const dx = cell.x - x, dz = cell.z - z;
    const lateral = dx * Math.cos(yaw) + dz * Math.sin(yaw);
    const longitudinal = dx * Math.sin(yaw) - dz * Math.cos(yaw);
    return cell.unlocked && Math.abs(lateral) < width / 2 && Math.abs(longitudinal) <= catalog.cellSize / 2;
  });
}
