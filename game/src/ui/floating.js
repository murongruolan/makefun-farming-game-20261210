import * as THREE from '../../vendor/three.module.min.js';

export function createWorldFloatingLayer(host, camera, state) {
  const layer = div(host, 'world-labels'), notice = div(host, 'notice');
  const prompt = div(host, 'context-prompt'), reticle = div(host, 'reticle');
  notice.setAttribute('role', 'status'); reticle.innerHTML = '<i></i>';
  const labels = [], point = new THREE.Vector3();
  function add(text, x, y, z, permanent = false, className = '') {
    const element = div(layer, 'world-callout ' + className);
    element.textContent = text;
    const item = { element, x, y, z, life: 2.8, permanent }; labels.push(item);
    return item;
  }
  function update(delta, hint) {
    notice.textContent = state.notice;
    notice.hidden = state.noticeTime <= 0 || !state.started;
    const mouse = state.locked ? '[LMB] TOOL / [WHEEL] CYCLE / [ESC] CURSOR' : '[CLICK FARM] LOCK MOUSE';
    prompt.textContent = mouse + ' / ' + hint;
    const hidden = !state.started || Boolean(state.panel) || Boolean(state.screenshot);
    prompt.hidden = hidden;
    reticle.hidden = hidden || !(state.locked || state.firstPerson);
    const occupied = [];
    for (let i = labels.length - 1; i >= 0; i--) {
      const item = labels[i];
      if (!item.permanent) item.life -= delta;
      if (item.life <= 0) { item.element.remove(); labels.splice(i, 1); continue; }
      point.set(item.x, item.y + (item.permanent ? 0 : (2.8 - item.life) * .4), item.z).project(camera);
      item.element.hidden = Boolean(state.panel) || point.z > 1 || point.z < -1;
      if (item.element.hidden) continue;
      const w = item.element.offsetWidth, h = item.element.offsetHeight;
      let x = Math.max(12, Math.min(innerWidth - w - 12, (point.x * .5 + .5) * innerWidth - w / 2));
      let y = Math.max(112, Math.min(innerHeight - 196, (-point.y * .5 + .5) * innerHeight));
      let overlap;
      while ((overlap = occupied.find(b => x < b.x + b.w && x + w > b.x && y < b.y + b.h + 6 && y + h > b.y - 6))) y = overlap.y + overlap.h + 8;
      if (y + h > innerHeight - 150) { item.element.hidden = true; continue; }
      item.element.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
      occupied.push({ x, y, w, h });
    }
  }
  return { add, update, labels, reticle };
}

function div(parent, className) {
  const node = document.createElement('div'); node.className = className;
  parent.append(node);
  return node;
}
