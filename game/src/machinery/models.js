import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, beamBetween, label, material, batchBoxes, groupAt } from '../world/sky.js';
import { FIELD } from '../core/catalog.js';

export function createMachineFleet(scene, state, catalog) {
  const root = groupAt(scene, 0, 0, 0);
  let model, tier = -1;
  function sync() {
    if (tier === state.vehicleTier) return;
    if (model) root.remove(model);
    tier = state.vehicleTier; model = buildMachine(catalog.machines[tier], tier); root.add(model);
  }
  function update(delta) {
    sync(); root.position.set(state.vehicle.x, .06, state.vehicle.z); root.rotation.y = -state.vehicle.yaw;
    const p = model.userData;
    model.children.forEach(o => { o.visible = !(state.driving && state.firstPerson); });
    p.lights.forEach(l => { l.visible = true; l.intensity = state.minute >= 1020 ? 45 : 0; });
    p.wheels.forEach(w => { w.rotation.x += state.vehicle.velocity * delta / 1.1; });
    if (state.working) p.reel.rotation.x += delta * 11;
    [p.seed, p.spreader, p.boom, p.header].forEach((o, i) => { o.visible = state.mode === i; });
  }
  sync(); return { root, sync, update, get model() { return model; } };
}

export function buildMachine(spec, tier = 0) {
  const group = new THREE.Group(), heavy = tier === 2, size = [ .85, 1.05, 1.25 ][tier];
  const scale = heavy ? 1.7 : 1; group.scale.setScalar(scale);
  const green = material(spec.color), ivory = material(0xf3e6c9), red = material(0x854638);
  const rubber = material(0x303835), steel = material(0x59665d, { metalness: .45, roughness: .5 });
  const glass = material(0x91c4bd, { transparent: true, opacity: .32, roughness: .15 });
  const cabY = heavy ? 3.5 : 2.9, cabWidth = heavy ? 3.25 : 2.15, wheels = [], lights = [];
  const parts = [
    [3.2 * size, .65, 5.7, red, 0, 1.45, .2],
    [3.1 * size, 1.6, heavy ? 4.2 : 2.5, green, 0, 2.35, heavy ? .9 : 1.2],
    [3.3 * size, .3, 3.9, ivory, 0, 3.35, 1],
    [cabWidth, .22, 2.7, ivory, 0, cabY + 1.23, -1.2],
    [cabWidth, .22, 2.7, green, 0, cabY - 1.08, -1.2],
    [.9, 1, .8, rubber, 0, cabY - .55, -.6],
    [cabWidth - .2, .32, .55, steel, 0, cabY - .5, -2],
  ];
  parts.forEach(p => box(group, ...p));
  for (const side of [-1, 1]) {
    if (heavy) {
      box(group, 1.1, 1.5, 5, rubber, side * 2.35, .9, .25);
      for (let i = 0; i < 5; i++) {
        const z = -1.65 + i * .95;
        const wheel = cylinder(group, .59, 1.13, steel, side * 2.35, .9, z, 14);
        wheel.rotation.z = Math.PI / 2; wheels.push(wheel);
        cylinder(group, .24, 1.16, red, side * 2.35, .9, z, 10).rotation.z = Math.PI / 2;
      }
      for (let i = 0; i < 20; i++) for (const y of [.12, 1.67]) box(group, 1.22, .12, .18, 0x454d44, side * 2.35, y, -2.25 + i * .25);
      cylinder(group, .23, 6, ivory, side * 2.9, 4.9, 1.1).rotation.z = side * -.85;
      cylinder(group, .27, .8, steel, side * 5.1, 3.1, 1.1).rotation.z = .2;
    } else for (const front of [-1, 1]) {
      const radius = front === 1 ? 1.22 : .85, wheel = groupAt(group, side * 1.7 * size, radius, front * 1.72);
      cylinder(wheel, radius, .65, rubber, 0, 0, 0, 16).rotation.z = Math.PI / 2;
      cylinder(wheel, radius * .47, .71, ivory).rotation.z = Math.PI / 2;
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        box(wheel, .73, .17, .3, rubber, 0, Math.sin(a) * radius, Math.cos(a) * radius).rotation.x = -a;
      }
      wheels.push(wheel);
    }
    for (const end of [-1, 1]) box(group, .12, 2.2, .12, ivory, side * cabWidth / 2, cabY, -1.2 + end * 1.2);
    box(group, .04, 1.85, 2.3, glass, side * cabWidth / 2, cabY, -1.2);
    box(group, .45, .3, .12, material(0xffe0a0, { emissive: 0xffc16b, emissiveIntensity: 3 }), side * cabWidth / 2, cabY + 1.1, -2.6);
    const light = new THREE.PointLight(0xffcc78, 0, 22, 2);
    light.position.set(side * cabWidth / 2, 3, -3); group.add(light); lights.push(light);
  }
  cylinder(group, .12, 2.1, steel, cabWidth / 2 + .2, 3.9, .3);
  const header = groupAt(group, 0, .85, -4.25), width = spec.width * FIELD.pitch / scale;
  box(header, width + .8, .32, 1.5, green, 0, -.2, .15);
  box(header, width + .9, .12, .3, steel, 0, -.3, -.8);
  const reel = groupAt(header, 0, 0, 0);
  cylinder(reel, .12, width + .4, steel).rotation.z = Math.PI / 2;
  for (let bar = 0; bar < 6; bar++) {
    const a = bar * Math.PI / 3, y = Math.sin(a) * .68, z = Math.cos(a) * .68;
    box(reel, width, .09, .09, 0xd7b45e, 0, y, z);
    for (let i = 0; i < spec.width * 5; i++) box(reel, .045, .31, .045, steel, -width / 2 + i * FIELD.pitch / (5 * scale), y - .12, z);
    for (const side of [-1, 1]) beamBetween(reel, [side * width / 2, 0, 0], [side * width / 2, y, z], .06, 0xa99459);
  }
  const seed = groupAt(group, 0, 0, 3.5), spreader = groupAt(group, 0, 0, 3.3), boom = groupAt(group, 0, 0, 0);
  box(seed, width, .7, 1, 0xcaa658, 0, .9);
  cylinder(spreader, 1.1, 1.4, 0xddcb8c, 0, 1.2);
  box(boom, width, .12, .15, 0x89aaa4, 0, 2, 2.8);
  for (let row = 0; row < spec.width; row++) {
    const x = (row - (spec.width - 1) / 2) * FIELD.pitch / scale;
    cylinder(boom, .065, .4, 0x6b8792, x, 1.85, 2.8);
    box(seed, .12, .8, .1, steel, x, .45, .3);
  }
  label(group, spec.short, 0, heavy ? 3 : 2.7, 3.05, 2.5);
  batchBoxes(group); group.userData = { wheels, reel, seed, spreader, boom, header, cabY, lights };
  return group;
}
