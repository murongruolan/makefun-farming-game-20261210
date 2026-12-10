export function createToolAudio() {
  let context = null;
  let master = null;
  let muted = false;
  const active = new Set();
  function unlock() {
    if (!context) {
      const AudioClass = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AudioClass) return null;
      context = new AudioClass();
      master = context.createGain();
      master.gain.value = 0.38;
      master.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }
  function play(kind, volume = 0.6) {
    if (!context || muted || context.state !== 'running') return;
    const now = context.currentTime;
    const settings = {
      soil: [130, 0.16, 800],
      seed: [480, 0.1, 1600],
      water: [950, 0.38, 2600],
      harvest: [360, 0.25, 1800],
      trade: [660, 0.24, 3000],
      click: [420, 0.06, 1800],
      feed: [250, 0.18, 900],
    };
    const [frequency, duration, cutoff] = settings[kind] || settings.click;
    const noise = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const samples = noise.getChannelData(0);
    let random = 271828;
    for (let index = 0; index < samples.length; index += 1) {
      random = Math.imul(random, 1664525) + 1013904223 | 0;
      samples[index] = ((random >>> 0) / 2147483648 - 1) * (1 - index / samples.length);
    }
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = kind === 'water' ? 'highpass' : 'lowpass';
    filter.frequency.value = cutoff;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume * 0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + duration);
    active.add(source);
    source.onended = () => {
      active.delete(source);
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    if (kind === 'trade' || kind === 'harvest') {
      tone(frequency, duration, volume * 0.18);
      if (kind === 'trade') tone(frequency * 1.5, duration * 1.3, volume * 0.12);
    }
  }
  function tone(frequency, duration, volume) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }
  return {
    unlock,
    play,
    get context() { return context; },
    get output() { return master; },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.38, context.currentTime, 0.05);
      return muted;
    },
    dispose() {
      active.forEach((source) => source.stop());
      active.clear();
      context?.close();
    },
  };
}

export function toolSoundName(tool) {
  return ['soil', 'seed', 'water', 'soil', 'harvest', 'feed'][tool] || 'click';
}

export function audioSupported() {
  return Boolean(globalThis.AudioContext || globalThis.webkitAudioContext);
}

export function audioStatus(audio) {
  return audio.context ? audio.context.state : 'awaiting user gesture';
}

export function soundEnvelope(kind) {
  const water = kind === 'water';
  return {
    attack: water ? 0.025 : 0.002,
    release: water ? 0.38 : 0.16,
    texture: water ? 'filtered droplets' : 'short granular impact',
    synthesized: true,
    externalAssets: false,
  };
}
