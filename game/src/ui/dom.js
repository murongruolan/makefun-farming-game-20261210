export function createView(host, className, render, visible = () => true) {
  const element = document.createElement('section'); element.className = className;
  host.append(element); let previous = '';
  const modal = className.includes('modal');
  if (modal) { element.setAttribute('role', 'dialog'); element.setAttribute('aria-modal', 'true'); }
  return { element, update() {
    const open = visible();
    if (modal) {
      element.classList.toggle('is-open', open); element.inert = !open;
      element.setAttribute('aria-hidden', String(!open));
    } else element.hidden = !open;
    if (!open) return;
    const html = render();
    if (html !== previous) { element.innerHTML = html; previous = html; }
    if (modal) element.setAttribute('aria-label', element.querySelector('h1,h2')?.textContent || 'Farm panel');
  } };
}

export function button(action, text, value = '', active = false, disabled = false) {
  return `<button type="button" data-action="${action}" data-value="${value}" class="${active ? 'active' : ''}" ${disabled ? 'disabled' : ''}>${text}</button>`;
}

export function panelHeader(title, subtitle = '') {
  return `<header class="panel-head"><div><p>${subtitle}</p><h2>${title}</h2></div>${button('close', 'CLOSE [ESC]')}</header>`;
}

export function panelTabs(active) {
  return `<nav class="panel-tabs">${button('almanac', 'ALMANAC [N]', '', active === 'almanac')}${button('shop', 'CO-OP [B]', '', active === 'shop')}${button('granary', 'LEDGER [G]', '', active === 'granary')}</nav>`;
}

export function icon(name, label = '') {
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
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><title>${label}</title>${paths[name] || paths.wheat}</svg>`;
}

export function weatherIcon(weather) { return icon(weather === 'Frost' ? 'frost' : ['Rain', 'Storm', 'Overcast'].includes(weather) ? 'rain' : 'sun'); }
