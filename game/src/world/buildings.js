import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, beamBetween, label, material, batchBoxes } from './sky.js';
import { SITES } from '../core/catalog.js';

export function buildFarmsteadBuildings(scene) {
  const root = new THREE.Group();
  root.scale.set(1.9, 1.3, 1.9);
  scene.add(root);
  const barn = new THREE.Group();
  barn.position.set(SITES.barn.x / 1.9, 0, SITES.barn.z / 1.9);
  root.add(barn);
  box(barn, 12, 5.8, 9, 0xa34332, 0, 2.9, 0);
  for (let index = 0; index < 19; index += 1) {
    box(barn, 0.055, 5.5, 0.06, 0xcf6950, -5.7 + index * 0.64, 2.9, 4.53);
  }
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-6.6, 0);
  roofShape.lineTo(0, 3.2);
  roofShape.lineTo(6.6, 0);
  roofShape.lineTo(-6.6, 0);
  const roofGeometry = new THREE.ExtrudeGeometry(roofShape, {
    depth: 9.8,
    bevelEnabled: false,
  });
  const roof = new THREE.Mesh(roofGeometry, material(0x554b3c));
  roof.position.set(0, 5.8, -4.9);
  roof.castShadow = true;
  barn.add(roof);
  for (const side of [-1, 1]) {
    box(barn, 0.28, 6.1, 9.3, 0xffedcd, side * 5.9, 3.05, 0);
    box(barn, 2.7, 4.2, 0.22, 0x723a2c, side * 1.45, 2.15, 4.7);
    beamBetween(barn, [side * 0.12, 0.2, 4.85], [side * 2.75, 4.1, 4.85], 0.13, 0xffe8bf);
  }
  box(barn, 12, 0.25, 0.3, 0xffedcd, 0, 5.6, 4.6);
  label(barn, 'HORIZON BARN', 0, 5.05, 4.87, 5.6);
  box(barn, 1.2, 1.2, 0.15, 0x9dd1d4, 4.1, 3.7, 4.65);
  box(barn, 0.08, 1.3, 0.18, 0xffedcd, 4.1, 3.7, 4.77);
  const silo = new THREE.Group();
  silo.position.set(SITES.silo.x / 1.9, 0, SITES.silo.z / 1.9);
  root.add(silo);
  cylinder(silo, 2.7, 9.8, 0xb3bcac, 0, 4.9, 0, 24);
  for (let ring = 0; ring < 12; ring += 1) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.035, 4, 24), material(0x7f8b83));
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = 0.5 + ring * 0.78;
    silo.add(hoop);
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.95, 2, 24), material(0xe5d6a9));
  cap.position.y = 10.7;
  cap.castShadow = true;
  silo.add(cap);
  box(silo, 1.1, 2.2, 0.25, 0x65573f, 0, 1.1, 2.7);
  label(silo, 'GRAIN SILO', 0, 4, 2.8, 3.8);
  for (let rung = 0; rung < 14; rung += 1) {
    box(silo, 0.85, 0.06, 0.1, 0x485c54, 1.7, 0.7 + rung * 0.6, 2.3);
  }
  const windmill = buildWindmill(root, -44, -15);
  buildWell(root, 5, 3);
  buildWinterNursery(root, 7, -17);
  const px = SITES.pen.x / 1.9, pz = SITES.pen.z / 1.9;
  for (const side of [-1, 1]) {
    fence(root, px - 7, pz + side * 6, px + 7, pz + side * 6);
    fence(root, px + side * 7, pz - 6, px + side * 7, pz + 6);
  }
  fence(root, -57, -25, 57, -25);
  fence(root, -57, 13, -57, 150);
  fence(root, 57, 13, 57, 150);
  for (let index = 0; index < 7; index += 1) {
    const bale = cylinder(root, 0.85, 1.3, 0xdcb95d, -21 + index % 3 * 1.8, 0.85, -13 - Math.floor(index / 3) * 1.7);
    bale.rotation.z = Math.PI / 2;
  }
  batchBoxes(root);
  return {
    root,
    windmill,
    update(time) {
      windmill.rotation.z = -time * 0.38;
    },
  };
}

export function fence(parent, x1, z1, x2, z2) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const count = Math.max(1, Math.ceil(length / 2.6));
  for (let index = 0; index <= count; index += 1) {
    const t = index / count;
    const x = x1 + (x2 - x1) * t;
    const z = z1 + (z2 - z1) * t;
    box(parent, 0.19, 1.5, 0.19, 0xf2ddb1, x, 0.75, z);
  }
  for (const height of [0.55, 1.13]) {
    beamBetween(parent, [x1, height, z1], [x2, height, z2], 0.14, 0xd0ba88);
  }
}

function buildWindmill(parent, x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  for (const side of [-1, 1]) {
    beamBetween(group, [side * 1.8, 0, 0], [side * 0.4, 10, 0], 0.22, 0xa69672);
    beamBetween(group, [0, 0, side * 1.8], [0, 10, side * 0.4], 0.22, 0xa69672);
  }
  const rotor = new THREE.Group();
  rotor.position.set(0, 9.4, 1);
  group.add(rotor);
  for (let index = 0; index < 8; index += 1) {
    const blade = box(rotor, 0.6, 3.1, 0.12, 0xf1e5c7);
    const angle = index * Math.PI / 4;
    blade.position.set(Math.sin(angle) * 1.8, Math.cos(angle) * 1.8, 0);
    blade.rotation.z = -angle;
  }
  cylinder(rotor, 0.45, 0.5, 0x8d6245, 0, 0, 0).rotation.x = Math.PI / 2;
  return rotor;
}

function buildWell(parent, x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  parent.add(group);
  const stone = material(0xa39e88);
  for (let row = 0; row < 3; row += 1) {
    for (let index = 0; index < 12; index += 1) {
      const angle = index / 12 * Math.PI * 2 + row * 0.2;
      const block = box(group, 0.7, 0.35, 0.38, stone, Math.sin(angle) * 1.1, 0.2 + row * 0.36, Math.cos(angle) * 1.1);
      block.rotation.y = angle;
    }
  }
  cylinder(group, 0.85, 0.05, 0x6da4ac, 0, 0.3, 0);
  for (const side of [-1, 1]) box(group, 0.18, 3.2, 0.18, 0x815d3d, side * 1.3, 1.6, 0);
  const roof = box(group, 3.6, 0.2, 2.6, 0xa34e36, 0, 3.35, 0);
  roof.rotation.z = 0.08;
  beamBetween(group, [-1.3, 2.4, 0], [1.3, 2.4, 0], 0.13, 0xc5a46b);
}

function buildWinterNursery(parent, x, z) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  parent.add(root);
  const glass = material(0xa7c9b4, { transparent: true, opacity: 0.34 });
  box(root, 6.8, 2.6, 4.8, glass, 0, 1.6, 0);
  box(root, 7.2, 0.15, 5.2, glass, 0, 3.0, 0);
  for (const side of [-1, 1]) {
    for (let index = 0; index < 4; index += 1) {
      box(root, 0.1, 2.9, 0.1, 0xe1dbb7, -3.3 + index * 2.2, 1.55, side * 2.4);
    }
    box(root, 6, .4, 1.3, 0x73563a, 0, .4, side);
    for (let i = 0; i < 4; i++) cylinder(root, .22, .55, 0x6d954b, -2.4 + i * 1.6, .85, side, 5);
  }
  label(root, 'WINTER NURSERY', 0, 2.4, 2.5, 4.9);
}
