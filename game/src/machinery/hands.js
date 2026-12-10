export function createFirstPersonTools(camera, state) {
  const root = new THREE.Group();
  root.name = 'First Person Block Hands and Tool';
  camera.add(root);
  const hands = new THREE.Group();
  root.add(hands);
  const skin = material(0xe5b18a);
  const cuff = material(0xbaa16a);
  for (const side of [-1, 1]) {
    const hand = box(hands, 0.11, 0.11, 0.12, skin, side * 0.1, -0.23, -0.9);
    hand.name = side < 0 ? 'Left Block Hand' : 'Right Block Hand';
    hand.rotation.z = side * -0.2;
    box(hands, 0.12, 0.045, 0.1, cuff, side * 0.1, -0.29, -0.88);
  }
  const tools = [];
  for (let tool = 0; tool < 6; tool += 1) {
    const model = buildHandTool(tool);
    model.scale.setScalar(0.55);
    model.position.set(0.05, -0.24, -0.9);
    model.rotation.set(-0.3, 0, -0.45);
    root.add(model);
    tools.push(model);
  }
  function update(time) {
    root.visible = state.firstPerson && !state.driving;
    const swing = state.player.swing;
    const arc = Math.sin(swing * Math.PI);
    root.rotation.x = -arc * 0.55;
    root.rotation.z = arc * 0.18;
    root.position.y = -arc * 0.07 + Math.sin(state.player.stride * 2) * 0.009;
    tools.forEach((tool, index) => {
      tool.visible = state.tool === index;
    });
  }
  return { root, hands, tools, update };
}

export function buildHandTool(index) {
  const group = new THREE.Group();
  const wood = material(0x9e723f);
  const steel = material(0xb3c4bd, { metalness: 0.5, roughness: 0.4 });
  const brass = material(0xb6a057, { metalness: 0.55, roughness: 0.4 });
  if ([0, 3, 4].includes(index)) {
    cylinder(group, 0.025, 0.9, wood, 0, 0.25, 0, 7);
    if (index === 0) {
      box(group, 0.24, 0.06, 0.17, steel, 0, 0.66, -0.05);
    }
    if (index === 3) {
      box(group, 0.2, 0.28, 0.04, brass, 0, 0.76, 0);
    }
    if (index === 4) {
      const blade = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.028, 4, 14, Math.PI * 1.2), steel);
      blade.position.set(-0.16, 0.66, 0);
      blade.rotation.z = 0.15;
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
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 14, Math.PI), brass);
    handle.position.y = 0.29;
    group.add(handle);
    cylinder(group, 0.075, 0.045, brass, 0.4, 0.3, 0).rotation.z = -0.7;
  }
  if (index === 5) {
    cylinder(group, 0.19, 0.36, 0x8faaa1, 0, 0.1, 0, 10);
    cylinder(group, 0.17, 0.035, 0xceb878, 0, 0.29, 0, 10);
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.018, 5, 12, Math.PI),
      steel,
    );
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

export function toolImpactPoint(state) {
  const cell = state.cells[state.aim];
  if (!cell) return null;
  return {
    x: cell.x,
    y: 0.3,
    z: cell.z,
  };
}

export function toolReach() {
  return 4.8;
}

export function toolAnimationTiming(tool) {
  const durations = [0.32, 0.24, 0.4, 0.32, 0.28, 0.3];
  const names = ['DIG', 'SOW', 'POUR', 'NOURISH', 'REAP', 'FEED'];
  return {
    duration: durations[tool] || 0.28,
    impact: 0.48,
    action: names[tool] || 'WORK',
    reach: toolReach(),
  };
}

export function handBobbing(stride, reducedMotion = false) {
  return reducedMotion ? 0 : Math.sin(stride * 2) * 0.009;
}

import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, material, beamBetween } from '../world/sky.js';
