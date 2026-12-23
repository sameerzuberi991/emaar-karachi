import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { project } from './project.config'; import { reducedMotion, setVersion, useManifest } from './lib/media'; import { useApp, type Stage } from './lib/store';
import { Film } from './components/Film'; import { FlyIn } from './components/FlyIn'; import { Residence } from './components/Residence'; import { FloorPlate, HomePlan } from './components/Plans'; import { VisitDialog } from './components/Visit'; import { Sections } from './components/Sections';

export function App() {
  const { m, error } = useManifest(); if (m) setVersion(m.version); const { stage, visit, set } = useApp(); const lenis = useRef<Lenis | null>(null), [menu, setMenu] = useState(false), [light, setLight] = useState(false); const inside = stage !== 'film';
  useEffect(() => { if (!m || reducedMotion()) return; const l = new Lenis({ lerp: 0.12, wheelMultiplier: 0.9 }); lenis.current = l; let id = 0; const t = (n: number) => { l.raf(n); id = requestAnimationFrame(t); }; id = requestAnimationFrame(t); return () => { cancelAnimationFrame(id); l.destroy(); lenis.current = null; }; }, [m]);
  useEffect(() => { document.documentElement.classList.toggle('locked', inside || !!visit); if (inside || visit) lenis.current?.stop(); else lenis.current?.start(); }, [inside, visit]);
  // dark menu text while a light section is under the header
  useEffect(() => { const f = () => { const y = 40, on = !inside && [...document.querySelectorAll('[data-light]')].some((e) => { const r = e.getBoundingClientRect(); return r.top <= y && r.bottom > y; }); setLight(on); }; const id = setInterval(f, 150); return () => clearInterval(id); }, [inside]);
  // browser Back steps out of the tower instead of leaving the site
  useEffect(() => {
    let prev: Stage = useApp.getState().stage; const un = useApp.subscribe((s) => { if (s.stage === prev) return; const from = prev; prev = s.stage; if (s.stage !== 'flying' && s.stage !== (history.state?.stage ?? 'film')) { if (from === 'film' || history.state?.stage) history.pushState({ stage: s.stage }, ''); else history.pushState({ stage: s.stage }, ''); } });
    const pop = (e: PopStateEvent) => { const st = (e.state?.stage ?? 'film') as Stage; prev = st; set({ stage: st }); }; const esc = (e: KeyboardEvent) => { const s = useApp.getState(); if (e.key === 'Escape' && !s.visit && s.stage !== 'film') set({ stage: s.stage === 'plan' ? 'plate' : 'film' }); };
    addEventListener('popstate', pop); addEventListener('keydown', esc); return () => { un(); removeEventListener('popstate', pop); removeEventListener('keydown', esc); };
  }, [set]);
  const go = (id: string) => { setMenu(false); set({ stage: 'film' }); requestAnimationFrame(() => { const el = document.getElementById(id); if (!el) return; lenis.current?.start(); if (lenis.current) lenis.current.scrollTo(el, { duration: 1.6, force: true }); else el.scrollIntoView(); }); };
  const floors = () => { setMenu(false); set({ stage: 'film' }); requestAnimationFrame(() => { const f = document.getElementById('tower')!, y = f.offsetTop + f.offsetHeight - innerHeight - 4; lenis.current?.start(); if (lenis.current) lenis.current.scrollTo(y, { duration: 2.4, force: true }); else scrollTo(0, y); }); };
  if (error) return <main className="fatal"><h1>{project.name}</h1><p>{error}</p></main>; if (!m) return null;
  return (
    <>
      <header className={`nav ${menu ? 'open' : ''} ${light && !menu ? 'light' : ''}`}>
        <button className="brand" onClick={() => go('tower')}>{project.name}</button><button className="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
        <nav aria-label="Main"><button onClick={floors}>Choose a floor</button><button onClick={() => go('homes')}>Homes</button><button onClick={() => go('place')}>Location</button><button onClick={() => go('life')}>Amenities</button><button className="btn" onClick={() => { setMenu(false); set({ visit: {} }); }}>Book a visit</button></nav>
      </header>
      <main inert={inside}><Film m={m} /><Sections m={m} onFloors={floors} /></main>
      {stage === 'flying' && <FlyIn m={m} />}{stage === 'residence' && <Residence m={m} />}{stage === 'plate' && <FloorPlate />}{stage === 'plan' && <HomePlan m={m} />}
      <VisitDialog /><p className="disclaimer">{project.disclaimer}</p>
    </>
  );
}
