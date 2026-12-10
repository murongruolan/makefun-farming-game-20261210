import * as THREE from '../../vendor/three.module.min.js';
import { box, material, label, batchBoxes } from './sky.js';
import { acreCenter, FIELD } from '../core/catalog.js';

export function createAcreTerrain(scene, state) {
  const root = new THREE.Group(); scene.add(root);
  const grass = material(0x8faf54), soil = material(0x67422a);
  box(root, 1800, 2, 1800, grass, 0, -1.2, 0);
  const paths = material(0xcfbb83), fields = [];
  for (let row = 0; row < 4; row++) box(root, 230, .07, 10, paths, 0, .025, 16 + row * 88);
  for (let col = 0; col < 4; col++) box(root, 10, .07, 318, paths, -99 + col * 66, .025, 126);
  for (let acre = 0; acre < 9; acre++) {
    const group = new THREE.Group(), { x, z } = acreCenter(acre);
    root.add(group); fields.push(group);
    box(group, FIELD.width, .2, FIELD.depth, soil, x, .04, z);
    for (const side of [-1, 1]) {
      box(group, .5, .22, 78, 0xb59a63, x + side * 28.3, .1, z);
      box(group, .65, .05, 78, material(0x73b4be, { roughness: .25 }), x + side * 29, .04, z);
    }
    for (let row = 0; row < 16; row++) box(group, 55, .13, .2, 0x9a7245, x, .17, z - 36.8 + row * FIELD.pitch);
    label(group, 'ACRE ' + (acre + 1), x, .9, z + 39, 4.2);
  }
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, .08, 4.4), material(0xffffff, { roughness: .65 }), state.cells.length);
  tiles.receiveShadow = true; root.add(tiles);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  function sync() {
    tiles.material.roughness = ['Rain', 'Storm'].includes(state.weather) ? .18 : .65;
    fields.forEach((f, i) => { f.visible = i < state.acres; });
    for (const cell of state.cells) {
      dummy.position.set(cell.x, cell.unlocked ? .18 : -8, cell.z); dummy.updateMatrix();
      tiles.setMatrixAt(cell.id, dummy.matrix);
      color.setHex(cell.moisture > .45 ? 0x493325 : 0x795032);
      if (cell.fertility) color.lerp(new THREE.Color(0xa78c3f), .25);
      tiles.setColorAt(cell.id, color);
    }
    tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true;
  }
  batchBoxes(root); sync();
  return { root, grass, fields, sync };
}
