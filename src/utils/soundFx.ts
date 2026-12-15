// Tactile Web Audio synthesizer for typewriter hover clacks, parchment clicks, brass chimes, and wax seal stamps

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastHoverTime = 0;

function getContext(autoResume = true): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (autoResume && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.04);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    // Exponentially decaying white noise for crisp mechanical key impact
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.25));
  }
  noiseBuffer = buffer;
  return buffer;
}

export function unlockAudioContext(ambientEnabled?: boolean) {
  const ctx = getContext(true);
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        if (ambientEnabled !== undefined) {
          syncArchiveAmbient(ambientEnabled);
        }
      })
      .catch(() => {});
  } else if (ambientEnabled !== undefined) {
    syncArchiveAmbient(ambientEnabled);
  }
}

export function playTypewriterHover(enabled: boolean) {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastHoverTime < 55) return;

  const ctx = getContext(true);
  if (!ctx || ctx.state !== 'running') return;

  lastHoverTime = nowMs;
  const now = ctx.currentTime;
  const pitchShift = 0.92 + Math.random() * 0.16;

  // 1. Crisp mechanical keycap strike (bandpass noise burst)
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2400 * pitchShift, now);
  filter.Q.setValueAtTime(2.2, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.09, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.03);

  // 2. Subtle hammer-to-ribbon body thump
  const thump = ctx.createOscillator();
  const thumpGain = ctx.createGain();
  thump.type = 'triangle';
  thump.frequency.setValueAtTime(250 * pitchShift, now);
  thump.frequency.exponentialRampToValueAtTime(95, now + 0.02);

  thumpGain.gain.setValueAtTime(0.035, now);
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

  thump.connect(thumpGain);
  thumpGain.connect(ctx.destination);
  thump.start(now);
  thump.stop(now + 0.026);
}

export function playPaperClick(enabled: boolean) {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);

  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.055);
}

export function playBrassChime(enabled: boolean) {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  [523.25, 659.25].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.07);

    gain.gain.setValueAtTime(0.001, now + idx * 0.07);
    gain.gain.linearRampToValueAtTime(0.07, now + idx * 0.07 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.07);
    osc.stop(now + idx * 0.07 + 0.3);
  });
}

export function playErrorTone(enabled: boolean) {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(175, now);
  osc.frequency.linearRampToValueAtTime(145, now + 0.14);

  gain.gain.setValueAtTime(0.04, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

export function playWaxStamp(enabled: boolean) {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Deep tactile thud + celebratory archival chord
  const thud = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thud.type = 'sine';
  thud.frequency.setValueAtTime(125, now);
  thud.frequency.exponentialRampToValueAtTime(48, now + 0.12);
  thudGain.gain.setValueAtTime(0.14, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  thud.connect(thudGain);
  thudGain.connect(ctx.destination);
  thud.start(now);
  thud.stop(now + 0.15);

  [440, 554.37, 659.25].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + 0.08 + idx * 0.06);
    gain.gain.setValueAtTime(0.001, now + 0.08 + idx * 0.06);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.1 + idx * 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55 + idx * 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + 0.08 + idx * 0.06);
    osc.stop(now + 0.6 + idx * 0.06);
  });
}

// --- Background Archival Ambient Layer & Folder Opening FX ---

let ambientNoiseBuffer: AudioBuffer | null = null;
let ambientActive = false;
let ambientEnabledFlag = false;
let ambientMasterGain: GainNode | null = null;
let ambientBedSource: AudioBufferSourceNode | null = null;
let ambientLfo: OscillatorNode | null = null;
let ambientEventTimer: number | null = null;

function getLongPaperNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (ambientNoiseBuffer && ambientNoiseBuffer.sampleRate === ctx.sampleRate) {
    return ambientNoiseBuffer;
  }
  const durationSec = 4;
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  // Soft pink/brownish noise for organic aged paper fiber texture
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
  }
  ambientNoiseBuffer = buffer;
  return buffer;
}

