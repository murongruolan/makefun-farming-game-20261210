export function createOfflineSnapshotService(state, catalog) {
  const started = performance.now();
  function snapshot() {
    return {
      title: 'HARVEST HORIZON 3D',
      version: '2.0',
      state: savePayload(state),
      granary: granaryInventory(state, catalog),
      valuation: farmValuation(state, catalog),
      activeTool: catalog.tools[state.tool],
      machine: catalog.machines[state.vehicleTier].name,
      mode: catalog.modes[state.mode],
      weather: state.weather,
      expansion: {
        contracts: contractLedger(state),
        rotation: rotationReport(state),
        hydrology: hydrologyReport(state),
        welfare: herdWelfareReport(state),
      },
    };
  }
  function download() {
    const blob = new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'harvest-horizon-farm-day-' + state.day + '.json';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function resources() {
    const entries = performance.getEntriesByType('resource');
    return entries.map((entry) => ({
      path: new URL(entry.name).pathname,
      local: new URL(entry.name).origin === location.origin,
      bytes: entry.transferSize,
      type: entry.initiatorType,
    }));
  }
  return {
    snapshot,
    download,
    resources,
    diagnostics() {
      return {
        elapsed: performance.now() - started,
        localResources: resources().every((resource) => resource.local),
        resourceCount: resources().length,
        cells: state.cells.length,
        acreage: state.acres,
      };
    },
  };
}

export function stableStateText(state) {
  const payload = savePayload(state);
  delete payload.notice;
  delete payload.noticeTime;
  delete payload.totalTime;
  delete payload.autosaveAt;
  return JSON.stringify(sortObject(payload));
}

export function sortObject(value) {
  if (Array.isArray(value)) return value.map(sortObject);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortObject(value[key])]));
  }
  return value;
}

export function offlineResourcePolicy() {
  return {
    images: 'procedural geometry and canvas labels',
    textures: 'generated at runtime',
    sound: 'WebAudio synthesis after user gesture',
    dependencies: ['vendor/three.module.min.js'],
    externalRequests: 0,
    save: 'browser localStorage with safe fallback',
  };
}

export function performanceSummary(renderer, loop) {
  return {
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    fixedTicks: loop.stats.ticks,
    renderedFrames: loop.stats.frames,
    droppedFrames: loop.stats.dropped,
  };
}

export function worldSnapshot(state) {
  return {
    day: state.day,
    season: state.season,
    player: { ...state.player },
    vehicle: { ...state.vehicle },
    driving: state.driving,
    firstPerson: state.firstPerson,
    weather: state.weather,
    tool: state.tool,
    mode: state.mode,
  };
}

export function snapshotFilename(state) {
  return 'horizon-day-' + String(state.day).padStart(3, '0') + '.json';
}

export function snapshotResourceAudit(entries, origin) {
  const external = [];
  const local = [];
  for (const entry of entries) {
    const url = new URL(entry.name, origin);
    if (url.origin === origin || url.protocol === 'data:' || url.protocol === 'blob:') {
      local.push(url.pathname);
    } else {
      external.push(url.href);
    }
  }
  return { ok: external.length === 0, local, external };
}

export function farmSnapshotChecksum(state) {
  const text = stableStateText(state);
  let checksum = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    checksum ^= text.charCodeAt(index);
    checksum = Math.imul(checksum, 16777619) >>> 0;
  }
  return checksum.toString(16).padStart(8, '0');
}

import { savePayload } from './storage.js';
import { granaryInventory, farmValuation } from '../simulation/granary.js';
import { contractLedger } from '../simulation/seasonal-market-contracts.js';
import { rotationReport } from '../simulation/soil-crop-rotation-bonus.js';
import { hydrologyReport } from '../simulation/weather-soil-hydrology.js';
import { herdWelfareReport } from '../simulation/livestock-breeding-dairy.js';
