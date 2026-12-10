export function createFixedLoop(update, render, options = {}) {
  const step = options.step || 1 / 60;
  const maxSteps = options.maxSteps || 8;
  let previous = 0;
  let accumulator = 0;
  let running = false;
  let frameId = 0;
  const stats = {
    frames: 0,
    ticks: 0,
    dropped: 0,
    lastDelta: 0,
  };
  function frame(timestamp) {
    if (!running) return;
    const seconds = timestamp / 1000;
    const elapsed = previous ? Math.min(0.15, seconds - previous) : step;
    previous = seconds;
    accumulator += elapsed;
    let ticks = 0;
    while (accumulator >= step && ticks < maxSteps) {
      update(step);
      accumulator -= step;
      ticks += 1;
      stats.ticks += 1;
    }
    if (accumulator > step * maxSteps) {
      accumulator = 0;
      stats.dropped += 1;
    }
    stats.frames += 1;
    stats.lastDelta = elapsed;
    render(accumulator / step, elapsed);
    frameId = requestAnimationFrame(frame);
  }
  return {
    start() {
      if (running) return;
      running = true;
      previous = 0;
      frameId = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(frameId);
      previous = 0;
    },
    step(count = 1) {
      if (!Number.isInteger(count) || count < 0 || count > 10000) {
        throw new RangeError('Fixed-step count must be an integer from 0 to 10000');
      }
      for (let index = 0; index < count; index += 1) {
        update(step);
        stats.ticks += 1;
      }
      render(0, step);
    },
    stats,
  };
}

export function damp(current, target, rate, delta) {
  return current + (target - current) * (1 - Math.exp(-rate * delta));
}

export function dampAngle(current, target, rate, delta) {
  let difference = (target - current) % (Math.PI * 2);
  if (difference > Math.PI) difference -= Math.PI * 2;
  if (difference < -Math.PI) difference += Math.PI * 2;
  return current + difference * (1 - Math.exp(-rate * delta));
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function smoothstep(low, high, value) {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
}

export function createThrottle(interval) {
  let elapsed = interval;
  return {
    ready(delta) {
      elapsed += delta;
      if (elapsed < interval) return false;
      elapsed %= interval;
      return true;
    },
    reset() {
      elapsed = interval;
    },
  };
}

export function disposeScene(root) {
  const geometries = new Set();
  const materials = new Set();
  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    const list = Array.isArray(object.material) ? object.material : [object.material];
    list.filter(Boolean).forEach((material) => materials.add(material));
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

export function normalizedDelta(delta) {
  return clamp(Number.isFinite(delta) ? delta : 0, 0, 0.15);
}

export function fixedStepDiagnostics(stats, step = 1 / 60) {
  return {
    simulatedSeconds: stats.ticks * step,
    frames: stats.frames,
    dropped: stats.dropped,
    lastDelta: normalizedDelta(stats.lastDelta),
    healthy: Number.isFinite(stats.lastDelta) && stats.dropped < stats.frames,
  };
}
