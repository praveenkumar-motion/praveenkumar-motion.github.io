// Stones and the moon: shapes plus the surface patterns that glow inside them.
import * as THREE from 'three';
import { SimplexNoise } from './lib/addons/math/SimplexNoise.js';

const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0) >>> 0) / 4294967296;

function stoneShape(seed, stretch) {
  const r = rng(seed), sn = new SimplexNoise({ random: r });
  const cuts = Array.from({ length: 17 }, () => {
    const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z);
    return [new THREE.Vector3(q * Math.cos(a), q * Math.sin(a), z), .74 + r() * .24];
  });
  const shape = d => {
    let s = Math.exp(-22 * 1.12);
    for (const [n, h] of cuts) { const k = d.dot(n); if (k > .05) s += Math.exp(-22 * h / k); }
    let R = -Math.log(s) / 22;
    R += .05 * sn.noise3d(d.x * 1.7, d.y * 1.7, d.z * 1.7) + .022 * sn.noise3d(d.x * 5, d.y * 5, d.z * 5) + .008 * sn.noise3d(d.x * 13, d.y * 13, d.z * 13);
    return d.clone().multiplyScalar(R * 2).multiply(stretch);
  };
  return shape;
}

export function stoneGeometry(seed, stretch, detail) {
  const shape = stoneShape(seed, stretch), g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, v = new THREE.Vector3();
  // smooth normals straight from the shape, so no vertex merging is needed
  const N = g.attributes.normal, t = new THREE.Vector3(), b = new THREE.Vector3(), e = .012;
  const done = new Map(); // triangles share corners, so work each corner out once
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize();
    const id = `${Math.round(v.x * 1e4)},${Math.round(v.y * 1e4)},${Math.round(v.z * 1e4)}`, old = done.get(id);
    if (old !== undefined) { P.setXYZ(i, P.getX(old), P.getY(old), P.getZ(old)); N.setXYZ(i, N.getX(old), N.getY(old), N.getZ(old)); continue; }
    done.set(id, i);
    t.set(Math.abs(v.y) > .9 ? 1 : 0, Math.abs(v.y) > .9 ? 0 : 1, 0).cross(v).normalize(); b.crossVectors(v, t);
    const p = shape(v), p1 = shape(v.clone().addScaledVector(t, e).normalize()), p2 = shape(v.clone().addScaledVector(b, e).normalize());
    const n = p1.sub(p).cross(p2.sub(p)).normalize();
    if (n.dot(v) < 0) n.negate();
    P.setXYZ(i, p.x, p.y, p.z); N.setXYZ(i, n.x, n.y, n.z);
  }
  g.deleteAttribute('uv');
  return g;
}

