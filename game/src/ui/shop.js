import { createView, button, panelHeader, panelTabs } from './dom.js';
import { marketPrice } from '../simulation/market.js';
import { formatMoney } from '../core/catalog.js';

export function createCoopMarket(host, state, catalog) {
  return createView(host, 'modal shop', () => {
    const orders = state.contracts.filter(c => ['open', 'accepted'].includes(c.status));
    const goods = [...Object.keys(catalog.crops), ...Object.keys(catalog.goodsPrices), ...Object.keys(catalog.artisan)];
    const trade = goods.map(key => `<div class="trade-row">
      <span>${(catalog.artisan[key]?.name || key).toUpperCase()}<small>${state.inventory[key]} IN STOCK</small></span>
      ${button('sell', '$' + marketPrice(state, catalog, key) + ' / SELL', key)}</div>`).join('');
    const seeds = Object.entries(catalog.crops).map(([key, crop]) =>
      button('buy', crop.name + ' x12<br><b>$' + crop.seed * 12 + '</b>', 'seed:' + key + ':12')).join('');
    const animals = Object.entries(catalog.animalPrices).map(([key, price]) =>
      button('upgrade', key.toUpperCase() + ' / $' + price, 'animal:' + key)).join('');
    return `${panelHeader('Country Co-op', 'SEEDS / PRODUCE / MACHINES / ' + formatMoney(state.money))}
      ${panelTabs('shop')}
      <div class="shop-scroll"><div class="shop-columns">
        <section><h3>SEASONAL BUYBACK</h3>${trade}
          <h3>LIMITED CO-OP ORDERS</h3>${orders.map(contractCard).join('')}
        </section>
        <section><h3>SEEDS &amp; DAILY SUPPLIES</h3>
          <div class="purchase-grid">${seeds}
            ${button('buy', 'DIESEL 20 GAL<br><b>$60</b>', 'supply:diesel:20')}
            ${button('buy', 'FEED x12 / $24', 'supply:feed:12')}
            ${button('buy', 'FERTILIZER x12 / $36', 'supply:fertilizer:12')}
          </div><h3>EXPAND THE HOMESTEAD</h3>
          <div class="purchase-grid">${animals}
            ${button('upgrade', 'ACRE / $' + (300 + (state.acres - 3) * 100), 'land:0', false, state.acres === 9)}
            ${button('upgrade', 'NURSERY / $180', 'greenhouse:0')}
            ${button('upgrade', 'S-450 / $550', 'machine:1', false, state.vehicleTier >= 1)}
            ${button('upgrade', 'TR-9000 / $1,500', 'machine:2', false, state.vehicleTier === 2)}
          </div><h3>ARTISAN MILL / +45% VALUE</h3>
          <div class="purchase-grid">${Object.entries(catalog.artisan).map(([key, r]) => button('process', r.name + '<br>PROCESS ' + state.inventory[r.input] + ' ' + r.input.toUpperCase(), key)).join('')}</div>
          <h3>BARN CARE</h3>
          <div class="purchase-grid">${button('trough', 'FILL FEED TROUGH')}${button('collect', 'COLLECT PRODUCE')}
            ${['hen', 'pig', 'cow', 'sheep'].map(k => button('breed', 'BREED ' + k.toUpperCase(), k)).join('')}
          </div>
        </section>
      </div></div>`;
  }, () => state.panel === 'shop');
}

function contractCard(contract) {
  const open = contract.status === 'open';
  return `<article class="contract"><b>${contract.quantity} ${contract.good.toUpperCase()} / $${contract.reward}</b>
    <span>DUE DAY ${contract.deadline} / ${contract.status.toUpperCase()}</span>
    ${button('contract', open ? 'ACCEPT' : 'DELIVER', (open ? 'accept:' : 'deliver:') + contract.id)}
    ${!open ? button('contract', 'CANCEL', 'cancel:' + contract.id) : ''}</article>`;
}
