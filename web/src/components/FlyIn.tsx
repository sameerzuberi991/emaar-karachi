import { useEffect, useRef } from 'react';
import { Player } from '../lib/warp'; import { flyRig } from '../lib/shots'; import { cover, frameUrls, reducedMotion, type Manifest } from '../lib/media';
import { bandOf } from '../lib/inventory'; import { project } from '../project.config'; import { useApp } from '../lib/store';
/** Plays the approach to the chosen floor, then hands over to the interior. */
export function FlyIn({ m }: { m: Manifest }) {
  const ref = useRef<HTMLCanvasElement>(null); const { floor, set } = useApp();
  useEffect(() => {
    const band = bandOf(floor).id, urls = frameUrls(`fly/${band}`, m.fly[band] ?? []); let id = 0, t0 = 0, done = false;
    const finish = () => { if (!done) { done = true; set({ stage: 'residence' }); } };
    if (reducedMotion() || !urls.length) { finish(); return; }
    const begin = performance.now(), s = new Player(ref.current!, urls, flyRig(band), 40); void s.load(8);
    const tick = (now: number) => {
      id = requestAnimationFrame(tick); const box = (t: number) => (w: number, h: number) => cover(w, h, project.film.width, project.film.height, 0.66 + (0.5 - 0.66) * t, 0.46 + 0.04 * t);
      if (!t0) { s.draw(0, box(0)); if (s.loaded === urls.length || now - begin > 3500) t0 = now; else return; }
      const t = Math.min(1, (now - t0) / 2800); s.draw(t, box(t));
      if (t === 1) finish();
    };
    id = requestAnimationFrame(tick); return () => { cancelAnimationFrame(id); s.stop(); };
  }, [floor, m, set]);
  return <canvas ref={ref} className="fly" role="img" aria-label={`Flying up to floor ${floor}`} />;
}
