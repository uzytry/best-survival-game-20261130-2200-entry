// Embervale — tiny synthesized sounds, no audio files.
// One clear job: every blip, thock and howl, made with WebAudio oscillators.
export function makeAudio() {
  let ctx = null;
  let master = null;
  const api = {
    unlock() {
      if (ctx) return;
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        ctx = new AudioContext();
        master = ctx.createGain();
        master.gain.value = 0.16;
        master.connect(ctx.destination);
      } catch {
        ctx = null;
      }
    },
    tone(freq, dur, type = 'sine', slide = 0, vol = 1) {
      if (!ctx || !master) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    },
    noise(dur, vol = 0.5, lowpass = 1200) {
      if (!ctx || !master) return;
      const now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(now);
    },
    chop() { api.tone(190, 0.09, 'triangle', -70, 0.9); api.noise(0.06, 0.35, 900); },
    pickup() { api.tone(660, 0.1, 'sine', 220, 0.7); },
    craft() { api.tone(420, 0.12, 'triangle', 180, 0.8); api.tone(630, 0.16, 'sine', 120, 0.6); },
    fire() { api.noise(0.5, 0.25, 500); api.tone(120, 0.4, 'sine', 40, 0.4); },
    hurt() { api.tone(140, 0.25, 'sawtooth', -60, 0.9); },
    howl() { api.tone(520, 0.9, 'sine', 260, 0.5); api.tone(780, 0.7, 'sine', -120, 0.25); },
    eat() { api.tone(300, 0.08, 'sine', 90, 0.7); api.tone(380, 0.08, 'sine', 90, 0.6); },
    denied() { api.tone(180, 0.14, 'square', -40, 0.4); },
    dawn() { api.tone(392, 0.3, 'sine', 0, 0.6); api.tone(523, 0.4, 'sine', 0, 0.55); },
  };
  return api;
}
