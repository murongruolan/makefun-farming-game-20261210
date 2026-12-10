import * as THREE from '../../vendor/three.module.min.js';
import { nearestCell, applyHandTool } from '../simulation/crops.js';
import { feedLivestock, collectLivestock } from '../simulation/livestock.js';
import { buySupply } from '../simulation/market.js';
import { toggleDriving } from '../machinery/physics.js';
import { startToolSwing } from '../machinery/hands.js';
import { announce } from './state.js';
import { SITES } from './catalog.js';

export function createWorldInteractions(state, catalog, camera, input, services) {
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.2);
  const point = new THREE.Vector3(), ndc = new THREE.Vector2();
  function updateAim() {
    if (state.screenshot || state.panel) return;
    const centered = state.locked || state.firstPerson || !input.pointer.moved;
    ndc.set(centered ? 0 : input.pointer.x, centered ? 0 : input.pointer.y);
    ray.setFromCamera(ndc, camera);
    state.aim = -1; state.aimObject = null;
    const actor = state.driving ? state.vehicle : state.player;
    const distance = p => Math.hypot(actor.x - p.x, actor.z - p.z);
    if (ray.ray.intersectPlane(plane, point) && distance(point) <= 7) {
      const cell = nearestCell(state, point.x, point.z);
      if (cell) state.aim = cell.id;
    }
    const candidates = state.animals.map(a => ({ ...a, kind: 'animal', radius: 2 }));
    if (!state.driving) candidates.push({ ...state.vehicle, kind: 'machine', radius: 3.5 });
    for (const object of candidates) {
      if (distance(object) > 8) continue;
      const sphere = new THREE.Sphere(new THREE.Vector3(object.x, 1.2, object.z), object.radius);
      if (ray.ray.intersectSphere(sphere, point)) { state.aimObject = object; state.aim = -1; break; }
    }
  }
  function useTool() {
    if (!state.started || state.panel || state.driving || !startToolSwing(state)) return;
    updateAim();
    let result;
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

export function contextZone(state) {
  const actor = state.driving ? state.vehicle : state.player;
  for (const name of ['fuel', 'silo', 'coop', 'pen']) {
    const site = SITES[name], front = name === 'silo' ? 9 : name === 'coop' ? 10 : 0;
    if (Math.hypot(actor.x - site.x, actor.z - site.z - front) < (name === 'pen' ? 13 : 9)) return name;
  }
  if (!state.driving && Math.hypot(actor.x - state.vehicle.x, actor.z - state.vehicle.z) < 8) return 'machine';
  return 'field';
}

export function contextHint(state) {
  return { fuel: '[E] DIESEL REFILL / $3 GAL', silo: '[E] GRAIN SILO / [G] LEDGER',
    coop: '[E] COUNTRY CO-OP', pen: '[E] FEED / COLLECT BARN', machine: '[F] ENTER MACHINE',
    field: state.driving ? '[WASD] DRIVE / [SPACE] WORK / [V] VIEW' : '[WASD] WALK / [V] VIEW / 2x2 PLOTS' }[contextZone(state)];
}
