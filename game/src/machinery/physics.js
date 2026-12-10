export function advanceVehicle(state, catalog, controls, delta) {
  if (!state.driving || state.panel || !state.started) {
    state.vehicle.velocity = damp(state.vehicle.velocity, 0, 8, delta);
    return;
  }
  const vehicle = state.vehicle;
  const spec = catalog.machines[state.vehicleTier];
  const throttle = (controls.keys.has('KeyW') ? 1 : 0) - (controls.keys.has('KeyS') ? 1 : 0);
  const steer = (controls.keys.has('KeyA') ? 1 : 0) - (controls.keys.has('KeyD') ? 1 : 0);
  const canRun = state.diesel > 0;
  const target = canRun ? throttle * spec.speed * (state.working ? 0.72 : 1) : 0;
  vehicle.velocity = damp(vehicle.velocity, target, throttle ? 2.8 : 4, delta);
  vehicle.steering = damp(vehicle.steering, steer, 6, delta);
  const direction = vehicle.velocity < -0.2 ? -1 : 1;
  const turnRate = Math.min(1, Math.abs(vehicle.velocity) / 2) * 0.8;
  vehicle.yaw -= vehicle.steering * turnRate * direction * delta;
  const nextX = vehicle.x + Math.sin(vehicle.yaw) * vehicle.velocity * delta;
  const nextZ = vehicle.z - Math.cos(vehicle.yaw) * vehicle.velocity * delta;
  const collision = collisionAt(nextX, nextZ, 2);
  if (!collision) {
    vehicle.x = clamp(nextX, -34, 38);
    vehicle.z = clamp(nextZ, -23, 69);
  } else {
    vehicle.velocity *= -0.08;
  }
  if (canRun && (Math.abs(vehicle.velocity) > 0.1 || state.working)) {
    const load = 0.4 + Math.abs(vehicle.velocity) / spec.speed + (state.working ? 0.8 : 0);
    state.diesel = Math.max(0, state.diesel - spec.burn * load * delta);
  }
  if (state.diesel === 0) state.working = false;
}

export function advanceWalking(state, controls, delta) {
  if (state.driving || state.panel || !state.started) return;
  const player = state.player;
  const forward = (controls.keys.has('KeyW') ? 1 : 0) - (controls.keys.has('KeyS') ? 1 : 0);
  const sideways = (controls.keys.has('KeyD') ? 1 : 0) - (controls.keys.has('KeyA') ? 1 : 0);
  const length = Math.hypot(forward, sideways) || 1;
  const speed = controls.keys.has('ShiftLeft') ? 8 : 4.8;
  const dx = (Math.sin(player.yaw) * forward + Math.cos(player.yaw) * sideways) / length;
  const dz = (-Math.cos(player.yaw) * forward + Math.sin(player.yaw) * sideways) / length;
  const nextX = player.x + dx * speed * delta;
  const nextZ = player.z + dz * speed * delta;
  if (!collisionAt(nextX, player.z, 0.35)) player.x = clamp(nextX, -35, 39);
  if (!collisionAt(player.x, nextZ, 0.35)) player.z = clamp(nextZ, -24, 68);
  player.stride += Math.hypot(dx, dz) * delta * speed;
}

export function toggleDriving(state) {
  if (state.driving) {
    state.driving = false;
    state.working = false;
    state.player.x = state.vehicle.x + Math.cos(state.vehicle.yaw) * 4;
    state.player.z = state.vehicle.z + Math.sin(state.vehicle.yaw) * 4;
    state.player.yaw = state.vehicle.yaw;
    state.player.pitch = -0.35;
    return { ok: true, text: 'On foot / [V] change view' };
  }
  const distance = Math.hypot(state.player.x - state.vehicle.x, state.player.z - state.vehicle.z);
  if (distance > 7) return { ok: false, text: 'Walk closer to your machine [F]' };
  state.driving = true;
  state.working = false;
  state.player.yaw = 0;
  state.player.pitch = 0;
  return { ok: true, text: 'Engine ready / [SPACE] work / [1-4] implements' };
}

export function collisionAt(x, z, radius = 0.3) {
  const buildings = [
    [-20.2, -7.8, -21.7, -12.2],
    [-6.3, -0.7, -20.8, -15.2],
    [13.3, 24.7, -20, -11.8],
  ];
  return buildings.some(([left, right, back, front]) => {
    return x + radius > left && x - radius < right && z + radius > back && z - radius < front;
  });
}

export function machineSpeedMph(state) {
  return Math.abs(state.vehicle.velocity) * 2.237;
}

export function fuelRangeSeconds(state, catalog) {
  const spec = catalog.machines[state.vehicleTier];
  return state.diesel / (spec.burn * (state.working ? 2.2 : 1.4));
}

export function stopMotion(state) {
  state.vehicle.velocity = 0;
  state.vehicle.steering = 0;
  state.working = false;
}

export function vehicleFootprint(state, catalog) {
  return {
    x: state.vehicle.x,
    z: state.vehicle.z,
    yaw: state.vehicle.yaw,
    width: catalog.machines[state.vehicleTier].width * 2,
    length: state.vehicleTier === 2 ? 9 : 7,
  };
}

export function vehicleStoppingDistance(state) {
  const speed = Math.abs(state.vehicle.velocity);
  return speed * speed / 8;
}

export function vehicleOperationStats(state, catalog) {
  const spec = catalog.machines[state.vehicleTier];
  const speed = Math.abs(state.vehicle.velocity);
  return {
    forward: state.vehicle.velocity >= 0,
    speedMph: machineSpeedMph(state),
    speedRatio: speed / spec.speed,
    stoppingDistance: vehicleStoppingDistance(state),
    runTime: fuelRangeSeconds(state, catalog),
    steeringDegrees: state.vehicle.steering * 28,
    fuelLimited: state.diesel <= 0,
    workingRows: spec.width,
  };
}

import { damp, clamp } from '../core/loop.js';
