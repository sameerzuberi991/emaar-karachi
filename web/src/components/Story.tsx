import { useEffect, useMemo, useRef, useState } from 'react';
import { amenities, homes, project, story } from '../project.config'; import { clock, num, statusOf } from '../lib/inventory'; import { cover, fitCanvas, frameUrls, url, type Manifest } from '../lib/media'; import { Player } from '../lib/warp'; import { tourRig } from '../lib/shots'; import { quad } from '../lib/gl'; import { FRAG } from '../lib/pano'; import { plans } from '../lib/plans'; import { smooth, span, useScrub } from '../lib/scroll'; import { useApp } from '../lib/store';

type Beat = { from: number; to: number; title: string; text: string };
const Beats = ({ list, p }: { list: Beat[]; p: number }) => <>{list.map((b) => { const on = p >= b.from && p < b.to; return <div key={b.title} className={`caption ${on ? 'on' : ''}`} aria-hidden={!on}><h2>{b.title}</h2><p>{b.text}</p></div>; })}</>;
/** Re-render only when a caption or a coarse step changes, not on every frame. */
function useStep(n: number) { const [v, set] = useState(0), last = useRef(-1); return [v, (p: number) => { const s = Math.round(p * n) / n; if (s !== last.current) { last.current = s; set(s); } }] as const; }

export function ModelStory({ m }: { m: Manifest }) {
  const el = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), play = useRef<Player | null>(null), idle = useRef(true), [p, step] = useStep(100);
  useEffect(() => () => { play.current?.stop(); play.current = null; }, [m]);
  useScrub(el, (q, near) => {
    const c = cv.current; if (!c) return; if (!near) { if (!idle.current) { idle.current = true; play.current?.rest(); } return; } idle.current = false;
    play.current ??= new Player(c, frameUrls('tour', m.tour), tourRig, 14); void play.current.load(); step(q);
    // the home starts to one side of the words, then centres before it grows past the edge of the picture
    const shift = 0.1 * (1 - smooth(span(q, 0, 0.27))), tall = cv.current!.clientWidth < cv.current!.clientHeight;
    play.current.draw(q, (w, h) => { const k = tall ? (h * 0.62) / 810 : Math.max(w / 1440, h / 810), W = 1440 * k, H = 810 * k; return { x: (w - W) / 2 + (tall ? 0 : w * shift), y: (h - H) / 2 - (tall ? h * 0.08 : 0), w: W, h: H }; }, tall ? 0.16 * smooth(span(q, 0.1, 0.24)) : 0);
  }, 0.16, m.tour.length - 1);
  if (!m.tour.length) return null;
  return <section ref={el} className="pin-s model-s" id="model"><div className="pin"><canvas ref={cv} role="img" aria-label="Cutaway model of the show home, seen from the sea side" /><div className="shade" style={{ opacity: Math.min(1, 0.35 + p) }} aria-hidden="true" /><Beats list={story.model} p={p} /></div></section>;
}

