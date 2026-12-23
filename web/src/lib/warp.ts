import { quad } from './gl';
import { fitCanvas, type Box } from './media';
/** Plays a rendered camera move at any speed without steps. The camera for every moment is known, so a view between two frames
 *  is built by projecting both onto a rough model of the scene (ground, towers, sky) and re-shooting it from the exact position. */
export type V3 = [number, number, number];
export interface Shot { pos: V3; tgt: V3; height?: number }
export interface Rig { shot: (t: number) => Shot; tan: number; ground: number; towers: boolean; alpha?: boolean }
const FRAG = `uniform sampler2D ta,tb;uniform vec2 size,org,ext;uniform vec3 pm,fm,pa,fa,pb,fb;uniform float w,tn,ground,towers,height,soft;
const float AR=.5625;
void hit(vec3 p,vec3 d,vec3 at,vec2 h,float z0,float z1,inout float t){float c=cos(at.z),s=sin(at.z);p.xy-=at.xy;p.xy=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);d.xy=vec2(c*d.x+s*d.y,-s*d.x+c*d.y);p.z-=z0;vec3 H=vec3(h,z1-z0),i=1./d,a=(vec3(-h,0.)-p)*i,b=(H-p)*i,n=min(a,b),f=max(a,b);float x=max(max(n.x,n.y),n.z),y=min(min(f.x,f.y),f.z);if(x<y&&x>0.)t=min(t,x);}
vec3 look(vec3 q,float inf,vec3 p,vec3 f){vec3 r=normalize(cross(f,vec3(0,0,1))),u=cross(r,f),d=inf>.5?q:q-p;float z=dot(d,f);return vec3(.5+.5*dot(d,r)/z/tn,.5-.5*dot(d,u)/z/tn/AR,z);}
float in1(vec3 c){vec2 e=min(c.xy,1.-c.xy);return c.z>0.?smoothstep(-.002,.004,min(e.x,e.y)):0.;}
vec4 shade(vec2 i);
void main(){vec2 i=(vec2(uv.x,1.-uv.y)*size-org)/ext;if(i.x<0.||i.y<0.||i.x>1.||i.y>1.){o=vec4(0);return;}
o=shade(i);if(soft>0.)o*=smoothstep(0.,soft,min(i.y,1.-i.y));}
vec4 shade(vec2 i){if(w<=.0005)return texture(ta,i);if(w>=.9995)return texture(tb,i);
vec3 r=normalize(cross(fm,vec3(0,0,1))),u=cross(r,fm),d=normalize(fm+(i.x*2.-1.)*tn*r+(1.-i.y*2.)*tn*AR*u);
float t=1e9;if(d.z<-1e-4)t=(ground-pm.z)/d.z;
if(towers>.5){vec2 h=vec2(23.6,13.6);if(height>3.)hit(pm,d,vec3(0),h,0.,min(height,84.),t);if(height>84.)hit(pm,d,vec3(3,0,0),vec2(16,10.7),84.,height,t);
hit(pm,d,vec3(-104,78,.35),h,0.,84.,t);hit(pm,d,vec3(96,92,-.5),h,0.,84.,t);hit(pm,d,vec3(-150,210,.1),h,0.,84.,t);hit(pm,d,vec3(120,235,.5),h,0.,84.,t);
hit(pm,d,vec3(-101,79,.35),vec2(16,10.7),84.,95.,t);hit(pm,d,vec3(99,91,-.5),vec2(16,10.7),84.,95.,t);hit(pm,d,vec3(-147,210,.1),vec2(16,10.7),84.,95.,t);hit(pm,d,vec3(123,236,.5),vec2(16,10.7),84.,95.,t);}
else{hit(pm,d,vec3(-0.080,2.950,0),vec2(0.080,2.850),0.000,2.950,t);hit(pm,d,vec3(1.600,5.880,0),vec2(1.600,0.080),0.000,2.950,t);hit(pm,d,vec3(10.900,5.880,0),vec2(1.600,0.080),0.000,2.950,t);hit(pm,d,vec3(3.120,7.650,0),vec2(0.080,1.850),0.000,2.950,t);hit(pm,d,vec3(9.300,7.650,0),vec2(0.080,1.850),0.000,2.950,t);hit(pm,d,vec3(6.200,9.580,0),vec2(3.300,0.080),0.000,2.950,t);hit(pm,d,vec3(-4.780,2.300,0),vec2(0.080,2.300),0.000,2.950,t);hit(pm,d,vec3(-2.350,4.680,0),vec2(2.350,0.080),0.000,2.950,t);hit(pm,d,vec3(3.620,7.200,0),vec2(0.330,0.950),0.000,2.750,t);hit(pm,d,vec3(6.100,7.350,0),vec2(1.300,0.475),0.000,0.920,t);hit(pm,d,vec3(5.500,9.180,0),vec2(2.200,0.330),0.000,0.920,t);hit(pm,d,vec3(5.500,9.310,0),vec2(2.200,0.185),1.550,2.750,t);hit(pm,d,vec3(9.700,3.500,0),vec2(1.250,0.525),0.010,0.790,t);hit(pm,d,vec3(3.300,4.500,0),vec2(1.600,0.550),0.010,0.590,t);hit(pm,d,vec3(3.300,4.970,0),vec2(1.600,0.150),0.025,0.875,t);hit(pm,d,vec3(4.420,3.350,0),vec2(0.500,0.775),0.010,0.590,t);hit(pm,d,vec3(-3.440,2.250,0),vec2(1.050,1.000),0.020,0.640,t);hit(pm,d,vec3(3.350,2.550,0),vec2(0.675,0.400),0.010,0.330,t);hit(pm,d,vec3(0.280,2.900,0),vec2(0.250,1.500),0.240,0.520,t);}
float inf=t>5e4?1.:0.;vec3 q=inf>.5?d:pm+d*t,a=look(q,inf,pa,fa),b=look(q,inf,pb,fb);float x=in1(a)*(1.-w),y=in1(b)*w;if(x+y<1e-4){x=1.-w;y=w;}
return (texture(ta,clamp(a.xy,.0005,.9995))*x+texture(tb,clamp(b.xy,.0005,.9995))*y)/(x+y);}`;
const dir = (s: Shot): V3 => { const f = s.tgt.map((v, i) => v - s.pos[i]), l = Math.hypot(...f); return f.map((v) => v / l) as V3; };

