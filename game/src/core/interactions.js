export function createWorldInteractions(state, catalog, camera, input, services) {
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2);
  const point = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  function updateAim() {
    if (state.screenshot || state.panel) return;
    const player = state.player;
    let target = null;
    if (input.pointer.moved || state.firstPerson) {
      pointer.set(state.firstPerson ? 0 : input.pointer.x, state.firstPerson ? 0 : input.pointer.y);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(plane, point)) {
        const distance = Math.hypot(player.x - point.x, player.z - point.z);
        if (distance <= 5.5) target = nearestCell(state, point.x, point.z, 1.6);
      }
    } else {
      target = nearestCell(state, player.x + Math.sin(player.yaw) * 2.7, player.z - Math.cos(player.yaw) * 2.7, 3.3);
    }
    state.aim = target ? target.id : -1;
  }
  function useTool() {
    if (state.panel || state.driving || !state.started) return;
    if (!startToolSwing(state)) return;
    if (state.tool === 5) {
      const nearby = Math.hypot(state.player.x + 27, state.player.z + 5) < 10;
      announce(state, nearby ? feedLivestock(state).text : 'Walk to the livestock pen to feed animals');
      return;
    }
    updateAim();
    const result = applyFarmTool(state, catalog, state.cells[state.aim]);
    if (!result.ok) {
      announce(state, result.reason);
      return;
    }
    services.effects.emit(result.x, 0.6, result.z, effectForTool(state.tool), 24);
    services.audio.play(toolSoundName(state.tool));
    const callout = state.tool === 2 ? 'IRRIGATED / 1 PLOT' : state.tool === 4 ? 'HARVEST / +' + result.amount + ' BU / $' + result.value + ' VALUE' : result.text;
    services.floating.add(callout, result.x, 2, result.z);
    services.refresh();
  }
  function interact() {
    const zone = contextZone(state);
    if (zone === 'fuel') announce(state, refuelMachine(state, catalog).text);
    else if (zone === 'silo' && state.driving) announce(state, unloadMachine(state).text);
    else if (zone === 'silo') state.panel = 'granary';
    else if (zone === 'coop') state.panel = 'shop';
    else if (zone === 'pen') {
      const ready = state.animals.some((animal) => animal.ready > 0);
      announce(state, ready ? collectLivestock(state).text : feedLivestock(state).text);
    } else announce(state, 'Explore the fields / [B] co-op / [G] granary');
    state.revision += 1;
  }
  return { updateAim, useTool, interact, prompt: () => contextHint(state) };
}

export function contextZone(state) {
  const actor = state.driving ? state.vehicle : state.player;
  const distance = (x, z) => Math.hypot(actor.x - x, actor.z - z);
  if (distance(28, -5) < 5) return 'fuel';
  if (distance(-3.5, -12) < 7) return 'silo';
  if (distance(19, -7) < 8) return 'coop';
  if (distance(-27, -5) < 9) return 'pen';
  if (!state.driving && distance(state.vehicle.x, state.vehicle.z) < 7) return 'machine';
  return 'field';
}

export function contextHint(state) {
  const hints = {
    fuel: '[E] REFUEL / $3 PER GAL',
    silo: state.driving ? '[E] UNLOAD GRAIN / [G] LEDGER' : '[E] OPEN GRANARY LEDGER',
    coop: '[E] COUNTRY CO-OP / SEEDS, TRADE & UPGRADES',
    pen: '[E] FEED OR COLLECT / [4] FEED BUCKET',
    machine: '[F] ENTER MACHINE / [V] CHANGE VIEW',
    field: '',
  };
  return hints[contextZone(state)];
}

export function distanceToActor(state, x, z) {
  const actor = state.driving ? state.vehicle : state.player;
  return Math.hypot(actor.x - x, actor.z - z);
}

export function canReachField(state, cell) {
  return cell && cell.unlocked && distanceToActor(state, cell.x, cell.z) <= 5.5;
}

export function setAimCell(state, id) {
  const cell = state.cells[id];
  if (!canReachField(state, cell)) return false;
  state.aim = id;
  return true;
}

export function fieldContextDetails(state, catalog) {
  const cell = state.cells[state.aim];
  if (!cell) return null;
  const crop = cell.crop ? catalog.crops[cell.crop] : null;
  return {
    acre: cell.acre + 1,
    crop: crop?.name || 'Prepared soil',
    growth: Math.round(cell.growth * 100),
    water: Math.round(cell.moisture * 100),
    boosted: cell.fertility > 0,
    reachable: canReachField(state, cell),
    projectedYield: crop ? Math.round(crop.yield * (cell.fertility ? 1.5 : 1) * (cell.rotationBonus || 1)) : 0,
    rotationBonus: cell.rotationBonus || 1,
    greenhouse: Boolean(cell.greenhouse),
  };
}

import * as THREE from '../../vendor/three.module.min.js';
import { nearestCell } from '../simulation/initialize.js';
import { applyFarmTool } from '../simulation/crops.js';
import { feedLivestock, collectLivestock } from '../simulation/livestock.js';
import { announce } from './state.js';
import { startToolSwing } from '../machinery/hands.js';
import { toolSoundName } from '../audio/tools.js';
import { effectForTool } from '../world/effects.js';
import { refuelMachine, unloadMachine } from '../machinery/supplies.js';
