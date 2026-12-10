export function bootHarvestHorizon() {
  const query = new URLSearchParams(location.search);
  const state = createGameState(Number(query.get('seed')) || 1210);
  const catalog = createCatalog();
  initializeFarm(state, catalog);
  configureScreenshotStage(state, catalog, query);
  const host = document.getElementById('hud');
  const world = createSunnyWorld(document.getElementById('world'));
  world.scene.add(world.camera);
  const terrain = createAcreTerrain(world.scene, state);
  const crops = createCropGeometryLibrary(world.scene, state);
  const buildings = buildFarmsteadBuildings(world.scene);
  const livestock = createLivestockModels(world.scene, state);
  const coop = createCountryCoop(world.scene);
  const seasons = createSeasonalScenery(world.scene, world, terrain, state);
  const effects = createFieldEffects(world.scene);
  const fleet = createMachineFleet(world.scene, state, catalog);
  const cab = createFirstPersonCab(world.camera, state, catalog);
  const hands = createFirstPersonTools(world.camera, state);
  const farmerCamera = createFarmerCamera(world.scene, world.camera, state);
  const supplies = createMachineSupplyStation(world.scene, state);
  const audio = createToolAudio();
  const engine = createDieselEngineAudio(audio, state, catalog);
  const ambience = createCountryAmbience(audio, state);
  const storage = createSaveStorage(safeStorage());
  const snapshots = createOfflineSnapshotService(state, catalog);
  const topbar = createTopStatusBar(host, state, catalog);
  const minimap = createAcreCalendar(host, state, catalog);
  const toolbar = createAdaptiveToolbar(host, state, catalog);
  const identity = createFieldIdentity(host);
  const objective = createFarmObjective(host, state);
  const guide = createOpeningGuide(host, state, storage);
  const help = createHelpPanel(host, state);
  const market = createCoopMarket(host, state, catalog);
  const ledger = createGranaryLedger(host, state, catalog);
  const floating = createWorldFloatingLayer(host, world.camera, state);
  const prompt = createContextPrompt(host, state, catalog);
  createUtilityButtons(host);
  const director = createScreenshotDirector(host, state, catalog, effects, floating);
  let renderedRevision = -1;
  let controls;
  let interactions;
  function refresh() {
    if (renderedRevision !== state.revision) {
      terrain.sync();
      crops.sync();
      fleet.sync();
      livestock.sync();
      renderedRevision = state.revision;
    }
    [topbar, minimap, toolbar, guide, help, market, ledger, objective].forEach((view) => view.update());
    identity.hidden = state.driving || state.firstPerson || Boolean(state.panel);
    host.classList.toggle('has-modal', Boolean(state.panel));
    host.classList.toggle('is-driving', state.driving);
  }
  function grow(days) {
    updateWeather(state, days);
    advanceCropGrowth(state, catalog, days);
    advanceLivestock(state, days);
  }
  function nextDay() {
    if (!state.started) return;
    finishDay(state, catalog, grow);
    resetDailyFeeding(state);
    beginDayWeather(state);
    storage.save(state);
    refresh();
  }
  const bindings = bindHudActions(host, state, catalog, {
    audio, storage, refresh,
    camera: farmerCamera,
    nextDay,
    useTool: () => interactions.useTool(),
    interact: () => interactions.interact(),
    export: () => snapshots.download(),
  });
  controls = createUnifiedInput(world.renderer.domElement, state, bindings.action);
  interactions = createWorldInteractions(state, catalog, world.camera, controls, { effects, audio, floating, refresh });
  const implementsController = createImplementController(state, catalog, effects, audio, floating);
  function update(delta) {
    state.totalTime += delta;
    state.noticeTime = Math.max(0, state.noticeTime - delta);
    if (!state.screenshot) {
      const day = state.day;
      const days = advanceCalendar(state, catalog, delta, grow) || 0;
      grow(days);
      if (day !== state.day) {
        resetDailyFeeding(state);
        beginDayWeather(state);
      }
      advanceVehicle(state, catalog, controls, delta);
      advanceWalking(state, controls, delta);
      advanceToolSwing(state, delta);
      interactions.updateAim();
      implementsController.update(delta);
      autosave(state, storage);
    }
    director.update(delta);
    effects.update(delta, state);
    engine.update();
    ambience.update(delta);
  }
  function render(alpha, delta) {
    farmerCamera.update(delta);
    buildings.update(state.totalTime);
    livestock.update(state.totalTime);
    coop.update(state.totalTime);
    seasons.update(state.totalTime, delta);
    crops.update(state.totalTime);
    supplies.update(state.totalTime);
    fleet.update(state.totalTime, delta);
    cab.update();
    hands.update(state.totalTime);
    updateSky(world, delta, state);
    refresh();
    floating.update(delta);
    prompt.update(interactions.prompt());
    world.renderer.render(world.scene, world.camera);
  }
  const loop = createFixedLoop(update, render);
  assertState(state);
  refresh();
  farmerCamera.snap();
  loop.start();
  document.body.dataset.ready = 'true';
  return {
    state, catalog, world, loop, refresh, bindings, controls, interactions, snapshots,
    diagnostics() {
      return {
        valid: assertState(state),
        granary: granaryInventory(state, catalog),
        resources: snapshots.resources(),
        render: { ...world.renderer.info.render },
        checksum: farmSnapshotChecksum(state),
        selectedField: fieldContextDetails(state, catalog),
        machine: vehicleOperationStats(state, catalog),
        investment: machineInvestmentPlan(state, catalog),
        cropBatches: crops.diagnostics(),
        webgl: rendererDiagnostics(world),
      };
    },
  };
}

