export function createFarmerCamera(scene, camera, state) {
  const farmer = createBlockFarmer();
  farmer.scale.setScalar(1.35);
  scene.add(farmer);
  const heldTool = buildHandTool(state.tool);
  heldTool.scale.setScalar(2.2);
  heldTool.position.set(0, -0.5, 0.1);
  farmer.userData.rightArm.add(heldTool);
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 4, 3), new THREE.MeshBasicMaterial({ color: 0x48baf6 }), 36);
  spray.name = 'Watering Can Droplet Stream';
  spray.frustumCulled = false;
  scene.add(spray);
  const droplet = new THREE.Object3D(), spout = new THREE.Vector3();
  let toolIndex = state.tool;
  const desired = new THREE.Vector3();
  const target = new THREE.Vector3();
  let initialized = false;
  function update(delta) {
    farmer.visible = !state.driving && !state.firstPerson;
    farmer.position.set(state.player.x, 0.2, state.player.z);
    farmer.rotation.y = Math.PI - state.player.yaw;
    const arc = Math.sin(state.player.swing * Math.PI);
    farmer.userData.rightArm.rotation.x = -0.5 - arc * 1.6;
    farmer.userData.leftArm.rotation.x = -0.3 - arc * 0.4;
    farmer.userData.legs.forEach((leg, index) => {
      leg.rotation.x = Math.sin(state.player.stride * 1.7 + index * Math.PI) * 0.22;
    });
    if (toolIndex !== state.tool) {
      farmer.userData.rightArm.remove(heldTool);
      const next = buildHandTool(state.tool);
      heldTool.clear();
      while (next.children.length) heldTool.add(next.children[0]);
      farmer.userData.rightArm.add(heldTool);
      toolIndex = state.tool;
    }
    spray.visible = farmer.visible && state.tool === 2 && state.player.swing > 0 && state.aim >= 0;
    if (spray.visible) {
      farmer.updateMatrixWorld(true);
      spout.set(0.4, 0.3, 0).applyMatrix4(heldTool.matrixWorld);
      const cell = state.cells[state.aim];
      for (let index = 0; index < 36; index += 1) {
        const t = (index / 36 + state.totalTime * 1.4) % 1;
        const spread = t * 0.65;
        droplet.position.set(
          spout.x + (cell.x - spout.x) * t + Math.sin(index * 2.4) * spread,
          spout.y * (1 - t) + 0.3 * t + Math.sin(t * Math.PI) * 0.25,
          spout.z + (cell.z - spout.z) * t + Math.cos(index * 2.4) * spread,
        );
        droplet.scale.set(1, 1.7, 1); droplet.updateMatrix();
        spray.setMatrixAt(index, droplet.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;
    }
    if (state.screenshot === 'cover' || state.screenshot === 'ledger' || state.screenshot === 'market' || !state.started) {
      overviewCamera(state, desired, target);
    } else if (state.driving) {
      drivingCamera(state, desired, target);
    } else if (state.firstPerson) {
      walkingEye(state, desired, target);
    } else {
      const yaw = state.player.yaw;
      desired.set(state.player.x - Math.sin(yaw) * 10.5, 8.8, state.player.z + Math.cos(yaw) * 10.5);
      target.set(state.player.x + Math.sin(yaw) * 3, 0.8, state.player.z - Math.cos(yaw) * 3);
    }
    const instant = !initialized || state.firstPerson || state.screenshot;
    const blend = instant ? 1 : 1 - Math.exp(-5 * delta);
    camera.position.lerp(desired, blend);
    camera.lookAt(target);
    initialized = true;
  }
  return {
    farmer,
    update,
    snap() {
      initialized = false;
      update(1 / 60);
    },
  };
}

export function overviewCamera(state, position, target) {
  if (state.screenshot === 'market') {
    position.set(30, 22, 38);
    target.set(8, 1, -4);
    return;
  }
  if (state.screenshot === 'ledger') {
    position.set(30, 22, 38);
    target.set(8, 1, -4);
    return;
  }
  position.set(29, 23, 40);
  target.set(-6, 1, -2);
}

export function drivingCamera(state, position, target) {
  const vehicle = state.vehicle;
  if (state.firstPerson) {
    const eye = cabEyePosition(state);
    const look = cabLookTarget(state);
    position.set(eye.x, eye.y, eye.z);
    target.set(look.x, look.y, look.z);
    return;
  }
  if (state.screenshot === 'cab') {
    position.set(vehicle.x + 11, 12, vehicle.z - 23);
    target.set(vehicle.x, 1.5, vehicle.z - 0.7);
    return;
  }
  const distance = state.vehicleTier === 2 ? 19 : 13;
  const orbit = state.screenshot === 'cab' ? 0.65 : state.player.yaw;
  position.set(
    vehicle.x - Math.sin(vehicle.yaw + orbit) * distance,
    state.vehicleTier === 2 ? 11 : 8,
    vehicle.z + Math.cos(vehicle.yaw + orbit) * distance,
  );
  target.set(vehicle.x + Math.sin(vehicle.yaw) * 3, 1.4, vehicle.z - Math.cos(vehicle.yaw) * 3);
}

export function walkingEye(state, position, target) {
  const player = state.player;
  position.set(player.x, 2.15, player.z);
  const horizontal = Math.cos(player.pitch);
  target.set(
    player.x + Math.sin(player.yaw) * horizontal * 10,
    2.15 + Math.sin(player.pitch) * 10,
    player.z - Math.cos(player.yaw) * horizontal * 10,
  );
}

export function toggleCamera(state) {
  state.firstPerson = !state.firstPerson;
  return state.firstPerson ? 'FIRST PERSON' : 'THIRD PERSON';
}

export function cameraViewName(state) {
  if (state.driving) {
    return state.firstPerson ? 'PANORAMIC CAB' : 'MACHINE CHASE';
  }
  return state.firstPerson ? 'WALKING FIRST PERSON' : 'FARMER THIRD PERSON';
}

export function cameraNearClip(state) {
  return state.firstPerson ? 0.08 : 0.15;
}

export function farmerSwingArc(state) {
  const progress = Math.max(0, Math.min(1, state.player.swing));
  return {
    rotation: Math.sin(progress * Math.PI) * 1.6,
    active: progress > 0,
  };
}

import * as THREE from '../../vendor/three.module.min.js';
import { createBlockFarmer } from '../world/store.js';
import { buildHandTool } from './hands.js';
import { cabEyePosition, cabLookTarget } from './cab.js';