// The same stone cut into `n` solid pieces that fit together. Each piece keeps its place on the whole stone (`o`)
// and knows which faces are fresh breaks (`inner`), so those can glow.
export function stonePieces(seed, stretch, n, detail) {
  const shape = stoneShape(seed, stretch), W = 160, HH = 80, tab = new Float32Array((W + 1) * (HH + 1)), d = new THREE.Vector3();
  const unit = new THREE.Vector3(1 / stretch.x, 1 / stretch.y, 1 / stretch.z); // work on the unstretched stone, stretch at the end
  for (let j = 0; j <= HH; j++) for (let i = 0; i <= W; i++) { const a = i / W * Math.PI * 2, t = j / HH * Math.PI; d.set(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)); tab[j * (W + 1) + i] = shape(d).multiply(unit).length(); }
  const R = (x, y, z) => { const l = Math.hypot(x, y, z) || 1e-6, u = ((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * W, v = Math.acos(Math.max(-1, Math.min(1, y / l))) / Math.PI * HH, i = Math.min(W - 1, u | 0), j = Math.min(HH - 1, v | 0), f = u - i, g = v - j, k = j * (W + 1) + i;
    return (tab[k] * (1 - f) + tab[k + 1] * f) * (1 - g) + (tab[k + W + 1] * (1 - f) + tab[k + W + 2] * f) * g; };
  const r = rng(seed * 7 + 3), seeds = [];
  for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, a = i * 2.39996 + r() * .5, q = Math.sqrt(1 - y * y), k = 1.0 + r() * .35; seeds.push(new THREE.Vector3(q * Math.cos(a), y, q * Math.sin(a)).multiplyScalar(k)); }
  const ico = new THREE.IcosahedronGeometry(1, detail).attributes.position, ids = new Map(), dirs = [], map = new Uint16Array(ico.count);
  for (let i = 0; i < ico.count; i++) { d.fromBufferAttribute(ico, i).normalize(); const id = `${Math.round(d.x * 1e4)},${Math.round(d.y * 1e4)},${Math.round(d.z * 1e4)}`; let k = ids.get(id); if (k === undefined) { k = dirs.length; ids.set(id, k); dirs.push(d.clone()); } map[i] = k; }
  return seeds.map((c, a) => {
    const planes = seeds.flatMap((q, b) => { if (b === a) return []; const nn = q.clone().sub(c), h = nn.length() / 2; return [[nn.normalize(), h]]; });
    const pos = new Float32Array(dirs.length * 3), org = new Float32Array(dirs.length * 3), nor = new Float32Array(dirs.length * 3), inn = new Float32Array(dirs.length), nv = new THREE.Vector3();
    dirs.forEach((q, i) => {
      let lo = 0, hi = 4; for (let k = 0; k < 13; k++) { const m = (lo + hi) / 2, x = c.x + q.x * m, y = c.y + q.y * m, z = c.z + q.z * m; Math.hypot(x, y, z) < R(x, y, z) ? lo = m : hi = m; }
      let t = lo, hit = null; for (const [m, h] of planes) { const k = q.dot(m); if (k > 1e-3 && h / k < t) { t = h / k; hit = m; } }
      const x = c.x + q.x * t, y = c.y + q.y * t, z = c.z + q.z * t;
      if (hit) nv.copy(hit); else { const e = .03, f = (a, b, c) => Math.hypot(a, b, c) - R(a, b, c), f0 = f(x, y, z); nv.set(f(x + e, y, z) - f0, f(x, y + e, z) - f0, f(x, y, z + e) - f0).normalize(); }
      nv.multiply(unit).normalize();
      org.set([x * stretch.x, y * stretch.y, z * stretch.z], i * 3); pos.set([(x - c.x) * stretch.x, (y - c.y) * stretch.y, (z - c.z) * stretch.z], i * 3); nor.set([nv.x, nv.y, nv.z], i * 3); inn[i] = hit ? 1 : 0;
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('o', new THREE.BufferAttribute(org, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('inner', new THREE.BufferAttribute(inn, 1)); g.setIndex(new THREE.BufferAttribute(map, 1));
    return { geometry: g, seat: c.clone().multiply(stretch) };
  });
}

const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
float cracks(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 d=g+h33(i+g)-f;float q=dot(d,d);if(q<a){b=a;a=q;}else if(q<b)b=q;}
 return sqrt(b)-sqrt(a);}
float line(float d,float w){return exp(-d*d/(w*w));}
`;

// The heavy noise is drawn once into a cube texture (height, tint, cracks, noise); each frame only reads it.
export function bake(ren, kind, size) {
  const body = kind === 'moon' ? `
    float crater(vec3 p,float s){p*=s;vec3 i=floor(p),f=fract(p);float o=0.;
      for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 h=h33(i+g);float r=.16+.36*h.x*h.y;
        float d=length(g+h-f)/r;o+=(smoothstep(.95,.55,d)*-1.+exp(-pow((d-1.05)*4.5,2.))*.55)*r;}
      return o/s;}
    vec4 surf(vec3 p){float h=crater(p,2.1)*.75+crater(p+9.,5.)*.8+crater(p+3.,12.)*.8+crater(p+5.,26.)*.7+fbm(p*9.)*.05+fbm(p*30.)*.016;
      float m=smoothstep(.46,.62,fbm(p*1.35+2.));vec3 q=p+.12*fbm(p*8.);
      return vec4(h,mix(1.12,.5,m)*(.7+.6*fbm(p*6.)),min(cracks(q*2.6),cracks(q*5.5+3.)*1.6),fbm(p*5.));}` : `
    vec4 surf(vec3 d){vec3 p=d*2.;vec3 q=p+.25*vn(p*2.);float c=cracks(q*1.15);
      float h=fbm(q*2.6)*.34+fbm(q*11.)*.085-.06*smoothstep(.07,.0,c)+.016*fbm(p*42.);
      return vec4(h,mix(.62,1.22,smoothstep(.3,.7,fbm(p*1.9+4.)))*(.66+.6*fbm(p*24.))*(.5+.5*smoothstep(.0,.08,c)),c,vn(p*7.));}`;
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;${NOISE}${body}void main(){gl_FragColor=surf(normalize(v));}` }));
  const sc = new THREE.Scene(), tone = ren.toneMapping; sc.add(mesh); ren.toneMapping = THREE.NoToneMapping;
  new THREE.CubeCamera(.1, 10, rt).update(ren, sc); ren.toneMapping = tone; mesh.geometry.dispose(); mesh.material.dispose();
  return rt.texture;
}

