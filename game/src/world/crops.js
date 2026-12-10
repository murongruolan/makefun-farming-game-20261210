import * as THREE from '../../vendor/three.module.min.js';
import { material } from './sky.js';
import { cropStage } from '../core/catalog.js';

export function createCropGeometryLibrary(scene, state) {
  const root = new THREE.Group(), batches = new Map(), dummy = new THREE.Object3D();
  const wind = { value: 0 };
  let cell;
  scene.add(root);
  const leaf = new THREE.SphereGeometry(1, 4, 2), fruit = new THREE.IcosahedronGeometry(1);
  const stem = new THREE.CylinderGeometry(.045, .06, 1, 4);
  const types = [
    ['stem', stem, 0x638f35, 20], ['goldStem', stem, 0xdb9f25, 20],
    ['leaf', leaf, 0x4e9138, 40], ['sprout', leaf, 0x9ed945, 30],
    ['ear', fruit, 0xffcf4c, 60], ['flower', fruit, 0xffe1a2, 24],
    ['pumpkin', new THREE.SphereGeometry(1, 8, 4), 0xf18a24, 6],
    ['rib', leaf, 0xe4721c, 36], ['berry', fruit, 0xe84738, 18],
    ['turnip', fruit, 0xead3cd, 6], ['nutrient', fruit, 0xffda70, 19],
  ];
  for (const [name, geometry, color, perCell] of types) {
    const mesh = new THREE.InstancedMesh(geometry, material(color), state.cells.length * perCell);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.material.onBeforeCompile = shader => {
      shader.uniforms.farmWindTime = wind;
      shader.vertexShader = 'uniform float farmWindTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float phase = instanceMatrix[3].x * .4 + instanceMatrix[3].z * .21;
        transformed.x += sin(farmWindTime * 1.9 + phase) * .04 * max(position.y, 0.0);
      `);
    };
    mesh.material.customProgramCacheKey = () => 'crop-wind-41';
    batches.set(name, mesh); root.add(mesh);
  }
  function put(name, x, y, z, sx, sy, sz, angle = 0, tilt = 0) {
    const mesh = batches.get(name);
    if (mesh.count === mesh.instanceMatrix.count) throw Error('Crop capacity: ' + name);
    dummy.position.set(cell.x + x, y + .2, cell.z + z);
    dummy.scale.set(sx, sy, sz); dummy.rotation.set(tilt, angle, 0); dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count++, dummy.matrix);
  }
  function wheat(stage) {
    const ripe = stage === 3, h = stage === 1 ? .35 : ripe ? 2 : 1.2;
    for (let i = 0; i < 20; i++) {
      const x = (i % 4 - 1.5) * 1.05, z = (Math.floor(i / 4) - 2) * .88;
      put(ripe ? 'goldStem' : 'stem', x, h / 2, z, 1.3, h, 1.3);
      if (stage === 1) put('sprout', x, .25, z, .28, .35, .12, i, .5);
      else {
        put(ripe ? 'ear' : 'sprout', x, h, z, .25, .43, .23, i);
        for (const side of [-1, 1]) put(ripe ? 'ear' : 'leaf', x + side * .2, h * .7, z, .16, .45, .14, i, side * .6);
      }
    }
  }
  function corn(stage) {
    const h = stage === 1 ? .5 : stage === 2 ? 2.7 : 3.3;
    for (let i = 0; i < 6; i++) {
      const x = (i % 2 - .5) * 2.1, z = (Math.floor(i / 2) - 1) * 1.4;
      put('stem', x, h / 2, z, 2, h, 2);
      for (let j = 0; j < 5; j++) {
        const side = j % 2 ? -1 : 1;
        put(stage === 1 ? 'sprout' : 'leaf', x + side * .35, .25 + j * h * .16, z, stage === 1 ? .4 : .95, .16, .38, j * 1.6, side * .4);
      }
      if (stage > 1) {
        put('ear', x + .3, h * .7, z, .3, .6, .28, 0, -.2);
        for (let j = 0; j < 4; j++) put('flower', x + (j - 1.5) * .13, h + j % 2 * .14, z, .13, .24, .13);
      }
    }
  }
  function orchard(stage) {
    for (let i = 0; i < 6; i++) {
      const x = (i % 2 - .5) * 2, z = (Math.floor(i / 2) - 1) * 1.4;
      const scale = stage === 1 ? .4 : .95;
      put(stage === 1 ? 'sprout' : 'leaf', x, .15, z, scale, .28, scale, i);
      if (stage === 2) put('flower', x, .55, z, .2, .15, .2);
      if (stage !== 3) continue;
      const type = cell.crop === 'strawberry' ? 'berry' : cell.crop;
      const size = type === 'pumpkin' ? .8 : .42;
      put(type, x, size * .7, z, size, size * .85, size);
      put('stem', x, size * 1.4, z, 1.8, .3, 1.8);
      if (type === 'pumpkin') for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3;
        put('rib', x + Math.sin(a) * .5, .56, z + Math.cos(a) * .5, .32, .61, .32);
      }
      if (type === 'berry') for (const side of [-1, 1]) {
        put('berry', x + side * .48, .35, z + .22, .33, .39, .33);
        put('nutrient', x + side * .48, .6, z + .3, .04, .04, .04);
      }
    }
  }
  function sync() {
    batches.forEach(mesh => { mesh.count = 0; });
    for (cell of state.cells) {
      if (!cell.unlocked || !cell.crop) continue;
      const stage = cropStage(cell);
      if (cell.crop === 'wheat') wheat(stage);
      else if (cell.crop === 'corn') corn(stage);
      else orchard(stage);
      if (cell.fertility) put('nutrient', 1.9, .3, -1.9, .08, .08, .08);
    }
    batches.forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; });
  }
  sync();
  return { root, batches, sync, update(time) { wind.value = time; } };
}
