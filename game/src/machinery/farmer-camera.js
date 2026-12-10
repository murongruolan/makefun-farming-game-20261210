import * as THREE from '../../vendor/three.module.min.js';
import { createBlockFarmer } from '../world/store.js';
import { buildHandTool } from './hands.js';
import { cabEyePosition } from './cab.js';
import { clamp } from '../core/loop.js';

export function createFarmerCamera(scene, camera, state) {
  const farmer = createBlockFarmer(); farmer.scale.setScalar(1.35); scene.add(farmer);
  const { rightArm, leftArm, legs } = farmer.userData;
  const held = new THREE.Group(); held.scale.setScalar(1.25);
  rightArm.add(held);
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 4, 3), new THREE.MeshBasicMaterial({ color: 0x42bfff }), 44);
  spray.name = 'Watering Can Droplet Stream'; spray.frustumCulled = false; scene.add(spray);
  const dummy = new THREE.Object3D(), spout = new THREE.Vector3();
  const position = new THREE.Vector3(), target = new THREE.Vector3();
  let tool = -1, initialized = false;
  function update(delta) {
    const p = state.player;
    farmer.visible = !state.driving && !state.firstPerson;
    farmer.position.set(p.x, .2, p.z); farmer.rotation.y = Math.PI - p.yaw;
    rightArm.rotation.x = -.25 - Math.sin(p.swing * Math.PI) * .65;
    leftArm.rotation.x = -.3;
    legs.forEach((leg, i) => { leg.rotation.x = Math.sin(p.stride * 1.7 + i * Math.PI) * .22; });
    if (tool !== state.tool) { held.clear(); held.add(buildHandTool(state.tool)); tool = state.tool; }
    applyHeldToolPose(held, tool, p.swing);
    spray.visible = farmer.visible && state.tool === 2 && p.swing > 0 && state.aim >= 0;
    if (spray.visible) {
      farmer.updateMatrixWorld(true); spout.set(.415, .317, 0).applyMatrix4(held.children[0].matrixWorld);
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
    camera.position.y = Math.max(.75, camera.position.y);
    camera.lookAt(target); camera.updateMatrixWorld(true); initialized = true;
  }
  return { farmer, spray, update, snap() { initialized = false; update(1 / 60); } };
}

export function cameraPose(state, position, target) {
  const p = state.player, v = state.vehicle;
  if (state.screenshot || !state.started) {
    if (state.screenshot === 'cab') {
      position.set(v.x + 20, 13, v.z + 29); target.set(v.x - 3, 4, v.z - 7);
    } else if (['market', 'ledger'].includes(state.screenshot)) {
      position.set(-32, 22, 74); target.set(26, 3, -5);
    } else { position.set(-15, 9, 66); target.set(-17, -3, 0); }
    return;
  }
  const yaw = p.yaw + (state.driving ? v.yaw : 0), actor = state.driving ? v : p;
  if (state.firstPerson) {
    const eye = state.driving ? cabEyePosition(state) : { x: p.x, y: 2.15, z: p.z };
    const pitch = clamp(p.pitch, -72 * Math.PI / 180, 84 * Math.PI / 180);
    position.set(eye.x, eye.y, eye.z);
    target.set(eye.x + Math.sin(yaw) * Math.cos(pitch) * 10, eye.y + Math.sin(pitch) * 10, eye.z - Math.cos(yaw) * Math.cos(pitch) * 10);
  } else {
    const angle = clamp(p.orbitPitch, -42 * Math.PI / 180, 72 * Math.PI / 180);
    const radius = state.driving ? (state.vehicleTier === 2 ? 32 : 24) : 16;
    const baseY = state.driving ? 3 : 1.8, up = Math.max(0, -angle) / (42 * Math.PI / 180);
    const distance = radius * (1 - up * .72) * Math.cos(Math.max(0, angle));
    position.set(actor.x - Math.sin(yaw) * distance, Math.max(.75, baseY + Math.sin(angle) * radius * .25), actor.z + Math.cos(yaw) * distance);
    if (angle >= 0) position.y = baseY + Math.sin(angle) * radius;
    // Look ahead and up from the shoulder.
    const ahead = radius * up * .65;
    target.set(actor.x + Math.sin(yaw) * ahead, baseY + Math.tan(Math.max(0, -angle)) * (ahead + distance), actor.z - Math.cos(yaw) * ahead);
  }
}

export function toggleCamera(state) {
  state.firstPerson = !state.firstPerson;
  return state.firstPerson ? 'FIRST PERSON' : 'THIRD PERSON';
}

export function applyHeldToolPose(held, tool, swing) {
  held.position.set(-.15, -.56, .12);
  held.rotation.set(tool === 6 ? -Math.PI / 2 : 1.65, Math.PI, 0);
  const model = held.children[0];
  model.position.y = 0;
  if (tool === 1) { held.rotation.set(0, 0, 0); model.position.y = -.28; }
  if (tool === 2 || tool === 5) {
    // Pivot at the bail apex; cancel the arm lift before adding the pour.
    const arc = Math.sin(swing * Math.PI), bail = model.children.at(-1);
    held.position.set(-.12, -.71, .12);
    held.rotation.set(.25 + arc * (tool === 2 ? 1.3 : 1.26), -Math.PI / 2, 0);
    model.position.y = -bail.position.y - bail.geometry.parameters.radius * bail.scale.y;
  }
}
