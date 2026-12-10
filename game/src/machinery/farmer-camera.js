import * as THREE from '../../vendor/three.module.min.js';
import { createBlockFarmer } from '../world/store.js';
import { buildHandTool } from './hands.js';
import { cabEyePosition } from './cab.js';
import { clamp } from '../core/loop.js';

export function createFarmerCamera(scene, camera, state) {
  const farmer = createBlockFarmer(); farmer.scale.setScalar(1.35); scene.add(farmer);
  const held = new THREE.Group(); held.position.set(0, -.5, .1); held.scale.setScalar(2.2);
  farmer.userData.rightArm.add(held);
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 4, 3), new THREE.MeshBasicMaterial({ color: 0x42bfff }), 44);
  spray.name = 'Watering Can Droplet Stream'; spray.frustumCulled = false; scene.add(spray);
  const dummy = new THREE.Object3D(), spout = new THREE.Vector3();
  const position = new THREE.Vector3(), target = new THREE.Vector3();
  let tool = -1, initialized = false;
  function update(delta) {
    const p = state.player;
    farmer.visible = !state.driving && !state.firstPerson;
    farmer.position.set(p.x, .2, p.z); farmer.rotation.y = Math.PI - p.yaw;
    farmer.userData.rightArm.rotation.x = -.5 - Math.sin(p.swing * Math.PI) * 1.6;
    farmer.userData.leftArm.rotation.x = -.3;
    farmer.userData.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(p.stride * 1.7 + i * Math.PI) * .22; });
    if (tool !== state.tool) { held.clear(); held.add(buildHandTool(state.tool)); tool = state.tool; }
    spray.visible = farmer.visible && state.tool === 2 && p.swing > 0 && state.aim >= 0;
    if (spray.visible) {
      farmer.updateMatrixWorld(true); spout.set(.4, .3, 0).applyMatrix4(held.matrixWorld);
      const cell = state.cells[state.aim];
      for (let i = 0; i < 44; i++) {
        const t = (i / 44 + state.totalTime * 1.4) % 1;
        dummy.position.set(spout.x + (cell.x - spout.x) * t + Math.sin(i * 2.4) * t * .6,
          spout.y * (1 - t) + .3 * t + Math.sin(t * Math.PI) * .4,
          spout.z + (cell.z - spout.z) * t + Math.cos(i * 2.4) * t * .6);
        dummy.scale.set(1, 1.8, 1); dummy.updateMatrix(); spray.setMatrixAt(i, dummy.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;
    }
    cameraPose(state, position, target);
    const blend = !initialized || state.screenshot ? 1 : 1 - Math.exp(-18 * delta);
    camera.position.lerp(position, blend);
    camera.position.y = Math.max(.8, camera.position.y);
    camera.lookAt(target); camera.updateMatrixWorld(true); initialized = true;
  }
  return { farmer, spray, update, snap() { initialized = false; update(1 / 60); } };
}

export function cameraPose(state, position, target) {
  const p = state.player, v = state.vehicle;
  if (state.screenshot || !state.started) {
    if (state.screenshot === 'cab') {
      position.set(v.x + 21, 15, v.z + 30); target.set(v.x, 2, v.z - 3);
    } else if (['market', 'ledger'].includes(state.screenshot)) {
      position.set(50, 39, 65); target.set(-5, 1, -6);
    } else { position.set(39, 28, 70); target.set(-7, 3, -7); }
    return;
  }
  const yaw = p.yaw + (state.driving ? v.yaw : 0), actor = state.driving ? v : p;
  if (state.firstPerson) {
    const eye = state.driving ? cabEyePosition(state) : { x: p.x, y: 2.15, z: p.z };
    const pitch = clamp(p.pitch, -55 * Math.PI / 180, 65 * Math.PI / 180);
    position.set(eye.x, eye.y, eye.z);
    target.set(eye.x + Math.sin(yaw) * Math.cos(pitch) * 10, eye.y + Math.sin(pitch) * 10, eye.z - Math.cos(yaw) * Math.cos(pitch) * 10);
  } else {
    const angle = clamp(p.orbitPitch, 14 * Math.PI / 180, 62 * Math.PI / 180);
    const radius = state.driving ? (state.vehicleTier === 2 ? 27 : 19) : 16;
    target.set(actor.x, state.driving ? 2 : 1.3, actor.z);
    position.set(actor.x - Math.sin(yaw) * Math.cos(angle) * radius, Math.max(.8, target.y + Math.sin(angle) * radius), actor.z + Math.cos(yaw) * Math.cos(angle) * radius);
  }
}

export function toggleCamera(state) {
  state.firstPerson = !state.firstPerson;
  return state.firstPerson ? 'FIRST PERSON' : 'THIRD PERSON';
}
