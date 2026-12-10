export function createCropGrowthStageIndicators(scene, state) {
  const root = new THREE.Group();
  root.name = 'Living Soil Indicators';
  scene.add(root);
  const capacity = state.cells.length;
  const glintMaterial = new THREE.MeshBasicMaterial({ color: 0x94bdac, transparent: true, opacity: 0.17, depthWrite: false });
  const glints = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.55, 0.08), glintMaterial, capacity);
  const gold = new THREE.MeshBasicMaterial({ color: 0xffd76e, transparent: true, opacity: 0.75 });
  const nutrients = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.055), gold, capacity * 3);
  const halos = new THREE.InstancedMesh(new THREE.RingGeometry(0.68, 0.73, 24), new THREE.MeshBasicMaterial({
    color: 0xe6bf58, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false,
  }), capacity);
  root.add(glints, nutrients, halos);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.105, 5, 3), material(0xf5cd66), capacity * 4);
  heads.castShadow = true;
  root.add(heads);
  for (const mesh of [glints, nutrients, halos, heads]) mesh.frustumCulled = false;
  const arc = new THREE.Group();
  const arcMaterial = new THREE.MeshBasicMaterial({ color: 0xffcb44, transparent: true, opacity: 0.9, depthTest: false, toneMapped: false });
  const stroke = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.065, 5, 28, Math.PI * 0.72), arcMaterial);
  stroke.rotation.x = -Math.PI / 2 + 0.35;
  stroke.rotation.z = -0.65;
  arc.add(stroke);
  root.add(arc);
  arc.renderOrder = 12;
  stroke.renderOrder = 12;
  const dummy = new THREE.Object3D();
  let revision = -1;
  let wet = [];
  let fertilized = [];
  let ripe = [];
  let covered = [];
  const covers = new THREE.Group();
  root.add(covers);
  function sync() {
    if (revision === state.revision) return;
    revision = state.revision;
    const owned = state.cells.filter((cell) => cell.unlocked);
    wet = owned.filter((cell) => cell.moisture > 0.45);
    fertilized = owned.filter((cell) => cell.fertility > 0);
    ripe = owned.filter((cell) => cell.crop && cell.growth >= 1);
    const nextCovered = [...new Set(owned.filter((cell) => cell.greenhouse).map((cell) => cell.acre))];
    if (nextCovered.join() !== covered.join()) {
      while (covers.children.length) {
        const old = covers.children[0];
        covers.remove(old);
        old.geometry?.dispose();
      }
      covered = nextCovered;
      covered.forEach((acre) => buildGreenhouseHoops(covers, acre));
    }
  }
  function place(mesh, index, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(rx, 0, rz);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  }
  function update(time) {
    sync();
    glints.count = wet.length;
    wet.forEach((cell, index) => {
      place(glints, index, cell.x, 0.19, cell.z + Math.sin(time + cell.id) * 0.5, 1, 1, 1, -Math.PI / 2);
    });
    nutrients.count = fertilized.length * 3;
    fertilized.forEach((cell, index) => {
      for (let spark = 0; spark < 3; spark += 1) {
        const angle = time * 0.8 + spark * 2.1 + cell.id;
        place(nutrients, index * 3 + spark, cell.x + Math.sin(angle) * 0.65, 0.35 + (time * 0.25 + spark * 0.3) % 0.7, cell.z + Math.cos(angle) * 0.65);
      }
    });
    const highlighted = ripe.filter((cell) => cell.id % 12 === 0);
    halos.count = highlighted.length;
    highlighted.forEach((cell, index) => {
      place(halos, index, cell.x, 0.205, cell.z, 1, 1, 1, -Math.PI / 2);
    });
    const wheat = ripe.filter((cell) => cell.crop === 'wheat');
    heads.count = wheat.length * 4;
    wheat.forEach((cell, index) => {
      for (let ear = 0; ear < 4; ear += 1) {
        const wind = Math.sin(time * 1.9 + cell.x * 0.4 + cell.z * 0.2 + ear) * 0.08;
        place(heads, index * 4 + ear, cell.x + (ear % 2 - 0.5) * 0.88 + wind, 2.1, cell.z + (Math.floor(ear / 2) - 0.5) * 0.88, 1.5, 3.4, 1.5, 0, -wind * 1.4);
      }
    });
    for (const mesh of [glints, nutrients, halos, heads]) mesh.instanceMatrix.needsUpdate = true;
    const cell = state.cells[state.aim];
    arc.visible = Boolean(cell && state.player.swing > 0 && !state.driving && !state.firstPerson);
    if (cell) {
      arcMaterial.color.setHex(state.tool === 2 ? 0x52bff5 : 0xffcb44);
      arc.position.set(cell.x, 0.7, cell.z);
      arc.rotation.y = (1 - state.player.swing) * 1.3;
    }
  }
  return {
    root, arc, update, sync,
    diagnostics: () => ({ wet: wet.length, fertilized: fertilized.length, ripe: ripe.length, coveredAcres: covered.length, acres: growthAcreIndicators(state) }),
  };
}

function buildGreenhouseHoops(parent, acre) {
  const x = -14 + acre % 3 * 15;
  const z = 9 + Math.floor(acre / 3) * 20;
  const ivory = material(0xe6dec3);
  for (let index = 0; index < 5; index += 1) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(6.1, 0.07, 4, 18, Math.PI), ivory);
    hoop.position.set(x, 0.2, z - 7.6 + index * 3.8);
    parent.add(hoop);
  }
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 15.5, 20, 1, true, 0, Math.PI), material(0xc1e1d6, {
    transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false,
  }));
  glass.rotation.set(0, 0, Math.PI / 2);
  glass.rotation.y = Math.PI / 2;
  glass.position.set(x, 0.2, z);
  parent.add(glass);
}

export function growthIndicatorLegend(cell) {
  if (!cell.crop) return cell.greenhouse ? 'COVERED SOIL' : 'TILLED SOIL';
  if (cell.growth >= 1) return 'RIPE / GOLD HALO';
  if (cell.fertility > 0) return 'NOURISHED / GOLD MOTES';
  return cell.moisture > 0.45 ? 'WATERED / SOIL GLINT' : 'DRY / IRRIGATE';
}

export function growthAcreIndicators(state) {
  return Array.from({ length: state.acres }, (_, acre) => {
    const cells = state.cells.filter((cell) => cell.unlocked && cell.acre === acre);
    const counts = { soil: 0, shoots: 0, flowering: 0, ripe: 0 };
    for (const cell of cells) {
      const key = !cell.crop ? 'soil' : cell.growth >= 1 ? 'ripe' : cell.growth >= 0.4 ? 'flowering' : 'shoots';
      counts[key] += 1;
    }
    return {
      acre: acre + 1,
      ...counts,
      watered: cells.filter((cell) => cell.moisture > 0.45).length,
      fed: cells.filter((cell) => cell.fertility > 0).length,
      rotation: cells.filter((cell) => cell.rotationBonus === 1.25).length,
      greenhouse: cells.some((cell) => cell.greenhouse),
    };
  });
}

export function cropVisualHealth(cell) {
  return {
    wet: cell.moisture > 0.45,
    nourished: cell.fertility > 0,
    protected: Boolean(cell.greenhouse),
    ripe: Boolean(cell.crop && cell.growth >= 1),
    rotation: cell.rotationBonus === 1.25,
    legend: growthIndicatorLegend(cell),
  };
}

import * as THREE from '../../vendor/three.module.min.js';
import { material } from './sky.js';
