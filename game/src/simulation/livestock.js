import { makeAnimal } from '../core/state.js';

export function advanceLivestock(state, days) {
  if (days <= 0) return;
  for (const animal of state.animals) {
    if (animal.hunger < .6 && state.trough > 0) {
      const feed = Math.min(state.trough, days * .7);
      state.trough -= feed; animal.hunger = Math.min(1, animal.hunger + feed * .9);
    }
    animal.happiness = Math.max(.2, Math.min(1, animal.happiness + days * (animal.hunger > .4 ? .12 : -.3)));
    const rate = { hen: 1.6, pig: .7, cow: 1.3, sheep: .6 }[animal.type];
    animal.progress += days * rate * (animal.hunger > .15 ? 1 : .1) * (.7 + animal.happiness * .6);
    animal.hunger = Math.max(0, animal.hunger - days * .3);
    const produced = Math.floor(animal.progress);
    animal.ready += produced; animal.progress -= produced;
    if (produced) state.revision++;
  }
}

export function feedLivestock(state, target) {
  const animals = target ? [target] : state.animals;
  let fed = 0;
  for (const animal of animals) {
    if (animal.hunger >= .98 || !state.inventory.feed) continue;
    state.inventory.feed--; animal.hunger = 1; animal.fed = true;
    animal.happiness = Math.min(1, animal.happiness + .15); fed++;
  }
  state.revision++;
  return { ok: fed > 0, text: fed ? fed + ' ANIMALS FED' : 'Feed needed / animals already full' };
}

export function collectLivestock(state, catalog, target) {
  let count = 0;
  let room = catalog.storage - Object.values(state.inventory).reduce((a, b) => a + b, 0);
  for (const animal of target ? [target] : state.animals) {
    const quantity = Math.min(animal.ready, Math.max(0, room));
    state.inventory[animalGood(animal.type)] += quantity;
    animal.ready -= quantity; room -= quantity; count += quantity;
  }
  state.revision++;
  return { ok: count > 0, text: count ? 'BARN COLLECTED +' + count : 'No produce ready / granary full' };
}

export function fillTrough(state) {
  const amount = Math.min(state.inventory.feed, 24 - state.trough);
  state.inventory.feed -= amount; state.trough += amount; state.revision++;
  return { ok: amount > 0, text: 'FEED TROUGH / ' + Math.floor(state.trough) + ' RATIONS' };
}

export function breedLivestock(state, type) {
  const pair = state.animals.filter(a => a.type === type && a.hunger > .75 && a.happiness > .7 && state.day - a.bredDay >= 6);
  if (pair.length < 2 || state.inventory.feed < 6 || state.animals.length >= 24) return { ok: false, text: 'Need 2 happy fed adults, 6 feed and a free stall' };
  state.inventory.feed -= 6;
  pair.slice(0, 2).forEach(a => { a.bredDay = state.day; });
  const baby = makeAnimal(type, nextAnimalId(state));
  baby.bredDay = state.day; state.animals.push(baby); state.revision++;
  return { ok: true, text: 'NEW ' + type.toUpperCase() + ' / BARN GROWING' };
}

export function nextAnimalId(state) { return Math.max(-1, ...state.animals.map(a => a.id)) + 1; }
export function animalGood(type) { return { hen: 'eggs', pig: 'meat', cow: 'milk', sheep: 'wool' }[type]; }
export function animalLabel(type, count) {
  return count + ' ' + ({ hen: count === 1 ? 'HEN' : 'HENS', pig: count === 1 ? 'PIG' : 'PIGS',
    cow: count === 1 ? 'DAIRY COW' : 'DAIRY COWS', sheep: 'SHEEP' }[type]);
}
