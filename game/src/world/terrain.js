import * as THREE from '../../vendor/three.module.min.js';
import { box, material, label } from './sky.js';
import { acreCenter } from '../core/catalog.js';

export function createAcreTerrain(scene, state) {
  const root = new THREE.Group(); scene.add(root);
  const grass = material(0x8faf54), soil = material(0x67422a);
  box(root, 900, 2, 900, grass, 0, -1.2, 0);
  const paths = material(0xcfbb83), fields = [];
  for (let row = 0; row < 4; row++) box(root, 146, .07, 7, paths, -4, .025, -3 + row * 38);
  for (let col = 0; col < 4; col++) box(root, 5.8, .07, 130, paths, -42 + col * 28.5, .025, 40);
  for (let acre = 0; acre < 9; acre++) {
    const group = new THREE.Group(), { x, z } = acreCenter(acre);
    root.add(group); fields.push(group);
    box(group, 24.3, .2, 32.3, soil, x, .04, z);
    for (const side of [-1, 1]) {
      box(group, .5, .22, 33, 0xb59a63, x + side * 12.7, .1, z);
      box(group, .65, .05, 33, material(0x73b4be, { roughness: .25 }), x + side * 13.3, .04, z);
    }
    for (let row = 0; row < 8; row++) box(group, 23.5, .13, .2, 0x9a7245, x, .17, z - 14.4 + row * 3.8);
    label(group, 'ACRE ' + (acre + 1), x, .9, z + 16.5, 4.2);
  }
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(3.55, .08, 3.55), material(0xffffff, { roughness: .65 }), state.cells.length);
  tiles.receiveShadow = true; root.add(tiles);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  function sync() {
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
  sync();
  return { root, grass, fields, sync };
}
