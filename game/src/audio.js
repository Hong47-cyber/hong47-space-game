// Suara synth WebAudio — tanpa file audio sama sekali.
// Thrust (deru), scan (ping), penemuan (lonceng), survei (arpeggio),
// tabrakan (dentum), isi fuel (naik). M = mute.

export function makeAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    thrustNodes: null,
    unlocked: false,
  };

  audio.unlock = () => {
    if (audio.unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio.ctx = new AC();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.35;
      audio.master.connect(audio.ctx.destination);
      audio.unlocked = true;
    } catch { /* tanpa audio pun game tetap jalan */ }
  };

  audio.setMuted = (m) => {
    audio.muted = m;
    if (audio.master) audio.master.gain.value = m ? 0 : 0.35;
  };

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime + when;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  audio.scan = () => {
    tone(880, 0.5, 'sine', 0.25, 0, 1760);
    tone(1320, 0.35, 'sine', 0.12, 0.08, 1760);
  };

  audio.discovery = () => {
    tone(523.25, 0.35, 'triangle', 0.3);
    tone(659.25, 0.35, 'triangle', 0.3, 0.1);
    tone(783.99, 0.5, 'triangle', 0.3, 0.2);
  };

  audio.surveyDone = () => {
    tone(392, 0.25, 'square', 0.14);
    tone(523.25, 0.25, 'square', 0.14, 0.09);
    tone(659.25, 0.25, 'square', 0.14, 0.18);
    tone(783.99, 0.45, 'square', 0.16, 0.27);
  };

  audio.hit = () => {
    tone(90, 0.3, 'sawtooth', 0.35, 0, 45);
    tone(60, 0.25, 'square', 0.2, 0, 40);
  };

  audio.refuel = () => tone(660, 0.12, 'sine', 0.08, 0, 990);

  audio.thrustStart = () => {
    if (!audio.ctx || audio.muted || audio.thrustNodes) return;
    try {
      const src = audio.ctx.createBufferSource();
      const len = audio.ctx.sampleRate * 1;
      const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      src.buffer = buf;
      src.loop = true;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const gain = audio.ctx.createGain();
      gain.gain.value = 0.12;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(audio.master);
      src.start();
      audio.thrustNodes = { src, gain };
    } catch { /* abaikan */ }
  };

  audio.thrustStop = () => {
    if (!audio.thrustNodes) return;
    try { audio.thrustNodes.src.stop(); } catch { /* abaikan */ }
    audio.thrustNodes = null;
  };

  return audio;
}
