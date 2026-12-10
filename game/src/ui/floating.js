export function createWorldFloatingLayer(host, camera, state) {
  const root = element('div', 'floating-layer', host);
  const entries = [];
  const animalTags = new Map();
  const fieldTags = [0, 1, 2].map(() => element('div', 'field-tag', root));
  const vector = new THREE.Vector3();
  const notice = element('div', 'notice-toast', host);
  notice.setAttribute('role', 'status');
  notice.setAttribute('aria-live', 'polite');
  function add(text, x, y, z, style = 'gold', lifetime = 1.8) {
    const node = element('div', 'world-popup ' + style, root, text);
    entries.push({ node, x, y, z, age: 0, lifetime });
  }
  function project(node, x, y, z) {
    vector.set(x, y, z).project(camera);
    const visible = vector.z > -1 && vector.z < 1 && Math.abs(vector.x) < 1.1 && Math.abs(vector.y) < 1.1;
    const xScreen = (vector.x * 0.5 + 0.5) * innerWidth;
    const yScreen = (-vector.y * 0.5 + 0.5) * innerHeight;
    node.hidden = !visible || Boolean(state.panel) || yScreen < 78 || yScreen > innerHeight - 100;
    node.style.left = Math.max(100, Math.min(innerWidth - 110, xScreen)) + 'px';
    node.style.top = yScreen + 'px';
  }
  function update(delta) {
    fieldTags.forEach((tag, acre) => {
      const cells = state.cells.filter((cell) => cell.acre === acre && cell.unlocked);
      const ripe = cells.filter((cell) => cell.crop && cell.growth >= 1).length;
      const growing = cells.filter((cell) => cell.crop && cell.growth < 1).length;
      const names = ['LOAM & LIME SPROUTS', 'CORN & BERRY BEDS', 'GRAIN & PUMPKINS'];
      tag.innerHTML = `<b>ACRE ${acre + 1}</b><span>${names[acre]}</span>`;
      if (ripe === 0 && growing === 0) tag.innerHTML = `<b>ACRE ${acre + 1}</b><span>READY TO PLANT</span>`;
      project(tag, -14 + acre * 15, 0.4, 18);
      tag.hidden = tag.hidden || state.driving || !state.started || state.screenshot === 'ledger';
    });
    for (let index = entries.length - 1; index >= 0; index -= 1) {
      const entry = entries[index];
      entry.age += delta;
      if (entry.age > entry.lifetime) {
        entry.node.remove();
        entries.splice(index, 1);
        continue;
      }
      project(entry.node, entry.x, entry.y + entry.age * 0.5, entry.z);
      entry.node.style.opacity = Math.min(1, (entry.lifetime - entry.age) * 3);
    }
    const occupied = [];
    const firstOfKind = new Set();
    for (const animal of state.animals) {
      let tag = animalTags.get(animal.id);
      if (!tag) {
        tag = element('div', 'animal-tag', root);
        animalTags.set(animal.id, tag);
      }
      const position = animalWorldPosition(animal, state.totalTime);
      const herd = state.animals.filter((other) => other.kind === animal.kind);
      const fullness = Math.round(herd.reduce((sum, other) => sum + other.hunger, 0) / herd.length * 100);
      const ready = herd.reduce((sum, other) => sum + other.ready, 0);
      tag.innerHTML = `<b>${herd.length > 1 ? herd.length + ' ' : ''}${animal.kind.toUpperCase()}</b><span>${fullness}% FED / ${ready} READY</span><i style="--progress:${Math.round(animal.progress * 100)}%"></i>`;
      project(tag, position.x, position.y + 0.8, position.z);
      if (state.driving || firstOfKind.has(animal.kind)) tag.hidden = true;
      firstOfKind.add(animal.kind);
      if (!tag.hidden) {
        let x = parseFloat(tag.style.left);
        let y = parseFloat(tag.style.top);
        const width = tag.offsetWidth + 12;
        const height = tag.offsetHeight + 8;
        for (const other of occupied) {
          if (Math.abs(x - other.x) < (width + other.width) / 2 && Math.abs(y - other.y) < height) {
            x = other.x + (width + other.width) / 2;
            if (x + width / 2 > innerWidth - 20) { x = other.x; y -= height; }
          }
        }
        tag.style.left = x + 'px';
        tag.style.top = y + 'px';
        occupied.push({ x, y, width });
      }
    }
    notice.textContent = state.notice;
    notice.classList.toggle('visible', state.noticeTime > 0);
  }
  return { root, add, update, entries, animalTags };
}

export function createContextPrompt(host, state, catalog) {
  const root = element('div', 'context-prompt', host);
  const reticle = element('div', 'reticle', host);
  reticle.innerHTML = '<i></i><i></i><i></i><i></i>';
  return {
    root,
    update(text) {
      root.textContent = text || defaultWorkHint(state, catalog);
      root.hidden = !state.started || Boolean(state.panel);
      reticle.hidden = !state.started || Boolean(state.panel) || state.driving || !state.firstPerson;
    },
  };
}

export function defaultWorkHint(state, catalog) {
  if (state.driving) {
    return '[WASD] DRIVE / [SPACE] ' + (state.working ? 'DISENGAGE' : 'ENGAGE') + ' / [1-4] IMPLEMENT / [V] VIEW';
  }
  const cell = state.cells[state.aim];
  const target = cell ? (cell.crop ? cell.crop.toUpperCase() + ' / ' + Math.round(cell.growth * 100) + '% GROWN' : 'EMPTY SOIL') : 'AIM AT A FIELD';
  const boost = cell?.rotationBonus === 1.25 ? ' / ROTATION +25%' : cell?.greenhouse ? ' / GREENHOUSE' : '';
  return '[CLICK] ' + catalog.tools[state.tool].toUpperCase() + ' / ' + target + boost + ' / [H] HELP';
}

export function showHarvestPopup(floating, result) {
  if (!result.ok) return;
  floating.add(result.text, result.x, 1.8, result.z);
}

export function clearPopups(floating) {
  for (const entry of floating.entries) entry.node.remove();
  floating.entries.length = 0;
}

export function screenPosition(camera, x, y, z, width, height) {
  const vector = new THREE.Vector3(x, y, z).project(camera);
  return {
    x: (vector.x * 0.5 + 0.5) * width,
    y: (-vector.y * 0.5 + 0.5) * height,
    visible: vector.z > -1 && vector.z < 1,
  };
}

export function noticeVisible(state) {
  return state.noticeTime > 0 && Boolean(state.notice);
}

export function animalTagText(animal) {
  const fed = Math.round(animal.hunger * 100);
  const progress = Math.round(animal.progress * 100);
  return animal.kind.toUpperCase() + ' / ' + fed + '% FED / ' + progress + '% PRODUCED';
}

export function floatingTextLifetime(value) {
  return Math.max(1.4, Math.min(3, 1.4 + String(value).length * 0.025));
}

import * as THREE from '../../vendor/three.module.min.js';
import { element } from './topbar.js';
import { animalWorldPosition } from '../world/livestock.js';
