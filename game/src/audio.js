// All sound is synthesised with WebAudio — no audio files. A short kick
// thump, a referee whistle, a crowd cheer built from filtered noise, and a
// goal horn. Nothing plays until the player first interacts (browser rule),
// and M toggles mute.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freqStart, freqEnd, seconds, type, volume, when = 0) {
    const audio = ensure();
    if (!audio || muted) return;
    const start = audio.currentTime + when;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function noise(seconds, volume, filterFreq, when = 0) {
    const audio = ensure();
    if (!audio || muted) return;
    const start = audio.currentTime + when;
    const length = Math.floor(audio.sampleRate * seconds);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
    source.stop(start + seconds);
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      const audio = ensure();
      if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    kick(power = 1) {
      tone(160, 55, 0.12, 'sine', 0.5 * power);
      noise(0.05, 0.2 * power, 900);
    },
    pass() {
      tone(220, 140, 0.08, 'triangle', 0.25);
    },
    whistle(blasts = 1) {
      for (let i = 0; i < blasts; i++) {
        tone(2350, 2350, 0.22, 'square', 0.12, i * 0.3);
        tone(2480, 2480, 0.22, 'square', 0.08, i * 0.3);
      }
    },
    cheer() {
      noise(1.6, 0.5, 1100);
      noise(1.2, 0.3, 2400, 0.1);
    },
    goalHorn() {
      tone(392, 392, 0.5, 'sawtooth', 0.16);
      tone(494, 494, 0.5, 'sawtooth', 0.16);
      tone(587, 587, 0.5, 'sawtooth', 0.12);
    },
    tackle() {
      noise(0.12, 0.3, 500);
    },
  };
}
