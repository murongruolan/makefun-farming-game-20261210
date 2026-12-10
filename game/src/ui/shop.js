export function createCoopMarket(host, state, catalog) {
  const root = element('section', 'market-panel modal glass', host);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Country co-op trading and upgrades');
  let signature = '';
  function update() {
    const visible = state.panel === 'shop';
    root.classList.toggle('is-open', visible);
    root.inert = !visible;
    root.setAttribute('aria-hidden', String(!visible));
    if (!visible) return;
    const next = state.revision + '|' + state.day + '|' + state.season;
    if (next === signature) return;
    signature = next;
    root.innerHTML = marketMarkup(state, catalog);
  }
  return { root, update };
}

function marketMarkup(state, catalog) {
  const quotes = marketQuotes(state, catalog);
  const premium = marketPremium(state);
  const festival = upcomingFestival(state, catalog);
  const primary = ['wheat', 'eggs', 'meat'];
  return `
    ${closeButton()}
    <div class="eyebrow">HORIZON VALLEY / COUNTRY CO-OP</div>
    <h2>COUNTRY CO-OP / HARVEST MARKET</h2>
    <div class="market-subtitle"><span>${catalog.seasons[state.season]} MARKET / <b>+${premium}% SEASON PREMIUM</b></span><strong>${formatMoney(state.money)} AVAILABLE</strong></div>
    <div class="trade-columns">
      <section class="sell-section"><h3>SELL YOUR HARVEST</h3>
        ${primary.map((good) => {
          const quote = quotes.find((row) => row.good === good);
          return `<button class="sell-good" data-action="sell" data-value="${good}" title="${marketSaleTooltip(state, catalog, good)}">${icon(good === 'wheat' ? 'wheat' : good === 'eggs' ? 'egg' : 'produce')}<span><b>${good === 'meat' ? 'PORK / MEAT' : good.toUpperCase()}</b><small>${quote.amount} IN STORAGE / ${good === 'wheat' ? 'BU' : 'UNITS'}${quote.reserved ? ' / ' + quote.reserved + ' RESERVED' : ''}</small></span><strong>${formatMoney(quote.price)}<small>SELL ALL &gt;</small></strong></button>`;
        }).join('')}
        <button class="sell-all" data-action="sell-all">SELL ALL PRODUCE &gt;</button>
        <div class="other-produce">
          ${quotes.filter((row) => !primary.includes(row.good)).map((row) => {
            return `<button data-action="sell" data-value="${row.good}">${row.good.toUpperCase()} / ${row.amount}<b>${formatMoney(row.price)}</b></button>`;
          }).join('')}
        </div>
        <p class="market-note">NEXT: ${festival.name.toUpperCase()} / ${festival.label}</p>
      </section>
      <section class="buy-section"><h3>INVEST IN TOMORROW</h3>
        <div class="supply-grid">
          ${offer('supply', 'DIESEL / 10 GAL', '$30', 'diesel', 'fuel')}
          ${offer('animal', 'LAYING HEN', '$45', 'hen', 'egg')}
          ${offer('animal', 'PIG', '$110', 'pig', 'produce')}
          ${offer('animal', 'DAIRY COW', '$240', 'cow', 'barn')}
          ${offer('supply', 'FEED / 10', '$20', 'feed', 'bucket')}
          ${offer('land', '+1.0 ACRE DEED', formatMoney(landPrice(state, catalog)), '', 'land')}
        </div>
        <div class="seed-orders">${Object.entries(catalog.crops).map(([key, crop]) => `<button data-action="seeds" data-value="${key}">${crop.name.toUpperCase()}<small>12 SEEDS / ${formatMoney(crop.seed * 12)}</small></button>`).join('')}</div>
        <button class="fertilizer-offer" data-action="supply" data-value="fertilizer">FERTILIZER / 10 BAGS <b>$30 / +50% YIELD & GROWTH</b></button>
      </section>
    </div>
    ${contractMarketMarkup(state, catalog)}
    <div class="care-upgrades"><button data-action="greenhouse">WINTER GREENHOUSE / ACRE 1 <b>$180</b></button><button data-action="trough">FILL FEED TROUGH / 6 RATIONS</button><button data-action="animal" data-value="sheep">WOOL SHEEP <b>$160</b></button></div>
    <section class="upgrade-strip">
      <div><span class="eyebrow">GROW BEYOND THE TWO-ROW HORIZON</span><h3><small>RUSTBELT MK-I <span>-&gt;</span></small>VANGUARD TR-9000</h3><p>RUBBER TRACKS / 8-ROW ROTATING HEADER / PANORAMIC CAB</p></div>
      <div class="upgrade-buttons">${upgradeOffers(state, catalog).filter((offer) => offer.tier > 0).map((offer) => `<button class="${offer.tier === 2 ? 'primary' : ''}" data-action="upgrade" data-value="${offer.tier}" ${offer.owned ? 'disabled' : ''}><b>${offer.short} / ${offer.width} ROW</b><span>${offer.owned ? 'OWNED' : formatMoney(offer.offerPrice)}</span></button>`).join('')}</div>
    </section>`;
}

