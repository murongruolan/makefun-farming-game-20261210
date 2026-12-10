export function createCropGeometryLibrary(scene, state) {
  const root = new THREE.Group();
  scene.add(root);
  const batches = new Map();
  const dummy = new THREE.Object3D();
  const capacities = 12000;
  function batch(name, geometry, color) {
    const mesh = new THREE.InstancedMesh(geometry, material(color), capacities);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.count = 0;
    mesh.frustumCulled = false;
    batches.set(name, mesh);
    root.add(mesh);
  }
  batch('stem', new THREE.CylinderGeometry(0.026, 0.035, 1, 4), 0x77954a);
  batch('goldStem', new THREE.CylinderGeometry(0.025, 0.04, 1, 4), 0xd5a43d);
  batch('leaf', new THREE.SphereGeometry(1, 4, 3), 0x639044);
  batch('ear', new THREE.SphereGeometry(1, 5, 3), 0xf1c65f);
  batch('flower', new THREE.SphereGeometry(0.085, 5, 3), 0xffe1a2);
  batch('pumpkin', new THREE.SphereGeometry(1, 9, 6), 0xe4842e);
  batch('berry', new THREE.IcosahedronGeometry(1, 0), 0xd84540);
  batch('turnip', new THREE.SphereGeometry(1, 7, 5), 0xead3cd);
  batch('nutrient', new THREE.OctahedronGeometry(0.045), 0xffda70);
  const windUniforms = [];
  for (const key of ['stem', 'goldStem']) {
    const mesh = batches.get(key);
    mesh.material.onBeforeCompile = (shader) => {
      const uniform = { value: 0 };
      shader.uniforms.farmWindTime = uniform;
      windUniforms.push(uniform);
      shader.vertexShader = 'uniform float farmWindTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          float phase = instanceMatrix[3].x * 0.4 + instanceMatrix[3].z * 0.21;
          float bend = sin(farmWindTime * 1.9 + phase) * 0.055;
          transformed.x += bend * pow(position.y + 0.5, 2.0);
        #endif
      `);
    };
    mesh.material.customProgramCacheKey = () => 'farm-wind-v2';
  }
  function put(name, x, y, z, sx, sy, sz, angle = 0, tilt = 0) {
    const mesh = batches.get(name);
    if (mesh.count >= capacities) return;
    dummy.position.set(x, y, z);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(tilt, angle, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count++, dummy.matrix);
  }
  function buildWheat(cell, stage) {
    const mature = stage === 3;
    const height = stage === 1 ? 0.3 : mature ? 1.48 : 0.92;
    for (let index = 0; index < 16; index += 1) {
      const x = cell.x - 0.68 + index % 4 * 0.44;
      const z = cell.z - 0.68 + Math.floor(index / 4) * 0.44;
      const wobble = Math.sin(cell.id * 3 + index) * 0.08;
      put(mature ? 'goldStem' : 'stem', x, 0.2 + height / 2, z, 1, height, 1, index, wobble);
      if (stage > 1) {
        put('ear', x, height + 0.22, z, 0.105, mature ? 0.29 : 0.15, 0.11, index, 0.15);
        for (let side = -1; side <= 1; side += 2) {
          put(mature ? 'ear' : 'leaf', x + side * 0.12, height * 0.64, z, 0.06, 0.23, 0.05, index, side * 0.6);
        }
      } else {
        put('leaf', x + 0.06, 0.35, z, 0.08, 0.23, 0.045, index, 0.6);
      }
    }
  }
  function buildCorn(cell, stage) {
    const height = stage === 1 ? 0.45 : stage === 2 ? 1.85 : 2.2;
    for (let index = 0; index < 4; index += 1) {
      const x = cell.x + (index % 2 - 0.5) * 0.8;
      const z = cell.z + (Math.floor(index / 2) - 0.5) * 0.8;
      put('stem', x, height / 2 + 0.2, z, 1.6, height, 1.6);
      for (let leaf = 0; leaf < 5; leaf += 1) {
        const side = leaf % 2 ? -1 : 1;
        put('leaf', x + side * 0.23, 0.4 + leaf * height * 0.15, z, 0.42, 0.08, 0.12, leaf * 1.6, side * 0.4);
      }
      if (stage > 1) {
        put('ear', x + 0.15, height * 0.7, z, 0.13, 0.35, 0.13, 0, -0.2);
        for (let flower = 0; flower < 4; flower += 1) {
          put('flower', x + (flower - 1.5) * 0.07, height + 0.15 + flower % 2 * 0.1, z, 1, 1.8, 1);
        }
      }
    }
  }
  function buildFruit(cell, stage) {
    for (let index = 0; index < 4; index += 1) {
      const x = cell.x + (index % 2 - 0.5) * 0.85;
      const z = cell.z + (Math.floor(index / 2) - 0.5) * 0.85;
      const scale = stage === 1 ? 0.2 : 0.45;
      put('leaf', x, 0.3, z, scale, 0.14, scale, index);
      if (stage === 2) put('flower', x, 0.5, z, 1.3, 1, 1.3);
      if (stage === 3) {
        const type = cell.crop === 'strawberry' ? 'berry' : cell.crop;
        const size = type === 'berry' ? 0.2 : type === 'turnip' ? 0.28 : 0.42;
        put(type, x, 0.22 + size * 0.65, z, size, size * 0.8, size);
        put('stem', x, 0.3 + size * 1.2, z, 1, 0.18, 1);
      }
    }
  }
  function sync() {
    batches.forEach((mesh) => { mesh.count = 0; });
    for (const cell of state.cells) {
      if (!cell.unlocked || !cell.crop) continue;
      const stage = cropStage(cell);
      if (cell.crop === 'wheat') buildWheat(cell, stage);
      else if (cell.crop === 'corn') buildCorn(cell, stage);
      else buildFruit(cell, stage);
      if (cell.fertility) {
        put('nutrient', cell.x + 0.65, 0.45, cell.z - 0.7, 1, 1, 1);
      }
    }
    batches.forEach((mesh) => {
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
  sync();
  return {
    root,
    sync,
    diagnostics() {
      return [...batches.entries()].map(([name, mesh]) => ({
        part: name,
        instances: mesh.count,
        capacity: capacities,
      }));
    },
    update(time) {
      root.rotation.z = Math.sin(time * 1.5) * 0.0006;
      windUniforms.forEach((uniform) => { uniform.value = time; });
    },
  };
}

export function cropVisualStageName(stage) {
  return [
    'TILLED SOIL RIDGES',
    'FRESH GREEN SHOOTS',
    'FLOWERING LEAVES AND EARS',
    'GOLDEN GRAIN OR RIPE FRUIT',
  ][stage] || 'EMPTY SOIL';
}

import * as THREE from '../../vendor/three.module.min.js';
import { material } from './sky.js';
import { cropStage } from '../core/catalog.js';
