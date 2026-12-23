import { useEffect, useRef, type RefObject } from 'react';
/** Eased progress (0..1) of a pinned section. Runs only while the section is on screen; also written to --p for CSS. */
export function useScrub(ref: RefObject<HTMLElement | null>, fn: (p: number, near: boolean) => void, ease = 0.16, frames = 0) {
  const cb = useRef(fn); cb.current = fn;
  useEffect(() => {
    const el = ref.current; if (!el) return; let id = 0, p = -1, was = -1, moved = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = () => {
      id = requestAnimationFrame(tick); const r = el.getBoundingClientRect(), near = r.top < innerHeight * 1.6 && r.bottom > -innerHeight * 0.6; if (!near) { cb.current(Math.max(0, p), false); return; }
      const t = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))); if (Math.abs(t - was) > 1e-5) { was = t; moved = performance.now(); }
      const goal = frames && performance.now() - moved > 160 ? Math.round(t * frames) / frames : t;   // at rest, settle on a rendered frame
      if (p < 0 || calm) p = goal; else { const d = goal - p; p += Math.abs(d) < 0.0005 ? d : d * ease; } el.style.setProperty('--p', p.toFixed(4)); cb.current(p, true);
    };
    tick(); return () => cancelAnimationFrame(id);
  }, [ref, ease, frames]);
}
export const span = (p: number, a: number, b: number) => Math.max(0, Math.min(1, (p - a) / (b - a)));
export const smooth = (t: number) => t * t * (3 - 2 * t);
