import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, beamBetween, label, material, batchBoxes, groupAt, meshAt } from './sky.js';
import { SITES } from '../core/catalog.js';

export function buildFarmsteadBuildings(scene, state) {
  const root = groupAt(scene, 0, 0, 0), roof = material(0x554b3c);
  root.scale.set(1.9, 1.3, 1.9);
  const barn = groupAt(root, SITES.barn.x / 1.9, 0, SITES.barn.z / 1.9);
  box(barn, 12, 5.8, 9, 0xa34332, 0, 2.9, 0);
  const gable = new THREE.Shape().moveTo(-6.6, 0).lineTo(0, 3.2).lineTo(6.6, 0).closePath();
  meshAt(barn, new THREE.ShapeGeometry(gable), material(0xa34332, { side: THREE.DoubleSide }), 0, 5.8, 4.52);
  for (let i = 0; i < 19; i++) box(barn, .055, 5.5, .06, 0xcf6950, -5.7 + i * .64, 2.9, 4.53);
  for (const side of [-1, 1]) {
    box(barn, 7.4, .25, 9.8, roof, side * 3.3, 7.4, 0).rotation.z = -side * .45;
    box(barn, .28, 6.1, 9.3, 0xffedcd, side * 5.9, 3.05, 0);
    box(barn, 2.7, 4.2, .22, 0x723a2c, side * 1.45, 2.15, 4.7);
    beamBetween(barn, [side * .12, .2, 4.85], [side * 2.75, 4.1, 4.85], .13, 0xffe8bf);
  }
  box(barn, 12, .25, .3, 0xffedcd, 0, 5.6, 4.6);
  label(barn, 'HORIZON BARN', 0, 5.05, 4.87, 5.6);
  const glow = material(0xffd58a, { emissive: 0xffae36, emissiveIntensity: 1.8 });
  for (const x of [-4.2, 4.2]) {
    box(barn, 1.4, 1.6, .15, glow, x, 3.5, 4.65);
    box(barn, .08, 1.7, .18, 0xffedcd, x, 3.5, 4.77);
  }
  const silo = groupAt(root, SITES.silo.x / 1.9, 0, SITES.silo.z / 1.9);
  cylinder(silo, 2.7, 9.8, 0xb3bcac, 0, 4.9, 0, 24);
  for (let i = 0; i < 12; i++) {
    meshAt(silo, new THREE.TorusGeometry(2.72, .035, 4, 24), 0x7f8b83, 0, .5 + i * .78).rotation.x = Math.PI / 2;
  }
  const cap = meshAt(silo, new THREE.ConeGeometry(2.95, 2, 24), 0xe5d6a9, 0, 10.7);
  label(silo, 'GRAIN SILO', 0, 4, 2.8, 3.8);
  const tower = groupAt(root, -44, 0, -15);
  for (const side of [-1, 1]) {
    beamBetween(tower, [side * 1.8, 0, 0], [side * .4, 10, 0], .22, 0xa69672);
    beamBetween(tower, [0, 0, side * 1.8], [0, 10, side * .4], .22, 0xa69672);
  }
  const windmill = groupAt(tower, 0, 9.4, 1);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    box(windmill, .6, 3.1, .12, 0xf1e5c7, Math.sin(a) * 1.8, Math.cos(a) * 1.8).rotation.z = -a;
  }
  const well = groupAt(root, 5, 0, 3);
  meshAt(well, new THREE.TorusGeometry(1.1, .35, 4, 12), 0xa39e88, 0, .8).rotation.x = Math.PI / 2;
  cylinder(well, .85, .05, 0x6da4ac, 0, .3);
  for (const x of [-1.3, 1.3]) box(well, .18, 3.2, .18, 0x815d3d, x, 1.6);
  box(well, 3.6, .2, 2.6, 0xa34e36, 0, 3.35);
  const nursery = buildNursery(root, glow);
  const px = SITES.pen.x / 1.9, pz = SITES.pen.z / 1.9;
  for (const side of [-1, 1]) {
    fence(root, px - 7, pz + side * 6, px + 7, pz + side * 6);
    fence(root, px + side * 7, pz - 6, px + side * 7, pz + 6);
    fence(root, side * 57, 13, side * 57, 150);
  }
  fence(root, -57, -25, 57, -25);
  const rails = [];
  root.traverse(o => { if (o.geometry?.parameters.width < .2) rails.push(o.material); });
  batchBoxes(root);
  return { root, windmill, nursery, update(time) {
    windmill.rotation.z = -time * .38;
    const winter = state.season === 3;
    roof.color.setHex(winter ? 0xf0f5ff : 0x554b3c);
    cap.material.color.setHex(winter ? 0xf0f5ff : 0xe5d6a9);
    rails.forEach(m => m.color.setHex(winter ? 0xf0f5ff : 0xf2ddb1));
    glow.emissiveIntensity = state.minute >= 1020 || winter ? 2.4 : .5;
  } };
}

export function fence(parent, x1, z1, x2, z2) {
  const count = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 2.6);
  for (let i = 0; i <= count; i++) box(parent, .19, 1.5, .19, 0xf2ddb1, x1 + (x2 - x1) * i / count, .75, z1 + (z2 - z1) * i / count);
  for (const y of [.55, 1.13]) beamBetween(parent, [x1, y, z1], [x2, y, z2], .14, 0xd0ba88);
}

function buildNursery(parent, glow) {
  const root = groupAt(parent, -4, 0, -1);
  const glass = material(0x9edbce, { transparent: true, opacity: .16, roughness: .15, depthWrite: false });
  box(root, 9, 4, 6, glass, 0, 2.1);
  box(root, 9.4, .15, 6.4, glass, 0, 4.15);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) box(root, .1, 4.3, .1, 0xe1dbb7, -4.5 + i * 2.25, 2.15, side * 3);
    box(root, 9, .1, .1, glow, 0, 4.2, side * 3);
    box(root, 8, .4, 1.5, 0x73563a, 0, .4, side * 1.6);
    for (let i = 0; i < 12; i++) {
      cylinder(root, .35, .9, 0x45944d, -3.6 + i * .65, 1, side * 1.6, 5);
      cylinder(root, .22, .3, 0xe9493b, -3.6 + i * .65, 1.4, side * 1.6, 6);
    }
  }
  const light = new THREE.PointLight(0xffb947, 80, 23, 2); light.position.set(0, 3, 0); root.add(light);
  label(root, 'WINTER GREENHOUSE', 0, 3.6, 3.1, 7);
  return root;
}
