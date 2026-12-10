export function createPanoramicCabFrameGauges(camera, state, catalog) {
  const root = new THREE.Group();
  root.name = 'Panoramic Cab / Clear Instrument Sightline';
  camera.add(root);
  const ivory = new THREE.MeshBasicMaterial({ color: 0xe2d5b2 });
  const pine = new THREE.MeshBasicMaterial({ color: 0x213d34 });
  const rubber = new THREE.MeshBasicMaterial({ color: 0x34493d });
  const gold = new THREE.MeshBasicMaterial({ color: 0xcdb477 });
  const pillars = [];
  for (const side of [-1, 1]) {
    const pillar = box(root, 0.047, 2.5, 0.07, ivory, side * 1.18, 0.02, -1.7);
    pillar.rotation.z = side * 0.065;
    pillars.push(pillar);
    const seal = box(root, 0.017, 2.5, 0.035, pine, side * 1.145, 0.02, -1.68);
    seal.rotation.z = side * 0.065;
  }
  box(root, 2.7, 0.07, 0.09, ivory, 0, 0.77, -1.76);
  box(root, 2.7, 0.08, 0.15, ivory, 0, -0.79, -1.82);
  box(root, 2.65, 0.25, 0.45, pine, 0, -0.92, -1.61);
  const wheel = new THREE.Group();
  wheel.position.set(-0.65, -0.5, -1.68);
  wheel.rotation.x = -0.24;
  root.add(wheel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.026, 8, 36), rubber);
  wheel.add(ring);
  for (let index = 0; index < 3; index += 1) {
    const angle = index * Math.PI * 2 / 3;
    const spoke = box(wheel, 0.018, 0.22, 0.025, gold, Math.sin(angle) * 0.1, Math.cos(angle) * 0.1, 0);
    spoke.rotation.z = -angle;
  }
  box(wheel, 0.085, 0.085, 0.05, ivory);
  const column = box(root, 0.09, 0.42, 0.09, pine, -0.65, -0.8, -1.72);
  column.rotation.x = -0.35;
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.27, 0.254), new THREE.MeshBasicMaterial({ map: texture, depthTest: false }));
  screen.position.set(0.38, -0.16, -1.85);
  screen.renderOrder = 35;
  root.add(screen);
  const screenFrame = box(root, 1.31, 0.29, 0.04, pine, 0.38, -0.16, -1.87);
  for (const x of [-0.12, 0.89]) {
    box(root, 0.035, 0.54, 0.035, pine, x, -0.56, -1.9);
  }
  const ctx = canvas.getContext('2d');
  let signature = '';
  function update() {
    root.visible = state.driving && state.firstPerson;
    wheel.rotation.z = -state.vehicle.steering * 0.6;
    const readings = panoramicGaugeReadings(state, catalog);
    const next = JSON.stringify(readings);
    if (next === signature) return;
    signature = next;
    drawPanoramicGauges(ctx, readings);
    texture.needsUpdate = true;
  }
  update();
  return {
    root, wheel, screen, pillars, screenFrame, update,
    diagnostics() {
      return {
        readings: panoramicGaugeReadings(state, catalog),
        wheelBounds: cabProjectedBounds(wheel, 0.26, camera),
        gaugeBounds: cabProjectedBounds(screen, 0.65, camera),
        independentScreen: true,
        texture: [canvas.width, canvas.height],
        floatingMirrors: 0,
        sightline: auditCabSightline(camera),
      };
    },
    dispose() {
      camera.remove(root);
      texture.dispose();
      root.traverse((object) => { object.geometry?.dispose(); });
    },
  };
}

export function panoramicGaugeReadings(state, catalog) {
  const spec = catalog.machines[state.vehicleTier];
  return {
    diesel: state.diesel.toFixed(1),
    mph: Math.round(machineSpeedMph(state)),
    rows: spec.width,
    mode: catalog.modes[state.mode],
    fuelFraction: Math.max(0, Math.min(1, state.diesel / spec.tank)),
    cargo: state.vehicle.cargo,
    running: state.working,
  };
}

export function drawPanoramicGauges(ctx, readings) {
  ctx.fillStyle = '#102d26';
  ctx.fillRect(0, 0, 1280, 256);
  ctx.strokeStyle = '#dcb974';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 1272, 248);
  const columns = [28, 460, 735, 966];
  const labels = ['DIESEL / GAL', 'SPEED / MPH', 'CUT / ROWS', 'IMPLEMENT'];
  const values = [readings.diesel, String(readings.mph), String(readings.rows), readings.mode];
  for (let index = 0; index < columns.length; index += 1) {
    ctx.fillStyle = '#c5d6ba';
    ctx.font = 'bold 25px monospace';
    ctx.fillText(labels[index], columns[index], 48);
    ctx.fillStyle = index === 0 ? '#ffe1a0' : '#f5f2d4';
    ctx.font = index === 3 ? 'bold 43px monospace' : 'bold 67px monospace';
    ctx.fillText(values[index], columns[index], 130);
  }
  ctx.fillStyle = '#4b6650';
  ctx.fillRect(28, 162, 1224, 18);
  ctx.fillStyle = readings.fuelFraction < 0.2 ? '#db9364' : '#e5c375';
  ctx.fillRect(28, 162, 1224 * readings.fuelFraction, 18);
  ctx.fillStyle = '#e2dec0';
  ctx.font = 'bold 27px monospace';
  ctx.fillText('GRAIN ' + readings.cargo + ' BU', 28, 225);
  ctx.fillText(readings.running ? 'HEADER ENGAGED / LIVE' : 'HEADER PARKED', 735, 225);
}

export function cabProjectedBounds(object, radius, camera) {
  const center = object.position;
  const distance = -center.z;
  const halfHeight = Math.tan(camera.fov * Math.PI / 360) * distance;
  return {
    x: center.x / (halfHeight * camera.aspect),
    y: center.y / halfHeight,
    radius: radius / halfHeight,
  };
}

export function gaugeContrastPalette() {
  return { background: '#102d26', numbers: '#ffe1a0', labels: '#c5d6ba', border: '#dcb974' };
}

export function auditCabSightline(camera) {
  const wheel = projectCabRectangle(-0.65, -0.5, 1.68, 0.51, 0.51, camera);
  const screen = projectCabRectangle(0.38, -0.16, 1.85, 1.27, 0.254, camera);
  const overlapX = Math.min(wheel.right, screen.right) - Math.max(wheel.left, screen.left);
  const overlapY = Math.min(wheel.bottom, screen.bottom) - Math.max(wheel.top, screen.top);
  return {
    wheel,
    screen,
    overlaps: overlapX > 0 && overlapY > 0,
    screenInsideViewport: screen.left >= 0 && screen.right <= 1 && screen.top >= 0 && screen.bottom <= 1,
  };
}

export function projectCabRectangle(x, y, distance, width, height, camera) {
  const halfHeight = Math.tan(camera.fov * Math.PI / 360) * distance;
  const halfWidth = halfHeight * camera.aspect;
  const left = (x - width / 2) / halfWidth * 0.5 + 0.5;
  const right = (x + width / 2) / halfWidth * 0.5 + 0.5;
  const top = 0.5 - (y + height / 2) / halfHeight * 0.5;
  const bottom = 0.5 - (y - height / 2) / halfHeight * 0.5;
  return { left, right, top, bottom };
}

import * as THREE from '../../vendor/three.module.min.js';
import { box } from '../world/sky.js';
import { machineSpeedMph } from './physics.js';
