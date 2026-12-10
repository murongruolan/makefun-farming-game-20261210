export function createCatalog() {
  return {
    crops: {
      wheat: {
        name: 'Wheat',
        days: 2,
        seed: 2,
        price: 8,
        yield: 3,
        season: [0, 1, 2],
        color: 0xe8b84e,
      },
      turnip: {
        name: 'Turnip',
        days: 1,
        seed: 3,
        price: 10,
        yield: 2,
        season: [0, 2, 3],
        color: 0xf3e0d0,
      },
      corn: {
        name: 'Sweet corn',
        days: 3,
        seed: 4,
        price: 16,
        yield: 4,
        season: [0, 1],
        color: 0xf4ca45,
      },
      pumpkin: {
        name: 'Pumpkin',
        days: 4,
        seed: 7,
        price: 30,
        yield: 3,
        season: [1, 2],
        color: 0xe7842f,
      },
      strawberry: {
        name: 'Strawberry',
        days: 3,
        seed: 6,
        price: 24,
        yield: 3,
        season: [0, 1],
        color: 0xd95249,
      },
    },
    machines: [
      {
        name: 'RUSTBELT MK-I',
        short: 'MK-I',
        width: 2,
        speed: 4.8,
        tank: 40,
        price: 0,
        burn: 0.018,
        color: 0xbb6740,
      },
      {
        name: 'HEARTLAND S-450',
        short: 'S-450',
        width: 4,
        speed: 9.6,
        tank: 80,
        price: 550,
        burn: 0.028,
        color: 0x5d967c,
      },
      {
        name: 'VANGUARD TR-9000',
        short: 'TR-9000',
        width: 8,
        speed: 12,
        tank: 140,
        price: 1500,
        burn: 0.042,
        color: 0x668f65,
      },
    ],
    tools: ['Hoe', 'Seeds', 'Water', 'Fertilize', 'Sickle', 'Feed'],
    modes: ['SEED', 'FERTILIZE', 'IRRIGATE', 'HARVEST'],
    seasons: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'],
    animalPrices: { hen: 45, pig: 110, cow: 240, sheep: 160 },
    goodsPrices: { eggs: 6, meat: 32, milk: 12, wool: 22 },
    festivals: [
      { day: 3, name: 'Seedling Fair', good: 'turnip', premium: 1.35 },
      { day: 6, name: 'Co-op Grain Day', good: 'wheat', premium: 1.5 },
      { day: 10, name: 'Summer Table', good: 'corn', premium: 1.5 },
      { day: 17, name: 'Harvest Exchange', good: 'wheat', premium: 1.6 },
      { day: 20, name: 'Orchard Supper', good: 'pumpkin', premium: 1.5 },
      { day: 24, name: 'Winter Pantry', good: 'eggs', premium: 1.6 },
    ],
    landCost: 300,
    storage: 1200,
    dieselPrice: 3,
    feedPrice: 2,
    fertilizerPrice: 3,
    dayLength: 180,
    cellSize: 2,
    columns: 6,
    rows: 8,
  };
}

export function cropStage(cell) {
  if (!cell.crop) return 0;
  if (cell.growth >= 1) return 3;
  if (cell.growth >= 0.4) return 2;
  return 1;
}

export function formatMoney(value) {
  return '$' + Math.floor(value).toLocaleString('en-US');
}

export function cropEconomics(catalog, key) {
  const crop = catalog.crops[key];
  if (!crop) return null;
  const gross = crop.price * crop.yield;
  return {
    seedCost: crop.seed,
    gross,
    margin: gross - crop.seed,
    dailyReturn: (gross - crop.seed) / crop.days,
    growthDays: crop.days,
    fertilizedDays: crop.days / 1.5,
    fertilizedYield: Math.round(crop.yield * 1.5),
  };
}
