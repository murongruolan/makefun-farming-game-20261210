export function createFirstPersonCab(camera, state, catalog) {
  const root = new THREE.Group();
  camera.add(root);
  const ivory = material(0xe4d5af);
  const dark = material(0x324b43);
  const rubber = material(0x29332c);
  box(root, 3.3, 0.13, 0.13, ivory, 0, 0.95, -1.75);
  for (const side of [-1, 1]) {
    const pillar = box(root, 0.105, 2.4, 0.12, ivory, side * 1.4, -0.05, -1.8);
    pillar.rotation.z = side * 0.05;
    box(root, 0.38, 0.22, 0.16, rubber, side * 1.23, 0.28, -1.66);
  }
  box(root, 3.1, 0.3, 0.65, dark, 0, -0.94, -1.52);
  box(root, 3.3, 0.18, 0.16, ivory, 0, -0.72, -1.85);
  for (let index = 0; index < 4; index += 1) {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 7, 5),
      new THREE.MeshBasicMaterial({ color: index === 3 ? 0xcda35e : 0x85b781 }),
    );
    lamp.position.set(0.4 + index * 0.06, -0.71, -1.15);
    root.add(lamp);
  }
  const wheel = new THREE.Group();
  wheel.position.set(-0.5, -0.43, -1.6);
  wheel.rotation.x = -0.35;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.038, 8, 24), rubber);
  wheel.add(ring);
  for (let index = 0; index < 3; index += 1) {
    const angle = index * Math.PI * 2 / 3;
    beamBetween(wheel, [0, 0, 0], [Math.sin(angle) * 0.3, Math.cos(angle) * 0.3, 0], 0.035, 0x586553);
  }
  box(wheel, 0.13, 0.13, 0.07, 0xc9b878);
  root.add(wheel);
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 512;
  screenCanvas.height = 192;
  const texture = new THREE.CanvasTexture(screenCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.24), new THREE.MeshBasicMaterial({ map: texture }));
  screen.position.set(0, -0.52, -1.7);
  root.add(screen);
  const context = screenCanvas.getContext('2d');
  let previous = '';
  function update() {
    root.visible = state.driving && state.firstPerson;
    wheel.rotation.z = -state.vehicle.steering * 0.65;
    const spec = catalog.machines[state.vehicleTier];
    const text = Math.floor(state.diesel) + '|' + Math.floor(machineSpeedMph(state)) + '|' + state.mode;
    if (text === previous) return;
    previous = text;
    context.fillStyle = '#163f37';
    context.fillRect(0, 0, 512, 192);
    context.strokeStyle = '#8eab73';
    context.lineWidth = 4;
    context.strokeRect(3, 3, 506, 186);
    context.fillStyle = '#f8de8f';
    context.font = 'bold 30px monospace';
    context.fillText('DIESEL ' + state.diesel.toFixed(1) + ' GAL', 20, 43);
    context.fillStyle = '#e5efd5';
    context.font = '27px monospace';
    context.fillText(machineSpeedMph(state).toFixed(1) + ' MPH / ' + spec.width + ' ROWS', 20, 87);
    context.fillText(catalog.modes[state.mode], 20, 128);
    context.fillStyle = '#527b5d';
    context.fillRect(20, 151, 470, 18);
    context.fillStyle = '#e8c46a';
    context.fillRect(20, 151, 470 * state.diesel / spec.tank, 18);
    texture.needsUpdate = true;
  }
  return { root, wheel, screen, update };
}

export function cabEyePosition(state) {
  return {
    x: state.vehicle.x - Math.sin(state.vehicle.yaw) * 0.5,
    y: state.vehicleTier === 2 ? 4.25 : 3.5,
    z: state.vehicle.z + Math.cos(state.vehicle.yaw) * 0.5,
  };
}

export function cabLookTarget(state) {
  const eye = cabEyePosition(state);
  return {
    x: eye.x + Math.sin(state.vehicle.yaw) * 25,
    y: -3,
    z: eye.z - Math.cos(state.vehicle.yaw) * 25,
  };
}

export function cabTelemetry(state, catalog) {
  const spec = catalog.machines[state.vehicleTier];
  return {
    model: spec.name,
    speed: machineSpeedMph(state),
    fuel: state.diesel,
    fuelFraction: state.diesel / spec.tank,
    width: spec.width,
    mode: catalog.modes[state.mode],
    load: state.working ? 0.85 : 0.25,
  };
}

export function cabInstrumentReadings(state, catalog) {
  const telemetry = cabTelemetry(state, catalog);
  const gallons = telemetry.fuel.toFixed(1);
  const speed = telemetry.speed.toFixed(1);
  return [
    { label: 'DIESEL', value: gallons, unit: 'GAL' },
    { label: 'GROUND SPEED', value: speed, unit: 'MPH' },
    { label: 'WORKING WIDTH', value: telemetry.width, unit: 'ROWS' },
    { label: 'IMPLEMENT', value: telemetry.mode, unit: '' },
    { label: 'GRAIN TANK', value: state.vehicle.cargo, unit: 'BU' },
    { label: 'ENGINE LOAD', value: Math.round(telemetry.load * 100), unit: '%' },
  ];
}

export function cabSafetyState(state) {
  return {
    parked: Math.abs(state.vehicle.velocity) < 0.1,
    fueled: state.diesel > 0,
    engaged: state.working,
    view: state.firstPerson ? 'CAB' : 'CHASE',
  };
}

import * as THREE from '../../vendor/three.module.min.js';
import { box, material, beamBetween } from '../world/sky.js';
import { machineSpeedMph } from './physics.js';