export function EveningStory() {
  const el = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), [p, step] = useStep(150), set = useApp((s) => s.set), locked = useApp((s) => s.stage !== 'film');
  const gl = useRef<null | { q: NonNullable<ReturnType<typeof quad>>; tex: Map<string, WebGLTexture>; ask: Set<string> }>(null), dead = useRef(false), drawn = useRef(''), line = useRef<Promise<unknown>>(Promise.resolve());
  useScrub(el, (q, near) => {
    const c = cv.current; if (!c || dead.current || locked) return;
    if (!near) { const g = gl.current; if (g && g.tex.size) { g.tex.forEach((t) => g.q.gl.deleteTexture(t)); g.tex.clear(); g.ask.clear(); drawn.current = ''; } return; }
    if (!gl.current) { const k = quad(c, FRAG); if (!k) { dead.current = true; return; } gl.current = { q: k, tex: new Map(), ask: new Set() }; }
    const g = gl.current, want = (k: string) => { if (!g.ask.has(k)) { g.ask.add(k); // one large image at a time, decoded off the main thread, so scrolling never waits
      line.current = line.current.then(async () => { if (!g.ask.has(k)) return; try { const r = await fetch(url(k + '.webp')); if (!r.ok) throw 0; const im = await createImageBitmap(await r.blob()); await new Promise(requestAnimationFrame); if (g.ask.has(k)) { g.tex.set(k, g.q.texture(im)); drawn.current = ''; } im.close(); } catch { g.ask.delete(k); } }); } return g.tex.get(k); };
    step(q); const time = 3 * smooth(span(q, 0.08, 0.92)), t = Math.min(2, Math.floor(time)), any = (f: (i: number) => string, i: number) => want(f(i)) ?? [0, 1, 2, 3].map((j) => g.tex.get(f(j))).find(Boolean), I = (i: number) => `panos/living_${i}`, V = (i: number) => `views/high_${i}`;
    [t, t + 1, 0, 1, 2, 3].forEach((i) => { want(I(i)); want(V(i)); }); const ia = any(I, t), ib = any(I, t + 1), va = any(V, t), vb = any(V, t + 1); if (!ia || !ib || !va || !vb) return;
    const { w, h } = fitCanvas(c), key = `${w}${h}${q.toFixed(4)}`; if (key === drawn.current) return; drawn.current = key; const k = smooth(span(q, 0.02, 0.62)), asp = w / h;
    g.q.draw({ mt: time - t, tr: 0, yaw: 2.65 - 2.15 * k, pitch: -0.1 + 0.07 * k, fov: (asp < 1 ? 1.4 : 1.2) - 0.16 * span(q, 0.6, 1), asp }, { ia, ib, va, vb, ja: ia, jb: ib });
  });
  return <section ref={el} className="pin-s eve-s" id="evening"><div className="pin"><canvas ref={cv} role="img" aria-label="The living room as afternoon turns to night" /><div className="shade" aria-hidden="true" /><Beats list={story.evening} p={p} /><p className="big-clock" aria-hidden="true">{clock(3 * smooth(span(p, 0.08, 0.92)))}</p><button className={`btn enter ${p > 0.8 ? 'on' : ''}`} tabIndex={p > 0.8 ? 0 : -1} onClick={() => set({ stage: 'residence', floor: 17, home: 'A', room: 'living', time: 1 })}>Look around this room</button></div></section>;
}

const types = ['Type A+', 'Type C+', 'Type E+', 'Type F+'].map((label) => { const same = homes.filter((h) => h.label === label); let free = 0, first: { floor: number; id: string } | null = null; for (let f = project.floors.typical; f >= 1; f--) for (const s of same) if (statusOf(f, s.id) === 'available') { free++; first ??= { floor: f, id: s.id }; } return { ...same[0], free, first }; });
/** Four floor plans that draw themselves, one after another, as you scroll. */
export function PlansStory() {
  const el = useRef<HTMLElement>(null), set = useApp((s) => s.set), [i, setI] = useState(0), svgs = useRef<(SVGSVGElement | null)[]>([]);
  useScrub(el, (q) => {
    const x = Math.min(3.999, q * 4), n = Math.floor(x); if (n !== i) setI(n);
    svgs.current.forEach((s, k) => { if (!s) return; const d = k < n ? 1 : k > n ? 0 : k === 0 && q < 0.02 ? 0.12 : smooth(span(x - n, 0, 0.55)), out = k === n && n < 3 ? span(x - n, 0.88, 1) : 0; s.style.setProperty('--d', String(d)); s.style.opacity = String(k === n ? 1 - out : 0); s.style.transform = `translateY(${-30 * out}px) rotate(${(1 - d) * -1.5}deg) scale(${0.96 + 0.04 * d})`; });
  });
  const t = types[i], jump = (k: number) => { const e = el.current!; window.scrollTo({ top: e.offsetTop + (e.offsetHeight - innerHeight) * ((k + 0.62) / 4), behavior: 'smooth' }); };
  return (
    <section ref={el} className="pin-s plans-s" id="homes" data-light><div className="pin">
      <div className="plans-t"><h2>Four homes, one horizon</h2><p className="count" key={i}><b>{t.beds}</b><span>bedroom{t.beds > 1 ? 's' : ''}<small>{t.label}</small></span></p><p className="facts">{num(t.unit)} sq ft, plus a {t.balcony} sq ft balcony. {t.free} available across the tower.</p>
        <button className="btn" onClick={() => t.first && set({ stage: 'plan', floor: t.first.floor, home: t.first.id })}>Open this plan</button>
        <div className="tabs" role="group" aria-label="Home types">{types.map((x, k) => <button key={x.label} aria-pressed={k === i} onClick={() => jump(k)}>{x.label.replace('Type ', '')}</button>)}</div></div>
      <div className="draws" aria-hidden="true">{types.map((x, k) => { const pl = plans[x.label]; return <svg key={x.label} ref={(n) => { svgs.current[k] = n; }} viewBox={pl.box.join(' ')} style={{ ['--k' as string]: pl.box[2] / 500 }}>{pl.rooms.map((r, j) => <polygon key={j} pathLength={1} className={r.kind ?? 'room'} style={{ ['--o' as string]: j / pl.rooms.length }} points={r.poly.map((a) => a.join(',')).join(' ')} />)}</svg>; })}</div>
    </div></section>);
}

