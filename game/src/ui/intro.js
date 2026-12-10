import { createView, button, panelHeader, icon } from './dom.js';

export function createOpeningGuide(host, state, storage) {
  const controls = `<p class="controls-line">WASD move / SHIFT run / CLICK lock / ESC cursor<br>
    Mouse/drag/arrows look / LMB tool / 1-6 or WHEEL cycle<br>
    V view / F mount / E interact / 1-4 implements / SPACE work<br>
    B Co-op / N Almanac / G Ledger / L sleep / H help / M mute</p>`;
  const intro = createView(host, 'intro-card', () => `
    <small>OFFLINE HOMESTEAD / V5.0</small><h1>HARVEST HORIZON 3D</h1>
    <p>Eight crops. Four seasons. Your homestead.</p>
    <div class="guide-columns">${[
      ['wheat', 'GROW', '2x2 plots, crop rotation, seasonal fairs.'],
      ['feed', 'TRADE', 'Livestock, artisan goods (+45%), new Acres.'],
      ['key', 'DRIVE', 'Four operations. Unlock an 8-row tracked combine.'],
    ].map(([symbol, title, text]) => `<section>${icon(symbol)}<h3>${title}</h3><p>${text}</p></section>`).join('')}</div>
    ${controls}<div class="intro-actions">${button('start', '[SPACE] START FARMING')}
      ${button('load', 'CONTINUE SAVE', '', false, !storage.load())}</div>
    <small>$100 / 25 GAL / 3.0 ACRES / 1 PIG + 1 HEN</small>`, () => !state.started);
  const help = createView(host, 'modal help', () => `
    ${panelHeader('Field Guide & Settings')}
    <div class="help-body">${controls}
      <p>Gold frame: 2x2. Seeds: sow. Brackets: speed.<br>
      Rotation +25%; fertilizer +50%. Rain waters; nurseries protect.<br>
      Feed, breed, fulfill orders. Co-op: process or sell.</p>
      <div class="help-actions">${['save', 'export', 'diagnostics', 'night'].map(a => button(a, a.toUpperCase())).join('')}${button('mute', state.muted ? 'UNMUTE' : 'MUTE')}</div>
    </div>`, () => state.panel === 'help');
  return { update() { intro.update(); help.update(); } };
}
