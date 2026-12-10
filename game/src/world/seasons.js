export function createSeasonalScenery(scene, world, terrain, state) {
  const root = new THREE.Group();
  scene.add(root);
  const foliage = material(0x67964b);
  const trunks = material(0x78603d);
  const positions = [
    [-34, -24], [-24, -30], [-7, -31], [5, -32],
    [29, -25], [35, -15], [37, -3], [-36, 9],
    [-38, 22], [35, 24], [32, 33], [-30, 33],
    [-39, -7], [11, -30], [39, 8], [-14, -33],
  ];
  const trees = [];
  const flowerMaterial = material(0xe9c88e);
  const flowers = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.095), flowerMaterial, 110);
  const flowerDummy = new THREE.Object3D();
  for (let index = 0; index < 110; index += 1) {
    const x = -35 + Math.sin(index * 9.7) * 1.5;
    const z = -18 + index * 0.36;
    flowerDummy.position.set(x, 0.21, z);
    flowerDummy.updateMatrix();
    flowers.setMatrixAt(index, flowerDummy.matrix);
  }
  root.add(flowers);
  positions.forEach(([x, z], index) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    cylinder(tree, 0.3, 4.4, trunks, 0, 2.2, 0, 7);
    for (let branch = 0; branch < 3; branch += 1) {
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + branch * 0.15, 1), foliage);
      crown.position.set(Math.sin(branch * 2.1) * 1.1, 4.4 + branch * 0.8, Math.cos(branch * 2.1) * 0.8);
      crown.scale.set(1, 1.05, 0.9);
      crown.castShadow = true;
      tree.add(crown);
    }
    tree.scale.setScalar(0.8 + index % 4 * 0.12);
    root.add(tree);
    trees.push(tree);
  });
  const rainCount = 850;
  const positionsArray = new Float32Array(rainCount * 3);
  for (let index = 0; index < rainCount; index += 1) {
    positionsArray[index * 3] = Math.sin(index * 71.7) * 43;
    positionsArray[index * 3 + 1] = index % 28;
    positionsArray[index * 3 + 2] = Math.cos(index * 32.9) * 40;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positionsArray, 3));
  const particles = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xc7e8ee,
    size: 0.09,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  }));
  particles.visible = false;
  scene.add(particles);
  let signature = '';
  function sync() {
    const next = state.season + state.weather;
    if (next === signature) return;
    signature = next;
    flowers.visible = state.season !== 3;
    flowerMaterial.color.setHex(state.season === 2 ? 0xcd8b48 : 0xe9c88e);
    const palette = weatherPalette(state);
    terrain.grass.color.setHex(palette.grass);
    foliage.color.setHex(palette.leaves);
    world.scene.background.setHex(palette.sky);
    world.scene.fog.color.setHex(palette.fog);
    world.sky.material.uniforms.zenith.value.setHex(palette.sky);
    world.sky.material.uniforms.horizon.value.setHex(palette.fog);
    world.sun.color.setHex(palette.sun);
    world.sun.intensity = palette.intensity;
    world.sun.userData.intensity = palette.intensity;
    particles.visible = ['Rain', 'Snow'].includes(state.weather);
    particles.material.size = state.weather === 'Snow' ? 0.17 : 0.08;
    particles.material.color.setHex(state.weather === 'Snow' ? 0xffffff : 0xc7e8ee);
  }
  function update(time, delta) {
    sync();
    trees.forEach((tree, index) => {
      tree.rotation.z = Math.sin(time * 0.55 + index) * 0.012;
    });
    if (!particles.visible) return;
    const values = geometry.attributes.position.array;
    const fall = state.weather === 'Snow' ? 1.5 : 14;
    for (let index = 0; index < rainCount; index += 1) {
      values[index * 3 + 1] -= delta * fall;
      if (values[index * 3 + 1] < 0) values[index * 3 + 1] = 28;
      values[index * 3] += Math.sin(time + index) * delta * 0.3;
    }
    geometry.attributes.position.needsUpdate = true;
  }
  sync();
  return { root, trees, particles, foliage, update, sync };
}

export function seasonalFieldNote(state) {
  const notes = [
    'Plant roots early. Rain saves labor.',
    'Sweet corn thrives in long summer days.',
    'Grain premiums reward a patient harvest.',
    'Turnips and livestock keep cash flowing.',
  ];
  return notes[state.season];
}

export function seasonAtmosphere(state) {
  return {
    snow: state.season === 3,
    autumn: state.season === 2,
    rain: state.weather === 'Rain',
    dusk: state.weather === 'Golden Dusk',
  };
}

export function treeSeasonColor(season) {
  return [0x67964b, 0x538043, 0xcc7138, 0xb2bba1][season % 4];
}

import * as THREE from '../../vendor/three.module.min.js';
import { material, cylinder } from './sky.js';
import { weatherPalette } from '../simulation/weather.js';
