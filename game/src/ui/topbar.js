export function createTopStatusBar(host, state, catalog) {
  const bar = element('header', 'topbar', host);
  bar.innerHTML = `
    <div class="time-cluster">
      <span class="sun-mark">${icon('sun')}</span>
      <div><strong id="season-time"></strong><small id="weather-time"></small></div>
    </div>
    <nav class="speed-controls" aria-label="Time speed">
      ${[0, 1, 2, 4].map((speed) => `<button data-action="speed" data-value="${speed}" aria-label="${speed ? speed + ' times speed' : 'Pause'}">${speed ? speed + 'x' : '||'}</button>`).join('')}
    </nav>
    <div class="ribbon-forecast" aria-label="Three-day weather and events"></div>
    <div class="assets">
      ${assetMarkup('cash', 'cash', 'CASH')}
      ${assetMarkup('fuel', 'fuel', 'GAL')}
      ${assetMarkup('eggs', 'egg', 'EGGS')}
      ${assetMarkup('meat', 'produce', 'MEAT')}
      ${assetMarkup('grain', 'wheat', 'GRAIN BU')}
      ${assetMarkup('acres', 'land', 'ACRES')}
    </div>
    <nav class="ribbon-actions"><button data-action="shop">SHOP <kbd>B</kbd></button><button data-action="almanac">ALMANAC <kbd>N</kbd></button><button data-action="granary">GRANARY <kbd>G</kbd></button></nav>`;
  const season = bar.querySelector('#season-time');
  const weather = bar.querySelector('#weather-time');
  const values = Object.fromEntries(['cash', 'fuel', 'eggs', 'meat', 'grain', 'acres'].map((key) => [key, bar.querySelector('#asset-' + key)]));
  function update() {
    season.textContent = catalog.seasons[state.season] + ' / D' + dayNumber(state) + ' / Y' + (Math.floor((state.day - 1) / YEAR_DAYS) + 1);
    weather.textContent = clockLabel(state) + ' / ' + state.weather.toUpperCase();
    const forecast = bar.querySelector('.ribbon-forecast');
    if (forecast.dataset.day !== String(state.day)) {
      forecast.dataset.day = state.day;
      forecast.innerHTML = threeDayOutlook(state, catalog).map((day, index) => `<span class="forecast-pill ${day.event ? 'fair' : ''}" title="${day.label}">${icon(day.symbol)}<b>+${index + 1}</b>${day.event || day.label}</span>`).join('');
    }
    values.cash.textContent = formatMoney(state.money);
    values.fuel.textContent = state.diesel.toFixed(state.diesel < 10 ? 1 : 0);
    values.eggs.textContent = state.inventory.eggs;
    values.meat.textContent = state.inventory.meat;
    values.grain.textContent = grainCount(state, catalog);
    values.acres.textContent = state.acres.toFixed(1);
    bar.querySelectorAll('[data-action="speed"]').forEach((button) => {
      const selected = Number(button.dataset.value) === state.speed;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }
  update();
  return { root: bar, update };
}

export function element(tag, className, parent, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  if (parent) parent.appendChild(node);
  return node;
}

export function icon(name) {
  const paths = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    rain: '<path d="M5 14a5 5 0 1 1 3-9 5 5 0 0 1 9 1c7 0 7 8 1 8H5m2 3-2 4m8-4-2 4m8-4-2 4"/>',
    cloud: '<path d="M5 19a6 6 0 1 1 2-12 6 6 0 0 1 11 2c7 1 6 10 0 10H5z"/>',
    snow: '<path d="M12 2v20M3 7l18 10M3 17 21 7M8 4l4 4 4-4M8 20l4-4 4 4"/>',
    cash: '<path d="M3 5h18v14H3zM3 9c3 0 4-1 4-4m10 0c0 3 1 4 4 4M3 15c3 0 4 1 4 4m10 0c0-3 1-4 4-4"/><circle cx="12" cy="12" r="3"/>',
    fuel: '<path d="M5 21V3h10v18M3 21h14M7 6h6v5H7m8-6 4 4v8c0 3 3 3 3 0V9l-3-3"/>',
    egg: '<path d="M19 15c0 9-14 9-14 0C5 7 10 2 12 2s7 5 7 13z"/>',
    produce: '<path d="M4 18c-4-7 5-16 11-12 6 4 4 9-1 10-3 0-5 5-10 2zM16 7l4-4m-1 3 3-1"/>',
    wheat: '<path d="M12 22V3m0 6C5 9 5 4 5 4s7 0 7 5zm0 6c-7 0-7-5-7-5s7 0 7 5zm0-3c7 0 7-5 7-5s-7 0-7 5zm0 6c7 0 7-5 7-5s-7 0-7 5z"/>',
    land: '<path d="m2 8 10-5 10 5-10 5L2 8zm0 5 10 5 10-5M2 18l10 5 10-5"/>',
    hoe: '<path d="m5 21 9-16m-4 0 10 6 2-4-10-5z"/>',
    seed: '<path d="M5 8h14l1 13H4L5 8zm2-5h10l2 5H5l2-5zm5 14v-5m0 3c-4 0-4-3-4-3s4 0 4 3zm0-1c4 0 4-3 4-3s-4 0-4 3z"/>',
    water: '<path d="M4 10h10v10H4zM6 10V6c0-5 6-5 6 0v4m2 4 6-6 2 2-7 7M2 12H0v6h4"/>',
    shovel: '<path d="m4 22 12-16m-1-4 6 4-3 4-6-4 3-4zM5 15l5 4c-3 5-7 5-9 3l4-7z"/>',
    sickle: '<path d="M4 22 9 12m0 0C2 4 12-2 20 4c-9-1-6 5-11 8z"/>',
    bucket: '<path d="m4 9 2 13h12l2-13H4zm2 0V6c0-7 12-7 12 0v3"/>',
    tractor: '<path d="M3 16V9h7V3h7v10h4v5M10 9h7M2 12h7"/><circle cx="7" cy="18" r="4"/><circle cx="20" cy="19" r="3"/>',
    barn: '<path d="M2 10 12 2l10 8v12H2V10zm7 12V12h6v10M6 8h12"/>',
    sound: '<path d="M3 9h4l6-5v16l-6-5H3V9zm14-2c4 3 4 7 0 10m3-13c6 5 6 11 0 16"/>',
    close: '<path d="m5 5 14 14M5 19 19 5"/>',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.land}</svg>`;
}

export function grainCount(state, catalog) {
  return Object.keys(catalog.crops).reduce((sum, crop) => sum + state.inventory[crop], 0);
}

function assetMarkup(id, symbol, caption) {
  return `<div class="asset asset-${id}">${icon(symbol)}<div><b id="asset-${id}"></b><small>${caption}</small></div></div>`;
}

export function buttonMarkup(action, text, className = '', value = '') {
  return `<button class="${className}" data-action="${action}" data-value="${value}">${text}</button>`;
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

export function percent(value) {
  return Math.round(Math.max(0, Math.min(1, value)) * 100) + '%';
}

export function accessibleToggle(button, selected) {
  button.classList.toggle('selected', selected);
  button.setAttribute('aria-pressed', String(selected));
}

export function closeButton() {
  return `<button class="close-panel" data-action="close" aria-label="Close panel">${icon('close')}</button>`;
}

export function topbarAccessibleSummary(state, catalog) {
  return [
    catalog.seasons[state.season],
    'Day ' + dayNumber(state),
    clockLabel(state),
    state.weather,
    formatMoney(state.money),
    state.diesel.toFixed(1) + ' gallons diesel',
    grainCount(state, catalog) + ' bushels stored',
    state.acres.toFixed(1) + ' acres owned',
  ].join(', ');
}

import { clockLabel, dayNumber, YEAR_DAYS } from '../simulation/calendar.js';
import { threeDayOutlook } from '../simulation/almanac-planning.js';
import { formatMoney } from '../core/catalog.js';
