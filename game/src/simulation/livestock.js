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
  for (const animal of state.animals) {
    const healthy = animal.hunger > 0.15;
    const pace = animal.kind === 'pig' ? 0.5 : 1;
    if (healthy) {
      animal.progress += days * pace * animal.happiness;
      while (animal.progress >= 1) {
        animal.progress -= 1;
        animal.ready += animal.kind === 'hen' ? 2 : 1;
      }
    }
    animal.hunger = Math.max(0, animal.hunger - days * 0.3);
    animal.age += days;
    if (!healthy) {
      animal.happiness = Math.max(0.25, animal.happiness - days * 0.08);
    }
  }
}

export function collectLivestock(state) {
  let eggs = 0;
  let meat = 0;
  let milk = 0;
  for (const animal of state.animals) {
    if (animal.kind === 'hen') eggs += animal.ready;
    if (animal.kind === 'pig') meat += animal.ready;
    if (animal.kind === 'cow') milk += animal.ready;
    animal.ready = 0;
  }
  state.inventory.eggs += eggs;
  state.inventory.meat += meat;
  state.inventory.milk += milk;
  state.revision += 1;
  return {
    ok: eggs + meat + milk > 0,
    eggs,
    meat,
    milk,
    text: eggs + ' eggs / ' + meat + ' pork / ' + milk + ' milk collected',
  };
}

export function resetDailyFeeding(state) {
  const births = [];
  if ((state.day - 1) % 7 === 0 && state.animals.length < 12) {
    for (const kind of ['pig', 'cow']) {
      const parents = state.animals.filter((animal) => {
        return animal.kind === kind && animal.age >= 7 && animal.hunger > 0.6;
      });
      if (parents.length >= 2 && state.animals.length + births.length < 12) {
        const baby = createAnimal(kind, state.animals.length + births.length);
        baby.x += 1.5;
        baby.z += 1;
        baby.progress = 0;
        births.push(baby);
      }
    }
  }
  state.animals.push(...births);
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
  return ['hen', 'pig', 'cow'].map((kind) => {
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
