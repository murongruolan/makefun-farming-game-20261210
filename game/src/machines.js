import * as THREE from '../vendor/three.module.min.js';
import { box, cylinder, beamBetween, label, material, batchBoxes, groupAt } from './world.js';
import { FIELD, SITES, applyFarmTool } from './crops.js';

export function drive(s,c,i,d) {
  const v = s.vehicle, spec = c.machines[s.vehicleTier];
  const damp = (a, b, rate) => a + (b - a) * (1 - Math.exp(-rate * d));
  if (!s.started || s.panel || !s.driving) { v.velocity = damp(v.velocity, 0, 8); return; }
  const throttle = Number(i.keys.has('KeyW')) - Number(i.keys.has('KeyS'));
  const steer = Number(i.keys.has('KeyA')) - Number(i.keys.has('KeyD'));
  const target = s.diesel > 0 ? throttle * spec.speed * (s.working ? .72 : 1) : 0;
  v.velocity = damp(v.velocity, target, throttle ? 2.8 : 4); v.steering = damp(v.steering, steer, 6);
  v.yaw -= v.steering * Math.min(1, Math.abs(v.velocity) / 2) * .8 * (v.velocity < -.2 ? -1 : 1) * d;
  const x = v.x + Math.sin(v.yaw) * v.velocity * d, z = v.z - Math.cos(v.yaw) * v.velocity * d;
  if (!collisionAt(x, z, s.vehicleTier === 2 ? 4.25 : 2.5)) { v.x = Math.max(-160, Math.min(160, x)); v.z = Math.max(-75, Math.min(310, z)); }
  else v.velocity *= -.08;
  if (Math.abs(v.velocity) > .1 || s.working) s.diesel = Math.max(0, s.diesel - spec.burn * (.4 + Math.abs(v.velocity) / spec.speed + (s.working ? .8 : 0)) * d);
  if (!s.diesel) s.working = false;
}

