export function createFieldEffects(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const aim = new THREE.Group();
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc736, depthTest: false, depthWrite: false, toneMapped: false });
  for (const side of [-1, 1]) {
    box(aim, 1.94, 0.065, 0.11, gold, 0, 0, side * 0.96);
    box(aim, 0.11, 0.065, 1.94, gold, side * 0.96, 0, 0);
    for (const other of [-1, 1]) {
      box(aim, 0.08, 0.34, 0.08, gold, side * 0.96, 0.17, other * 0.96);
    }
  }
  root.add(aim);
  aim.traverse((object) => {
    object.renderOrder = 10;
  });
  const count = 900;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), material(0xe1bc65), count);
  mesh.frustumCulled = false;
  root.add(mesh);
  const particles = Array.from({ length: count }, () => ({
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 1,
    size: 1,
    color: 0xe1bc65,
  }));
  const dummy = new THREE.Object3D();
  let cursor = 0;
  let emitted = 0;
  function emit(x, y, z, type = 'harvest', amount = 20) {
    for (let index = 0; index < amount; index += 1) {
      const particle = particles[cursor];
      cursor = (cursor + 1) % count;
      const angle = (index * 2.39996 + emitted) % (Math.PI * 2);
      const speed = 0.8 + index % 7 * 0.35;
      particle.x = x;
      particle.y = y;
      particle.z = z;
      particle.vx = Math.sin(angle) * speed;
      particle.vz = Math.cos(angle) * speed;
      particle.vy = 1.7 + index % 5 * 0.6;
      particle.life = 0.5 + index % 8 * 0.1;
      particle.maxLife = particle.life;
      particle.size = type === 'water' ? 0.65 : 0.9 + index % 3 * 0.4;
      particle.color = type === 'water' ? 0x8ad4e5 : type === 'soil' ? 0x89603a : type === 'fertilize' ? 0xffdc76 : 0xf1c766;
    }
    emitted += 1;
  }
  function update(delta, state) {
    const cell = state.cells[state.aim];
    aim.visible = Boolean(cell) && !state.driving;
    if (cell) {
      aim.position.set(cell.x, 0.25, cell.z);
      aim.scale.setScalar(1 + Math.sin(state.totalTime * 5) * 0.018);
    }
    for (let index = 0; index < count; index += 1) {
      const particle = particles[index];
      if (particle.life > 0) {
        particle.life -= delta;
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.z += particle.vz * delta;
        particle.vy -= 6 * delta;
        dummy.position.set(particle.x, particle.y, particle.z);
        dummy.rotation.set(particle.life * 3, particle.x, particle.z);
        dummy.scale.setScalar(particle.size * Math.max(0, particle.life / particle.maxLife));
      } else {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, new THREE.Color(particle.color));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { root, aim, emit, update, particles };
}

export function effectForTool(tool) {
  return ['soil', 'soil', 'water', 'fertilize', 'harvest', 'soil'][tool];
}

export function celebrateHarvest(effects, result) {
  if (!result.ok) return;
  effects.emit(result.x, 1.1, result.z, 'harvest', 32);
}

export function sprinkleBoom(effects, vehicle, width) {
  for (let row = 0; row < width; row += 1) {
    const offset = (row - (width - 1) / 2) * 2;
    effects.emit(
      vehicle.x + Math.cos(vehicle.yaw) * offset,
      1.8,
      vehicle.z - Math.sin(vehicle.yaw) * offset,
      'water',
      2,
    );
  }
}

export function activeParticleCount(effects) {
  return effects.particles.filter((particle) => particle.life > 0).length;
}

export function particlePoolUsage(effects) {
  const active = activeParticleCount(effects);
  return {
    active,
    capacity: effects.particles.length,
    fraction: active / effects.particles.length,
  };
}

import * as THREE from '../../vendor/three.module.min.js';
import { material, box } from './sky.js';