export class Player {
  loaded = 0; private blobs: (Blob | null)[]; private tex = new Map<number, WebGLTexture>(); private busy = new Set<number>(); private bad = new Set<number>(); private dead = false; private started = false; private last = ''; private px = 0;
  private g: ReturnType<typeof quad>; private flat: CanvasRenderingContext2D | null = null; private bits = new Map<number, ImageBitmap>();
  constructor(private c: HTMLCanvasElement, private urls: string[], private rig: Rig, private keep = 18) { this.blobs = urls.map(() => null); this.g = quad(c, FRAG, !!rig.alpha); if (!this.g) this.flat = c.getContext('2d'); }
  /** Downloads everything, coarse to fine. Files stay compressed; only frames near the playhead are decoded. */
  async load(parallel = 6) {
    if (this.started) return; this.started = true; const n = this.urls.length, order = [...new Set([0, n - 1, ...[16, 8, 4, 2, 1].flatMap((s) => Array.from({ length: Math.ceil(n / s) }, (_, i) => i * s))])];
    const next = async (): Promise<void> => { const i = order.shift(); if (i === undefined || this.dead) return; try { const r = await fetch(this.urls[i]); if (!r.ok) throw 0; this.blobs[i] = await r.blob(); this.loaded++; } catch { this.bad.add(i); } return next(); };
    await Promise.all(Array.from({ length: parallel }, next));
  }
  get ready() { return this.has(0); }
  private has(i: number) { return this.tex.has(i) || this.bits.has(i); }
  private want(i: number) {
    const b = this.blobs[i]; if (!b || this.has(i) || this.busy.has(i) || this.bad.has(i) || this.busy.size >= 4) return; this.busy.add(i);
    createImageBitmap(b).then((im) => { this.busy.delete(i); if (this.dead) { im.close(); return; } if (this.g) { this.tex.set(i, this.g.texture(im)); im.close(); } else this.bits.set(i, im); this.last = ''; }, () => { this.busy.delete(i); this.bad.add(i); });
  }
  /** Draws moment t (0..1). `box` is where the full frame sits on the canvas, in pixels. */
  draw(t: number, box: (w: number, h: number) => Box, soft = 0) {
    const n = this.urls.length, x = Math.max(0, Math.min(1, t)) * (n - 1), way = x >= this.px ? 1 : -1; this.px = x; const base = way > 0 ? Math.floor(x) : Math.ceil(x);
    // the two frames around the playhead first, then ahead in the direction of travel
    for (const k of [0, 1, -1, 2, 3, 4, 5, -2, 6, 7]) { const i = base + k * way; if (i >= 0 && i < n) this.want(i); }
    const near = (from: number, step: number) => { for (let i = from, m = 0; i >= 0 && i < n && m < 40; i += step, m++) { if (this.has(i)) return i; if (m > 1) this.want(i); } return -1; };
    let a = near(Math.floor(x), -1), b = near(Math.ceil(x), 1); if (a < 0) a = b; if (b < 0) b = a; if (a < 0) return false;
    const held = [...this.tex.keys(), ...this.bits.keys()];
    if (held.length > this.keep) for (const i of held.filter((i) => i !== a && i !== b).sort((p, q) => Math.abs(q - x) - Math.abs(p - x)).slice(0, held.length - this.keep)) { const T = this.tex.get(i); if (T) this.g!.gl.deleteTexture(T); this.tex.delete(i); this.bits.get(i)?.close(); this.bits.delete(i); }
    const { w, h } = fitCanvas(this.c), r = box(w, h), key = `${x.toFixed(3)} ${a} ${b} ${w} ${h} ${r.x} ${r.y}`; if (key === this.last) return true; this.last = key; const mix = b > a ? (x - a) / (b - a) : 0;
    if (this.flat) { this.flat.clearRect(0, 0, w, h); this.flat.drawImage(this.bits.get(mix > 0.5 ? b : a)!, r.x, r.y, r.w, r.h); return true; }
    const m = this.rig.shot(b > a ? x / (n - 1) : a / (n - 1)), A = this.rig.shot(a / (n - 1)), B = this.rig.shot(b / (n - 1));
    this.g!.draw({ size: [w, h], org: [r.x, r.y], ext: [r.w, r.h], pm: m.pos, fm: dir(m), pa: A.pos, fa: dir(A), pb: B.pos, fb: dir(B), w: mix, tn: this.rig.tan, ground: this.rig.ground, towers: this.rig.towers ? 1 : 0, height: m.height ?? 95, soft }, { ta: this.tex.get(a)!, tb: this.tex.get(b)! }); return true;
  }
  rest() { this.tex.forEach((t) => this.g?.gl.deleteTexture(t)); this.tex.clear(); this.bits.forEach((b) => b.close()); this.bits.clear(); this.last = ''; }
  stop() { this.dead = true; this.rest(); }
}