export function machineCatalog() {
  return [
    { name: 'RUSTBELT MK-I', short: 'MK-I', width: 4, speed: 9, tank: 40, price: 0, burn: .018, color: 0xbb6740 },
    { name: 'HEARTLAND S-450', short: 'S-450', width: 6, speed: 14, tank: 80, price: 550, burn: .028, color: 0x5d967c },
    { name: 'VANGUARD TR-9000', short: 'TR-9000', width: 8, speed: 19, tank: 140, price: 1500, burn: .042, color: 0x668f65 },
  ];
}
export function advanceWalking(state, input, delta) {
  if (!state.started || state.panel || state.driving) return;
  const p = state.player, forward = Number(input.keys.has('KeyW')) - Number(input.keys.has('KeyS'));
  const side = Number(input.keys.has('KeyD')) - Number(input.keys.has('KeyA'));
  const length = Math.hypot(forward, side) || 1, speed = input.keys.has('ShiftLeft') ? 8 : 4.8;
  const dx = (Math.sin(p.yaw) * forward + Math.cos(p.yaw) * side) / length;
  const dz = (-Math.cos(p.yaw) * forward + Math.sin(p.yaw) * side) / length;
  const x = p.x + dx * speed * delta, z = p.z + dz * speed * delta;
  if (!collisionAt(x, p.z, .35)) p.x = Math.max(-160, Math.min(160, x));
  if (!collisionAt(p.x, z, .35)) p.z = Math.max(-75, Math.min(310, z));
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
export function createImplementController(state, catalog, effects, audio, floating) {
  let elapsed = 0;
  return { update(delta) {
    if (!state.started || state.panel || !state.driving || !state.working || state.diesel <= 0) return;
    elapsed += delta;
    if (elapsed < .16) return;
    elapsed = 0;
    const v = state.vehicle, mode = state.mode, forward = (mode === 3 ? 4.25 : -3) * (state.vehicleTier === 2 ? 1.7 : 1);
    const x = v.x + Math.sin(v.yaw) * forward, z = v.z - Math.cos(v.yaw) * forward;
    let amount = 0, value = 0, plots = 0;
    for (const cell of swathCells(state, catalog, x, z)) {
      if (mode === 0 && !cell.tilled && !cell.crop) applyFarmTool(state, catalog, cell, 0);
      const result = applyFarmTool(state, catalog, cell, [1, 3, 2, 4][mode]);
      if (!result.ok) continue;
      plots++; amount += result.amount || 0; value += result.value || 0;
      effects.emit(cell.x, mode === 2 ? 2 : .7, cell.z, [1, 3, 2, 4][mode], 10);
    }
    if (plots) {
      audio.play(mode === 3 ? 4 : mode); state.vehicle.cargo += amount;
      floating.add(mode === 3 ? 'WIDE HARVEST +$' + value + ' (+' + amount + ' BU)' : catalog.modes[mode] + ' / ' + plots + ' PLOTS', x, 4, z);
    }
    if (Math.abs(v.velocity) > .5) effects.emit(x, 1.4, z, [1, 3, 2, 4][mode], 5);
  } };
}
export function swathCells(state, catalog, x, z) {
  const yaw = state.vehicle.yaw, width = catalog.machines[state.vehicleTier].width * catalog.cellSize;
  return state.cells.filter(cell => {
    const dx = cell.x - x, dz = cell.z - z;
    return cell.unlocked && Math.abs(dx * Math.cos(yaw) + dz * Math.sin(yaw)) < width / 2 && Math.abs(dx * Math.sin(yaw) - dz * Math.cos(yaw)) <= catalog.cellSize / 2;
  });
}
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
  const group = new THREE.Group(), heavy = tier === 2, size = [.85, 1.05, 1.25][tier], scale = heavy ? 1.7 : 1;
  group.scale.setScalar(scale);
  const green = material(spec.color), ivory = material(0xf3e6c9), red = material(0x854638);
  const rubber = material(0x303835), steel = material(0x59665d, { metalness: .45, roughness: .5 });
  const glass = material(0x91c4bd, { transparent: true, opacity: .32, roughness: .15 });
  const cabY = heavy ? 3.5 : 2.9, cabWidth = heavy ? 3.25 : 2.15, wheels = [], lights = [];
  [
    [3.2 * size, .65, 5.7, red, 0, 1.45, .2],
    [3.1 * size, 1.6, heavy ? 4.2 : 2.5, green, 0, 2.35, heavy ? .9 : 1.2],
    [3.3 * size, .3, 3.9, ivory, 0, 3.35, 1],
    [cabWidth, .22, 2.7, ivory, 0, cabY + 1.23, -1.2],
    [cabWidth, .22, 2.7, green, 0, cabY - 1.08, -1.2],
    [.9, 1, .8, rubber, 0, cabY - .55, -.6],
    [cabWidth - .2, .32, .55, steel, 0, cabY - .5, -2],
  ].forEach(p => box(group, ...p));
  for (const side of [-1, 1]) {
    if (heavy) {
      box(group, 1.1, 1.5, 5, rubber, side * 2.35, .9, .25);
      for (let i = 0; i < 5; i++) {
        const wheel = cylinder(group, .59, 1.13, steel, side * 2.35, .9, -1.65 + i * .95, 14);
        wheel.rotation.z = Math.PI / 2; wheels.push(wheel);
        cylinder(group, .24, 1.16, red, side * 2.35, .9, -1.65 + i * .95, 10).rotation.z = Math.PI / 2;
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
    cylinder(boom, .065, .4, 0x6b8792, x, 1.85, 2.8); box(seed, .12, .8, .1, steel, x, .45, .3);
  }
  label(group, spec.short, 0, heavy ? 3 : 2.7, 3.05, 2.5);
  batchBoxes(group); group.userData = { wheels, reel, seed, spreader, boom, header, cabY, lights }; return group;
}
export function createFirstPersonCab(scene, state, catalog) {
  const root = new THREE.Group(); root.name = 'Panoramic Cab Interior'; scene.add(root);
  const ivory = material(0xe7d9b9), brass = material(0xa98242), rubber = material(0x423b2c);
  for (const side of [-1, 1]) {
    beamBetween(root, [side * 1.25, -1.5, -1.7], [side * 1.15, 1.1, -1.85], .075, ivory);
    box(root, .07, 2.2, .07, ivory, side * 1.5, .1, .5);
  }
  box(root, 3.2, .1, .1, ivory, 0, 1.12, -1.85); box(root, 3.1, .15, .3, 0x776242, 0, -1.5, -1.3);
  const wheel = new THREE.Group(); wheel.position.set(-.5, -.85, -1.35); wheel.rotation.x = -.25; root.add(wheel);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.17, .02, 8, 32), rubber));
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    beamBetween(wheel, [0, 0, 0], [Math.sin(a) * .16, Math.cos(a) * .16, 0], .018, brass);
  }
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 256;
  const context = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const gauge = new THREE.Mesh(new THREE.PlaneGeometry(.95, .2375), new THREE.MeshBasicMaterial({ map: texture }));
  gauge.position.set(.4, -.9, -1.9); root.add(gauge); box(root, .06, .7, .06, brass, .4, -1.25, -2.05);
  let last = '';
  function update() {
    root.visible = state.driving && state.firstPerson;
    const eye = cabEyePosition(state);
    root.position.set(eye.x, eye.y, eye.z); root.rotation.y = -state.vehicle.yaw; wheel.rotation.z = state.vehicle.steering * .6;
    const spec = catalog.machines[state.vehicleTier];
    const text = state.diesel.toFixed(1) + ' GAL  /  ' + Math.round(machineSpeedMph(state)) + ' MPH  /  ' + spec.width + ' ROWS';
    if (text === last) return;
    last = text;
    context.fillStyle = '#f7eed8'; context.fillRect(0, 0, 1024, 256);
    context.strokeStyle = '#d49a2a'; context.lineWidth = 12; context.strokeRect(6, 6, 1012, 244);
    context.textAlign = 'center'; context.fillStyle = '#4e3322'; context.font = 'bold 42px Arial'; context.fillText(spec.name, 512, 65);
    context.font = 'bold 52px Arial'; context.fillText(text, 512, 145);
    context.font = 'bold 36px Arial'; context.fillText(catalog.modes[state.mode], 512, 213); texture.needsUpdate = true;
  }
  return { root, wheel, gauge, update };
}
export function cabEyePosition(state) {
  const scale = state.vehicleTier === 2 ? 1.7 : 1;
  return { x: state.vehicle.x + Math.sin(state.vehicle.yaw) * .7 * scale, y: scale > 1 ? 4.25 * scale : 3.5,
    z: state.vehicle.z - Math.cos(state.vehicle.yaw) * .7 * scale };
}
