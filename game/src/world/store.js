import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, label, groupAt, material } from './sky.js';
import { SITES } from '../core/catalog.js';

export function createCountryCoop(scene, state) {
  const root = groupAt(scene, SITES.coop.x, 0, SITES.coop.z);
  root.scale.setScalar(1.3);
  box(root, 11, 4.7, 7.6, 0xe9d6a4, 0, 2.35, 0);
  const roof = box(root, 11.9, 0.4, 8.3, 0x53694f, 0, 4.9, 0);
  box(root, 12.2, 0.15, 4.2, 0x9c583b, 0, 3.15, 5.2);
  for (const side of [-1, 1]) {
    box(root, 0.19, 3.2, 0.19, 0x7d6541, side * 5.3, 1.6, 6.7);
    box(root, 2.6, 1.7, 0.12, material(0xffd38b, { emissive: 0xffb84b, emissiveIntensity: 1.5 }), side * 3.3, 2.1, 3.86);
    box(root, 0.12, 1.85, 0.16, 0xf8e6b7, side * 3.3, 2.1, 3.98);
    box(root, 2.8, 0.12, 0.16, 0xf8e6b7, side * 3.3, 2.1, 3.98);
  }
  box(root, 1.8, 2.7, 0.12, 0x485d4c, 0, 1.35, 3.9);
  cylinder(root, 0.07, 0.16, 0xddb255, 0.58, 1.3, 4.05).rotation.x = Math.PI / 2;
  label(root, 'COUNTRY CO-OP', 0, 4.12, 3.94, 8.4);
  box(root, 12, 0.22, 3.4, 0xa98d5c, 0, 0.1, 5.3);
  const npc = createBlockFarmer({ shirt: 0x6d9984, hat: 0xe6c47d });
  npc.position.set(2.6, 0.25, 7.8);
  npc.rotation.y = 0.1;
  root.add(npc);
  return {
    root,
    npc,
    update(time) {
      roof.material.color.setHex(state.season === 3 ? 0xf0f5ff : 0x53694f);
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
  const head = groupAt(group, 0, 2.16, 0);
  box(head, .65, .64, .6, skin);
  box(head, .68, .18, .62, 0x6c4931, 0, .22, -.03);
  for (const x of [-.17, .17]) box(head, .12, .12, .08, 0x45342c, x, .02, .32);
  cylinder(head, 0.64, 0.09, colors.hat || 0xe9c975, 0, 0.38, 0, 10);
  cylinder(head, 0.39, 0.3, colors.hat || 0xe9c975, 0, 0.55, 0, 10);
  cylinder(head, 0.4, 0.08, 0x8d613a, 0, 0.45, 0, 10);
  box(group, .88, .76, .5, shirt, 0, 1.44, 0);
  box(group, .86, .24, .48, pants, 0, .93, 0);
  box(group, .64, .4, .04, pants, 0, 1.3, .29);
  for (const side of [-1, 1]) {
    box(group, 0.1, 0.72, 0.08, pants, side * 0.24, 1.51, 0.3);
    box(group, 0.06, 0.06, 0.09, 0xe5c277, side * 0.24, 1.7, 0.35);
  }
  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const arm = groupAt(group, side * .57, 1.72, 0);
    box(arm, 0.3, 0.5, 0.34, shirt, 0, -0.2, 0);
    box(arm, 0.27, 0.3, 0.28, skin, 0, -0.56, 0);
    arms.push(arm);
    const leg = groupAt(group, side * .24, .84, 0);
    box(leg, 0.34, 0.7, 0.4, pants, 0, -0.34, 0);
    box(leg, 0.38, 0.23, 0.6, 0x554735, 0, -0.81, 0.1);
    legs.push(leg);
  }
  group.userData = { head, leftArm: arms[1], rightArm: arms[0], legs };
  return group;
}