function triggerDistantQuillScratch(
  ctx: AudioContext,
  destination: AudioNode,
  startTime: number,
  strokeCount = 3,
  intensity = 1
) {
  // Distant room lowpass so the nib scratching sounds across the archive hall
  const roomFilter = ctx.createBiquadFilter();
  roomFilter.type = 'lowpass';
  roomFilter.frequency.setValueAtTime(3100, startTime);

  const busGain = ctx.createGain();
  busGain.gain.setValueAtTime(intensity, startTime);
  roomFilter.connect(busGain);
  busGain.connect(destination);

  let cursor = startTime;
  for (let s = 0; s < strokeCount; s++) {
    const strokeDur = 0.055 + Math.random() * 0.05;
    const pauseDur = 0.055 + Math.random() * 0.085;
    const baseFreq = 2550 + Math.random() * 1150;

    // 1. Fibrous nib-on-parchment friction
    const noise = ctx.createBufferSource();
    noise.buffer = getLongPaperNoiseBuffer(ctx);
    const nibBand = ctx.createBiquadFilter();
    nibBand.type = 'bandpass';
    nibBand.frequency.setValueAtTime(baseFreq, cursor);
    nibBand.frequency.linearRampToValueAtTime(
      baseFreq * (0.85 + Math.random() * 0.35),
      cursor + strokeDur
    );
    nibBand.Q.setValueAtTime(5.2, cursor);

    const strokeGain = ctx.createGain();
    strokeGain.gain.setValueAtTime(0.0001, cursor);
    strokeGain.gain.linearRampToValueAtTime(0.026, cursor + 0.012);
    strokeGain.gain.exponentialRampToValueAtTime(0.0008, cursor + strokeDur);

    noise.connect(nibBand);
    nibBand.connect(strokeGain);
    strokeGain.connect(roomFilter);

    const randomOffset = Math.random() * 2.5;
    noise.start(cursor, randomOffset, strokeDur + 0.02);

    // 2. Subtle high metallic nib squeak over rough paper grain
    const squeak = ctx.createOscillator();
    const squeakGain = ctx.createGain();
    squeak.type = 'sine';
    squeak.frequency.setValueAtTime(1750 + Math.random() * 650, cursor);
    squeak.frequency.exponentialRampToValueAtTime(1350 + Math.random() * 450, cursor + strokeDur);

    squeakGain.gain.setValueAtTime(0.0001, cursor);
    squeakGain.gain.linearRampToValueAtTime(0.0038, cursor + 0.014);
    squeakGain.gain.exponentialRampToValueAtTime(0.0001, cursor + strokeDur);

    squeak.connect(squeakGain);
    squeakGain.connect(roomFilter);
    squeak.start(cursor);
    squeak.stop(cursor + strokeDur + 0.01);

    cursor += strokeDur + pauseDur;
  }
}

function triggerSoftPaperRustle(
  ctx: AudioContext,
  destination: AudioNode,
  startTime: number,
  duration = 0.28,
  gainPeak = 0.028
) {
  const src = ctx.createBufferSource();
  src.buffer = getLongPaperNoiseBuffer(ctx);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(950 + Math.random() * 350, startTime);
  bandpass.frequency.exponentialRampToValueAtTime(
    1850 + Math.random() * 450,
    startTime + duration * 0.65
  );
  bandpass.Q.setValueAtTime(1.4, startTime);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(gainPeak, startTime + duration * 0.28);
  env.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

  src.connect(bandpass);
  bandpass.connect(env);
  env.connect(destination);

  const offset = Math.random() * 2.5;
  src.start(startTime, offset, duration + 0.04);
}

function scheduleNextAmbientDetail() {
  if (!ambientActive || !ambientEnabledFlag || typeof window === 'undefined') return;
  const delayMs = 2600 + Math.random() * 4200;
  ambientEventTimer = window.setTimeout(() => {
    if (!ambientActive || !ambientEnabledFlag || !ambientMasterGain) return;
    const ctx = getContext(false);
    if (!ctx || ctx.state !== 'running') {
      scheduleNextAmbientDetail();
      return;
    }

    const now = ctx.currentTime + 0.02;
    const roll = Math.random();
    if (roll < 0.55) {
      // Distant quill pen writing short notation in another corner of the archive
      triggerDistantQuillScratch(
        ctx,
        ambientMasterGain,
        now,
        2 + Math.floor(Math.random() * 3),
        0.72
      );
    } else {
      // Gentle turn of an aged leaf on a nearby desk
      triggerSoftPaperRustle(ctx, ambientMasterGain, now, 0.22 + Math.random() * 0.18, 0.024);
    }

    scheduleNextAmbientDetail();
  }, delayMs);
}

