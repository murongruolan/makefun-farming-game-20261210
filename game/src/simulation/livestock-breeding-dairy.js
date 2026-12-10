export function advanceDairyHerd(state, days) {
  if (!Number.isFinite(days) || days <= 0) return;
  state.trough ??= 0;
  let remaining = days;
  while (remaining > 0.0000001) {
    const step = Math.min(0.125, remaining);
    for (const animal of state.animals) {
      if (animal.hunger < 0.45 && state.trough >= 0.25) {
        state.trough -= 0.25;
        animal.hunger = Math.min(1, animal.hunger + 0.3);
        animal.happiness = Math.min(1, animal.happiness + 0.025);
      }
      const spec = dairySpecies(animal.kind);
      const healthy = animal.hunger > 0.15;
      if (healthy) {
        animal.progress += step * spec.pace * happinessMultiplier(animal);
        while (animal.progress >= 1) {
          animal.progress -= 1;
          animal.ready += spec.batch;
        }
      } else {
        animal.happiness = Math.max(0.25, animal.happiness - step * 0.08);
      }
      animal.hunger = Math.max(0, animal.hunger - step * spec.appetite);
      animal.age += step;
    }
    remaining -= step;
  }
}

export function dairySpecies(kind) {
  return {
    hen: {
      good: 'eggs', batch: 2,
      pace: 1, appetite: 0.3,
      title: 'HENS',
    },
    pig: {
      good: 'meat', batch: 1,
      pace: 0.5, appetite: 0.3,
      title: 'PIGS',
    },
    cow: {
      good: 'milk', batch: 2,
      pace: 1, appetite: 0.38,
      title: 'DAIRY COWS',
    },
    sheep: {
      good: 'wool', batch: 1,
      pace: 0.5, appetite: 0.25,
      title: 'SHEEP',
    },
  }[kind];
}

export function happinessMultiplier(animal) {
  return 0.5 + animal.happiness * 0.75;
}

export function fillFeedTrough(state, amount = 6) {
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, text: 'Invalid feed amount' };
  const available = Math.min(amount, state.inventory.feed, 24 - (state.trough || 0));
  if (available <= 0) return { ok: false, text: 'Buy feed or empty the trough first' };
  state.inventory.feed -= available;
  state.trough = (state.trough || 0) + available;
  state.revision += 1;
  return { ok: true, text: 'FEED TROUGH / +' + available + ' RATIONS' };
}

export function collectDairyProduce(state, capacity = 1200) {
  const collected = { eggs: 0, meat: 0, milk: 0, wool: 0 };
  const used = Object.values(state.inventory).reduce((sum, count) => sum + count, 0);
  let space = Math.max(0, capacity - used);
  for (const animal of state.animals) {
    const good = dairySpecies(animal.kind).good;
    const amount = Math.min(animal.ready, space);
    collected[good] += amount;
    state.inventory[good] = (state.inventory[good] || 0) + amount;
    animal.ready -= amount;
    space -= amount;
  }
  const total = Object.values(collected).reduce((sum, count) => sum + count, 0);
  if (total) state.revision += 1;
  return {
    ok: total > 0,
    ...collected,
    text: Object.entries(collected).filter(([, count]) => count).map(([good, count]) => count + ' ' + good).join(' / ') || 'No produce ready or granary full',
  };
}

export function breedHealthyHerd(state) {
  if ((state.day - 1) % SEASON_DAYS !== 0 || state.lastBreedingDay === state.day) return [];
  state.lastBreedingDay = state.day;
  const births = [];
  for (const kind of ['pig', 'cow', 'sheep']) {
    const adults = state.animals.filter((animal) => animal.kind === kind && animal.age >= 7 && animal.hunger > 0.6 && animal.happiness >= 0.7);
    if (adults.length < 2 || state.animals.length + births.length >= 12) continue;
    const nextId = Math.max(-1, ...state.animals.map((animal) => animal.id), ...births.map((animal) => animal.id)) + 1;
    const baby = createAnimal(kind, nextId);
    baby.progress = 0;
    baby.hunger = 0.9;
    births.push(baby);
  }
  state.animals.push(...births);
  if (births.length) state.revision += 1;
  return births;
}

export function pasturePosition(animal, time) {
  const phase = time * 0.32 + animal.id * 1.8;
  const home = pastureHome(animal);
  const feeding = animal.hunger < 0.4;
  return {
    x: home.x + Math.sin(phase) * (feeding ? 0.3 : 0.85),
    y: animal.kind === 'hen' ? 1.4 : animal.kind === 'cow' ? 3.3 : 2.2,
    z: home.z + Math.cos(phase * 0.8) * 0.65,
    yaw: Math.atan2(Math.cos(phase), -Math.sin(phase * 0.8)),
    grazing: Math.sin(phase * 0.7) > 0.5 || feeding,
  };
}

export function pastureHome(animal) {
  if (animal.kind === 'hen') return { x: -23 + animal.id % 2 * 1.1, z: -7.5 + animal.id % 3 * 0.8 };
  if (animal.kind === 'pig') return { x: -27.5 + animal.id % 2 * 1.9, z: -3.8 + animal.id % 3 * 0.8 };
  return { x: -31.8 + animal.id % 2 * 2.1, z: -8 + animal.id % 3 * 1.8 };
}

export function dairyIncomeProjection(state, catalog) {
  return ['hen', 'pig', 'cow', 'sheep'].map((kind) => {
    const herd = state.animals.filter((animal) => animal.kind === kind);
    const spec = dairySpecies(kind);
    const daily = herd.reduce((sum, animal) => sum + spec.pace * spec.batch * happinessMultiplier(animal), 0);
    return {
      kind,
      title: spec.title,
      count: herd.length,
      good: spec.good,
      dailyUnits: daily,
      value: Math.round(daily * catalog.goodsPrices[spec.good]),
      ready: herd.reduce((sum, animal) => sum + animal.ready, 0),
    };
  });
}

import { createAnimal } from './initialize.js';
import { SEASON_DAYS } from './calendar.js';

export function herdWelfareReport(state) {
  const animals = state.animals;
  const count = animals.length;
  const appetite = animals.reduce((sum, animal) => sum + dairySpecies(animal.kind).appetite, 0);
  return {
    count,
    capacity: 12,
    meanHappiness: count ? animals.reduce((sum, animal) => sum + animal.happiness, 0) / count : 0,
    hungry: animals.filter((animal) => animal.hunger < 0.3).map((animal) => animal.id),
    trough: state.trough || 0,
    troughDays: appetite ? (state.trough || 0) * 1.2 / appetite : 0,
    breedingPairs: ['pig', 'cow', 'sheep'].map((kind) => ({
      kind,
      eligible: animals.filter((animal) => animal.kind === kind && animal.age >= 7 && animal.hunger > 0.6).length >= 2,
    })),
  };
}

export function herdProduceValue(state, catalog) {
  return state.animals.reduce((sum, animal) => {
    const good = dairySpecies(animal.kind).good;
    return sum + animal.ready * catalog.goodsPrices[good];
  }, 0);
}
