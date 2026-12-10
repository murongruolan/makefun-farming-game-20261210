export function createValleyCreekBridgeOrchard(scene, state) {
  const root = new THREE.Group();
  root.name = 'Continuous Horizon Valley';
  scene.add(root);
  const grass = material(0x91ad59);
  const foliage = material(0x70964d);
  const evergreen = material(0x4d7955);
  const bank = material(0xbdad76);
  const water = material(0x69b5bd, { roughness: 0.24, metalness: 0.18 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 1, 1), grass);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.17;
  floor.receiveShadow = true;
  root.add(floor);
  const hills = [];
  for (let index = 0; index < 30; index += 1) {
    const angle = index / 30 * Math.PI * 2;
    const radius = 105 + index % 4 * 13;
    const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(24 + index % 5 * 4, 2), grass);
    hill.scale.set(1.6, 0.3 + index % 3 * 0.08, 1.3);
    hill.position.set(Math.sin(angle) * radius, -4, Math.cos(angle) * radius);
    hill.receiveShadow = true;
    root.add(hill);
    hills.push(hill);
  }
  const creek = new THREE.Group();
  root.add(creek);
  const vertices = [];
  const banks = [];
  const segments = 72;
  for (let index = 0; index <= segments; index += 1) {
    const z = -100 + index * 3;
    const x = creekCenter(z);
    vertices.push(x - 2.1, -0.04, z, x + 2.1, -0.04, z);
    banks.push({ x, z });
  }
  const indices = [];
  for (let index = 0; index < segments; index += 1) {
    const a = index * 2;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const stream = new THREE.Mesh(geometry, water);
  stream.material.side = THREE.DoubleSide;
  creek.add(stream);
  banks.forEach(({ x, z }, index) => {
    for (const side of [-1, 1]) {
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + index % 3 * 0.16, 0), bank);
      rock.position.set(x + side * 2.5, -0.05, z);
      rock.scale.set(0.8, 0.3, 2.7);
      creek.add(rock);
    }
  });
  const ripples = [];
  for (let index = 0; index < 36; index += 1) {
    const z = -75 + index * 5;
    const ripple = box(creek, 0.7 + index % 3 * 0.25, 0.012, 0.06, 0xb6e0d3, creekCenter(z), -0.015, z);
    ripple.castShadow = false;
    ripples.push(ripple);
  }
  const bridge = buildCreekBridge(root, creekCenter(18), 18);
  const reeds = buildCreekReeds(root);
  const trees = [];
  for (let index = 0; index < 46; index += 1) {
    const x = index < 24 ? -58 + index % 12 * 10 : 45 + index % 4 * 7;
    const z = index < 24 ? -43 - Math.floor(index / 12) * 14 : -35 + Math.floor((index - 24) / 4) * 12;
    const tree = new THREE.Group();
    tree.position.set(x, -0.05, z);
    cylinder(tree, 0.23, 3.8, 0x796342, 0, 1.8, 0, 6);
    const pine = index % 3 === 0;
    for (let tier = 0; tier < 3; tier += 1) {
      const crown = new THREE.Mesh(pine
        ? new THREE.ConeGeometry(2.1 - tier * 0.4, 3.5, 7)
        : new THREE.IcosahedronGeometry(1.7 + tier * 0.1, 1), pine ? evergreen : foliage);
      crown.position.set(pine ? 0 : Math.sin(tier * 2) * 0.6, 3 + tier * 1.1, 0);
      crown.castShadow = true;
      tree.add(crown);
    }
    if (!pine) {
      for (let fruit = 0; fruit < 5; fruit += 1) {
        const apple = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), material(0xd67543));
        apple.position.set(Math.sin(fruit * 2.4) * 1.6, 3.2 + fruit % 3 * 0.4, Math.cos(fruit * 2.4) * 1.6);
        tree.add(apple);
      }
    }
    root.add(tree);
    trees.push(tree);
  }
  fence(root, 44, -29, 72, -29);
  fence(root, 44, -29, 44, 13);
  const clouds = buildValleyClouds(root);
  let season = -1;
  return {
    root, creek, bridge, hills, trees, reeds,
    update(time) {
      if (season !== state.season) {
        season = state.season;
        grass.color.setHex(weatherPalette(state).grass);
        foliage.color.setHex([0x70964d, 0x648f46, 0xc3813f, 0xbfc5ac][season]);
      }
      ripples.forEach((ripple, index) => {
        ripple.position.x = creekCenter(ripple.position.z) + Math.sin(time * 1.3 + index) * 0.6;
      });
      clouds.position.x = Math.sin(time * 0.008) * 8;
      reeds.material.color.setHex(state.season === 2 ? 0xb6a15b : state.season === 3 ? 0xc5c9b4 : 0x729b60);
      trees.forEach((tree, index) => { tree.rotation.z = Math.sin(time * 0.5 + index) * 0.007; });
    },
    diagnostics: () => ({ continuousGround: 600, creekSegments: segments, orchardTrees: trees.length }),
  };
}

