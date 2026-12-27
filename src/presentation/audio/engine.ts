// Lazy procedural Web Audio engine: master dynamics bus, per-surface
// procedurally generated room reverb, pre-baked noise buffers, and clean
// lifecycle handling (visibility suspend/resume, mute, graceful no-op).

import { resolveSurface, type SfxEvent, type SurfaceMaterial } from "./index";
import { performFoley, stopAllContinuous } from "./foley";

export interface AudioRig {
  ctx: AudioContext;
  dry: GainNode;
  wet: GainNode;
  whiteNoise: AudioBuffer;
  pinkNoise: AudioBuffer;
  surface: SurfaceMaterial;
  panner(pan: number): AudioNode;
}

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let dryBus: GainNode | null = null;
let wetSend: GainNode | null = null;
let convolver: ConvolverNode | null = null;
let whiteNoise: AudioBuffer | null = null;
let pinkNoise: AudioBuffer | null = null;
let reverbSurface: SurfaceMaterial | null = null;
let engineMuted = false;
let visibilityBound = false;

const AudioCtor: typeof AudioContext | undefined =
  typeof window !== "undefined"
    ? window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    : undefined;

/** Deterministic pseudo-random generator for noise buffers & IRs (never
 * touches Math.random or game state). */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNoiseBuffers(ac: AudioContext) {
  const len = Math.floor(ac.sampleRate * 1.2);
  const rand = mulberry32(0x51de0e57);
  const white = ac.createBuffer(1, len, ac.sampleRate);
  const pink = ac.createBuffer(1, len, ac.sampleRate);
  const wData = white.getChannelData(0);
  const pData = pink.getChannelData(0);
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    b3 = 0,
    b4 = 0,
    b5 = 0,
    b6 = 0;
  for (let i = 0; i < len; i++) {
    const w = rand() * 2 - 1;
    wData[i] = w;
    // Paul Kellet's pink noise filter
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return { white, pink };
}

const ROOM_PROFILES: Record<
  SurfaceMaterial,
  { seconds: number; decay: number; wet: number; damp: number }
> = {
  wood: { seconds: 0.24, decay: 3.4, wet: 0.16, damp: 0.55 },
  felt: { seconds: 0.34, decay: 3.8, wet: 0.18, damp: 0.32 },
  stone: { seconds: 0.58, decay: 2.3, wet: 0.28, damp: 0.78 },
  ice: { seconds: 0.52, decay: 2.5, wet: 0.26, damp: 0.88 },
  sand: { seconds: 0.22, decay: 4.0, wet: 0.12, damp: 0.48 },
  metal: { seconds: 0.42, decay: 2.8, wet: 0.22, damp: 0.82 },
};

function buildImpulseResponse(ac: AudioContext, surface: SurfaceMaterial) {
  const p = ROOM_PROFILES[surface];
  const len = Math.max(256, Math.floor(ac.sampleRate * p.seconds));
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  const rand = mulberry32(0x1337 + surface.charCodeAt(0) * 97);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, p.decay);
      const raw = (rand() * 2 - 1) * env;
      lp = lp + p.damp * (raw - lp);
      data[i] = lp * 0.65;
    }
  }
  return buf;
}

function ensureContext(): AudioRig | null {
  if (!AudioCtor || engineMuted) return null;
  try {
    if (!ctx) {
      ctx = new AudioCtor();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      masterGain = ctx.createGain();
      // Softly mixed so foley enhances conversation at a table without startling.
      masterGain.gain.value = 0.62;

      dryBus = ctx.createGain();
      dryBus.gain.value = 1.0;

      wetSend = ctx.createGain();
      wetSend.gain.value = 0.16;

      convolver = ctx.createConvolver();

      dryBus.connect(comp);
      wetSend.connect(convolver);
      convolver.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(ctx.destination);

      const buffers = createNoiseBuffers(ctx);
      whiteNoise = buffers.white;
      pinkNoise = buffers.pink;

      if (!visibilityBound && typeof document !== "undefined") {
        visibilityBound = true;
        document.addEventListener("visibilitychange", () => {
          if (!ctx) return;
          if (document.hidden) {
            stopAllContinuous();
            if (ctx.state === "running") void ctx.suspend().catch(() => {});
          } else if (!engineMuted && ctx.state === "suspended") {
            void ctx.resume().catch(() => {});
          }
        });
      }
    }

    const surface = resolveSurface();
    if (convolver && wetSend && reverbSurface !== surface) {
      reverbSurface = surface;
      convolver.buffer = buildImpulseResponse(ctx, surface);
      wetSend.gain.value = ROOM_PROFILES[surface].wet;
    }

    if (!dryBus || !wetSend || !whiteNoise || !pinkNoise) return null;

    const ac = ctx;
    const dry = dryBus;
    const wet = wetSend;
    return {
      ctx: ac,
      dry,
      wet,
      whiteNoise,
      pinkNoise,
      surface,
      panner(pan: number): AudioNode {
        const clamped = Math.max(-0.85, Math.min(0.85, pan || 0));
        if (typeof ac.createStereoPanner === "function") {
          const p = ac.createStereoPanner();
          p.pan.value = clamped;
          p.connect(dry);
          p.connect(wet);
          return p;
        }
        return dry;
      },
    };
  } catch {
    return null;
  }
}

export function setEngineMuted(muted: boolean): void {
  engineMuted = muted;
  if (muted) {
    stopAllContinuous();
    if (ctx && ctx.state === "running") void ctx.suspend().catch(() => {});
  } else if (
    ctx &&
    ctx.state === "suspended" &&
    (typeof document === "undefined" || !document.hidden)
  ) {
    void ctx.resume().catch(() => {});
  }
}

export function unlockEngine(): void {
  if (engineMuted) return;
  const rig = ensureContext();
  if (!rig) return;
  if (rig.ctx.state === "suspended") {
    void rig.ctx.resume().catch(() => {});
  }
}

export function dispatchSfx(event: SfxEvent): void {
  if (engineMuted) return;
  if (event.kind === "fuse" && event.phase === "stop") {
    stopAllContinuous();
    return;
  }
  const rig = ensureContext();
  if (!rig) return;
  if (rig.ctx.state === "suspended") {
    void rig.ctx.resume().catch(() => {});
  }
  performFoley(rig, event);
}
