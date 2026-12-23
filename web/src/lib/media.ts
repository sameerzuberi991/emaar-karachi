import { useEffect, useState } from 'react';
/** Written by scripts/media.mjs: which frames exist, so drafts and finals work the same way. */
export interface Manifest { film: number[]; filmLast: number; fly: Record<string, number[]>; tour: number[]; panos: string[]; views: string[]; stills: string[]; version: string }
const base = import.meta.env.BASE_URL + 'media/';
let cache: Promise<Manifest> | null = null;
export const manifest = () => (cache ??= fetch(base + 'manifest.json').then((r) => { if (!r.ok) throw new Error('Media is missing. Run npm run media.'); return r.json(); }));
export function useManifest() {
  const [m, set] = useState<Manifest | null>(null); const [error, setError] = useState('');
  useEffect(() => { manifest().then(set, (e: Error) => setError(e.message)); }, []);
  return { m, error };
}
let v = '';
export const setVersion = (s: string) => { v = '?v=' + s; };
export const url = (p: string) => base + p + v;
const pad = (n: number) => String(n).padStart(4, '0');
export const frameUrls = (dir: string, list: number[]) => list.map((i) => url(`${dir}/${pad(i)}.webp`));

/** Image sequence that loads coarse-to-fine, so scrubbing works long before everything has arrived. */
export class Sequence {
  images: (HTMLImageElement | null)[]; private stopped = false; loaded = 0;
  constructor(public urls: string[], private onLoad?: (s: Sequence) => void) { this.images = urls.map(() => null); }
  async load(parallel = 6) {
    const order: number[] = [], seen = new Set<number>(), n = this.urls.length;
    for (const i of [0, n - 1]) if (!seen.has(i)) { seen.add(i); order.push(i); }
    for (let step = 16; step >= 1; step = step >> 1) for (let i = 0; i < n; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
    const next = async (): Promise<void> => {
      const i = order.shift(); if (i === undefined || this.stopped) return;
      const im = new Image(); im.src = this.urls[i];
      try { await im.decode(); this.images[i] = im; this.loaded++; this.onLoad?.(this); } catch { /* a missing frame falls back to its neighbour */ }
      return next();
    };
    await Promise.all(Array.from({ length: parallel }, next));
  }
  stop() { this.stopped = true; }
  /** Nearest loaded frame to t (0..1). */
  at(t: number) {
    const n = this.images.length, c = Math.round(Math.max(0, Math.min(1, t)) * (n - 1));
    for (let d = 0; d < n; d++) { const a = this.images[c - d] ?? this.images[c + d]; if (a) return a; }
    return null;
  }
}
export interface Box { x: number; y: number; w: number; h: number }
/** Cover-fit with a focal point, so the tower stays in frame on phones. */
export function cover(cw: number, ch: number, iw: number, ih: number, fx = 0.5, fy = 0.5): Box {
  const s = Math.max(cw / iw, ch / ih), w = iw * s, h = ih * s, cl = (v: number, lo: number) => Math.min(0, Math.max(lo, v));
  return { w, h, x: cl(cw / 2 - fx * w, cw - w), y: cl(ch / 2 - fy * h, ch - h) };
}
export function fitCanvas(c: HTMLCanvasElement) {
  const d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return { w, h };
}
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
