import * as THREE from '../vendor/three.module.min.js';
import { cropStage } from './crops.js';
import { clockLabel, dayNumber, setTimeSpeed, forecast, seasonalCalendar, plantingForecast, cropRoi, livestockRoi } from './calendar.js';
import { granaryInventory, seasonTally, formatMoney, marketPrice, upgradeCatalog, buySupply, sellProduce, craft, buyUpgrade, actOnContract, announce, snapshot, downloadJson } from './market.js';
import { animalLabel, fillTrough, breedLivestock, collectLivestock } from './animals.js';
import { machineSpeedMph, toggleDriving } from './machines.js';
import { toggleCamera } from './camera.js';

export function hud(h,s,c) {
  return [statusRibbon(h, s, c), toolDock(h, s, c), farmMap(h, s),
    almanacView(h, s, c), shopView(h, s, c), ledgerView(h, s, c), townOrder(h, s, c)];
}

function createView(host, className, render, visible = () => true) {
  const element = document.createElement('section'); element.className = className; host.append(element);
  let previous = '';
  const modal = className.includes('modal');
  if (modal) { element.setAttribute('role', 'dialog'); element.setAttribute('aria-modal', 'true'); }
  return { element, update() {
    const open = visible();
    if (modal) { element.classList.toggle('is-open', open); element.inert = !open; element.setAttribute('aria-hidden', String(!open)); }
    else element.hidden = !open;
    if (!open) return;
    const html = render();
    if (html !== previous) { element.innerHTML = html; previous = html; }
    if (modal) element.setAttribute('aria-label', element.querySelector('h1,h2')?.textContent || 'Farm panel');
  } };
}
function button(action, text, value = '', active = false, disabled = false) {
  return `<button type="button" data-action="${action}" data-value="${value}" class="${active ? 'active' : ''}" ${disabled ? 'disabled' : ''}>${text}</button>`;
}
function panelHeader(title, subtitle = '') {
  return `<header class="panel-head"><div><p>${subtitle}</p><h2>${title}</h2></div>${button('close', 'CLOSE [ESC]')}</header>`;
}
function panelTabs(active) {
  return `<nav class="panel-tabs">${[['almanac', 'ALMANAC [N]'], ['shop', 'CO-OP [B]'], ['granary', 'LEDGER [G]']].map(([key, title]) => button(key, title, '', active === key)).join('')}</nav>`;
}
function icon(name) {
  const paths = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12l2 2M4 20l2-2M18 6l2-2"/>',
    rain: '<path d="M4 14a4 4 0 011-8 6 6 0 0111 0 4 4 0 010 8H4m2 3l-2 4m8-4l-2 4m8-4l-2 4"/>',
    frost: '<path d="M12 1v22M2 6l20 12M2 18L22 6M8 3l4 4 4-4M8 21l4-4 4 4"/>',
    wheat: '<path d="M12 22V3m0 6C4 9 4 3 4 3c8 0 8 6 8 6m0 7c8 0 8-6 8-6-8 0-8 6-8 6"/>',
    hoe: '<path d="M5 22L17 4m-5-1l10 5-3 6-10-5z"/>',
    water: '<path d="M4 9h11v12H4zM6 9V4h7v5m2 5l6-5 2 3-8 7"/>',
    sickle: '<path d="M6 23L12 10M12 10C24 11 22-1 12 2c7 5 4 8 0 8"/>',
    feed: '<path d="M4 8h16l-3 14H7zM6 8a6 6 0 0112 0"/>',
    key: '<circle cx="8" cy="7" r="5"/><path d="M10 11l10 10m-5-5l3-3m0 6l3-3"/>',
    fertilizer: '<path d="M12 1v13m-5 0h10v5l-5 4-5-4zM4 7h3m10 0h3"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${paths[name] || paths.wheat}</svg>`;
}
function weatherIcon(weather) { return icon(['Frost', 'Snow'].includes(weather) ? 'frost' : ['Rain', 'Storm', 'Overcast'].includes(weather) ? 'rain' : 'sun'); }
function statusRibbon(host, state, catalog) {
  return createView(host, 'topbar', () => {
    const stock = granaryInventory(state, catalog), year = Math.floor((state.day - 1) / 48) + 1;
    const resources = [[formatMoney(state.money), 'CASH'], [state.diesel.toFixed(0), 'GAL DIESEL'], [state.inventory.eggs, 'EGGS'],
      [state.inventory.meat, 'PORK'], [stock.grain, 'GRAIN BU'], [state.acres.toFixed(1), 'ACRES']];
    const pills = forecast(state, catalog).map((day, i) => {
      const label = day.fair ? day.fair.name + ' +' + Math.round((day.fair.premium - 1) * 100) + '%' : day.order ? 'Order Due!' : day.weather === 'Rain' ? 'Free Rain!' : day.weather === 'Frost' ? 'Frost 1 C' : day.weather;
      return `<span class="forecast ${day.fair ? 'fair' : ''}">${weatherIcon(day.weather)}<span>${i ? 'D' + ((day.day - 1) % 12 + 1) : 'TODAY'} ${label}</span></span>`;
    }).join('');
    return `<div class="ribbon-main"><div class="season-clock">${weatherIcon(state.weather)}<strong>${catalog.seasons[state.season]}<small>DAY ${dayNumber(state)} / 12 / Y${year}</small></strong><b>${clockLabel(state)}<small>${state.weather.toUpperCase()}</small></b></div><div class="breadth">16 CROPS / 4 LIVESTOCK<br>12 RECIPES / 18 UPGRADES</div><div class="assets">${resources.map(([n, label]) => `<span><b>${n}</b><small>${label}</small></span>`).join('')}</div></div>
      <div class="ribbon-lower"><div class="speed">${[0, 1, 2, 4].map(n => button('speed', n ? n + 'x' : '||', String(n), n === state.speed)).join('')}</div><div class="forecast-row">${pills}</div><nav>${button('shop', 'SHOP [B]')}${button('almanac', 'ALMANAC [N]')}${button('granary', 'GRANARY [G]')}${button('map', 'MAP')}${button('help', '?')}</nav></div>`;
  });
}
export const SEED_PAGES = [
  ['wheat', 'tomato', 'pumpkin', 'saffron'], ['turnip', 'pea', 'potato', 'corn'],
  ['strawberry', 'blueberry', 'sunflower', 'melon'], ['cabbage', 'carrot', 'grape', 'kale'],
];
function toolDock(host, state, catalog) {
  return createView(host, 'bottom-dock', () => {
    if (state.driving) {
      const machine = catalog.machines[state.vehicleTier];
      return `<div class="vehicle-strip"><div class="machine-name"><small>DIESEL FIELDWORK / 4 OPERATIONS</small><strong>${machine.name}</strong></div><div class="vehicle-modes">${catalog.modes.map((mode, i) => button('mode', (i + 1) + ' ' + mode, String(i), i === state.mode)).join('')}</div><div class="vehicle-stat"><b>${state.diesel.toFixed(1)}</b><small>GAL</small></div><div class="vehicle-stat"><b>${Math.round(machineSpeedMph(state))}</b><small>MPH</small></div><div class="vehicle-stat"><b>${machine.width}</b><small>ROWS</small></div><div class="vehicle-actions">${button('view', state.firstPerson ? '[V] 3P CHASE' : '[V] 1P CAB')}${button('work', state.working ? 'WORKING / STOP' : 'START IMPLEMENT', '', state.working)}${button('drive', '[F] EXIT')}</div></div>`;
    }
    const tools = [[0, 'Hoe', 'hoe'], [2, 'Water', 'water'], [4, 'Sickle', 'sickle'], [5, 'Feed', 'feed'], [6, 'Key', 'key'], [3, 'Fertilize', 'fertilizer']];
    const stock = granaryInventory(state, catalog), page = state.seedPage || 0;
    const counts = [[stock.grain, 'BU'], [state.inventory.eggs, 'EGG'], [state.inventory.wool, 'WOOL'], [state.inventory.cheese, 'CHEESE']];
    return `<div class="dock-group tools"><h3>TOOLS <span>[1-6] / WHEEL</span></h3><div class="tool-slots">${tools.map(([id, name, symbol], i) => button('tool', `<small>${i + 1}</small>${icon(symbol)}<span>${name}</span>`, String(id), state.tool === id)).join('')}</div></div>
      <div class="dock-group seeds"><h3>SEEDS <span>(16 CROPS)</span>${button('seedpage', (page * 4 + 1) + '-' + (page * 4 + 4) + ' / NEXT >')}</h3><div class="seed-slots">${SEED_PAGES[page].map(key => {
        const crop = catalog.crops[key];
        return button('crop', `<i class="seed-pouch ${key}">${icon('wheat')}</i><b>${state.seeds[key]}</b><span>${crop.name}</span><em>${crop.days}d / $${crop.value}</em>`, key, state.selectedCrop === key && state.tool === 1);
      }).join('')}</div></div><div class="dock-group harvest"><h3>HARVEST &amp; ARTISAN</h3><div class="harvest-slots">${counts.map(([n, name]) => `<span><b>${n}</b>${name}</span>`).join('')}<span class="value-badge"><b>${formatMoney(stock.value)}</b>VALUE</span></div></div>`;
  }, () => state.started && !state.panel);
}
function townOrder(host, state, catalog) {
  return createView(host, 'town-order', () => {
    const contract = state.contracts.find(c => ['accepted', 'open'].includes(c.status) && c.deadline >= state.day);
    if (!contract) return `<h3>TOWN BASKETS / 6 PER YEAR</h3><strong>ALL ORDERS COMPLETE</strong>${button('almanac', 'PLAN NEXT SEASON')}`;
    const accepted = contract.status === 'accepted', items = contract.items || { [contract.good]: contract.quantity };
    return `<h3>${catalog.seasons[state.season]} TOWN ORDER</h3><strong>${contract.name}</strong><span>Due D${(contract.deadline - 1) % 12 + 1} / ${Object.entries(items).map(([k, n]) => `${catalog.crops[k]?.name || catalog.artisan[k]?.name || k} ${Math.min(state.inventory[k], n)}/${n}`).join(' / ')}</span>${button('contract', (accepted ? 'DELIVER +' : 'ACCEPT / +') + formatMoney(contract.reward) + '!', (accepted ? 'deliver:' : 'accept:') + contract.id)}`;
  }, () => state.started && !state.driving && !state.panel);
}
function almanacView(host, state, catalog) {
  return createView(host, 'modal almanac', () => {
    const season = state.planSeason ?? state.season, calendar = seasonalCalendar(state, catalog, season);
    const keys = Object.keys(catalog.crops), page = state.roiPage || 0;
    const roi = keys.slice(page * 4, page * 4 + 4).map(k => cropRoi(state, catalog, k));
    roi.push(...['hen', 'pig', 'cow', 'sheep'].map(k => livestockRoi(state, catalog, k)));
    const guide = plantingForecast(state, catalog, state.selectedCrop);
    return `${panelHeader('Homestead Almanac', '48-DAY / 4-SEASON / 16 CROPS / 12 RECIPES / 18 UPGRADES')}${panelTabs('almanac')}
      <div class="almanac-split"><div class="calendar-pane"><h3>12-DAY ${catalog.seasons[season]} CALENDAR</h3>
        <div class="season-tabs">${catalog.seasons.map((name, i) => button('planseason', name.slice(0, 3), String(i), season === i)).join('')}</div>
        <div class="calendar-grid">${calendar.map(day => {
          const badge = day.fair ? '+' + Math.round((day.fair.premium - 1) * 100) + '% FAIR' : day.weather === 'Frost' ? 'FROST 1 C' : day.weather.toUpperCase();
          return `<div class="calendar-day ${day.today ? 'today' : ''} ${day.fair ? 'fair-day' : ''}"><b>${day.number}</b>${weatherIcon(day.weather)}<span>${badge}</span></div>`;
        }).join('')}</div><div class="planting-guide"><strong>SOW TODAY &gt; RIPE IN TIME?</strong><b>${guide.safe ? 'YES / IN TIME' : 'WAIT / TOO LATE'}</b><p>${catalog.crops[state.selectedCrop].name} / ripe D${(guide.ripeDay - 1) % 12 + 1}. Water daily.</p></div>
        <div class="artisan-card"><h3>${button('shop', '12 ARTISAN RECIPES / +45%-60% [B]')}</h3>${['flour', 'cheese', 'preserves'].map(k => `<span>${catalog.artisan[k].name}<b>$${marketPrice(state, catalog, k).toFixed(2)}</b></span>`).join('')}</div></div>
        <div class="roi-pane"><h3>CROP &amp; BARN ROI ${button('roipage', (page + 1) + '/4 >')}</h3><table class="roi-table"><thead><tr><th>CROP</th><th>GROW</th><th>COST</th><th>VALUE</th><th>NET/D</th></tr></thead><tbody>${roi.map(row => `<tr><th>${row.name}</th><td>${row.days}d</td><td>$${row.cost}</td><td>$${Math.round(row.value)}</td><td class="roi-profit">$${Math.round(row.daily)}</td></tr>`).join('')}</tbody></table>
          <small class="roi-note">Care excluded; livestock feed deducted. Barn cost is upfront.</small><div class="upgrade-hero"><small>8-ROW RUBBER-TRACKED HARVESTER</small><strong>VANGUARD TR-9000</strong>${button('upgrade', '$1,500 / UPGRADE', 'machine:2', false, state.vehicleTier === 2)}</div>
          <div class="upgrade-row">${button('upgrade', 'EAST MEADOW<br><b>$' + (300 + (state.acres - 3) * 100) + ' / ACRE</b>', 'land:', false, state.acres === 9)}${button('upgrade', 'WINTER GREENHOUSE<br><b>$180 / HEATED</b>', 'greenhouse:', false, state.upgrades.greenhouse)}</div></div></div>`;
  }, () => state.panel === 'almanac');
}
function shopView(host, state, catalog) {
  return createView(host, 'modal shop', () => {
    const goods = [...Object.keys(catalog.crops), ...Object.keys(catalog.goodsPrices), ...Object.keys(catalog.artisan)];
    const upgrades = upgradeCatalog().map(u => {
      const owned = u.kind === 'machine' ? state.vehicleTier >= u.value : u.kind === 'land' ? state.acres >= u.value : state.upgrades[u.id];
      const later = u.kind === 'land' && u.value > state.acres + 1;
      return button('upgrade', u.name + '<br><b>' + (owned ? 'OWNED' : formatMoney(u.price)) + '</b>' + (u.benefit ? '<small>' + u.benefit + '</small>' : ''), u.kind + ':' + (u.value ?? ''), false, owned || later);
    }).join('');
    return `${panelHeader('Country Co-op & Artisan Mill', '16 SEEDS / 12 RECIPES / 18 UPGRADES / ' + formatMoney(state.money))}${panelTabs('shop')}
      <div class="shop-scroll"><div class="shop-columns"><section><h3>SEASONAL BUYBACK</h3>${goods.map(key => `<div class="trade-row"><span>${catalog.crops[key]?.name || catalog.artisan[key]?.name || key.toUpperCase()}<small>${state.inventory[key]} IN STOCK</small></span>${button('sell', '$' + marketPrice(state, catalog, key) + ' / SELL', key)}</div>`).join('')}
        <h3>6 SEASONAL TOWN BASKETS</h3>${state.contracts.map(c => `<article class="contract"><b>${c.name} / ${formatMoney(c.reward)}</b><span>DUE D${(c.deadline - 1) % 48 + 1} / ${c.status.toUpperCase()}</span><span>${Object.entries(c.items || { [c.good]: c.quantity }).map(([k, n]) => n + ' ' + k).join(' / ')}</span>${button('contract', c.status === 'open' ? 'ACCEPT' : 'DELIVER', (c.status === 'open' ? 'accept:' : 'deliver:') + c.id, false, !['open', 'accepted'].includes(c.status))}${c.status === 'accepted' ? button('contract', 'CANCEL', 'cancel:' + c.id) : ''}</article>`).join('')}</section>
        <section><h3>16 SEEDS / DAYS &amp; BASE HARVEST VALUE</h3><div class="purchase-grid">${Object.entries(catalog.crops).map(([key, crop]) => button('buy', crop.name + ' x12 / ' + crop.days + 'd<br><b>$' + crop.seed * 12 + '</b>', 'seed:' + key + ':12')).join('')}
          ${button('buy', 'DIESEL 20 GAL / $60', 'supply:diesel:20')}${button('buy', 'FEED x12 / $24', 'supply:feed:12')}${button('buy', 'FERTILIZER x12 / $36', 'supply:fertilizer:12')}</div><h3>4 LIVESTOCK SPECIES</h3><div class="purchase-grid">${Object.entries(catalog.animalPrices).map(([key, price]) => button('upgrade', animalLabel(key, 1) + ' / $' + price, 'animal:' + key)).join('')}</div>
          <h3>18 HOMESTEAD UPGRADES &amp; DEEDS</h3><div class="purchase-grid">${upgrades}</div><h3>12 MILL &amp; KITCHEN RECIPES / +45%-60%</h3><div class="purchase-grid">${Object.entries(catalog.artisan).map(([key, r]) => button('process', r.name + '<br>+' + Math.round((r.premium - 1) * 100) + '% / ' + state.inventory[r.input] + ' ' + r.input + ' > $' + marketPrice(state, catalog, key).toFixed(2), key)).join('')}</div>
          <h3>BARN CARE</h3><div class="purchase-grid">${button('trough', 'FILL AUTO-FEED TROUGH')}${button('collect', 'COLLECT PRODUCE')}${['hen', 'pig', 'cow', 'sheep'].map(k => button('breed', 'BREED ' + k.toUpperCase(), k)).join('')}</div></section></div></div>`;
  }, () => state.panel === 'shop');
}
function ledgerView(host, state, catalog) {
  return createView(host, 'modal ledger', () => {
    const stock = granaryInventory(state, catalog), tally = seasonTally(state, catalog), max = Math.max(1, ...tally.returns.map(r => Math.abs(r.net)));
    const title = state.panel === 'summary' ? 'DAY ' + state.summary.day + ' COMPLETE' : state.screenshot === 'ledger' ? 'YEAR 1 COMPLETE' : 'Farm & Granary Ledger';
    const herd = ['hen', 'pig', 'cow', 'sheep'].map(type => {
      const count = state.animals.filter(a => a.type === type).length; return count ? animalLabel(type, count) : '';
    }).filter(Boolean).join(' / ');
    return `${panelHeader(title, 'GRANARY / 4 LIVESTOCK / 12 ARTISAN GOODS / 4-SEASON RETURNS')}${panelTabs('granary')}
      <div class="ledger-hero"><div><span>NET WORTH / ${state.acres.toFixed(1)} ACRES</span><strong>${formatMoney(tally.netWorth)}</strong></div><div class="grade-seal"><small>FARM GRADE</small><b>GRADE ${tally.grade}</b><span>${tally.grade === 'S' ? 'MASTER FARMER' : 'GROWING HOMESTEAD'}</span></div></div>
      <div class="profit-chart">${tally.returns.map(row => `<div><b>${formatMoney(row.net)}</b><i style="height:${18 + Math.abs(row.net) / max * 52}px"></i><span>${row.season}</span></div>`).join('')}</div>
      <div class="ledger-totals"><div><b>${stock.grain} BU</b><span>CROPS IN GRANARY</span></div>${tally.barn.map(row => `<div><b>${row.quantity}</b><span>${row.key.toUpperCase()} / ${formatMoney(row.value)}</span></div>`).join('')}</div><div class="herd-line">${herd}</div>
      <div class="artisan-totals">${Object.keys(catalog.artisan).map(k => `<span>${catalog.artisan[k].name}<b>${state.inventory[k]}</b></span>`).join('')}</div>
      <div class="ledger-foot"><span>STORAGE ${Math.ceil(stock.used)} / ${stock.capacity}<br>MARKET VALUE <b>${formatMoney(stock.value)}</b></span><span>${state.panel === 'summary' ? 'TODAY NET <b>' + formatMoney(state.summary.net) + '</b><br>' + state.summary.harvested + ' BU HARVESTED' : '48 days. Four seasons. Your homestead.'}</span>${button('close', 'BACK TO FARM')}</div>`;
  }, () => ['granary', 'summary'].includes(state.panel));
}
function farmMap(host, state) {
  return createView(host, 'map-drawer', () => {
    const acres = Array.from({ length: 9 }, (_, i) => {
      const cells = state.cells.filter(c => c.acre === i), ripe = cells.filter(c => cropStage(c) === 3).length;
      const growing = cells.filter(c => c.crop).length;
      return `<div class="map-acre ${i >= state.acres ? 'locked-acre' : ripe ? 'ripe-acre' : growing ? 'growing-acre' : 'loam-acre'}"><b>${i + 1}</b><span>${i >= state.acres ? 'DEED' : ripe ? ripe + ' RIPE' : growing ? 'GROWING' : 'LOAM'}</span></div>`;
    }).join('');
    return `<header><strong>${state.acres.toFixed(1)} ACRES</strong>${button('map', 'CLOSE')}</header><div class="acre-grid">${acres}</div>${button('almanac', '48-DAY CALENDAR [N]')}`;
  }, () => state.mapOpen && state.started && !state.panel);
}
export function fieldGuide(host, state, storage) {
  const controls = `<p class="controls-line">WASD move / SHIFT run / CLICK lock / ESC cursor<br>Mouse/drag/arrows look / LMB tool / 1-6 or WHEEL cycle<br>V view / F mount / E interact / 1-4 implements / SPACE work<br>B Co-op / N Almanac / G Ledger / L sleep / H help / M mute</p>`;
  const intro = createView(host, 'intro-card', () => `<small>OFFLINE HOMESTEAD / V6.0</small><h1>HARVEST HORIZON 3D</h1><p>16 crops. 12 recipes. 48 days. Your homestead.</p><div class="guide-columns">${[
    ['wheat', 'GROW', '16 crops. Four stages. Rotation +25%.'],
    ['feed', 'TRADE', '4 livestock. 12 recipes. 6 baskets.'],
    ['key', 'DRIVE', '18 upgrades. 9 Acres. 8-row combine.'],
  ].map(([symbol, title, text]) => `<section>${icon(symbol)}<h3>${title}</h3><p>${text}</p></section>`).join('')}</div>${controls}<div class="intro-actions">${button('start', '[SPACE] START FARMING')}${button('load', 'CONTINUE SAVE', '', false, !storage.load())}</div><small>$100 / 25 GAL / 3.0 ACRES / 1 PIG + 1 HEN</small>`, () => !state.started);
  const help = createView(host, 'modal help', () => `${panelHeader('Field Guide & Settings')}<div class="help-body">${controls}<p>Seed pouch: sow; days / base harvest value per plot.<br>Gold frame: 2x2. Rotation +25%; fertilizer +50%. Rain irrigates.<br>Baskets reserve stock. Craft or sell at Co-op; +60% recipes need Mill.<br>Brackets: speed. L: settle day. Greenhouse protects winter crops.</p><div class="help-actions">${['save', 'export', 'diagnostics', 'night'].map(a => button(a, a.toUpperCase())).join('')}${button('mute', state.muted ? 'UNMUTE' : 'MUTE')}</div></div>`, () => state.panel === 'help');
  return { update() { intro.update(); help.update(); } };
}
export function hudActions(host, state, catalog, services) {
  const { audio, storage, refresh, camera, useTool, interact, nextDay, diagnostics } = services;
  const actions = {
    start: () => { state.started = true; audio.start(); },
    load: () => { const saved = storage.load(); if (!saved) return { text: 'No valid save available' }; Object.assign(state, saved, { started: true, revision: state.revision + 1 }); audio.start(); },
    close: () => { state.panel = null; }, speed: n => setTimeSpeed(state, +n),
    tool: n => { if (catalog.tools[+n]) state.tool = +n; },
    crop: key => { if (catalog.crops[key]) { state.selectedCrop = key; state.tool = 1; } },
    mode: n => { if ([0, 1, 2, 3].includes(+n)) state.mode = +n; },
    view: () => { toggleCamera(state); camera.snap(); }, drive: () => !state.panel && toggleDriving(state),
    work: () => { if (!state.panel) { if (state.driving) state.working = !state.working && state.diesel > 0; else useTool(); } },
    interact: () => { if (!state.panel) interact(); }, night: nextDay,
    buy: (kind, key, n) => buySupply(state, catalog, kind, key, +n), sell: key => sellProduce(state, catalog, key),
    process: key => craft(state, catalog, key), seedpage: () => { state.seedPage = ((state.seedPage || 0) + 1) % 4; },
    roipage: () => { state.roiPage = ((state.roiPage || 0) + 1) % 4; }, planseason: n => { state.planSeason = +n; },
    upgrade: (kind, key) => buyUpgrade(state, catalog, kind, key), contract: (kind, id) => actOnContract(state, id, kind),
    trough: () => fillTrough(state), breed: key => breedLivestock(state, key), collect: () => collectLivestock(state, catalog),
    map: () => { state.mapOpen = !state.mapOpen; }, mute: () => { state.muted = !state.muted; audio.mute(state.muted); },
    save: () => ({ text: storage.save(state) ? 'FARM SAVED' : 'Save unavailable / export instead' }),
    export: () => downloadJson('harvest-horizon-save.json', snapshot(state)), diagnostics: () => downloadJson('harvest-horizon-diagnostics.json', diagnostics()),
  };
  function action(name, value = '') {
    if (['shop', 'almanac', 'granary', 'help'].includes(name)) state.panel = state.panel === name ? null : name;
    const result = actions[name]?.(...value.split(':'));
    if (result?.text) announce(state, result.text);
    state.revision++; refresh();
  }
  host.addEventListener('click', event => {
    const target = event.target.closest('button[data-action]');
    if (!target || target.disabled) return;
    action(target.dataset.action, target.dataset.value || ''); target.blur(); document.activeElement?.blur?.();
  });
  return { action };
}
export function worldLabels(host, camera, state) {
  const div = (parent, className) => { const node = document.createElement('div'); node.className = className; parent.append(node); return node; };
  const layer = div(host, 'world-labels'), notice = div(host, 'notice'), prompt = div(host, 'context-prompt'), reticle = div(host, 'reticle');
  notice.setAttribute('role', 'status'); reticle.innerHTML = '<i></i>';
  const labels = [], point = new THREE.Vector3();
  function add(text, x, y, z, permanent = false, className = '') {
    const element = div(layer, 'world-callout ' + className); element.textContent = text;
    const item = { element, x, y, z, life: 2.8, permanent }; labels.push(item); return item;
  }
  function update(delta, hint) {
    notice.textContent = state.notice; notice.hidden = state.noticeTime <= 0 || !state.started;
    prompt.textContent = (state.locked ? '[LMB] TOOL / [WHEEL] CYCLE / [ESC] CURSOR' : '[CLICK FARM] LOCK MOUSE') + ' / ' + hint;
    const hidden = !state.started || Boolean(state.panel) || Boolean(state.screenshot);
    prompt.hidden = hidden; reticle.hidden = hidden || !(state.locked || state.firstPerson);
    const occupied = [];
    const order = host.querySelector('.town-order');
    if (order && !order.hidden) { const r = order.getBoundingClientRect(); occupied.push({ x: r.x, y: r.y, w: r.width, h: r.height }); }
    for (let i = labels.length - 1; i >= 0; i--) {
      const item = labels[i]; if (!item.permanent) item.life -= delta;
      if (item.life <= 0) { item.element.remove(); labels.splice(i, 1); continue; }
      point.set(item.x, item.y + (item.permanent ? 0 : (2.8 - item.life) * .4), item.z).project(camera);
      item.element.hidden = Boolean(state.panel) || point.z > 1 || point.z < -1;
      if (item.element.hidden) continue;
      const w = item.element.offsetWidth, h = item.element.offsetHeight;
      let x = Math.max(12, Math.min(innerWidth - w - 12, (point.x * .5 + .5) * innerWidth - w / 2));
      let y = Math.max(112, Math.min(innerHeight - 210, (-point.y * .5 + .5) * innerHeight)), overlap;
      while ((overlap = occupied.find(b => x < b.x + b.w && x + w > b.x && y < b.y + b.h + 6 && y + h > b.y - 6))) y = overlap.y + overlap.h + 8;
      if (y + h > innerHeight - 168) { item.element.hidden = true; continue; }
      item.element.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; occupied.push({ x, y, w, h });
    }
  }
  return { add, update, labels, reticle };
}
export function farmAudio() {
  let context, master, engine, engineGain, noise;
  function start() {
    if (context) { context.resume().catch(() => {}); return; }
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
      context = new Audio(); master = context.createGain(); master.gain.value = .24; master.connect(context.destination);
      engine = context.createOscillator(); engine.type = 'triangle';
      engineGain = context.createGain(); engineGain.gain.value = 0; engine.connect(engineGain).connect(master); engine.start();
      noise = context.createBuffer(1, 4096, context.sampleRate);
      const data = noise.getChannelData(0); let seed = 1210;
      for (let i = 0; i < data.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; data[i] = seed / 2147483648 - 1; }
    } catch { context = null; }
  }
  function envelope(source, duration, volume, filter) {
    const gain = context.createGain(), now = context.currentTime;
    gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    source.connect(filter || gain); if (filter) filter.connect(gain);
    gain.connect(master); source.start(); source.stop(now + duration);
    source.onended = () => { source.disconnect(); filter?.disconnect(); gain.disconnect(); };
  }
  function tone(frequency, duration = .2, volume = .2, type = 'sine') {
    if (!context) return;
    const source = context.createOscillator(); source.type = type; source.frequency.value = frequency;
    envelope(source, duration, volume);
  }
  function hiss(duration = .2, volume = .15, cutoff = 900) {
    if (!context) return;
    const source = context.createBufferSource(), filter = context.createBiquadFilter();
    source.buffer = noise; source.loop = true; filter.frequency.value = cutoff; envelope(source, duration, volume, filter);
  }
  return { start, tone, hiss,
    play(tool) { start(); if (tool === 2) hiss(.4, .3, 2600); else { hiss(.16, .2, 750); tone([95, 420, 600, 300, 720, 180][tool] || 240, .12); } },
    engine(state) {
      if (!context) return;
      engine.frequency.setTargetAtTime(32 + Math.abs(state.vehicle.velocity) * 5, context.currentTime, .1);
      engineGain.gain.setTargetAtTime(state.driving && state.diesel > 0 ? .1 : 0, context.currentTime, .12);
    }, mute(muted) { if (master) master.gain.setTargetAtTime(muted ? 0 : .24, context.currentTime, .1); },
  };
}
export function ambience(audio, state) {
  let elapsed = 0;
  return { update(delta) {
    if (!state.started || state.muted) return;
    audio.engine(state); elapsed += delta;
    if (elapsed < 1.8) return;
    elapsed = 0;
    if (['Rain', 'Storm'].includes(state.weather)) audio.hiss(1.7, .08, 3400);
    else audio.tone(state.minute < 720 ? 1480 + state.season * 110 : 110, .12, .025);
  } };
}
