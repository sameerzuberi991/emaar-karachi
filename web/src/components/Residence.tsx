import { useEffect, useRef, useState } from 'react';
import { quad } from '../lib/gl'; import { FRAG } from '../lib/pano'; import { fitCanvas, reducedMotion, url, type Manifest } from '../lib/media'; import { bandOf, clock } from '../lib/inventory'; import { project, type RoomId } from '../project.config'; import { useApp } from '../lib/store';
/** Camera positions match CAMS in blender/scripts/interior.py (x east, y north). `start` is the opening view, radians right of due south. */
const rooms: { id: RoomId; name: string; at: [number, number]; start: number; note: string }[] = [
  { id: 'living', name: 'Living room', at: [4.6, 2.35], start: 2.75, note: 'Living and dining run 41 feet along the glass.' },
  { id: 'dining', name: 'Dining', at: [9.3, 3.0], start: 1.2, note: 'A table for six, beside the corner window.' },
  { id: 'kitchen', name: 'Kitchen', at: [5.7, 6.35], start: 3.25, note: 'Open to the living room, with a marble island.' },
  { id: 'bedroom', name: 'Main bedroom', at: [-1.5, 1.7], start: 1.35, note: 'Fourteen feet square, with its own dressing room.' },
  { id: 'balcony', name: 'Balcony', at: [3.6, -1.35], start: 0.35, note: 'Step outside. This is the view from your floor.' },
];
export function Residence({ m }: { m: Manifest }) {
  const { floor, room, time, set } = useApp(); const ref = useRef<HTMLCanvasElement>(null), spots = useRef<HTMLDivElement>(null), panel = useRef<HTMLElement>(null), tabs = useRef<HTMLElement>(null);
  useEffect(() => { tabs.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [room]);
  const [open, setOpen] = useState(false);   // small screens only: the panel is a slim bar until asked for, so the room stays in view
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading'); const live = useRef({ time, room }); live.current = { time, room };
  const look = useRef({ yaw: rooms.find((r) => r.id === room)!.start, pitch: -0.04, vy: 0, vp: 0, fov: 1.25, touched: false }); const info = rooms.find((r) => r.id === room)!;

  useEffect(() => {
    const c = ref.current!; const g = quad(c, FRAG); if (!g) { setState('error'); return; }
    const L = look.current, tex = new Map<string, WebGLTexture>(), busy = new Map<string, Promise<void>>(), band = bandOf(floor).id; let id = 0, dead = false, cur = live.current.room, tr = 0, next: RoomId | null = null, introT = 0;
    const get = (k: string) => { if (!busy.has(k)) busy.set(k, (async () => { const im = new Image(); im.src = url(k + '.webp'); await im.decode(); if (!dead) tex.set(k, g.texture(im)); })()); return busy.get(k)!; };
    const pano = (r: string, t: number) => `panos/${r}_${t}`, view = (t: number) => `views/${band}_${t}`;
    const near = (r: string) => { const t = Math.min(2, Math.floor(live.current.time)); return Promise.allSettled([get(pano(r, t)), get(pano(r, t + 1)), get(view(t)), get(view(t + 1))]).then((x) => { const ok = (i: number) => x[i].status === 'fulfilled'; if (!(ok(0) || ok(1)) || !(ok(2) || ok(3))) throw new Error('room images missing'); }); };
    near(cur).then(() => { if (dead) return; setState('ready'); [0, 1, 2, 3].forEach((t) => { void get(view(t)).catch(() => {}); void get(pano(cur, t)).catch(() => {}); }); }, () => !dead && setState('error'));
    // drag, wheel, keys
    let px = 0, py = 0, down = false;
    const pd = (e: PointerEvent) => { down = true; px = e.clientX; py = e.clientY; c.setPointerCapture(e.pointerId); L.touched = true; setOpen(false); };
    const pm = (e: PointerEvent) => { if (!down) return; const k = L.fov / c.clientHeight; L.vy = -(e.clientX - px) * k; L.vp = (e.clientY - py) * k; L.yaw += L.vy; L.pitch += L.vp; px = e.clientX; py = e.clientY; }, pu = () => { down = false; };
    const wh = (e: WheelEvent) => { e.preventDefault(); L.fov = Math.max(0.7, Math.min(1.45, L.fov + e.deltaY * 0.0008)); };
    const kd = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,button')) return; const s = 0.05; if (e.key === 'ArrowLeft') L.vy = -s; else if (e.key === 'ArrowRight') L.vy = s; else if (e.key === 'ArrowUp') L.vp = s; else if (e.key === 'ArrowDown') L.vp = -s; else return; L.touched = true; e.preventDefault(); };
    c.addEventListener('pointerdown', pd); c.addEventListener('pointermove', pm); c.addEventListener('pointerup', pu); c.addEventListener('pointercancel', pu); c.addEventListener('wheel', wh, { passive: false }); addEventListener('keydown', kd);
    const tick = (now: number) => {
      id = requestAnimationFrame(tick); const w = live.current;
      if (w.room !== cur && !next) { next = w.room; const n = next; near(n).then(() => { if (!dead && next === n) tr = 0.001; }, () => { next = null; }); }
      if (tr > 0 && next) { tr = Math.min(1, tr + 0.035); if (tr === 1) { cur = next; next = null; tr = 0; [0, 1, 2, 3].forEach((t) => void get(pano(cur, t)).catch(() => {})); } }
      if (tr > 0 && next && !down) { const d = rooms.find((r) => r.id === next)!.start - L.yaw; L.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * 0.12; L.pitch += (-0.04 - L.pitch) * 0.12; }   // turn to the new room's best view
      if (!down) { L.yaw += L.vy; L.pitch += L.vp; L.vy *= 0.92; L.vp *= 0.92; }
      if (cur !== rooms[0].id) L.touched = true;
      if (!L.touched && tex.size >= 4 && !reducedMotion()) { introT ||= now; const k = Math.max(0, Math.min(1, (now - introT - 900) / 6500)), e = k * k * (3 - 2 * k); L.yaw = rooms[0].start + (0.5 - rooms[0].start) * e; if (k === 1) L.touched = true; }
      L.pitch = Math.max(-1.1, Math.min(1.1, L.pitch));
      const t = Math.min(2, Math.floor(w.time)), pick = (r: string, i: number) => tex.get(pano(r, i)) ?? [0, 1, 2, 3].map((j) => tex.get(pano(r, j))).find(Boolean), vw = (i: number) => tex.get(view(i)) ?? [0, 1, 2, 3].map((j) => tex.get(view(j))).find(Boolean);
      const ia = pick(cur, t), ib = pick(cur, t + 1), va = vw(t), vb = vw(t + 1); if (!ia || !ib || !va || !vb) return; const { w: W, h: H } = fitCanvas(c), n = next && tr > 0 ? next : cur;
      const asp = W / H, fov = asp < 1 ? L.fov * 1.12 : L.fov, zoom = fov * (1 - 0.18 * Math.sin(tr * Math.PI)); g.draw({ mt: w.time - t, tr: next ? tr : 0, yaw: L.yaw, pitch: L.pitch, fov: zoom, asp }, { ia, ib, va, vb, ja: pick(n, t) ?? ia, jb: pick(n, t + 1) ?? ib });
      const el = spots.current, side = panel.current, from = rooms.find((r) => r.id === cur)!; if (el) for (const s of Array.from(el.children) as HTMLElement[]) {
        const r = rooms.find((x) => x.id === s.dataset.room)!, dx = r.at[0] - from.at[0], dy = r.at[1] - from.at[1], a = Math.atan2(-dx, -dy) - L.yaw, dist = Math.hypot(dx, dy), py2 = -0.5 / Math.max(2, dist) - 0.06;
        const f = 1 / Math.tan(fov / 2), z = Math.cos(a) * Math.cos(L.pitch) + Math.tan(py2) * Math.sin(L.pitch), X = Math.sin(a) / z, Y = (Math.tan(py2) * Math.cos(L.pitch) - Math.cos(a) * Math.sin(L.pitch)) / z, sx = 0.5 + (X * f) / asp / 2, sy = 0.5 - (Y * f) / 2, on = z > 0.1 && sx > 0.03 && sx < 0.97 && sy > 0.12 && sy < 0.9 && !(side && sy * c.clientHeight > side.offsetTop - 24 && sx * c.clientWidth - s.offsetWidth / 2 < side.offsetLeft + side.offsetWidth) && r.id !== cur && !next;
        s.style.visibility = on ? 'visible' : 'hidden'; const half = s.offsetWidth / 2 + 8, x = Math.max(half, Math.min(c.clientWidth - half, sx * c.clientWidth)); s.style.transform = `translate(${x}px,${sy * c.clientHeight}px) translate(-50%,-50%)`; }
    };
    id = requestAnimationFrame(tick);
    return () => { dead = true; cancelAnimationFrame(id); removeEventListener('keydown', kd); c.removeEventListener('pointerdown', pd); c.removeEventListener('pointermove', pm); c.removeEventListener('pointerup', pu); c.removeEventListener('pointercancel', pu); c.removeEventListener('wheel', wh); tex.forEach((t) => g.gl.deleteTexture(t)); };
  }, [floor, m]);
  const go = (id: RoomId) => { look.current.touched = true; set({ room: id }); };
  const ev = project.evening;
  return (
    <div className="residence" role="region" aria-label={`Inside a home on floor ${floor}`}>
      <canvas ref={ref} tabIndex={0} aria-label="360 degree view. Drag or use the arrow keys to look around." />
      <div ref={spots} className="spots">{rooms.map((r) => <button key={r.id} data-room={r.id} onClick={() => go(r.id)}><i />{r.name}</button>)}</div>
      {state === 'loading' && <p className="notice" role="status">Opening the door</p>}
      {state === 'error' && <div className="notice" role="alert"><p>The room view could not load. Check your connection, or look at the floor plan instead.</p><button className="btn" onClick={() => set({ stage: 'plate' })}>See the floor plan</button></div>}
      <aside ref={panel} className={`room-panel ${open ? 'open' : ''} ${state === 'error' ? 'gone' : ''}`}>
        <div className="room-bar"><button className="back" onClick={() => set({ stage: 'film' })}>Back to the tower</button><button className="more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Options'}</button></div>
        <h2>Floor {floor}, {info.name.toLowerCase()}</h2><p>{info.note}</p>
        <label className="slider evening"><span><b>{clock(time)}</b> Slide through the evening</span><input type="range" min={0} max={3} step={0.01} value={time} onChange={(e) => set({ time: +e.target.value })} aria-valuetext={clock(time)} /><small><span>Afternoon</span><span>Sunset {ev.sunset}</span><span>Night</span></small></label>
        <button className="btn" onClick={() => set({ stage: 'plate' })}>See the six homes on this floor</button>
      </aside>
      <nav ref={tabs} className="rooms" aria-label="Rooms">{rooms.map((r) => <button key={r.id} aria-pressed={room === r.id} onClick={() => go(r.id)}>{r.name}</button>)}</nav>
    </div>
  );
}
