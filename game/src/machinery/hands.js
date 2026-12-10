import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, material, beamBetween } from '../world/sky.js';

export function createFirstPersonTools(camera, state) {
  const root = new THREE.Group(), hands = new THREE.Group();
  root.name = 'First Person Block Hands and Tool';
  camera.add(root);
  root.add(hands);
  for (const side of [-1, 1]) {
    const hand = box(hands, 0.11, 0.11, 0.12, 0xe5b18a, side * 0.1, -0.23, -0.9);
    hand.name = side < 0 ? 'Left Block Hand' : 'Right Block Hand';
    hand.rotation.z = side * -0.2;
    box(hands, 0.12, 0.045, 0.1, 0xbaa16a, side * 0.1, -0.29, -0.88);
  }
  const tools = Array.from({ length: 7 }, (_, tool) => {
    const model = buildHandTool(tool);
    model.scale.setScalar(0.55);
    model.position.set(0.05, -0.24, -0.9);
    model.rotation.set(-0.3, 0, -0.45);
    root.add(model);
    return model;
  });
  function update() {
    root.visible = state.firstPerson && !state.driving;
    const swing = state.player.swing;
    const arc = Math.sin(swing * Math.PI);
    root.rotation.x = -arc * 0.55;
    root.rotation.z = arc * 0.18;
    root.position.y = -arc * 0.07 + Math.sin(state.player.stride * 2) * 0.009;
    tools.forEach((tool, index) => { tool.visible = state.tool === index; });
  }
  return { root, hands, tools, update };
}

export function buildHandTool(index) {
  const group = new THREE.Group();
  const wood = material(0x9e723f);
  const steel = material(0xb3c4bd, { metalness: 0.5, roughness: 0.4 });
  const brass = material(0xb6a057, { metalness: 0.55, roughness: 0.4 });
  if (index === 6) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.12, .035, 5, 14), brass);
    group.add(ring);
    box(group, .05, .3, .05, brass, 0, -.22, 0);
    box(group, .12, .05, .05, brass, .04, -.3, 0);
  }
  if ([0, 3, 4].includes(index)) {
    cylinder(group, .025, index === 4 ? .56 : .9, wood, 0, index === 4 ? .14 : .25, 0, 7);
    if (index === 0) box(group, .24, .06, .17, steel, 0, .66, -.05);
    if (index === 3) box(group, .2, .28, .04, brass, 0, .76, 0);
    if (index === 4) {
      cylinder(group, .045, .12, brass, 0, .43, 0, 8);
      const blade = new THREE.Mesh(new THREE.TorusGeometry(.23, .028, 4, 18, Math.PI * 1.15), steel);
      blade.position.set(.23, .48, 0);
      blade.rotation.set(Math.PI, 0, Math.PI);
      group.add(blade);
    }
  }
  if (index === 1) {
    box(group, 0.3, 0.42, 0.22, 0xd6bb7a, 0, 0.1, 0);
    box(group, 0.24, 0.05, 0.18, 0x8c7148, 0, 0.33, 0);
    box(group, 0.13, 0.15, 0.01, 0x62864b, 0, 0.1, -0.12);
  }
  if (index === 2) {
    cylinder(group, 0.18, 0.32, brass, 0, 0.1, 0, 10);
    beamBetween(group, [0.1, 0.04, 0], [0.4, 0.3, 0], 0.07, 0xc7b16c);
    cylinder(group, 0.075, 0.045, brass, 0.4, 0.3, 0).rotation.z = -0.7;
  }
  if (index === 5) {
    cylinder(group, 0.19, 0.36, 0x8faaa1, 0, 0.1, 0, 10);
    cylinder(group, 0.17, 0.035, 0xceb878, 0, 0.29, 0, 10);
  }
  if ([2, 5].includes(index)) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(index === 2 ? .17 : .19, .022, 6, 14, Math.PI), index === 2 ? brass : steel);
    handle.position.y = 0.29;
    group.add(handle);
  }
  return group;
}

export function startToolSwing(state) {
  if (state.player.swing > 0) return false;
  state.player.swing = 1;
  return true;
}

export function advanceToolSwing(state, delta) {
  if (state.player.swing <= 0) return;
  state.player.swing = Math.max(0, state.player.swing - delta * 3.6);
}
