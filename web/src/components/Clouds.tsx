import { useEffect, useRef } from 'react';
import { quad } from '../lib/gl';
/** Ray-marched cloud deck the camera falls through. Uses the same lens and flight path as the film so both move together. */
const FRAG = `uniform vec2 res;uniform vec3 cam;uniform vec3 fwd;uniform float time,fade;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float den(vec3 p){float b=smoothstep(330.,430.,p.z)*(1.-smoothstep(470.,640.,p.z));if(b<=0.)return 0.;vec3 q=p*.0042+vec3(time*.012,0,0);float v=n(q)*.5+n(q*2.1)*.26+n(q*4.3)*.14+n(q*8.7)*.07;return max(0.,v*1.25-.42)*b;}
void main(){vec2 s=(uv-.5)*vec2(res.x/res.y,1.)*.5785;vec3 r=normalize(cross(fwd,vec3(0,0,1))),u=cross(r,fwd),d=normalize(fwd+s.x*r+s.y*u);
float t0=0.,t1=5200.;if(abs(d.z)>1e-4){float a=(330.-cam.z)/d.z,b=(640.-cam.z)/d.z;t0=max(0.,min(a,b));t1=min(5200.,max(a,b));}else if(cam.z>640.||cam.z<330.){o=vec4(0);return;}
if(t1<=t0){o=vec4(0);return;}
float st=(t1-t0)/44.,t=t0+st*h(vec3(gl_FragCoord.xy,time));st=min(st,70.);vec3 sun=normalize(vec3(-.85,-.4,.32)),c=vec3(0);float T=1.;
for(int i=0;i<44;i++){if(T<.02||t>t1)break;vec3 p=cam+d*t;float q=den(p);if(q>0.){float l=exp(-den(p+sun*70.)*3.4);vec3 k=mix(vec3(.50,.50,.60),vec3(1.05,.87,.74),l);k=mix(k,vec3(.80,.80,.84),smoothstep(1200.,5000.,t));float a=1.-exp(-q*st*.035);c+=T*a*k;T*=1.-a;}t+=st;st*=1.02;}
float A=(1.-T)*fade;o=vec4(min(c,1.)*fade,A);}`;
const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (6 * t - 15) + 10); };
export function Clouds({ progress }: { progress: { current: number } }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; const q = quad(c, FRAG, true); if (!q) return; let id = 0, on = false; const t0 = performance.now();
    const tick = () => {
      id = requestAnimationFrame(tick); const u = progress.current, vis = u < 0.24; if (vis !== on) { on = vis; c.style.visibility = vis ? 'visible' : 'hidden'; } if (!vis || document.hidden) return;
      const w = Math.min(640, Math.round(c.clientWidth * 0.45)), hh = Math.round((w * c.clientHeight) / c.clientWidth); if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
      // film_pose() in blender/scripts/exterior.py
      const k = ease(u / 0.36), L = (a: number, b: number) => a + (b - a) * k, cam = [L(520, 122), L(-1500, -190), L(760, 62)], tg = [L(0, -18), L(260, 0), L(0, 34)];
      const f = tg.map((v, i) => v - cam[i]), l = Math.hypot(...f); q.draw({ res: [c.width, c.height], cam, fwd: f.map((v) => v / l), time: (performance.now() - t0) / 1000, fade: 1 - Math.max(0, Math.min(1, (u - 0.2) / 0.04)) });
    };
    tick(); return () => { cancelAnimationFrame(id); };
  }, [progress]);
  return <canvas ref={ref} className="clouds" aria-hidden="true" />;
}
