import { growCrops, createCropGeometryLibrary, applyFarmTool } from './crops.js';
import { tend, createLivestockModels, makeAnimal } from './animals.js';
import { drive, advanceWalking, createMachineFleet, createFirstPersonCab, createImplementController } from './machines.js';
import { advanceCalendar, finishDay, beginDayWeather, updateWeather } from './calendar.js';
import { createCatalog, createGameState, assertState, synchronizeContracts, createSaveStorage, safeStorage, farmNetWorth } from './market.js';
import { buildWorld, buildFields, buildBarn, buildCoop, buildValley, toolEffects, updateSky } from './world.js';
import { createBlockFarmer, createFarmerCamera, createFirstPersonTools, createUnifiedInput, createWorldInteractions, advanceToolSwing } from './camera.js';
import { hud, fieldGuide, worldLabels, hudActions, farmAudio, ambience as seasonalAmbience } from './ui.js';

export function bootFarm() {
  const query = new URLSearchParams(location.search), catalog = createCatalog(), state = createGameState(Number(query.get('seed')) || 1210);
  configureScreenshotStage(state, catalog, query); synchronizeContracts(state, catalog);
  const host = document.getElementById('hud'), world = buildWorld(document.getElementById('world'));
  const { scene, camera, renderer } = world;
  const terrain = buildFields(scene, state), crops = createCropGeometryLibrary(scene, state);
  const buildings = buildBarn(scene, state), livestock = createLivestockModels(scene, state);
  const coop = buildCoop(scene, state, createBlockFarmer), scenery = buildValley(scene, state, terrain);
  const effects = toolEffects(scene, state), fleet = createMachineFleet(scene, state, catalog);
  const cab = createFirstPersonCab(scene, state, catalog), hands = createFirstPersonTools(camera, state), farmerCamera = createFarmerCamera(scene, camera, state);
  const audio = farmAudio(), ambience = seasonalAmbience(audio, state), storage = createSaveStorage(safeStorage());
  const floating = worldLabels(host, camera, state), views = [...hud(host, state, catalog), fieldGuide(host, state, storage)];
  let controls, interactions, rendered = -1;
  function refresh() {
    if (state.panel) controls?.release();
    if (rendered !== state.revision) { terrain.sync(); crops.sync(); fleet.sync(); livestock.sync(); rendered = state.revision; }
    host.classList.toggle('has-modal', Boolean(state.panel)); views.forEach(v => v.update());
  }
  const grow = days => { updateWeather(state, days); growCrops(state, catalog, days); tend(state, days); };
  const newDay = () => { beginDayWeather(state); synchronizeContracts(state, catalog); storage.save(state); };
  function nextDay() { if (state.started) { finishDay(state, catalog, grow); newDay(); refresh(); } }
  function diagnostics() { return { version: '6.0', ok: assertState(state), acres: state.acres, cells: state.cells.length, locked: state.locked, render: { ...renderer.info.render } }; }
  const bindings = hudActions(host, state, catalog, { audio, storage, refresh, nextDay, diagnostics, camera: farmerCamera,
    useTool: () => interactions.useTool(), interact: () => interactions.interact() });
  controls = createUnifiedInput(renderer.domElement, state, bindings.action);
  interactions = createWorldInteractions(state, catalog, camera, controls, { effects, audio, floating, refresh });
  const implementsController = createImplementController(state, catalog, effects, audio, floating), director = createScreenshotDirector(state, effects, floating);
  function update(delta) {
    state.totalTime += delta; state.noticeTime = Math.max(0, state.noticeTime - delta);
    if (!state.screenshot) {
      controls.update(delta);
      if (advanceCalendar(state, catalog, delta, grow)) newDay();
      drive(state, catalog, controls, delta); advanceWalking(state, controls, delta); advanceToolSwing(state, delta); implementsController.update(delta);
      if (state.started && state.totalTime > state.autosaveAt + 30) { storage.save(state); state.autosaveAt = state.totalTime; }
    }
    director.update(delta); effects.update(delta); ambience.update(delta);
  }
  function render(alpha, delta) {
    farmerCamera.update(delta); interactions.updateAim();
    buildings.update(state.totalTime); livestock.update(state.totalTime); coop.update(state.totalTime); scenery.update(state.totalTime);
    crops.update(state.totalTime); fleet.update(delta); cab.update(); hands.update(); updateSky(world, state); refresh();
    floating.update(delta, interactions.prompt()); renderer.render(scene, camera);
  }
  const loop = createFixedLoop(update, render);
  refresh(); farmerCamera.snap(); loop.start(); document.body.dataset.ready = 'true';
  return { state, catalog, world, loop, refresh, bindings, controls, interactions, farmerCamera, hands, cab, fleet, effects, diagnostics };
}

