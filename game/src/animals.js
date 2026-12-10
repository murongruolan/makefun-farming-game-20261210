import * as THREE from '../vendor/three.module.min.js';
import { box, cylinder, groupAt } from './world.js';
import { SITES } from './crops.js';

export function tend(s,d) {
  if (d <= 0) return;
  for (const animal of s.animals) {
    if (animal.hunger < .6 && s.trough > 0) {
      const feed = Math.min(s.trough, d * .7);
      s.trough -= feed; animal.hunger = Math.min(1, animal.hunger + feed * .9);
    }
    animal.happiness = Math.max(.2, Math.min(1, animal.happiness + d * (animal.hunger > .4 ? .12 : -.3)));
    const rate = { hen: 1.6, pig: .7, cow: 1.3, sheep: .6 }[animal.type];
    animal.progress += d * rate * (animal.hunger > .15 ? 1 : .1) * (.7 + animal.happiness * .6) * (s.upgrades?.loft ? 1.2 : 1);
    animal.hunger = Math.max(0, animal.hunger - d * .3);
    const produced = Math.floor(animal.progress);
    animal.ready += produced; animal.progress -= produced;
    if (produced) s.revision++;
  }
}

export function makeAnimal(type, id) {
  return { id, type, x: SITES.pen.x - 2 + id % 4 * 3.2, z: SITES.pen.z + 8 - Math.floor(id / 4) * 3.2,
    hunger: .72, happiness: .7, progress: 0, ready: 0, bredDay: -20 };
}
export function feedLivestock(state, target) {
  let fed = 0;
  for (const animal of target ? [target] : state.animals) {
    if (animal.hunger >= .98 || !state.inventory.feed) continue;
    state.inventory.feed--; animal.hunger = 1;
    animal.happiness = Math.min(1, animal.happiness + .15); fed++;
  }
  state.revision++;
  return { ok: fed > 0, text: fed ? fed + ' ANIMALS FED' : 'Feed needed / animals already full' };
}
export function collectLivestock(state, catalog, target) {
  let count = 0, room = catalog.storage + (state.upgrades?.silo ? 2400 : 0) - Object.values(state.inventory).reduce((a, b) => a + b, 0);
  for (const animal of target ? [target] : state.animals) {
    const quantity = Math.min(animal.ready, Math.max(0, room));
    state.inventory[animalGood(animal.type)] += quantity;
    animal.ready -= quantity; room -= quantity; count += quantity;
  }
  state.revision++;
  return { ok: count > 0, text: count ? 'BARN COLLECTED +' + count : 'No produce ready / granary full' };
}
export function fillTrough(state) {
  if (!state.upgrades?.trough) return { ok: false, text: 'Install the Auto-Feed Trough first' };
  const amount = Math.min(state.inventory.feed, 48 - state.trough);
  state.inventory.feed -= amount; state.trough += amount; state.revision++;
  return { ok: amount > 0, text: 'FEED TROUGH / ' + Math.floor(state.trough) + ' RATIONS' };
}
export function breedLivestock(state, type) {
  const pair = state.animals.filter(a => a.type === type && a.hunger > .75 && a.happiness > .7 && state.day - a.bredDay >= 6);
  if (pair.length < 2 || state.inventory.feed < 6 || state.animals.length >= 24) return { ok: false, text: 'Need 2 happy fed adults, 6 feed and a free stall' };
  state.inventory.feed -= 6; pair.slice(0, 2).forEach(a => { a.bredDay = state.day; });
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
export function createLivestockModels(scene, state) {
  const root = groupAt(scene, 0, 0, 0), models = new Map();
  const x = SITES.pen.x, z = SITES.pen.z;
  box(root, 5, 2.8, 4, 0xb47344, x + 6, 1.4, z - 7);
  box(root, 5.7, .3, 4.5, 0x704b36, x + 6, 3, z - 7);
  box(root, 1.1, 1.6, .1, 0x4c3825, x + 6, .9, z - 4.95);
  box(root, 7, .45, 1.2, 0x8a623d, x - 3, .4, z - 8);
  cylinder(root, 1, .5, 0xddbc73, x - 5, .35, z - 6);
  function sync() {
    for (const animal of state.animals) if (!models.has(animal.id)) {
      const model = buildAnimal(animal.type); root.add(model); models.set(animal.id, model);
    }
  }
  function update(time) {
    sync();
    state.animals.forEach(a => {
      const model = models.get(a.id), phase = time * .38 + a.id * 2;
      model.position.set(a.x + Math.sin(phase) * 1.6, .15 + Math.abs(Math.sin(time * 2 + a.id)) * .035, a.z + Math.cos(phase * .7) * .9);
      model.rotation.y = Math.atan2(Math.cos(phase), -.7 * Math.sin(phase * .7));
      model.userData.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(time * 3 + i * Math.PI) * .13; });
      model.userData.head.rotation.z = Math.sin(time + a.id) * .08;
    });
  }
  sync(); return { root, models, sync, update };
}
export function buildAnimal(type) {
  const root = new THREE.Group(), bird = type === 'hen', cow = type === 'cow', sheep = type === 'sheep';
  const color = bird ? 0xfff1d0 : type === 'pig' ? 0xeaa29c : 0xe9e1ce;
  root.scale.setScalar((bird ? .55 : cow ? 1.4 : 1) * 1.6);
  box(root, 1.25, .95, 1.9, color, 0, 1, 0);
  if (sheep) for (let i = 0; i < 8; i++) {
    const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(.45), new THREE.MeshStandardMaterial({ color: 0xfff6df }));
    tuft.position.set((i % 2 - .5) * .8, 1.25, (Math.floor(i / 2) - 1.5) * .5); root.add(tuft);
  }
  if (cow) for (let i = 0; i < 4; i++) box(root, .06, .45, .55, 0x51463b, (i % 2 ? 1 : -1) * .64, 1.1, (i < 2 ? -.4 : .4));
  const head = groupAt(root, 0, 1.25, 1.1);
  box(head, .9, .8, .8, sheep ? 0x766957 : color);
  box(head, bird ? .25 : .65, .3, .25, bird ? 0xdf9c30 : 0xd98a82, 0, -.1, .48);
  for (const side of [-1, 1]) {
    box(head, .1, .13, .06, 0x342c25, side * .26, .13, .42);
    box(head, .26, .4, .2, color, side * .36, .48, 0).rotation.z = side * -.4;
  }
  if (bird) box(head, .2, .4, .6, 0xc55336, 0, .5, 0);
  const legs = [];
  for (const side of [-1, 1]) for (const end of bird ? [0] : [-1, 1]) {
    legs.push(box(root, .22, .65, .25, bird ? 0xe0ab48 : 0x775d4a, side * .43, .35, end * .65));
  }
  root.userData = { legs, head }; return root;
}
