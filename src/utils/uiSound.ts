// Subtle, zero-latency Web Audio API tactile click synthesizer.
// No external audio files required; safe on desktop, tablet, and mobile browsers.

type AudioContextCtor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedCtx && sharedCtx.state !== 'closed') {
    return sharedCtx;
  }
  const win = window as Window & { webkitAudioContext?: AudioContextCtor };
  const Ctor = window.AudioContext || win.webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedCtx = new Ctor({ latencyHint: 'interactive' });
    return sharedCtx;
  } catch {
    return null;
  }
}

export function unlockUiAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

export function playSoftClickSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    void ctx.resume()
      .then(() => {
        triggerClickNodes(ctx);
      })
      .catch(() => {});
    return;
  }

  triggerClickNodes(ctx);
}

function triggerClickNodes(ctx: AudioContext): void {
  try {
    const now = ctx.currentTime;

    // Master gentle low-pass filter so click stays warm, smooth, and never harsh
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.Q.setValueAtTime(0.7, now);
    filter.connect(ctx.destination);

    // Layer 1: Warm damped body tap (sine 520 Hz -> 190 Hz, 30ms)
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(520, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(190, now + 0.03);

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.032, now + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(filter);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.036);

    // Layer 2: Soft micro-precision transient (triangle 1280 Hz -> 720 Hz, 14ms)
    const tickOsc = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tickOsc.type = 'triangle';
    tickOsc.frequency.setValueAtTime(1280, now);
    tickOsc.frequency.exponentialRampToValueAtTime(720, now + 0.014);

    tickGain.gain.setValueAtTime(0.0001, now);
    tickGain.gain.linearRampToValueAtTime(0.011, now + 0.002);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

    tickOsc.connect(tickGain);
    tickGain.connect(filter);
    tickOsc.start(now);
    tickOsc.stop(now + 0.018);
  } catch {
    // Ignore transient Web Audio errors if blocked by browser autoplay policy
  }
}
