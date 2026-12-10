import * as THREE from '../vendor/three.module.min.js';
import { acreCenter, FIELD, SITES, aimedCluster } from './crops.js';
import { randomUnit } from './market.js';

export function buildWorld(g) {
  const renderer = new THREE.WebGLRenderer({ canvas: g, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .98;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .08, 1600);
  scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0x8dbfe8, 420, 1100);
  const ambient = new THREE.HemisphereLight(0xe1f1ff, 0x9c864c, 2), sun = new THREE.DirectionalLight(0xfff0cc, 3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 115, bottom: -80, near: 1, far: 240 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  const fill = new THREE.DirectionalLight(0xe9f5ff, .6); fill.position.set(40, 35, -60);
  scene.add(ambient, sun, fill, camera);
  const shader = new THREE.ShaderMaterial({
    uniforms: { zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 direction; void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 zenith; uniform vec3 horizon; varying vec3 direction;
      void main() { float blend = smoothstep(0.0, 0.35, max(normalize(direction).y, 0.0));
        gl_FragColor = vec4(mix(horizon, zenith, blend), 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 12), shader);
  sky.renderOrder = -1000; sky.frustumCulled = false; scene.add(sky);
  const resize = () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  };
  addEventListener('resize', resize);
  return { renderer, scene, camera, sun, ambient, sky, resize };
}

export function updateSky(world, state) {
  const { sky, scene, camera, sun, ambient } = world;
  const dusk = state.minute >= 1020 || state.weather === 'Golden Dusk', storm = ['Rain', 'Storm', 'Overcast'].includes(state.weather);
  const night = dusk && state.season === 3;
  const zenith = night ? 0x152e62 : dusk ? 0x886799 : storm ? 0x56748e : [0x2588d7, 0x187fce, 0x356da9, 0x80b3d4][state.season];
  const horizon = night ? 0x304b7b : dusk ? 0xffbc72 : storm ? 0xadb9c4 : 0x8dc1e7;
  sky.position.copy(camera.position); sky.material.uniforms.zenith.value.setHex(zenith); sky.material.uniforms.horizon.value.setHex(horizon);
  scene.background.setHex(zenith); scene.fog.color.setHex(horizon);
  sun.color.setHex(night ? 0xadcaff : dusk ? 0xffcc88 : 0xfff0cc);
  sun.intensity = night ? .45 : storm ? 1.35 : dusk ? 2.5 : 3; ambient.intensity = night ? .7 : dusk ? 1.35 : 2;
  const actor = state.driving ? state.vehicle : state.player;
  sun.position.set(actor.x - 65, dusk ? 32 : 85, actor.z + 35);
  sun.target.position.set(actor.x, 0, actor.z); sun.target.updateMatrixWorld();
}
export function material(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: .86, metalness: .02, ...extra }); }
export function groupAt(parent, x, y, z) {
  const group = new THREE.Group(); group.position.set(x, y, z); parent.add(group); return group;
}
function meshAt(parent, geometry, color, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, typeof color === 'number' ? material(color) : color);
  mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
export function box(parent, width, height, depth, color, x = 0, y = 0, z = 0) {
  return meshAt(parent, new THREE.BoxGeometry(width, height, depth), color, x, y, z);
}
export function cylinder(parent, radius, height, color, x = 0, y = 0, z = 0, segments = 12) {
  return meshAt(parent, new THREE.CylinderGeometry(radius, radius, height, segments), color, x, y, z);
}
export function beamBetween(parent, start, end, width, color) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end), middle = a.clone().add(b).multiplyScalar(.5);
  const mesh = box(parent, width, a.distanceTo(b), width, color, middle.x, middle.y, middle.z);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); return mesh;
}
export function label(parent, text, x, y, z, width = 5) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 96;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#66432c'; ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#e9c67c'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 502, 86);
  ctx.fillStyle = '#fff6df'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 32px Georgia'; ctx.fillText(text, 256, 50, 475);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  return meshAt(parent, new THREE.PlaneGeometry(width, width * 96 / 512), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }), x, y, z);
}
export function batchBoxes(root) {
  const groups = new Map();
  for (const child of [...root.children]) {
    if (child.isInstancedMesh) continue;
    if (child.geometry?.type !== 'BoxGeometry') { batchBoxes(child); continue; }
    const m = child.material, key = [m.color.getHex(), m.opacity, m.emissive.getHex(), m.roughness, m.metalness].join('/');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(child);
  }
  const matrix = new THREE.Matrix4();
  for (const boxes of groups.values()) {
    if (boxes.length < 3) continue;
    const batch = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxes[0].material, boxes.length);
    batch.castShadow = batch.receiveShadow = true;
    boxes.forEach((box, i) => {
      const p = box.geometry.parameters; box.updateMatrix(); matrix.makeScale(p.width, p.height, p.depth).premultiply(box.matrix);
      batch.setMatrixAt(i, matrix); root.remove(box); box.geometry.dispose();
    });
    root.add(batch);
  }
}
export function buildFields(scene, state) {
  const root = new THREE.Group(); scene.add(root);
  const grass = material(0x8faf54), soil = material(0x67422a), paths = material(0xcfbb83), fields = [];
  box(root, 1800, 2, 1800, grass, 0, -1.2, 0);
  for (let row = 0; row < 4; row++) box(root, 230, .07, 10, paths, 0, .025, 16 + row * 88);
  for (let col = 0; col < 4; col++) box(root, 10, .07, 318, paths, -99 + col * 66, .025, 126);
  for (let acre = 0; acre < 9; acre++) {
    const group = new THREE.Group(), { x, z } = acreCenter(acre); root.add(group); fields.push(group);
    box(group, 56, .2, 78, soil, x, .04, z);
    for (const side of [-1, 1]) {
      box(group, .5, .22, 78, 0xb59a63, x + side * 28.3, .1, z);
      box(group, .65, .05, 78, material(0x73b4be, { roughness: .25 }), x + side * 29, .04, z);
    }
    for (let row = 0; row < 16; row++) box(group, 55, .13, .2, 0x9a7245, x, .17, z - 36.8 + row * 4.6);
    label(group, 'ACRE ' + (acre + 1), x, .9, z + 39, 4.2);
  }
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, .08, 4.4), material(0xffffff, { roughness: .65 }), state.cells.length);
  tiles.receiveShadow = true; root.add(tiles);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  function sync() {
    tiles.material.roughness = ['Rain', 'Storm'].includes(state.weather) ? .18 : .65;
    fields.forEach((f, i) => { f.visible = i < state.acres; });
    for (const cell of state.cells) {
      dummy.position.set(cell.x, cell.unlocked ? .18 : -8, cell.z); dummy.updateMatrix(); tiles.setMatrixAt(cell.id, dummy.matrix);
      color.setHex(cell.moisture > .45 ? 0x493325 : 0x795032);
      if (cell.fertility) color.lerp(new THREE.Color(0xa78c3f), .25);
      tiles.setColorAt(cell.id, color);
    }
    tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true;
  }
  batchBoxes(root); sync(); return { root, grass, fields, sync };
}
function fence(parent, x1, z1, x2, z2) {
  const count = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 2.6);
  for (let i = 0; i <= count; i++) box(parent, .19, 1.5, .19, 0xf2ddb1, x1 + (x2 - x1) * i / count, .75, z1 + (z2 - z1) * i / count);
  for (const y of [.55, 1.13]) beamBetween(parent, [x1, y, z1], [x2, y, z2], .14, 0xd0ba88);
}
export function buildBarn(scene, state) {
  const root = groupAt(scene, 0, 0, 0), roof = material(0x554b3c); root.scale.set(1.9, 1.3, 1.9);
  const barn = groupAt(root, SITES.barn.x / 1.9, 0, SITES.barn.z / 1.9);
  box(barn, 12, 5.8, 9, 0xa34332, 0, 2.9, 0);
  const gable = new THREE.Shape().moveTo(-6.6, 0).lineTo(0, 3.2).lineTo(6.6, 0).closePath();
  meshAt(barn, new THREE.ShapeGeometry(gable), material(0xa34332, { side: THREE.DoubleSide }), 0, 5.8, 4.52);
  for (let i = 0; i < 19; i++) box(barn, .055, 5.5, .06, 0xcf6950, -5.7 + i * .64, 2.9, 4.53);
  for (const side of [-1, 1]) {
    box(barn, 7.4, .25, 9.8, roof, side * 3.3, 7.4, 0).rotation.z = -side * .45;
    box(barn, .28, 6.1, 9.3, 0xffedcd, side * 5.9, 3.05, 0);
    box(barn, 2.7, 4.2, .22, 0x723a2c, side * 1.45, 2.15, 4.7);
    beamBetween(barn, [side * .12, .2, 4.85], [side * 2.75, 4.1, 4.85], .13, 0xffe8bf);
  }
  box(barn, 12, .25, .3, 0xffedcd, 0, 5.6, 4.6); label(barn, 'HORIZON BARN', 0, 5.05, 4.87, 5.6);
  const glow = material(0xffd58a, { emissive: 0xffae36, emissiveIntensity: 1.8 });
  for (const x of [-4.2, 4.2]) {
    box(barn, 1.4, 1.6, .15, glow, x, 3.5, 4.65); box(barn, .08, 1.7, .18, 0xffedcd, x, 3.5, 4.77);
  }
  const silo = groupAt(root, SITES.silo.x / 1.9, 0, SITES.silo.z / 1.9);
  cylinder(silo, 2.7, 9.8, 0xb3bcac, 0, 4.9, 0, 24);
  for (let i = 0; i < 12; i++) meshAt(silo, new THREE.TorusGeometry(2.72, .035, 4, 24), 0x7f8b83, 0, .5 + i * .78).rotation.x = Math.PI / 2;
  const cap = meshAt(silo, new THREE.ConeGeometry(2.95, 2, 24), 0xe5d6a9, 0, 10.7); label(silo, 'GRAIN SILO', 0, 4, 2.8, 3.8);
  const tower = groupAt(root, -44, 0, -15);
  for (const side of [-1, 1]) {
    beamBetween(tower, [side * 1.8, 0, 0], [side * .4, 10, 0], .22, 0xa69672);
    beamBetween(tower, [0, 0, side * 1.8], [0, 10, side * .4], .22, 0xa69672);
  }
  const windmill = groupAt(tower, 0, 9.4, 1);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    box(windmill, .6, 3.1, .12, 0xf1e5c7, Math.sin(a) * 1.8, Math.cos(a) * 1.8).rotation.z = -a;
  }
  const well = groupAt(root, 5, 0, 3);
  meshAt(well, new THREE.TorusGeometry(1.1, .35, 4, 12), 0xa39e88, 0, .8).rotation.x = Math.PI / 2;
  cylinder(well, .85, .05, 0x6da4ac, 0, .3);
  for (const x of [-1.3, 1.3]) box(well, .18, 3.2, .18, 0x815d3d, x, 1.6);
  box(well, 3.6, .2, 2.6, 0xa34e36, 0, 3.35);
  const nursery = buildNursery(root, glow), px = SITES.pen.x / 1.9, pz = SITES.pen.z / 1.9;
  for (const side of [-1, 1]) {
    fence(root, px - 7, pz + side * 6, px + 7, pz + side * 6);
    fence(root, px + side * 7, pz - 6, px + side * 7, pz + 6); fence(root, side * 57, 13, side * 57, 150);
  }
  fence(root, -57, -25, 57, -25);
  const rails = [];
  root.traverse(o => { if (o.geometry?.parameters.width < .2) rails.push(o.material); }); batchBoxes(root);
  return { root, windmill, nursery, update(time) {
    windmill.rotation.z = -time * .38;
    const winter = state.season === 3;
    roof.color.setHex(winter ? 0xf0f5ff : 0x554b3c); cap.material.color.setHex(winter ? 0xf0f5ff : 0xe5d6a9);
    rails.forEach(m => m.color.setHex(winter ? 0xf0f5ff : 0xf2ddb1)); glow.emissiveIntensity = state.minute >= 1020 || winter ? 2.4 : .5;
  } };
}
function buildNursery(parent, glow) {
  const root = groupAt(parent, -4, 0, -1), glass = material(0x9edbce, { transparent: true, opacity: .16, roughness: .15, depthWrite: false });
  box(root, 9, 4, 6, glass, 0, 2.1); box(root, 9.4, .15, 6.4, glass, 0, 4.15);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) box(root, .1, 4.3, .1, 0xe1dbb7, -4.5 + i * 2.25, 2.15, side * 3);
    box(root, 9, .1, .1, glow, 0, 4.2, side * 3); box(root, 8, .4, 1.5, 0x73563a, 0, .4, side * 1.6);
    for (let i = 0; i < 12; i++) {
      cylinder(root, .35, .9, 0x45944d, -3.6 + i * .65, 1, side * 1.6, 5);
      cylinder(root, .22, .3, 0xe9493b, -3.6 + i * .65, 1.4, side * 1.6, 6);
    }
  }
  const light = new THREE.PointLight(0xffb947, 80, 23, 2); light.position.set(0, 3, 0); root.add(light);
  label(root, 'WINTER GREENHOUSE', 0, 3.6, 3.1, 7); return root;
}
export function buildCoop(scene, state, farmerFactory) {
  const root = groupAt(scene, SITES.coop.x, 0, SITES.coop.z); root.scale.setScalar(1.3);
  box(root, 11, 4.7, 7.6, 0xe9d6a4, 0, 2.35, 0);
  const roof = box(root, 11.9, .4, 8.3, 0x53694f, 0, 4.9);
  box(root, 12.2, .15, 4.2, 0x9c583b, 0, 3.15, 5.2);
  for (const side of [-1, 1]) {
    box(root, .19, 3.2, .19, 0x7d6541, side * 5.3, 1.6, 6.7);
    box(root, 2.6, 1.7, .12, material(0xffd38b, { emissive: 0xffb84b, emissiveIntensity: 1.5 }), side * 3.3, 2.1, 3.86);
    box(root, .12, 1.85, .16, 0xf8e6b7, side * 3.3, 2.1, 3.98); box(root, 2.8, .12, .16, 0xf8e6b7, side * 3.3, 2.1, 3.98);
  }
  box(root, 1.8, 2.7, .12, 0x485d4c, 0, 1.35, 3.9); cylinder(root, .07, .16, 0xddb255, .58, 1.3, 4.05).rotation.x = Math.PI / 2;
  label(root, 'COUNTRY CO-OP', 0, 4.12, 3.94, 8.4); box(root, 12, .22, 3.4, 0xa98d5c, 0, .1, 5.3);
  const npc = farmerFactory({ shirt: 0x6d9984, hat: 0xe6c47d }); npc.position.set(2.6, .25, 7.8); npc.rotation.y = .1; root.add(npc);
  return { root, npc, update(time) {
    roof.material.color.setHex(state.season === 3 ? 0xf0f5ff : 0x53694f);
    npc.userData.rightArm.rotation.x = Math.sin(time * 1.5) * .25; npc.userData.head.rotation.y = Math.sin(time * .4) * .15;
  } };
}
export function buildValley(scene, state, terrain) {
  const root = groupAt(scene, 0, 0, 0), leaves = [], hills = material(0x87a758), cloudMat = material(0xfff6e4);
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2;
    meshAt(root, new THREE.IcosahedronGeometry(85 + i % 4 * 16, 1), hills, Math.sin(a) * 550, -4, 110 + Math.cos(a) * 560).scale.set(1.6, .45, 1.3);
  }
  for (let i = 0; i < 82; i++) {
    const tree = new THREE.Group(), a = i * 2.4, r = 330 + i % 7 * 16;
    tree.position.set(i < 14 ? -125 + i * 19 : Math.sin(a) * r, 0, i < 14 ? -65 - i % 3 * 12 : Math.cos(a) * r + 120);
    cylinder(tree, .4, 4, 0x80603f, 0, 2, 0, 6);
    const leaf = material(0x678940); leaves.push(leaf);
    if (i >= 14 && i % 3) for (let tier = 0; tier < 3; tier++) meshAt(tree, new THREE.ConeGeometry(3.1 - tier * .6, 4.7, 7), leaf, 0, 4 + tier * 1.6);
    else meshAt(tree, new THREE.IcosahedronGeometry(3.8, 1), leaf, 0, 5.3);
    root.add(tree);
  }
  const creek = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(-120 + Math.sin(i * .8) * 8, -.15, -150 + i * 45)));
  meshAt(root, new THREE.TubeGeometry(creek, 90, 3.5, 6, false), material(0x42b6c7, { roughness: .22, metalness: .2 })).scale.y = .08;
  const bridge = groupAt(root, -118, .25, 12); bridge.scale.set(1.6, 1, 1.4);
  for (let i = 0; i < 16; i++) box(bridge, .65, .18, 5, 0xa37c4c, -5 + i * .68, .4 + Math.sin(i / 15 * Math.PI) * .45);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) box(bridge, .25, 2.2, .25, 0x765337, end * 5.1, 1, side * 2.3);
    beamBetween(bridge, [-5.1, 1.8, side * 2.3], [5.1, 1.8, side * 2.3], .15, 0xc8a66e);
  }
  const clouds = groupAt(root, 0, 0, 0);
  for (let i = 0; i < 14; i++) for (let puff = 0; puff < 4; puff++) {
    meshAt(clouds, new THREE.IcosahedronGeometry(4 + puff % 2, 1), cloudMat, -330 + i * 54 + puff * 8, 70 + i % 3 * 12, i < 7 ? -290 - i % 4 * 40 : 40 + i % 3 * 80).scale.set(2.4, 1.1, 1.8);
  }
  const lanterns = [];
  for (const [x, y, z] of [[-40, 5, -3], [-22, 5, -3], [31, 4, -3], [45, 4, -3], [-126, 2.9, 15], [-110, 2.9, 15]]) {
    box(root, .6, .85, .6, 0x79512c, x, y, z); box(root, .48, .6, .64, material(0xffdc84, { emissive: 0xffb946, emissiveIntensity: 2 }), x, y, z);
    const light = new THREE.PointLight(0xffc35d, 0, 18, 2); light.position.set(x, y, z); root.add(light); lanterns.push(light);
  }
  const festival = groupAt(root, 0, 0, 0), bulb = new THREE.MeshBasicMaterial({ color: 0xffda86 });
  for (const [x1, z1, x2, z2] of [[-44, -3, 32, -3], [-44, -3, -85, 12], [32, -3, 48, 16]]) {
    let previous;
    for (let i = 0; i <= 28; i++) {
      const t = i / 28, p = [x1 + (x2 - x1) * t, 10 - Math.sin(t * Math.PI) * 3, z1 + (z2 - z1) * t];
      if (previous) beamBetween(festival, previous, p, .055, 0x785b3c);
      previous = p; meshAt(festival, new THREE.SphereGeometry(.22, 6, 4), bulb, p[0], p[1] - .2, p[2]);
      if (i % 3 === 0) meshAt(festival, new THREE.ConeGeometry(.5, 1.2, 3), [0xe76a4b, 0xf6cc66, 0x70bca3][i % 9 / 3], p[0] + .8, p[1] - .65, p[2]).rotation.z = Math.PI;
    }
  }
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, 1.2, .035), new THREE.MeshBasicMaterial({ color: 0xe3f2ff, transparent: true, opacity: .6 }), 650);
  const ripples = new THREE.InstancedMesh(new THREE.RingGeometry(.3, .36, 12), new THREE.MeshBasicMaterial({ color: 0xbcdde1, transparent: true, opacity: .35, side: THREE.DoubleSide }), 60);
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.65, 1), material(0xe6dcc9, { transparent: true, opacity: .3 }), 14);
  root.add(rain, smoke, ripples); const dummy = new THREE.Object3D();
  function update(time) {
    const autumn = state.season === 2, winter = state.season === 3;
    terrain.grass.color.setHex(winter ? 0xe3ecfa : autumn ? 0xa99550 : 0x72a84c); hills.color.copy(terrain.grass.color);
    leaves.forEach((m, i) => m.color.setHex(winter ? 0xd1e4ef : autumn ? [0xca4932, 0xe8a137, 0xa53c35][i % 3] : state.season === 0 && i < 14 ? [0xffbfd4, 0xffe8df, 0xf7a9c5][i % 3] : [0x648e3e, 0x7c9e47, 0x537947][i % 3]));
    clouds.position.x = Math.sin(time * .008) * 12;
    lanterns.forEach(l => { l.intensity = state.minute >= 1020 || autumn ? (state.upgrades.lanterns ? 80 : 55) : 0; });
    festival.visible = state.season !== 0; rain.visible = ['Rain', 'Storm', 'Frost', 'Snow'].includes(state.weather); ripples.visible = rain.visible && !winter;
    const actor = state.driving ? state.vehicle : state.player;
    for (let i = 0; i < 650; i++) {
      const fall = ((i * .71 - time * (winter ? 1.8 : 18)) % 36 + 36) % 36;
      dummy.position.set(actor.x + Math.sin(i * 72.8) * 70 + fall * .18, fall, actor.z + Math.cos(i * 34.9) * 65);
      dummy.rotation.set(0, 0, winter ? time * .2 : -.23); dummy.scale.set(winter ? 4 : 1, winter ? .1 : 1, winter ? 4 : 1);
      dummy.updateMatrix(); rain.setMatrixAt(i, dummy.matrix);
      if (i < 60) {
        dummy.position.y = .28; dummy.rotation.x = -Math.PI / 2;
        dummy.scale.setScalar((time + i * .3) % 1 * 2); dummy.updateMatrix(); ripples.setMatrixAt(i, dummy.matrix);
      }
      dummy.rotation.set(0, 0, 0);
      if (i < 14) {
        const t = (time * .3 + i / 14) % 1;
        dummy.position.set(SITES.barn.x + t * 4, 10 + t * 9, SITES.barn.z); dummy.scale.setScalar(.4 + t * 2); dummy.updateMatrix(); smoke.setMatrixAt(i, dummy.matrix);
      }
    }
    [rain, smoke, ripples].forEach(m => { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; });
  }
  return { root, update, lanterns };
}
export function toolEffects(scene, state) {
  const capacity = 480, particles = [], dummy = new THREE.Object3D();
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.1), new THREE.MeshBasicMaterial({ color: 0xffffff }), capacity);
  mesh.frustumCulled = false; scene.add(mesh);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.78, 2, 48), new THREE.MeshBasicMaterial({ color: 0xffd66c, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .3; scene.add(ring);
  const square = new THREE.Mesh(new THREE.RingGeometry(1.77 * Math.SQRT2, 1.83 * Math.SQRT2, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: 0xffdf77, side: THREE.DoubleSide }));
  square.rotation.x = -Math.PI / 2; scene.add(square);
  const arc = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.32, 48, 1, 0, Math.PI * 1.15), new THREE.MeshBasicMaterial({ color: 0xffdf77, transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false }));
  const aqua = new THREE.Mesh(new THREE.RingGeometry(2.34, 2.42, 48, 1, 0, Math.PI * 1.15), new THREE.MeshBasicMaterial({ color: 0x85f7e5, side: THREE.DoubleSide }));
  arc.add(aqua); scene.add(arc);
  function emit(x, y, z, type = 0, count = 20) {
    for (let i = 0; i < count; i++) {
      if (particles.length === capacity) particles.shift();
      const a = randomUnit(state) * Math.PI * 2, speed = 1 + randomUnit(state) * 3;
      particles.push({ x, y, z, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, vy: 2 + randomUnit(state) * 3,
        life: .6 + randomUnit(state) * .6, color: [0x9c7044, 0xd6bd75, 0x55c8ff, 0xffd85f, 0xf2bc4b][type % 5] });
    }
  }
  function update(delta) {
    const cell = state.cells[state.aim], target = state.aimObject || cell;
    ring.visible = square.visible = Boolean(target && !state.panel);
    if (target) {
      const cluster = cell && !state.driving ? aimedCluster(state, cell) : [], last = cluster[3], first = cluster[0];
      square.position.set(last ? (last.x + first.x) / 2 : target.x, .34, last ? (last.z + first.z) / 2 : target.z);
      square.scale.setScalar(last ? 4.6 / 1.83 : 4.6 / 3.66); ring.position.set(target.x, .32, target.z);
    }
    arc.visible = Boolean(cell && state.player.swing > 0 && !state.driving);
    if (cell) {
      const p = state.player;
      arc.position.set(p.x + Math.sin(p.yaw) * 2, 1.7, p.z - Math.cos(p.yaw) * 2);
      arc.rotation.set(-.65, -p.yaw, p.swing * 2);
    }
    mesh.count = 0;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= delta;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * delta; p.z += p.vz * delta; p.y += p.vy * delta; p.vy -= delta * 8;
      dummy.position.set(p.x, Math.max(.3, p.y), p.z); dummy.scale.setScalar(Math.min(1.6, p.life * 3)); dummy.updateMatrix();
      mesh.setMatrixAt(mesh.count, dummy.matrix); mesh.setColorAt(mesh.count++, new THREE.Color(p.color));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { emit, update, ring, square, arc };
}
