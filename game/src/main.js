export function bootHarvestHorizon() {
  const query = new URLSearchParams(location.search);
  const state = createGameState(Number(query.get('seed')) || 1210);
  const catalog = createCatalog();
  initializeFarm(state, catalog);
  initializeCropRotation(state);
  configureScreenshotStage(state, catalog, query);
  synchronizeSeasonalContracts(state, catalog);
  const host = document.getElementById('hud');
  const world = createSunnyWorld(document.getElementById('world'));
  world.scene.add(world.camera);
  const terrain = createAcreTerrain(world.scene, state);
  const crops = createCropGeometryLibrary(world.scene, state);
  const buildings = buildFarmsteadBuildings(world.scene);
  const lanterns = createHomesteadLanterns(world.scene, state);
  const valley = createValleyCreekBridgeOrchard(world.scene, state), life = createAmbientWildlifeFarmLife(world.scene, state, buildings);
  const livestock = createLivestockModels(world.scene, state);
  const coop = createCountryCoop(world.scene);
  const seasons = createSeasonalScenery(world.scene, world, terrain, state);
  const effects = createFieldEffects(world.scene);
  const indicators = createCropGrowthStageIndicators(world.scene, state), chaff = createImplementParticlesChaff(world.scene, state, catalog);
  const fleet = createMachineFleet(world.scene, state, catalog);
  const cab = createFirstPersonCab(world.camera, state, catalog);
  const hands = createFirstPersonTools(world.camera, state);
  const farmerCamera = createFarmerCamera(world.scene, world.camera, state);
  const supplies = createMachineSupplyStation(world.scene, state);
  const audio = createToolAudio(), engine = createDieselEngineAudio(audio, state, catalog);
  const ambience = createCountryAmbience(audio, state);
  const weatherAudio = createSeasonalWeatherAmbience(audio, state);
  const storage = createSaveStorage(safeStorage());
  const snapshots = createOfflineSnapshotService(state, catalog);
  const topbar = createTopStatusBar(host, state, catalog);
  const minimap = createAcreCalendar(host, state, catalog), planner = createContractCalendarPlanner(host, state, catalog);
  const badge = createMachineryFleetStatusBadge(host, state, catalog);
  const toolbar = createAdaptiveToolbar(host, state, catalog);
  const identity = createFieldIdentity(host);
  const objective = createFarmObjective(host, state);
  const guide = createOpeningGuide(host, state, storage);
  const help = createHelpPanel(host, state);
  const market = createCoopMarket(host, state, catalog), almanac = createHomesteadAlmanac(host, state, catalog);
  const ledger = createGranaryLedger(host, state, catalog);
  const floating = createWorldFloatingLayer(host, world.camera, state);
  const prompt = createContextPrompt(host, state, catalog);
  createUtilityButtons(host);
  const director = createScreenshotDirector(host, state, catalog, effects, floating);
  const telemetry = createFarmTelemetryDiagnostics(state, catalog, { valley, life, indicators, cab, chaff, planner, badge, weatherAudio });
  let renderedRevision = -1, controls, interactions;
  function refresh() {
    if (renderedRevision !== state.revision) {
      terrain.sync();
      crops.sync();
      fleet.sync();
      livestock.sync();
      renderedRevision = state.revision;
    }
    [topbar, minimap, toolbar, guide, help, market, almanac, ledger, objective, planner, badge].forEach((view) => view.update());
    identity.hidden = true;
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
    synchronizeSeasonalContracts(state, catalog);
    storage.save(state);
    refresh();
  }
  const bindings = bindHudActions(host, state, catalog, {
    audio, storage, refresh,
    camera: farmerCamera,
    nextDay,
    useTool: () => interactions.useTool(),
    interact: () => interactions.interact(),
    export: () => snapshots.download(), exportDiagnostics: () => telemetry.download(),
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
      if (days) grow(days);
      if (day !== state.day) {
        resetDailyFeeding(state);
        beginDayWeather(state);
        synchronizeSeasonalContracts(state, catalog);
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
    chaff.update(delta);
    engine.update();
    ambience.update(delta);
    weatherAudio.update(delta);
  }
  function render(alpha, delta) {
    farmerCamera.update(delta);
    buildings.update(state.totalTime);
    lanterns.update(state.totalTime);
    valley.update(state.totalTime);
    life.update(state.totalTime);
    indicators.update(state.totalTime);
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
    state, catalog, world, loop, refresh, bindings, controls, interactions, snapshots, telemetry, farmerCamera, lanterns, hands, cab, fleet,
    diagnostics() {
      return {
        ...telemetry.report(), valid: assertState(state), webgl: rendererDiagnostics(world),
        granary: granaryInventory(state, catalog), render: { ...world.renderer.info.render },
        machine: panoramicGaugeReadings(state, catalog), hydrology: hydrologyReport(state),
        dairy: dairyIncomeProjection(state, catalog), cropBatches: crops.diagnostics(),
      };
    },
  };
}

import { createSunnyWorld, updateSky, rendererDiagnostics } from './world/sky.js';
import { createHomesteadAlmanac } from './ui/almanac.js';
import { createMachineFleet } from './machinery/models.js';
import { initializeFarm } from './simulation/initialize.js';
import { createHomesteadLanterns } from './world/homestead-lanterns.js';
import { createToolAudio } from './audio/tools.js'; import { createTopStatusBar } from './ui/topbar.js';
import { createGameState, assertState } from './core/state.js';
import { createValleyCreekBridgeOrchard } from './world/valley-creek-bridge-orchard.js';
import { panoramicGaugeReadings } from './machinery/first-person-cab-frame-gauges.js';
import { synchronizeSeasonalContracts } from './simulation/seasonal-market-contracts.js';
import { createSeasonalWeatherAmbience } from './audio/seasonal-weather-ambience.js';
import { createContractCalendarPlanner } from './ui/contract-calendar-planner.js';
import { createFarmTelemetryDiagnostics } from './core/farm-telemetry-diagnostics.js';
import { createCropGrowthStageIndicators } from './world/crop-growth-stage-indicators.js';
import { createImplementParticlesChaff } from './machinery/implement-particles-chaff.js';
import { initializeCropRotation } from './simulation/soil-crop-rotation-bonus.js';
import { createMachineryFleetStatusBadge } from './ui/machinery-fleet-status-badge.js';
import { createAmbientWildlifeFarmLife } from './world/ambient-wildlife-farm-life.js';
import { dairyIncomeProjection } from './simulation/livestock-breeding-dairy.js'; import { hydrologyReport } from './simulation/weather-soil-hydrology.js';
import { createAcreTerrain } from './world/terrain.js';
import { advanceVehicle, advanceWalking } from './machinery/physics.js';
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
import { createWorldInteractions } from './core/interactions.js';
import { createCountryCoop } from './world/store.js';
import { createFarmerCamera } from './machinery/farmer-camera.js';
import { createGranaryLedger } from './ui/ledger.js';
import { createOfflineSnapshotService } from './core/snapshot.js';
import { createSeasonalScenery } from './world/seasons.js';
import { createMachineSupplyStation } from './machinery/supplies.js';
import { granaryInventory } from './simulation/granary.js';
import { createWorldFloatingLayer, createContextPrompt } from './ui/floating.js';
import { createFieldEffects } from './world/effects.js';
import { createUnifiedInput } from './ui/input.js';
import { bindHudActions, createUtilityButtons } from './ui/bindings.js';
import { configureScreenshotStage, createScreenshotDirector } from './ui/stages.js';
globalThis.harvest = bootHarvestHorizon();
