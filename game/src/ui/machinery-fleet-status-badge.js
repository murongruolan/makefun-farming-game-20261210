export function createMachineryFleetStatusBadge(host, state, catalog) {
  const root = element('footer', 'feature-telemetry', host);
  root.setAttribute('aria-label', 'Farm capabilities and fleet progression');
  root.innerHTML = `<span class="feature-summary">3D THREE.JS / 1P HANDS + 1P CAB + 3P / 4 SEASONS / 5 CROPS / 4-STEP DIESEL MACHINERY / VANGUARD TR-9000 / LIVESTOCK & CO-OP / 9.0 ACRES</span><button data-action="shop" class="fleet-badge" title="Open fleet upgrades"></button>`;
  const badge = root.querySelector('button');
  let signature = '';
  function update() {
    const next = [state.vehicleTier, state.acres, state.driving, state.panel, state.started].join(':');
    if (next === signature) return;
    signature = next;
    const report = fleetProgress(state, catalog);
    badge.innerHTML = `<i>${report.steps.map((step) => `<em class="${step.owned ? 'owned' : ''}"></em>`).join('')}</i><b>FLEET ${state.vehicleTier + 1}/3</b>`;
    badge.title = report.current + ' / NEXT: ' + report.next;
    root.classList.toggle('unstarted', !state.started);
    root.dataset.tier = String(state.vehicleTier);
  }
  update();
  return {
    root, badge, update,
    diagnostics: () => ({ ...fleetProgress(state, catalog), savings: fleetUpgradeSavings(state, catalog), coverage: fleetCoverageEstimate(state, catalog), warnings: fleetOperationalWarnings(state, catalog), efficiency: fleetEfficiencyComparison(catalog) }),
  };
}

export function fleetProgress(state, catalog) {
  const current = catalog.machines[state.vehicleTier];
  const next = catalog.machines[state.vehicleTier + 1];
  return {
    current: current.name,
    next: next?.name || 'FLEET COMPLETE',
    width: current.width,
    fuelCapacity: current.tank,
    acres: state.acres,
    complete: state.vehicleTier === 2,
    steps: catalog.machines.map((machine, tier) => ({
      tier,
      name: machine.name,
      rows: machine.width,
      owned: tier <= state.vehicleTier,
    })),
  };
}

export function machineryCapabilityRows(state, catalog) {
  const machine = catalog.machines[state.vehicleTier];
  return [
    { title: 'SEEDING DRILL', key: '1', width: machine.width, resource: state.seeds[state.selectedCrop] },
    { title: 'FERTILIZER SPREADER', key: '2', width: machine.width, resource: state.inventory.fertilizer },
    { title: 'BOOM IRRIGATOR', key: '3', width: machine.width, resource: 'WELL' },
    { title: 'COMBINE HARVESTER', key: '4', width: machine.width, resource: state.vehicle.cargo },
  ];
}

export function fleetUpgradeSavings(state, catalog) {
  const nextTier = Math.min(2, state.vehicleTier + 1);
  const current = catalog.machines[state.vehicleTier];
  const next = catalog.machines[nextTier];
  const credit = state.vehicleTier ? Math.floor(current.price * 0.5) : 0;
  const cost = state.vehicleTier === 2 ? 0 : next.price - credit;
  return {
    cost,
    credit,
    shortfall: Math.max(0, cost - state.money),
    fraction: cost ? Math.min(1, state.money / cost) : 1,
  };
}

export function fleetFeatureLabels() {
  return [
    '3D THREE.JS',
    '1P HANDS + 1P CAB + 3P',
    '4 SEASONS',
    '5 CROPS',
    '4-STEP DIESEL MACHINERY',
    'VANGUARD TR-9000',
    'LIVESTOCK & CO-OP',
    '9.0 ACRES',
  ];
}

export function fleetOperationalWarnings(state, catalog) {
  const warnings = [];
  const machine = catalog.machines[state.vehicleTier];
  if (state.diesel <= 0) warnings.push('REFUEL REQUIRED');
  else if (state.diesel / machine.tank < 0.15) warnings.push('LOW DIESEL');
  if (state.mode === 0 && state.seeds[state.selectedCrop] <= 0) warnings.push('BUY SEEDS');
  if (state.mode === 1 && state.inventory.fertilizer <= 0) warnings.push('BUY FERTILIZER');
  if (state.vehicle.cargo > [80, 200, 480][state.vehicleTier]) warnings.push('UNLOAD AT SILO');
  return warnings;
}

export function fleetCoverageEstimate(state, catalog) {
  const rows = catalog.machines[state.vehicleTier].width;
  const ownedCells = state.cells.filter((cell) => cell.unlocked).length;
  return {
    rows,
    ownedCells,
    passes: Math.ceil(6 / rows) * state.acres,
    improvement: rows / 2,
    maximumAcres: 9,
  };
}

export function fleetBadgeAccessibleName(state, catalog) {
  const progress = fleetProgress(state, catalog);
  return progress.current + ', ' + progress.width + ' rows, fleet stage ' + (state.vehicleTier + 1) + ' of 3';
}

export function fleetTechnologySummary(state) {
  return {
    renderer: 'Three.js WebGL',
    assets: 'procedural only',
    views: ['walking first person', 'cab first person', 'third person'],
    implements: 4,
    tiers: 3,
    seasons: 4,
    crops: 5,
    acres: state.acres,
  };
}

export function fleetEfficiencyComparison(catalog) {
  const starter = catalog.machines[0];
  return catalog.machines.map((machine, tier) => {
    const workRate = machine.width * machine.speed;
    const baseline = starter.width * starter.speed;
    return {
      tier,
      model: machine.name,
      rows: machine.width,
      relativeCoverage: workRate / baseline,
      fuelPerRowSecond: machine.burn * 2.2 / machine.width,
      fullTankSeconds: machine.tank / (machine.burn * 2.2),
      speedMph: Math.round(machine.speed * 2.237),
      drivetrain: tier === 2 ? 'RUBBER TRACKS' : 'WHEELS',
    };
  });
}

export function fleetPurchaseChecklist(state, catalog) {
  const plan = fleetUpgradeSavings(state, catalog);
  const next = catalog.machines[state.vehicleTier + 1];
  return {
    current: fleetBadgeAccessibleName(state, catalog),
    next: next?.name || null,
    affordable: plan.shortfall === 0,
    amountNeeded: plan.shortfall,
    deedCapacity: 9 - state.acres,
    fuelWarning: fleetOperationalWarnings(state, catalog).includes('LOW DIESEL'),
    completed: !next,
  };
}

import { element } from './topbar.js';
