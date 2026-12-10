export function createGranaryLedger(host, state, catalog) {
  const root = element('section', 'ledger-panel modal glass', host);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Granary inventory and seasonal ledger');
  let signature = '';
  function update() {
    const visible = state.panel === 'granary' || state.panel === 'summary';
    root.classList.toggle('is-open', visible);
    root.inert = !visible;
    root.setAttribute('aria-hidden', String(!visible));
    if (!visible) return;
    const next = state.revision + '|' + state.panel;
    if (next === signature) return;
    signature = next;
    root.innerHTML = state.panel === 'summary' ? summaryMarkup(state) : ledgerMarkup(state, catalog);
  }
  return { root, update };
}

function ledgerMarkup(state, catalog) {
  const inventory = granaryInventory(state, catalog);
  const worth = farmValuation(state, catalog);
  const ledger = seasonLedger(state, catalog);
  const season = catalog.seasons[state.season];
  const tally = farmSeasonTally(state, catalog);
  return `
    ${closeButton()}
    <div class="eyebrow">THE YEAR IN YOUR OWN HANDS / SEASON & GRANARY</div>
    <h2>${tally.title}</h2>
    <div class="grade-seal"><small>GRADE</small><b>${tally.grade}</b><span>${tally.titleLabel}</span></div>
    ${almanacTabs('granary')}
    <div class="worth-line"><strong>${formatMoney(worth.total)} <span>NET WORTH</span></strong><b>${state.acres.toFixed(1)} ACRES</b></div>
    <div class="ledger-subtitle"><b>CROPS ${formatMoney(tally.cropValue)}</b><b>BARN ${formatMoney(tally.barnValue)}</b><span>${tally.harvested} BU HARVESTED / ${tally.score} STEWARDSHIP</span></div>
    <div class="ledger-columns">
      <section><div class="ledger-heading"><b>IN YOUR GRANARY</b><span>MARKET VALUE</span></div>
        ${inventory.rows.filter((row) => row.amount > 0 || ['wheat', 'corn', 'eggs', 'meat'].includes(row.good)).map((row) => `<div class="inventory-item"><span>${row.good === 'meat' ? 'PORK / MEAT' : row.good.toUpperCase()}</span><b>${row.amount} ${catalog.crops[row.good] ? 'BU' : 'UNITS'}</b><strong>${formatMoney(row.value)}</strong></div>`).join('')}
        <div class="storage-caption"><b>STORAGE ${inventory.used} / ${inventory.capacity}</b><span>${formatMoney(inventory.value)} TOTAL</span></div>
        <div class="meter"><i style="width:${percent(inventory.percent)}"></i></div>
      </section>
      <section class="year-ledger"><div class="ledger-heading"><b>FOUR-SEASON RETURNS</b><span>NET PROFIT</span></div>
        ${seasonChartRows(state, catalog).map((row) => `<div class="season-return ${row.negative ? 'expense' : ''}"><span>${row.season}<small>${row.days} DAYS RECORDED</small></span><div class="profit-bar"><i style="width:${row.fraction * 100}%"></i></div><b>${formatMoney(row.net)}</b></div>`).join('')}
        <div class="livestock-ledger">${dairyIncomeProjection(state, catalog).filter((herd) => herd.count).map((herd) => `<span><b>${herd.count} ${herd.title}</b><small>${herd.good.toUpperCase()} / ${formatMoney(herd.value)} PER DAY</small></span>`).join('')}</div>
      </section>
    </div>
    <footer class="ledger-footer"><span>${seasonalFieldNote(state)}</span><button data-action="collect">COLLECT ANIMAL PRODUCE</button><button class="primary" data-action="close">BACK TO THE FIELDS &gt;</button></footer>`;
}

function summaryMarkup(state) {
  const summary = state.summary;
  if (!summary) return '';
  return `
    ${closeButton()}
    <div class="eyebrow">A GOOD DAY'S WORK</div>
    <h2>DAY ${summary.day} / FARM JOURNAL</h2>
    <div class="summary-metrics">
      <div><small>HARVESTED</small><strong>${summary.harvested} BU</strong></div>
      <div><small>MARKET RECEIPTS</small><strong>${formatMoney(summary.earned)}</strong></div>
      <div><small>INVESTED</small><strong>${formatMoney(summary.spent)}</strong></div>
      <div><small>DAILY NET</small><strong>${formatMoney(summary.net)}</strong></div>
    </div>
    <p class="summary-note">Your animals rested, the crops grew, and a new day is ready.</p>
    <button class="primary summary-continue" data-action="close">BEGIN DAY ${state.day} &gt;</button>`;
}

export function ledgerTotals(state) {
  return state.ledger.reduce((totals, entry) => {
    totals.earned += entry.earned;
    totals.spent += entry.spent;
    totals.net += entry.net;
    totals.harvested += entry.harvested;
    return totals;
  }, {
    earned: 0,
    spent: 0,
    net: 0,
    harvested: 0,
  });
}

export function ledgerLabel(state) {
  return state.panel === 'summary' ? 'DAILY FARM JOURNAL' : 'GRANARY & LIVESTOCK LEDGER';
}

export function seasonProfitColor(net) {
  return net >= 0 ? 'profit' : 'expense';
}

export function grainStorageText(state, catalog) {
  const inventory = granaryInventory(state, catalog);
  return inventory.used + ' / ' + inventory.capacity + ' UNITS';
}

export function currentDayNet(state) {
  return state.daily.earned - state.daily.spent;
}

export function ledgerAssetRows(state, catalog) {
  const value = farmValuation(state, catalog);
  return [
    { name: 'CASH', value: value.cash },
    { name: 'STORED PRODUCE', value: value.inventory },
    { name: 'STANDING CROPS', value: value.crops },
    { name: 'LAND EQUITY', value: value.land },
    { name: 'LIVESTOCK EQUITY', value: value.livestock },
    { name: 'MACHINE EQUITY', value: value.equipment },
  ].map((row) => ({
    ...row,
    formatted: formatMoney(row.value),
    fraction: value.total ? row.value / value.total : 0,
  }));
}

export function summaryTitle(state) {
  return state.summary ? state.summary.season + ' / DAY ' + state.summary.day : 'FARM JOURNAL';
}

import { element, closeButton, percent } from './topbar.js';
import { formatMoney } from '../core/catalog.js';
import { granaryInventory, farmValuation, seasonLedger } from '../simulation/granary.js';
import { livestockSummary } from '../simulation/livestock.js';
import { seasonalFieldNote } from '../world/seasons.js';
import { dairyIncomeProjection } from '../simulation/livestock-breeding-dairy.js';
import { farmSeasonTally, seasonChartRows } from '../simulation/season-tally.js';
import { almanacTabs } from './almanac.js';