export function creekCenter(z) {
  return -46 + Math.sin(z * 0.045) * 3.5 + Math.sin(z * 0.11) * 0.9;
}

function buildCreekBridge(parent, x, z) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  parent.add(root);
  for (let index = 0; index < 24; index += 1) {
    const t = index / 23;
    box(root, 0.46, 0.16, 3.6, 0xb48a52, -5.5 + t * 11, 0.22 + Math.sin(t * Math.PI) * 0.65, 0);
  }
  for (const side of [-1, 1]) {
    for (let index = 0; index < 6; index += 1) {
      const px = -5.3 + index * 2.1;
      box(root, 0.16, 1.8, 0.16, 0x8c6b42, px, 1.0 + Math.sin(index / 5 * Math.PI) * 0.55, side * 1.6);
      if (index > 0) beamBetween(root, [px - 2.1, 1.6 + Math.sin((index - 1) / 5 * Math.PI) * 0.55, side * 1.6], [px, 1.6 + Math.sin(index / 5 * Math.PI) * 0.55, side * 1.6], 0.14, 0xdfbd7e);
    }
  }
  return root;
}

function buildValleyClouds(parent) {
  const root = new THREE.Group();
  parent.add(root);
  const white = material(0xfff9e8);
  for (let index = 0; index < 10; index += 1) {
    for (let puff = 0; puff < 4; puff += 1) {
      const cloud = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 1), white);
      cloud.position.set(-95 + index * 23 + puff * 3.5, 14 + index % 3 * 2 + puff % 2, -65 - index % 2 * 20);
      cloud.scale.set(1.4, 0.55, 0.85);
      root.add(cloud);
    }
  }
  return root;
}

function buildCreekReeds(parent) {
  const count = 180;
  const reeds = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 0.8, 3), material(0x729b60), count);
  const dummy = new THREE.Object3D();
  for (let index = 0; index < count; index += 1) {
    const z = -70 + index * 0.95;
    const side = index % 2 ? -1 : 1;
    dummy.position.set(creekCenter(z) + side * (2.8 + index % 5 * 0.09), 0.26, z);
    dummy.rotation.set(0, index, Math.sin(index) * 0.15);
    dummy.scale.setScalar(0.7 + index % 4 * 0.16);
    dummy.updateMatrix();
    reeds.setMatrixAt(index, dummy.matrix);
  }
  reeds.receiveShadow = true;
  parent.add(reeds);
  return reeds;
}

export function valleyLandmarkPositions() {
  return {
    bridge: { x: creekCenter(18), z: 18 },
    creek: { x: creekCenter(0), z: 0 },
    orchard: { x: 52, z: -23 },
    continuousGround: { width: 600, depth: 600 },
  };
}

import * as THREE from '../../vendor/three.module.min.js';
import { material, box, cylinder, beamBetween } from './sky.js';
import { fence } from './buildings.js';
import { weatherPalette } from '../simulation/weather.js';
