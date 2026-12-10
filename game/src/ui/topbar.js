import { createView, button, weatherIcon } from './dom.js';
import { formatMoney } from '../core/catalog.js';
import { clockLabel, dayNumber } from '../simulation/calendar.js';
import { forecast } from '../simulation/weather.js';
import { granaryInventory } from '../simulation/accounting.js';

export function createTopStatusBar(host, state, catalog) {
  return createView(host, 'topbar', () => {
    const stock = granaryInventory(state, catalog), year = Math.floor((state.day - 1) / 48) + 1;
    const resources = [[formatMoney(state.money), 'CASH'], [state.diesel.toFixed(0), 'GAL DIESEL'],
      [state.inventory.eggs, 'EGGS'], [state.inventory.meat, 'PORK'], [stock.grain, 'GRAIN BU'], [state.acres.toFixed(1), 'ACRES']];
    const pills = forecast(state, catalog).map((day, i) => `<span class="forecast ${day.fair ? 'fair' : ''}">${weatherIcon(day.weather)}<span>${i ? 'D' + ((day.day - 1) % 12 + 1) : 'NOW'} ${day.fair ? day.fair.name + ' +' + Math.round((day.fair.premium - 1) * 100) + '%' : day.weather === 'Frost' ? 'FROST 1 C' : day.weather.toUpperCase()}</span></span>`).join('');
    return `<div class="ribbon-main"><div class="season-clock">${weatherIcon(state.weather)}<strong>${catalog.seasons[state.season]}<small>DAY ${dayNumber(state)} / YEAR ${year}</small></strong><b>${clockLabel(state)}<small>${state.weather.toUpperCase()}</small></b></div><div class="assets">${resources.map(([n, label]) => `<span><b>${n}</b><small>${label}</small></span>`).join('')}</div></div>
      <div class="ribbon-lower"><div class="speed">${[0, 1, 2, 4].map(n => button('speed', n ? n + 'x' : '||', String(n), n === state.speed)).join('')}</div><div class="forecast-row">${pills}</div><nav>${button('shop', 'SHOP [B]')}${button('almanac', 'ALMANAC [N]')}${button('granary', 'GRANARY [G]')}${button('map', 'MAP')}${button('help', '? [H]')}</nav></div>`;
  });
}
