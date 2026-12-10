import { createView, button, panelHeader, panelTabs } from './dom.js';
import { granaryInventory, seasonTally } from '../simulation/accounting.js';
import { animalLabel } from '../simulation/livestock.js';
import { formatMoney } from '../core/catalog.js';

export function createGranaryLedger(host, state, catalog) {
  return createView(host, 'modal ledger', () => {
    const stock = granaryInventory(state, catalog), tally = seasonTally(state, catalog);
    const max = Math.max(1, ...tally.returns.map(r => Math.abs(r.net)));
    const title = state.panel === 'summary' ? 'DAY ' + state.summary.day + ' COMPLETE' : state.screenshot === 'ledger' ? 'YEAR 1 COMPLETE' : 'Farm & Granary Ledger';
    const herd = ['hen', 'pig', 'cow', 'sheep'].map(type => {
      const count = state.animals.filter(a => a.type === type).length;
      return count ? animalLabel(type, count) : '';
    }).filter(Boolean).join(' / ');
    return `${panelHeader(title, 'GRANARY & LIVESTOCK / FOUR-SEASON RETURNS')}${panelTabs('granary')}
      <div class="ledger-hero">
        <div><span>NET WORTH / ${state.acres.toFixed(1)} ACRES</span><strong>${formatMoney(tally.netWorth)}</strong></div>
        <div class="grade-seal"><small>FARM GRADE</small><b>GRADE ${tally.grade}</b>
          <span>${tally.grade === 'S' ? 'MASTER FARMER' : 'GROWING HOMESTEAD'}</span></div>
      </div>
      <div class="profit-chart">${tally.returns.map(row => `
        <div><b>${formatMoney(row.net)}</b>
          <i class="${row.net < 0 ? 'loss' : ''}" style="height:${18 + Math.abs(row.net) / max * 68}px"></i>
          <span>${row.season}</span></div>`).join('')}</div>
      <div class="ledger-totals"><div><b>${stock.grain} BU</b><span>CROPS IN GRANARY</span></div>
        ${tally.barn.map(row => `<div><b>${row.quantity}</b><span>${row.key.toUpperCase()} / ${formatMoney(row.value)}</span></div>`).join('')}
      </div>
      <div class="herd-line">${herd}</div>
      <div class="stock-line">ARTISAN / ${Object.keys(catalog.artisan).map(k => `${k.toUpperCase()} ${state.inventory[k]}`).join(' / ')}</div>
      <div class="ledger-foot">
        <span>STORAGE ${Math.ceil(stock.used)} / ${stock.capacity}<br>MARKET VALUE <b>${formatMoney(stock.value)}</b></span>
        <span>${state.panel === 'summary' ? 'TODAY NET <b>' + formatMoney(state.summary.net) + '</b><br>' + state.summary.harvested + ' BU HARVESTED' : 'Care daily. Trade on fair days.'}</span>
        ${button('close', 'BACK TO FARM')}
      </div>`;
  }, () => ['granary', 'summary'].includes(state.panel));
}