export function PlaceStory({ m }: { m: Manifest }) {
  const el = useRef<HTMLElement>(null), [p, step] = useStep(60); useScrub(el, (q) => step(q)); const near = m.film.reduce((a, b) => (Math.abs(b - 26) < Math.abs(a - 26) ? b : a), m.film[0] ?? 0), src = m.stills.includes('aerial') ? url('stills/aerial.webp') : frameUrls('film', [near])[0], k = span(p, 0.55, 0.85);
  return <section ref={el} className="pin-s place-s" id="place" data-light={p < 0.4 ? '' : undefined}><div className="pin"><h2 className="place-h">Where the city meets the sea</h2><figure><img src={src} alt="The peninsula seen from above the sea, with the towers at its tip" loading="lazy" /></figure><div className={`place-t ${p > 0.5 ? 'on' : ''}`}><p>Emaar Oceanfront covers 75 acres in DHA Phase 8. More than 1,000 families already live here.</p><ul>{project.nearby.map((x) => <li key={x.what}><b>{Math.round(x.n * smooth(k))}</b> minutes {x.what}</li>)}</ul></div></div></section>;
}

export function LifeStory({ m }: { m: Manifest }) {
  const el = useRef<HTMLElement>(null), [p, step] = useStep(120), cv = useRef<HTMLCanvasElement>(null), last = useRef<unknown>(null); const img = useMemo(() => { const i = new Image(); i.src = m.stills.includes('pool') ? url('stills/pool.webp') : frameUrls('film', [m.film.at(-1) ?? 0])[0]; return i; }, [m]);
  useScrub(el, (q, near) => { step(q); const c = cv.current; if (!near || !c || !img.complete || !img.naturalWidth) return; const { w, h } = fitCanvas(c), key = `${q.toFixed(3)} ${w} ${h}`; if (key === last.current) return; last.current = key; const z = 1.18 - 0.18 * q, b = cover(w, h, img.naturalWidth, img.naturalHeight, 0.45, 0.6), g = c.getContext('2d')!; g.drawImage(img, w / 2 + (b.x - w / 2) * z, h / 2 + (b.y - h / 2) * z, b.w * z, b.h * z); });
  const n = Math.min(amenities.length - 1, Math.floor(p * amenities.length));
  return <section ref={el} className="pin-s life-s" id="life"><div className="pin"><canvas ref={cv} role="img" aria-label="The pool deck beside the tower" /><div className="life-t"><h2>Downstairs, every day</h2><ul>{amenities.map((a, k) => <li key={a.title} className={k === n ? 'on' : ''}><h3>{a.title}</h3><p>{a.text}</p></li>)}</ul></div></div></section>;
}
