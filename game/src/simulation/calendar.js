export function advanceCalendar(state, catalog, seconds, onNewDay) {
  if (!state.started || state.speed === 0 || state.panel) return;
  const minutes = Math.min(1470 - state.minute, seconds * state.speed * DAY_MINUTES / catalog.dayLength);
  const days = minutes / DAY_MINUTES;
  state.minute += minutes;
  state.clockElapsed += days;
  if (state.minute >= 1470) {
    // The boundary tick belongs to the outgoing season, never the next one.
    if (onNewDay) onNewDay(days);
    finishDay(state, catalog, onNewDay);
    return onNewDay ? 0 : days;
  }
  return days;
}

export function finishDay(state, catalog, onNewDay) {
  const remaining = Math.max(0, (1470 - state.minute) / DAY_MINUTES);
  const previousSeason = state.season;
  if (onNewDay) onNewDay(remaining);
  state.summary = {
    day: state.day,
    season: catalog.seasons[previousSeason],
    earned: state.daily.earned,
    spent: state.daily.spent,
    harvested: state.daily.harvested,
    net: state.daily.earned - state.daily.spent,
  };
  state.ledger.push({ ...state.summary });
  if (state.ledger.length > YEAR_DAYS) state.ledger.shift();
  state.day += 1;
  state.season = Math.floor((state.day - 1) / SEASON_DAYS) % 4;
  state.minute = 390;
  state.clockElapsed = 0;
  state.daily = { earned: 0, spent: 0, harvested: 0 };
  state.panel = 'summary';
  state.revision += 1;
  return {
    seasonChanged: previousSeason !== state.season,
    remaining,
    summary: state.summary,
  };
}

export function calendarLabel(state, catalog) {
  return catalog.seasons[state.season] + ' / DAY ' + dayNumber(state);
}

export function clockLabel(state) {
  const minute = Math.floor(state.minute) % 1440;
  const hour = Math.floor(minute / 60);
  return String(hour).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
}

export function setTimeSpeed(state, speed) {
  const allowed = [0, 1, 2, 4];
  if (!allowed.includes(speed)) return false;
  state.speed = speed;
  return true;
}

export function upcomingFestival(state, catalog) {
  const cycle = (state.day - 1) % YEAR_DAYS + 1;
  let next = catalog.festivals.find((festival) => festival.day >= cycle);
  if (!next) next = catalog.festivals[0];
  const days = (next.day - cycle + YEAR_DAYS) % YEAR_DAYS;
  return {
    ...next,
    days,
    label: days === 0 ? 'TODAY' : 'IN ' + days + ' DAYS',
  };
}

export function seasonPlan(state, catalog) {
  return Object.entries(catalog.crops).map(([key, crop]) => {
    const available = crop.season.includes(state.season);
    const left = SEASON_DAYS - (state.day - 1) % SEASON_DAYS;
    return {
      key,
      name: crop.name,
      available,
      days: crop.days,
      safe: available && crop.days <= left,
      margin: crop.price * crop.yield - crop.seed,
    };
  });
}

export function calendarWeek(state) {
  const first = Math.floor((state.day - 1) / SEASON_DAYS) * SEASON_DAYS + 1;
  return Array.from({ length: SEASON_DAYS }, (_, index) => ({
    absolute: first + index,
    label: index + 1,
    today: first + index === state.day,
    past: first + index < state.day,
  }));
}

export function seasonProgress(state) {
  const day = (state.day - 1) % SEASON_DAYS;
  const fraction = Math.max(0, Math.min(1, (state.minute - 390) / 1080));
  return (day + fraction) / SEASON_DAYS;
}

export function nextSeasonName(state, catalog) {
  return catalog.seasons[(state.season + 1) % 4];
}

export function dayNumber(state) {
  return (state.day - 1) % SEASON_DAYS + 1;
}

export function calendarPlanningWindow(state, catalog) {
  const daysLeft = SEASON_DAYS - (state.day - 1) % SEASON_DAYS;
  const crops = seasonPlan(state, catalog);
  return {
    season: catalog.seasons[state.season],
    nextSeason: nextSeasonName(state, catalog),
    daysLeft,
    festival: upcomingFestival(state, catalog),
    safeCrops: crops.filter((crop) => crop.safe),
    riskyCrops: crops.filter((crop) => crop.available && !crop.safe),
    winterPlan: state.season === 3 ? 'Turnips and livestock' : 'Build winter feed reserves',
  };
}

export function clockDayFraction(state) {
  return Math.max(0, Math.min(1, (state.minute - 390) / 1080));
}

export const SEASON_DAYS = 12;
export const YEAR_DAYS = SEASON_DAYS * 4;
export const DAY_MINUTES = 1080;
