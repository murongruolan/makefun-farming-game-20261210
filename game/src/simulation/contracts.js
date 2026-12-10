import { marketPrice, transact } from './market.js';

export function synchronizeContracts(state, catalog) {
  for (const contract of state.contracts) {
    if (contract.deadline < state.day && ['open', 'accepted'].includes(contract.status)) contract.status = 'expired';
  }
  const cycle = Math.floor((state.day - 1) / 4);
  if (state.contracts.some(c => c.cycle === cycle)) return;
  const goods = [['wheat', 'eggs'], ['corn', 'milk'], ['pumpkin', 'meat'], ['turnip', 'wool']][state.season];
  goods.forEach((good, i) => {
    const quantity = i ? 4 : 12;
    state.contracts.push({ id: cycle + '-' + good, cycle, good, quantity,
      reward: Math.round(quantity * marketPrice(state, catalog, good) * 1.4),
      deadline: cycle * 4 + 4, status: 'open' });
  });
  state.contracts = state.contracts.slice(-12); state.revision++;
}

export function actOnContract(state, id, action) {
  const contract = state.contracts.find(c => c.id === id);
  if (!contract || contract.deadline < state.day) return { ok: false, text: 'Contract expired' };
  if (action === 'accept' && contract.status === 'open') contract.status = 'accepted';
  else if (action === 'deliver' && contract.status === 'accepted') {
    const other = state.contracts.filter(c => c.id !== id && c.good === contract.good && c.status === 'accepted').reduce((n, c) => n + c.quantity, 0);
    if (state.inventory[contract.good] - other < contract.quantity) return { ok: false, text: 'Grow or collect the reserved order' };
    state.inventory[contract.good] -= contract.quantity;
    transact(state, contract.reward); contract.status = 'complete';
  } else if (action === 'cancel' && contract.status === 'accepted') contract.status = 'open';
  else return { ok: false, text: 'Order unavailable' };
  state.revision++;
  return { ok: true, text: 'CONTRACT ' + contract.status.toUpperCase() };
}
