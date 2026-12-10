import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder } from './sky.js';
import { SITES } from '../core/catalog.js';

export function createLivestockModels(scene, state) {
  const root = new THREE.Group(), models = new Map(); scene.add(root);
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
      const dx = Math.sin(phase) * 1.6, dz = Math.cos(phase * .7) * .9;
      model.position.set(a.x + dx, .15 + Math.abs(Math.sin(time * 2 + a.id)) * .035, a.z + dz);
      model.rotation.y = Math.atan2(Math.cos(phase), -.7 * Math.sin(phase * .7));
      model.userData.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(time * 3 + i * Math.PI) * .13; });
      model.userData.head.rotation.z = Math.sin(time + a.id) * .08;
    });
  }
  sync(); return { root, models, sync, update };
}

function buildAnimal(type) {
  const root = new THREE.Group(), bird = type === 'hen', cow = type === 'cow';
  const color = bird ? 0xfff1d0 : type === 'pig' ? 0xeaa29c : 0xe9e1ce;
  const size = bird ? .55 : cow ? 1.4 : 1;
  root.scale.setScalar(size * 1.6);
  box(root, 1.25, .95, 1.9, color, 0, 1, 0);
  if (cow) for (let i = 0; i < 4; i++) box(root, .06, .45, .55, 0x51463b, (i % 2 ? 1 : -1) * .64, 1.1, (i < 2 ? -.4 : .4));
  const head = new THREE.Group(); head.position.set(0, 1.25, 1.1); root.add(head);
  box(head, .9, .8, .8, color);
  box(head, bird ? .25 : .65, .3, .25, bird ? 0xdf9c30 : 0xd98a82, 0, -.1, .48);
  for (const side of [-1, 1]) {
    box(head, .1, .13, .06, 0x342c25, side * .26, .13, .42);
    box(head, .26, .4, .2, color, side * .36, .48, 0).rotation.z = side * -.4;
  }
  if (bird) box(head, .2, .4, .6, 0xc55336, 0, .5, 0);
  const legs = [];
  for (const side of [-1, 1]) for (const end of bird ? [0] : [-1, 1]) {
    const leg = box(root, .22, .65, .25, bird ? 0xe0ab48 : 0x775d4a, side * .43, .35, end * .65); legs.push(leg);
  }
  root.userData = { legs, head }; return root;
}
