export function feedLivestock(state, animalId = null) {
  const animals = state.animals.filter((animal) => {
    return animalId === null || animal.id === animalId;
  });
  let fed = 0;
  for (const animal of animals) {
    if (animal.fedToday || state.inventory.feed <= 0) continue;
    state.inventory.feed -= 1;
    animal.hunger = 1;
    animal.happiness = Math.min(1, animal.happiness + 0.15);
    animal.fedToday = true;
    fed += 1;
  }
  if (fed) state.revision += 1;
  return {
    ok: fed > 0,
    text: fed ? 'Fed ' + fed + ' animals' : 'Already fed, or buy more feed',
  };
}

export function advanceLivestock(state, days) {
  advanceDairyHerd(state, days);
}

export function collectLivestock(state) {
  return collectDairyProduce(state);
}

export function resetDailyFeeding(state) {
  const births = breedHealthyHerd(state);
  for (const animal of state.animals) {
    animal.fedToday = false;
  }
  if (births.length) state.revision += 1;
  return births;
}

export function buyLivestock(state, catalog, kind) {
  const price = catalog.animalPrices[kind];
  if (!price || state.money < price) {
    return { ok: false, text: 'Not enough cash for livestock' };
  }
  if (state.animals.length >= 12) {
    return { ok: false, text: 'Pen capacity: 12 animals' };
  }
  state.money -= price;
  state.daily.spent += price;
  state.lifetime.spent += price;
  const animal = createAnimal(kind, state.animals.length);
  animal.x += (state.animals.length % 3) * 0.8;
  animal.z += Math.floor(state.animals.length / 3) * 0.7;
  state.animals.push(animal);
  state.revision += 1;
  return { ok: true, text: kind.toUpperCase() + ' joined the farm' };
}

export function livestockSummary(state) {
  return ['hen', 'pig', 'cow', 'sheep'].map((kind) => {
    const herd = state.animals.filter((animal) => animal.kind === kind);
    const hunger = herd.reduce((sum, animal) => sum + animal.hunger, 0);
    return {
      kind,
      count: herd.length,
      fullness: herd.length ? hunger / herd.length : 0,
      ready: herd.reduce((sum, animal) => sum + animal.ready, 0),
      progress: herd.length ? herd[0].progress : 0,
    };
  });
}

import { createAnimal } from './initialize.js';
import { advanceDairyHerd, collectDairyProduce, breedHealthyHerd, dairySpecies, happinessMultiplier } from './livestock-breeding-dairy.js';

export function livestockCareReport(state) {
  return state.animals.map((animal) => {
    const spec = dairySpecies(animal.kind);
    return {
      id: animal.id,
      kind: animal.kind,
      good: spec.good,
      feedNeeded: !animal.fedToday,
      thirsty: animal.hunger < 0.3,
      multiplier: happinessMultiplier(animal),
      dailyOutput: spec.pace * spec.batch * happinessMultiplier(animal),
      daysUntilReady: (1 - animal.progress) / (spec.pace * happinessMultiplier(animal)),
    };
  });
}

export function feedReserveDays(state) {
  if (!state.animals.length) return 7;
  return (state.inventory.feed + (state.trough || 0)) / state.animals.length;
}

export function livestockCarePriority(state) {
  const report = livestockCareReport(state);
  return report.sort((a, b) => Number(b.thirsty) - Number(a.thirsty) || Number(b.feedNeeded) - Number(a.feedNeeded) || a.id - b.id);
}

export function livestockReadyTotals(state) {
  return state.animals.reduce((totals, animal) => {
    const good = dairySpecies(animal.kind).good;
    totals[good] += animal.ready;
    return totals;
  }, { eggs: 0, meat: 0, milk: 0, wool: 0 });
}

export function livestockFeedBudget(state, days = 7) {
  const required = Math.ceil(state.animals.length * days);
  const stocked = state.inventory.feed + (state.trough || 0);
  return {
    days,
    required,
    stocked,
    shortfall: Math.max(0, required - stocked),
    reserveDays: feedReserveDays(state),
    ready: livestockReadyTotals(state),
    urgent: livestockCarePriority(state).filter((animal) => animal.thirsty).length,
  };
}
