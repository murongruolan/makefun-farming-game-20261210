import * as THREE from '../../vendor/three.module.min.js';
import { box, beamBetween, material } from '../world/sky.js';
import { machineSpeedMph } from './physics.js';

export function createFirstPersonCab(scene, state, catalog) {
  const root = new THREE.Group(); root.name = 'Panoramic Cab Interior'; scene.add(root);
  const ivory = material(0xe7d9b9), brass = material(0xa98242), rubber = material(0x423b2c);
  for (const side of [-1, 1]) {
    beamBetween(root, [side * 1.25, -1.5, -1.7], [side * 1.15, 1.1, -1.85], .075, ivory);
    box(root, .07, 2.2, .07, ivory, side * 1.5, .1, .5);
  }
  box(root, 3.2, .1, .1, ivory, 0, 1.12, -1.85);
  box(root, 3.1, .15, .3, 0x776242, 0, -1.5, -1.3);
  const wheel = new THREE.Group(); wheel.position.set(-.5, -.85, -1.35); wheel.rotation.x = -.25; root.add(wheel);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.17, .02, 8, 32), rubber); wheel.add(rim);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    beamBetween(wheel, [0, 0, 0], [Math.sin(a) * .16, Math.cos(a) * .16, 0], .018, brass);
  }
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 256;
  const context = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const gauge = new THREE.Mesh(new THREE.PlaneGeometry(.95, .2375), new THREE.MeshBasicMaterial({ map: texture }));
  gauge.position.set(.4, -.9, -1.9); root.add(gauge);
  box(root, .06, .7, .06, brass, .4, -1.25, -2.05);
  let last = '';
  function update() {
    root.visible = state.driving && state.firstPerson;
    const eye = cabEyePosition(state);
    root.position.set(eye.x, eye.y, eye.z); root.rotation.y = -state.vehicle.yaw;
    wheel.rotation.z = state.vehicle.steering * .6;
    const spec = catalog.machines[state.vehicleTier];
    const text = state.diesel.toFixed(1) + ' GAL  /  ' + Math.round(machineSpeedMph(state)) + ' MPH  /  ' + spec.width + ' ROWS';
    if (text === last) return;
    last = text;
    context.fillStyle = '#f7eed8'; context.fillRect(0, 0, 1024, 256);
    context.strokeStyle = '#d49a2a'; context.lineWidth = 12; context.strokeRect(6, 6, 1012, 244);
    context.textAlign = 'center'; context.fillStyle = '#4e3322'; context.font = 'bold 42px Arial';
    context.fillText(spec.name, 512, 65);
    context.font = 'bold 52px Arial'; context.fillText(text, 512, 145);
    context.font = 'bold 36px Arial'; context.fillText(catalog.modes[state.mode], 512, 213); texture.needsUpdate = true;
  }
  return { root, wheel, gauge, update };
}

export function cabEyePosition(state) {
  const scale = state.vehicleTier === 2 ? 1.7 : 1;
  return { x: state.vehicle.x + Math.sin(state.vehicle.yaw) * .7 * scale,
    y: scale > 1 ? 4.25 * scale : 3.5, z: state.vehicle.z - Math.cos(state.vehicle.yaw) * .7 * scale };
}