// Standard material with a baked bumpy surface. `glsl` supplies glow(position, baked).
function surface(uniforms, glsl, opts) {
  const m = new THREE.MeshStandardMaterial({ color: opts.color, roughness: opts.rough, metalness: 0 });
  uniforms.uMap = { value: opts.map }; uniforms.uTurn = { value: opts.turn ?? new THREE.Matrix3() };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vN;varying float vI;${opts.pieces ? 'attribute vec3 o;attribute float inner;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${opts.pieces ? 'vO=o;vI=inner;vN=normal;' : 'vO=position;vI=0.;vN=normal;'}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vO,vN;varying float vI;uniform vec3 uA,uB;uniform float uHot,uGlow,uTime,uDraw;uniform samplerCube uMap;uniform mat3 uTurn;\nvec4 look(vec3 p){if(vI>.5)p=(p-vN*dot(p,vN))*1.6+vN*1.5;vec3 d=uTurn*p;return textureCube(uMap,vec3(-d.x,d.yz));}\n${NOISE}\n${glsl}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec4 bk=look(vO);diffuseColor.rgb*=bk.g;')
      .replace('#include <normal_fragment_maps>', `
        vec3 ox=dFdx(vO),oy=dFdy(vO),sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec2 dh=vec2(look(vO+ox).r-bk.r,look(vO+oy).r-bk.r)*${opts.bump.toFixed(3)};
        vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;
        normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=glow(vO,bk)*uGlow;');
  };
  m.customProgramCacheKey = () => glsl;
  return m;
}

const PATTERN = [
  // 0 motion: ease curves with keyframes on them
  `vec3 art(vec3 p){vec3 c=vec3(0);for(int k=0;k<4;k++){float f=float(k);
     float y=(f-1.5)*.62+.34*sin(p.x*1.5+f*1.9+.4*p.z);float d=abs(p.y-y);
     float on=smoothstep(0.,.25,uDraw*5.-2.5-p.x+f*.2);
     c+=uA*(line(d,.016)*1.9+line(d,.07)*.16)*on;
     float cx=(floor(p.x/.95)+.5)*.95;float kd=abs(p.x-cx)+abs(p.y-((f-1.5)*.62+.34*sin(cx*1.5+f*1.9+.4*p.z)));
     c+=uA*smoothstep(.115,.09,kd)*2.6*on;}
     return c;}`,
  // 1 marketing: growing chart bars wrapped round the stone
  `vec3 art(vec3 p){float a=atan(p.x,p.z);float n=16.;float id=floor((a/6.2832+.5)*n);float f=fract((a/6.2832+.5)*n);
     float t=clamp((id-4.)/7.,0.,1.);float show=step(3.5,id)*step(id,11.5);float top=mix(-.85,1.35,t*t*.5+.5*t)*smoothstep(0.,1.,uDraw*1.6-t*.6)-1.1*(1.-smoothstep(0.,1.,uDraw*1.6-t*.6));
     float in_=smoothstep(.2,.225,f)*smoothstep(.8,.775,f)*step(-1.15,p.y)*smoothstep(top+.012,top-.012,p.y);
     float cap=smoothstep(.2,.225,f)*smoothstep(.8,.775,f)*line(p.y-top,.028);
     float row=smoothstep(.3,.42,abs(fract(p.y*9.)-.5));
     return uA*show*(in_*(1.-row)*(.32+.5*smoothstep(-1.1,1.,p.y))+cap*2.4);}`,
  // 2 both: curves on one side, bars on the other, a hot seam where they join
  `vec3 art(vec3 p){float s=p.x+.22*sin(p.y*2.6)+.12*(vn(p*5.)-.5);vec3 c=vec3(0);
     for(int k=0;k<4;k++){float f=float(k);float d=abs(p.y-((f-1.5)*.6+.3*sin(p.x*1.9+f*1.7)));c+=uA*(line(d,.016)*1.9+line(d,.07)*.15);}
     float col=p.x*4.2+.3;float id=floor(col),f=fract(col);float top=-1.05+uDraw*(.3+id*.24);
     float w=smoothstep(.15,.2,f)*smoothstep(.85,.8,f);
     vec3 b=uB*(w*smoothstep(top+.012,top-.012,p.y)*step(-1.2,p.y)*smoothstep(.3,.42,abs(fract(p.y*9.)-.5))*0.+w*smoothstep(top+.012,top-.012,p.y)*step(-1.2,p.y)*(1.-smoothstep(.3,.42,abs(fract(p.y*9.)-.5)))*.75+w*line(p.y-top,.028)*2.4);
     float side=smoothstep(-.05,.05,s);
     return mix(c*uDraw,b,side)+mix(uA,uB,.5)*(line(s,.03)*3.2+line(s,.14)*.35);}`,
  // 3 studies: rings of time with data points
  `vec3 art(vec3 p){vec3 q=p-vec3(-.35,.25,1.7);float d=length(q*vec3(1.,1.12,.8))+.16*(fbm(p*1.6)-.5);
     float r=d*4.6-uTime*.05;float e=abs(fract(r)-.5);float on=smoothstep(0.,.3,uDraw*3.6-d);
     vec3 c=uA*(line(e,.045)*1.3+line(e,.16)*.1)*on;
     vec3 g=p*3.4;vec3 i=floor(g);vec3 o=h33(i)*.6+.2;float dd=length(fract(g)-o);
     return c+uA*smoothstep(.12,.07,dd)*step(.62,h31(i+3.))*2.6*on;}`,
];

export function stoneMaterial(mode, a, b, map) {
  const u = { uA: { value: a }, uB: { value: b }, uGlow: { value: .3 }, uHot: { value: 0 }, uTime: { value: 0 }, uDraw: { value: 0 } };
  const turn = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(mode * 1.3, mode * 2.1, mode * .7)));
  const m = surface(u, `${PATTERN[mode]}
    vec3 glow(vec3 p,vec4 k){float core=length(p);vec3 hot=mix(uA,uB,smoothstep(-.3,.3,p.x))*(pow(k.a,3.)*1.1+smoothstep(.1,.0,k.b)*3.2)*exp(-core*1.1)*uHot;
      return art(p)*(.6+.7*k.a)*smoothstep(-.02,.06,k.b)*(1.-vI)+hot*vI;}`, { color: 0x565c61, rough: .8, bump: 1, map, turn, pieces: true });
  m.userData.u = u; return m;
}

export function moonMaterial(hot, map) {
  const u = { uA: { value: hot }, uB: { value: new THREE.Vector3(0, 0, 1) }, uGlow: { value: 1 }, uHot: { value: 0 }, uTime: { value: 0 }, uDraw: { value: 0 } };
  const m = surface(u, `
    vec3 glow(vec3 p,vec4 k){float d=acos(clamp(dot(normalize(p),normalize(uB)),-1.,1.))+.25*(k.a-.5),c=k.b;
      float on=smoothstep(uDraw*3.4,uDraw*3.4-.55,d)*step(.001,uDraw);float front=exp(-pow((d-uDraw*3.4+.3)*5.,2.))*step(.001,uDraw)*(1.-uDraw);
      return uA*(on*(smoothstep(.05,.0,c)*2.6+smoothstep(.2,.0,c)*.22)+front*.55);}`, { color: 0xb4b2ad, rough: 1, bump: 9, map });
  m.userData.u = u; return m;
}

// A stone that looks drawn by hand: flat colours, ink lines and dots instead of real light.
export function drawnMaterial(map) {
  const u = { uGlow: { value: 1 }, uHot: { value: 0 }, uTime: { value: 0 }, uDraw: { value: 0 }, uMap: { value: map } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'attribute vec3 o;attribute float inner;varying vec3 vO,n,e,g;varying float vI;void main(){vO=o;vI=inner;g=normal;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 vO,n,e,g;varying float vI;uniform samplerCube uMap;uniform float uGlow,uTime;
      float dots(vec2 p,float r){p=mat2(.8,.6,-.6,.8)*p;vec2 f=fract(p)-.5;float d=length(f),w=fwidth(d);return smoothstep(r+w,r-w,d);}
      void main(){vec3 N=normalize(n),q=abs(g);vec2 s=q.z>q.x&&q.z>q.y?vO.xy:(q.x>q.y?vO.zy:vO.xz);
      vec4 k=textureCube(uMap,vO);float l=dot(N,normalize(vec3(-.5,.75,.55)))*.5+.5+(k.r-.5)*.12;
      vec3 ink=vec3(.10,.03,.20),dark=vec3(.36,.11,.62),mid=vec3(.92,.14,.52),light=vec3(1.,.50,.12),hi=vec3(1.,.80,.36);
      float a=fwidth(l)+.004;vec3 c=mix(dark,mid,smoothstep(.40-a,.40+a,l));c=mix(c,light,smoothstep(.66-a,.66+a,l));c=mix(c,hi,smoothstep(.93-a,.93+a,l));
      c=mix(c,mid*.8,dots(s*13.,.30)*step(l,.40)*.8);c=mix(c,hi,dots(s*13.,.22)*step(.40,l)*step(l,.52)*.55);
      float wave=abs(s.y-.28*sin(s.x*2.6+uTime*.5)-.1),w2=abs(s.y+.55-.28*sin(s.x*2.6+uTime*.5));float w=fwidth(s.y)+.004;
      c=mix(c,vec3(.10,.78,.80),smoothstep(.075+w,.075-w,wave)*(1.-vI));c=mix(c,hi,smoothstep(.03+w,.03-w,w2)*(1.-vI));
      vec3 cut=mix(vec3(.05,.70,.74),vec3(1.,.82,.36),dots(s*9.,.26));cut=mix(cut,vec3(.06,.45,.62),step(l,.42)*.75);c=mix(c,cut,step(.5,vI));
      float cr=fwidth(k.b);c=mix(c,ink,smoothstep(.055+cr,.055-cr,k.b)*(1.-step(.5,vI)));
      gl_FragColor=vec4(c*c*(.85+.35*uGlow),1.);}` });
  m.userData.u = u; return m;
}
export const outlineMaterial = () => new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xyz+=n*.055;gl_Position=projectionMatrix*p;}', fragmentShader: 'void main(){gl_FragColor=vec4(.95,.86,.74,1.);}' });
