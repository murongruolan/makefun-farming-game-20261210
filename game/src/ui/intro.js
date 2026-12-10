import { createView, button, panelHeader, icon } from './dom.js';

export function createOpeningGuide(host, state, storage) {
  const controls = `<p class="controls-line">WASD move / SHIFT run / CLICK lock / ESC cursor<br>
    Mouse, drag or arrows look / LMB tool / 1-6 or WHEEL cycle<br>
    V view / F mount / E interact / 1-4 machine modes / SPACE work<br>
    B Co-op / N Almanac / G Ledger / L sleep / H help / M mute</p>`;
  const intro = createView(host, 'intro-card', () => `
    <small>OFFLINE HOMESTEAD / V4.1</small>
    <h1>HARVEST HORIZON 3D</h1><p>A sunlit homestead. A wider horizon.</p>
    <div class="guide-columns">
      <section>${icon('wheat')}<h3>GROW WITH THE SEASONS</h3>
        <p>2x2 plots, 12-day seasons and market fairs.</p></section>
      <section>${icon('feed')}<h3>BUILD YOUR HOMESTEAD</h3>
        <p>Feed, collect, fulfill orders and buy Acres.</p></section>
      <section>${icon('key')}<h3>WORK A WIDER FIELD</h3>
        <p>Four diesel operations. Unlock an 8-row tracked combine.</p></section>
    </div>
    ${controls}
    <div class="intro-actions">${button('start', '[SPACE] START FARMING')}
      ${button('load', 'CONTINUE SAVE', '', false, !storage.load())}</div>
    <small>$100 CASH / 25 GAL DIESEL / 3.0 ACRES / 1 PIG + 1 HEN</small>`, () => !state.started);
  const help = createView(host, 'modal help', () => `
    ${panelHeader('Field Guide & Settings', 'HARVEST HORIZON 3D / OFFLINE HOMESTEAD')}
    <div class="help-body"><h3>LOOK, AIM &amp; WORK</h3>
      ${controls}<p>Gold frame: 2x2 plots. Seed pouch: sow. Brackets: speed.<br>
        Rotation +25%; fertilizer +50%. Rain waters; nurseries protect.<br>
        Feed daily, breed pairs, fulfill orders. Sell stock at fairs.</p>
      <div class="help-actions">${button('save', 'SAVE FARM')}${button('export', 'EXPORT SAVE')}
        ${button('diagnostics', 'EXPORT DIAGNOSTICS')}
        ${button('mute', state.muted ? 'ENABLE SOUND' : 'MUTE SOUND')}${button('night', '[L] SLEEP')}</div>
    </div>`, () => state.panel === 'help');
  return { update() { intro.update(); help.update(); } };
}
