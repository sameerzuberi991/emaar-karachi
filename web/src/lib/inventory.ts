import { homes, project, type Status } from '../project.config';
/** Sample availability. Deterministic so every visitor sees the same numbers; replace with a CRM feed. */
export function statusOf(floor: number, homeId: string): Status {
  const h = homes.findIndex((x) => x.id === homeId);
  if (h < 0 || floor < 1 || floor > project.floors.typical) throw new Error(`Unknown home ${homeId} on floor ${floor}`);
  let x = (floor * 374761393 + h * 668265263) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  const r = ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  return r < 0.5 ? 'available' : r < 0.62 ? 'reserved' : 'sold';
}
export const floorHomes = (floor: number) => homes.map((h) => ({ ...h, status: statusOf(floor, h.id) }));
export const freeOn = (floor: number) => floorHomes(floor).filter((h) => h.status === 'available').length;
export const bandOf = (floor: number) => project.fly.bands.find((b) => floor >= b.from && floor <= b.to)!;
export const sqm = (sqft: number) => Math.round(sqft * 0.092903);
export const num = (n: number) => n.toLocaleString('en-US');
/** How many storeys stand at film position u. */
export function storeysAt(u: number) {
  const t = project.floors.typical + project.floors.penthouse, p = (u - project.film.buildStart) / (project.film.buildEnd - project.film.buildStart);
  return Math.max(0, Math.min(t, Math.floor(((p - 0.04) / 0.76) * (t + 0.5))));
}
export function clock(t: number) {
  const m = project.evening.minutes, i = Math.min(m.length - 2, Math.floor(t)), v = Math.round(m[i] + (m[i + 1] - m[i]) * (t - i));
  return `${((Math.floor(v / 60) + 11) % 12) + 1}:${String(v % 60).padStart(2, '0')} ${v >= 720 ? 'pm' : 'am'}`;
}
