export function createFirstPersonCab(camera, state, catalog) {
  const renderer = createPanoramicCabFrameGauges(camera, state, catalog);
  return {
    ...renderer,
    readings: () => cabInstrumentReadings(state, catalog),
    safety: () => cabSafetyState(state),
    warnings: () => cabWarningMessages(state, catalog),
  };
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
  const yaw = state.vehicle.yaw + state.player.yaw;
  const pitch = -0.28 + state.player.pitch;
  const distance = Math.cos(pitch) * 25;
  return {
    x: eye.x + Math.sin(yaw) * distance,
    y: eye.y + Math.sin(pitch) * 25,
    z: eye.z - Math.cos(yaw) * distance,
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

export function cabWarningMessages(state, catalog) {
  const telemetry = cabTelemetry(state, catalog);
  const messages = [];
  if (telemetry.fuel <= 0) messages.push('ENGINE STOPPED / REFUEL');
  else if (telemetry.fuelFraction < 0.15) messages.push('LOW DIESEL / VISIT CO-OP');
  if (state.working && state.mode === 0 && state.seeds[state.selectedCrop] <= 0) messages.push('SEED HOPPER EMPTY');
  if (state.working && state.mode === 1 && state.inventory.fertilizer <= 0) messages.push('SPREADER EMPTY');
  if (state.panel && state.working) messages.push('PARK IMPLEMENT BEFORE TRADING');
  return messages;
}

export function cabViewDescription(state) {
  return {
    height: cabEyePosition(state).y,
    active: state.driving && state.firstPerson,
    steeringOffset: 'LOW LEFT',
    instrumentPosition: 'RIGHT / INDEPENDENT',
    sightline: 'PANORAMIC GLASS',
    headerVisible: state.mode === 3,
  };
}

export function cabFuelRange(state, catalog) {
  const spec = catalog.machines[state.vehicleTier];
  const burn = spec.burn * (state.working ? 2.2 : 1);
  return {
    gallons: state.diesel,
    capacity: spec.tank,
    estimatedSeconds: state.diesel / burn,
    refillCost: Math.ceil((spec.tank - state.diesel) * catalog.dieselPrice),
  };
}

export function cabInstrumentUnits() {
  return {
    diesel: 'GAL',
    speed: 'MPH',
    coverage: 'ROWS',
    cargo: 'BU',
    load: '%',
  };
}

export function cabOperationChecklist(state, catalog) {
  const safety = cabSafetyState(state);
  return {
    fuelReady: safety.fueled,
    view: safety.view,
    width: catalog.machines[state.vehicleTier].width,
    warnings: cabWarningMessages(state, catalog),
    range: cabFuelRange(state, catalog),
    units: cabInstrumentUnits(),
  };
}

import { createPanoramicCabFrameGauges } from './first-person-cab-frame-gauges.js';
import { machineSpeedMph } from './physics.js';
