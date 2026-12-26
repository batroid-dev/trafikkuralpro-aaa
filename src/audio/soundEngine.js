import { state } from '../core/state.js';

export function createSoundEngine() {
  let ac = null;
  let engOsc1 = null;
  let engOsc2 = null;
  let engFilter = null;
  let engGain = null;
  let rainGain = null;

  function init() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return;
    }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      // Motor çift harmonik sentezleyici
      engOsc1 = ac.createOscillator();
      engOsc2 = ac.createOscillator();
      engFilter = ac.createBiquadFilter();
      engGain = ac.createGain();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 380;
      engGain.gain.value = 0;
      engOsc1.connect(engFilter);
      engOsc2.connect(engFilter);
      engFilter.connect(engGain);
      engGain.connect(ac.destination);
      engOsc1.start();
      engOsc2.start();

      // Yağmur beyaz gürültü katmanı
      const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ac.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const rFilter = ac.createBiquadFilter();
      rFilter.type = 'bandpass';
      rFilter.frequency.value = 1400;
      rainGain = ac.createGain();
      rainGain.gain.value = 0;
      noise.connect(rFilter);
      rFilter.connect(rainGain);
      rainGain.connect(ac.destination);
      noise.start();
    } catch (_) {
      ac = null;
    }
  }

  function beep(freq = 440, dur = 0.12, type = 'sine', vol = 0.12) {
    if (!ac || state.muted) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  }

  function good() {
    beep(660, 0.1, 'triangle', 0.12);
    setTimeout(() => beep(990, 0.16, 'triangle', 0.12), 95);
  }

  function horn() {
    beep(392, 0.28, 'sawtooth', 0.08);
    beep(494, 0.28, 'sawtooth', 0.08);
  }

  function tireScreech() {
    if (!ac || state.muted) return;
    beep(1220, 0.18, 'triangle', 0.035);
    beep(1580, 0.14, 'sawtooth', 0.02);
  }

  function updateEngine(active, speedAbs, spec, throttling) {
    if (!ac || !engGain) return;
    const targetRain = !state.muted && state.st === 'play' && state.D === 2 ? 0.035 : 0;
    rainGain.gain.setTargetAtTime(targetRain, ac.currentTime, 0.2);

    if (!active || state.muted || !spec) {
      engGain.gain.setTargetAtTime(0, ac.currentTime, 0.08);
      return;
    }

    const kind = spec.sound || 'sedan';
    const baseFreq =
      kind === 'ev' ? 140 :
      kind === 'v8' ? 52 :
      kind === 'sport' ? 76 :
      kind === 'diesel' ? 42 :
      kind === 'moto' ? 110 : 62;
    const pitch = baseFreq + speedAbs * (kind === 'ev' ? 14 : kind === 'moto' ? 9 : 4.6) + (throttling ? 16 : 0);

    engOsc1.type = kind === 'ev' ? 'sine' : 'sawtooth';
    engOsc2.type = kind === 'ev' ? 'triangle' : 'square';
    engOsc1.frequency.setTargetAtTime(pitch, ac.currentTime, 0.06);
    engOsc2.frequency.setTargetAtTime(pitch * (kind === 'v8' ? 1.5 : 2.0), ac.currentTime, 0.06);
    engFilter.frequency.setTargetAtTime(kind === 'ev' ? 1200 : 280 + speedAbs * 28 + (throttling ? 240 : 0), ac.currentTime, 0.08);
    engGain.gain.setTargetAtTime(kind === 'ev' ? 0.028 : throttling ? 0.058 : 0.032, ac.currentTime, 0.08);
  }

  function updateRadio(dt) {
    if (!state.riding || state.radioIdx <= 0 || !ac || state.muted || state.st !== 'play') return;
    state.radioTimer += dt;
    const stepDur = state.radioIdx === 1 ? 0.34 : state.radioIdx === 2 ? 0.24 : 0.5;
    if (state.radioTimer >= stepDur) {
      state.radioTimer = 0;
      const notes = state.radioIdx === 1
        ? [261, 329, 392, 523, 392, 329]
        : state.radioIdx === 2
          ? [220, 261, 329, 440, 392, 329]
          : [196, 246, 293, 329];
      beep(notes[Math.floor(state.gt * 3) % notes.length], 0.16, state.radioIdx === 2 ? 'sawtooth' : 'sine', 0.028);
    }
  }

  return {
    init,
    beep,
    good,
    horn,
    tireScreech,
    updateEngine,
    updateRadio
  };
}
