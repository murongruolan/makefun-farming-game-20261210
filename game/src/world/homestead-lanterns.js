export function createHomesteadLanterns(scene, state) {
  const root = new THREE.Group();
  root.name = 'Handcrafted Homestead Lanterns';
  scene.add(root);
  const lamps = [];
  const brass = material(0x9c713b, { metalness: 0.55, roughness: 0.4 });
  const timber = material(0x66432c);
  const flame = material(0xffcf6b, { emissive: 0xffad34, emissiveIntensity: 1.4, roughness: 0.2 });
  const haloTexture = lanternHaloTexture();
  function lantern(x, y, z, post = false, light = true) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    root.add(group);
    if (post) box(group, 0.17, y, 0.17, timber, 0, -y / 2, 0);
    box(group, 0.56, 0.11, 0.56, brass, 0, 0.38, 0);
    box(group, 0.48, 0.1, 0.48, brass, 0, -0.35, 0);
    const bulb = box(group, 0.35, 0.58, 0.35, flame);
    bulb.castShadow = false;
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      box(group, 0.045, 0.67, 0.045, brass, side * 0.23, 0, end * 0.23);
    }
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 5, 10), brass);
    loop.position.y = 0.55;
    group.add(loop);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTexture, color: 0xffc15c, transparent: true,
      opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    halo.scale.set(3.8, 3.8, 1);
    group.add(halo);
    const source = light ? new THREE.PointLight(0xffb450, 0, 12, 1.8) : null;
    if (source) group.add(source);
    lamps.push({ group, bulb, halo, source });
    return group;
  }
  lantern(-18.4, 4.4, -11.65);
  lantern(-9.6, 4.4, -11.65);
  lantern(16.5, 3.0, -9.6);
  lantern(22, 3.0, -9.6);
  const bridgeX = creekCenter(18);
  for (const side of [-1, 1]) {
    lantern(bridgeX + side * 5.2, 2.8, 16.4, true);
    lantern(bridgeX + side * 5.2, 2.8, 19.6, true, false);
  }
  lantern(-19, 2.5, 1, true);
  lantern(9, 2.5, -4, true);
  const headlights = new THREE.Group();
  headlights.name = 'Working Vehicle Brass Headlights';
  scene.add(headlights);
  const beams = [];
  for (const side of [-1, 1]) {
    const lamp = box(headlights, 0.55, 0.28, 0.12, flame, side * 1.3, 3.65, -2.6);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTexture, color: 0xffe0a0, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    glow.position.copy(lamp.position);
    glow.scale.set(2.5, 2.5, 1);
    headlights.add(glow);
    const light = new THREE.SpotLight(0xffdfa0, 0, 22, 0.5, 0.65, 1.5);
    light.position.copy(lamp.position);
    light.target.position.set(side * 1.3, 0, -17);
    headlights.add(light, light.target);
    beams.push({ light, glow });
  }
  let brightness = 0;
  function update(time) {
    brightness = lanternBrightness(state);
    flame.emissiveIntensity = 0.5 + brightness * 2.6;
    lamps.forEach((lamp, index) => {
      const flicker = 0.96 + Math.sin(time * 4.1 + index) * 0.04;
      lamp.halo.material.opacity = brightness * 0.5 * flicker;
      if (lamp.source) lamp.source.intensity = brightness * 11 * flicker;
    });
    headlights.position.set(state.vehicle.x, 0.06, state.vehicle.z);
    headlights.rotation.y = -state.vehicle.yaw;
    headlights.visible = !(state.driving && state.firstPerson);
    beams.forEach(({ light, glow }) => {
      light.intensity = brightness * 35;
      glow.material.opacity = brightness * 0.8;
    });
  }
  update(0);
  return {
    root, headlights, update,
    diagnostics: () => ({ lanterns: lamps.length, headlights: beams.length, brightness }),
  };
}

export function lanternBrightness(state) {
  if (state.weather === 'Golden Dusk') return 0.9;
  if (state.minute < 420) return 0.65;
  return Math.max(0, Math.min(1, (state.minute - 990) / 100));
}

function lanternHaloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const glow = context.createRadialGradient(32, 32, 1, 32, 32, 32);
  glow.addColorStop(0, 'rgba(255,245,197,1)');
  glow.addColorStop(0.16, 'rgba(255,198,99,0.55)');
  glow.addColorStop(0.5, 'rgba(255,176,55,0.12)');
  glow.addColorStop(1, 'rgba(255,176,55,0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function lanternLightingSchedule(state) {
  return {
    active: lanternBrightness(state) > 0,
    brightness: lanternBrightness(state),
    morningCutoff: 420,
    eveningStart: 990,
    fullEvening: 1090,
    vehicleHeadlights: state.driving || state.weather === 'Golden Dusk',
  };
}

import * as THREE from '../../vendor/three.module.min.js';
import { box, material } from './sky.js';
import { creekCenter } from './valley-creek-bridge-orchard.js';
