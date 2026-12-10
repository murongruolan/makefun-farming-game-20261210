import { createView, button, icon } from './dom.js';
import { granaryInventory } from '../simulation/accounting.js';
import { machineSpeedMph } from '../machinery/physics.js';
import { formatMoney } from '../core/catalog.js';

export function createAdaptiveToolbar(host, state, catalog) {
  return createView(host, 'bottom-dock', () => {
    if (state.driving) {
      const machine = catalog.machines[state.vehicleTier];
      return `<div class="vehicle-strip"><div class="machine-name"><small>DIESEL FIELDWORK</small><strong>${machine.name}</strong></div><div class="vehicle-modes">${catalog.modes.map((mode, i) => button('mode', (i + 1) + ' ' + mode, String(i), i === state.mode)).join('')}</div><div class="vehicle-stat"><b>${state.diesel.toFixed(1)}</b><small>GAL</small></div><div class="vehicle-stat"><b>${Math.round(machineSpeedMph(state))}</b><small>MPH</small></div><div class="vehicle-stat"><b>${machine.width}</b><small>ROWS</small></div><div class="vehicle-actions">${button('view', state.firstPerson ? '[V] 3P CHASE' : '[V] 1P CAB')}${button('work', state.working ? 'WORKING / STOP' : 'START IMPLEMENT', '', state.working)}${button('drive', '[F] EXIT')}</div></div>`;
    }
    const tools = [[0, 'Hoe', 'hoe'], [2, 'Water', 'water'], [4, 'Sickle', 'sickle'], [5, 'Feed', 'feed'], [6, 'Key', 'key'], [3, 'Fertilize', 'fertilizer']];
    const stock = granaryInventory(state, catalog);
    const seeds = state.seedPage ? ['turnip', 'potato', 'sunflower', 'saffron'] : ['wheat', 'corn', 'pumpkin', 'strawberry'];
    return `<div class="dock-group tools"><h3>TOOLS <span>[1-6] / WHEEL</span></h3><div class="tool-slots">${tools.map(([id, name, symbol], i) => button('tool', `<small>${i + 1}</small>${icon(symbol)}<span>${name}</span>`, String(id), state.tool === id)).join('')}</div></div>
      <div class="dock-group seeds"><h3>SEEDS ${button('seedpage', state.seedPage ? '5-8 / NEXT >' : '1-4 / NEXT >')}</h3><div class="seed-slots">${seeds.map(key => button('crop', `<i class="seed-pouch ${key}">${icon('wheat')}</i><b>${state.seeds[key]}</b><span>${catalog.crops[key].name}</span>`, key, state.selectedCrop === key && state.tool === 1)).join('')}</div></div>
      <div class="dock-group harvest"><h3>HARVEST &amp; BARN</h3><div class="harvest-slots"><span><b>${stock.grain}</b>GRAIN BU</span><span><b>${state.inventory.eggs}</b>EGGS</span><span><b>${state.inventory.meat}</b>PORK</span><span class="value-badge"><b>${formatMoney(stock.value)}</b>VALUE</span></div></div>`;
  }, () => state.started && !state.panel);
}
