export function createCountryAmbience(audio, state) {
  let elapsed = 0;
  let noteIndex = 0;
  let enabled = true;
  let volume = 0.15;
  const melody = [0, 4, 7, 12, 7, 4, 2, 7, 9, 14, 9, 7, 4, 7, 12, 16];
  function pluck(frequency, duration = 1.2, level = 1) {
    const context = audio.context;
    if (!context || context.state !== 'running') return;
    const now = context.currentTime;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const samples = buffer.getChannelData(0);
    const period = Math.max(2, Math.floor(context.sampleRate / frequency));
    const string = new Float32Array(period);
    for (let index = 0; index < period; index += 1) {
      string[index] = Math.sin(index * 128.3 + noteIndex) * 0.6;
    }
    for (let index = 0; index < samples.length; index += 1) {
      const cursor = index % period;
      const next = (cursor + 1) % period;
      string[cursor] = (string[cursor] + string[next]) * 0.497;
      samples[index] = string[cursor] * Math.min(1, index / 60);
    }
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.setValueAtTime(volume * level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(gain);
    gain.connect(audio.output);
    source.start(now);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
  }
  function chime(frequency) {
    const context = audio.context;
    if (!context) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume * 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.8);
    oscillator.connect(gain);
    gain.connect(audio.output);
    oscillator.start();
    oscillator.stop(now + 2.8);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }
  return {
    update(delta) {
      if (!audio.context || !enabled || !state.started) return;
      elapsed += delta;
      if (elapsed < 0.62) return;
      elapsed %= 0.62;
      const semitone = melody[noteIndex % melody.length];
      const root = state.season === 3 ? 146.83 : 164.81;
      pluck(root * 2 ** (semitone / 12), 1.5);
      if (noteIndex % 4 === 0) pluck(root / 2, 1.8, 0.7);
      if (noteIndex % 16 === 8) chime(root * 4);
      noteIndex += 1;
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    setVolume(value) {
      volume = Math.max(0, Math.min(0.4, value));
    },
    get enabled() {
      return enabled;
    },
  };
}

export function seasonalChord(season) {
  return [
    [0, 4, 7],
    [5, 9, 12],
    [7, 11, 14],
    [2, 5, 9],
  ][season % 4];
}

export function midiFrequency(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

export function ambienceDescription(state) {
  return state.season === 3 ? 'Soft winter strings & wind chimes' : 'Fingerpicked country strings & wind chimes';
}

export function sequencePosition(index, length) {
  return ((index % length) + length) % length;
}

export function countryScale(root = 52) {
  const intervals = [0, 2, 4, 7, 9, 12, 14, 16];
  return intervals.map((interval, index) => ({
    midi: root + interval,
    frequency: midiFrequency(root + interval),
    accent: index % 4 === 0,
    duration: index % 4 === 0 ? 1.8 : 1.2,
  }));
}

export function musicMixForWeather(weather) {
  return {
    strings: weather === 'Rain' ? 0.65 : 1,
    chimes: weather === 'Golden Dusk' ? 1.2 : 0.8,
    tempo: weather === 'Snow' ? 0.8 : 1,
    wind: weather === 'Overcast' ? 0.7 : 0.4,
  };
}
