export function createGameState(seed = 1210) {
  return {
    version: 1,
    seasonDays: 12,
    mapOpen: false,
    seed: seed >>> 0,
    randomState: seed >>> 0,
    started: false,
    money: 100,
    diesel: 25,
    acres: 3,
    day: 1,
    minute: 510,
    speed: 1,
    season: 0,
    weather: 'Sunny',
    clockElapsed: 0,
    tool: 4,
    selectedCrop: 'wheat',
    vehicleTier: 0,
    driving: false,
    firstPerson: false,
    mode: 3,
    working: false,
    vehicle: {
      x: 21,
      z: 22,
      yaw: Math.PI,
      velocity: 0,
      steering: 0,
      cargo: 0,
    },
    player: {
      x: 11,
      z: 19,
      yaw: 0,
      pitch: -0.6,
      swing: 0,
      stride: 0,
    },
    inventory: {
      wheat: 0,
      turnip: 0,
      corn: 0,
      pumpkin: 0,
      strawberry: 0,
      eggs: 0,
      meat: 0,
      milk: 0,
      wool: 0,
      feed: 12,
      fertilizer: 18,
    },
    seeds: {
      wheat: 36,
      turnip: 12,
      corn: 12,
      pumpkin: 6,
      strawberry: 6,
    },
    cells: [],
    animals: [],
    events: [],
    ledger: [],
    contracts: [],
    trough: 0,
    daily: { earned: 0, spent: 0, harvested: 0 },
    lifetime: { earned: 0, spent: 0, harvested: 0 },
    panel: null,
    summary: null,
    revision: 1,
    aim: -1,
    notice: '',
    noticeTime: 0,
    tutorialStep: 0,
    totalTime: 0,
    screenshot: '',
    autosaveAt: 0,
  };
}

export function randomUnit(state) {
  let value = state.randomState >>> 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  state.randomState = value >>> 0;
  return state.randomState / 4294967296;
}

export function announce(state, text) {
  state.notice = text;
  state.noticeTime = 4;
  state.events.push({ text, time: state.totalTime });
  if (state.events.length > 20) {
    state.events.shift();
  }
}

export function markChanged(state) {
  state.revision += 1;
}

export function resourceSummary(state) {
  const inventory = Object.entries(state.inventory).map(([name, quantity]) => ({
    name,
    quantity,
  }));
  return {
    money: state.money,
    diesel: state.diesel,
    acres: state.acres,
    animals: state.animals.length,
    inventory,
    plantedCells: state.cells.filter((cell) => cell.unlocked && cell.crop).length,
    ripeCells: state.cells.filter((cell) => cell.unlocked && cell.growth >= 1 && cell.crop).length,
  };
}

export function assertState(state) {
  const values = [state.money, state.diesel, state.acres, state.minute];
  if (!values.every(Number.isFinite)) {
    throw new Error('Non-finite farm state');
  }
  if (state.money < 0 || state.diesel < 0) {
    throw new Error('Negative resources');
  }
  if (state.acres < 3 || state.acres > 9) {
    throw new Error('Invalid acreage');
  }
  for (const count of Object.values(state.inventory)) {
    if (!Number.isFinite(count) || count < 0) {
      throw new Error('Invalid inventory');
    }
  }
  return true;
}
