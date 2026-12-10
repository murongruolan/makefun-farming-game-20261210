export function createHomesteadAlmanac(host, state, catalog) {
  const root = element('section', 'almanac-panel modal glass', host);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Homestead almanac, seasonal planning and upgrades');
  let signature = '';
  function update() {
    const visible = state.panel === 'almanac';
    root.classList.toggle('is-open', visible);
    root.inert = !visible;
    root.setAttribute('aria-hidden', String(!visible));
    if (!visible) return;
    const next = [state.day, state.revision, state.season].join(':');
    if (next === signature) return;
    signature = next;
    root.innerHTML = almanacMarkup(state, catalog);
  }
  return { root, update };
}

function almanacMarkup(state, catalog) {
  return `${closeButton()}
    <div class="eyebrow">THE HOMESTEAD COMPANION / YEAR ${Math.floor((state.day - 1) / YEAR_DAYS) + 1}</div>
    <h2>Homestead Almanac</h2>
    ${almanacTabs('almanac')}
    <div class="almanac-columns">
      <section><h3>${catalog.seasons[state.season]} / 12-DAY CALENDAR</h3>
        <div class="almanac-days">${seasonalAlmanac(state, catalog).map(dayMarkup).join('')}</div>
        <div class="calendar-key"><span>${icon('sun')} SUN</span><span>${icon('rain')} RAIN / FREE WATER</span><span>${icon('snow')} FROST NIGHT</span></div>
        <h3 class="planting-heading">SOW TODAY / RIPE IN TIME?</h3>
        <div class="planting-guide">${planningRows(state, catalog).filter((row) => row.key !== 'turnip').map((row) => `<div><b>${row.name}</b><span class="${row.forecast.safe ? 'safe' : 'risk'}">${row.forecast.safe ? 'YES' : 'RISK'} / ${row.forecast.duration} DAYS</span></div>`).join('')}</div>
        <p class="paper-note">Water daily. Fertilize for +50% growth & yield.<br>Rotate crop families for +25% yield. Winter: use a greenhouse.</p>
      </section>
      <section><h3>CROP & BARN / RETURN ON INVESTMENT</h3>
        ${roiTableMarkup(state, catalog)}
        <h3 class="upgrade-heading">GROW YOUR HOMESTEAD</h3>
        ${almanacUpgradeMarkup(state, catalog)}
        <button class="almanac-coop-link" data-action="shop">COUNTRY CO-OP / SEEDS, LIVESTOCK & ORDERS &gt;</button>
      </section>
    </div>
    <footer class="almanac-footer"><span>Well-watered crop estimates at forecast market prices.</span><button data-action="night">[L] SLEEP / NEXT DAY</button></footer>`;
}

function dayMarkup(day) {
  const event = day.event || (day.frost ? 'FROST ' + day.temperature + 'C' : day.weather.toUpperCase());
  return `<div class="almanac-day ${day.today ? 'today' : ''} ${day.past ? 'past' : ''} ${day.event ? 'fair-day' : ''}" title="Day ${day.number}: ${event}">
    <div><b>${String(day.number).padStart(2, '0')}</b>${icon(day.symbol)}</div>
    <small>${event}</small>${day.today ? '<em>TODAY</em>' : day.orders.length ? '<em>ORDER DUE</em>' : ''}
  </div>`;
}

export function almanacTabs(selected) {
  return `<nav class="paper-tabs" aria-label="Homestead book sections">
    <button data-action="almanac" class="${selected === 'almanac' ? 'selected' : ''}">[N] ALMANAC</button>
    <button data-action="shop" class="${selected === 'shop' ? 'selected' : ''}">[B] COUNTRY CO-OP</button>
    <button data-action="granary" class="${selected === 'granary' ? 'selected' : ''}">[G] FARM LEDGER</button>
  </nav>`;
}

