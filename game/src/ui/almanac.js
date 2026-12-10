import { createView, button, panelHeader, panelTabs, weatherIcon } from './dom.js';
import { seasonalCalendar, plantingForecast, cropRoi, livestockRoi } from '../simulation/planning.js';
import { marketPrice } from '../simulation/market.js';

export function createHomesteadAlmanac(host, state, catalog) {
  return createView(host, 'modal almanac', () => {
    const calendar = seasonalCalendar(state, catalog);
    const keys = state.season === 2 ? ['potato', 'sunflower', 'pumpkin', 'saffron'] : ['wheat', 'turnip', 'corn', 'strawberry'];
    const roi = keys.map(k => cropRoi(state, catalog, k));
    roi.push(livestockRoi(state, catalog, 'hen'), livestockRoi(state, catalog, 'pig'));
    const guide = plantingForecast(state, catalog, state.selectedCrop);
    return `${panelHeader('Homestead Almanac', '12-DAY ' + catalog.seasons[state.season] + ' CALENDAR / 8 CROPS')}
      ${panelTabs('almanac')}
      <div class="almanac-split">
        <div class="calendar-pane"><h3>PLAN THE HARVEST</h3>
          <div class="calendar-grid">${calendar.map(calendarDay).join('')}</div>
          <div class="planting-guide">
            <strong>SOW TODAY &gt; RIPE IN TIME?</strong>
            <b>${guide.safe ? 'YES / IN TIME' : 'WAIT / TOO LATE'}</b>
            <p>Sow today &gt; ripe by Day ${(guide.ripeDay - 1) % 12 + 1}. Water daily.</p>
          </div>
          <div class="artisan-card"><h3>${button('shop', 'ARTISAN MILL / +45% [B]')}</h3>
            ${['flour', 'cheese', 'preserves'].map(k => `<span>${catalog.artisan[k].name}<b>$${marketPrice(state, catalog, k).toFixed(2)}</b></span>`).join('')}
          </div>
        </div>
        <div class="roi-pane"><h3>CROP &amp; BARN RETURNS</h3>
          <table class="roi-table"><thead><tr>
            <th>CROP</th><th>GROW</th><th>COST</th><th>VALUE</th><th>NET/D</th>
          </tr></thead><tbody>${roi.map(roiRow).join('')}</tbody></table>
          <small class="roi-note">Net: care excluded; barn feed deducted.<br>Livestock: upfront cost.</small>
          <div class="upgrade-hero"><small>8-ROW RUBBER-TRACKED HARVESTER</small>
            <strong>VANGUARD TR-9000</strong>
            ${button('upgrade', '$1,500 / UPGRADE', 'machine:2', false, state.vehicleTier === 2)}
          </div>
          <div class="upgrade-row">
            ${button('upgrade', 'EAST MEADOW<br><b>$' + (300 + (state.acres - 3) * 100) + ' / ACRE</b>', 'land:0', false, state.acres === 9)}
            ${button('upgrade', 'WINTER GREENHOUSE<br><b>$180 / HEATED</b>', 'greenhouse:0')}
          </div>
        </div>
      </div>`;
  }, () => state.panel === 'almanac');
}

function calendarDay(day) {
  const badge = day.fair ? '+' + Math.round((day.fair.premium - 1) * 100) + '% FAIR' : day.weather === 'Frost' ? 'FROST 1 C' : day.weather.toUpperCase();
  return `<div class="calendar-day ${day.today ? 'today' : ''} ${day.fair ? 'fair-day' : ''}">
    <b>${day.number}</b>${weatherIcon(day.weather)}<span>${badge}</span></div>`;
}

function roiRow(row) {
  return `<tr><th>${row.name}</th><td>${row.days}d</td><td>$${row.cost}</td>
    <td>$${Math.round(row.value)}</td><td class="roi-profit">$${Math.round(row.daily)}</td></tr>`;
}
