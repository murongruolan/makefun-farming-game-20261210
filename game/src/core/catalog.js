export function createCatalog() {
  return {
    crops: {
      wheat: { name: 'Wheat', days: 2, seed: 2, price: 8, yield: 3, season: [0, 1, 2] },
      turnip: { name: 'Turnip', days: 2, seed: 3, price: 10, yield: 2, season: [0, 2, 3] },
      corn: { name: 'Corn', days: 3, seed: 4, price: 16, yield: 4, season: [0, 1] },
      pumpkin: { name: 'Pumpkin', days: 4, seed: 7, price: 30, yield: 3, season: [1, 2] },
      strawberry: { name: 'Strawberry', days: 3, seed: 6, price: 24, yield: 3, season: [0, 1] },
      potato: { name: 'Potato', days: 3, seed: 4, price: 14, yield: 4, season: [0, 2] },
      sunflower: { name: 'Sunflower', days: 4, seed: 8, price: 32, yield: 3, season: [1, 2] },
      saffron: { name: 'Saffron', days: 5, seed: 12, price: 52, yield: 3, season: [0, 2] },
    },
    artisan: {
      flour: { name: 'Golden Flour', input: 'wheat' },
      cheese: { name: 'Farmhouse Cheese', input: 'milk' },
      preserves: { name: 'Berry Preserves', input: 'strawberry' },
      ham: { name: 'Smoked Ham', input: 'meat' },
    },
    machines: [
      { name: 'RUSTBELT MK-I', short: 'MK-I', width: 4, speed: 9, tank: 40, price: 0, burn: .018, color: 0xbb6740 },
      { name: 'HEARTLAND S-450', short: 'S-450', width: 6, speed: 14, tank: 80, price: 550, burn: .028, color: 0x5d967c },
      { name: 'VANGUARD TR-9000', short: 'TR-9000', width: 8, speed: 19, tank: 140, price: 1500, burn: .042, color: 0x668f65 },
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
      { day: 20, name: 'Harvest Fair', good: 'all', premium: 1.4 },
      { day: 32, name: 'Autumn Fair', good: 'all', premium: 1.4 },
      { day: 30, name: 'Harvest Exchange', good: 'wheat', premium: 1.6 },
      { day: 34, name: 'Orchard Supper', good: 'pumpkin', premium: 1.5 },
      { day: 42, name: 'Winter Pantry', good: 'eggs', premium: 1.6 },
    ],
    storage: 3600, dayLength: 180, cellSize: FIELD.pitch,
  };
}

export function cropStage(cell) {
  return !cell.crop ? 0 : cell.growth >= 1 ? 3 : cell.growth >= .4 ? 2 : 1;
}

export function formatMoney(value) {
  return '$' + Math.floor(value).toLocaleString('en-US');
}

export const FIELD = { cols: 12, rows: 16, pitch: 4.6, width: 56, depth: 78 };
export const SITES = {
  barn: { x: -31, z: -12 }, silo: { x: -7, z: -18 },
  coop: { x: 38, z: -12 }, pen: { x: -67, z: -5 },
  fuel: { x: 54, z: 8 },
};

export function acreCenter(acre) {
  return { x: (acre % 3 - 1) * 66, z: 60 + Math.floor(acre / 3) * 88 };
}

export function fieldBounds(acre) {
  const { x, z } = acreCenter(acre);
  return { minX: x - FIELD.width / 2, maxX: x + FIELD.width / 2, minZ: z - FIELD.depth / 2, maxZ: z + FIELD.depth / 2 };
}
