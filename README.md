[![make.fun](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)
[![Rank](https://make.fun/badge/best-farming-game-20261210-0800/murongruolan/makefun-farming-game-20261210/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)
[![Reward](https://make.fun/badge/best-farming-game-20261210-0800/murongruolan/makefun-farming-game-20261210/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)

# HARVEST HORIZON 3D &#8212; Sunlit 4-Season 3D Homestead & Tracked Harvester Sim: 16 Crops x 4 Stages, 4 Livestock, 12 Artisan Recipes, 18 Upgrades, 9 Acres & 48-Day Almanac

An original, fully offline, real-time 3D farming and machinery business simulation.

## Version 6.0 / Four-Season Homestead

- Sixteen plantable, purchasable and harvestable crops have four visible stages,
  distinct instanced silhouettes, two-to-five-day growth times, seasonal planting
  windows and different returns. Four pages of four bold seed pouches show count,
  days and **base harvest value per plot**, not seed cost or a fluctuating market quote.
- Four livestock species produce Eggs, Pork, Milk and Wool. Feed, happiness,
  automatic troughs, Barn Loft production bonuses and breeding affect output.
- Twelve Mill & Kitchen recipes preserve ingredient quantities and add 45%-60%
  value at processing. The Mill Press unlocks the 60% recipes. Processing creates
  goods, not cash; selling at the Co-op realizes their current market value.
- Eighteen fleet, deed and homestead upgrades have actual effects. Three machines
  and six adjacent Acre deeds join winter heating, automatic feed, sprinklers,
  faster tools, more storage, artisan machinery, lofts, lanterns and rotation kits.
- Six multi-ingredient Town Baskets recur each year. Accept, gather, deliver or
  cancel; ingredients are reserved against accidental sales and processing.
- The 48-day Almanac has four twelve-day calendars, five-day weather/event/order
  forecasts, planting guidance and sixteen crop plus four livestock ROI rows.
- Spring blossoms, Summer festival bulbs and pennants, Autumn rain/ripples and
  Winter snow, lanterns and a warm glass nursery transform the live valley.
- Exactly eleven non-vendor files, including nine domain-oriented ES modules,
  fit within **148,000 UTF-8 bytes**. No minification, disguised vendor code or
  hidden source. The official dossier includes every source file whole.

## Start locally

```powershell
& 'F:\nvm\nvm\v24.22.0\node.exe' serve.ts
```

Open `http://localhost:8080`. Space starts the farm. There is no package install,
account, remote font, image request or external runtime service.

## Controls

| Input | Action |
| --- | --- |
| WASD / Shift | Walk or drive / run on foot |
| Click farm / ESC | Lock mouse and aim / free cursor |
| Mouse / right-drag / arrows | Horizontal and vertical look |
| Left click / Space | Use tool; toggle machine work |
| 1-6 / wheel | Hoe, Water, Sickle, Feed, Key, Fertilize |
| Seed pouch / NEXT | Select sowing crop / page through all sixteen |
| F / E | Mount or leave nearby machine / interact |
| V | First-person hands or cab / third-person farmer or chase |
| 1-4 while driving | Plow & sow, fertilize, water, harvest |
| B / N / G | Co-op / Almanac / Granary |
| L | Settle and advance the day |
| 0 / brackets / speed buttons | Pause / 1x / 2x / 4x |
| H or ? / M | Help, save, export and diagnostics / mute |

Every clicked HUD button releases keyboard focus. Modal controls support Tab and
Shift-Tab; opening a modal releases Pointer Lock. Storage and Pointer Lock denial
have safe fallbacks. v4.3/v5 saves retain their 192-cell Acres and gain new goods.
Obsolete pre-v4.1 48-cell saves are rejected rather than silently mis-scaled.

## The complete farm loop

A fresh game starts with **$100, 25 GAL, 3.0 Acres, 1 Pig and 1 Hen**. Exactly
192 of the 576 unlocked cells are ripe. Showcase saves never change this balance.
Each Acre measures 56x78 world units with 12x16 cells; nine Acres hold 1,728 cells.
Ten-unit headlands, a creek, bridge, pasture and a 1,800-unit valley floor leave
room for the eight-row rubber-tracked combine to turn.

| Crop | Days | Base harvest / plot |
| --- | ---: | ---: |
| Wheat / Turnip / Pea / Carrot | 2 | $24 / $22 / $26 / $28 |
| Potato / Corn / Tomato / Strawberry | 3 | $52 / $60 / $66 / $69 |
| Blueberry / Cabbage / Winter Kale | 3 | $74 / $64 / $78 |
| Sunflower / Melon / Pumpkin / Grape | 4 | $117 / $126 / $120 / $132 |
| Saffron | 5 | $210 |

Water supports growth; fertilizer adds 50% growth and yield. Crop-family changes
or fallow soil grant 25% rotation yield when nitrogen permits. Rain irrigates
outdoor rows, Summer evaporates faster, and a heated nursery permits Winter sowing.
Hand tools work the exact 2x2 cluster shown by the gold ground frame. Tools respect
remaining seeds, fertilizer and storage instead of charging for failed actions.

The fleet progresses through **RUSTBELT MK-I** (4 rows), **HEARTLAND S-450** (6)
and **VANGUARD TR-9000** (8, rubber tracks, rotating wide reel, lights and grain
pipes). Four diesel-powered operations share the manual crop rules. Both a
panoramic cab and a third-person chase are fully playable.

Golden Flour, Country Bread, Farmhouse Cheese, Churned Butter, Berry Preserves,
Spiced Pumpkin Pie, Smoked Ham, Woven Wool Cloth, Pressed Sunflower Oil, Royal
Saffron Tea, Pickled Turnips and Roasted Herb Potato offer processing decisions.
Country Bread uses Golden Flour, forming a two-step production chain. Reserved
basket ingredients cannot be consumed by either crafting or normal sales.

The 3,600-unit granary expands by 2,400. The ledger calculates actual crop, barn,
land, machine, nursery and standing-crop values without counting harvests twice.
All four seasons contribute real journal entries and an earned farm grade.

## Preserved camera and character quality

All four camera modes have non-inverted yaw and vertical look: first-person hands
or cab (-72 to +84 degrees); third-person farmer or combine (-42 to +72 degrees).
Negative orbit input becomes a low shoulder view that genuinely looks skyward
about 44 degrees while respecting ground clearance.

The blocky first-person hands have no arms. Third-person tools share their model:
upright bail-handle Water/Feed grips, forward key shaft, continuous sickle ferrule,
and a clear hat/body silhouette. Shirt, waist, bib and leg pivots have separate
surfaces. The Co-op clerk uses the same corrected farmer. Geometry regression
samples complete swings, strides and four headings; the visible water stream
starts at the transformed nozzle lip, alongside a gold-and-aqua swing arc.

## Eleven-file architecture

`game/index.html` and `game/styles.css` surround nine readable ES modules:

- `main.js`: fixed-step orchestration and deterministic showcase saves.
- `crops.js`: sixteen crop specs, soil/rotation, hand clusters and instanced stages.
- `animals.js`: care, breeding, produce and four species' pasture meshes.
- `machines.js`: fleet specs/models, physics, diesel, implements and panoramic cab.
- `calendar.js`: time, forty-eight-day seasons, weather, festivals and planting ROI.
- `market.js`: catalogue, recipes, upgrades, baskets, economy, ledger and safe saves.
- `world.js`: terrain, buildings, creek, valley, sky, seasonal lighting and particles.
- `camera.js`: farmer/hands/tool geometry, view modes, input and aimed interaction.
- `ui.js`: paper-and-walnut HUD, Almanac, shop, ledger, guide and local WebAudio.

The first declaration in each module is its primary exported function. Shared
geometry and accounting helpers prevent duplicated rules. `main.ts` enforces
source bytes, complete dossier text, screenshot caps and offline dependencies.
`vendor/makefun-game.ts` and `LICENSE` remain untouched.

## Reproducible showcase scenes

`shots.json` selects explicitly authored **showcase saves**, not fresh starts.
The simulation is frozen while procedural geometry and effects render live:

1. `?shot=cover&seed=1210`: Spring D4 09:00. Foreground 2x2 watering, growth
   stages, blossoms, all four animals and a fulfillable $360 Spring Basket.
   Real stock is 14 wheat + 4 pumpkins, 3 Eggs, 1 Wool and 2 Cheese. Three Eggs
   satisfy the order; a contradictory two-Egg display is not painted over it.
   Barn callouts quote base produce value before seasonal market fluctuations:
   2 ready Eggs x $6, 2 Milk x $11 and 1 Wool x $28, not immediate cash credits.
2. `?shot=cab&seed=1210`: Summer D8 18:15. Six-Acre festival harvest. 34 wheat
   and 8 turnips total 42 BU, worth $360 at base values or $504 with the 40%
   fair premium alone. This is a harvest-value estimate, not immediate cash
   or the final seasonally fluctuating Co-op quote. V opens the real 1P cab.
3. `?shot=market&seed=1210`: Autumn D6 13:30 rain. Right-docked Almanac,
   planting window, ROI, twelve artisan recipes, machinery and deed upgrades.
4. `?shot=ledger&seed=1210`: Winter D12 18:30 snow. Nine-Acre Grade-S ledger,
   computed $18,640 net worth, 4 Hens, 3 Pigs, 2 Dairy Cows and 2 Sheep.
   Actual journal totals are $560 / $1,180 / $1,620 / $960 across four seasons.

All screenshots are genuine **1280x800 Chrome WebGL** captures. JPEG conversion
only changes compression: no added lettering, artwork or post-composited overlays.
The shipped official judge view uses 4px gaps: cover 768x480, three 253x158 cells
below it, centered on black, producing **768x642**, not a gapless 768x640 sheet.
The 1,248-byte JSON-text outline test executes the shipped `viewText` unchanged
and checks all eleven headings and each file's first declaration are retained.

## Local verification and packaging

Helpers, QA images, reports and archives live outside this repository in `tools/`.

```powershell
& 'F:\nvm\nvm\v24.22.0\node.exe' ..\tools\selftest-v6_0.mjs
$env:HARVEST_RELEASE='v6_0'
& 'F:\nvm\nvm\v24.22.0\node.exe' ..\tools\chrome-v4_1.mjs
& 'F:\nvm\nvm\v24.22.0\node.exe' ..\tools\chrome-v4_1.mjs --shots
python ..\tools\contact-v6_0.py
& 'F:\nvm\nvm\v24.22.0\node.exe' ..\tools\verify-delivery-v6_0.mjs
& 'F:\nvm\nvm\v24.22.0\node.exe' ..\tools\outline-v6_0.mjs out/dossier.json
```

Verification covers initial balance, sixteen full crop cycles, all recipes,
eighteen upgrades, six baskets, forty-eight calendar days, four species, geometry
clearances, mouse signs/pitch, Pointer Lock lifecycle, real keyboard/button input,
storage, zero console errors/external requests and two byte-identical builds.
The official CLI `check` validates the local commit and transcript bundle.
Temporary `out/` moves to `tools/build-v6_0-output`, leaving a clean worktree.
This delivery does not push or submit the competition entry.
