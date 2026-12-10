export function farmSeasonTally(state, catalog) {
  const seasons = seasonLedger(state, catalog);
  const recorded = seasons.reduce((sum, row) => sum + row.days, 0);
  const net = seasons.reduce((sum, row) => sum + row.net, 0);
  const harvested = seasons.reduce((sum, row) => sum + row.harvest, 0);
  const worth = farmValuation(state, catalog);
  const welfare = herdWelfareReport(state);
  const contracts = contractLedger(state);
  const owned = state.cells.filter((cell) => cell.unlocked);
  const diversity = new Set(owned.filter((cell) => cell.crop).map((cell) => cell.crop)).size;
  const points = {
    profit: Math.min(35, Math.max(0, net) / 70),
    harvest: Math.min(25, harvested / 16),
    care: welfare.meanHappiness * 15,
    growth: Math.min(15, (state.acres - 3) * 5),
    planning: Math.min(10, contracts.complete * 4 + diversity * 2),
  };
  const score = recorded ? Math.round(Object.values(points).reduce((sum, value) => sum + value, 0)) : 0;
  const grade = gradeForScore(score);
  return {
    seasons, recorded, net, harvested, worth, welfare, contracts,
    diversity, points, score, ...grade,
    cropValue: cropInventoryValue(state, catalog),
    barnValue: barnInventoryValue(state, catalog),
    title: completedSeasonLabel(state, catalog),
  };
}

export function gradeForScore(score) {
  if (score >= 85) return { grade: 'S', titleLabel: 'MASTER FARMER' };
  if (score >= 65) return { grade: 'A', titleLabel: 'VALLEY STEWARD' };
  if (score >= 40) return { grade: 'B', titleLabel: 'GROWING HOMESTEAD' };
  if (score >= 20) return { grade: 'C', titleLabel: 'SEASON APPRENTICE' };
  return { grade: '-', titleLabel: 'A FRESH BEGINNING' };
}

export function cropInventoryValue(state, catalog) {
  return Object.keys(catalog.crops).reduce((sum, key) => {
    return sum + state.inventory[key] * marketPrice(state, catalog, key);
  }, 0);
}

export function barnInventoryValue(state, catalog) {
  return ['eggs', 'meat', 'milk', 'wool'].reduce((sum, key) => {
    return sum + (state.inventory[key] || 0) * marketPrice(state, catalog, key);
  }, 0);
}

export function completedSeasonLabel(state, catalog) {
  const last = state.ledger.at(-1);
  if (last && last.day % SEASON_DAYS === 0) return last.season + ' COMPLETE';
  return catalog.seasons[state.season] + ' / FARM LEDGER';
}

export function seasonChartRows(state, catalog) {
  const rows = seasonLedger(state, catalog);
  const ceiling = Math.max(1, ...rows.map((row) => Math.abs(row.net)));
  return rows.map((row) => ({
    ...row,
    fraction: Math.abs(row.net) / ceiling,
    negative: row.net < 0,
    average: row.days ? row.net / row.days : 0,
  }));
}

export function tallyBreakdown(state, catalog) {
  const rows = granaryInventory(state, catalog).rows;
  return rows.filter((row) => row.amount > 0).map((row) => ({
    ...row,
    category: catalog.crops[row.good] ? 'CROPS' : 'BARN',
    unit: catalog.crops[row.good] ? 'BU' : 'UNITS',
  }));
}

export function tallyMilestones(state, catalog) {
  const tally = farmSeasonTally(state, catalog);
  return [
    { label: 'A full seasonal journal', complete: tally.recorded >= SEASON_DAYS },
    { label: '400 bushels harvested', complete: tally.harvested >= 400 },
    { label: '6.0 acres tended', complete: state.acres >= 6 },
    { label: 'Well-cared-for animals', complete: tally.welfare.meanHappiness >= 0.8 },
    { label: 'Profitable market planning', complete: tally.net >= 2450 },
  ];
}

export function dailyJournalTotals(state) {
  const entry = state.summary;
  if (!entry) return null;
  return {
    day: entry.day,
    season: entry.season,
    earned: entry.earned,
    invested: entry.spent,
    net: entry.earned - entry.spent,
    bushels: entry.harvested,
    seasonComplete: entry.day % SEASON_DAYS === 0,
  };
}

export function seasonalReturnRate(state) {
  const invested = state.ledger.reduce((sum, entry) => sum + entry.spent, 0);
  const earned = state.ledger.reduce((sum, entry) => sum + entry.earned, 0);
  return invested > 0 ? (earned - invested) / invested : null;
}

export function nextGradeTarget(state, catalog) {
  const tally = farmSeasonTally(state, catalog);
  const threshold = [20, 40, 65, 85].find((score) => score > tally.score);
  return {
    current: tally.grade,
    next: threshold ? gradeForScore(threshold).grade : null,
    pointsNeeded: threshold ? threshold - tally.score : 0,
    milestones: tallyMilestones(state, catalog).filter((item) => !item.complete),
  };
}

import { SEASON_DAYS } from './calendar.js';
import { granaryInventory, farmValuation, seasonLedger } from './granary.js';
import { herdWelfareReport } from './livestock-breeding-dairy.js';
import { contractLedger } from './seasonal-market-contracts.js';
import { marketPrice } from './market.js';
