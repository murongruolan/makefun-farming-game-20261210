import * as THREE from '../vendor/three.module.min.js';
import { box, cylinder, material, beamBetween, groupAt } from './world.js';
import { cabEyePosition, toggleDriving } from './machines.js';
import { nearestCell, applyHandTool, SITES } from './crops.js';
import { feedLivestock, collectLivestock } from './animals.js';
import { buySupply, announce } from './market.js';

export function aim(s,p,t) {
  const state = s, position = p, target = t, v = state.vehicle;
  p = state.player;
  if (state.screenshot || !state.started) {
    if (state.screenshot === 'cab') { position.set(v.x + 20, 13, v.z + 29); target.set(v.x - 3, 4, v.z - 7); }
    else if (['market', 'ledger'].includes(state.screenshot)) { position.set(-32, 22, 74); target.set(26, 3, -5); }
    else { position.set(-15, 9, 66); target.set(-17, -3, 0); }
    return;
  }
  const yaw = p.yaw + (state.driving ? v.yaw : 0), actor = state.driving ? v : p;
  if (state.firstPerson) {
    const eye = state.driving ? cabEyePosition(state) : { x: p.x, y: 2.15, z: p.z };
    const pitch = clamp(p.pitch, -72 * Math.PI / 180, 84 * Math.PI / 180);
    position.set(eye.x, eye.y, eye.z);
    target.set(eye.x + Math.sin(yaw) * Math.cos(pitch) * 10, eye.y + Math.sin(pitch) * 10, eye.z - Math.cos(yaw) * Math.cos(pitch) * 10);
  } else {
    const angle = clamp(p.orbitPitch, -42 * Math.PI / 180, 72 * Math.PI / 180);
    const radius = state.driving ? (state.vehicleTier === 2 ? 32 : 24) : 16;
    const baseY = state.driving ? 3 : 1.8, up = Math.max(0, -angle) / (42 * Math.PI / 180);
    const distance = radius * (1 - up * .72) * Math.cos(Math.max(0, angle));
    position.set(actor.x - Math.sin(yaw) * distance, Math.max(.75, baseY + Math.sin(angle) * radius * .25), actor.z + Math.cos(yaw) * distance);
    if (angle >= 0) position.y = baseY + Math.sin(angle) * radius;
    const ahead = radius * up * .65;
    target.set(actor.x + Math.sin(yaw) * ahead, baseY + Math.tan(Math.max(0, -angle)) * (ahead + distance), actor.z - Math.cos(yaw) * ahead);
  }
}

