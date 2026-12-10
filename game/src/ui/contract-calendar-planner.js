export function createContractCalendarPlanner(host, state, catalog) {
  const parent = host.querySelector('.acre-calendar');
  const root = element('section', 'contract-planner', parent);
  root.setAttribute('aria-label', 'Seasonal contract planning');
  const night = parent.querySelector('.night-button');
  parent.insertBefore(root, night);
  let signature = '';
  function update() {
    synchronizeSeasonalContracts(state, catalog);
    const next = state.revision + ':' + state.day + ':' + state.weather;
    if (next === signature) return;
    signature = next;
    const contracts = availableContracts(state);
    const contract = contracts.find((item) => item.status === 'accepted') || contracts[0];
    const forecast = weatherForecast(state, 3);
    parent.querySelector('#calendar-forecast').textContent = forecast.map((day) => {
      return 'D' + day.day + ' ' + day.weather.toUpperCase();
    }).join(' / ');
    root.innerHTML = contract ? compactContractMarkup(state, contract) : '<strong>ALL ORDERS DELIVERED</strong><small>NEW ORDERS NEXT SEASON</small>';
    root.title = waterPlanningLabel(state) + ' / ' + rotationPlanningHint(state);
    root.dataset.risk = plannerForecastRisk(state).snowExpected ? 'snow' : 'normal';
    root.setAttribute('aria-label', plannerAccessibleSummary(state));
  }
  update();
  return {
    root, update,
    diagnostics: () => plannerSnapshot(state),
  };
}

function compactContractMarkup(state, contract) {
  const progress = contractProgress(state, contract);
  const action = contract.status === 'offered' ? 'contract-accept' : 'contract-deliver';
  return `<div class="contract-heading"><b>CO-OP ORDER / ${contract.good.toUpperCase()}</b><span>${contractDeadlineLabel(state, contract)}</span></div>
    <button data-action="${action}" data-value="${contract.id}" title="${contract.name}">
      <span>${Math.min(progress.stored, progress.target)} / ${progress.target} ${contract.good === 'wheat' || contract.good === 'corn' ? 'BU' : 'UNITS'}<small>+$${contract.bonus} BONUS</small></span>
      <b>${contract.status === 'offered' ? 'ACCEPT' : progress.deliverable ? 'DELIVER >' : 'GROW >'}</b>
    </button>`;
}

export function contractMarketMarkup(state, catalog) {
  synchronizeSeasonalContracts(state, catalog);
  return `<section class="contract-market"><h3>SEASONAL CONTRACTS / GUARANTEED BONUS</h3><div>${availableContracts(state).map((contract) => {
    const progress = contractProgress(state, contract);
    const action = contract.status === 'offered' ? 'contract-accept' : 'contract-deliver';
    return `<div class="order-card"><button data-action="${action}" data-value="${contract.id}"><span>${contract.quantity} ${contract.good.toUpperCase()} / ${contractDeadlineLabel(state, contract)}<small>${contract.name.toUpperCase()}</small></span><strong>+$${contract.bonus}<small>${contract.status === 'offered' ? 'ACCEPT ORDER' : progress.deliverable ? 'DELIVER / $' + progress.total : progress.stored + ' IN STORAGE'}</small></strong></button>${contract.status === 'accepted' ? `<button class="release-order" data-action="contract-release" data-value="${contract.id}">RELEASE RESERVED STOCK</button>` : ''}</div>`;
  }).join('') || '<p>ALL CURRENT ORDERS COMPLETE</p>'}</div></section>`;
}

export function performPlannerAction(state, catalog, name, value) {
  let result;
  if (name === 'contract-accept') result = acceptSeasonalContract(state, catalog, value);
  if (name === 'contract-deliver') result = fulfillSeasonalContract(state, catalog, value);
  if (name === 'contract-release') result = releaseSeasonalContract(state, catalog, value);
  if (name === 'greenhouse') result = installGreenhouse(state, catalog, 0);
  if (name === 'trough') result = fillFeedTrough(state);
  if (result) announce(state, result.text);
  return result;
}

export function plannerActionNames() {
  return ['contract-accept', 'contract-deliver', 'contract-release', 'greenhouse', 'trough'];
}

