export function createSeasonalWeatherAmbience(audio, state) {
  let rain = null;
  let elapsed = 0;
  let birdClock = 0;
  let animalClock = 0;
  let axleClock = 0;
  let notes = 0;
  let enabled = true;
  const active = new Set();
  function createRain() {
    const context = audio.context;
    const source = context.createBufferSource();
    source.buffer = createWeatherNoise(context);
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.output);
    source.start();
    return { source, filter, gain };
  }
  function tone(startFrequency, endFrequency, duration, level, type = 'sine') {
    const context = audio.context;
    if (!context || context.state !== 'running') return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(audio.output);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
    active.add(oscillator);
    oscillator.onended = () => {
      active.delete(oscillator);
      oscillator.disconnect();
      gain.disconnect();
    };
    notes += 1;
  }
  function update(delta) {
    if (!audio.context || audio.context.state !== 'running' || !state.started) return;
    if (!rain) rain = createRain();
    const mix = weatherAmbienceMix(state);
    const now = audio.context.currentTime;
    rain.gain.gain.setTargetAtTime(enabled ? mix.rain : 0, now, 0.8);
    if (!enabled || audio.muted) return;
    elapsed += delta;
    birdClock += delta;
    animalClock += delta;
    axleClock += delta;
    if (birdClock > 4.3 && mix.birds > 0) {
      birdClock = 0;
      for (const chirp of seasonalBirdPattern(state.season, notes)) {
        tone(chirp.start, chirp.end, chirp.duration, mix.birds * chirp.level);
      }
    }
    if (axleClock > 2.7) {
      axleClock = 0;
      tone(170, 95, 0.19, mix.axle, 'triangle');
    }
    if (animalClock > 7.5 && state.animals.length) {
      animalClock = 0;
      const actor = state.driving ? state.vehicle : state.player;
      const distance = Math.hypot(actor.x + 27, actor.z + 5);
      const level = Math.max(0, 1 - distance / 55) * mix.animals;
      const animal = state.animals[Math.floor(elapsed / 7.5) % state.animals.length];
      const spec = animalVoiceSpec(animal.kind);
      tone(spec.start, spec.end, spec.duration, level, spec.type);
    }
  }
  return {
    update,
    setEnabled(value) { enabled = Boolean(value); },
    diagnostics: () => ({ noiseRunning: Boolean(rain), active: active.size, notes, mix: weatherAmbienceMix(state) }),
    dispose() {
      rain?.source.stop();
      rain?.source.disconnect();
      rain?.filter.disconnect();
      rain?.gain.disconnect();
      active.forEach((oscillator) => oscillator.stop());
      active.clear();
    },
  };
}

export function createWeatherNoise(context) {
  const duration = 3;
  const buffer = context.createBuffer(1, context.sampleRate * duration, context.sampleRate);
  const samples = buffer.getChannelData(0);
  let seed = 1210;
  let previous = 0;
  for (let index = 0; index < samples.length; index += 1) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    const white = (seed >>> 0) / 2147483648 - 1;
    previous = previous * 0.7 + white * 0.3;
    samples[index] = previous;
  }
  return buffer;
}

export function weatherAmbienceMix(state) {
  const raining = state.weather === 'Rain';
  return {
    rain: raining ? 0.16 : state.weather === 'Snow' ? 0.018 : 0,
    birds: raining || state.season === 3 || state.minute > 1080 ? 0 : 0.025,
    axle: state.weather === 'Rain' ? 0.017 : 0.011,
    animals: state.driving ? 0.025 : 0.055,
  };
}

export function animalVoiceSpec(kind) {
  return {
    pig: { start: 130, end: 75, duration: 0.26, type: 'sawtooth' },
    hen: { start: 680, end: 430, duration: 0.12, type: 'triangle' },
    cow: { start: 150, end: 95, duration: 0.65, type: 'triangle' },
    sheep: { start: 310, end: 210, duration: 0.35, type: 'triangle' },
  }[kind];
}

export function seasonalBirdPattern(season, index) {
  const root = [1900, 2200, 1650, 1400][season] + Math.sin(index * 0.7) * 140;
  return [
    {
      start: root,
      end: root * 1.45,
      duration: 0.13,
      level: 1,
    },
    {
      start: root * 1.18,
      end: root * 0.85,
      duration: 0.21,
      level: 0.65,
    },
  ];
}

export function ambienceChannelDescription(state) {
  const mix = weatherAmbienceMix(state);
  return [
    { channel: 'RAIN', level: mix.rain, source: 'SEEDED FILTERED NOISE' },
    { channel: 'BIRDS', level: mix.birds, source: 'FREQUENCY SWEEPS' },
    { channel: 'WINDMILL', level: mix.axle, source: 'TRIANGLE CREAK' },
    { channel: 'ANIMALS', level: mix.animals, source: 'PROCEDURAL VOICES' },
  ];
}
