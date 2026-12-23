import { useEffect, useMemo, useRef, useState } from 'react';
import { homes, plateOutline } from '../project.config'; import { floorHomes, num, sqm } from '../lib/inventory'; import { centre, plans } from '../lib/plans'; import { Sequence, fitCanvas, frameUrls, type Manifest } from '../lib/media'; import { useApp } from '../lib/store';
const pts = (p: [number, number][], f = -1) => p.map(([x, y]) => `${x},${y * f}`).join(' ');
const word = { available: 'Available', reserved: 'Reserved', sold: 'Sold' } as const;

export function FloorPlate() {
  const { floor, set } = useApp(); const list = floorHomes(floor); const [hot, setHot] = useState<string | null>(null); const open = (id: string) => set({ home: id, stage: 'plan' });
  return (
    <div className="sheet plate" role="region" aria-label={`Homes on floor ${floor}`}>
      <div className="sheet-side">
        <button className="back" onClick={() => set({ stage: 'film' })}>Back to the tower</button>
        <h2>Floor {floor}</h2><p>{list.filter((h) => h.status === 'available').length} of 6 homes available. Choose one to see its plan.</p>
        <ul className="homes">{list.map((h) => <li key={h.id}><button data-status={h.status} className={hot === h.id ? 'hot' : ''} onPointerEnter={() => setHot(h.id)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(h.id)} onBlur={() => setHot(null)} onClick={() => open(h.id)}><b>{h.id}</b><span>{h.beds} bedroom{h.beds > 1 ? 's' : ''}<small>{h.faces}</small></span><span className="num">{num(h.unit)} sq ft<small>{word[h.status]}</small></span></button></li>)}</ul>
        <div className="stepper"><button className="btn ghost" disabled={floor <= 1} onClick={() => set({ floor: floor - 1 })}>Floor below</button><button className="btn ghost" disabled={floor >= 20} onClick={() => set({ floor: floor + 1 })}>Floor above</button></div>
      </div>
      <svg viewBox="-29 -19 58 40" className="plate-svg" aria-hidden="true">
        <polygon points={pts(plateOutline)} className="slab" />
        {list.map((h) => { const [x, y] = centre(h.outline); return <g key={h.id} data-status={h.status} className={`unit ${hot === h.id ? 'hot' : ''}`} onPointerEnter={() => setHot(h.id)} onPointerLeave={() => setHot(null)} onClick={() => open(h.id)}><polygon points={pts(h.outline)} /><text x={x} y={-y - 0.2}>{h.id}</text><text x={x} y={-y + 1.5} className="s">{h.beds} bed</text></g>; })}
        <text x="0" y="0.6" className="core">Lifts and lobby</text><text x="0" y="18.6" className="sea">Arabian Sea</text>
      </svg>
    </div>
  );
}

