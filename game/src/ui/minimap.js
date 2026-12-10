export function createAcreCalendar(host, state, catalog) {
  const root = element('aside', 'acre-calendar glass', host);
  root.setAttribute('aria-label', 'Farm map and season calendar');
  root.innerHTML = `
    <button class="map-toggle" data-action="map-toggle">${icon('land')} MAP <span id="map-acreage"></span></button>
    <div class="mini-heading"><strong>HOMESTEAD MAP</strong><button data-action="map-toggle">CLOSE</button></div>
    <canvas id="farm-map" width="480" height="168" aria-label="Acre crop stage map"></canvas>
    <div class="map-legend"><span class="soil-dot">SOIL</span><span class="green-dot">GROWING</span><span class="gold-dot">RIPE</span></div>
    <div class="calendar-heading"><b id="calendar-season"></b><span>12-DAY SEASON</span></div>
    <div class="calendar-week" id="calendar-week"></div>
    <div class="festival-line" id="calendar-festival"></div>
    <div class="forecast-line" id="calendar-forecast"></div>
    <button class="night-button" data-action="night">[L] SLEEP UNTIL TOMORROW <span>&gt;</span></button>`;
  const canvas = root.querySelector('canvas');
  const context = canvas.getContext('2d');
  let revision = -1;
  let previousDay = -1;
  function update() {
    root.classList.toggle('expanded', Boolean(state.mapOpen));
    if (revision !== state.revision) {
      drawFarmMap(context, state, canvas.width, canvas.height);
      root.querySelector('#map-acreage').textContent = state.acres.toFixed(1) + ' AC';
      revision = state.revision;
    }
    if (previousDay !== state.day) {
      previousDay = state.day;
      root.querySelector('#calendar-season').textContent = catalog.seasons[state.season];
      root.querySelector('#calendar-week').innerHTML = calendarWeek(state).map((day) => {
        return `<span class="${day.today ? 'today' : day.past ? 'past' : ''}">${day.label}</span>`;
      }).join('');
      const festival = upcomingFestival(state, catalog);
      root.querySelector('#calendar-festival').textContent = festival.label + ' / ' + festival.name;
      root.querySelector('#calendar-forecast').textContent = weatherForecast(state, 2).map((day) => {
        return day.label + ': ' + day.weather.toUpperCase();
      }).join(' / ');
    }
  }
  update();
  return { root, update };
}

export function drawFarmMap(context, state, width, height) {
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#efe1c1';
  context.fillRect(0, 0, width, height);
  const margin = 9;
  const gap = 12;
  const cellWidth = (width - margin * 2 - gap * 2) / 3;
  const mapHeight = height - 22;
  for (let acre = 0; acre < 9; acre += 1) {
    const band = Math.floor(acre / 3);
    if (band > 0 && state.acres <= 3) continue;
    const rowHeight = state.acres > 3 ? mapHeight / 3 : mapHeight;
    const x = margin + acre % 3 * (cellWidth + gap);
    const y = 5 + band * rowHeight;
    const cells = state.cells.filter((cell) => cell.acre === acre);
    for (const cell of cells) {
      const stage = cropStage(cell);
      context.fillStyle = !cell.unlocked ? '#355044' : ['#7a5337', '#78a55b', '#a4b663', '#e9bf5e'][stage];
      context.fillRect(x + cell.col * cellWidth / 6, y + cell.row * (rowHeight - 20) / 8, cellWidth / 6 - 1.5, (rowHeight - 20) / 8 - 1.5);
    }
    context.font = 'bold 13px sans-serif';
    context.textAlign = 'center';
    context.fillStyle = '#4e3322';
    context.fillText(acre < state.acres ? 'ACRE ' + (acre + 1) : 'LOCKED', x + cellWidth / 2, y + rowHeight - 4);
  }
  const actor = state.driving ? state.vehicle : state.player;
  const x = margin + (actor.x + 20) / 45 * (width - margin * 2);
  const y = 10 + actor.z / (state.acres > 3 ? 60 : 20) * (mapHeight - 20);
  context.fillStyle = '#fff7d6';
  context.beginPath();
  context.arc(Math.max(5, Math.min(width - 5, x)), Math.max(5, Math.min(height - 25, y)), 5, 0, Math.PI * 2);
  context.fill();
}

export function acreStatus(state, acre) {
  const cells = state.cells.filter((cell) => cell.acre === acre && cell.unlocked);
  const ripe = cells.filter((cell) => cropStage(cell) === 3).length;
  const growing = cells.filter((cell) => [1, 2].includes(cropStage(cell))).length;
  return {
    owned: acre < state.acres,
    ripe,
    growing,
    empty: cells.length - ripe - growing,
  };
}

export function calendarHint(state, catalog) {
  const festival = upcomingFestival(state, catalog);
  return festival.name + ': ' + Math.round((festival.premium - 1) * 100) + '% ' + festival.good.toUpperCase();
}

export function mapStageColor(stage) {
  return ['#7a5337', '#78a55b', '#a4b663', '#e9bf5e'][stage] || '#355044';
}

export function calendarDaysRemaining(state) {
  return SEASON_DAYS - (state.day - 1) % SEASON_DAYS;
}

export function acreMapSummary(state) {
  const summary = [];
  for (let acre = 0; acre < 9; acre += 1) {
    const status = acreStatus(state, acre);
    summary.push({
      acre: acre + 1,
      ...status,
      label: !status.owned ? 'LOCKED' : status.ripe ? 'HARVEST' : status.growing ? 'GROWING' : 'PLANT',
    });
  }
  return summary;
}

export function seasonCalendarCaption(state, catalog) {
  const days = calendarDaysRemaining(state);
  return catalog.seasons[state.season] + ' / ' + days + ' DAYS LEFT';
}

import { element, icon } from './topbar.js';
import { cropStage } from '../core/catalog.js';
import { calendarWeek, upcomingFestival, SEASON_DAYS } from '../simulation/calendar.js';
import { weatherForecast } from '../simulation/weather.js';
