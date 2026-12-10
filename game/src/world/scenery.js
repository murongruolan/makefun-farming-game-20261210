import * as THREE from '../../vendor/three.module.min.js';
import { box, cylinder, material, beamBetween, meshAt, groupAt } from './sky.js';
import { SITES } from '../core/catalog.js';

export function createValleyScenery(scene, state, terrain) {
  const root = groupAt(scene, 0, 0, 0);
  const leaves = [], hills = material(0x87a758), cloudMat = material(0xfff6e4);
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2;
    meshAt(root, new THREE.IcosahedronGeometry(85 + i % 4 * 16, 1), hills, Math.sin(a) * 550, -4, 110 + Math.cos(a) * 560).scale.set(1.6, .45, 1.3);
  }
  for (let i = 0; i < 82; i++) {
    const tree = new THREE.Group(), a = i * 2.4, r = 330 + i % 7 * 16;
    tree.position.set(i < 14 ? -125 + i * 19 : Math.sin(a) * r, 0, i < 14 ? -65 - i % 3 * 12 : Math.cos(a) * r + 120);
    cylinder(tree, .4, 4, 0x80603f, 0, 2, 0, 6);
    const leaf = material(0x678940); leaves.push(leaf);
    if (i >= 14 && i % 3) {
      for (let tier = 0; tier < 3; tier++) {
        meshAt(tree, new THREE.ConeGeometry(3.1 - tier * .6, 4.7, 7), leaf, 0, 4 + tier * 1.6);
      }
    } else {
      meshAt(tree, new THREE.IcosahedronGeometry(3.8, 1), leaf, 0, 5.3);
    }
    root.add(tree);
  }
  const creek = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(-120 + Math.sin(i * .8) * 8, -.15, -150 + i * 45)));
  meshAt(root, new THREE.TubeGeometry(creek, 90, 3.5, 6, false), material(0x42b6c7, { roughness: .22, metalness: .2 })).scale.y = .08;
  const bridge = groupAt(root, -118, .25, 12); bridge.scale.set(1.6, 1, 1.4);
  for (let i = 0; i < 16; i++) box(bridge, .65, .18, 5, 0xa37c4c, -5 + i * .68, .4 + Math.sin(i / 15 * Math.PI) * .45, 0);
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
    box(root, .6, .85, .6, 0x79512c, x, y, z);
    box(root, .48, .6, .64, material(0xffdc84, { emissive: 0xffb946, emissiveIntensity: 2 }), x, y, z);
    const light = new THREE.PointLight(0xffc35d, 0, 18, 2); light.position.set(x, y, z); root.add(light);
    lanterns.push(light);
  }
  const festival = groupAt(root, 0, 0, 0);
  const bulb = new THREE.MeshBasicMaterial({ color: 0xffda86 });
  for (const [x1, z1, x2, z2] of [[-44, -3, 32, -3], [-44, -3, -85, 12], [32, -3, 48, 16]]) {
    let previous;
    for (let i = 0; i <= 28; i++) {
      const t = i / 28, p = [x1 + (x2 - x1) * t, 10 - Math.sin(t * Math.PI) * 3, z1 + (z2 - z1) * t];
      if (previous) beamBetween(festival, previous, p, .055, 0x785b3c);
      previous = p;
      meshAt(festival, new THREE.SphereGeometry(.22, 6, 4), bulb, p[0], p[1] - .2, p[2]);
      if (i % 3 === 0) {
        meshAt(festival, new THREE.ConeGeometry(.5, 1.2, 3), [0xe76a4b, 0xf6cc66, 0x70bca3][i % 9 / 3], p[0] + .8, p[1] - .65, p[2]).rotation.z = Math.PI;
      }
    }
  }
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, 1.2, .035), new THREE.MeshBasicMaterial({ color: 0xe3f2ff, transparent: true, opacity: .6 }), 650);
  const ripples = new THREE.InstancedMesh(new THREE.RingGeometry(.3, .36, 12), new THREE.MeshBasicMaterial({ color: 0xbcdde1, transparent: true, opacity: .35, side: THREE.DoubleSide }), 60);
  root.add(ripples);
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.65, 1), material(0xe6dcc9, { transparent: true, opacity: .3 }), 14);
  root.add(rain, smoke); const dummy = new THREE.Object3D();
  function update(time) {
    const autumn = state.season === 2, winter = state.season === 3;
    terrain.grass.color.setHex(winter ? 0xe3ecfa : autumn ? 0xa99550 : 0x72a84c);
    hills.color.copy(terrain.grass.color);
    leaves.forEach((m, i) => m.color.setHex(winter ? 0xd1e4ef : autumn ? [0xca4932, 0xe8a137, 0xa53c35][i % 3] : state.season === 0 && i < 14 ? [0xffbfd4, 0xffe8df, 0xf7a9c5][i % 3] : [0x648e3e, 0x7c9e47, 0x537947][i % 3]));
    clouds.position.x = Math.sin(time * .008) * 12;
    lanterns.forEach(l => { l.intensity = state.minute >= 1020 || autumn ? 55 : 0; });
    festival.visible = state.season !== 0;
    rain.visible = ['Rain', 'Storm', 'Frost', 'Snow'].includes(state.weather);
    ripples.visible = rain.visible && !winter;
    const actor = state.driving ? state.vehicle : state.player;
    for (let i = 0; i < 650; i++) {
      const fall = ((i * .71 - time * (winter ? 1.8 : 18)) % 36 + 36) % 36;
      dummy.position.set(actor.x + Math.sin(i * 72.8) * 70 + fall * .18, fall, actor.z + Math.cos(i * 34.9) * 65);
      dummy.rotation.set(0, 0, winter ? time * .2 : -.23);
      dummy.scale.set(winter ? 4 : 1, winter ? .1 : 1, winter ? 4 : 1); dummy.updateMatrix(); rain.setMatrixAt(i, dummy.matrix);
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
