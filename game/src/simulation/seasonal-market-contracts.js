export function synchronizeSeasonalContracts(state, catalog) {
  state.contracts ??= [];
  const cycle = Math.floor((state.day - 1) / SEASON_DAYS);
  for (const contract of state.contracts) {
    if (['accepted', 'offered'].includes(contract.status) && state.day > contract.deadline) {
      contract.status = 'expired';
    }
  }
  const cycleId = 'S' + cycle + '-';
  if (!state.contracts.some((contract) => contract.id.startsWith(cycleId))) {
    const definitions = seasonalContractDefinitions(state.season);
    definitions.forEach((definition, index) => {
      const deadline = cycle * SEASON_DAYS + SEASON_DAYS;
      state.contracts.push({
        ...definition,
        id: cycleId + index,
        deadline,
        opened: cycle * SEASON_DAYS + 1,
        status: state.day <= deadline ? 'offered' : 'expired',
        unitPrice: Math.round(contractBasePrice(catalog, definition.good) * 1.35),
      });
    });
  }
  state.contracts = state.contracts.filter((contract) => contract.deadline >= state.day - YEAR_DAYS);
  return availableContracts(state);
}

export function seasonalContractDefinitions(season) {
  return [
    [
      { name: 'Valley breakfast', good: 'eggs', quantity: 6, bonus: 35 },
      { name: 'First grain delivery', good: 'wheat', quantity: 24, bonus: 60 },
    ],
    [
      { name: 'Summer sweetcorn', good: 'corn', quantity: 24, bonus: 95 },
      { name: 'Dairy picnic', good: 'milk', quantity: 6, bonus: 50 },
    ],
    [
      { name: 'Harvest grain reserve', good: 'wheat', quantity: 48, bonus: 120 },
      { name: 'Autumn pantry', good: 'meat', quantity: 6, bonus: 85 },
    ],
    [
      { name: 'Winter wool drive', good: 'wool', quantity: 4, bonus: 90 },
      { name: 'Greenhouse supper', good: 'turnip', quantity: 12, bonus: 70 },
    ],
  ][season].map((definition) => ({ ...definition }));
}

export function acceptSeasonalContract(state, catalog, id) {
  synchronizeSeasonalContracts(state, catalog);
  const contract = state.contracts.find((item) => item.id === id);
  if (!contract || contract.status !== 'offered' || state.day > contract.deadline) {
    return { ok: false, text: 'Order is no longer available' };
  }
  contract.status = 'accepted';
  state.revision += 1;
  return { ok: true, text: 'Accepted: ' + contract.name.toUpperCase() };
}

export function fulfillSeasonalContract(state, catalog, id) {
  synchronizeSeasonalContracts(state, catalog);
  const contract = state.contracts.find((item) => item.id === id);
  if (!contract || contract.status !== 'accepted' || state.day > contract.deadline) {
    return { ok: false, text: 'Accept a live order first' };
  }
  if ((state.inventory[contract.good] || 0) < contract.quantity) {
    return { ok: false, text: 'Need ' + contract.quantity + ' ' + contract.good.toUpperCase() };
  }
  const income = contract.quantity * contract.unitPrice + contract.bonus;
  state.inventory[contract.good] -= contract.quantity;
  state.money += income;
  state.daily.earned += income;
  state.lifetime.earned += income;
  contract.status = 'complete';
  contract.completedDay = state.day;
  contract.receipt = income;
  state.revision += 1;
  return { ok: true, income, text: 'ORDER DELIVERED / +$' + income + ' INCLUDES $' + contract.bonus + ' BONUS' };
}

export function availableContracts(state) {
  return (state.contracts || []).filter((contract) => {
    return contract.deadline >= state.day && ['offered', 'accepted'].includes(contract.status);
  });
}

export function contractProgress(state, contract) {
  const stored = state.inventory[contract.good] || 0;
  return {
    stored,
    target: contract.quantity,
    fraction: Math.min(1, stored / contract.quantity),
    remainingDays: Math.max(0, contract.deadline - state.day + 1),
    deliverable: stored >= contract.quantity && contract.status === 'accepted' && state.day <= contract.deadline,
    total: contract.unitPrice * contract.quantity + contract.bonus,
  };
}

export function contractLedger(state) {
  const contracts = state.contracts || [];
  const completed = contracts.filter((contract) => contract.status === 'complete');
  return {
    complete: completed.length,
    expired: contracts.filter((contract) => contract.status === 'expired').length,
    accepted: contracts.filter((contract) => contract.status === 'accepted').length,
    bonuses: completed.reduce((sum, contract) => sum + contract.bonus, 0),
    receipts: completed.reduce((sum, contract) => sum + contract.receipt, 0),
  };
}

export function contractBasePrice(catalog, good) {
  return catalog.crops[good]?.price || catalog.goodsPrices[good] || 0;
}

export function contractDeadlineLabel(state, contract) {
  const remaining = contractProgress(state, contract).remainingDays;
  return remaining === 1 ? 'LAST DAY' : remaining + ' DAYS LEFT';
}

export function nextContractGood(state) {
  const contracts = availableContracts(state);
  const accepted = contracts.find((contract) => contract.status === 'accepted');
  return (accepted || contracts[0])?.good || null;
}

export function reservedContractStock(state, good) {
  return availableContracts(state)
    .filter((contract) => contract.status === 'accepted' && contract.good === good)
    .reduce((sum, contract) => sum + contract.quantity, 0);
}

export function seasonalContractPlan(state, catalog) {
  return availableContracts(state).map((contract) => {
    const progress = contractProgress(state, contract);
    const shortfall = Math.max(0, contract.quantity - progress.stored);
    const crop = catalog.crops[contract.good];
    const planted = state.cells.filter((cell) => cell.unlocked && cell.crop === contract.good);
    const standing = planted.reduce((sum, cell) => sum + Math.round(crop.yield * (cell.fertility ? 1.5 : 1) * (cell.rotationBonus || 1)), 0);
    const expectedDays = crop && planted.length ? Math.max(...planted.map((cell) => (1 - cell.growth) * crop.days / (cell.fertility ? 1.5 : 1))) : null;
    return {
      id: contract.id,
      good: contract.good,
      deadline: contract.deadline,
      shortfall,
      standing,
      expectedDays,
      onSchedule: shortfall === 0 || standing >= shortfall && expectedDays < progress.remainingDays,
      totalReceipt: progress.total,
    };
  });
}

export function contractHistoryRows(state) {
  return (state.contracts || [])
    .filter((contract) => ['complete', 'expired'].includes(contract.status))
    .map((contract) => ({
      id: contract.id,
      name: contract.name,
      good: contract.good,
      status: contract.status,
      receipt: contract.receipt || 0,
      bonus: contract.status === 'complete' ? contract.bonus : 0,
      day: contract.completedDay || contract.deadline,
    }));
}

export function releaseSeasonalContract(state, catalog, id) {
  synchronizeSeasonalContracts(state, catalog);
  const contract = state.contracts.find((item) => item.id === id);
  if (!contract || contract.status !== 'accepted') {
    return { ok: false, text: 'Only accepted live orders can be released' };
  }
  contract.status = 'offered';
  state.revision += 1;
  return {
    ok: true,
    text: 'ORDER RELEASED / STOCK AVAILABLE FOR MARKET SALE',
  };
}

import { SEASON_DAYS, YEAR_DAYS } from './calendar.js';
