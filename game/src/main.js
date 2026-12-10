import { advanceCropGrowth } from './simulation/crops.js';
import { advanceCalendar, finishDay } from './simulation/calendar.js';
import { updateWeather, beginDayWeather } from './simulation/weather.js';
import { advanceLivestock } from './simulation/livestock.js';
import { synchronizeContracts } from './simulation/contracts.js';
import { granaryInventory, seasonTally } from './simulation/accounting.js';
import { createSunnyWorld, updateSky } from './world/sky.js';
import { createAcreTerrain } from './world/terrain.js';
import { createCropGeometryLibrary } from './world/crops.js';
import { buildFarmsteadBuildings } from './world/buildings.js';
import { createLivestockModels } from './world/livestock.js';
import { createCountryCoop } from './world/store.js';
import { createValleyScenery } from './world/scenery.js';
import { createFieldEffects } from './world/effects.js';
import { createMachineFleet } from './machinery/models.js';
import { advanceVehicle, advanceWalking } from './machinery/physics.js';
import { createImplementController } from './machinery/implements.js';
import { createFirstPersonCab } from './machinery/cab.js';
import { createFirstPersonTools, advanceToolSwing } from './machinery/hands.js';
import { createFarmerCamera } from './machinery/farmer-camera.js';
import { createTopStatusBar } from './ui/topbar.js';
import { createAdaptiveToolbar } from './ui/toolbar.js';
import { createHomesteadMap } from './ui/minimap.js';
import { createHomesteadAlmanac } from './ui/almanac.js';
import { createCoopMarket } from './ui/shop.js';
import { createGranaryLedger } from './ui/ledger.js';
import { createOpeningGuide } from './ui/intro.js';
import { createUnifiedInput } from './ui/input.js';
import { bindHudActions } from './ui/bindings.js';
import { configureScreenshotStage, createScreenshotDirector } from './ui/stages.js';
import { createWorldFloatingLayer } from './ui/floating.js';
import { createFarmAudio } from './audio/synthesis.js';
import { createSeasonalAmbience } from './audio/ambience.js';
import { createCatalog } from './core/catalog.js';
import { createGameState, assertState } from './core/state.js';
import { createSaveStorage, safeStorage } from './core/storage.js';
import { createFixedLoop } from './core/loop.js';
import { createWorldInteractions } from './core/interactions.js';

export function bootHarvestHorizon() {
  const query = new URLSearchParams(location.search), catalog = createCatalog();
  const state = createGameState(Number(query.get('seed')) || 1210);
  configureScreenshotStage(state, catalog, query); synchronizeContracts(state, catalog);
  const host = document.getElementById('hud'), world = createSunnyWorld(document.getElementById('world'));
  const terrain = createAcreTerrain(world.scene, state), crops = createCropGeometryLibrary(world.scene, state);
  const buildings = buildFarmsteadBuildings(world.scene), livestock = createLivestockModels(world.scene, state);
  const coop = createCountryCoop(world.scene), scenery = createValleyScenery(world.scene, state, terrain);
  const effects = createFieldEffects(world.scene, state), fleet = createMachineFleet(world.scene, state, catalog);
  const cab = createFirstPersonCab(world.scene, state, catalog), hands = createFirstPersonTools(world.camera, state);
  const farmerCamera = createFarmerCamera(world.scene, world.camera, state);
  const audio = createFarmAudio(), ambience = createSeasonalAmbience(audio, state), storage = createSaveStorage(safeStorage());
  const floating = createWorldFloatingLayer(host, world.camera, state);
  const views = [createTopStatusBar(host, state, catalog), createAdaptiveToolbar(host, state, catalog),
    createHomesteadMap(host, state, catalog), createHomesteadAlmanac(host, state, catalog),
    createCoopMarket(host, state, catalog), createGranaryLedger(host, state, catalog), createOpeningGuide(host, state, storage)];
  let controls, interactions, rendered = -1;
  function refresh() {
    if (state.panel) controls?.release();
    if (rendered !== state.revision) {
      terrain.sync(); crops.sync(); fleet.sync(); livestock.sync(); rendered = state.revision;
    }
    host.classList.toggle('has-modal', Boolean(state.panel)); views.forEach(v => v.update());
  }
  const grow = days => { updateWeather(state, days); advanceCropGrowth(state, catalog, days); advanceLivestock(state, days); };
  const newDay = () => { beginDayWeather(state); synchronizeContracts(state, catalog); storage.save(state); };
  function nextDay() { if (state.started) { finishDay(state, catalog, grow); newDay(); refresh(); } }
  function diagnostics() {
    return { version: '4.0', ok: assertState(state), day: state.day, season: state.season, acres: state.acres,
      cells: state.cells.length, grain: granaryInventory(state, catalog), tally: seasonTally(state, catalog),
      pointer: { locked: state.locked, pitch: state.player.pitch, orbitPitch: state.player.orbitPitch },
      webgl: world.renderer.getContext().getParameter(world.renderer.getContext().VERSION),
      render: { ...world.renderer.info.render } };
  }
  const bindings = bindHudActions(host, state, catalog, { audio, storage, refresh, nextDay, diagnostics,
    camera: farmerCamera, useTool: () => interactions.useTool(), interact: () => interactions.interact() });
  controls = createUnifiedInput(world.renderer.domElement, state, bindings.action);
  interactions = createWorldInteractions(state, catalog, world.camera, controls, { effects, audio, floating, refresh });
  const implementsController = createImplementController(state, catalog, effects, audio, floating);
  const director = createScreenshotDirector(state, effects, floating);
  function update(delta) {
    state.totalTime += delta; state.noticeTime = Math.max(0, state.noticeTime - delta); state.lockNotice -= delta;
    if (!state.screenshot) {
      controls.update(delta);
      if (advanceCalendar(state, catalog, delta, grow)) newDay();
      advanceVehicle(state, catalog, controls, delta); advanceWalking(state, controls, delta);
      advanceToolSwing(state, delta); implementsController.update(delta);
      if (state.started && state.totalTime > state.autosaveAt + 30) { storage.save(state); state.autosaveAt = state.totalTime; }
    }
    director.update(delta); effects.update(delta); ambience.update(delta);
  }
  function render(alpha, delta) {
    farmerCamera.update(delta); interactions.updateAim();
    buildings.update(state.totalTime); livestock.update(state.totalTime); coop.update(state.totalTime);
    scenery.update(state.totalTime); crops.update(state.totalTime); fleet.update(state.totalTime, delta);
    cab.update(); hands.update(state.totalTime); updateSky(world, state); refresh();
    floating.update(delta, interactions.prompt()); world.renderer.render(world.scene, world.camera);
  }
  const loop = createFixedLoop(update, render);
  refresh(); farmerCamera.snap(); loop.start(); document.body.dataset.ready = 'true';
  return { state, catalog, world, loop, refresh, bindings, controls, interactions, farmerCamera, hands, cab, fleet, effects, diagnostics };
}

globalThis.harvest = bootHarvestHorizon();
