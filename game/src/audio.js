// WebAudio synth sound effects for SPLICE. No audio files: every sound
// is an oscillator (or a short noise burst) shaped by a gain envelope.
// The context is created lazily on the first user gesture, so the page
// stays silent until the player interacts.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration, type, volume, delay = 0, slideTo = null) {
    if (muted) return;
    try {
      const ac = ensure();
      const start = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain).connect(ac.destination);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    } catch {
      // Audio is decoration: a blocked context never breaks the game.
    }
  }

  function clangNoise(duration, volume) {
    if (muted) return;
    try {
      const ac = ensure();
      const start = ac.currentTime;
      const length = Math.floor(ac.sampleRate * duration);
      const buffer = ac.createBuffer(1, length, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const source = ac.createBufferSource();
      const gain = ac.createGain();
      gain.gain.value = volume;
      source.buffer = buffer;
      source.connect(gain).connect(ac.destination);
      source.start(start);
    } catch {
      // Audio is decoration.
    }
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** Short tick when a cut moves. */
    tick() {
      tone(1400, 0.05, 'square', 0.06);
    },
    /** Rising two-tone when a game starts. */
    start() {
      tone(392, 0.12, 'sine', 0.12);
      tone(587, 0.2, 'sine', 0.12, 0.1);
    },
    /** Little fanfare when the game ends. */
    end() {
      tone(523, 0.14, 'sine', 0.12);
      tone(659, 0.14, 'sine', 0.12, 0.12);
      tone(784, 0.28, 'sine', 0.14, 0.24);
    },
    /** Metallic clang when the player forges. */
    clang() {
      tone(220, 0.28, 'triangle', 0.16, 0, 110);
      tone(523, 0.18, 'sine', 0.1, 0.02);
      clangNoise(0.12, 0.12);
    },
    /** Rising chime when a weld lands. */
    chime() {
      tone(523, 0.16, 'sine', 0.14);
      tone(659, 0.16, 'sine', 0.14, 0.09);
      tone(784, 0.3, 'sine', 0.16, 0.18);
      tone(1047, 0.4, 'sine', 0.1, 0.27);
    },
    /** Low buzz for a failed forge or a timeout. */
    buzz() {
      tone(160, 0.25, 'sawtooth', 0.1, 0, 90);
    },
  };
}