export function rotationPlanningHint(state) {
  const report = rotationReport(state);
  if (report.boosted) return report.boosted + ' CELLS / ROTATION +25%';
  if (report.resting) return report.resting + ' RESTED CELLS / READY FOR ROTATION';
  return 'CHANGE CROP FAMILY / ROTATION +25% YIELD';
}

export function plannerSnapshot(state) {
  const orders = availableContracts(state).map((contract) => ({
    id: contract.id,
    name: contract.name,
    status: contract.status,
    good: contract.good,
    ...contractProgress(state, contract),
  }));
  return {
    orders,
    forecast: weatherForecast(state, 3),
    water: waterPlanningLabel(state),
    rotation: rotationPlanningHint(state),
    planning: contractCalendarDays(state),
    risk: plannerForecastRisk(state),
  };
}

export function contractButtonState(state, contract) {
  const progress = contractProgress(state, contract);
  return {
    action: contract.status === 'offered' ? 'contract-accept' : 'contract-deliver',
    available: contract.status === 'offered' || progress.deliverable,
    label: contract.status === 'offered' ? 'ACCEPT' : progress.deliverable ? 'DELIVER' : 'NEED PRODUCE',
    remaining: Math.max(0, progress.target - progress.stored),
  };
}

export function futureSeasonLabel(day, catalog) {
  return catalog.seasons[Math.floor((day - 1) / SEASON_DAYS) % 4];
}

export function contractCalendarDays(state) {
  return Array.from({ length: SEASON_DAYS }, (_, offset) => {
    const day = state.day + offset;
    const orders = availableContracts(state).filter((contract) => contract.deadline === day);
    return { day, deadlines: orders.map((contract) => contract.name), urgent: orders.length > 0 };
  });
}

export function plannerForecastRisk(state) {
  const forecast = weatherForecast(state, 3);
  return {
    rainyDays: forecast.filter((day) => day.weather === 'Rain').length,
    nextSeasonIn: SEASON_DAYS - (state.day - 1) % SEASON_DAYS,
    snowExpected: forecast.some((day) => day.weather === 'Snow'),
  };
}

export function plannerAccessibleSummary(state) {
  const orders = availableContracts(state);
  const accepted = orders.filter((contract) => contract.status === 'accepted');
  const due = accepted.filter((contract) => contract.deadline === state.day);
  const ready = accepted.filter((contract) => contractProgress(state, contract).deliverable);
  return [
    orders.length + ' seasonal co-op orders',
    accepted.length + ' accepted',
    ready.length + ' ready for delivery',
    due.length + ' due today',
    rotationPlanningHint(state),
    waterPlanningLabel(state),
  ].join('. ');
}

export function plannerEconomicChoices(state, catalog) {
  return availableContracts(state).map((contract) => {
    const crop = catalog.crops[contract.good];
    const seedCost = crop ? Math.ceil(contract.quantity / crop.yield) * crop.seed : 0;
    const receipt = contract.unitPrice * contract.quantity + contract.bonus;
    return {
      id: contract.id,
      seedCost,
      receipt,
      marginBeforeLabor: receipt - seedCost,
      daysLeft: contract.deadline - state.day + 1,
      cropDays: crop?.days || null,
      requiresLivestock: !crop,
    };
  });
}

export function plannerReservedGoods(state) {
  const totals = {};
  for (const contract of availableContracts(state)) {
    if (contract.status !== 'accepted') continue;
    totals[contract.good] = (totals[contract.good] || 0) + contract.quantity;
  }
  return totals;
}

import { element } from './topbar.js';
import { announce } from '../core/state.js';
import { weatherForecast } from '../simulation/weather.js';
import { synchronizeSeasonalContracts, availableContracts, contractProgress, contractDeadlineLabel, acceptSeasonalContract, fulfillSeasonalContract, releaseSeasonalContract } from '../simulation/seasonal-market-contracts.js';
import { rotationReport } from '../simulation/soil-crop-rotation-bonus.js';
import { waterPlanningLabel, installGreenhouse } from '../simulation/weather-soil-hydrology.js';
import { fillFeedTrough } from '../simulation/livestock-breeding-dairy.js';
import { SEASON_DAYS } from '../simulation/calendar.js';
