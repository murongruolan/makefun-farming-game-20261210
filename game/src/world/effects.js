import * as THREE from '../../vendor/three.module.min.js';
import { randomUnit } from '../core/state.js';
import { aimedCluster } from '../simulation/crops.js';
import { FIELD } from '../core/catalog.js';

export function createFieldEffects(scene, state) {
  const capacity = 480, particles = [], dummy = new THREE.Object3D();
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.1), new THREE.MeshBasicMaterial({ color: 0xffffff }), capacity);
  mesh.frustumCulled = false; scene.add(mesh);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.78, 2, 48), new THREE.MeshBasicMaterial({ color: 0xffd66c, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .3; scene.add(ring);
  const square = new THREE.Mesh(new THREE.RingGeometry(1.77 * Math.SQRT2, 1.83 * Math.SQRT2, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: 0xffdf77, side: THREE.DoubleSide }));
  square.rotation.x = -Math.PI / 2;
  scene.add(square);
  const arc = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.28, 48, 1, 0, Math.PI * 1.15), new THREE.MeshBasicMaterial({ color: 0x8ff7e8, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false }));
  scene.add(arc);
  function emit(x, y, z, type = 0, count = 20) {
    for (let i = 0; i < count; i++) {
      if (particles.length === capacity) particles.shift();
      const a = randomUnit(state) * Math.PI * 2, speed = 1 + randomUnit(state) * 3;
      particles.push({ x, y, z, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, vy: 2 + randomUnit(state) * 3,
        life: .6 + randomUnit(state) * .6, color: [0x9c7044, 0xd6bd75, 0x55c8ff, 0xffd85f, 0xf2bc4b][type % 5] });
    }
  }
  function update(delta) {
    const cell = state.cells[state.aim], target = state.aimObject || cell;
    ring.visible = square.visible = Boolean(target && !state.panel);
    if (target) {
      const cluster = cell && !state.driving ? aimedCluster(state, cell) : [];
      const last = cluster[3], first = cluster[0];
      square.position.set(last ? (last.x + first.x) / 2 : target.x, .34, last ? (last.z + first.z) / 2 : target.z);
      square.scale.setScalar(last ? FIELD.pitch / 1.83 : FIELD.pitch / 3.66);
      ring.position.set(target.x, .32, target.z);
    }
    arc.visible = Boolean(cell && state.player.swing > 0 && !state.driving);
    if (cell) {
      const p = state.player;
      arc.position.set(p.x + Math.sin(p.yaw) * 2, 1.7, p.z - Math.cos(p.yaw) * 2);
      arc.rotation.set(-.65, -p.yaw, p.swing * 2);
      arc.material.color.setHex(state.tool === 2 ? 0x8ff7e8 : 0xffdc73);
    }
    mesh.count = 0;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= delta;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * delta; p.z += p.vz * delta; p.y += p.vy * delta; p.vy -= delta * 8;
      dummy.position.set(p.x, Math.max(.3, p.y), p.z); dummy.scale.setScalar(Math.min(1.6, p.life * 3)); dummy.updateMatrix();
      mesh.setMatrixAt(mesh.count, dummy.matrix); mesh.setColorAt(mesh.count++, new THREE.Color(p.color));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { emit, update, ring, square, arc };
}
