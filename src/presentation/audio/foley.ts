// Handcrafted procedural tabletop foley & musical stingers.
// Zero audio files: every sound is synthesized from pre-baked noise buffers,
// resonant modal filters, and warm FM/bell oscillators.

import type { AudioRig } from "./engine";
import type { MomentBeat, SfxEvent, SurfaceMaterial } from "./index";

interface ContinuousLoop {
  stop: () => void;
}

let activeFuse: ContinuousLoop | null = null;
let activeSecret: ContinuousLoop | null = null;

export function stopAllContinuous(): void {
  activeFuse?.stop();
  activeFuse = null;
  activeSecret?.stop();
  activeSecret = null;
}

function noiseBurst(
  rig: AudioRig,
  opts: {
    pink?: boolean;
    at?: number;
    duration: number;
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
    gain: number;
    attack?: number;
    pan?: number;
  },
) {
  const { ctx } = rig;
  const t0 = opts.at ?? ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = opts.pink ? rig.pinkNoise : rig.whiteNoise;
  // Offset slightly per call so consecutive impacts never phase-lock.
  const offset = (t0 * 17.3) % Math.max(0.05, src.buffer.duration - opts.duration - 0.05);

  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType;
  filter.frequency.setValueAtTime(opts.freqStart, t0);
  if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(40, opts.freqEnd),
      t0 + opts.duration,
    );
  }
  filter.Q.value = opts.q ?? 1.2;

  const env = ctx.createGain();
  const atk = opts.attack ?? 0.004;
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(opts.gain, t0 + atk);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);

  const out = rig.panner(opts.pan ?? 0);
  src.connect(filter);
  filter.connect(env);
  env.connect(out);
  src.start(t0, Math.max(0, offset), opts.duration + 0.02);
}

function tone(
  rig: AudioRig,
  opts: {
    type?: OscillatorType;
    freq: number;
    freqEnd?: number;
    at?: number;
    duration: number;
    gain: number;
    attack?: number;
    pan?: number;
    detune?: number;
  },
) {
  const { ctx } = rig;
  const t0 = opts.at ?? ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(opts.freq, t0);
  if (opts.detune) osc.detune.value = opts.detune;
  if (opts.freqEnd && opts.freqEnd !== opts.freq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(25, opts.freqEnd),
      t0 + opts.duration,
    );
  }
  const env = ctx.createGain();
  const atk = opts.attack ?? 0.006;
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(opts.gain, t0 + atk);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);

  const out = rig.panner(opts.pan ?? 0);
  osc.connect(env);
  env.connect(out);
  osc.start(t0);
  osc.stop(t0 + opts.duration + 0.02);
}

// ---------------------------------------------------------------------------
// Card stock foley
// ---------------------------------------------------------------------------

function playDeal(rig: AudioRig) {
  const now = rig.ctx.currentTime;
  // Crisp 4-card riffle onto the tabletop.
  for (let i = 0; i < 4; i++) {
    const at = now + i * 0.055;
    const pan = -0.25 + i * 0.16;
    noiseBurst(rig, {
      pink: true,
      at,
      duration: 0.075,
      filterType: "bandpass",
      freqStart: 1500 + i * 160,
      freqEnd: 720,
      q: 1.8,
      gain: 0.14 - i * 0.012,
      attack: 0.003,
      pan,
    });
    // Soft table settle thud on the final card.
    if (i === 3) {
      tone(rig, {
        type: "triangle",
        freq: 145,
        freqEnd: 68,
        at: at + 0.03,
        duration: 0.07,
        gain: 0.12,
        attack: 0.002,
      });
    }
  }
}

function playFlip(rig: AudioRig) {
  const now = rig.ctx.currentTime;
  // Initial finger lift + paper flex.
  noiseBurst(rig, {
    pink: true,
    at: now,
    duration: 0.11,
    filterType: "bandpass",
    freqStart: 950,
    freqEnd: 2300,
    q: 1.4,
    gain: 0.13,
    attack: 0.008,
  });
  // Crisp linen snap at the mid-turn peak.
  noiseBurst(rig, {
    pink: false,
    at: now + 0.13,
    duration: 0.055,
    filterType: "highpass",
    freqStart: 2200,
    freqEnd: 1100,
    q: 1.1,
    gain: 0.09,
    attack: 0.002,
  });
  // Subtle settling thump onto the deck stack.
  tone(rig, {
    type: "sine",
    freq: 155,
    freqEnd: 78,
    at: now + 0.24,
    duration: 0.065,
    gain: 0.09,
    attack: 0.003,
  });
}

