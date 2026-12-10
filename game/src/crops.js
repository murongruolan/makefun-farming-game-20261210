import * as THREE from '../vendor/three.module.min.js';
import { material } from './world.js';
import { canPlant, evaporateSoil } from './calendar.js';

export function growCrops(s,c,d) {
  if (d <= 0) return;
  let changed = false;
  for (const cell of s.cells) {
    if (!cell.unlocked) continue;
    const before = cropStage(cell), wet = cell.moisture > .45;
    if (cell.crop && cell.growth < 1) {
      const crop = c.crops[cell.crop];
      const climate = s.season === 3 ? (cell.greenhouse ? .8 : crop.season.includes(3) ? .55 : .08) : crop.season.includes(s.season) ? 1 : .35;
      cell.growth = Math.min(1, cell.growth + d / crop.days * (cell.moisture > .05 ? 1 : .12) * (cell.fertility ? 1.5 : 1) * climate);
    } else if (!cell.crop) {
      cell.fallow += d;
      cell.nitrogen = Math.min(1, cell.nitrogen + d * .16);
    }
    evaporateSoil(s, cell, d);
    changed ||= before !== cropStage(cell) || wet !== (cell.moisture > .45);
  }
  if (changed) s.revision++;
}

export function createCropCatalog() {
  const rows = [
    ['wheat', 'Wheat', 2, 2, 24, 3, [0, 1, 2]],
    ['turnip', 'Turnip', 2, 3, 22, 2, [0, 2, 3]],
    ['pea', 'Pea', 2, 3, 26, 2, [0, 1]],
    ['potato', 'Potato', 3, 4, 52, 4, [0, 2]],
    ['corn', 'Corn', 3, 4, 60, 4, [0, 1]],
    ['tomato', 'Tomato', 3, 5, 66, 3, [0, 1]],
    ['strawberry', 'Strawberry', 3, 6, 69, 3, [0, 1]],
    ['blueberry', 'Blueberry', 3, 6, 74, 2, [0, 1]],
    ['sunflower', 'Sunflower', 4, 8, 117, 3, [1, 2]],
    ['melon', 'Melon', 4, 8, 126, 3, [1]],
    ['pumpkin', 'Pumpkin', 4, 7, 120, 3, [1, 2]],
    ['cabbage', 'Cabbage', 3, 5, 64, 4, [0, 2]],
    ['carrot', 'Carrot', 2, 3, 28, 2, [0, 2]],
    ['grape', 'Grape', 4, 9, 132, 4, [1, 2]],
    ['saffron', 'Saffron', 5, 12, 210, 3, [0, 2]],
    ['kale', 'Winter Kale', 3, 6, 78, 3, [2, 3]],
  ];
  return Object.fromEntries(rows.map(([key, name, days, seed, value, yieldCount, season]) =>
    [key, { name, days, seed, value, yield: yieldCount, price: value / yieldCount, season }]));
}

