import { useEffect, useRef, useState } from 'react';
import map from '../floormap.json';
import { project } from '../project.config';
import { cover, frameUrls, type Box, type Manifest } from '../lib/media';
import { freeOn, storeysAt } from '../lib/inventory';
import { useApp } from '../lib/store';
import { Clouds } from './Clouds'; import { Player } from '../lib/warp'; import { filmRig } from '../lib/shots';

const floors = (map as unknown as { floors: Record<string, [number, number][]> }).floors;
const { width: IW, height: IH } = project.film;
const FOCUS: [number, number] = [0.66, 0.46];
const captions = [
  { from: 0.24, to: 0.35, title: 'A peninsula of its own', text: 'Emaar Oceanfront reaches out from DHA Phase 8, with the Arabian Sea on three sides.' },
  { from: 0.39, to: 0.56, title: 'The ground is ready', text: 'Podium first, with the lobby, gymnasium and pool deck. Then the homes begin.' },
  { from: 0.62, to: 0.84, title: 'Floor by floor', text: 'Six homes on each level, every one with its own balcony.' },
];

export function Film({ m }: { m: Manifest }) {
  const wrap = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), progress = useRef(0);
  const [box, setBox] = useState<Box>({ x: 0, y: 0, w: 0, h: 0 }), [u, setU] = useState(0), [ready, setReady] = useState(0);
  const { stage, floor, set } = useApp(); const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const film = new Player(canvas.current!, frameUrls('film', m.film), filmRig), n = m.film.length - 1, need = Math.min(8, m.film.length); let id = 0, shown = -1, lw = 0, lh = 0, then = performance.now(), moved = 0, was = -1;
    const iv = setInterval(() => { setReady(Math.min(1, film.loaded / need)); if (film.loaded >= need) clearInterval(iv); }, 60); void film.load();
    const tick = (now: number) => {
      id = requestAnimationFrame(tick); const el = wrap.current, c = canvas.current; if (!el || !c) return; const dt = Math.min(0.1, Math.max(0, now - then) / 1000); then = now;
      const r = el.getBoundingClientRect(), span = r.height - innerHeight; if (r.bottom < 0) return; const t = Math.max(0, Math.min(1, -r.top / (span * 0.9)));
      if (Math.abs(t - was) > 1e-5) { was = t; moved = now; }
      const goal = now - moved > 160 ? Math.round(t * n) / n : t;   // once scrolling stops, drift onto the nearest rendered frame, which is the sharpest
      const d = goal - progress.current; progress.current += Math.abs(d) < 0.00005 ? d : d * (1 - Math.exp(-dt * 10)); const p = progress.current;
      film.draw(p, (w, h) => cover(w, h, IW, IH, ...FOCUS));
      if (c.width !== lw || c.height !== lh) { lw = c.width; lh = c.height; const b = cover(lw, lh, IW, IH, ...FOCUS), s = c.clientWidth / lw; setBox({ x: b.x * s, y: b.y * s, w: b.w * s, h: b.h * s }); }
      if (Math.abs(p - shown) > 0.004 || (p === 1) !== (shown === 1)) { shown = p; setU(p); }
    };
    id = requestAnimationFrame(tick); return () => { cancelAnimationFrame(id); clearInterval(iv); film.stop(); };
  }, [m]);

  const storeys = storeysAt(u), picking = u > 0.985, active = hover ?? floor, free = freeOn(active);
  const poly = (f: number) => floors[f].map((p) => p.join(',')).join(' ');
  const label = floors[active][3];
  return (
    <section ref={wrap} className="film" id="tower" aria-label="The tower">
      <div className="film-pin">
        <canvas ref={canvas} className="film-canvas" role="img" aria-label="The tower rising beside the sea at Emaar Oceanfront" />
        <Clouds progress={progress} />
        <div className="shade" style={{ opacity: u > 0.2 ? 1 : 0 }} aria-hidden="true" />
        <header className="opening" style={{ opacity: Math.max(0, 1 - u / 0.07), visibility: u > 0.08 ? 'hidden' : 'visible' }}>
          <h1>{project.name}</h1><p>{project.tagline}</p>
          <span className="cue">{ready < 1 ? 'Preparing the view' : 'Scroll to come down through the clouds'}<i style={{ transform: `scaleX(${ready})` }} /></span>
        </header>
        {captions.map((c) => <div key={c.title} className={`caption ${u > c.from && u < c.to ? 'on' : ''}`} aria-hidden={!(u > c.from && u < c.to)}><h2>{c.title}</h2><p>{c.text}</p></div>)}
        <div className={`counter ${u > 0.38 && u < 0.975 ? 'on' : ''}`} aria-hidden="true"><Digits n={storeys} /><span>storeys up</span></div>

        <svg className={`floors ${picking && stage === 'film' ? 'on' : ''}`} viewBox={`0 0 ${IW} ${IH}`} style={{ left: box.x, top: box.y, width: box.w, height: box.h }} onPointerLeave={() => setHover(null)} aria-hidden="true">
          <defs><linearGradient id="beam"><stop offset="0" stopColor="#ffd9a0" stopOpacity="0" /><stop offset=".35" stopColor="#ffe6bd" stopOpacity=".9" /><stop offset=".65" stopColor="#ffe6bd" stopOpacity=".9" /><stop offset="1" stopColor="#ffd9a0" stopOpacity="0" /></linearGradient></defs>
          {picking && <g className="beam"><polygon points={poly(active)} /><rect x={floors[active][0][0] - 210} width={floors[active][3][0] - floors[active][0][0] + 420} y={(floors[active][1][1] + floors[active][6][1]) / 2 - 1} height="2" fill="url(#beam)" /></g>}
          {Object.keys(floors).map((f) => <polygon key={f} className="hit" points={poly(+f)} onPointerEnter={() => setHover(+f)} onClick={() => { setHover(null); set({ floor: +f, stage: 'flying', home: 'A', room: 'living', time: 1 }); }} />)}
          {picking && <text x={label[0] + 26} y={label[1] + 14}>{active}</text>}
        </svg>
        <div className={`picker ${picking && stage === 'film' ? 'on' : ''}`} inert={!(picking && stage === 'film')}>
          <h2>Choose your floor</h2>
          <p className="big">Floor {active}</p>
          <p>{free === 0 ? 'No homes available on this floor' : `${free} of 6 homes available`}</p>
          <label className="slider"><span>Move up or down the tower</span><input type="range" min={1} max={project.floors.typical} value={floor} onChange={(e) => { setHover(null); set({ floor: +e.target.value }); }} /></label>
          <div className="row"><button className="btn" onClick={() => set({ stage: 'flying', home: 'A', room: 'living', time: 1 })}>Step inside</button><button className="btn ghost" onClick={() => set({ stage: 'plate' })}>See the floor plan</button></div>
        </div>
      </div>
    </section>
  );
}
function Digits({ n }: { n: number }) {
  return <b>{String(n).padStart(2, '0').split('').map((d, i) => <span key={i} className="digit"><span style={{ transform: `translateY(${-10 * +d}%)` }}>{'0123456789'.split('').map((x) => <em key={x}>{x}</em>)}</span></span>)}</b>;
}
