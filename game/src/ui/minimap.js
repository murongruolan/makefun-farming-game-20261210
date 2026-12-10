import { createView, button } from './dom.js';
import { cropStage } from '../core/catalog.js';
import { forecast } from '../simulation/weather.js';

export function createHomesteadMap(host, state, catalog) {
  return createView(host, 'map-drawer', () => {
    const acres = Array.from({ length: 9 }, (_, i) => {
      const cells = state.cells.filter(c => c.acre === i);
      const ripe = cells.filter(c => cropStage(c) === 3).length;
      const growing = cells.filter(c => c.crop).length;
      return `<div class="map-acre ${i >= state.acres ? 'locked-acre' : ripe ? 'ripe-acre' : growing ? 'growing-acre' : 'loam-acre'}"><b>${i + 1}</b><span>${i >= state.acres ? 'DEED' : ripe ? ripe + ' RIPE' : growing ? 'GROWING' : 'LOAM'}</span></div>`;
    }).join('');
    return `<header><strong>HOMESTEAD / ${state.acres.toFixed(1)} ACRES</strong>${button('map', 'CLOSE')}</header><div class="acre-grid">${acres}</div><p>GOLD = RIPE / GREEN = GROWING</p><div class="map-forecast">${forecast(state, catalog).map(d => `<span>DAY ${d.day}: ${d.weather}${d.fair ? ' / ' + d.fair.name : ''}</span>`).join('')}</div>${button('night', '[L] END DAY / SLEEP')}`;
  }, () => state.mapOpen && state.started && !state.panel);
}