export const FIELD = { cols: 12, rows: 16, pitch: 4.6, width: 56, depth: 78 };
export const SITES = {
  barn: { x: -31, z: -12 }, silo: { x: -7, z: -18 },
  coop: { x: 38, z: -12 }, pen: { x: -67, z: -5 }, fuel: { x: 54, z: 8 },
};
export function acreCenter(acre) {
  return { x: (acre % 3 - 1) * 66, z: 60 + Math.floor(acre / 3) * 88 };
}
export function fieldBounds(acre) {
  const { x, z } = acreCenter(acre);
  return { minX: x - 28, maxX: x + 28, minZ: z - 39, maxZ: z + 39 };
}
export function cropStage(cell) { return !cell.crop ? 0 : cell.growth >= 1 ? 3 : cell.growth >= .4 ? 2 : 1; }
export function cropYield(cell, crop) {
  return Math.round(crop.yield * (cell.fertility ? 1.5 : 1) * (cell.rotationBonus || 1));
}
export function rotationBonus(cell, crop) {
  const family = key => ['wheat', 'corn'].includes(key) ? 'grain' : ['pea', 'turnip', 'carrot'].includes(key) ? 'root' : key;
  return cell.nitrogen >= .3 && (cell.fallow >= 1 || (cell.lastCrop && family(cell.lastCrop) !== family(crop))) ? 1.25 : 1;
}
export function applyFarmTool(state, catalog, cell, tool = state.tool) {
  const fail = reason => ({ ok: false, reason });
  if (!cell?.unlocked) return fail('Aim at an owned soil tile');
  let text, extra = {};
  if (tool === 0) {
    if (cell.crop) return fail('Harvest before tilling');
    cell.tilled = true; text = 'LOAM PREPARED';
  } else if (tool === 1) {
    const crop = state.selectedCrop;
    if (cell.crop || !cell.tilled) return fail('Prepare an empty row first');
    if (!state.seeds[crop]) return fail('Buy seeds at the co-op');
    if (!canPlant(state, catalog, cell, crop)) return fail('Out of season / greenhouse needed');
    state.seeds[crop]--; cell.rotationBonus = rotationBonus(cell, crop);
    cell.crop = crop; cell.growth = .01;
    text = cell.rotationBonus > 1 ? 'SOWN / ROTATION +25%' : 'SEEDS SOWN';
  } else if (tool === 2) {
    if (cell.moisture >= .99) return fail('Already watered');
    cell.moisture = 1; text = 'IRRIGATED / 1 PLOT';
  } else if (tool === 3) {
    if (cell.fertility) return fail('Already nourished');
    if (!state.inventory.fertilizer) return fail('Fertilizer needed');
    state.inventory.fertilizer--; cell.fertility = 1; cell.nitrogen = 1;
    text = 'NOURISHED / +50% GROWTH & YIELD';
  } else if (tool === 4) {
    if (!cell.crop || cell.growth < 1) return fail('Not ripe yet');
    const crop = catalog.crops[cell.crop], amount = cropYield(cell, crop);
    const capacity = catalog.storage + (state.upgrades?.silo ? 2400 : 0);
    if (Object.values(state.inventory).reduce((a, b) => a + b, 0) + amount > capacity) return fail('Granary full');
    state.inventory[cell.crop] += amount;
    state.daily.harvested += amount; state.lifetime.harvested += amount;
    extra = { amount, crop: cell.crop, value: amount * crop.price };
    cell.lastCrop = cell.crop; cell.harvests++; cell.nitrogen = Math.max(0, cell.nitrogen - .22);
    cell.crop = null; cell.growth = 0; cell.fertility = 0; cell.fallow = 0; cell.tilled = false;
    text = 'HARVEST +' + amount + ' BU';
  } else return fail('Aim at an animal or machine');
  state.revision++;
  return { ok: true, text, x: cell.x, z: cell.z, ...extra };
}
export function aimedCluster(state, cell) {
  if (!cell?.unlocked) return [];
  const row = Math.min(cell.row, 14), col = Math.min(cell.col, 10);
  const first = cell.acre * 192 + row * 12 + col;
  return [first, first + 1, first + 12, first + 13].map(i => state.cells[i]);
}
export function applyHandTool(state, catalog, cell) {
  const results = aimedCluster(state, cell).map(c => applyFarmTool(state, catalog, c));
  const done = results.filter(r => r.ok), amount = done.reduce((n, r) => n + (r.amount || 0), 0);
  if (!done.length) return results[0] || { ok: false, reason: 'Aim at an owned soil tile' };
  const text = amount ? 'HARVEST +' + amount + ' BU' : ['TILLED', 'SOWN', 'IRRIGATED', 'NOURISHED'][state.tool] + ' / ' + done.length + ' PLOTS';
  return { ok: true, text, amount, count: done.length, x: cell.x, z: cell.z, plots: done };
}
export function nearestCell(state, x, z, radius = FIELD.pitch * .72) {
  let best = null, distance = radius;
  for (const cell of state.cells) {
    const d = Math.hypot(cell.x - x, cell.z - z);
    if (cell.unlocked && d < distance) { best = cell; distance = d; }
  }
  return best;
}

