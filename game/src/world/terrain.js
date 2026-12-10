export function createAcreTerrain(scene, state) {
  const root = new THREE.Group();
  scene.add(root);
  const grass = material(0x8faf54);
  const base = box(root, 92, 1.5, 107, grass, 0, -0.9, 14);
  base.receiveShadow = true;
  const earth = material(0x8f7751);
  box(root, 92.2, 1.4, 107.2, earth, 0, -2.25, 14);
  const path = material(0xcfbb83);
  box(root, 77, 0.06, 5, path, -2, 0.02, -1.2);
  box(root, 4.5, 0.06, 65, path, 3.2, 0.025, 10);
  box(root, 77, 0.06, 3.1, path, -2, 0.03, 19.3);
  const soil = material(0x67422a);
  const wet = material(0x463623);
  const dry = material(0x795030);
  const fields = new THREE.Group();
  root.add(fields);
  const surfaces = [];
  const acreGroups = [];
  for (let acre = 0; acre < 9; acre += 1) {
    const acreRoot = new THREE.Group();
    fields.add(acreRoot);
    acreGroups.push(acreRoot);
    const centerX = -14 + acre % 3 * 15;
    const centerZ = 9 + Math.floor(acre / 3) * 20;
    const surface = box(acreRoot, 12.8, 0.16, 17, soil, centerX, 0.03, centerZ);
    surface.userData.acre = acre;
    surfaces.push(surface);
    for (let side = -1; side <= 1; side += 2) {
      box(acreRoot, 0.38, 0.14, 17.8, 0xb59a63, centerX + side * 6.7, 0.08, centerZ);
      box(acreRoot, 0.42, 0.04, 17.5, 0x6a9fa1, centerX + side * 7.05, 0.03, centerZ);
    }
    for (let row = 0; row < 8; row += 1) {
      box(acreRoot, 12.4, 0.13, 0.16, 0x9a7245, centerX, 0.14, centerZ - 7.6 + row * 2);
    }
    const marker = label(acreRoot, 'ACRE ' + (acre + 1), centerX, 0.8, centerZ + 8.6, 2.5);
    marker.rotation.x = -0.2;
  }
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(1.83, 0.06, 1.83), dry, state.cells.length);
  tiles.receiveShadow = true;
  fields.add(tiles);
  const dummy = new THREE.Object3D();
  function sync() {
    acreGroups.forEach((group, acre) => {
      group.visible = acre < state.acres;
    });
    for (const surface of surfaces) {
      surface.visible = surface.userData.acre < state.acres;
    }
    for (const cell of state.cells) {
      dummy.position.set(cell.x, cell.unlocked ? 0.15 : -4, cell.z);
      dummy.updateMatrix();
      tiles.setMatrixAt(cell.id, dummy.matrix);
      const color = new THREE.Color(cell.moisture > 0.45 ? 0x4c3526 : 0x795032);
      if (cell.fertility) color.lerp(new THREE.Color(0xa28a3e), 0.24);
      tiles.setColorAt(cell.id, color);
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
  }
  const hills = new THREE.Group();
  root.add(hills);
  for (let index = 0; index < 18; index += 1) {
    const geometry = new THREE.IcosahedronGeometry(10 + index % 5 * 2, 1);
    const hill = new THREE.Mesh(geometry, grass);
    hill.position.set(-95 + index * 12, -1.8, -65 - index % 4 * 8);
    hill.scale.set(1.5, 0.45 + index % 3 * 0.12, 1);
    hills.add(hill);
  }
  const verge = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 0.5, 3), material(0x799942), 600);
  for (let index = 0; index < 600; index += 1) {
    const x = Math.sin(index * 78.31) * 42;
    const z = Math.cos(index * 21.79) * 37 - 6;
    const inField = z > 0 && z < 18 && x > -21 && x < 28;
    dummy.position.set(x, inField ? -5 : 0.15, z);
    dummy.rotation.y = index;
    dummy.updateMatrix();
    verge.setMatrixAt(index, dummy.matrix);
  }
  root.add(verge);
  sync();
  return { root, grass, soil, wet, dry, sync, surfaces };
}

export function fieldBounds(acre) {
  const x = -14 + acre % 3 * 15;
  const z = 9 + Math.floor(acre / 3) * 20;
  return {
    minX: x - 6.5,
    maxX: x + 6.5,
    minZ: z - 8.5,
    maxZ: z + 8.5,
  };
}

export function inOwnedField(state, x, z) {
  for (let acre = 0; acre < state.acres; acre += 1) {
    const bounds = fieldBounds(acre);
    if (x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ) {
      return acre;
    }
  }
  return -1;
}

export function acreageWorldLayout(acres) {
  return Array.from({ length: acres }, (_, acre) => ({
    acre: acre + 1,
    acres: 1,
    cells: 48,
    bounds: fieldBounds(acre),
    center: {
      x: -14 + acre % 3 * 15,
      z: 9 + Math.floor(acre / 3) * 20,
    },
  }));
}

import * as THREE from '../../vendor/three.module.min.js';
import { material, box, label } from './sky.js';
