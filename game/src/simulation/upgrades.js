import { transact } from './market.js';
import { makeAnimal } from '../core/state.js';
import { nextAnimalId } from './livestock.js';

export function buyUpgrade(state, catalog, kind, value) {
  let price;
  if (kind === 'land') {
    if (state.acres >= 9) return result(false, 'All 9.0 Acres owned');
    price = 300 + (state.acres - 3) * 100;
  } else if (kind === 'machine') {
    value = Number(value);
    if (!Number.isInteger(value) || value <= state.vehicleTier || value > 2) return result(false, 'Machine already owned');
    price = catalog.machines[value].price - catalog.machines[state.vehicleTier].price * .5;
  } else if (kind === 'animal') {
    price = catalog.animalPrices[value];
    if (!price || state.animals.length >= 24) return result(false, 'Barn capacity reached');
  } else if (kind === 'greenhouse') {
    value = Number(value);
    if (!Number.isInteger(value) || value < 0 || value >= state.acres || state.cells.find(c => c.acre === value).greenhouse) return result(false, 'Choose an uncovered owned Acre');
    price = 180;
  } else return result(false, 'Unknown upgrade');
  if (!transact(state, -price)) return result(false, 'Not enough cash');
  if (kind === 'land') {
    state.acres++;
    state.cells.forEach(c => { c.unlocked = c.acre < state.acres; });
  }
  if (kind === 'machine') { state.vehicleTier = value; state.working = false; }
  if (kind === 'animal') state.animals.push(makeAnimal(value, nextAnimalId(state)));
  if (kind === 'greenhouse') state.cells.filter(c => c.acre === value).forEach(c => { c.greenhouse = true; });
  return result(true, 'UPGRADE READY');
}

function result(ok, text) { return { ok, text }; }