function playDiscard(rig: AudioRig, velocity = 0.8, pan = -0.3) {
  const v = Math.max(0.4, Math.min(1.8, velocity));
  const dur = Math.max(0.11, 0.2 - v * 0.045);
  noiseBurst(rig, {
    pink: true,
    duration: dur,
    filterType: "bandpass",
    freqStart: 850 + v * 520,
    freqEnd: 380,
    q: 1.2,
    gain: Math.min(0.24, 0.13 * v),
    attack: 0.006,
    pan,
  });
}

function playUi(rig: AudioRig, kind: "tap" | "toggle" | "sheet" | "back" = "tap") {
  const now = rig.ctx.currentTime;
  if (kind === "sheet") {
    noiseBurst(rig, {
      pink: true,
      duration: 0.09,
      filterType: "lowpass",
      freqStart: 620,
      freqEnd: 1100,
      q: 0.9,
      gain: 0.08,
      attack: 0.01,
    });
    return;
  }
  const base = kind === "back" ? 310 : kind === "toggle" ? 540 : 440;
  tone(rig, {
    type: "triangle",
    freq: base,
    freqEnd: base * (kind === "back" ? 0.78 : 1.14),
    at: now,
    duration: 0.042,
    gain: 0.075,
    attack: 0.002,
  });
  noiseBurst(rig, {
    pink: false,
    at: now,
    duration: 0.018,
    filterType: "bandpass",
    freqStart: 2800,
    q: 2.2,
    gain: 0.045,
    attack: 0.001,
  });
}

// ---------------------------------------------------------------------------
// Physics-synced 3D Dice & Coin acoustics
// ---------------------------------------------------------------------------

const SURFACE_DICE: Record<
  SurfaceMaterial,
  { bodyHz: number; clickHz: number; decay: number; q: number }
> = {
  wood: { bodyHz: 215, clickHz: 1850, decay: 0.075, q: 2.4 },
  felt: { bodyHz: 145, clickHz: 920, decay: 0.06, q: 1.4 },
  stone: { bodyHz: 390, clickHz: 3100, decay: 0.09, q: 4.2 },
  ice: { bodyHz: 620, clickHz: 4200, decay: 0.11, q: 5.5 },
  sand: { bodyHz: 170, clickHz: 1350, decay: 0.055, q: 1.6 },
  metal: { bodyHz: 480, clickHz: 3600, decay: 0.1, q: 5.0 },
};

function playDiceImpact(
  rig: AudioRig,
  energy: number,
  hit: "table" | "wall" | "die",
  pan: number,
) {
  const e = Math.max(0.12, Math.min(1, energy));
  const now = rig.ctx.currentTime;
  const profile = SURFACE_DICE[rig.surface];

  if (hit === "die") {
    // Crisp resin/enamel clack between two dice.
    tone(rig, {
      type: "triangle",
      freq: 1920 + e * 420,
      freqEnd: 1280,
      at: now,
      duration: 0.032,
      gain: 0.12 * e,
      attack: 0.001,
      pan,
    });
    noiseBurst(rig, {
      pink: false,
      at: now,
      duration: 0.024,
      filterType: "bandpass",
      freqStart: 3600,
      q: 3.5,
      gain: 0.14 * e,
      attack: 0.001,
      pan,
    });
    return;
  }

  const wallScale = hit === "wall" ? 0.78 : 1;
  // Low tabletop resonance thud.
  tone(rig, {
    type: "sine",
    freq: profile.bodyHz * (0.94 + e * 0.14),
    freqEnd: profile.bodyHz * 0.56,
    at: now,
    duration: profile.decay * (0.7 + 0.5 * e),
    gain: 0.2 * e * wallScale,
    attack: 0.0015,
    pan,
  });
  // Crisp contact click.
  noiseBurst(rig, {
    pink: false,
    at: now,
    duration: 0.03 + e * 0.025,
    filterType: "bandpass",
    freqStart: profile.clickHz * (0.9 + e * 0.25),
    freqEnd: profile.clickHz * 0.65,
    q: profile.q,
    gain: 0.18 * e * wallScale,
    attack: 0.001,
    pan,
  });
}

function playCoinPing(
  rig: AudioRig,
  baseHz: number,
  gain: number,
  duration: number,
  pan: number,
) {
  const now = rig.ctx.currentTime;
  // Classic struck-coin inharmonic partial ratios.
  const partials = [1, 2.32, 3.87];
  const weights = [0.6, 0.28, 0.12];
  for (let i = 0; i < partials.length; i++) {
    tone(rig, {
      type: "sine",
      freq: baseHz * partials[i],
      at: now,
      duration: duration / (1 + i * 0.45),
      gain: gain * weights[i],
      attack: 0.001,
      pan,
    });
  }
}

