import { clamp, damp } from '../core/loop.js';
import { SITES } from '../core/catalog.js';

export function advanceVehicle(state, catalog, input, delta) {
  const v = state.vehicle, spec = catalog.machines[state.vehicleTier];
  if (!state.started || state.panel || !state.driving) { v.velocity = damp(v.velocity, 0, 8, delta); return; }
  const throttle = Number(input.keys.has('KeyW')) - Number(input.keys.has('KeyS'));
  const steer = Number(input.keys.has('KeyA')) - Number(input.keys.has('KeyD'));
  const target = state.diesel > 0 ? throttle * spec.speed * (state.working ? .72 : 1) : 0;
  v.velocity = damp(v.velocity, target, throttle ? 2.8 : 4, delta);
  v.steering = damp(v.steering, steer, 6, delta);
  v.yaw -= v.steering * Math.min(1, Math.abs(v.velocity) / 2) * .8 * (v.velocity < -.2 ? -1 : 1) * delta;
  const x = v.x + Math.sin(v.yaw) * v.velocity * delta, z = v.z - Math.cos(v.yaw) * v.velocity * delta;
  if (!collisionAt(x, z, state.vehicleTier === 2 ? 4.25 : 2.5)) { v.x = clamp(x, -160, 160); v.z = clamp(z, -75, 310); }
  else v.velocity *= -.08;
  if (Math.abs(v.velocity) > .1 || state.working) state.diesel = Math.max(0, state.diesel - spec.burn * (.4 + Math.abs(v.velocity) / spec.speed + (state.working ? .8 : 0)) * delta);
  if (!state.diesel) state.working = false;
}

export function advanceWalking(state, input, delta) {
  if (!state.started || state.panel || state.driving) return;
  const p = state.player, forward = Number(input.keys.has('KeyW')) - Number(input.keys.has('KeyS'));
  const side = Number(input.keys.has('KeyD')) - Number(input.keys.has('KeyA'));
  const length = Math.hypot(forward, side) || 1, speed = input.keys.has('ShiftLeft') ? 8 : 4.8;
  const dx = (Math.sin(p.yaw) * forward + Math.cos(p.yaw) * side) / length;
  const dz = (-Math.cos(p.yaw) * forward + Math.sin(p.yaw) * side) / length;
  const x = p.x + dx * speed * delta, z = p.z + dz * speed * delta;
  if (!collisionAt(x, p.z, .35)) p.x = clamp(x, -160, 160);
  if (!collisionAt(p.x, z, .35)) p.z = clamp(z, -75, 310);
  p.stride += Math.hypot(dx, dz) * delta * speed;
}

export function toggleDriving(state) {
  if (state.driving) {
    state.driving = false; state.working = false; state.vehicle.velocity = 0;
    state.player.x = state.vehicle.x + Math.cos(state.vehicle.yaw) * 5;
    state.player.z = state.vehicle.z + Math.sin(state.vehicle.yaw) * 5;
    state.player.yaw = state.vehicle.yaw; state.player.pitch = -.35;
  } else {
    if (Math.hypot(state.player.x - state.vehicle.x, state.player.z - state.vehicle.z) > 8) return { ok: false, text: 'Walk closer to your machine [F]' };
    state.driving = true; state.player.yaw = 0; state.player.pitch = -.5;
  }
  return { ok: true, text: state.driving ? 'ENGINE READY / 1-4 IMPLEMENTS / SPACE WORK' : 'ON FOOT / V CHANGE VIEW' };
}

export function collisionAt(x, z, radius = .3) {
  return [[SITES.barn, 11.6, 8.6], [SITES.silo, 5.2, 5.2], [SITES.coop, 7.3, 5.1]].some(([p, w, d]) => Math.abs(x - p.x) < w + radius && Math.abs(z - p.z) < d + radius);
}

export function machineSpeedMph(state) { return Math.abs(state.vehicle.velocity) * 2.237; }
