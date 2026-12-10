export function createSeasonalAmbience(audio, state) {
  let elapsed = 0, note = 0;
  const melody = [196, 246.94, 293.66, 392, 329.63, 293.66, 246.94, 220];
  return { update(delta) {
    if (!state.started || state.muted) return;
    audio.engine(state); elapsed += delta;
    if (elapsed < 1.8) return;
    elapsed = 0;
    audio.tone(melody[note % melody.length], 1.5, .08, 'triangle');
    if (state.weather === 'Rain' || state.weather === 'Storm') audio.hiss(1.7, .08, 3400);
    if (note % 4 === 0 && state.minute < 720) {
      audio.tone(1480 + state.season * 110, .12, .035); audio.tone(1870, .21, .025);
    }
    if (note % 5 === 0) audio.tone(110, .09, .025, 'triangle');
    if (Math.hypot(state.player.x + 51, state.player.z + 9) < 15 && note % 3 === 0) audio.tone(note % 2 ? 190 : 650, .13, .045, 'triangle');
    note++;
  } };
}
