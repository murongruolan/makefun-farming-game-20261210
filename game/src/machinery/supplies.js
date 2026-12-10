export function createMachineSupplyStation(scene, state) {
  const root = new THREE.Group();
  root.position.set(28, 0, -5);
  scene.add(root);
  box(root, 3.4, 0.12, 4.4, 0x8b8b71, 0, 0.06, 0);
  box(root, 1.2, 2.2, 0.9, 0x855342, 0, 1.2, 0);
  box(root, 1.3, 0.8, 1, 0xe0d4ab, 0, 2.5, 0);
  label(root, 'DIESEL', 0, 2.55, 0.52, 1.2);
  label(root, 'GAL', 0, 1.7, 0.47, 0.75);
  label(root, '$3 / GAL', 0, 3.35, 0, 2.5);
  for (const side of [-1, 1]) {
    box(root, 0.1, 1.3, 0.1, 0xc7b879, side * 1.05, 0.65, 1.7);
  }
  const hose = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.045, 6, 16, Math.PI * 1.5), material(0x3c463d));
  hose.position.set(0.75, 1.4, 0);
  root.add(hose);
  box(root, 0.14, 0.45, 0.12, 0xb8b39a, 1.35, 1.6, 0);
  const auger = new THREE.Group();
  auger.position.set(-31.5, 0, -9);
  root.add(auger);
  const pipe = cylinder(auger, 0.25, 7, 0x9aab98, 0, 3.1, 0);
  pipe.rotation.z = -0.65;
  box(auger, 2, 0.45, 2, 0x7b876b, -1.8, 0.2, 0);
  return {
    root,
    update(time) {
      hose.rotation.z = Math.sin(time * 0.3) * 0.025;
    },
  };
}

export function nearFuelPump(state) {
  const actor = state.driving ? state.vehicle : state.player;
  return Math.hypot(actor.x - 28, actor.z + 5) < 6;
}

export function refuelMachine(state, catalog) {
  if (!nearFuelPump(state)) {
    return { ok: false, text: 'Visit the diesel pump beside the co-op' };
  }
  const available = Math.floor(catalog.machines[state.vehicleTier].tank - state.diesel);
  const affordable = Math.floor(state.money / catalog.dieselPrice);
  const quantity = Math.min(available, affordable, 25);
  if (quantity <= 0) {
    return { ok: false, text: available <= 0 ? 'Tank is full' : 'Not enough cash for fuel' };
  }
  return buySupply(state, catalog, 'diesel', quantity);
}

export function unloadMachine(state) {
  const near = Math.hypot(state.vehicle.x + 3.5, state.vehicle.z + 12) < 9;
  if (!near) return { ok: false, text: 'Park beside the grain silo to unload' };
  if (state.vehicle.cargo <= 0) return { ok: false, text: 'Grain tank is empty' };
  const amount = state.vehicle.cargo;
  state.vehicle.cargo = 0;
  return {
    ok: true,
    text: amount + ' BU transferred to granary ledger',
  };
}

export function supplyStatus(state, catalog) {
  const spec = catalog.machines[state.vehicleTier];
  const fraction = state.diesel / spec.tank;
  return {
    fuel: state.diesel,
    capacity: spec.tank,
    fraction,
    low: fraction < 0.2,
    empty: fraction <= 0,
    pumpNearby: nearFuelPump(state),
    cargo: state.vehicle.cargo,
  };
}

export function supplyPrompt(state) {
  if (nearFuelPump(state)) return '[E] REFUEL / $3 PER GAL';
  const actor = state.driving ? state.vehicle : state.player;
  if (Math.hypot(actor.x + 3.5, actor.z + 12) < 8 && state.driving) {
    return '[E] UNLOAD GRAIN TANK';
  }
  return '';
}

export function supplyWarnings(state, catalog) {
  const warnings = [];
  const status = supplyStatus(state, catalog);
  if (status.empty) warnings.push('NO DIESEL: co-op delivery remains available [B]');
  else if (status.low) warnings.push('LOW DIESEL: visit the pump or order at co-op');
  if (state.inventory.fertilizer === 0) warnings.push('Fertilizer stock empty');
  if (state.seeds[state.selectedCrop] === 0) warnings.push('Selected seeds empty');
  return warnings;
}

export function cargoCapacity(state) {
  return [80, 200, 480][state.vehicleTier];
}

export function refuelEstimate(state, catalog, requested = 25) {
  const tank = catalog.machines[state.vehicleTier].tank;
  const space = Math.max(0, Math.floor(tank - state.diesel));
  const affordable = Math.floor(state.money / catalog.dieselPrice);
  const gallons = Math.min(space, affordable, requested);
  return {
    gallons,
    price: gallons * catalog.dieselPrice,
    tankAfter: state.diesel + gallons,
    capacity: tank,
  };
}

export function cargoStatus(state) {
  const capacity = cargoCapacity(state);
  return {
    amount: state.vehicle.cargo,
    capacity,
    fraction: state.vehicle.cargo / capacity,
  };
}

import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, label, material } from '../world/sky.js';
import { buySupply } from '../simulation/market.js';
