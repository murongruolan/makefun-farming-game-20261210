export function advanceCalendar(state, catalog, seconds, onNewDay) {
  if (!state.started || state.speed === 0 || state.panel) return;
  const minutes = seconds * state.speed * 960 / catalog.dayLength;
  state.minute += minutes;
  state.clockElapsed += minutes / 960;
  if (state.minute >= 1470) {
    finishDay(state, catalog, onNewDay);
  }
  return minutes / 960;
}

export function finishDay(state, catalog, onNewDay) {
  const remaining = Math.max(0, (1470 - state.minute) / 960);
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
  if (state.ledger.length > 28) state.ledger.shift();
  state.day += 1;
  state.season = Math.floor((state.day - 1) / 7) % 4;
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
  return catalog.seasons[state.season] + ' / DAY ' + ((state.day - 1) % 7 + 1);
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
  const cycle = (state.day - 1) % 28 + 1;
  let next = catalog.festivals.find((festival) => festival.day >= cycle);
  if (!next) next = catalog.festivals[0];
  const days = (next.day - cycle + 28) % 28;
  return {
    ...next,
    days,
    label: days === 0 ? 'TODAY' : 'IN ' + days + ' DAYS',
  };
}

export function seasonPlan(state, catalog) {
  return Object.entries(catalog.crops).map(([key, crop]) => {
    const available = crop.season.includes(state.season);
    const left = 7 - (state.day - 1) % 7;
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
  const first = Math.floor((state.day - 1) / 7) * 7 + 1;
  return Array.from({ length: 7 }, (_, index) => ({
    absolute: first + index,
    label: index + 1,
    today: first + index === state.day,
    past: first + index < state.day,
  }));
}

export function seasonProgress(state) {
  const day = (state.day - 1) % 7;
  const fraction = Math.max(0, Math.min(1, (state.minute - 390) / 1080));
  return (day + fraction) / 7;
}

export function nextSeasonName(state, catalog) {
  return catalog.seasons[(state.season + 1) % 4];
}

export function dayNumber(state) {
  return (state.day - 1) % 7 + 1;
}

export function calendarPlanningWindow(state, catalog) {
  const daysLeft = 7 - (state.day - 1) % 7;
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
