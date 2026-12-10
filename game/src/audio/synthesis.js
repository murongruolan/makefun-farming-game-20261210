export function createFarmAudio() {
  let context, master, engine, engineGain, noise;
  function start() {
    if (context) { context.resume().catch(() => {}); return; }
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
      context = new Audio(); master = context.createGain(); master.gain.value = .24; master.connect(context.destination);
      engine = context.createOscillator(); engine.type = 'sawtooth';
      const filter = context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 220;
      engineGain = context.createGain(); engineGain.gain.value = 0;
      engine.connect(filter).connect(engineGain).connect(master); engine.start();
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = noise.getChannelData(0);
      let seed = 1210;
      for (let i = 0; i < data.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; data[i] = seed / 2147483648 - 1; }
    } catch { context = null; }
  }
  function tone(frequency, duration = .2, volume = .2, type = 'sine') {
    if (!context) return;
    const oscillator = context.createOscillator(), gain = context.createGain(), now = context.currentTime;
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(gain).connect(master); oscillator.start(); oscillator.stop(now + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  function hiss(duration = .2, volume = .15, cutoff = 900) {
    if (!context) return;
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
    source.buffer = noise; filter.type = 'lowpass'; filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(volume, context.currentTime); gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + duration);
    source.connect(filter).connect(gain).connect(master); source.start(); source.stop(context.currentTime + duration);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }
  return { start, tone, hiss,
    play(tool) { start(); if (tool === 2) hiss(.4, .3, 2600); else { hiss(.16, .2, 750); tone([95, 420, 600, 300, 720, 180][tool] || 240, .12); } },
    engine(state) {
      if (!context) return;
      engine.frequency.setTargetAtTime(32 + Math.abs(state.vehicle.velocity) * 5, context.currentTime, .1);
      engineGain.gain.setTargetAtTime(state.driving && state.diesel > 0 ? .1 : 0, context.currentTime, .12);
    },
    mute(muted) { if (master) master.gain.setTargetAtTime(muted ? 0 : .24, context.currentTime, .1); },
  };
}
