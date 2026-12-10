export function initializeFarm(state, catalog) {
  state.cells = [];
  for (let acre = 0; acre < 9; acre += 1) {
    const column = acre % 3;
    const band = Math.floor(acre / 3);
    for (let row = 0; row < catalog.rows; row += 1) {
      for (let col = 0; col < catalog.columns; col += 1) {
        const stage = initialStage(acre, row);
        state.cells.push({
          id: state.cells.length,
          acre,
          row,
          col,
          x: -19 + column * 15 + col * 2,
          z: 2 + band * 20 + row * 2,
          crop: stage === 0 ? null : acre === 1 ? 'corn' : 'wheat',
          growth: stage === 3 ? 1 : stage === 2 ? 0.68 : 0.12,
          moisture: 0.6,
          fertility: 0,
          tilled: true,
          harvests: 0,
          unlocked: acre < state.acres,
        });
      }
    }
  }
  state.animals = [
    createAnimal('pig', 0),
    createAnimal('hen', 1),
  ];
  state.revision += 1;
  return state;
}

export function createAnimal(kind, id) {
  return {
    id,
    kind,
    hunger: 0.72,
    happiness: 0.8,
    progress: 0.35,
    ready: 0,
    age: 0,
    fedToday: false,
    x: kind === 'pig' ? -27 : -23.5,
    z: kind === 'pig' ? -3 : -7,
  };
}

function initialStage(acre, row) {
  if (acre === 0) {
    return row < 4 ? 0 : 1;
  }
  if (acre === 1) {
    return 2;
  }
  if (acre === 2) {
    return 3;
  }
  return 0;
}

export function resetFarm(state, catalog) {
  const fresh = createGameState(state.seed);
  Object.keys(state).forEach((key) => {
    delete state[key];
  });
  Object.assign(state, fresh);
  initializeFarm(state, catalog);
  return state;
}

export function setAcreUnlocked(state, acre, unlocked) {
  for (const cell of state.cells) {
    if (cell.acre === acre) {
      cell.unlocked = unlocked;
    }
  }
  state.revision += 1;
}

export function summarizeOpening(state) {
  const counts = [0, 0, 0, 0];
  state.cells.filter((cell) => cell.unlocked).forEach((cell) => {
    counts[cropStage(cell)] += 1;
  });
  return {
    money: state.money,
    diesel: state.diesel,
    acres: state.acres,
    cells: counts.reduce((sum, count) => sum + count, 0),
    tilled: counts[0],
    sprouting: counts[1],
    flowering: counts[2],
    ripe: counts[3],
    animals: state.animals.map((animal) => animal.kind),
  };
}

export function nearestCell(state, x, z, radius = 3) {
  let nearest = null;
  let distance = radius * radius;
  for (const cell of state.cells) {
    if (!cell.unlocked) continue;
    const squared = (cell.x - x) ** 2 + (cell.z - z) ** 2;
    if (squared < distance) {
      distance = squared;
      nearest = cell;
    }
  }
  return nearest;
}

export function openingFieldDestinations(state) {
  const ripe = state.cells.find((cell) => cell.unlocked && cropStage(cell) === 3);
  const empty = state.cells.find((cell) => cell.unlocked && !cell.crop);
  return {
    harvest: ripe ? { x: ripe.x, z: ripe.z } : null,
    plant: empty ? { x: empty.x, z: empty.z } : null,
    barn: { x: -27, z: -5 },
    granary: { x: -3.5, z: -12 },
    coop: { x: 19, z: -7 },
    diesel: { x: 28, z: -5 },
  };
}

import { createGameState } from '../core/state.js';
import { cropStage } from '../core/catalog.js';
