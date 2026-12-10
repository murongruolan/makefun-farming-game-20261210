import { createView, button, panelHeader, icon } from './dom.js';

export function createOpeningGuide(host, state, storage) {
  const intro = createView(host, 'intro-card', () => `
    <small>OFFLINE FARM &amp; MACHINERY SIMULATION</small>
    <h1>HARVEST HORIZON 3D</h1><p>A sunlit homestead. A wider horizon.</p>
    <div class="guide-columns">
      <section>${icon('wheat')}<h3>GROW WITH THE SEASONS</h3>
        <p>Harvest, sow and water. Plan around 12-day seasons and market fairs.</p></section>
      <section>${icon('feed')}<h3>BUILD YOUR HOMESTEAD</h3>
        <p>Feed animals, collect produce, fulfill orders and buy Acres.</p></section>
      <section>${icon('key')}<h3>WORK A WIDER FIELD</h3>
        <p>Plow, sow, fertilize, irrigate and harvest. Unlock an 8-row tracked combine.</p></section>
    </div>
    <p class="controls-line">WASD move / CLICK lock &amp; aim / ESC free cursor<br>
      1-6 tools / WHEEL cycle / V view / F enter machine<br>
      B Co-op / N Almanac / G Ledger / L sleep / H help</p>
    <div class="intro-actions">${button('start', '[SPACE] START FARMING')}
      ${button('load', 'CONTINUE SAVE', '', false, !storage.load())}</div>
    <small>$100 CASH / 25 GAL DIESEL / 3.0 ACRES / 1 PIG + 1 HEN</small>`, () => !state.started);
  const help = createView(host, 'modal help', () => `
    ${panelHeader('Field Guide & Settings', 'HARVEST HORIZON 3D / OFFLINE HOMESTEAD')}
    <div class="help-body"><h3>LOOK, AIM &amp; WORK</h3>
      <p>CLICK locks / ESC frees cursor / LMB uses tool.<br>
        Mouse, right-drag or arrows look. Aim at the gold target.</p>
      <p>WASD move / SHIFT run / V view / F mount / E interact.<br>
        1-6 or WHEEL tools / seed pouch sows.<br>
        Driving: 1-4 implements / SPACE work.</p>
      <h3>PLAN &amp; PROSPER</h3>
      <p>B Co-op / N Almanac / G Ledger / L sleep / M mute.<br>
        Brackets change speed. Rain waters; nurseries protect.<br>
        Rotation +25% yield; fertilizer +50% yield and growth.</p>
      <p>Feed daily. Happy pairs breed. Contracts reserve stock.<br>Sell harvests for cash; fair days pay more.</p>
      <div class="help-actions">${button('save', 'SAVE FARM')}${button('export', 'EXPORT SAVE')}
        ${button('diagnostics', 'EXPORT DIAGNOSTICS')}
        ${button('mute', state.muted ? 'ENABLE SOUND' : 'MUTE SOUND')}${button('night', '[L] SLEEP')}</div>
    </div>`, () => state.panel === 'help');
  return { update() { intro.update(); help.update(); } };
}
