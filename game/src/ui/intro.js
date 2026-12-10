export function createOpeningGuide(host, state, storage) {
  const root = element('section', 'intro-screen', host);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'intro-title');
  root.innerHTML = `
    <div class="intro-card">
      <div class="eyebrow">WELCOME TO YOUR OWN LITTLE CORNER OF THE WORLD</div>
      <h2 id="intro-title">HARVEST HORIZON <span>3D</span></h2>
      <p class="intro-subtitle">A season to grow. A farm to make your own.</p>
      <div class="opening-assets">
        ${openingAssetLabels(state).map((label) => `<span>${label}</span>`).join('')}
      </div>
      <div class="intro-features">
        <article>${icon('sun')}<b>FOLLOW THE SEASONS</b><p>Twelve-day seasons. Living weather. Check your almanac, let rain water the crops, and plan for the Harvest Fair.</p></article>
        <article>${icon('barn')}<b>BUILD A LIVELIHOOD</b><p>Start with $100, 3 acres, a pig and a hen. Harvest, feed, trade and invest in your next acre.</p></article>
        <article>${icon('tractor')}<b>WORK THE HORIZON</b><p>Seed, fertilize, irrigate and harvest. Grow from a two-row workhorse to an eight-row terra-crawler.</p></article>
      </div>
      <div class="key-guide">
        <span><kbd>W A S D</kbd> MOVE</span>
        <span><kbd>MOUSE</kbd> AIM / CLICK WORK</span>
        <span><kbd>1 - 4 / 6</kbd> TOOLS / FERTILIZE</span>
        <span><kbd>F</kbd> ENTER / EXIT MACHINE</span>
        <span><kbd>V</kbd> 1P / 3P VIEW</span>
        <span><kbd>B / G</kbd> CO-OP / GRANARY</span>
        <span><kbd>N / L</kbd> ALMANAC / SLEEP</span>
        <span><kbd>ESC</kbd> CLOSE / PAUSE</span>
      </div>
      <div class="intro-start"><button data-action="start" class="primary">[SPACE] START FARMING <span>&gt;</span></button><small>RIPE WHEAT IS WAITING IN ACRE 3</small></div>
      <div class="save-actions"><button data-action="continue" id="continue-save">CONTINUE SAVED FARM</button><span>100% PROCEDURAL / OFFLINE / NO DOWNLOADS</span></div>
    </div>`;
  const saved = storage.load();
  root.querySelector('#continue-save').hidden = !saved;
  function update() {
    root.classList.toggle('dismissed', state.started);
    root.setAttribute('aria-hidden', String(state.started));
    root.inert = state.started;
  }
  update();
  return { root, update, saved };
}

export function startFarming(state, audio) {
  if (state.started) return false;
  state.started = true;
  state.panel = null;
  audio.unlock();
  announce(state, 'Welcome home. Ripe wheat in Acre 3 / [3] SICKLE');
  return true;
}

export function createHelpPanel(host, state) {
  const root = element('section', 'help-panel glass', host);
  root.innerHTML = `
    <strong>FIELD NOTES</strong>
    <p>Click soil with a hoe, then plant seeds. Water daily. Fertilizer adds 50% growth and yield.</p>
    <p>Use [F] near the machine. [1-4] select implements. [SPACE] toggles work while driving.</p>
    <p>[E] interacts with buildings and pens. [B] and [G] open remote ledgers.</p>
    <p>Hold right mouse to turn. In first person, click the field to lock the mouse; [ESC] releases.</p>
    <button data-action="help">CLOSE FIELD NOTES</button>`;
  return {
    root,
    update() {
      root.hidden = state.panel !== 'help';
    },
  };
}

export function openingChecklist(state) {
  return [
    { label: 'Harvest 12 bushels', complete: state.lifetime.harvested >= 12 },
    { label: 'Feed the pig and hen', complete: state.animals.every((animal) => animal.fedToday) },
    { label: 'Sell your first crop', complete: state.lifetime.earned > 0 },
    { label: 'Buy a new acre', complete: state.acres > 3 },
    { label: 'Upgrade your machine', complete: state.vehicleTier > 0 },
  ];
}

export function progressMessage(state) {
  const next = openingChecklist(state).find((item) => !item.complete);
  return next ? next.label : 'Your horizon keeps growing';
}

export function introVisible(state) {
  return !state.started;
}

export function helpKeyLabels() {
  return {
    move: 'WASD',
    view: 'V',
    vehicle: 'F',
    shop: 'B',
    granary: 'G',
    almanac: 'N',
    sleep: 'L',
    help: 'H',
    mute: 'M',
  };
}

export function openingAssetLabels(state) {
  return [
    '$' + state.money + ' CASH',
    state.diesel.toFixed(0) + ' GAL DIESEL',
    state.acres.toFixed(1) + ' ACRES',
    state.animals.length + ' ANIMALS',
    '1.0 ACRE READY TO HARVEST',
    'SEASONAL CONTRACT BONUSES',
    'CROP ROTATION +25% YIELD',
    'WINTER GREENHOUSE & DAIRY',
  ];
}

export function nextGuideTask(state) {
  const task = openingChecklist(state).find((item) => !item.complete);
  return task ? task.label : 'Plan the next season';
}

import { element, icon } from './topbar.js';
import { announce } from '../core/state.js';
