let audioCtx: AudioContext | null = null;
let limiterNode: DynamicsCompressorNode | null = null;

function getAudioEngine(): { ctx: AudioContext; out: AudioNode } | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
    limiterNode = audioCtx.createDynamicsCompressor();
    limiterNode.threshold.setValueAtTime(-6, audioCtx.currentTime);
    limiterNode.knee.setValueAtTime(6, audioCtx.currentTime);
    limiterNode.ratio.setValueAtTime(12, audioCtx.currentTime);
    limiterNode.attack.setValueAtTime(0.002, audioCtx.currentTime);
    limiterNode.release.setValueAtTime(0.1, audioCtx.currentTime);
    limiterNode.connect(audioCtx.destination);
  }

  return { ctx: audioCtx, out: limiterNode ?? audioCtx.destination };
}

/**
 * Unlocks Web Audio on user interaction (important for mobile Safari/Chrome
 * before continuous camera QR scanning triggers beeps).
 */
export function unlockAudio(): void {
  try {
    const engine = getAudioEngine();
    if (!engine) return;
    if (engine.ctx.state === 'suspended') {
      engine.ctx.resume().catch(() => {});
    }
  } catch {
    // Ignore on restricted devices
  }
}

function runWithContext(fn: (ctx: AudioContext, out: AudioNode) => void): void {
  try {
    const engine = getAudioEngine();
    if (!engine) return;
    const { ctx, out } = engine;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => fn(ctx, out))
        .catch(() => {});
    } else {
      fn(ctx, out);
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}

/**
 * Loud, crisp warehouse-grade barcode/QR scanner beep (1.6 kHz -> 2.1 kHz)
 * tuned for mobile phone speakers.
 */
export function playScanSuccessTone(enabled: boolean): void {
  if (!enabled) return;

  runWithContext((ctx, out) => {
    const now = ctx.currentTime;

    const oscMain = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const gain = ctx.createGain();

    oscMain.type = 'square';
    oscMain.frequency.setValueAtTime(1567.98, now); // G6
    oscMain.frequency.setValueAtTime(2093.0, now + 0.065); // C7

    oscHarm.type = 'triangle';
    oscHarm.frequency.setValueAtTime(1567.98, now);
    oscHarm.frequency.setValueAtTime(2093.0, now + 0.065);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.85, now + 0.01);
    gain.gain.setValueAtTime(0.85, now + 0.13);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    oscMain.connect(gain);
    oscHarm.connect(gain);
    gain.connect(out);

    oscMain.start(now);
    oscHarm.start(now);
    oscMain.stop(now + 0.2);
    oscHarm.stop(now + 0.2);
  });

  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(60);
  }
}

/**
 * Loud double-buzz alert tone for Salah Hub / Duplicate warnings.
 */
export function playDuplicateWarningTone(enabled: boolean): void {
  if (!enabled) return;

  runWithContext((ctx, out) => {
    const now = ctx.currentTime;

    const playPulse = (startOffset: number, freq: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.01, now + startOffset);
      gain.gain.linearRampToValueAtTime(0.9, now + startOffset + 0.01);
      gain.gain.setValueAtTime(0.9, now + startOffset + dur - 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.01);
    };

    playPulse(0, 480, 0.14);
    playPulse(0.17, 320, 0.18);
  });

  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate([90, 50, 110]);
  }
}
