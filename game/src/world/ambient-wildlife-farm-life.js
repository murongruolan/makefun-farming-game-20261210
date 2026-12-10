export function createAmbientWildlifeFarmLife(scene, state, buildings) {
  const root = new THREE.Group();
  root.name = 'Butterflies Birds and Hearth Smoke';
  scene.add(root);
  const butterflies = [];
  const flowers = new THREE.Group();
  root.add(flowers);
  const flowerColors = [0xe9b855, 0xe2a2a0, 0xf3e3a6];
  for (let index = 0; index < 65; index += 1) {
    const x = index < 30 ? -35 + Math.sin(index * 2.7) : 34 + Math.sin(index * 2.7) * 1.3;
    const z = index < 30 ? -11 + index * 0.65 : -15 + (index - 30) * 0.95;
    const stem = cylinder(flowers, 0.025, 0.3, 0x73934e, x, 0.15, z, 4);
    stem.castShadow = false;
    const blossom = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), material(flowerColors[index % 3]));
    blossom.position.set(x, 0.35, z);
    flowers.add(blossom);
  }
  for (let index = 0; index < 16; index += 1) {
    const butterfly = new THREE.Group();
    const wings = [];
    const wingMaterial = new THREE.MeshBasicMaterial({ color: [0xeab45b, 0xf4e6bd, 0xcca2ad][index % 3], side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.CircleGeometry(0.13, 5), wingMaterial);
      wing.position.x = side * 0.1;
      butterfly.add(wing);
      wings.push(wing);
    }
    cylinder(butterfly, 0.018, 0.2, 0x61553a).rotation.x = Math.PI / 2;
    butterfly.userData = { wings, side: index < 8 ? -1 : 1 };
    root.add(butterfly);
    butterflies.push(butterfly);
  }
  const birds = [];
  const birdMaterial = material(0x546357);
  for (let index = 0; index < 9; index += 1) {
    const bird = new THREE.Group();
    const wings = [];
    for (const side of [-1, 1]) {
      const wing = box(bird, 0.7, 0.035, 0.2, birdMaterial, side * 0.35, 0, 0);
      wing.castShadow = false;
      wings.push(wing);
    }
    bird.userData.wings = wings;
    root.add(bird);
    birds.push(bird);
  }
  const chimney = box(root, 0.65, 2.1, 0.65, 0xb79470, -17.2, 8.3, -17.8);
  const smokeMaterial = new THREE.MeshBasicMaterial({ color: 0xf4edd9, transparent: true, opacity: 0.2, depthWrite: false });
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.35, 1), smokeMaterial, 28);
  smoke.frustumCulled = false;
  root.add(smoke);
  const dummy = new THREE.Object3D();
  const pollen = createDriftingPollen(root);
  const bales = [];
  for (let index = 0; index < 5; index += 1) {
    const bale = cylinder(root, 0.8, 1.4, 0xd8b85e, 42 + index % 2 * 1.6, 0.8 + Math.floor(index / 4) * 1.4, 4 + Math.floor(index / 2) * 1.6);
    bale.rotation.z = Math.PI / 2;
    bales.push(bale);
  }
  let enabled = true;
  function update(time) {
    const winter = state.season === 3;
    flowers.visible = !winter;
    butterflies.forEach((butterfly, index) => {
      butterfly.visible = enabled && !winter && state.weather !== 'Rain';
      const side = butterfly.userData.side;
      butterfly.position.set(side * 34 + Math.sin(time * 0.7 + index * 2) * 1.7, 0.9 + Math.sin(time * 1.3 + index) * 0.35, -10 + index % 8 * 3 + Math.cos(time * 0.45 + index));
      butterfly.rotation.y = time * 0.7 + index;
      butterfly.userData.wings.forEach((wing, wingIndex) => {
        wing.rotation.y = Math.sin(time * 17 + index) * 0.8 * (wingIndex ? -1 : 1);
      });
    });
    birds.forEach((bird, index) => {
      const phase = time * 0.07 + index * 0.08;
      bird.position.set(Math.sin(phase) * 58 - 25, 22 + index % 3 * 1.3, -43 + Math.cos(phase) * 12 + index);
      bird.rotation.y = phase + Math.PI / 2;
      bird.userData.wings.forEach((wing, wingIndex) => {
        wing.rotation.z = Math.sin(time * 4 + index) * 0.35 * (wingIndex ? -1 : 1);
      });
    });
    for (let index = 0; index < smoke.count; index += 1) {
      const age = (time * 0.22 + index / smoke.count) % 1;
      dummy.position.set(chimney.position.x + age * 2.3, 9.4 + age * 4.5, chimney.position.z + Math.sin(age * 3 + index) * age * 0.7);
      dummy.scale.setScalar((0.5 + age * 2.5) * (1 - age));
      dummy.rotation.set(age, index, age * 2);
      dummy.updateMatrix();
      smoke.setMatrixAt(index, dummy.matrix);
    }
    smoke.instanceMatrix.needsUpdate = true;
    smoke.visible = enabled;
    updateDriftingPollen(pollen, time, state);
    buildings.windmill.rotation.z = -time * windmillSpeed(state);
  }
  return {
    root, butterflies, birds, smoke, update,
    setEnabled(value) { enabled = Boolean(value); root.visible = enabled; },
    diagnostics() {
      return { butterflies: butterflies.length, birds: birds.length, smoke: smoke.count, synthesized: true };
    },
  };
}

export function windmillSpeed(state) {
  if (state.weather === 'Rain') return 0.55;
  if (state.weather === 'Snow') return 0.28;
  return 0.38;
}

export function farmLifeMix(state) {
  return {
    butterflies: state.season !== 3 && state.weather !== 'Rain',
    birds: state.minute < 1080,
    smoke: state.season === 3 ? 1 : 0.5,
    windmill: windmillSpeed(state),
  };
}

function createDriftingPollen(parent) {
  const positions = new Float32Array(120 * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xffe6ae,
    size: 0.065,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  }));
  points.frustumCulled = false;
  parent.add(points);
  return points;
}

function updateDriftingPollen(points, time, state) {
  points.visible = state.season !== 3 && state.weather !== 'Rain';
  const attribute = points.geometry.attributes.position;
  const values = attribute.array;
  for (let index = 0; index < 120; index += 1) {
    values[index * 3] = Math.sin(index * 12.9) * 37 + Math.sin(time * 0.2 + index) * 2;
    values[index * 3 + 1] = 0.5 + (index * 0.37 + time * 0.06) % 5;
    values[index * 3 + 2] = Math.cos(index * 7.1) * 25 - 4;
  }
  attribute.needsUpdate = true;
}

import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, material } from './sky.js';
