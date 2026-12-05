/* Обратная связь: 8-битные звуки и очередь тостов. */
import { editorState } from './state';
import type { ToastItem, ToastKind } from './types';

/* ---------- звук ---------- */
let AC: AudioContext | null = null;
let master: GainNode | null = null;

type AudioCtor = typeof AudioContext;

function audioCtor(): AudioCtor | undefined {
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext
  );
}

export function actx(): AudioContext | null {
  if (!editorState.sound) return null;
  try {
    const Ctor = audioCtor();
    if (!Ctor) return null;
    if (!AC) {
      AC = new Ctor();
      master = AC.createGain();
      master.gain.value = 0.14;
      master.connect(AC.destination);
    }
    if (AC.state === 'suspended') void AC.resume();
    return AC;
  } catch {
    return null;
  }
}

export function blip(
  f: number,
  d?: number,
  type?: OscillatorType,
  g?: number,
  when?: number
): void {
  const c = actx();
  if (!c || !master) return;
  d = d || 0.06;
  type = type || 'square';
  g = g == null ? 1 : g;
  when = when || 0;

  const t = c.currentTime + when;
  const o = c.createOscillator();
  const gn = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.exponentialRampToValueAtTime(0.5 * g, t + 0.008);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(gn);
  gn.connect(master);
  o.start(t);
  o.stop(t + d + 0.03);
}

const sTick = (): void => blip(740, 0.03, 'square', 0.22);
const sPick = (): void => blip(880, 0.05, 'triangle', 0.8);
const sToggle = (): void => blip(600, 0.04, 'square', 0.5);
const sErr = (): void => blip(140, 0.14, 'sawtooth', 0.6);
const sUndo = (): void => {
  blip(392, 0.05, 'square', 0.7);
  blip(262, 0.06, 'square', 0.7, 0.055);
};
const sRedo = (): void => {
  blip(262, 0.05, 'square', 0.7);
  blip(392, 0.06, 'square', 0.7, 0.055);
};
const sClear = (): void => blip(196, 0.13, 'sawtooth', 0.5);
const sOk = (): void => {
  blip(523, 0.07, 'square', 0.7);
  blip(659, 0.07, 'square', 0.7, 0.07);
  blip(784, 0.1, 'square', 0.7, 0.14);
};
const sRand = (): void => {
  for (let i = 0; i < 4; i++) {
    blip(330 * Math.pow(1.26, Math.floor(Math.random() * 5)), 0.07, 'square', 0.6, i * 0.06);
  }
};

export const audio = {
  actx,
  blip,
  tick: sTick,
  pick: sPick,
  toggle: sToggle,
  err: sErr,
  undo: sUndo,
  redo: sRedo,
  clear: sClear,
  ok: sOk,
  rand: sRand
};

/* ---------- тосты ---------- */
type ToastListener = (item: ToastItem) => void;

const toastListeners = new Set<ToastListener>();
let toastId = 0;

export function toast(msg: string, type: ToastKind = 'info'): void {
  const item: ToastItem = { id: ++toastId, msg, type };
  for (const fn of toastListeners) fn(item);
}

export function subscribeToasts(fn: ToastListener): () => void {
  toastListeners.add(fn);
  return () => {
    toastListeners.delete(fn);
  };
}
