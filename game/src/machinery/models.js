import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, beamBetween, label, material, batchBoxes } from '../world/sky.js';
import { FIELD } from '../core/catalog.js';

export function createMachineFleet(scene, state, catalog) {
  const root = new THREE.Group();
  scene.add(root);
  let model = null;
  let tier = -1;
  function sync() {
    if (tier === state.vehicleTier) return;
    if (model) root.remove(model);
    tier = state.vehicleTier;
    model = buildMachine(catalog.machines[tier], tier);
    root.add(model);
  }
  function update(time, delta) {
    sync();
    root.position.set(state.vehicle.x, 0.06, state.vehicle.z);
    root.rotation.y = -state.vehicle.yaw;
    const parts = model.userData;
    const cabView = state.driving && state.firstPerson;
    model.children.forEach((part) => {
      part.visible = !cabView;
    });
    parts.lights.forEach(light => { light.visible = true; light.intensity = state.minute >= 1020 ? 45 : 0; });
    parts.wheels.forEach((wheel) => {
      wheel.rotation.x += state.vehicle.velocity * delta / 1.1;
    });
    if (state.working || state.screenshot === 'cab') {
      parts.reel.rotation.x += delta * 11;
    }
    parts.seed.visible = state.mode === 0;
    parts.spreader.visible = state.mode === 1;
    parts.boom.visible = state.mode === 2;
    parts.header.visible = state.mode === 3;
  }
  sync();
  return { root, sync, update, get model() { return model; } };
}

