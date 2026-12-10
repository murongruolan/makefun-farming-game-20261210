import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, material, beamBetween } from './sky.js';
import { SITES } from '../core/catalog.js';

export function createValleyScenery(scene, state, terrain) {
  const root = new THREE.Group(); scene.add(root);
  const leaves = [], hills = material(0x87a758), cloudMat = material(0xfff6e4);
  for (let i = 0; i < 28; i++) {
    const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(85 + i % 4 * 16, 1), hills);
    const a = i / 28 * Math.PI * 2;
    hill.position.set(Math.sin(a) * 550, -4, 110 + Math.cos(a) * 560);
    hill.scale.set(1.6, .45, 1.3); root.add(hill);
  }
  for (let i = 0; i < 82; i++) {
    const tree = new THREE.Group(), a = i * 2.4, r = 330 + i % 7 * 16;
    tree.position.set(i < 14 ? -125 + i * 19 : Math.sin(a) * r, 0, i < 14 ? -65 - i % 3 * 12 : Math.cos(a) * r + 120);
    cylinder(tree, .4, 4, 0x80603f, 0, 2, 0, 6);
    const leaf = material(0x678940); leaves.push(leaf);
    if (i % 3) {
      for (let tier = 0; tier < 3; tier++) {
        const crown = new THREE.Mesh(new THREE.ConeGeometry(3.1 - tier * .6, 4.7, 7), leaf);
        crown.position.y = 4 + tier * 1.6; crown.castShadow = true; tree.add(crown);
      }
    } else {
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(3.8, 1), leaf);
      crown.position.y = 5.3; crown.castShadow = true; tree.add(crown);
      for (let fruit = 0; fruit < 6; fruit++) {
        const apple = new THREE.Mesh(new THREE.IcosahedronGeometry(.3), material(0xde5938));
        apple.position.set(Math.sin(fruit * 2) * 2.6, 4.3 + fruit % 2, Math.cos(fruit * 2) * 2.6); tree.add(apple);
      }
    }
    root.add(tree);
  }
  const creek = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(-120 + Math.sin(i * .8) * 8, -.15, -150 + i * 45)));
  const water = new THREE.Mesh(new THREE.TubeGeometry(creek, 90, 3.5, 6, false), material(0x62b7c8, { roughness: .22, metalness: .2 }));
  water.scale.y = .08; root.add(water);
  const bridge = new THREE.Group(); bridge.position.set(-118, .25, 12); bridge.scale.set(1.6, 1, 1.4); root.add(bridge);
  for (let i = 0; i < 16; i++) box(bridge, .65, .18, 5, 0xa37c4c, -5 + i * .68, .4 + Math.sin(i / 15 * Math.PI) * .45, 0);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) box(bridge, .25, 2.2, .25, 0x765337, end * 5.1, 1, side * 2.3);
    beamBetween(bridge, [-5.1, 1.8, side * 2.3], [5.1, 1.8, side * 2.3], .15, 0xc8a66e);
  }
  const clouds = new THREE.Group(); root.add(clouds);
  for (let i = 0; i < 14; i++) for (let puff = 0; puff < 4; puff++) {
    const cloud = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + puff % 2, 1), cloudMat);
    cloud.position.set(-330 + i * 54 + puff * 8, 70 + i % 3 * 12, i < 7 ? -290 - i % 4 * 40 : 40 + i % 3 * 80);
    cloud.scale.set(2.4, 1.1, 1.8); clouds.add(cloud);
  }
  const lanterns = [];
  for (const [x, y, z] of [[-40, 5, -3], [-22, 5, -3], [31, 4, -3], [45, 4, -3], [-126, 2.9, 15], [-110, 2.9, 15]]) {
    box(root, .6, .85, .6, 0x79512c, x, y, z);
    box(root, .48, .6, .64, material(0xffdc84, { emissive: 0xffb946, emissiveIntensity: 2 }), x, y, z);
    const light = new THREE.PointLight(0xffc35d, 0, 18, 2); light.position.set(x, y, z); root.add(light);
    lanterns.push(light);
  }
  const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.15), material(0xf4d67e), 48);
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, .5, .035), material(0xc0e1ed), 400);
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.65, 1), material(0xe6dcc9, { transparent: true, opacity: .3 }), 14);
  root.add(motes, rain, smoke); const dummy = new THREE.Object3D();
  function update(time) {
    const autumn = state.season === 2, winter = state.season === 3;
    terrain.grass.color.setHex(winter ? 0xcad6c0 : autumn ? 0xb2a45b : 0x78a449);
    hills.color.copy(terrain.grass.color);
    leaves.forEach((m, i) => m.color.setHex(winter ? 0x91aba1 : autumn ? [0xc27836, 0xd49c44, 0xa85c36][i % 3] : [0x648e3e, 0x7c9e47, 0x537947][i % 3]));
    clouds.position.x = Math.sin(time * .008) * 12;
    lanterns.forEach(l => { l.intensity = state.minute >= 1020 ? 35 : 0; });
    rain.visible = ['Rain', 'Storm', 'Frost'].includes(state.weather);
    const actor = state.driving ? state.vehicle : state.player;
    for (let i = 0; i < 400; i++) {
      dummy.position.set(actor.x + Math.sin(i * 72.8) * 90, (i * .7 - time * (winter ? 2 : 13)) % 28 + 28, actor.z + Math.cos(i * 34.9) * 80);
      dummy.scale.setScalar(winter ? 1.4 : 1); dummy.updateMatrix(); rain.setMatrixAt(i, dummy.matrix);
      if (i < 48) {
        dummy.position.set(-118 + Math.sin(i * 2 + time) * 8, 1.5 + Math.cos(i + time) * .8, 8 + i * 2.3);
        dummy.scale.set(1, .2 + Math.abs(Math.sin(time * 12 + i)), 1); dummy.updateMatrix(); motes.setMatrixAt(i, dummy.matrix);
      }
      if (i < 14) {
        const t = (time * .3 + i / 14) % 1;
        dummy.position.set(SITES.barn.x + t * 4, 10 + t * 9, SITES.barn.z); dummy.scale.setScalar(.4 + t * 2); dummy.updateMatrix(); smoke.setMatrixAt(i, dummy.matrix);
      }
    }
    [motes, rain, smoke].forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }
  return { root, update, lanterns };
}