export function createFixedLoop(update, render) {
  let running = false, previous = 0, accumulator = 0, frame;
  function tick(now) {
    if (!running) return;
    const delta = Math.min(.1, (now - previous) / 1000); previous = now; accumulator += delta;
    while (accumulator >= 1 / 60) { update(1 / 60); accumulator -= 1 / 60; }
    render(accumulator * 60, delta); frame = requestAnimationFrame(tick);
  }
  return { start() { if (running) return; running = true; previous = performance.now(); frame = requestAnimationFrame(tick); },
    stop() { running = false; cancelAnimationFrame(frame); },
    step(count = 1) { for (let i = 0; i < count; i++) update(1 / 60); render(0, 1 / 60); }, get running() { return running; } };
}
export function configureScreenshotStage(state, catalog, query) {
  const shot = query.get('shot'), index = ['cover', 'cab', 'market', 'ledger'].indexOf(shot);
  if (index < 0) return;
  Object.assign(state, { screenshot: shot, started: true, speed: 1, season: index, day: [4, 20, 30, 48][index],
    minute: [540, 1095, 810, 1110][index], weather: ['Sunny', 'Golden Dusk', 'Rain', 'Snow'][index], tool: 2, aim: 230,
    acres: [3, 6, 6, 9][index], money: [245, 1980, 2260, 0][index] });
  Object.assign(state.player, { x: -18, z: 46, yaw: 0, swing: .58 }); Object.assign(state.vehicle, { x: -42, z: 13, yaw: -.45 });
  const colors = ['wheat', 'pumpkin', 'sunflower', 'saffron', 'corn', 'tomato', 'melon', 'strawberry'];
  for (const cell of state.cells) {
    cell.unlocked = cell.acre < state.acres; cell.crop = colors[(Math.floor(cell.col / 3) + cell.acre * 2) % 8]; cell.growth = 1;
    if (shot === 'cover' && cell.acre === 0) { cell.crop = cell.row < 5 ? null : 'wheat'; cell.growth = .15; }
    if (shot === 'cover' && cell.acre === 1) {
      if (cell.row < 3) cell.growth = .65;
      if (cell.col < 3) { cell.crop = cell.row < 3 ? 'sunflower' : 'pumpkin'; cell.growth = 1; }
      if (cell.col >= 3 && cell.col < 6 && cell.row < 3) { cell.crop = 'wheat'; cell.growth = 1; }
      if (cell.col >= 6 && cell.col < 9 && cell.row > 4) cell.crop = cell.row % 2 ? 'tomato' : 'strawberry';
      if (cell.col >= 9) cell.crop = 'saffron';
    }
    if (shot === 'cover' && Math.hypot(cell.x + 18, cell.z - 46) < 7) cell.growth = .12;
    if (shot === 'market') cell.moisture = 1;
    if (shot === 'ledger') { cell.crop = cell.acre === 0 ? 'kale' : null; cell.growth = .3; cell.greenhouse = cell.acre === 0; }
  }
  if (shot === 'cover') {
    Object.assign(state.inventory, { wheat: 14, pumpkin: 4, eggs: 3, wool: 1, cheese: 2, milk: 2 });
    state.animals.push(makeAnimal('cow', 2), makeAnimal('sheep', 3));
    state.animals[1].ready = 2; state.animals[2].ready = 2; state.animals[3].ready = 1;
    for (const id of [230, 231, 242, 243]) {
      const cell = state.cells[id]; cell.crop = 'corn'; cell.growth = .18; cell.fertility = 1; applyFarmTool(state, catalog, cell, 2);
    }
    synchronizeContracts(state, catalog); state.contracts[0].status = 'accepted';
  }
  if (shot === 'cab') {
    Object.assign(state, { vehicleTier: 2, driving: true, firstPerson: false, mode: 3, working: true, diesel: 112 });
    Object.assign(state.vehicle, { x: 36, z: 42, yaw: Math.PI - .12, velocity: 10.4 });
    for (const cell of state.cells) {
      cell.crop = ['wheat', 'sunflower', 'melon', 'pumpkin'][cell.col < 7 ? 0 : cell.col < 9 ? 1 : cell.col < 10 ? 2 : 3];
      if (Math.abs(cell.x - 36) < 18.4 && cell.z < 47) { cell.crop = null; cell.growth = 0; cell.tilled = false; }
    }
    state.inventory.wheat = 34; state.inventory.turnip = 8;
  }
  if (shot === 'market') { state.panel = 'almanac'; state.selectedCrop = 'saffron'; state.roiPage = 3; }
  if (shot === 'ledger') {
    state.panel = 'granary'; state.vehicleTier = 2; state.upgrades = { greenhouse: true, mill: true, loft: true, lanterns: true };
    state.animals = ['hen', 'hen', 'hen', 'hen', 'pig', 'pig', 'pig', 'cow', 'cow', 'sheep', 'sheep'].map(makeAnimal);
    Object.assign(state.inventory, { wheat: 48, corn: 12, eggs: 14, meat: 4, milk: 8, wool: 6 });
    Object.keys(catalog.artisan).forEach((key, i) => { state.inventory[key] = [12, 6, 8, 4, 6, 3, 4, 3, 4, 2, 6, 4][i]; });
    state.ledger = Array.from({ length: 48 }, (_, i) => {
      const net = [560, 1180, 1620, 960][Math.floor(i / 12)] / 12;
      return { day: i + 1, season: catalog.seasons[Math.floor(i / 12)], earned: net + 10, spent: 10, harvested: 12, net };
    });
    state.lifetime.harvested = 724; state.money = 18640 - farmNetWorth(state, catalog);
  }
  state.revision++;
}
export function createScreenshotDirector(state, effects, floating) {
  if (state.screenshot === 'cover') {
    floating.add('WATERING 2x2! / +50% GROWTH', -36, 3, 45, true, 'action-label');
    floating.add('RIPE / PUMPKIN & SUNFLOWER', 43, 5, 36, true);
    floating.add('EGG! +$12 / MILK! +$22 / WOOL! +$28', -67, 4, -5, true, 'barn-label');
  }
  if (state.screenshot === 'cab') floating.add('FESTIVAL HARVEST +$504 (+42 BU)', 36, 26, 0, true, 'harvest-banner');
  let elapsed = 0;
  return { update(delta) {
    if (!state.screenshot) return;
    elapsed += delta;
    if (state.screenshot === 'cover') state.player.swing = .58;
    if (elapsed > .12 && ['cover', 'cab'].includes(state.screenshot)) {
      elapsed = 0;
      const cell = state.cells[state.aim];
      if (state.screenshot === 'cover') effects.emit(cell.x, .5, cell.z, 2, 12);
      else effects.emit(state.vehicle.x, 2.8, state.vehicle.z + 4, 4, 35);
    }
  } };
}

if (typeof document !== 'undefined') globalThis.harvest = bootFarm();
