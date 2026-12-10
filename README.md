[![make.fun](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)
[![Rank](https://make.fun/badge/best-farming-game-20261210-0800/murongruolan/makefun-farming-game-20261210/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)
[![Reward](https://make.fun/badge/best-farming-game-20261210-0800/murongruolan/makefun-farming-game-20261210/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)

# HARVEST HORIZON 3D &#8212; Sunlit 3D Homestead & Heavy Machinery Farm Sim: 4 Seasons, 4 Multi-Stage Crops, Livestock, Tracked Harvester & Almanac

An original, offline, real-time 3D farming and machinery business simulation.
Small beginnings. Wide open possibilities.

## Version 3.0 / The sunlit homestead

- Warm ivory paper, chestnut book headings, brass details and espresso ink.
  One slim tools / seeds / harvest-and-barn dock leaves both farm corners open.
  A small map badge unfolds into the full acre map and contract planner.
- A closer farmer camera, generous crop silhouettes, ribbed orange pumpkins,
  red berry clusters, emerald tasseling corn and wind-tossed golden grain.
  The watering can pours a live droplet stream from its actual animated spout.
- Handcrafted barn, porch and bridge lanterns light the late afternoon. The
  rubber-tracked wide-header harvester has working golden-hour headlights.
- The Homestead Almanac connects a real twelve-day season calendar to weather,
  frost advisories, Harvest Fair +40% prices, planting windows and maturity-day
  crop ROI. Barn comparisons deduct ongoing feed. All estimates assume daily care.
- Compact, tabbed Co-op / Almanac / Ledger pages retain the full trading,
  contracts, land deeds, greenhouse, trough, livestock and machine upgrade loop.
- Season tallies calculate stewardship grades from profit, harvest, welfare,
  expansion and planning. A new farm does not receive an unearned Grade S.
- [N] opens the almanac; [L] sleeps. Legacy seven-day saves keep their assets
  and map their season/day into the new twelve-day calendar on restore.
- Live time and overnight settlement use the same full-day growth interval;
  the last simulation tick is applied before the outgoing season changes.
- Relative cab mouse look now follows the same natural heading as walking;
  boarding centers the view and the independent brass-and-paper gauges stay clear.

This v3.0 delivery is local only: no push and no competition submission.

## Play locally

No installation, package manager, build step or external assets are required.

```powershell
& F:\nvm\nvm\v24.22.0\node.exe serve.ts
```

Open `http://127.0.0.1:8080/` in desktop Chrome with WebGL enabled.
Press Space on the opening guide. Audio starts only after a user gesture.
The local delivery entrypoint is `main.ts`; use Node 24.22.0 for the Kit CLI.

## Your first season

- Begin with $100, 25 GAL diesel, 3.0 acres, a pig and a laying hen.
- Acre 1 contains prepared soil and green seedlings. Acre 2 has flowering corn.
  Acre 3 is a full acre of ripe golden wheat, ready for immediate harvest.
- Hoe empty soil, choose seeds, plant, water and harvest into the granary.
  Fertilizer increases growth speed and yield by 50%.
- Wheat and turnips offer quick returns. Corn, pumpkins and strawberries trade
  longer growing times for larger harvests. Out-of-season growth is slower.
- Feed animals daily and collect eggs, pork and milk. Healthy adult pig or cow
  pairs can add one offspring at a season boundary, within the 12-animal pen cap.
- Sell produce at the co-op. Seasonal prices, deterministic forecasts and
  premium purchase days make holding stock a meaningful investment decision.
- Buy deeds up to 9.0 acres. Upgrade from RUSTBELT MK-I to HEARTLAND S-450 and
  VANGUARD TR-9000 TERRA-CRAWLER, with 2-, 4- and 8-row working widths.
- Machines have seeding drills, fertilizer spreaders, boom irrigators and
  rotating combine headers. Working and driving consume diesel.
- Four twelve-day seasons change foliage, ground colors, sunlight and weather.
  Rain waters all owned fields; winter favors hardy turnips and animal care.
- Granary capacity is 1,200 units. Harvested produce is booked directly into
  storage; the machine cargo counter records the current pass until unloading.
- Saves remain in browser localStorage. A blocked or full storage device never
  prevents play. SAVE and EXPORT provide explicit local backups.

## Controls

| Input | Action |
| --- | --- |
| Space | Start / use walking tool / engage machine implement |
| WASD / Shift | Walk or drive / sprint on foot |
| Mouse / left click | Aim at reachable soil / work |
| Hold right mouse | Turn the camera; first person also supports pointer lock |
| 1 / 2 / 3 / 4 / 5 / 6 | Hoe / water / sickle / feed / tractor key / fertilizer |
| Seed pouch / CYCLE | Select and sow wheat, corn, pumpkin, strawberry or turnip |
| 1-4 while driving | Seed, fertilize, irrigate, harvest |
| F / V | Board nearby machine or exit / first- or third-person view |
| E | Context interaction: pen, co-op, silo or diesel pump |
| B / N / G | Co-op trading / almanac and upgrades / granary and season ledger |
| L | Finish today and open the daily farm journal |
| 0 / [ / ] | Pause / slower / faster simulation clock |
| H / M / Escape | Field notes / mute / close panel or pause |

All HUD actions are mouse-accessible. Clicked buttons release focus. Modal
controls support Tab cycling and Escape. CSS honors reduced-motion preferences.

## Architecture

60 ES modules in six responsibility-focused directories plus the coordinator:

| Directory | Modules | Responsibility |
| --- | ---: | --- |
| `world/` | 12 | Terrain, crop stages, buildings, animals, co-op, seasons, particles, valley, creek, orchard, wildlife and lanterns |
| `machinery/` | 9 | Original models, diesel physics, implements, panoramic cab gauges, hands, cameras, supplies and implement particles |
| `simulation/` | 14 | Crops, calendar, weather, livestock, markets, upgrades, inventory, contracts, rotation, dairy, hydrology, planning ROI and season grades |
| `audio/` | 4 | Tools, diesel harmonics, country strings, rain noise, birds, windmill and animal voices |
| `ui/` | 13 | Status ribbon, slim dock, maps, guide, trades, ledger, almanac, floating text, input, screenshot stages, contracts and fleet badges |
| `core/` | 7 | State, catalog, safe storage, fixed steps, interactions, snapshots and deterministic diagnostics |
| `main.js` | 1 | Interleaved static imports, dependency wiring and the fixed-step game loop |

All models, materials, crop forms, labels, weather and audio are generated by
our code. Only the pre-vendored `game/vendor/three.module.min.js` is used.
There are no runtime HTTP dependencies beyond files served from `game/`.
`LICENSE` and `vendor/makefun-game.ts` are retained unchanged from the Kit.

## Reproducible screenshot scenes

`shots.json` selects four deterministic, ordinary game-state fixtures at
1280x800: a spring watering pass, a golden-hour tracked harvester hero view,
the split-pane almanac/co-op upgrades and a lantern-lit autumn season tally.
They reuse the same renderer, crop rules, prices, inventory, valuation and HUD
as normal play. Later-game money and inventories are explicit scenario fixtures,
not an assertion that the player has earned them. The autumn $9,480 valuation
is calculated from cash, stored goods, crops, land, livestock and equipment.
The heavy harvester's +$360 / +42 BU comes from actual wheat and turnip harvest
results in that fixture, not cash credited before a sale. Earlier passes are
already cleared. [V] still switches to the fully playable panoramic cab.

Screenshots are native headless Chrome WebGL renders, exported as JPEG without
image edits or added overlays. The separate judge contact sheet is a preview,
not a game asset. Test scripts, browser profiles, contact sheet and transcript
archive stay outside this repository.

## Validation

The external local test suite checks deterministic state replay, all crop and
machine operations, market accounting, land and equipment costs, livestock,
storage fallback, four-season rotation and the calculated screenshot ledger.
Chrome CDP tests use actual keyboard and mouse events, including Space start,
targeted field work, movement, boarding, both views, all implements, trading,
upgrades, button blur, ledgers, speed controls and the overnight journal.
Fixed initial positions and sufficient cash are explicit test fixtures for
isolating economic and machinery cases; they are not production cheat controls.

The v3.0 verification run passed 74 simulation tests, 131 interactive Chrome
assertions and 42 screenshot-scene assertions, with no console errors or external
requests. All 60 production modules contain 120-205 lines and start with their
primary exported function. The four full-resolution captures remain 1280x800.

Delivery uses two runs of `main.ts` and compares SHA-256 for every output file.
The preflight validates local dependencies and all four JPEG budgets before
calling the original `buildDossier`, whose byte serialization is unchanged.

## Version 2.0 / Living valley and seasonal strategy

- Continuous meadow ground, rolling valley hills, a flowing creek, arched timber
  bridge, fruit orchards, evergreen trees, cloud banks, butterflies and birds.
  Hearth smoke, pollen and seasonal foliage keep the farm visibly alive.
- Independent high-resolution cab gauges sit clear of the low-left wheel and
  every HUD panel. Slim panoramic A-pillars replace floating mirror blocks.
  Tool swings, soil glints, nutrient motes, wheat heads and grain streams animate.
- Two co-op contracts per seven-day season offer fixed delivery prices and
  bonuses. Accept and deliver at the map or market. Accepted quantities are
  reserved from ordinary market sales; expired orders release their stock.
- Change crop families after a harvest, or rest soil for two days, to earn
  +25% yield when nitrogen is adequate. Fertilizer and fallow restore nitrogen.
- Rain infiltrates tilled soil, hot summers evaporate water faster, and winter
  snow is stored until thaw. A $180 cover protects Acre 1 for winter seedlings
  and reduces evaporation. Buy it at the co-op; all five crops can grow inside.
- Cows produce fresh milk and sheep produce wool. Happy animals earn a yield
  multiplier. Fill the feed trough to automate hunger recovery. Healthy adult
  pig, cow and sheep pairs breed once per season within the 12-animal capacity.
- Seasonal rain noise, morning birds, wooden windmill creaks and herd voices
  are synthesized locally after the first input. Mute controls the whole mix.
- The cover is an explicit early-harvest fixture ($245, 18 BU, eggs and pork),
  not a changed starting balance. The autumn fixture contains 4 hens, 3 pigs
  and 2 dairy cows; its $4,280 net worth still comes from the real valuation.
- Exported snapshots now include contracts, nitrogen, greenhouse and welfare
  reports. The telemetry service validates resources, orders and animal state
  and exports a deterministic gameplay fingerprint for replay comparison.

## Version 2.1 / Clear skies and precise steering

- Mouse drag and pointer lock follow natural left/right camera movement in both
  walking views. A/D steer left/right when driving forward, with physical reverse
  steering preserved. The machine nose, work area and wheel follow the same turn.
  Heading is measured clockwise from the negative Z axis.
- A procedural sky dome blends clear blue zeniths into soft atmospheric horizons.
  Spring, summer, autumn, winter, rain and dusk share synchronized sky/fog colors.
- Center-bottom hints and utility controls sit farther left, keeping a clean gap
  beside both the walking field kit and the machinery console.
- Real Chrome regression tests verify camera directions, steering, sky colors,
  HUD spacing, button focus release and the existing farming/economic flows.

The v2.1 baseline remains frozen in the preceding local commit.