export function createCropGeometryLibrary(scene, state) {
  const root = new THREE.Group(), batches = new Map(), dummy = new THREE.Object3D(), wind = { value: 0 };
  let cell;
  scene.add(root);
  const leaf = new THREE.SphereGeometry(1, 4, 2), fruit = new THREE.IcosahedronGeometry(1);
  const stem = new THREE.CylinderGeometry(.045, .06, 1, 4);
  const types = [
    ['stem', stem, 0x638f35, 24], ['goldStem', stem, 0xdb9f25, 20],
    ['leaf', leaf, 0x4e9138, 40], ['sprout', leaf, 0x9ed945, 40],
    ['ear', fruit, 0xffcf4c, 60], ['flower', fruit, 0xffe1a2, 24],
    ['pumpkin', new THREE.SphereGeometry(1, 8, 4), 0xf18a24, 6],
    ['rib', leaf, 0xe4721c, 36], ['berry', fruit, 0xe84738, 18],
    ['turnip', fruit, 0xead3ed, 6], ['nutrient', fruit, 0xffda70, 19],
    ['potato', fruit, 0xb88750, 18], ['violet', leaf, 0x9c4edc, 36],
    ['disc', new THREE.CylinderGeometry(1, 1, .2, 12), 0xffd331, 6],
    ['heart', fruit, 0x51301d, 6], ['stigma', stem, 0xff7c31, 18],
    ['pea', fruit, 0xb4df53, 18], ['tomato', fruit, 0xff5035, 18],
    ['blueberry', fruit, 0x6266c9, 24], ['melon', fruit, 0xc1d54b, 6],
    ['stripe', leaf, 0x648c3b, 36], ['cabbage', leaf, 0x9bbb59, 24],
    ['carrot', new THREE.ConeGeometry(1, 1, 5), 0xf5a02d, 6],
    ['grape', fruit, 0x7842a8, 36], ['kale', leaf, 0x327d68, 30],
  ];
  for (const [name, geometry, color, perCell] of types) {
    const mesh = new THREE.InstancedMesh(geometry, material(color), state.cells.length * perCell);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.material.onBeforeCompile = shader => {
      shader.uniforms.farmWindTime = wind;
      shader.vertexShader = 'uniform float farmWindTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float phase = instanceMatrix[3].x * .4 + instanceMatrix[3].z * .21;
        transformed.x += sin(farmWindTime * 1.9 + phase) * .04 * max(position.y, 0.0);
      `);
    };
    mesh.material.customProgramCacheKey = () => 'crop-wind-60';
    batches.set(name, mesh); root.add(mesh);
  }
  function put(name, x, y, z, sx, sy, sz, angle = 0, tilt = 0) {
    const mesh = batches.get(name);
    if (mesh.count === mesh.instanceMatrix.count) throw Error('Crop capacity: ' + name);
    dummy.position.set(cell.x + x, y + .2, cell.z + z);
    dummy.scale.set(sx, sy, sz); dummy.rotation.set(tilt, angle, 0); dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count++, dummy.matrix);
  }
  function wheat(stage) {
    const ripe = stage === 3, h = stage === 1 ? .35 : ripe ? 2 : 1.2;
    for (let i = 0; i < 20; i++) {
      const x = (i % 4 - 1.5) * 1.05, z = (Math.floor(i / 4) - 2) * .88;
      put(ripe ? 'goldStem' : 'stem', x, h / 2, z, 1.3, h, 1.3);
      if (stage === 1) put('sprout', x, .25, z, .28, .35, .12, i, .5);
      else {
        put(ripe ? 'ear' : 'sprout', x, h, z, .25, .43, .23, i);
        for (const side of [-1, 1]) put(ripe ? 'ear' : 'leaf', x + side * .2, h * .7, z, .16, .45, .14, i, side * .6);
      }
    }
  }
  function tallCrop(stage) {
    const corn = cell.crop === 'corn', sunflower = cell.crop === 'sunflower';
    const h = stage === 1 ? .4 : corn ? (stage === 3 ? 3.3 : 2.7) : sunflower ? 2.8 : .7;
    for (let i = 0; i < 6; i++) {
      const x = (i % 2 - .5) * 2, z = (Math.floor(i / 2) - 1) * 1.4;
      put('stem', x, h / 2, z, 2, h, 2);
      for (let j = 0; j < (corn ? 5 : 2); j++) {
        const side = j % 2 ? -1 : 1;
        put(stage === 1 ? 'sprout' : 'leaf', x + side * .35, .25 + j * h * .16, z, stage === 1 ? .4 : .95, .16, .38, j * 1.6, side * .4);
      }
      if (stage < 2) continue;
      if (corn) {
        put('ear', x + .3, h * .7, z, .3, .6, .28, 0, -.2);
        for (let j = 0; j < 4; j++) put('flower', x + (j - 1.5) * .13, h + j % 2 * .14, z, .13, .24, .13);
      } else if (sunflower) {
        const size = stage === 3 ? .75 : .4;
        put('disc', x, h, z, size, 1, size, 0, Math.PI / 2);
        put('heart', x, h, z + .14, .3, .3, .15);
      } else {
        for (let j = 0; j < 6; j++) {
          const a = j * Math.PI / 3;
          put('violet', x + Math.sin(a) * .28, h, z + Math.cos(a) * .28, .22, .42, .22, a, .3);
        }
        for (let j = 0; j < 3; j++) put('stigma', x + (j - 1) * .12, h + .3, z, 1, .4, 1);
      }
    }
  }
  function orchard(stage) {
    const key = cell.crop, bush = ['pea', 'tomato', 'blueberry', 'grape'].includes(key);
    for (let i = 0; i < 6; i++) {
      const x = (i % 2 - .5) * 2, z = (Math.floor(i / 2) - 1) * 1.4;
      const h = bush ? 1.2 : .15, scale = stage === 1 ? .4 : 1.1;
      put(stage === 1 ? 'sprout' : key === 'kale' ? 'kale' : 'leaf', x, stage === 1 ? .15 : h, z, scale, bush ? .65 : .28, scale, i);
      if (bush && stage > 1) put('stem', x, .65, z, 2, 1.3, 2);
      if (stage === 2) put('flower', x, h + .4, z, .2, .15, .2);
      if (stage !== 3) continue;
      const type = key === 'strawberry' ? 'berry' : key;
      const size = ['pumpkin', 'melon', 'cabbage'].includes(type) ? .94 : .48;
      put(type, x, h + size * .7, z, size, size * .85, size, 0, type === 'carrot' ? Math.PI : 0);
      put('stem', x, h + size * 1.4, z, 1.8, .3, 1.8);
      if (['pumpkin', 'melon'].includes(type)) for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3;
        put(type === 'pumpkin' ? 'rib' : 'stripe', x + Math.sin(a) * .5, .7, z + Math.cos(a) * .5, .25, .61, .25);
      }
      if (['berry', 'tomato', 'blueberry', 'grape', 'pea'].includes(type)) {
        for (let j = 0; j < (type === 'grape' ? 5 : 2); j++) {
          put(type, x + Math.sin(j * 2.4) * .48, h + .15 + j * .1, z + Math.cos(j * 2.4) * .48, .3, .34, .3);
        }
      }
      if (type === 'cabbage' || type === 'kale') for (let j = 0; j < 3; j++) {
        put(type, x + Math.sin(j * 2.1) * .4, .65 + j * .12, z + Math.cos(j * 2.1) * .4, .6, .5, .35, j * 2.1);
      }
    }
  }
  function sync() {
    batches.forEach(mesh => { mesh.count = 0; });
    for (cell of state.cells) {
      if (!cell.unlocked || !cell.crop) continue;
      const stage = cropStage(cell);
      if (cell.crop === 'wheat') wheat(stage);
      else if (['corn', 'sunflower', 'saffron'].includes(cell.crop)) tallCrop(stage);
      else orchard(stage);
      if (cell.fertility) put('nutrient', 1.9, .3, -1.9, .08, .08, .08);
    }
    batches.forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; });
  }
  sync();
  return { root, batches, sync, update(time) { wind.value = time; } };
}