function playCoinBounce(rig: AudioRig, energy: number, pan: number) {
  const e = Math.max(0.2, Math.min(1, energy));
  const metalBase =
    rig.surface === "ice" || rig.surface === "metal" ? 2780 : 2320;
  playCoinPing(rig, metalBase, 0.18 * e, 0.26, pan);
  tone(rig, {
    type: "sine",
    freq: 190,
    freqEnd: 85,
    duration: 0.055,
    gain: 0.12 * e,
    attack: 0.0015,
    pan,
  });
}

function playCoinSpiral(rig: AudioRig, rate: number, pan: number) {
  const r = Math.max(0, Math.min(1, rate));
  const hz = 2250 + r * 680;
  playCoinPing(rig, hz, 0.055 + r * 0.03, 0.055, pan);
}

function playCoinSettle(rig: AudioRig, pan: number) {
  playCoinPing(rig, 2560, 0.12, 0.34, pan);
}

// ---------------------------------------------------------------------------
// Musical stingers, Poké Ball, Fuse & Secret
// ---------------------------------------------------------------------------

function playChord(
  rig: AudioRig,
  notes: readonly number[],
  opts: {
    step?: number;
    duration: number;
    gain: number;
    type?: OscillatorType;
  },
) {
  const now = rig.ctx.currentTime;
  const step = opts.step ?? 0.055;
  notes.forEach((freq, i) => {
    tone(rig, {
      type: opts.type ?? "triangle",
      freq,
      at: now + i * step,
      duration: opts.duration,
      gain: opts.gain,
      attack: 0.008,
      pan: (i - (notes.length - 1) / 2) * 0.22,
    });
  });
}

function playMoment(rig: AudioRig, beat: MomentBeat) {
  const now = rig.ctx.currentTime;
  switch (beat) {
    case "nat20":
      // Radiant major-9th tavern harp/bell swell (C5 E5 G5 B5 D6).
      playChord(rig, [523.25, 659.25, 783.99, 987.77, 1174.66], {
        step: 0.048,
        duration: 0.85,
        gain: 0.11,
        type: "triangle",
      });
      break;
    case "nat1":
      // Low muted bronze toll.
      tone(rig, {
        type: "sawtooth",
        freq: 146.83,
        freqEnd: 110,
        at: now,
        duration: 0.48,
        gain: 0.09,
        attack: 0.01,
      });
      tone(rig, {
        type: "triangle",
        freq: 138.59,
        freqEnd: 98,
        at: now + 0.07,
        duration: 0.55,
        gain: 0.1,
        attack: 0.01,
      });
      break;
    case "boss":
      // War-drum sub-bass impact + resonant fifth.
      tone(rig, {
        type: "sine",
        freq: 105,
        freqEnd: 42,
        at: now,
        duration: 0.52,
        gain: 0.24,
        attack: 0.004,
      });
      tone(rig, {
        type: "triangle",
        freq: 110,
        at: now + 0.04,
        duration: 0.65,
        gain: 0.08,
        attack: 0.02,
      });
      tone(rig, {
        type: "triangle",
        freq: 164.81,
        at: now + 0.06,
        duration: 0.65,
        gain: 0.07,
        attack: 0.02,
      });
      break;
    case "badge":
    case "levelup":
      playChord(rig, [440, 554.37, 659.25, 880], {
        step: 0.065,
        duration: 0.65,
        gain: 0.11,
        type: "triangle",
      });
      break;
    case "heal":
      playChord(rig, [587.33, 739.99, 880], {
        step: 0.05,
        duration: 0.45,
        gain: 0.09,
        type: "sine",
      });
      break;
    case "hurt":
      tone(rig, {
        type: "sine",
        freq: 130,
        freqEnd: 62,
        at: now,
        duration: 0.18,
        gain: 0.18,
        attack: 0.003,
      });
      tone(rig, {
        type: "sine",
        freq: 98,
        freqEnd: 52,
        at: now + 0.11,
        duration: 0.2,
        gain: 0.14,
        attack: 0.003,
      });
      break;
    case "pot":
      playCoinPing(rig, 2400, 0.1, 0.2, -0.15);
      setTimeout(() => playCoinPing(rig, 2680, 0.09, 0.2, 0.15), 70);
      break;
    case "cashout":
      [0, 65, 130, 195].forEach((ms, i) => {
        setTimeout(
          () => playCoinPing(rig, 2280 + i * 190, 0.11, 0.26, -0.3 + i * 0.2),
          ms,
        );
      });
      break;
    case "complete":
      playChord(rig, [392.0, 493.88, 587.33, 783.99], {
        step: 0.08,
        duration: 1.0,
        gain: 0.11,
        type: "triangle",
      });
      break;
  }
}