export function buildMachine(spec, tier = 0) {
  const group = new THREE.Group();
  const heavy = tier === 2;
  const green = material(spec.color);
  const ivory = material(0xf3e6c9);
  const red = material(0x854638);
  const rubber = material(0x303835);
  const steel = material(0x59665d, { metalness: 0.45, roughness: 0.5 });
  const glass = material(0x91c4bd, { transparent: true, opacity: 0.32, roughness: 0.15, metalness: 0.1 });
  const size = heavy ? 1.25 : tier === 1 ? 1.05 : 0.85;
  box(group, 3.2 * size, 0.65, 5.7, red, 0, 1.45, 0.2);
  box(group, 3.1 * size, 1.6, heavy ? 4.2 : 2.5, green, 0, 2.35, heavy ? 0.9 : 1.2);
  box(group, 3.3 * size, 0.3, 3.9, ivory, 0, 3.35, 1);
  const wheels = [];
  if (heavy) {
    for (const side of [-1, 1]) {
      box(group, 1.1, 1.5, 5, rubber, side * 2.35, 0.9, 0.25);
      for (let index = 0; index < 5; index += 1) {
        const wheel = cylinder(group, 0.59, 1.13, steel, side * 2.35, 0.9, -1.65 + index * 0.95, 14);
        wheel.rotation.z = Math.PI / 2;
        wheels.push(wheel);
        cylinder(group, 0.24, 1.16, red, side * 2.35, 0.9, -1.65 + index * 0.95, 10).rotation.z = Math.PI / 2;
      }
      for (let tread = 0; tread < 20; tread += 1) {
        const z = -2.25 + tread * 0.25;
        for (const top of [0.12, 1.67]) {
          box(group, 1.22, 0.12, 0.18, 0x454d44, side * 2.35, top, z);
        }
      }
    }
  } else {
    for (const side of [-1, 1]) {
      for (const front of [-1, 1]) {
        const radius = front === 1 ? 1.22 : 0.85;
        const wheelRoot = new THREE.Group();
        wheelRoot.position.set(side * 1.7 * size, radius, front * 1.72);
        group.add(wheelRoot);
        const tire = cylinder(wheelRoot, radius, 0.65, rubber, 0, 0, 0, 16);
        tire.rotation.z = Math.PI / 2;
        const hub = cylinder(wheelRoot, radius * 0.47, 0.71, ivory, 0, 0, 0, 12);
        hub.rotation.z = Math.PI / 2;
        for (let tread = 0; tread < 12; tread += 1) {
          const angle = tread * Math.PI / 6;
          const block = box(wheelRoot, 0.73, 0.17, 0.3, 0x42483c, 0, Math.sin(angle) * radius, Math.cos(angle) * radius);
          block.rotation.x = -angle;
        }
        wheels.push(wheelRoot);
      }
    }
  }
  const cabY = heavy ? 3.5 : 2.9;
  const cabWidth = heavy ? 3.25 : 2.15;
  box(group, cabWidth, 0.22, 2.7, ivory, 0, cabY + 1.23, -1.2);
  box(group, cabWidth, 0.22, 2.7, green, 0, cabY - 1.08, -1.2);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      box(group, 0.12, 2.2, 0.12, ivory, side * cabWidth / 2, cabY, -1.2 + end * 1.2);
    }
    box(group, 0.04, 1.85, 2.3, glass, side * cabWidth / 2, cabY, -1.2);
    box(group, 0.35, 0.2, 0.35, 0xffd68b, side * cabWidth / 2, cabY + 1.4, -2.3);
  }
  box(group, 0.9, 1, 0.8, 0x4a5143, 0, cabY - 0.55, -0.6);
  box(group, cabWidth - 0.2, 0.32, 0.55, steel, 0, cabY - 0.5, -2);
  cylinder(group, 0.12, 2.1, steel, cabWidth / 2 + 0.2, 3.9, 0.3);
  if (heavy) {
    for (const side of [-1, 1]) {
      const pipe = cylinder(group, 0.23, 6, ivory, side * 2.9, 4.9, 1.1, 12);
      pipe.rotation.z = side * -0.85;
      cylinder(group, 0.27, 0.8, steel, side * 5.1, 3.1, 1.1).rotation.z = 0.2;
    }
  }
  const header = new THREE.Group();
  header.position.set(0, 0.85, -4.25);
  group.add(header);
  const width = spec.width * FIELD.pitch;
  box(header, width + 0.8, 0.32, 1.5, green, 0, -0.2, 0.15);
  box(header, width + 0.9, 0.12, 0.3, steel, 0, -0.3, -0.8);
  const reel = new THREE.Group();
  header.add(reel);
  const axle = cylinder(reel, 0.12, width + 0.4, steel, 0, 0, 0);
  axle.rotation.z = Math.PI / 2;
  for (let bar = 0; bar < 6; bar += 1) {
    const angle = bar / 6 * Math.PI * 2;
    const y = Math.sin(angle) * 0.68;
    const z = Math.cos(angle) * 0.68;
    box(reel, width, 0.09, 0.09, 0xd7b45e, 0, y, z);
    for (let tine = 0; tine < spec.width * 5; tine += 1) {
      box(reel, 0.045, 0.31, 0.045, steel, -width / 2 + tine * FIELD.pitch / 5, y - 0.12, z);
    }
    for (const side of [-1, 1]) {
      beamBetween(reel, [side * width / 2, 0, 0], [side * width / 2, y, z], 0.06, 0xa99459);
    }
  }
  const seed = new THREE.Group();
  seed.position.z = 3.5;
  group.add(seed);
  box(seed, width, 0.7, 1, 0xcaa658, 0, 0.9, 0);
  const spreader = new THREE.Group();
  spreader.position.z = 3.3;
  group.add(spreader);
  cylinder(spreader, 1.1, 1.4, 0xddcb8c, 0, 1.2, 0);
  const boom = new THREE.Group();
  group.add(boom);
  box(boom, width, 0.12, 0.15, 0x89aaa4, 0, 2, 2.8);
  for (let row = 0; row < spec.width; row += 1) {
    cylinder(boom, 0.065, 0.4, 0x6b8792, (row - (spec.width - 1) / 2) * FIELD.pitch, 1.85, 2.8);
    box(seed, 0.12, 0.8, 0.1, steel, (row - (spec.width - 1) / 2) * FIELD.pitch, 0.45, 0.3);
  }
  label(group, spec.short, 0, heavy ? 3 : 2.7, 3.05, 2.5);
  const lights = [];
  for (const side of [-1, 1]) {
    box(group, .45, .3, .12, material(0xffe0a0, { emissive: 0xffc16b, emissiveIntensity: 3 }), side * cabWidth / 2, cabY + 1.1, -2.6);
    const light = new THREE.PointLight(0xffcc78, 0, 22, 2);
    light.position.set(side * cabWidth / 2, 3, -3); group.add(light); lights.push(light);
  }
  batchBoxes(group);
  group.userData = { wheels, reel, seed, spreader, boom, header, cabY, lights };
  return group;
}