export function HomePlan({ m }: { m: Manifest }) {
  const { floor, home, set } = useApp(); const h = homes.find((x) => x.id === home)!, st = floorHomes(floor).find((x) => x.id === home)!.status, plan = plans[h.label], svg = useRef<SVGSVGElement>(null); const show = h.label === 'Type F+' && m.tour.length > 0; const [mode, setMode] = useState<'plan' | 'model'>('plan'); useEffect(() => setMode('plan'), [home]);
  const [saved, setSaved] = useState('');
  async function download() {
    const s = svg.current!; const c = s.cloneNode(true) as SVGSVGElement; const [, , w, hh] = plan.box, W = 2000, H = Math.round((W * hh) / w); c.setAttribute('width', String(W)); c.setAttribute('height', String(H)); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const src = s.querySelectorAll('polygon,text'), dst = c.querySelectorAll('polygon,text'); src.forEach((n, i) => { const k = getComputedStyle(n), d = dst[i] as SVGElement; for (const p of ['fill', 'stroke', 'stroke-width', 'font-size', 'font-family', 'text-anchor', 'font-weight']) d.style.setProperty(p, k.getPropertyValue(p)); });
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); await im.decode();
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H + 220; const g = cv.getContext('2d')!; g.fillStyle = '#f2f6f5'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0); g.fillStyle = '#0c2b33'; g.font = '600 46px Figtree Variable, sans-serif'; g.fillText(`Emaar Karachi, floor ${floor}, home ${home} (${h.label})`, 60, H + 80); g.font = '32px Figtree Variable, sans-serif'; g.fillText(`${num(h.unit)} sq ft home, ${h.balcony} sq ft balcony. Room sizes in feet. Concept drawing, not to scale.`, 60, H + 140);
    const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = `emaar-karachi-floor-${floor}-home-${home}.png`; a.click(); setSaved('Plan downloaded');
  }
  const unit = plan.box[2];
  return (
    <div className="sheet plan" role="region" aria-label={`Home ${home} on floor ${floor}`}>
      <div className="sheet-side">
        <button className="back" onClick={() => set({ stage: 'plate' })}>Back to floor {floor}</button>
        <h2>Home {home}</h2><p>{h.beds} bedroom{h.beds > 1 ? 's' : ''}, {h.label.toLowerCase().replace('type ', 'type ').replace(/([a-z])\+$/, (s) => s.toUpperCase())}. Faces {h.faces[0].toLowerCase() + h.faces.slice(1)}.</p>
        <dl><div><dt>Home</dt><dd>{num(h.unit)} sq ft<small>{sqm(h.unit)} sq m</small></dd></div><div><dt>Balcony</dt><dd>{h.balcony} sq ft<small>{sqm(h.balcony)} sq m</small></dd></div><div><dt>Status</dt><dd data-status={st}>{word[st]}</dd></div></dl>
        <div className="col">{st === 'sold' ? <button className="btn" onClick={() => set({ stage: 'plate' })}>See other homes on this floor</button> : <button className="btn" onClick={() => set({ visit: { floor, home } })}>Book a visit</button>}<button className="btn ghost" onClick={() => void download()}>Download the plan</button>{home === 'A' && <button className="btn ghost" onClick={() => set({ stage: 'flying', room: 'living' })}>Walk through this home</button>}</div>
        <p className="fine" role="status">{saved || 'Areas and room sizes are from the published brochure and may change.'}</p>
      </div>
      <div className="sheet-main">
        {show && <div className="toggle" role="group" aria-label="View"><button aria-pressed={mode === 'plan'} onClick={() => setMode('plan')}>Plan</button><button aria-pressed={mode === 'model'} onClick={() => setMode('model')}>Model</button></div>}
        {mode === 'model' ? <Model m={m} /> : <svg ref={svg} viewBox={plan.box.join(' ')} className="plan-svg" role="img" aria-label={`Plan: ${plan.rooms.filter((r) => r.size).map((r) => `${r.name} ${r.size} feet`).join(', ')}`} style={{ ['--k' as string]: unit / 500 }}>
          {plan.rooms.map((r, i) => <polygon key={i} className={r.kind ?? 'room'} points={pts(r.poly, 1)} />)}
          {plan.rooms.map((r, i) => { const [x, y] = centre(r.poly), big = !r.kind; if (!big && r.kind !== 'balcony') return null; return <text key={i} x={x} y={y}><tspan x={x}>{r.name}</tspan>{r.size && <tspan x={x} dy="1.25em" className="d">{r.size.replace('x', '×')} ft</tspan>}</text>; })}
        </svg>}
        {mode === 'plan' && <p className="key"><span className="wet">Bathrooms</span><span className="service">Maid’s room, store, laundry</span><span className="balcony">Balcony</span></p>}
      </div>
    </div>
  );
}
function Model({ m }: { m: Manifest }) {
  const ref = useRef<HTMLCanvasElement>(null), [t, setT] = useState(0), seq = useMemo(() => new Sequence(frameUrls('tour', m.tour)), [m]), val = useRef(0); val.current = t;
  useEffect(() => { let id = 0, cur = 0; void seq.load(); const tick = () => { id = requestAnimationFrame(tick); cur += (val.current - cur) * 0.14; const c = ref.current, im = seq.at(cur); if (!c || !im) return; const { w, h } = fitCanvas(c), g = c.getContext('2d')!, s = Math.min(w / im.width, h / im.height); g.clearRect(0, 0, w, h); g.drawImage(im, (w - im.width * s) / 2, (h - im.height * s) / 2, im.width * s, im.height * s); }; tick(); return () => { cancelAnimationFrame(id); seq.stop(); }; }, [seq]);
  return <div className="model"><canvas ref={ref} role="img" aria-label="Cutaway model of the living room, kitchen, dining area and main bedroom" /><label className="slider"><span>Move closer</span><input type="range" min={0} max={1} step={0.01} value={t} onChange={(e) => setT(+e.target.value)} /></label></div>;
}
