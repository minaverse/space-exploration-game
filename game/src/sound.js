// Tiny WebAudio bleeps for Starlight Cartographer — no audio files, no network.
// The context is created lazily on the first user gesture, so the page never
// autoplay-blocks; every call is guarded, so a headless run without audio still
// plays fine.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(freq, seconds, type = 'sine', volume = 0.12, slideTo = null) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  }

  return {
    /** Unlock audio on a gesture (title click / first key). */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    scanStart() {
      blip(520, 0.18, 'sine', 0.08, 780);
    },
    charted() {
      blip(523, 0.16, 'triangle', 0.14);
      setTimeout(() => blip(784, 0.22, 'triangle', 0.14), 110);
      setTimeout(() => blip(1046, 0.3, 'triangle', 0.12), 220);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.32, 'triangle', 0.13), i * 140));
    },
    lose() {
      blip(330, 0.5, 'sawtooth', 0.07, 110);
    },
    click() {
      blip(880, 0.06, 'sine', 0.06);
    },
  };
}
