import * as THREE from '../../vendor/three.module.min.js';

export function createWorldFloatingLayer(host, camera, state) {
  const layer = document.createElement('div'); layer.className = 'world-labels'; host.append(layer);
  const notice = document.createElement('div'); notice.className = 'notice'; notice.setAttribute('role', 'status'); host.append(notice);
  const prompt = document.createElement('div'); prompt.className = 'context-prompt'; host.append(prompt);
  const lock = document.createElement('div'); lock.className = 'lock-status'; host.append(lock);
  const reticle = document.createElement('div'); reticle.className = 'reticle'; reticle.innerHTML = '<i></i>'; host.append(reticle);
  const labels = [], point = new THREE.Vector3();
  function add(text, x, y, z, permanent = false, className = '') {
    const element = document.createElement('div'); element.className = 'world-callout ' + className;
    element.textContent = text; layer.append(element);
    const item = { element, x, y, z, life: 2.8, permanent }; labels.push(item);
    return item;
  }
  function update(delta, hint) {
    notice.textContent = state.notice;
    notice.hidden = state.noticeTime <= 0 || !state.started;
    prompt.textContent = hint; prompt.hidden = !state.started || Boolean(state.panel) || Boolean(state.screenshot);
    reticle.hidden = !state.started || Boolean(state.panel) || Boolean(state.screenshot) || !(state.locked || state.firstPerson);
    lock.hidden = !state.started || Boolean(state.panel) || Boolean(state.screenshot) || (state.locked && state.lockNotice <= 0);
    lock.textContent = state.locked ? '[LMB] USE TOOL / [WHEEL] CYCLE / [ESC] FREE CURSOR' : '[CLICK FARM] LOCK MOUSE & AIM';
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
      for (const box of occupied) {
        if (x < box.x + box.w && x + w > box.x && y < box.y + box.h + 6 && y + h > box.y - 6) y = box.y + box.h + 8;
      }
      item.element.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
      occupied.push({ x, y, w, h });
    }
  }
  return { add, update, labels, reticle };
}
