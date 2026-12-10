export function createCatalog() {
  return {
    crops: {
      wheat: { name: 'Wheat', days: 2, seed: 2, price: 8, yield: 3, season: [0, 1, 2] },
      turnip: { name: 'Turnip', days: 1, seed: 3, price: 10, yield: 2, season: [0, 2, 3] },
      corn: { name: 'Corn', days: 3, seed: 4, price: 16, yield: 4, season: [0, 1] },
      pumpkin: { name: 'Pumpkin', days: 4, seed: 7, price: 30, yield: 3, season: [1, 2] },
      strawberry: { name: 'Strawberry', days: 3, seed: 6, price: 24, yield: 3, season: [0, 1] },
    },
    machines: [
      { name: 'RUSTBELT MK-I', short: 'MK-I', width: 2, speed: 4.8, tank: 40, price: 0, burn: .018, color: 0xbb6740 },
      { name: 'HEARTLAND S-450', short: 'S-450', width: 4, speed: 9.6, tank: 80, price: 550, burn: .028, color: 0x5d967c },
      { name: 'VANGUARD TR-9000', short: 'TR-9000', width: 8, speed: 12, tank: 140, price: 1500, burn: .042, color: 0x668f65 },
    ],
    tools: ['Hoe', 'Seeds', 'Water', 'Fertilize', 'Sickle', 'Feed', 'Key'],
    modes: ['PLOW / SOW', 'FERTILIZE', 'WATER', 'HARVEST'],
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    animalPrices: { hen: 45, pig: 110, cow: 240, sheep: 160 },
    goodsPrices: { eggs: 6, meat: 32, milk: 12, wool: 22 },
    festivals: [
      { day: 3, name: 'Seedling Fair', good: 'turnip', premium: 1.35 },
      { day: 4, name: 'Harvest Fair', good: 'all', premium: 1.4 },
      { day: 18, name: 'Summer Table', good: 'corn', premium: 1.5 },
      { day: 30, name: 'Harvest Exchange', good: 'wheat', premium: 1.6 },
      { day: 34, name: 'Orchard Supper', good: 'pumpkin', premium: 1.5 },
      { day: 42, name: 'Winter Pantry', good: 'eggs', premium: 1.6 },
    ],
    storage: 1200, dayLength: 180, cellSize: 3.8,
  };
}

export function cropStage(cell) {
  return !cell.crop ? 0 : cell.growth >= 1 ? 3 : cell.growth >= .4 ? 2 : 1;
}

export function formatMoney(value) {
  return '$' + Math.floor(value).toLocaleString('en-US');
}

// World-space expansion changes travel distance, not the accounting Acre unit.
export const FARM_SCALE = 1.9;
export const SITES = {
  barn: { x: -26.6, z: -32.3 }, silo: { x: -6.65, z: -34.2 },
  coop: { x: 36.1, z: -30.4 }, pen: { x: -51.3, z: -9.5 },
  fuel: { x: 53.2, z: -9.5 },
};

export function acreCenter(acre) {
  return { x: (-14 + acre % 3 * 15) * FARM_SCALE, z: (9 + Math.floor(acre / 3) * 20) * FARM_SCALE };
}

export function fieldBounds(acre) {
  const { x, z } = acreCenter(acre);
  return { minX: x - 12.35, maxX: x + 12.35, minZ: z - 16.15, maxZ: z + 16.15 };
}
