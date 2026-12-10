export function createDieselEngineAudio(audio, state, catalog) {
  let context = null;
  let gain = null;
  let low = null;
  let high = null;
  let filter = null;
  let exhaust = null;
  function initialize() {
    if (context || !audio.context) return;
    context = audio.context;
    gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(audio.output);
    filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 450;
    filter.Q.value = 0.7;
    filter.connect(gain);
    low = context.createOscillator();
    low.type = 'sawtooth';
    low.frequency.value = 42;
    low.connect(filter);
    low.start();
    high = context.createOscillator();
    high.type = 'triangle';
    high.frequency.value = 84;
    const harmonic = context.createGain();
    harmonic.gain.value = 0.3;
    high.connect(harmonic);
    harmonic.connect(filter);
    high.start();
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = buffer.getChannelData(0);
    let previous = 0;
    for (let index = 0; index < data.length; index += 1) {
      const value = Math.sin(index * 12.9898) * 43758.5453;
      const noise = (value - Math.floor(value)) * 2 - 1;
      previous = (previous + noise * 0.05) / 1.05;
      data[index] = previous * 0.5;
    }
    exhaust = context.createBufferSource();
    exhaust.buffer = buffer;
    exhaust.loop = true;
    exhaust.connect(filter);
    exhaust.start();
  }
  function update() {
    initialize();
    if (!context) return;
    const spec = catalog.machines[state.vehicleTier];
    const fraction = Math.abs(state.vehicle.velocity) / spec.speed;
    const load = state.working ? 0.28 : 0;
    const rpm = 36 + fraction * 34 + load * 24;
    const running = state.started && state.driving && state.diesel > 0 && !state.panel;
    const target = running ? 0.08 + fraction * 0.06 + load * 0.04 : 0;
    const now = context.currentTime;
    low.frequency.setTargetAtTime(rpm, now, 0.12);
    high.frequency.setTargetAtTime(rpm * 2.03, now, 0.12);
    filter.frequency.setTargetAtTime(180 + fraction * 320, now, 0.16);
    gain.gain.setTargetAtTime(target, now, 0.15);
  }
  return {
    update,
    dispose() {
      low?.stop();
      high?.stop();
      exhaust?.stop();
      gain?.disconnect();
    },
  };
}

export function engineRpm(state, catalog) {
  if (!state.driving || state.diesel <= 0) return 0;
  const ratio = Math.abs(state.vehicle.velocity) / catalog.machines[state.vehicleTier].speed;
  return Math.round(650 + ratio * 1650 + (state.working ? 250 : 0));
}

export function engineLoad(state) {
  if (!state.driving) return 0;
  return Math.min(1, 0.25 + Math.abs(state.vehicle.velocity) * 0.035 + (state.working ? 0.35 : 0));
}

export function engineLabel(state, catalog) {
  return engineRpm(state, catalog) + ' RPM / ' + Math.round(engineLoad(state) * 100) + '% LOAD';
}

export function exhaustPulse(time, rpm) {
  return Math.max(0, Math.sin(time * rpm / 60 * Math.PI)) ** 4;
}

export function engineWarning(state) {
  if (state.diesel <= 0) return 'ENGINE STOPPED / EMPTY TANK';
  if (state.diesel < 5) return 'LOW FUEL';
  return state.working ? 'IMPLEMENT ENGAGED' : 'READY';
}

export function normalizedEnginePitch(state, catalog) {
  return Math.max(0, Math.min(1, (engineRpm(state, catalog) - 650) / 1900));
}

export function idleFuelUse(catalog, tier) {
  return catalog.machines[tier].burn * 0.4;
}

export function engineTelemetry(state, catalog) {
  const spec = catalog.machines[state.vehicleTier];
  return {
    rpm: engineRpm(state, catalog),
    load: engineLoad(state),
    pitch: normalizedEnginePitch(state, catalog),
    warning: engineWarning(state),
    fuelPerMinute: spec.burn * 60 * (state.working ? 2.2 : 1.4),
    running: state.driving && state.diesel > 0,
    tracks: state.vehicleTier === 2,
    fuelUnit: 'GAL',
    rpmUnit: 'RPM',
    synthesized: true,
  };
}
