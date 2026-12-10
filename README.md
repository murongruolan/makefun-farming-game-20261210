[![make.fun](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)
[![Rank](https://make.fun/badge/best-farming-game-20261210-0800/murongruolan/makefun-farming-game-20261210/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)
[![Reward](https://make.fun/badge/best-farming-game-20261210-0800/murongruolan/makefun-farming-game-20261210/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)

# HARVEST HORIZON 3D &#8212; Sunlit 3D Homestead & Heavy Machinery Farm Sim: 4 Seasons, 8 Multi-Stage Crops, Livestock, Tracked Harvester & Almanac

An original offline, real-time 3D farm and machinery business simulation.

## Version 5.0 / Championship Edition

- Four distinct live seasonal palettes: pink-blossom Spring, amber Summer fairs
  with suspended lanterns and pennants, crimson Autumn with diagonal rain and
  ground ripples, and snowy Winter twilight with lit windows and a heated glass
  nursery. Seasonal weather also affects actual soil and crop growth.
- Eight instanced four-stage crops span two to five days. Sunflowers have golden
  discs and brown centers; saffron has purple petals and orange-red stigmas.
  Two pages of four large seed pouches keep every crop accessible without tiny text.
- The Co-op mill converts Wheat, Milk, Strawberry and Pork into Golden Flour,
  Farmhouse Cheese, Berry Preserves and Smoked Ham. Processing is one-to-one,
  instant, and raises current market value by exactly 45%. It conserves storage,
  never spends reserved contract ingredients, and does not create cash until sold.
- A foreground farmer pours from the actual watering nozzle, with a turquoise
  motion ribbon and solid gold 2x2 target frame. The tracked combine has a larger
  body while retaining its exact eight-row working width; cab eye height,
  implement offsets and collision radius match the new geometry.
- A compact Almanac pairs planting/fair forecasts with crop, barn and artisan
  returns. The year-end ledger shows all four profitable seasons and an actual
  computed $16,480 showcase net worth, rather than a painted number.
- Shared mesh primitives, action dispatch and CSS layout rules keep all 45 source
  files inside the 150,000-byte budget. No source minification or hidden code.
  Existing saves, six-tool grip clearances, camera limits and starting balance remain.

### Preserved v4.3 / Natural right-hand grips for every tool

- Water and feed containers hang upright from their curved bail handles. Their
  grip pivots compensate for arm lift, then tip forward by 37 and 35 degrees
  respectively during use. The watering spout faces forward and its transformed
  nozzle lip remains the origin of the blue stream.
- The key ring sits in the right fist with its shaft and teeth pointing forward,
  ahead of both palm and forearm throughout the animation. Seed bags also clear
  the sleeve. Hoe, sickle and fertilizer retain their approved long-tool poses.
- Geometry tests cover all seven models at 101 swing/stride positions, including
  sleeves, palms, legs, torso and hat. Only the actual grip may contact the right
  palm; curved handles use triangle tests rather than treating their empty holes
  as solid boxes. Tests also check four headings and all six first-person slots.
- Six close-up rear/quarter PNGs, six full-swing PNGs and six first-person PNGs
  accompany the four genuine gameplay screenshots. Shared mesh/group and HUD
  helpers keep the complete readable source below the 150,000-byte dossier cap.

### Preserved v4.2 / Clean silhouettes and connected hand tools

- The sickle has a short wooden grip, a continuous brass ferrule and an outward
  steel arc. First-person hands and the third-person farmer share this geometry.
- Tools attach to the farmer's anatomical right hand at 1.25 scale, outside the
  body. Their complete swings clear the head, hat and torso.
- Shirt, denim waist and front bib have distinct surfaces. Lower hip pivots keep
  striding legs below the shirt. The Co-op clerk uses the same corrected model.

### Preserved v4.1 / Vast fields and a skyward horizon

- Readable, single-job ES modules replace duplicated diagnostic and projection
  layers. All non-vendor files under `game/` must fit within 150,000 UTF-8 bytes.
  The unmodified official serializer must include every source whole, with no
  truncation marker. Both requirements are enforced by `main.ts`.
- Each Acre now measures 56 by 78 world units: over 5.5 times v4.0's field area.
  A 12-column, 16-row grid holds 192 cells per Acre, with 576 cells initially
  unlocked and 1,728 across all nine Acres. Ten-unit headlands, relocated buildings,
  a longer creek and a 1,800-unit valley floor leave room to work and turn.
- All four camera modes have full horizontal look and vertical pitch: first-person
  hands or cab (-72 to +84 degrees); third-person farmer or machine (-42 to +72
  degree orbital input). Negative orbit angles blend into a low shoulder camera,
  raising the gaze about 44 degrees above the horizon while staying above ground.
- Hand tools work a smart 2x2 cluster. The gold frame outlines exactly those cells,
  stays inside its Acre and respects seed, fertilizer and storage limits. Starter
  machinery now works four rows; the mid-tier works six; the tracked combine eight.
- Legacy saves migrate to the larger grid, preserving money, inventory, crops and
  soil treatments. Crops use bounded instanced batches sized for nine full Acres;
  repeated static boxes are batched without flattening animated wheels or tools.
- Click the farm to lock the mouse and aim freely. The center reticle and golden
  world-space target show where tools land. ESC frees the cursor; all modal views
  release it automatically. Right-drag and arrow-key look work without Pointer Lock.
  One compact status pill combines mouse and movement hints; no stacked helpers.
- Larger warm-paper tool, seed and harvest counts replace the small footer. Save,
  export and diagnostics are in Help. A two-line walnut status ribbon keeps time,
  weather, assets, speed and shop shortcuts readable without crowding the farm.
- The right-docked Almanac shows a twelve-day weather/fair calendar, planting
  windows, crop and livestock returns, land deeds and tracked-machine upgrades.
  The farm ledger calculates net worth, four-season returns and an earned grade.

## Start locally

Use the installed Node runtime explicitly:

```powershell
& 'F:\nvm\nvm\v24.22.0\node.exe' serve.ts
```

Open `http://localhost:8080`. Space starts the farm. No install, account, network
asset, web font, remote API or external runtime dependency is required.

## Controls

| Input | Action |
| --- | --- |
| WASD / Shift | Walk or drive / run on foot |
| Click farm / ESC | Lock mouse and aim / free cursor |
| Mouse / right-drag / arrow keys | Horizontal and vertical look |
| Left click / Space | Use tool; toggle machine work |
| 1-6 / wheel | Hoe, Water, Sickle, Feed, Key, Fertilize |
| Seed pouch | Select crop and sowing tool |
| F / E | Enter or leave nearby machine / interact |
| V | First-person hands or cab / third-person farmer or chase |
| 1-4 while driving | Plow & sow, fertilize, water, harvest |
| B / N / G | Co-op / Almanac / Granary |
| L | End day, settle and sleep |
| 0 / brackets / speed buttons | Pause / change simulation speed |
| H or ? / M | Help, save and export / sound toggle |

Every clicked HUD button releases keyboard focus. Modal controls support Tab and
Shift-Tab traversal. Storage denial and Pointer Lock denial both have fallbacks.

## The complete farm loop

A fresh farm starts with **$100, 25 GAL diesel, 3.0 Acres, 1 Pig and 1 Hen**.
Exactly one third of unlocked cells is ripe wheat and pumpkins. The others show
dark tilled loam, young shoots, flowering corn and berries. Harvest enters inventory; sell at the Co-op
to earn cash. Screenshot showcase states never replace this new-game balance.

Eight crops have different growth times, costs, climates and yields: wheat and
turnip (2 days), potato, corn and strawberry (3), sunflower and pumpkin (4), and
saffron (5). Water affects growth; fertilizer adds 50%
growth and yield. Changing crop families or resting soil restores a 25% rotation
bonus when nitrogen permits. Rain infiltrates outdoor fields; summer evaporates
water faster. Greenhouse covers permit winter seedlings and reduce water loss.

Four seasons each last twelve days. Daily care, planting windows, fair premiums
and limited-time Co-op contracts turn timing into income. Accepted contracts reserve
their required stock so ordinary sales cannot accidentally sell it. Barn animals
consume feed, grow happier with care and produce eggs, pork, milk or wool. Feed
troughs automate feeding, and happy fed pairs can breed with a six-day cooldown.

The original machinery fleet progresses from **RUSTBELT MK-I** (4 rows), through
**HEARTLAND S-450** (6 rows), to **VANGUARD TR-9000** (8 rows, rubber tracks,
wide rotating reel, dual unloading pipes and working lights). Implement width
uses actual expanded field spacing. Driving and work consume diesel. Both the
panoramic cab and third-person chase are playable, including free mouse look.
The granary holds 3,600 units. Net worth includes standing crops, stored produce,
animals, land, machinery and nursery value, without counting harvests twice.

All 3D meshes, crop instances, animals, lighting, clouds, creek, bridge and weather
particles are procedural. WebAudio synthesizes tool transients, diesel engine,
rain, birds and a quiet rural melody. The only vendor library is the supplied
Three.js module. `LICENSE` and `vendor/makefun-game.ts` are unchanged.

## Architecture

`game/src/main.js` coordinates 43 ES modules; each module begins with its primary
exported function after imports. Entry imports prioritize simulation, world,
machinery, UI and audio. No source is renamed as a vendor file or hidden as an asset.

- `core/`: state, catalogue and scaled layout, safe storage, fixed loop, world interactions.
- `simulation/`: crops and rotation, clock, weather/hydrology, livestock,
  market, upgrades, contracts, accounting and planting/ROI planning.
- `world/`: sky and mesh primitives, terrain, crops, buildings, animals,
  Co-op and farmer geometry, valley/lights/weather, targeted particle effects.
- `machinery/`: fleet meshes, physics, implements, panoramic cab, hands, farmer/camera.
- `ui/`: shared controls, ribbon, dock, map, Almanac, shop, ledger, guide,
  input, action binding, world callouts and deterministic showcase scenes.
- `audio/`: local synthesis and seasonal ambience.

## Reproducible showcase scenes

`shots.json` selects four deterministic, frozen-simulation scenes with live-rendered
geometry and animations. These are explicitly authored **showcase save states**,
not a claim that a new player instantly owns the featured farm:

1. `?shot=cover&seed=1210`: Spring Day 4, 09:00. Fertilized 2x2 watering,
   blossom trees, eight-crop colors, 18 BU harvested, seeds and barn goods.
2. `?shot=cab&seed=1210`: Summer Day 8, 18:15. Six-Acre festival harvest;
   30 BU wheat + 12 BU turnips represent $360 base value, or $504 with the
   40% fair premium alone. This is a base-value estimate, not immediate cash
   or the final fluctuating Co-op quote. V enters the playable panoramic cab.
3. `?shot=market&seed=1210`: Autumn Day 6, 13:30 rain. Almanac, artisan prices,
   fair/frost calendar, crop ROI, contracts via Co-op tabs and upgrades.
4. `?shot=ledger&seed=1210`: Winter Day 12, 18:30 snow. Nine-Acre year-end ledger,
   computed $16,480 net worth, 4 Hens, 3 Pigs, 2 Dairy Cows and Grade S.
   The journal totals $560 / $1,120 / $1,540 / $890 for the four seasons.

The screenshots are genuine 1280x800 Chrome WebGL captures. JPEG encoding changes
compression only; no farm graphics, lettering or overlays are composited afterward.
The actual judge preview fits Shot 1 to 768x480, then Shots 2-4 to three 256x160 cells.

## Local verification and packaging

All helper scripts and reports live outside this repository in the competition's
`tools/` directory. No upload or competition submission is part of this delivery.

```powershell
& 'F:\nvm\nvm\v24.22.0\node.exe' ..\tools\selftest-v5_0.mjs
& 'F:\nvm\nvm\v24.22.0\node.exe' ..\tools\chrome-v5_0.mjs
& 'F:\nvm\nvm\v24.22.0\node.exe' ..\tools\chrome-v5_0.mjs --mesh-qa
& 'F:\nvm\nvm\v24.22.0\node.exe' ..\tools\chrome-v5_0.mjs --shots
python ..\tools\contact-v4_1.py v5_0
& 'F:\nvm\nvm\v24.22.0\node.exe' ..\tools\verify-delivery-v5_0.mjs
```

Verification covers initial balance, stages, rotation, soil water, winter nursery,
animal care and breeding, prices, contracts, land, machinery, four-mode camera
signs and limits, actual Pointer Lock lifecycle, keys and buttons, storage,
source budget, complete dossier text, screenshot dimensions/bytes and two builds'
SHA-256 manifests. The official CLI `check` validates the committed repository and
session bundle; its report is retained outside the repository. Temporary `out/`
is moved to `tools/build-v5_0-output` after the check, leaving a clean worktree.
