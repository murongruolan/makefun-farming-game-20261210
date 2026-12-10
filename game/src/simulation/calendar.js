export function advanceCalendar(state, catalog, seconds, grow) {
  if (!state.started || !state.speed || state.panel) return false;
  const minutes = Math.min(1470 - state.minute, seconds * state.speed * 1080 / catalog.dayLength);
  grow(minutes / 1080);
  state.minute += minutes;
  if (state.minute >= 1470) { finishDay(state, catalog, grow); return true; }
  return false;
}

export function finishDay(state, catalog, grow) {
  grow(Math.max(0, (1470 - state.minute) / 1080));
  state.summary = { day: state.day, season: catalog.seasons[state.season], ...state.daily,
    net: state.daily.earned - state.daily.spent };
  state.ledger.push(state.summary);
  if (state.ledger.length > 48) state.ledger.shift();
  state.day++; state.season = Math.floor((state.day - 1) / 12) % 4;
  state.minute = 390;
  state.daily = { earned: 0, spent: 0, harvested: 0 };
  state.animals.forEach(a => { a.fed = false; });
  state.panel = 'summary'; state.revision++;
}

export function clockLabel(state) {
  const minute = Math.floor(state.minute) % 1440;
  return String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
}

export function dayNumber(state) { return (state.day - 1) % 12 + 1; }
export function setTimeSpeed(state, speed) {
  if (![0, 1, 2, 4].includes(speed)) return false;
  state.speed = speed;
  return true;
}

export function festivalOn(day, catalog) {
  return catalog.festivals.find(f => f.day === (day - 1) % 48 + 1);
}
