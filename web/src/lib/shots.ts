import type { Rig, V3 } from './warp';
/** The camera moves used in blender/scripts (film_pose, fly_pose, tour). Keep both sides the same. */
const clamp = (t: number) => Math.max(0, Math.min(1, t)), mix = (a: V3, b: V3, t: number) => a.map((v, i) => v + (b[i] - v) * t) as V3;
export const ease = (t: number) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
const HERO: [V3, V3] = [[88, -178, 40], [-22, 0, 50]], fz = (i: number) => 12 + (i - 1) * 3.6;
export const filmRig: Rig = { tan: 18 / 35, ground: 2, towers: true, shot: (u) => {
  const k = ease(u / 0.36), v = ease((u - 0.3) / 0.67), p = clamp((u - 0.34) / 0.63), floors = p <= 0.04 ? 0 : Math.min(23, ((p - 0.04) / 0.76) * 23.5);
  return { pos: mix(mix([520, -1500, 760], [122, -190, 62], k), HERO[0], v), tgt: mix(mix([0, 260, 0], [-18, 0, 34], k), HERO[1], v), height: p <= 0.04 ? 0 : Math.min(95, fz(Math.floor(floors) + 1) + 4) };
} };
export const flyRig = (band: string): Rig => { const z = fz(({ low: 4, mid: 11, high: 18 } as Record<string, number>)[band]); return { tan: 18 / 35, ground: 2, towers: true, shot: (k) => {
  const e = ease(k) * 0.55 + k * k * 0.45, mid: V3 = [40, -95, 40 + (z - 40) * 0.75], end: V3 = [15.2, -17.6, z + 1.65]; return { pos: mix(mix(HERO[0], mid, e), mix(mid, end, e), e), tgt: mix(HERO[1], [13.6, -6, z + 1.5], Math.min(1, e * 1.5)) };
} }; };
export const tourRig: Rig = { tan: 18 / 32, ground: 0, towers: false, alpha: true, shot: (t) => { const k = t * t * (3 - 2 * t); return { pos: mix([7.5, -13.5, 17.5], [5.4, -5.2, 5], k), tgt: mix([3.6, 3.4, 0], [4.6, 3.4, 0.9], k) }; } };