export function roiTableMarkup(state, catalog) {
  const crops = planningRows(state, catalog).filter((row) => row.key !== 'turnip');
  const animals = ['hen', 'pig', 'cow'].map((kind) => livestockReturnOnInvestment(state, catalog, kind));
  return `<table class="roi-table"><thead><tr><th>CROP / ANIMAL</th><th>GROW</th><th>COST</th><th>VALUE</th><th>NET/D</th></tr></thead><tbody>
    ${crops.map((row) => `<tr><th><i class="crop-dot ${row.key}"></i>${row.name}</th><td>${row.days}D</td><td>$${row.cost}</td><td>$${row.gross}</td><td><b>$${row.profitPerDay.toFixed(0)}</b></td></tr>`).join('')}
    ${animals.map((row) => `<tr class="barn-roi"><th>${row.name}</th><td>${row.days}D</td><td>$${row.cost}</td><td>$${row.gross.toFixed(0)}</td><td><b>$${row.profitPerDay.toFixed(0)}</b></td></tr>`).join('')}
    </tbody></table><small class="roi-caption">Crops: seed cost / harvest value. Animals: purchase / daily produce, less feed.</small>`;
}

export function almanacUpgradeMarkup(state, catalog) {
  const upgrades = upgradeOffers(state, catalog).filter((offer) => offer.tier > 0);
  return `<div class="almanac-upgrades">
    <span class="fleet-origin">RUSTBELT MK-I / YOUR FIRST TWO ROWS</span>
    ${upgrades.map((offer) => `<button data-action="upgrade" data-value="${offer.tier}" ${offer.owned ? 'disabled' : ''} class="upgrade-choice ${offer.tier === 2 ? 'tracked-choice' : ''}">
      ${icon('tractor')}<span><b>${offer.tier === 2 ? 'VANGUARD TR-9000' : 'Wide Seeder / Sprayer'}</b><small>${offer.width} ROWS / ${offer.tier === 2 ? 'RUBBER TRACKS + PANORAMIC CAB' : 'HEARTLAND S-450 / 2X SPEED'}</small></span><strong>${offer.owned ? 'OWNED' : formatMoney(offer.offerPrice)}</strong>
    </button>`).join('')}
    <div class="land-fuel-offers"><button data-action="land" ${state.acres >= 9 ? 'disabled' : ''}>${icon('land')}<span>East Meadow Deed<small>+1.0 ACRE / UP TO 9.0</small></span><b>${state.acres >= 9 ? 'OWNED' : formatMoney(landPrice(state, catalog))}</b></button>
      <button data-action="supply" data-value="diesel">${icon('fuel')}<span>Diesel Refill<small>10 GAL / TANK LIMITED</small></span><b>$30</b></button></div>
  </div>`;
}

export function almanacAccessibleSummary(state, catalog) {
  const rows = planningRows(state, catalog);
  const safe = rows.filter((row) => row.forecast.safe).map((row) => row.name);
  return [
    catalog.seasons[state.season] + ', twelve-day season',
    'Safe to sow: ' + (safe.join(', ') || 'use the winter greenhouse'),
    'Rotate families for twenty-five percent more yield',
  ].join('. ');
}

export function calendarCellDescription(day) {
  return ['Day ' + day.number, day.label, day.event, day.today ? 'Today' : ''].filter(Boolean).join(', ');
}

export function almanacCalendarDimensions() {
  return { columns: 4, rows: 3, days: SEASON_DAYS, yearDays: YEAR_DAYS };
}

export function almanacPanelSnapshot(state, catalog) {
  return {
    title: 'Homestead Almanac',
    calendar: seasonalAlmanac(state, catalog).map(calendarCellDescription),
    crops: planningRows(state, catalog).map((row) => ({
      crop: row.key,
      growDays: row.days,
      profitPerDay: row.profitPerDay,
      safeToSow: row.forecast.safe,
      harvestDay: row.forecast.ripeDay,
    })),
    upgrades: upgradeOffers(state, catalog),
    acreage: state.acres,
    cash: state.money,
    keyboard: { almanac: 'N', shop: 'B', ledger: 'G', sleep: 'L' },
  };
}

import { element, icon, closeButton } from './topbar.js';
import { seasonalAlmanac, planningRows, livestockReturnOnInvestment } from '../simulation/almanac-planning.js';
import { SEASON_DAYS, YEAR_DAYS } from '../simulation/calendar.js';
import { formatMoney } from '../core/catalog.js';
import { upgradeOffers, landPrice } from '../simulation/upgrades.js';
