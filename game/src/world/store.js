export function createCountryCoop(scene) {
  const root = new THREE.Group();
  root.position.set(19, 0, -16);
  scene.add(root);
  box(root, 11, 4.7, 7.6, 0xe9d6a4, 0, 2.35, 0);
  box(root, 11.9, 0.4, 8.3, 0x53694f, 0, 4.9, 0);
  box(root, 12.2, 0.15, 4.2, 0x9c583b, 0, 3.15, 5.2);
  for (const side of [-1, 1]) {
    box(root, 0.19, 3.2, 0.19, 0x7d6541, side * 5.3, 1.6, 6.7);
    box(root, 2.6, 1.7, 0.12, 0x7fb2b7, side * 3.3, 2.1, 3.86);
    box(root, 0.12, 1.85, 0.16, 0xf8e6b7, side * 3.3, 2.1, 3.98);
    box(root, 2.8, 0.12, 0.16, 0xf8e6b7, side * 3.3, 2.1, 3.98);
  }
  box(root, 1.8, 2.7, 0.12, 0x485d4c, 0, 1.35, 3.9);
  cylinder(root, 0.07, 0.16, 0xddb255, 0.58, 1.3, 4.05).rotation.x = Math.PI / 2;
  label(root, 'COUNTRY CO-OP', 0, 4.12, 3.94, 8.4);
  label(root, 'SEEDS / TRADE / MACHINES', 0, 2.9, 6.75, 6.4);
  box(root, 12, 0.22, 3.4, 0xa98d5c, 0, 0.1, 5.3);
  const npc = createBlockFarmer({ shirt: 0x6d9984, hat: 0xe6c47d });
  npc.position.set(2.6, 0.25, 7.8);
  npc.rotation.y = 0.1;
  root.add(npc);
  for (let index = 0; index < 5; index += 1) {
    box(root, 0.9, 0.65, 0.85, 0xa37b44, -4.4 + index % 2, 0.52 + Math.floor(index / 2) * 0.65, 5.3);
  }
  const sign = new THREE.Group();
  sign.position.set(-5.2, 0.2, 8.5);
  root.add(sign);
  box(sign, 0.15, 2.4, 0.15, 0x745b3e, -0.9, 1.2, 0);
  box(sign, 0.15, 2.4, 0.15, 0x745b3e, 0.9, 1.2, 0);
  label(sign, 'TRADE [B]', 0, 1.7, 0, 2.7);
  const seedSacks = new THREE.Group();
  seedSacks.position.set(4.3, 0.2, 5.2);
  root.add(seedSacks);
  for (let index = 0; index < 4; index += 1) {
    const sack = new THREE.Mesh(
      new THREE.SphereGeometry(0.33, 7, 5),
      material(index % 2 ? 0xc7b283 : 0xd6c498),
    );
    sack.scale.set(1, 1.5, 0.8);
    sack.position.set(index % 2 * 0.6, 0.5, Math.floor(index / 2) * 0.6);
    sack.castShadow = true;
    seedSacks.add(sack);
  }
  return {
    root,
    npc,
    update(time) {
      npc.userData.rightArm.rotation.x = Math.sin(time * 1.5) * 0.25;
      npc.userData.head.rotation.y = Math.sin(time * 0.4) * 0.15;
    },
  };
}

export function createBlockFarmer(colors = {}) {
  const group = new THREE.Group();
  const skin = colors.skin || 0xe7b18a;
  const shirt = colors.shirt || 0xddac54;
  const pants = colors.pants || 0x385f70;
  const head = new THREE.Group();
  head.position.y = 2.16;
  group.add(head);
  box(head, 0.65, 0.64, 0.6, skin);
  box(head, 0.68, 0.18, 0.62, 0x6c4931, 0, 0.22, -0.03);
  box(head, 0.12, 0.12, 0.08, 0x45342c, -0.17, 0.02, 0.32);
  box(head, 0.12, 0.12, 0.08, 0x45342c, 0.17, 0.02, 0.32);
  cylinder(head, 0.64, 0.09, colors.hat || 0xe9c975, 0, 0.38, 0, 10);
  cylinder(head, 0.39, 0.3, colors.hat || 0xe9c975, 0, 0.55, 0, 10);
  cylinder(head, 0.4, 0.08, 0x8d613a, 0, 0.45, 0, 10);
  box(group, 0.88, 0.85, 0.5, shirt, 0, 1.4, 0);
  box(group, 0.68, 0.5, 0.58, pants, 0, 1.05, 0.04);
  for (const side of [-1, 1]) {
    box(group, 0.1, 0.72, 0.08, pants, side * 0.24, 1.51, 0.3);
    box(group, 0.06, 0.06, 0.09, 0xe5c277, side * 0.24, 1.7, 0.35);
  }
  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.57, 1.72, 0);
    box(arm, 0.3, 0.5, 0.34, shirt, 0, -0.2, 0);
    box(arm, 0.27, 0.3, 0.28, skin, 0, -0.56, 0);
    group.add(arm);
    arms.push(arm);
    const leg = new THREE.Group();
    leg.position.set(side * 0.24, 0.94, 0);
    box(leg, 0.34, 0.7, 0.4, pants, 0, -0.34, 0);
    box(leg, 0.38, 0.23, 0.6, 0x554735, 0, -0.81, 0.1);
    group.add(leg);
    legs.push(leg);
  }
  group.userData = {
    head,
    leftArm: arms[0],
    rightArm: arms[1],
    legs,
  };
  return group;
}

export function coopDoorPosition() {
  return { x: 19, z: -7 };
}

export function coopServices() {
  return [
    'SEED ORDERS',
    'SEASONAL PRODUCE MARKET',
    'DIESEL AND FEED SUPPLIES',
    'LIVESTOCK AND ACRE DEEDS',
    'ORIGINAL MACHINERY UPGRADES',
    'LIMITED-TIME CO-OP CONTRACTS',
    'WINTER GREENHOUSE COVERS',
    'DAIRY COWS AND WOOL SHEEP',
    'FEED TROUGH REFILLS',
  ];
}

import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, label, material } from './sky.js';
