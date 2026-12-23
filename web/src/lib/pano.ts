/** Interior panorama (transparent glass) over the exterior view, blended between two times of day and two rooms. */
export const FRAG = `uniform sampler2D ia,ib,va,vb,ja,jb;uniform float mt,tr,yaw,pitch,fov,asp;const float P=3.14159265;
vec4 comp(sampler2D a,sampler2D b,vec2 q,vec3 view){vec4 c=mix(texture(a,q),texture(b,q),mt);return vec4(c.rgb+view*(1.-c.a),1.);}
void main(){vec2 s=(uv*2.-1.)*tan(fov*.5);s.x*=asp;vec3 d=normalize(vec3(s.x,s.y,1.));float c=cos(pitch),z=sin(pitch);d=vec3(d.x,d.y*c+d.z*z,d.z*c-d.y*z);
float a=atan(d.x,d.z)+yaw;vec2 q=vec2(.5+a/(2.*P),.5-asin(clamp(d.y,-1.,1.))/P);vec3 v=mix(texture(va,q),texture(vb,q),mt).rgb;
vec4 A=comp(ia,ib,q,v);if(tr>0.){A=mix(A,comp(ja,jb,q,v),tr);}vec2 e=uv-.5;o=vec4(A.rgb*(1.-dot(e,e)*.32),1.);}`;
