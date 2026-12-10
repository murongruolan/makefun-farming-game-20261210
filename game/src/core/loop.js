export function createFixedLoop(update, render) {
  let running = false, frame = 0, last = 0, accumulator = 0;
  function tick(time) {
    if (!running) return;
    const delta = Math.min(.1, (time - (last || time)) / 1000);
    last = time; accumulator += delta;
    while (accumulator >= 1 / 60) { update(1 / 60); accumulator -= 1 / 60; }
    render(accumulator * 60, delta);
    frame = requestAnimationFrame(tick);
  }
  return {
    start() { if (!running) { running = true; last = 0; frame = requestAnimationFrame(tick); } },
    stop() { running = false; cancelAnimationFrame(frame); },
    step(count = 1) { for (let i = 0; i < count; i++) update(1 / 60); render(0, 1 / 60); },
  };
}

export function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
export function damp(value, target, rate, delta) { return value + (target - value) * (1 - Math.exp(-rate * delta)); }