export function stopArchiveAmbient() {
  ambientActive = false;
  if (ambientEventTimer !== null) {
    window.clearTimeout(ambientEventTimer);
    ambientEventTimer = null;
  }

  const ctx = audioCtx;
  if (ctx && ambientMasterGain) {
    const now = ctx.currentTime;
    try {
      ambientMasterGain.gain.cancelScheduledValues(now);
      ambientMasterGain.gain.setTargetAtTime(0.0001, now, 0.12);
    } catch {
      // Ignore gain cleanup errors
    }
  }

  const oldBed = ambientBedSource;
  const oldLfo = ambientLfo;
  const oldGain = ambientMasterGain;
  ambientBedSource = null;
  ambientLfo = null;
  ambientMasterGain = null;

  if (typeof window !== 'undefined') {
    window.setTimeout(() => {
      try {
        oldBed?.stop();
        oldLfo?.stop();
        oldBed?.disconnect();
        oldLfo?.disconnect();
        oldGain?.disconnect();
      } catch {
        // Already stopped
      }
    }, 320);
  }
}

export function syncArchiveAmbient(enabled: boolean) {
  ambientEnabledFlag = enabled;
  if (!enabled || (typeof document !== 'undefined' && document.hidden)) {
    stopArchiveAmbient();
    return;
  }

  const ctx = getContext(false);
  if (!ctx || ctx.state !== 'running') {
    return;
  }

  if (ambientActive) return;
  ambientActive = true;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.65, now + 0.85);
  master.connect(ctx.destination);
  ambientMasterGain = master;

  // Quiet breathing bed of aged paper rustle
  const bed = ctx.createBufferSource();
  bed.buffer = getLongPaperNoiseBuffer(ctx);
  bed.loop = true;

  const bedFilter = ctx.createBiquadFilter();
  bedFilter.type = 'bandpass';
  bedFilter.frequency.setValueAtTime(1050, now);
  bedFilter.Q.setValueAtTime(0.85, now);

  const bedGain = ctx.createGain();
  bedGain.gain.setValueAtTime(0.013, now);

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.16, now);
  lfoGain.gain.setValueAtTime(0.006, now);
  lfo.connect(lfoGain);
  lfoGain.connect(bedGain.gain);

  bed.connect(bedFilter);
  bedFilter.connect(bedGain);
  bedGain.connect(master);

  bed.start(now);
  lfo.start(now);
  ambientBedSource = bed;
  ambientLfo = lfo;

  scheduleNextAmbientDetail();
}

export function playFolderOpenAmbient(enabled: boolean, variant: 'epoch' | 'dossier' = 'epoch') {
  if (!enabled) return;
  const ctx = getContext(true);
  if (!ctx) return;

  const trigger = () => {
    const now = ctx.currentTime;

    // 1. Thick kraft folder cover lift & desk slide
    const coverNoise = ctx.createBufferSource();
    coverNoise.buffer = getLongPaperNoiseBuffer(ctx);
    const coverFilter = ctx.createBiquadFilter();
    coverFilter.type = 'bandpass';
    coverFilter.frequency.setValueAtTime(variant === 'epoch' ? 520 : 680, now);
    coverFilter.frequency.exponentialRampToValueAtTime(
      variant === 'epoch' ? 1480 : 1750,
      now + 0.24
    );
    coverFilter.Q.setValueAtTime(1.15, now);

    const coverGain = ctx.createGain();
    coverGain.gain.setValueAtTime(0.001, now);
    coverGain.gain.linearRampToValueAtTime(variant === 'epoch' ? 0.085 : 0.068, now + 0.045);
    coverGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    coverNoise.connect(coverFilter);
    coverFilter.connect(coverGain);
    coverGain.connect(ctx.destination);
    coverNoise.start(now, Math.random() * 1.8, 0.38);

    // 2. Soft cardboard folder spine settles onto the wooden desk
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(145, now);
    thud.frequency.exponentialRampToValueAtTime(62, now + 0.09);
    thudGain.gain.setValueAtTime(0.038, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.11);

    // 3. Inner archival sheet rustle
    triggerSoftPaperRustle(
      ctx,
      ctx.destination,
      now + 0.09,
      variant === 'epoch' ? 0.32 : 0.24,
      variant === 'epoch' ? 0.048 : 0.036
    );

    // 4. Distant quill pen scribble echoing softly after the folder opens
    triggerDistantQuillScratch(
      ctx,
      ctx.destination,
      now + 0.24,
      variant === 'epoch' ? 3 : 2,
      variant === 'epoch' ? 0.85 : 0.65
    );
  };

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        trigger();
        syncArchiveAmbient(enabled);
      })
      .catch(() => {});
  } else {
    trigger();
    syncArchiveAmbient(enabled);
  }
}
