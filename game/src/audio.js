// Every sound in Cranberry Hollow, synthesised with WebAudio: no audio files, no
// network, just oscillators and a little noise. The context is created lazily on the
// first user gesture (browsers demand that) and everything is a no-op until then,
// so the screenshot scenes stay silent.

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambientStarted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, startAt, duration, type, volume, slideTo) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + startAt);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), ctx.currentTime + startAt + duration);
    gain.gain.setValueAtTime(0, ctx.currentTime + startAt);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startAt + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(ctx.currentTime + startAt);
    osc.stop(ctx.currentTime + startAt + duration + 0.05);
  }

  function noiseBurst(startAt, duration, volume, lowFreq) {
    if (!ctx || muted) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(ctx.currentTime + startAt);
  }

  /** Start the context (on a gesture) and the quiet night ambience with it. */
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (ambientStarted || muted) return;
    ambientStarted = true;
    // Crickets: a soft high chirp every couple of seconds, scheduled ahead.
    const chirp = () => {
      if (muted || !ctx) return;
      tone(4200 + Math.random() * 400, 0, 0.07, 'sine', 0.03);
      tone(4200 + Math.random() * 400, 0.12, 0.06, 'sine', 0.02);
      setTimeout(chirp, 1800 + Math.random() * 1600);
    };
    setTimeout(chirp, 600);
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    /** A gobble: two low clucks, the turkey's own voice. */
    gobble() {
      tone(300, 0, 0.09, 'square', 0.10, 180);
      tone(260, 0.11, 0.10, 'square', 0.10, 160);
    },
    /** Corn picked up: a bright little chirp. */
    corn() {
      tone(midiToFreq(88), 0, 0.09, 'sine', 0.16);
      tone(midiToFreq(93), 0.07, 0.12, 'sine', 0.14);
    },
    /** Spotted: a short alarm sting, two rising notes. */
    alarm() {
      tone(midiToFreq(70), 0, 0.12, 'sawtooth', 0.12);
      tone(midiToFreq(75), 0.12, 0.16, 'sawtooth', 0.12);
    },
    /** Hit: a dull thud and a startled squawk. */
    hit() {
      noiseBurst(0, 0.18, 0.25, 500);
      tone(520, 0, 0.14, 'square', 0.12, 220);
    },
    /** Zone cleared: a warm little major arpeggio. */
    zoneClear() {
      [72, 76, 79, 84].forEach((note, i) => tone(midiToFreq(note), i * 0.09, 0.16, 'triangle', 0.14));
    },
    /** Escaped: the full fanfare, Giblet is free. */
    escape() {
      [72, 76, 79, 84, 88, 91].forEach((note, i) => tone(midiToFreq(note), i * 0.11, 0.22, 'triangle', 0.16));
      tone(midiToFreq(96), 0.66, 0.5, 'triangle', 0.16);
    },
    /** Caught: a short descending sigh. */
    caught() {
      [67, 64, 60, 57].forEach((note, i) => tone(midiToFreq(note), i * 0.16, 0.22, 'triangle', 0.13));
    },
    click() {
      tone(660, 0, 0.05, 'sine', 0.08);
    },
  };
}
