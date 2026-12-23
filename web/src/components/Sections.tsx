import { project } from '../project.config'; import { frameUrls, url, type Manifest } from '../lib/media'; import { useApp } from '../lib/store'; import { EveningStory, LifeStory, ModelStory, PlaceStory, PlansStory } from './Story';
export function Sections({ m, onFloors }: { m: Manifest; onFloors: () => void }) {
  const set = useApp((s) => s.set), end = m.stills.includes('dusk') ? url('stills/dusk.webp') : frameUrls('film', [m.film.at(-1) ?? 0])[0];
  return (
    <><ModelStory m={m} /><EveningStory /><PlansStory /><PlaceStory m={m} /><LifeStory m={m} />
      <section className="end-s" id="end"><img src={end} alt="" loading="lazy" /><div><h2>See it from your own floor</h2><div className="row"><button className="btn" onClick={() => set({ visit: {} })}>Book a visit</button><button className="btn ghost" onClick={onFloors}>Choose a floor</button></div></div></section>
      <footer><p>{project.name}, {project.place}</p><p>{project.disclaimer} Home types and areas are from a published Emaar brochure. The floor count is estimated from its drawings. Models and materials from Poly Haven.</p></footer>
    </>);
}
