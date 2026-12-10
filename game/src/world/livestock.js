export function createLivestockModels(scene, state) {
  const root = new THREE.Group();
  scene.add(root);
  const coop = new THREE.Group();
  coop.position.set(-25.5, 0, -9.1);
  root.add(coop);
  box(coop, 4.2, 2.3, 2.3, 0xcfab6b, 0, 1.15, 0);
  const roof = box(coop, 4.8, 0.3, 2.9, 0x8d4635, 0, 2.5, 0);
  roof.rotation.z = -0.12;
  box(coop, 0.7, 1.2, 0.1, 0x514c37, 0.9, 0.6, 1.2);
  label(coop, 'EGGS & PORK', 0, 1.9, 1.3, 3.8);
  const nests = new THREE.Group();
  nests.position.set(-23.3, 0.3, -7.4);
  root.add(nests);
  box(nests, 1.1, 0.16, 0.85, 0xc5aa62);
  const nestEggs = [];
  for (let index = 0; index < 3; index += 1) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), material(0xffefce));
    egg.scale.y = 1.35;
    egg.position.set((index - 1) * 0.22, 0.16, index % 2 * 0.2);
    nests.add(egg);
    nestEggs.push(egg);
  }
  const trough = box(root, 3, 0.4, 0.8, 0x776644, -30, 0.2, -1.5);
  const troughFeed = box(root, 2.7, 0.05, 0.55, 0xdcb669, -30, 0.45, -1.5);
  const waterTrough = box(root, 2.1, 0.32, 0.9, 0x90866b, -32, 0.16, -5.8);
  const waterSurface = box(root, 1.85, 0.03, 0.7, 0x82bac1, -32, 0.34, -5.8);
  const models = new Map();
  function sync() {
    for (const animal of state.animals) {
      if (models.has(animal.id)) continue;
      const model = createBlockAnimal(animal.kind);
      root.add(model);
      models.set(animal.id, model);
    }
  }
  function update(time) {
    sync();
    troughFeed.scale.y = 0.3 + Math.min(1, (state.trough || 0) / 12) * 3;
    troughFeed.visible = (state.trough || 0) > 0 || state.animals.some((animal) => animal.fedToday);
    waterSurface.position.y = 0.34 + Math.sin(time * 1.2) * 0.008;
    const readyEggs = state.animals.filter((animal) => animal.kind === 'hen').reduce((sum, animal) => sum + animal.ready, 0);
    nestEggs.forEach((egg, index) => {
      egg.visible = index < readyEggs;
    });
    for (const animal of state.animals) {
      const model = models.get(animal.id);
      const position = pasturePosition(animal, time);
      model.position.set(position.x, 0.03, position.z);
      model.rotation.y = position.yaw;
      const head = model.userData.head;
      if (head) head.rotation.x = (position.grazing ? 0.35 : 0) + Math.sin(time * 2 + animal.id) * 0.12;
      const legs = model.userData.legs;
      legs.forEach((leg, index) => {
        leg.rotation.x = Math.sin(time * 4 + index * Math.PI) * 0.1;
      });
    }
  }
  sync();
  return {
    root, trough, waterTrough, models, sync, update,
    diagnostics: () => livestockVisualAudit(state, models),
  };
}

export function createBlockAnimal(kind) {
  const group = new THREE.Group();
  const hen = kind === 'hen';
  const cow = kind === 'cow';
  const sheep = kind === 'sheep';
  const color = hen ? 0xf8e8c1 : cow || sheep ? 0xf5e6c9 : 0xeaa39b;
  const scale = hen ? 0.55 : cow ? 1.65 : 1;
  box(group, 1.15, 0.85, 1.75, color, 0, 0.96, 0);
  const head = new THREE.Group();
  head.position.set(0, 1.15, 1.02);
  group.add(head);
  box(head, 0.85, 0.8, 0.7, color);
  box(head, 0.55, 0.35, 0.22, hen ? 0xd9a349 : 0xd68b83, 0, -0.12, 0.45);
  for (const side of [-1, 1]) {
    box(head, 0.1, 0.13, 0.1, 0x302d2a, side * 0.3, 0.12, 0.36);
    if (!hen) {
      const ear = box(head, 0.24, 0.32, 0.17, color, side * 0.34, 0.47, 0);
      ear.rotation.z = side * 0.3;
    }
  }
  if (hen) {
    box(head, 0.15, 0.3, 0.4, 0xbf4c3e, 0, 0.5, 0.04);
    box(group, 0.2, 0.65, 0.65, 0xf9f1d6, 0, 1.2, -0.9).rotation.x = 0.4;
    box(group, 1.3, 0.35, 0.8, 0xe9d5a3, 0, 1, 0);
  }
  if (cow) {
    box(group, 0.6, 0.6, 0.72, 0x594b40, 0.36, 1.1, -0.2);
    box(group, 0.65, 0.5, 0.5, 0x594b40, -0.28, 1.1, -0.65);
    for (const side of [-1, 1]) {
      cylinder(head, 0.07, 0.4, 0xc5b38f, side * 0.4, 0.58, 0);
    }
  }
  if (sheep) {
    box(head, 0.78, 0.62, 0.74, 0x6c6455, 0, -0.06, 0.08);
    for (let fleece = 0; fleece < 9; fleece += 1) {
      const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(0.43, 1), material(0xf5eddb));
      tuft.position.set((fleece % 3 - 1) * 0.4, 1.25, (Math.floor(fleece / 3) - 1) * 0.55);
      group.add(tuft);
    }
  }
  const legs = [];
  for (const x of [-0.38, 0.38]) {
    for (const z of [-0.57, 0.57]) {
      if (hen && z < 0) continue;
      const leg = box(group, hen ? 0.12 : 0.22, 0.55, 0.23, hen ? 0xcd9c42 : color, x, 0.35, z);
      legs.push(leg);
    }
  }
  const tail = box(group, 0.14, 0.18, 0.5, color, 0, 1.1, -1.05);
  tail.rotation.x = -0.4;
  group.scale.setScalar(scale);
  group.userData = { head, legs };
  return group;
}

export function animalWorldPosition(animal, time) {
  return pasturePosition(animal, time);
}

export function livestockModelScale(kind) {
  return kind === 'hen' ? 0.55 : kind === 'cow' ? 1.65 : 1;
}

export function livestockVisualAudit(state, models) {
  const rows = state.animals.map((animal) => {
    const position = pasturePosition(animal, state.totalTime);
    return {
      id: animal.id,
      kind: animal.kind,
      modeled: models.has(animal.id),
      grazing: position.grazing,
      x: position.x,
      z: position.z,
      healthy: animal.hunger > 0.15,
      ready: animal.ready,
    };
  });
  return {
    animals: rows,
    modelCount: models.size,
    allModeled: rows.every((animal) => animal.modeled),
    trough: state.trough || 0,
  };
}

import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, label, material } from './sky.js';
import { pasturePosition } from '../simulation/livestock-breeding-dairy.js';