function playBall(
  rig: AudioRig,
  step: "throw" | "wobble" | "catch" | "break",
  index = 0,
) {
  const now = rig.ctx.currentTime;
  if (step === "throw") {
    noiseBurst(rig, {
      pink: true,
      duration: 0.18,
      filterType: "bandpass",
      freqStart: 600,
      freqEnd: 1900,
      q: 1.5,
      gain: 0.14,
      attack: 0.01,
    });
    return;
  }
  if (step === "wobble") {
    tone(rig, {
      type: "sine",
      freq: 290 + index * 28,
      freqEnd: 190,
      at: now,
      duration: 0.12,
      gain: 0.12,
      attack: 0.004,
      pan: index % 2 === 0 ? -0.25 : 0.25,
    });
    return;
  }
  if (step === "catch") {
    // Crisp lock click + triumphant 3-note star chime.
    noiseBurst(rig, {
      pink: false,
      at: now,
      duration: 0.025,
      filterType: "highpass",
      freqStart: 2800,
      gain: 0.12,
      attack: 0.001,
    });
    playChord(rig, [587.33, 739.99, 1174.66], {
      step: 0.07,
      duration: 0.72,
      gain: 0.11,
      type: "triangle",
    });
    return;
  }
  // Break free: sharp shell pop + descending burst.
  noiseBurst(rig, {
    pink: false,
    at: now,
    duration: 0.16,
    filterType: "bandpass",
    freqStart: 2200,
    freqEnd: 420,
    q: 1.1,
    gain: 0.18,
    attack: 0.002,
  });
  tone(rig, {
    type: "sawtooth",
    freq: 360,
    freqEnd: 120,
    at: now,
    duration: 0.24,
    gain: 0.09,
    attack: 0.004,
  });
}

function handleFuse(rig: AudioRig, phase: "start" | "stop" | "boom") {
  if (phase === "stop" || phase === "boom") {
    activeFuse?.stop();
    activeFuse = null;
  }
  if (phase === "start") {
    activeFuse?.stop();
    const { ctx } = rig;
    const src = ctx.createBufferSource();
    src.buffer = rig.whiteNoise;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 4200;
    bp.Q.value = 2.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.048, ctx.currentTime + 0.08);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(rig.dry);
    src.start();
    activeFuse = {
      stop() {
        try {
          gain.gain.cancelScheduledValues(ctx.currentTime);
          gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
          src.stop(ctx.currentTime + 0.12);
        } catch {
          /* already stopped */
        }
      },
    };
    return;
  }
  if (phase === "boom") {
    const now = rig.ctx.currentTime;
    tone(rig, {
      type: "sine",
      freq: 140,
      freqEnd: 34,
      at: now,
      duration: 0.55,
      gain: 0.28,
      attack: 0.003,
    });
    noiseBurst(rig, {
      pink: true,
      at: now,
      duration: 0.45,
      filterType: "lowpass",
      freqStart: 1600,
      freqEnd: 140,
      q: 0.9,
      gain: 0.26,
      attack: 0.003,
    });
  }
}

function handleSecret(rig: AudioRig, phase: "hold" | "release") {
  activeSecret?.stop();
  activeSecret = null;
  if (phase === "release") {
    tone(rig, {
      type: "sine",
      freq: 520,
      freqEnd: 380,
      duration: 0.09,
      gain: 0.055,
      attack: 0.004,
    });
    return;
  }
  // Soft warm glass chime shimmer on secret wax-seal break.
  const now = rig.ctx.currentTime;
  tone(rig, {
    type: "sine",
    freq: 587.33,
    at: now,
    duration: 0.24,
    gain: 0.06,
    attack: 0.015,
  });
  tone(rig, {
    type: "sine",
    freq: 880,
    at: now + 0.03,
    duration: 0.28,
    gain: 0.045,
    attack: 0.018,
  });
}

export function performFoley(rig: AudioRig, event: SfxEvent): void {
  switch (event.kind) {
    case "deal":
      playDeal(rig);
      break;
    case "flip":
      playFlip(rig);
      break;
    case "discard":
      playDiscard(rig, event.velocity, event.pan);
      break;
    case "ui":
      playUi(rig, event.tone);
      break;
    case "dice":
      playDiceImpact(rig, event.energy, event.hit, event.pan);
      break;
    case "coin-bounce":
      playCoinBounce(rig, event.energy, event.pan);
      break;
    case "coin-spiral":
      playCoinSpiral(rig, event.rate, event.pan);
      break;
    case "coin-settle":
      playCoinSettle(rig, event.pan);
      break;
    case "moment":
      playMoment(rig, event.beat);
      break;
    case "ball":
      playBall(rig, event.step, event.index);
      break;
    case "fuse":
      handleFuse(rig, event.phase);
      break;
    case "secret":
      handleSecret(rig, event.phase);
      break;
  }
}