function offer(action, title, price, value, symbol) {
  return `<button class="supply-offer" data-action="${action}" data-value="${value}">${icon(symbol)}<span>${title}<b>${price}</b></span></button>`;
}

export function performMarketAction(state, catalog, action, value) {
  let result;
  if (action === 'sell') result = sellGoods(state, catalog, value);
  if (action === 'sell-all') result = sellAllGoods(state, catalog);
  if (action === 'seeds') result = buySeeds(state, catalog, value);
  if (action === 'supply') result = buySupply(state, catalog, value);
  if (action === 'animal') result = buyLivestock(state, catalog, value);
  if (action === 'land') result = purchaseLand(state, catalog);
  if (action === 'upgrade') result = purchaseMachine(state, catalog, Number(value));
  if (result) announce(state, result.text);
  return result;
}

export function marketActionNames() {
  return ['sell', 'sell-all', 'seeds', 'supply', 'animal', 'land', 'upgrade'];
}

export function marketPriceLabel(state, catalog, good) {
  const quote = marketQuotes(state, catalog).find((item) => item.good === good);
  return quote ? formatMoney(quote.price) + ' / UNIT' : 'NOT TRADED';
}

export function marketAffordable(state, price) {
  return Number.isFinite(price) && state.money >= price;
}

export function marketHeadline(state, catalog) {
  return catalog.seasons[state.season] + ' CO-OP / ' + marketPremium(state) + '% PREMIUM';
}

export function marketTip(state) {
  if (state.inventory.wheat > 0) return 'Sell stored wheat to fund a wider machine';
  if (state.diesel < 5) return 'Restock diesel before the next field pass';
  if (state.acres < 6) return 'More acres mean more harvests per season';
  return 'Save for premium days or diversify into livestock';
}

export function marketOfferSummary(state, catalog) {
  const quotes = marketQuotes(state, catalog);
  const saleValue = quotes.reduce((sum, quote) => sum + quote.value, 0);
  const nextMachine = upgradeOffers(state, catalog).find((offer) => !offer.owned);
  return {
    cash: state.money,
    saleValue,
    buyingPower: state.money + saleValue,
    nextMachine: nextMachine?.name || 'ALL MACHINES OWNED',
    nextMachineCost: nextMachine?.offerPrice || 0,
    nextAcre: state.acres < 9 ? landPrice(state, catalog) : null,
  };
}

import { element, icon, closeButton } from './topbar.js';
import { formatMoney } from '../core/catalog.js';
import { announce } from '../core/state.js';
import { marketQuotes, marketPremium, sellGoods, sellAllGoods, buySeeds, buySupply, marketSaleTooltip } from '../simulation/market.js';
import { upcomingFestival } from '../simulation/calendar.js';
import { buyLivestock } from '../simulation/livestock.js';
import { purchaseLand, purchaseMachine, upgradeOffers, landPrice } from '../simulation/upgrades.js';
import { contractMarketMarkup } from './contract-calendar-planner.js';