function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export const TOOL_KEYS = [0, 2, 4, 5, 6, 3];
export function createBlockFarmer(colors = {}) {
  const group = new THREE.Group(), skin = colors.skin || 0xe7b18a, shirt = colors.shirt || 0xddac54, pants = colors.pants || 0x385f70;
  const head = groupAt(group, 0, 2.16, 0);
  box(head, .65, .64, .6, skin); box(head, .68, .18, .62, 0x6c4931, 0, .22, -.03);
  for (const x of [-.17, .17]) box(head, .12, .12, .08, 0x45342c, x, .02, .32);
  cylinder(head, .64, .09, colors.hat || 0xe9c975, 0, .38, 0, 10);
  cylinder(head, .39, .3, colors.hat || 0xe9c975, 0, .55, 0, 10);
  cylinder(head, .4, .08, 0x8d613a, 0, .45, 0, 10);
  box(group, .88, .76, .5, shirt, 0, 1.44, 0);
  box(group, .86, .24, .48, pants, 0, .93, 0);
  box(group, .64, .4, .04, pants, 0, 1.3, .29);
  for (const side of [-1, 1]) {
    box(group, .1, .72, .08, pants, side * .24, 1.51, .3);
    box(group, .06, .06, .09, 0xe5c277, side * .24, 1.7, .35);
  }
  const arms = [], legs = [];
  for (const side of [-1, 1]) {
    const arm = groupAt(group, side * .57, 1.72, 0);
    box(arm, .3, .5, .34, shirt, 0, -.2, 0); box(arm, .27, .3, .28, skin, 0, -.56, 0); arms.push(arm);
    const leg = groupAt(group, side * .24, .84, 0);
    box(leg, .34, .7, .4, pants, 0, -.34, 0); box(leg, .38, .23, .6, 0x554735, 0, -.81, .1); legs.push(leg);
  }
  group.userData = { head, leftArm: arms[1], rightArm: arms[0], legs }; return group;
}
export function buildHandTool(index) {
  const group = new THREE.Group(), wood = material(0x9e723f);
  const steel = material(0xb3c4bd, { metalness: .5, roughness: .4 }), brass = material(0xb6a057, { metalness: .55, roughness: .4 });
  if (index === 6) {
    toolArc(group, brass, .12, .035, 5, 14);
    box(group, .05, .3, .05, brass, 0, -.22, 0); box(group, .12, .05, .05, brass, .04, -.3, 0);
  }
  if ([0, 3, 4].includes(index)) {
    cylinder(group, .025, index === 4 ? .56 : .9, wood, 0, index === 4 ? .14 : .25, 0, 7);
    if (index === 0) box(group, .24, .06, .17, steel, 0, .66, -.05);
    if (index === 3) box(group, .2, .28, .04, brass, 0, .76, 0);
    if (index === 4) {
      cylinder(group, .045, .12, brass, 0, .43, 0, 8);
      const blade = toolArc(group, steel, .23, .028, 4, 18, Math.PI * 1.15);
      blade.position.set(.23, .48, 0); blade.rotation.set(Math.PI, 0, Math.PI);
    }
  }
  if (index === 1) {
    box(group, .3, .42, .22, 0xd6bb7a, 0, .1, 0);
    box(group, .24, .05, .18, 0x8c7148, 0, .33, 0); box(group, .13, .15, .01, 0x62864b, 0, .1, -.12);
  }
  if (index === 2) {
    cylinder(group, .18, .32, brass, 0, .1, 0, 10);
    beamBetween(group, [.1, .04, 0], [.4, .3, 0], .07, 0xc7b16c);
    cylinder(group, .075, .045, brass, .4, .3, 0).rotation.z = -.7;
  }
  if (index === 5) {
    cylinder(group, .19, .36, 0x8faaa1, 0, .1, 0, 10); cylinder(group, .17, .035, 0xceb878, 0, .29, 0, 10);
  }
  if ([2, 5].includes(index)) {
    const handle = toolArc(group, index === 2 ? brass : steel, index === 2 ? .17 : .19, .022, 6, 14, Math.PI);
    handle.position.y = .29; handle.scale.y = 1.5;
  }
  return group;
}
function toolArc(parent, color, ...shape) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(...shape), color); parent.add(mesh); return mesh;
}
export function createFirstPersonTools(camera, state) {
  const root = new THREE.Group(), hands = new THREE.Group(); root.name = 'First Person Block Hands and Tool'; camera.add(root); root.add(hands);
  for (const side of [-1, 1]) {
    const hand = box(hands, .11, .11, .12, 0xe5b18a, side * .1, -.23, -.9);
    hand.name = side < 0 ? 'Left Block Hand' : 'Right Block Hand'; hand.rotation.z = side * -.2;
    box(hands, .12, .045, .1, 0xbaa16a, side * .1, -.29, -.88);
  }
  const tools = Array.from({ length: 7 }, (_, tool) => {
    const model = buildHandTool(tool); model.scale.setScalar(.55); model.position.set(.05, -.24, -.9); model.rotation.set(-.3, 0, -.45); root.add(model); return model;
  });
  return { root, hands, tools, update() {
    root.visible = state.firstPerson && !state.driving;
    const arc = Math.sin(state.player.swing * Math.PI);
    root.rotation.x = -arc * .55; root.rotation.z = arc * .18;
    root.position.y = -arc * .07 + Math.sin(state.player.stride * 2) * .009;
    tools.forEach((tool, index) => { tool.visible = state.tool === index; });
  } };
}
export function applyHeldToolPose(held, tool, swing) {
  held.position.set(-.15, -.56, .12); held.rotation.set(tool === 6 ? -Math.PI / 2 : 1.65, Math.PI, 0);
  const model = held.children[0]; model.position.y = 0;
  if (tool === 1) { held.rotation.set(0, 0, 0); model.position.y = -.28; }
  if (tool === 2 || tool === 5) {
    // Pivot at the bail apex, cancelling arm lift before the pouring motion.
    const arc = Math.sin(swing * Math.PI), bail = model.children.at(-1);
    held.position.set(-.12, -.71, .12); held.rotation.set(.25 + arc * (tool === 2 ? 1.3 : 1.26), -Math.PI / 2, 0);
    model.position.y = -bail.position.y - bail.geometry.parameters.radius * bail.scale.y;
  }
}
export function createFarmerCamera(scene, camera, state) {
  const farmer = createBlockFarmer(); farmer.scale.setScalar(1.35); scene.add(farmer);
  const { rightArm, leftArm, legs } = farmer.userData, held = new THREE.Group(); held.scale.setScalar(1.25); rightArm.add(held);
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 4, 3), new THREE.MeshBasicMaterial({ color: 0x42bfff }), 44);
  spray.name = 'Watering Can Droplet Stream'; spray.frustumCulled = false; scene.add(spray);
  const dummy = new THREE.Object3D(), spout = new THREE.Vector3(), position = new THREE.Vector3(), target = new THREE.Vector3();
  let tool = -1, initialized = false;
  function update(delta) {
    const p = state.player;
    farmer.visible = !state.driving && !state.firstPerson; farmer.position.set(p.x, .2, p.z); farmer.rotation.y = Math.PI - p.yaw;
    rightArm.rotation.x = -.25 - Math.sin(p.swing * Math.PI) * .65; leftArm.rotation.x = -.3;
    legs.forEach((leg, i) => { leg.rotation.x = Math.sin(p.stride * 1.7 + i * Math.PI) * .22; });
    if (tool !== state.tool) { held.clear(); held.add(buildHandTool(state.tool)); tool = state.tool; }
    applyHeldToolPose(held, tool, p.swing);
    spray.visible = farmer.visible && state.tool === 2 && p.swing > 0 && state.aim >= 0;
    if (spray.visible) {
      farmer.updateMatrixWorld(true); spout.set(.415, .317, 0).applyMatrix4(held.children[0].matrixWorld);
      const cell = state.cells[state.aim];
      for (let i = 0; i < 44; i++) {
        const t = (i / 44 + state.totalTime * 1.4) % 1;
        dummy.position.set(spout.x + (cell.x - spout.x) * t + Math.sin(i * 2.4) * t * .6,
          spout.y * (1 - t) + .3 * t + Math.sin(t * Math.PI) * .4,
          spout.z + (cell.z - spout.z) * t + Math.cos(i * 2.4) * t * .6);
        dummy.scale.set(1, 1.8, 1); dummy.updateMatrix(); spray.setMatrixAt(i, dummy.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;
    }
    aim(state, position, target);
    camera.position.lerp(position, !initialized || state.screenshot ? 1 : 1 - Math.exp(-18 * delta));
    camera.position.y = Math.max(.75, camera.position.y); camera.lookAt(target); camera.updateMatrixWorld(true); initialized = true;
  }
  return { farmer, spray, update, snap() { initialized = false; update(1 / 60); } };
}
export function toggleCamera(state) { state.firstPerson = !state.firstPerson; return state.firstPerson ? 'FIRST PERSON' : 'THIRD PERSON'; }
export function startToolSwing(state) {
  if (state.player.swing > 0) return false;
  state.player.swing = 1; return true;
}
export function advanceToolSwing(state, delta) { state.player.swing = Math.max(0, state.player.swing - delta * (state.upgrades.tools ? 5 : 3.6)); }
export function applyMouseLook(state, dx, dy) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
  state.player.yaw += dx * .003;
  if (state.firstPerson) state.player.pitch = clamp(state.player.pitch - dy * .003, -72 * Math.PI / 180, 84 * Math.PI / 180);
  else state.player.orbitPitch = clamp(state.player.orbitPitch + dy * .003, -42 * Math.PI / 180, 72 * Math.PI / 180);
}
export function trapModalFocus(event) {
  const buttons = [...document.querySelectorAll('.modal.is-open button:not(:disabled)')];
  if (!buttons.length) return;
  const i = buttons.indexOf(document.activeElement), direction = event.shiftKey ? -1 : 1;
  buttons[(i + direction + buttons.length) % buttons.length].focus(); event.preventDefault();
}
export function createUnifiedInput(canvas, state, dispatch) {
  const keys = new Set(), pointer = { x: 0, y: 0, moved: false, right: false }, removers = [];
  const bind = (target, type, handler, options) => {
    target.addEventListener(type, handler, options); removers.push(() => target.removeEventListener(type, handler, options));
  };
  function release() {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    state.locked = false; pointer.right = false;
  }
  bind(window, 'keydown', event => {
    if (event.code === 'Tab' && state.panel) { trapModalFocus(event); return; }
    if (/^(Space|Key[WASDFVBGNLEHM]|Escape|Arrow|Digit|Bracket)/.test(event.code)) event.preventDefault();
    keys.add(event.code);
    if (event.repeat) return;
    if (event.code === 'Escape') { release(); if (state.panel) dispatch('close'); return; }
    if (!state.started) { if (event.code === 'Space') dispatch('start'); return; }
    const action = { KeyF: 'drive', KeyV: 'view', KeyB: 'shop', KeyG: 'granary', KeyN: 'almanac', KeyL: 'night', KeyE: 'interact', KeyH: 'help', KeyM: 'mute', Slash: 'help' }[event.code];
    if (action) dispatch(action);
    if (state.panel) { release(); return; }
    if (event.code === 'Space') dispatch('work');
    if (/^Digit[1-6]$/.test(event.code)) {
      const n = Number(event.code.slice(-1)) - 1;
      if (state.driving && n < 4) dispatch('mode', String(n));
      else if (!state.driving) dispatch('tool', String(TOOL_KEYS[n]));
    }
    if (event.code === 'Digit0') dispatch('speed', '0');
    if (event.code.startsWith('Bracket')) {
      const speeds = [0, 1, 2, 4], i = speeds.indexOf(state.speed) + (event.code === 'BracketRight' ? 1 : -1);
      dispatch('speed', String(speeds[clamp(i, 0, 3)]));
    }
  });
  bind(window, 'keyup', event => keys.delete(event.code));
  bind(window, 'blur', () => { keys.clear(); pointer.right = false; state.working = false; });
  bind(document, 'pointerlockchange', () => {
    state.locked = document.pointerLockElement === canvas;
    if (!state.locked) { pointer.right = false; keys.clear(); }
  });
  bind(document, 'pointerlockerror', () => { state.locked = false; });
  bind(document, 'mousemove', event => {
    const rect = canvas.getBoundingClientRect();
    if (event.target === canvas || state.locked) {
      pointer.x = (event.clientX - rect.left) / rect.width * 2 - 1; pointer.y = -(event.clientY - rect.top) / rect.height * 2 + 1; pointer.moved = true;
    }
    if (state.started && !state.panel && (state.locked || pointer.right)) applyMouseLook(state, event.movementX, event.movementY);
  });
  bind(canvas, 'mousedown', event => {
    if (!state.started || state.panel) return;
    if (event.button === 2) pointer.right = true;
    if (event.button !== 0) return;
    if (!state.locked) { try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch {} }
    dispatch('work');
  });
  bind(window, 'mouseup', () => { pointer.right = false; }); bind(canvas, 'contextmenu', event => event.preventDefault());
  bind(canvas, 'wheel', event => {
    event.preventDefault();
    if (!state.started || state.panel) return;
    const list = state.driving ? [0, 1, 2, 3] : TOOL_KEYS, current = state.driving ? state.mode : state.tool;
    const next = (Math.max(0, list.indexOf(current)) + (event.deltaY > 0 ? 1 : -1) + list.length) % list.length;
    dispatch(state.driving ? 'mode' : 'tool', String(list[next]));
  }, { passive: false });
  return { keys, pointer, release, update(delta) {
    if (state.panel) { release(); keys.clear(); return; }
    if (!state.started) return;
    const dx = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')), dy = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'));
    if (dx || dy) applyMouseLook(state, dx * delta * 420, dy * delta * 420);
  }, dispose() { release(); removers.forEach(remove => remove()); keys.clear(); } };
}
function contextZone(state) {
  const actor = state.driving ? state.vehicle : state.player;
  for (const name of ['fuel', 'silo', 'coop', 'pen']) {
    const site = SITES[name], front = name === 'silo' ? 9 : name === 'coop' ? 10 : 0;
    if (Math.hypot(actor.x - site.x, actor.z - site.z - front) < (name === 'pen' ? 13 : 9)) return name;
  }
  if (!state.driving && Math.hypot(actor.x - state.vehicle.x, actor.z - state.vehicle.z) < 8) return 'machine';
  return 'field';
}
export function contextHint(state) {
  return { fuel: '[E] DIESEL REFILL / $3 GAL', silo: '[E] GRAIN SILO / [G] LEDGER', coop: '[E] COUNTRY CO-OP',
    pen: '[E] FEED / COLLECT BARN', machine: '[F] ENTER MACHINE',
    field: state.driving ? '[WASD] DRIVE / [SPACE] WORK / [V] VIEW' : '[WASD] WALK / [V] VIEW / 2x2 PLOTS' }[contextZone(state)];
}
export function createWorldInteractions(state, catalog, camera, input, services) {
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.2), point = new THREE.Vector3(), ndc = new THREE.Vector2();
  function updateAim() {
    if (state.screenshot || state.panel) return;
    const centered = state.locked || state.firstPerson || !input.pointer.moved;
    ndc.set(centered ? 0 : input.pointer.x, centered ? 0 : input.pointer.y); ray.setFromCamera(ndc, camera);
    state.aim = -1; state.aimObject = null;
    const actor = state.driving ? state.vehicle : state.player, distance = p => Math.hypot(actor.x - p.x, actor.z - p.z);
    if (ray.ray.intersectPlane(plane, point) && distance(point) <= 7) {
      const cell = nearestCell(state, point.x, point.z); if (cell) state.aim = cell.id;
    }
    const candidates = state.animals.map(a => ({ ...a, kind: 'animal', radius: 2 }));
    if (!state.driving) candidates.push({ ...state.vehicle, kind: 'machine', radius: 3.5 });
    for (const object of candidates) {
      if (distance(object) > 8) continue;
      if (ray.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(object.x, 1.2, object.z), object.radius), point)) {
        state.aimObject = object; state.aim = -1; break;
      }
    }
  }
  function useTool() {
    if (!state.started || state.panel || state.driving || !startToolSwing(state)) return;
    updateAim(); let result;
    if (state.tool === 6) result = toggleDriving(state);
    else if (state.tool === 5) {
      const animal = state.animals.find(a => a.id === state.aimObject?.id && state.aimObject.kind === 'animal');
      result = animal ? feedLivestock(state, animal) : { ok: false, text: 'Aim at an animal to feed' };
    } else result = applyHandTool(state, catalog, state.cells[state.aim]);
    announce(state, result.text || result.reason);
    if (result.ok && result.x !== undefined) {
      for (const plot of result.plots || [result]) services.effects.emit(plot.x, .8, plot.z, state.tool, 12);
      services.audio.play(state.tool); services.floating.add(result.text, result.x, 2.8, result.z);
    }
    services.refresh();
  }
  function interact() {
    const zone = contextZone(state);
    if (state.aimObject?.kind === 'animal' || zone === 'pen') {
      const animal = state.animals.find(a => a.id === state.aimObject?.id);
      announce(state, (animal?.ready || (!animal && state.animals.some(a => a.ready)) ? collectLivestock(state, catalog, animal) : feedLivestock(state, animal)).text);
    } else if (zone === 'fuel') announce(state, buySupply(state, catalog, 'supply', 'diesel', 20).text);
    else if (zone === 'silo' && state.driving) { state.vehicle.cargo = 0; announce(state, 'GRAIN UNLOADED / INVENTORY COUNTED ON HARVEST'); }
    else if (zone === 'silo') state.panel = 'granary';
    else if (zone === 'coop') state.panel = 'shop';
    else if (zone === 'machine') announce(state, toggleDriving(state).text);
    else announce(state, 'B CO-OP / N ALMANAC / G GRANARY');
    state.revision++; services.refresh();
  }
  return { updateAim, useTool, interact, prompt: () => contextHint(state) };
}
