export function createImplementParticlesChaff(scene, state, catalog) {
  const capacity = 1400;
  const root = new THREE.Group();
  root.name = 'Implement Granular Effects';
  scene.add(root);
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.055, 0.055, 0.11), material, capacity);
  mesh.frustumCulled = false;
  root.add(mesh);
  const particles = Array.from({ length: capacity }, () => ({ life: 0, maximum: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, gravity: 3, size: 1 }));
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let cursor = 0;
  let serial = 0;
  let elapsed = 0;
  let previousCargo = state.vehicle.cargo;
  let unloading = 0;
  let lastSwing = state.player.swing;
  let lastHarvest = state.lifetime.harvested;
  function emit(x, y, z, kind, amount = 16, heading = 0) {
    const spec = implementParticleSpec(kind);
    for (let index = 0; index < amount; index += 1) {
      const particle = particles[cursor];
      cursor = (cursor + 1) % capacity;
      const angle = serial * 2.39996 + index * 1.8;
      const spread = 0.3 + index % 7 * 0.22;
      Object.assign(particle, {
        x, y, z,
        vx: Math.sin(angle) * spread + Math.sin(heading) * spec.throw,
        vy: spec.lift + index % 5 * 0.12,
        vz: Math.cos(angle) * spread - Math.cos(heading) * spec.throw,
        life: spec.life + index % 5 * 0.04,
        maximum: spec.life + index % 5 * 0.04,
        gravity: spec.gravity,
        size: spec.size,
        color: spec.color,
      });
    }
    serial += 1;
  }
  function emissionStep(delta) {
    elapsed += delta;
    const cell = state.cells[state.aim];
    if (!state.driving && cell && state.player.swing > lastSwing + 0.1) {
      emit(cell.x, 0.7, cell.z, toolParticleKind(state.tool), 18);
    }
    lastSwing = state.player.swing;
    const harvested = state.lifetime.harvested - lastHarvest;
    lastHarvest = state.lifetime.harvested;
    if (harvested > 0 && state.driving) {
      emit(state.vehicle.x, 2.5, state.vehicle.z + 2, 'chaff', Math.min(80, harvested * 2));
    }
    if (state.vehicle.cargo < previousCargo) unloading = 1.4;
    previousCargo = state.vehicle.cargo;
    unloading = Math.max(0, unloading - delta);
    if (unloading > 0) {
      emit(state.vehicle.x - 2.8, 4.6, state.vehicle.z, 'grain', 10);
    }
    if (!state.driving || !state.working || state.diesel <= 0 || state.panel || elapsed < 0.07) return;
    elapsed %= 0.07;
    const vehicle = state.vehicle;
    const width = catalog.machines[state.vehicleTier].width;
    const kind = ['seed', 'fertilize', 'water', 'chaff'][state.mode];
    for (let row = 0; row < width; row += 1) {
      const offset = (row - (width - 1) / 2) * 1.7;
      const front = state.mode === 3 ? 4.1 : -3;
      const x = vehicle.x + Math.cos(vehicle.yaw) * offset + Math.sin(vehicle.yaw) * front;
      const z = vehicle.z + Math.sin(vehicle.yaw) * offset - Math.cos(vehicle.yaw) * front;
      emit(x, state.mode === 2 ? 2 : 1.1, z, kind, 3, vehicle.yaw);
    }
  }
  function update(delta) {
    emissionStep(delta);
    for (let index = 0; index < capacity; index += 1) {
      const particle = particles[index];
      particle.life = Math.max(0, particle.life - delta);
      if (particle.life > 0) {
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.z += particle.vz * delta;
        particle.vy -= particle.gravity * delta;
        dummy.position.set(particle.x, particle.y, particle.z);
        dummy.rotation.set(particle.life * 4, index, particle.life * 2);
        dummy.scale.setScalar(particle.size * Math.min(1, particle.life * 4));
        color.setHex(particle.color);
      } else {
        dummy.position.set(0, -20, 0);
        dummy.scale.setScalar(0);
        color.setHex(0xffffff);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }
  return {
    root, emit, update,
    diagnostics: () => ({ capacity, active: particles.filter((particle) => particle.life > 0).length, serial, unloading }),
    dispose() { scene.remove(root); mesh.geometry.dispose(); material.dispose(); },
  };
}

export function implementParticleSpec(kind) {
  const specs = {
    soil: {
      color: 0x91623c,
      lift: 2.2, throw: 0.3,
      gravity: 7, life: 0.7, size: 2.2,
    },
    seed: {
      color: 0xc1a262,
      lift: 0.2, throw: 0.6,
      gravity: 4, life: 0.45, size: 0.8,
    },
    fertilize: {
      color: 0xffda83,
      lift: 0.9, throw: 1.2,
      gravity: 0.5, life: 0.85, size: 0.7,
    },
    water: {
      color: 0xa3e1e4,
      lift: -0.3, throw: 0.1,
      gravity: 5, life: 0.65, size: 0.8,
    },
    chaff: {
      color: 0xffd573,
      lift: 2, throw: 1.8,
      gravity: 2.3, life: 1.1, size: 1.2,
    },
    grain: {
      color: 0xe2bc59,
      lift: -0.7, throw: 0,
      gravity: 4, life: 1.1, size: 0.75,
    },
  };
  return specs[kind] || specs.soil;
}

export function toolParticleKind(tool) {
  return ['soil', 'seed', 'water', 'fertilize', 'chaff', 'seed'][tool] || 'soil';
}

export function particleReplaySignature(sequence) {
  return sequence.map((entry) => {
    const spec = implementParticleSpec(entry.kind);
    return [entry.kind, spec.color, entry.amount, entry.x.toFixed(2), entry.z.toFixed(2)].join(':');
  }).join('|');
}

import * as THREE from '../../vendor/three.module.min.js';
