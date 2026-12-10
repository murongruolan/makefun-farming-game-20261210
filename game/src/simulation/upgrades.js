export function purchaseLand(state, catalog) {
  if (state.acres >= 9) {
    return { ok: false, text: 'All 9.0 acres are owned' };
  }
  const price = landPrice(state, catalog);
  if (!debit(state, price)) {
    return { ok: false, text: 'Need $' + price + ' for the next acre' };
  }
  setAcreUnlocked(state, state.acres, true);
  state.acres += 1;
  return {
    ok: true,
    text: 'Deed signed: ' + state.acres.toFixed(1) + ' ACRES',
  };
}

export function purchaseMachine(state, catalog, tier) {
  if (!Number.isInteger(tier) || tier < 1 || tier > 2) {
    return { ok: false, text: 'Unknown machine' };
  }
  if (tier <= state.vehicleTier) {
    return { ok: false, text: 'Machine already owned' };
  }
  const spec = catalog.machines[tier];
  const tradeIn = Math.floor(catalog.machines[state.vehicleTier].price * 0.5);
  const price = spec.price - tradeIn;
  if (!debit(state, price)) {
    return { ok: false, text: 'Need $' + price + ' after trade-in' };
  }
  state.vehicleTier = tier;
  state.vehicle.velocity = 0;
  state.revision += 1;
  return {
    ok: true,
    text: spec.name + ' / ' + spec.width + '-ROW CAPACITY',
  };
}

export function landPrice(state, catalog) {
  return catalog.landCost + Math.max(0, state.acres - 3) * 100;
}

export function upgradeOffers(state, catalog) {
  return catalog.machines.map((machine, tier) => {
    const tradeIn = Math.floor(catalog.machines[state.vehicleTier].price * 0.5);
    const price = Math.max(0, machine.price - tradeIn);
    return {
      ...machine,
      tier,
      owned: tier <= state.vehicleTier,
      affordable: state.money >= price,
      offerPrice: price,
    };
  });
}

export function equipmentEquity(state, catalog) {
  const machine = catalog.machines[state.vehicleTier];
  return machine.price * 0.75;
}

export function landEquity(state) {
  return state.acres * 180;
}

export function upgradeMilestones(state, catalog) {
  const targets = [
    {
      name: 'First harvest',
      complete: state.lifetime.harvested >= 12,
      progress: Math.min(1, state.lifetime.harvested / 12),
    },
    {
      name: 'Bigger horizons',
      complete: state.acres >= 6,
      progress: Math.min(1, (state.acres - 3) / 3),
    },
    {
      name: 'Heavy harvest',
      complete: state.vehicleTier === 2,
      progress: state.vehicleTier / 2,
    },
    {
      name: 'Mixed farm',
      complete: state.animals.length >= 5,
      progress: Math.min(1, state.animals.length / 5),
    },
  ];
  return targets;
}

export function canExpand(state) {
  return state.acres < 9;
}

export function ownedMachine(state, catalog) {
  return catalog.machines[state.vehicleTier];
}

export function workingWidth(state, catalog) {
  return ownedMachine(state, catalog).width * catalog.cellSize;
}

export function machineInvestmentPlan(state, catalog) {
  const current = catalog.machines[state.vehicleTier];
  const next = catalog.machines[state.vehicleTier + 1];
  if (!next) return null;
  const price = next.price - Math.floor(current.price * 0.5);
  return {
    current: current.name,
    next: next.name,
    cost: price,
    cashGap: Math.max(0, price - state.money),
    widthGain: next.width / current.width,
    speedGain: next.speed / current.speed,
    tankGain: next.tank / current.tank,
    affordable: state.money >= price,
  };
}

import { debit } from './market.js';
import { setAcreUnlocked } from './initialize.js';