import { createSunnyWorld, updateSky, rendererDiagnostics } from './world/sky.js';
import { createMachineFleet } from './machinery/models.js';
import { initializeFarm } from './simulation/initialize.js';
import { createToolAudio } from './audio/tools.js';
import { createTopStatusBar } from './ui/topbar.js';
import { createGameState, assertState } from './core/state.js';
import { createAcreTerrain } from './world/terrain.js';
import { advanceVehicle, advanceWalking, vehicleOperationStats } from './machinery/physics.js';
import { advanceCropGrowth } from './simulation/crops.js';
import { createDieselEngineAudio } from './audio/engine.js';
import { createAcreCalendar } from './ui/minimap.js';
import { createCatalog } from './core/catalog.js';
import { createCropGeometryLibrary } from './world/crops.js';
import { createImplementController } from './machinery/implements.js';
import { advanceCalendar, finishDay } from './simulation/calendar.js';
import { createCountryAmbience } from './audio/ambience.js';
import { createAdaptiveToolbar, createFieldIdentity, createFarmObjective } from './ui/toolbar.js';
import { createSaveStorage, safeStorage, autosave } from './core/storage.js';
import { buildFarmsteadBuildings } from './world/buildings.js';
import { createFirstPersonCab } from './machinery/cab.js';
import { updateWeather, beginDayWeather } from './simulation/weather.js';
import { createOpeningGuide, createHelpPanel } from './ui/intro.js';
import { createFixedLoop } from './core/loop.js';
import { createLivestockModels } from './world/livestock.js';
import { createFirstPersonTools, advanceToolSwing } from './machinery/hands.js';
import { advanceLivestock, resetDailyFeeding } from './simulation/livestock.js';
import { createCoopMarket } from './ui/shop.js';
import { createWorldInteractions, fieldContextDetails } from './core/interactions.js';
import { createCountryCoop } from './world/store.js';
import { createFarmerCamera } from './machinery/farmer-camera.js';
import { machineInvestmentPlan } from './simulation/upgrades.js';
import { createGranaryLedger } from './ui/ledger.js';
import { createOfflineSnapshotService, farmSnapshotChecksum } from './core/snapshot.js';
import { createSeasonalScenery } from './world/seasons.js';
import { createMachineSupplyStation } from './machinery/supplies.js';
import { granaryInventory } from './simulation/granary.js';
import { createWorldFloatingLayer, createContextPrompt } from './ui/floating.js';
import { createFieldEffects } from './world/effects.js';
import { createUnifiedInput } from './ui/input.js';
import { bindHudActions, createUtilityButtons } from './ui/bindings.js';
import { configureScreenshotStage, createScreenshotDirector } from './ui/stages.js';

globalThis.harvest = bootHarvestHorizon();
