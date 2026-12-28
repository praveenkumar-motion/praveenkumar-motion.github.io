// One 3D world for each project. Every builder gets { V, C, small, screen, env } and returns { group, tags?, update(t, act, ctx) }.
// Local space: the subject sits around 0,0,0, the grass is at y = -2.4, the camera comes from +z.
import * as THREE from 'three';
import { plans } from './plans.js';
import { RoundedBoxGeometry } from './lib/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const back = x => { x = cl(x); const c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const std = (color, roughness = .7, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .18, clearcoat: 1, clearcoatRoughness: .08, ...o });
const lit = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
const add = (to, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const frame = (to, w, h, mat, pad = .07, depth = .12) => add(to, new RoundedBoxGeometry(w + pad * 2, h + pad * 2, depth, 4, .06), mat, 0, 0, -depth / 2 - .012);

/* ---------- Paper robots ---------- */
export function robots({ screen, small }) {
  const group = new THREE.Group();
  const grain = canvasTex(512, 512, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const n = 150 + rnd() * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); g.globalAlpha = .25; for (let i = 0; i < 260; i++) { g.strokeStyle = rnd() > .5 ? '#fff' : '#555'; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.lineTo(x + rnd() * 24 - 12, y + rnd() * 24 - 12); g.stroke(); } });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.colorSpace = THREE.NoColorSpace;
  const paper = c => std(c, .95, { bumpMap: grain, bumpScale: 1.6 });
  // torn paper hills, one behind another
  ['#ff6f61', '#f7c9a8', '#4fb3e8', '#ffe9d2', '#d6344f'].forEach((c, k) => {
    const s = new THREE.Shape(), z = 1 - k * 1.7, top = -1.9 + k * .62; s.moveTo(-15, -5);
    for (let x = -15; x <= 15; x += .3) s.lineTo(x, top + Math.sin(x * (.32 + k * .07) + k * 2.1) * (.5 + k * .12) + Math.sin(x * 1.3 + k) * .14 + (rnd() - .5) * .06);
    s.lineTo(15, -5); const g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }); add(group, g, paper(c), 0, 0, z - 1.4);
  });
  // television robot that holds the film
  const tv = new THREE.Group(); group.add(tv); tv.position.set(.95, .75, .6); tv.scale.setScalar(.84);
  const sc = screen('robots', 2.25); tv.add(sc); frame(tv, 4, 2.25, paper('#7fd0ea'), .34, .5);
  for (const s of [-1, 1]) { const a = add(tv, new THREE.CylinderGeometry(.035, .035, .6), paper('#2a3342'), s * .5, 1.7, -.3); a.rotation.z = -s * .45; add(tv, new THREE.SphereGeometry(.13, 20, 16), paper('#ff6f61'), s * .64, 2, -.3); add(tv, new THREE.BoxGeometry(.3, .9, .2), paper('#2a3342'), s * 1.1, -1.8, -.3); }
  // three friends with faces that follow the cursor
  const COL = [['#2f3947', '#9fe8ff'], ['#ff6f61', '#fff3e4'], ['#fff0dc', '#2f3947']], pals = COL.map(([c, ink], i) => {
    const g = new THREE.Group(), face = canvasTex(256, 256, () => {}), cx = face.image.getContext('2d'); group.add(g);
    g.userData = { home: small ? V([-1.7, 1.75, .1][i], [-1.6, -1.6, -1.7][i], [2, 1.9, 2.4][i]) : V([-3.45, -2.1, -3.1][i], [-1.5, -1.6, .15][i], [2, 1.2, 1][i]), face, cx, c, ink };
    add(g, i === 1 ? new THREE.CylinderGeometry(.62, .62, .5, 40).rotateX(Math.PI / 2) : new RoundedBoxGeometry(1.25, 1.1, .6, 4, .16), paper(c));
    add(g, new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: face, transparent: true }), 0, 0, .315);
    add(g, new THREE.CylinderGeometry(.03, .03, .45), paper('#2a3342'), 0, .75, 0); g.userData.ball = add(g, new THREE.SphereGeometry(.11, 16, 12), lit('#ffd36a', 1.6), 0, 1.02, 0);
    add(g, new RoundedBoxGeometry(.75, .7, .45, 3, .1), paper(i === 1 ? '#4fb3e8' : '#ff6f61'), 0, -.92, -.05); return g;
  });
  const planes = Array.from({ length: 7 }, (_, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .5, -.35, .06, -.4, 0, 0, -.35, 0, 0, .5, 0, 0, -.35, .35, .06, -.4, 0, 0, .5, 0, -.16, -.4, 0, 0, -.35], 3)); g.computeVertexNormals(); return add(group, g, std('#fff6ea', .9, { side: THREE.DoubleSide })); });
  return { group, screen: sc, hero: { o: tv, s: sc, pad: .17, ratio: 16 / 9, gap: .085 }, update(t, act, { mx, my }) {
    pals.forEach((g, i) => { const d = g.userData, up = back(act * 1.5 - i * .2); g.position.copy(d.home); g.position.y += (up - 1) * 3 + Math.sin(t * 1.6 + i * 2) * .06; g.rotation.set(-my * .2, mx * .45 + Math.sin(t * .7 + i) * .08, Math.sin(t * 1.1 + i * 2) * .06); g.scale.setScalar(small ? .8 : .62); d.ball.scale.setScalar(1 + .25 * Math.sin(t * 5 + i));
      const c = d.cx, blink = (t * .37 + i * .31) % 1 > .965 ? .12 : 1; c.clearRect(0, 0, 256, 256); c.fillStyle = d.ink; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(128 + s * 50 + mx * 16, 108 - my * 14, 22, 30 * blink, 0, 0, 7); c.fill(); } c.lineWidth = 11; c.lineCap = 'round'; c.strokeStyle = d.ink; c.beginPath(); c.arc(128 + mx * 9, 158, 30, .35, Math.PI - .35); c.stroke(); d.face.needsUpdate = true; });
    tv.rotation.z = Math.sin(t * .9) * .015; tv.position.y = .75 + (back(act * 1.4) - 1) * 4;
    planes.forEach((p, i) => { const a = t * (.35 + i * .03) + i * .9, r = 3.2 + i * .35; p.position.set(Math.cos(a) * r + .7, 2.3 + Math.sin(a * 2 + i) * .5, Math.sin(a) * r * .6 - .5); p.rotation.set(0, -a, Math.sin(a) * .5); });
  } };
}

/* ---------- The wine puzzle: a blueprint cellar ---------- */
export function wine({ screen, small }) {
  const group = new THREE.Group(), U = { uT: { value: 0 }, uA: { value: 0 } };
  const grid = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;uniform float uT,uA;float l(vec2 p,float w){vec2 g=abs(fract(p-.5)-.5)/fwidth(p);return smoothstep(w,0.,min(g.x,g.y));}void main(){float d=length(v);float k=l(v,1.1)*.55+l(v*4.,1.)*.12;float ring=exp(-pow((d-fract(uT*.12)*16.)*1.2,2.));gl_FragColor=vec4(vec3(.32,.62,1.)*k*(.5+ring*1.6)*smoothstep(15.,3.,d)*uA,1.);}' });
  add(group, new THREE.PlaneGeometry(34, 20), grid, 0, 3, -4.5); const fl = add(group, new THREE.PlaneGeometry(34, 26), grid, 0, -2.05, 2); fl.rotation.x = -Math.PI / 2;
  const prof = [[0, 0], [.2, 0], [.22, .04], [.22, .62], [.18, .74], [.075, .9], [.075, 1.16], [.09, 1.17], [.09, 1.22], [0, 1.22]].map(p => new THREE.Vector2(...p)), geo = new THREE.LatheGeometry(prof, 24);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#2f7dff', roughness: .1, transparent: true, opacity: .34, clearcoat: 1, emissive: '#1a55d8', emissiveIntensity: .35, depthWrite: false });
  const lines = new THREE.LineBasicMaterial({ color: '#a8d0ff', transparent: true, opacity: .9 }), lp = [];
  for (const [r, y] of [[.22, .04], [.22, .62], [.18, .74], [.075, .9], [.09, 1.22]]) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, b = (i + 1) / 24 * 6.2832; lp.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; for (let i = 1; i < prof.length - 1; i++) lp.push(Math.cos(a) * prof[i].x, prof[i].y, Math.sin(a) * prof[i].x, Math.cos(a) * prof[i + 1].x, prof[i + 1].y, Math.sin(a) * prof[i + 1].x); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const N = [9, 4], bottles = []; for (let r = 0; r < N[1]; r++) for (let c = 0; c < N[0]; c++) { const b = new THREE.Group(), hot = r === 1 && c === 2; b.add(new THREE.Mesh(geo, hot ? new THREE.MeshStandardMaterial({ color: '#ffd23e', emissive: '#ffb300', emissiveIntensity: 1.6, roughness: .3 }) : glass), new THREE.LineSegments(lg, hot ? new THREE.LineBasicMaterial({ color: '#fff3c4' }) : lines)); b.position.set(-3.9 + c * .98, -2.0, 2.2 - r * 1.25); b.userData = { hot, d: Math.hypot(c - 2, r - 1), y: b.position.y }; group.add(b); bottles.push(b); }
  const sc = screen('wine', 3.9); sc.position.set(small ? .9 : 1.9, .55, .3); sc.rotation.y = -.2; group.add(sc);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2.42, 4.13)), lines); edge.position.z = -.02; sc.add(edge);
  return { group, screen: sc, hero: { o: sc, s: sc, pad: .04, ratio: 9 / 16 }, update(t, act) { U.uT.value = t; U.uA.value = act; bottles.forEach(b => { const d = b.userData, k = back(act * 2 - d.d * .12); b.scale.setScalar(Math.max(.001, k)); b.position.y = d.y + (d.hot ? .5 + Math.sin(t * 1.7) * .14 : Math.max(0, Math.sin(t * 1.6 - d.d * 1.1)) * .1); if (d.hot) b.rotation.y = t; }); } };
}

/* ---------- Claude Shannon: a tunnel of bits round a cipher wheel ---------- */
export function shannon({ screen, small }) {
  const group = new THREE.Group(), n = 2200, p = new Float32Array(n * 3), s = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const a = rnd() * 6.2832, r = 3.6 + rnd() * 6; p.set([Math.cos(a) * r, Math.sin(a) * r * .75 + .6, rnd() * 30], i * 3); s.set([rnd() > .5 ? 1 : 0, rnd()], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 2));
  const atlas = canvasTex(256, 128, c => { c.fillStyle = '#fff'; c.font = '500 116px Outfit, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0', 64, 68); c.fillText('1', 192, 68); });
  const U = { uT: { value: 0 }, uA: { value: 0 }, m: { value: atlas }, uH: { value: 900 } }, bits = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec2 s;uniform float uT,uH;varying float d,a;void main(){vec3 p=position;p.z=mod(p.z+uT*(1.2+s.y*2.),30.)-20.;float w=p.z*.05+uT*.05;p.xy=mat2(cos(w),-sin(w),sin(w),cos(w))*(p.xy-vec2(0,.6))+vec2(0,.6);vec4 m=modelViewMatrix*vec4(p,1.);d=mod(s.x+floor(uT*(.4+s.y)+s.y*9.),2.);a=smoothstep(1.,4.,-m.z)*exp(m.z*.05)*(.35+s.y);gl_PointSize=min(70.,.3*uH*(.6+s.y)/-m.z);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform sampler2D m;uniform float uA;varying float d,a;void main(){float k=texture2D(m,vec2(gl_PointCoord.x*.5+d*.5,1.-gl_PointCoord.y)).a;gl_FragColor=vec4(vec3(1.,.66,.2)*k*a*uA*1.3,1.);}' })); bits.frustumCulled = false; group.add(bits);
  const brass = new THREE.MeshStandardMaterial({ color: '#c98b36', metalness: 1, roughness: .28 }), dark = new THREE.MeshStandardMaterial({ color: '#2a1c0c', metalness: .7, roughness: .45 }), wheels = [];
  [[2.55, 26], [2.05, 20], [1.55, 14]].forEach(([r, k], i) => {
    const w = new THREE.Group(); w.position.set(small ? .2 : -.55, .5, -1.4 + i * .1); group.add(w); wheels.push(w); add(w, new THREE.TorusGeometry(r, .035, 12, 120), brass); add(w, new THREE.TorusGeometry(r - .44, .02, 10, 120), brass); add(w, new THREE.RingGeometry(r - .43, r, 100), dark, 0, 0, -.03);
    const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; for (let j = 0; j < k; j++) { const a = j / k * 6.2832, m = add(w, new THREE.PlaneGeometry(.3, .3), new THREE.MeshBasicMaterial({ transparent: true, map: letter(L[(j * (i * 2 + 1)) % 26]), color: '#ffcf7a' }), Math.sin(a) * (r - .22), Math.cos(a) * (r - .22), .01); m.rotation.z = -a; }
    for (let j = 0; j < k; j += 2) { const a = j / k * 6.2832, m = add(w, new THREE.CylinderGeometry(.045, .045, .1, 12), brass, Math.sin(a) * (r + .06), Math.cos(a) * (r + .06), 0); m.rotation.x = Math.PI / 2; }
  });
  const sc = screen('shannon', 3.9); sc.position.set(small ? .4 : 1.7, .5, .6); sc.rotation.y = -.2; group.add(sc); const f = new THREE.Group(); sc.add(f); frame(f, 3.9 * .5625, 3.9, brass, .05, .08);
  return { group, screen: sc, update(t, act, { h }) { U.uT.value = t; U.uA.value = act; U.uH.value = h; wheels.forEach((w, i) => { w.rotation.z = (i % 2 ? -1 : 1) * (t * .12 * (i + 1) + (1 - act) * 5); w.rotation.y = -.25; w.scale.setScalar(.6 + .4 * act); }); } };
}
const letters = {}; const letter = c => letters[c] ??= canvasTex(64, 64, g => { g.fillStyle = '#fff'; g.font = '600 46px Outfit, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 32, 35); });

/* ---------- UGC: a phone filming in front of a ring light ---------- */
export function ugc({ screen, small }) {
  const group = new THREE.Group(), h = small ? 3.1 : 3.75, w = h * .5625, x0 = small ? .75 : 1.15, rig = new THREE.Group(); rig.position.set(x0, .55, .4); group.add(rig);
  const dark = gloss('#12101c'), steel = new THREE.MeshStandardMaterial({ color: '#8f8aa6', metalness: .9, roughness: .3 });
  // ring light on its stand
  const ring = new THREE.Group(); ring.position.set(small ? -.2 : -.55, .55, -1.3); rig.add(ring); const R = small ? 1.4 : 1.72, glow = lit('#fff0dc', 1.7), tube = add(ring, new THREE.TorusGeometry(R, .15, 20, 120), glow); add(ring, new THREE.TorusGeometry(R, .23, 16, 120), dark, 0, 0, -.12);
  const pole = add(ring, new THREE.CylinderGeometry(.05, .05, 3.4), steel, 0, -R - 1.6, -.12); for (let i = 0; i < 3; i++) { const l = add(ring, new THREE.CylinderGeometry(.035, .035, 1.3), steel, Math.sin(i * 2.1 + .4) * .45, -R - 2.1, -.12 + Math.cos(i * 2.1 + .4) * .45); l.rotation.set(Math.cos(i * 2.1 + .4) * -.75, 0, Math.sin(i * 2.1 + .4) * .75); }
  const key = new THREE.PointLight('#ffe6cc', 14, 9); key.position.set(0, 0, 1.2); ring.add(key);
  // the phone plays the video
  const phone = new THREE.Group(); rig.add(phone); const sc = screen('shop', h); sc.position.z = .02; phone.add(sc); add(phone, new RoundedBoxGeometry(w + .2, h + .2, .2, 6, .1), dark, 0, 0, -.115); add(phone, new RoundedBoxGeometry(.05, .5, .1, 3, .02), steel, w / 2 + .11, .7, -.1); add(phone, new RoundedBoxGeometry(.05, .3, .1, 3, .02), steel, -w / 2 - .11, .9, -.1);
  // hearts float up from the phone
  const s = new THREE.Shape(); s.moveTo(0, -.5); s.bezierCurveTo(-.75, 0, -.55, .55, -.25, .5); s.bezierCurveTo(-.08, .48, 0, .34, 0, .26); s.bezierCurveTo(0, .34, .08, .48, .25, .5); s.bezierCurveTo(.55, .55, .75, 0, 0, -.5);
  const hg = new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelSegments: 5, curveSegments: 20 }).center(), hm = ['#ff3d6e', '#ff7d9c', '#a07bff'].map(c => gloss(c, { emissive: c, emissiveIntensity: .25 }));
  const hearts = Array.from({ length: small ? 7 : 11 }, (_, i) => { const m = add(rig, hg, hm[i % 3]); m.userData = { o: i / (small ? 7 : 11), x: rnd(), s: .22 + rnd() * .26, w: rnd() * 6 }; return m; });
  return { group, screen: sc, hero: { o: rig, s: sc, pad: .05, ratio: 9 / 16 }, update(t, act, { mx, my }) { const e = back(act * 1.3); phone.position.y = (e - 1) * 5 + Math.sin(t * .9) * .06; phone.rotation.set(my * -.06, -.16 + mx * .16 + (1 - e) * 1.2, Math.sin(t * .7) * .025); ring.scale.setScalar(.2 + .8 * act); glow.color.set('#fff0dc').multiplyScalar(.3 + 1.4 * act); tube.rotation.z = t * .1; key.intensity = 14 * act;
    hearts.forEach((m, i) => { const u = m.userData, k = (t * .11 + u.o) % 1; m.position.set((i % 2 ? 1 : -1) * (w * .5 + .25 + u.x * (small ? .4 : .9)) + Math.sin(t * 1.3 + u.w) * .16, -2.3 + k * 4.6, .2 - u.x * 1.2); m.rotation.set(0, Math.sin(t * 1.1 + u.w) * .6, Math.sin(t * 1.7 + u.w) * .2); m.scale.setScalar(u.s * act * sm(0, .12, k) * sm(1, .8, k) + .0001); }); } };
}

/* ---------- Elon: 1984, an old television and a rocket ---------- */
export function elon({ screen, small, lite }) {
  const group = new THREE.Group(), tv = new THREE.Group(); group.add(tv); tv.position.set(small ? .1 : .55, .1, .6);
  const wood = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#7a4320'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${rnd() > .5 ? '40,16,4' : '190,120,66'},${.08 + rnd() * .2})`; g.lineWidth = 1 + rnd() * 3; const y = rnd() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd() * 14 - 7, w * .6, y + rnd() * 14 - 7, w, y); g.stroke(); } });
  const metal = new THREE.MeshStandardMaterial({ color: '#c9bfa8', metalness: .9, roughness: .3 }), dark = gloss('#16120f'), cream = std('#d9c7a2', .5);
  add(tv, new RoundedBoxGeometry(5, 3, 1.5, 6, .22), std('#fff', .45, { map: wood }), 0, 0, -.8); add(tv, new RoundedBoxGeometry(3.72, 2.42, .16, 5, .2), dark, -.45, .05, -.04); add(tv, new RoundedBoxGeometry(.78, 2.42, .1, 4, .08), cream, 1.95, .05, -.04);
  const sc = screen('elon', 1.92); sc.position.set(-.45, .05, .07); tv.add(sc);
  const knobs = [.85, .3].map(y => { const k = new THREE.Group(); k.position.set(1.95, y, .06); tv.add(k); add(k, new THREE.CylinderGeometry(.2, .22, .14, 40).rotateX(Math.PI / 2), metal); add(k, new THREE.BoxGeometry(.05, .34, .06), dark, 0, 0, .09); return k; });
  for (let i = 0; i < 8; i++) add(tv, new THREE.BoxGeometry(.5, .035, .03), dark, 1.95, -.25 - i * .1, .03); const lamp = add(tv, new THREE.SphereGeometry(.045, 16, 12), lit('#ff5a2a', 3), 1.95, -1.05, .03);
  for (const s of [-1, 1]) { const l = add(tv, new THREE.CylinderGeometry(.06, .04, .9), metal, s * 1.8, -1.85, -.8); l.rotation.z = s * .22; const a = add(tv, new THREE.CylinderGeometry(.018, .022, 1.7), metal, s * .55, 2.2, -.8); a.rotation.z = -s * .62; add(tv, new THREE.SphereGeometry(.06, 16, 12), metal, s * 1.04, 2.89, -.8); }
  // rocket: starts behind the set, again and again
  const rocket = new THREE.Group(); group.add(rocket); const white = gloss('#eef3f5'), red = gloss('#e8482a');
  add(rocket, new THREE.LatheGeometry([[0, 2.6], [.1, 2.42], [.24, 2.05], [.33, 1.6], [.35, .9], [.33, .2], [.24, 0], [0, 0]].map(p => new THREE.Vector2(...p)), 40), white); add(rocket, new THREE.CylinderGeometry(.352, .352, .16, 40), red, 0, 1.0, 0); add(rocket, new THREE.SphereGeometry(.13, 24, 18), gloss('#1fb6cf'), 0, 1.62, .25);
  for (let i = 0; i < 3; i++) { const f = add(rocket, new THREE.BoxGeometry(.05, .7, .42), red, Math.sin(i * 2.094) * .4, .25, Math.cos(i * 2.094) * .4); f.rotation.y = i * 2.094; }
  const flame = add(rocket, new THREE.ConeGeometry(.2, 1.3, 24).rotateX(Math.PI).translate(0, -.6, 0), lit('#ffb04a', 3)), smoke = Array.from({ length: 16 }, () => add(group, new THREE.IcosahedronGeometry(1, 3), std('#b9e3e6', 1, { transparent: true, opacity: .55 })));
  if (lite) group.remove(rocket, ...smoke);
  return { group, screen: sc, update(t, act, { mx }) { tv.rotation.y = -.12 + mx * .12; tv.position.y = .1 + (back(act * 1.4) - 1) * 4; knobs.forEach((k, i) => k.rotation.z = Math.floor(t * (.7 + i * .4)) * .8); lamp.visible = t % 1.2 < .8;
    const k = (t * .13 + .35) % 1, y = -2.2 + k * k * 15, x = small ? -1.7 : -2.9; rocket.position.set(x + Math.sin(t * 40) * .012, y, -2.4); flame.scale.set(1, .8 + .35 * Math.sin(t * 43), 1); rocket.scale.setScalar(.95 * act + .001);
    smoke.forEach((s, i) => { const q = (k * 2.2 + i / 16) % 1; s.position.set(x + Math.cos(i * 2.4) * q * 1.5, Math.max(-2.3, y - .9 - q * 2.6), -2.4 + Math.sin(i * 2.4) * q); s.scale.setScalar((.1 + q * .42) * act + .001); s.material.opacity = (1 - q) * .5; }); } };
}

/* ---------- Documentary: Claude Shannon on the big screen, Elon Musk on an old television in front ---------- */
export function documentary(ctx) {
  const group = new THREE.Group(), main = shannon(ctx), tv = elon({ ...ctx, lite: true }), k = ctx.small ? .42 : .44; group.add(main.group); if (!ctx.small) group.add(tv.group); tv.group.scale.setScalar(k); tv.group.position.set(ctx.small ? -1.1 : -2.35, -2.3 + 2.2 * k, 1.9);
  return { group, screen: main.screen, screens: ctx.small ? [main.screen] : [main.screen, tv.screen], hero: { o: main.screen, s: main.screen, pad: .03, ratio: 9 / 16 }, update(t, act, c) { main.update(t, act, c); tv.update(t, act, c); } };
}

/* ---------- Fast cuts: our own robot editor ---------- */
export function cuts({ screen, small }) {
  const group = new THREE.Group(), bot = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); group.add(bot); bot.add(body); body.add(head); bot.position.set(small ? -1.3 : innerWidth < innerHeight * 1.2 ? -3.4 : -4.25, small ? -2.35 : -1.9, 1.7); bot.scale.setScalar(small ? .62 : .5); const rg = small ? 1 : .68;
  const stand = add(group, new THREE.CylinderGeometry(.85 * rg, .95 * rg, .2, 80), gloss('#0f1018'), bot.position.x, bot.position.y - .11, 1.7), halo = add(group, new THREE.TorusGeometry(.86 * rg, .022, 10, 100), lit('#ffd23e', 1.8), bot.position.x, bot.position.y, 1.7); halo.rotation.x = Math.PI / 2; bot.userData.toy = true;
  const blue = gloss('#2b46ff'), white = gloss('#f3f0e6'), black = gloss('#0b0c12'), rubber = std('#1b1c22', .85), sun = lit('#ffd23e', 2);
  // one big wheel
  const wheel = new THREE.Group(); wheel.position.y = .62; body.add(wheel); add(wheel, new THREE.TorusGeometry(.46, .17, 24, 60), rubber).rotation.y = Math.PI / 2; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, b = add(wheel, new THREE.BoxGeometry(.3, .05, .07), rubber, 0, Math.cos(a) * .62, Math.sin(a) * .62); b.rotation.x = a; }
  add(wheel, new THREE.CylinderGeometry(.22, .22, .3, 6).rotateZ(Math.PI / 2), blue); for (let i = 0; i < 3; i++) add(wheel, new THREE.BoxGeometry(.1, .78, .07), white).rotation.x = i * Math.PI / 3;
  for (const s of [-1, 1]) add(body, new RoundedBoxGeometry(.12, .95, .24, 3, .05), blue, s * .3, 1.0, 0); add(body, new RoundedBoxGeometry(.95, .72, .7, 5, .2), white, 0, 1.68, 0); add(body, new RoundedBoxGeometry(.5, .24, .06, 3, .03), black, 0, 1.68, .35);
  const lights = [0, 1, 2].map(i => add(body, new THREE.SphereGeometry(.045, 16, 12), lit(['#ff4d6d', '#ffd23e', '#2fe0a0'][i], 2.4), -.14 + i * .14, 1.68, .39)); add(body, new THREE.CylinderGeometry(.1, .14, .26, 24), black, 0, 2.12, 0);
  // wide head like a pair of film reels with a visor
  head.position.y = 2.2; add(head, new RoundedBoxGeometry(1.75, 1.0, .95, 6, .34), blue, 0, .5, 0); add(head, new RoundedBoxGeometry(1.5, .74, .3, 6, .14), black, 0, .5, .38);
  const face = canvasTex(512, 256, () => {}), cx = face.image.getContext('2d'); add(head, new THREE.PlaneGeometry(1.4, .7), new THREE.MeshBasicMaterial({ map: face, transparent: true, color: new THREE.Color(1.5, 1.5, 1.5) }), 0, .5, .535);
  const reels = [-1, 1].map(s => { const r = new THREE.Group(); r.position.set(s * .95, .55, 0); r.rotation.y = Math.PI / 2; head.add(r); add(r, new THREE.CylinderGeometry(.36, .36, .14, 48).rotateX(Math.PI / 2), white); for (let i = 0; i < 5; i++) add(r, new THREE.CylinderGeometry(.075, .075, .16, 20).rotateX(Math.PI / 2), black, Math.cos(i * 1.2566) * .22, Math.sin(i * 1.2566) * .22, 0); return r; });
  add(head, new THREE.CylinderGeometry(.02, .02, .42), white, .35, 1.18, 0); const bulb = add(head, new THREE.SphereGeometry(.09, 20, 16), sun, .35, 1.42, 0);
  // floating hands: one holds scissors
  const hands = [-1, 1].map(s => { const h = new THREE.Group(); body.add(h); add(h, new THREE.SphereGeometry(.2, 30, 22), white); add(h, new THREE.TorusGeometry(.2, .035, 12, 40), blue).rotation.x = Math.PI / 2; h.userData.s = s; return h; });
  const steel = new THREE.MeshStandardMaterial({ color: '#e6e9ef', metalness: .95, roughness: .18 }), blades = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(0, .2, .1); hands[0].add(b); add(b, new THREE.BoxGeometry(.055, .62, .02), steel, 0, .3, s * .012); add(b, new THREE.TorusGeometry(.085, .025, 10, 28), lit('#ff4d6d', 1), s * .08, -.12, 0); return b; });
  const sc = screen('cuts', small ? 1.75 : 2.15); sc.position.set(small ? .75 : 2.35, 1.0, -.5); sc.rotation.y = -.18; group.add(sc); const f = new THREE.Group(); sc.add(f); frame(f, (small ? 1.75 : 2.15) * 16 / 9, small ? 1.75 : 2.15, black, .07, .12);
  // film frames that jump from place to place, like cuts
  const strips = Array.from({ length: 12 }, (_, i) => { const g = new THREE.Group(); group.add(g); add(g, new RoundedBoxGeometry(1.15, .8, .04, 3, .03), black); add(g, new THREE.PlaneGeometry(.9, .52), lit(['#ffd23e', '#ff4d6d', '#2b46ff', '#f3f0e6'][i % 4], .9), 0, 0, .025); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) add(g, new THREE.PlaneGeometry(.07, .06), lit('#f3f0e6', .7), -.48 + k * .16, s * .33, .026); return g; });
  let gx = 0, gy = 0, joy = 0, roll = 0;
  return { group, screen: sc, hero: { o: sc, s: sc, pad: .04, ratio: 16 / 9, gap: .085 }, side: { at: bot, move: x => { bot.position.x = stand.position.x = halo.position.x = x; } }, hit: bot, poke() { joy = 1; }, update(t, act, { mx, my, dt }) {
    gx += (mx - gx) * (1 - Math.exp(-dt * 5)); gy += (my - gy) * (1 - Math.exp(-dt * 5)); joy = Math.max(0, joy - dt * .55); const j = Math.sin((1 - joy) * Math.PI) * (joy > 0 ? 1 : 0), wob = Math.sin(t * 1.7);
    const px = wob * .14 - (1 - back(act * 1.3)) * 5; roll += (px - body.position.x) * 1.6; body.position.set(px, j * .9, 0); wheel.rotation.x = roll * 1 + t * .15; body.rotation.set(0, (1 - joy) * (joy > 0 ? 6.2832 : 0) + .18, -Math.cos(t * 1.7) * .06); head.rotation.set(-gy * .3 + Math.sin(t * 2.1) * .02, gx * .75, Math.sin(t * 1.1) * .05 + gx * -.08); reels.forEach((r, i) => r.rotation.z = t * (i ? -1.6 : 1.6));
    hands.forEach((h, i) => { const s = h.userData.s; h.position.set(s * (.88 + j * .15), 1.55 + Math.sin(t * 2 + i * 2) * .09 + (i ? 0 : .25) + j * .8, .35); h.rotation.z = -s * (.15 + j * .4); }); const snip = Math.abs(Math.sin(t * 4)) * .38; blades.forEach((b, i) => b.rotation.z = (i ? 1 : -1) * snip);
    lights.forEach((l, i) => l.scale.setScalar(Math.floor(t * 3) % 3 === i ? 1.5 : .8)); bulb.scale.setScalar(1 + .3 * Math.sin(t * 6));
    const blink = (t % 3.7) > 3.56 ? .1 : 1; cx.clearRect(0, 0, 512, 256); cx.fillStyle = cx.strokeStyle = '#ffd23e'; cx.lineCap = 'round'; cx.lineWidth = 24; for (const s of [-1, 1]) { const x = 256 + s * 105 + gx * 46, y = 122 - gy * 34; if (joy > .1) { cx.beginPath(); cx.arc(x, y + 22, 40, Math.PI * 1.1, Math.PI * 1.9); cx.stroke(); } else { cx.beginPath(); cx.roundRect(x - 27, y - 50 * blink, 54, 100 * blink, 27); cx.fill(); } } cx.lineWidth = 10; cx.beginPath(); cx.arc(256 + gx * 30, 178 - gy * 20, 22 + joy * 12, .4, Math.PI - .4); cx.stroke(); face.needsUpdate = true;
    strips.forEach((s, i) => { const n = Math.floor(t * 2) + i * 3, h = q => { const v = Math.sin(n * 12.9 + i * 78.2 + q * 37.7) * 43758.5; return v - Math.floor(v); }; s.position.set(-4 + h(1) * 9.5, -.6 + h(2) * 4.6, -2.2 - h(3) * 3.4); s.rotation.set(0, (h(4) - .5) * .8, (h(5) - .5) * .5); s.scale.setScalar(act * (.55 + h(6) * .7) + .001); });
  } };
}

/* ---------- AI video: pictures build themselves out of loose dots, then sit in the edit ---------- */
export function ai({ screen, small }) {
  const group = new THREE.Group(), dark = gloss('#0b1512'), mint = lit('#7df5b0', 1.5), nx = small ? 60 : 90, ny = small ? 80 : 120, n = nx * ny, ph = small ? 2 : 2.5, pw = ph * .75;
  const h = small ? 3 : 3.6, sc = screen('nobel', h); sc.position.set(small ? 1.05 : 2.1, .4, .1); sc.rotation.y = -.2; group.add(sc); const f = new THREE.Group(); sc.add(f); frame(f, h * .5625, h, dark, .07, .12);
  // the picture made of dots
  const pic = new THREE.Group(); pic.position.set(small ? -.85 : -1.75, .55, .3); pic.rotation.y = .2; group.add(pic); const uv = new Float32Array(n * 2), far = new Float32Array(n * 3), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = (i % nx + .5) / nx, v = (Math.floor(i / nx) + .5) / ny, a = rnd() * 6.2832, b = Math.acos(rnd() * 2 - 1), q = 1.5 + rnd() * 1.3; uv.set([u, v], i * 2); pos.set([(u - .5) * pw, (v - .5) * ph, 0], i * 3); far.set([Math.sin(b) * Math.cos(a) * q, Math.cos(b) * q, Math.sin(b) * Math.sin(a) * q], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('auv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('far', new THREE.BufferAttribute(far, 3));
  const map = new THREE.TextureLoader().load('media/el-ai.webp'); map.colorSpace = THREE.SRGBColorSpace; const U = { map: { value: map }, uT: { value: 0 }, uK: { value: 0 }, uN: { value: 0 }, uA: { value: 0 }, uH: { value: 900 } };
  const dots = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 auv;attribute vec3 far;uniform sampler2D map;uniform float uT,uK,uN,uH,uA;varying vec3 k;varying float o;void main(){float r=fract(sin(dot(auv,vec2(12.9,78.2)))*43758.5);float q=smoothstep(0.,1.,clamp(uK*1.7-(1.-auv.y)*.45-r*.25,0.,1.));float a=uT*.35+r*2.;vec3 w=far;w.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*w.xz;w.y+=sin(uT*1.3+r*20.)*.12;vec3 p=mix(w,position,q);k=mix(vec3(.12,.85,.45),texture2D(map,vec2((auv.x+uN)*.25,auv.y)).rgb,smoothstep(.45,1.,q));o=uA*mix(step(.45,r)*.75,1.,q);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=mix(.022,${(ph / ny * 1.25).toFixed(4)},q)*uH/-m.z*1.25;gl_Position=projectionMatrix*m;}`,
    fragmentShader: 'varying vec3 k;varying float o;void main(){if(o<.01)discard;gl_FragColor=vec4(k,o);\n#include <colorspace_fragment>\n}' })); dots.frustumCulled = false; pic.add(dots);
  const edge = new THREE.Group(); pic.add(edge); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { add(edge, new THREE.BoxGeometry(.34, .03, .03), mint, x * (pw / 2 + .1 - .155), y * (ph / 2 + .1), 0); add(edge, new THREE.BoxGeometry(.03, .34, .03), mint, x * (pw / 2 + .1), y * (ph / 2 + .1 - .155), 0); }
  const scan = add(pic, new THREE.BoxGeometry(pw + .2, .025, .025), mint, 0, 0, .03);
  // plinth with rings
  const base = new THREE.Group(); base.position.set(pic.position.x, -2.1, .3); group.add(base); add(base, new THREE.CylinderGeometry(1.15, 1.3, .26, 80), dark); const rings = [1.16, .82, .5].map((q, i) => { const m = add(base, new THREE.TorusGeometry(q, .018, 10, 90), mint, 0, .14, 0); m.rotation.x = Math.PI / 2; return m; });
  return { group, screen: sc, hero: { o: sc, s: sc, pad: .04, ratio: 9 / 16 }, update(t, act, { mx, my, h }) { const c = t / 5.2, k = c % 1, up = sm(.04, .42, k) * (1 - sm(.9, 1, k)); U.uT.value = t; U.uK.value = up; U.uN.value = Math.floor(c) % 4; U.uA.value = act; U.uH.value = h;
    pic.rotation.set(my * -.06, .2 + mx * .16, 0); pic.position.y = .55 + Math.sin(t * .8) * .05; sc.position.y = .4 + (back(act * 1.4) - 1) * 4; edge.scale.setScalar(act * (1 + .04 * Math.sin(t * 3)) + .001); scan.position.y = ph / 2 - cl(sm(.04, .46, k)) * ph; scan.visible = k > .04 && k < .46; rings.forEach((m, i) => { m.position.y = .14 + (.05 + .05 * Math.sin(t * 2.4 - i)) * i; }); base.scale.setScalar(act + .001); } };
}

/* ---------- Fizz Coffee: a twisted sound tower ---------- */
export function fizz({ screen, small }) {
  const group = new THREE.Group(), tw = new THREE.Group(); tw.position.set(small ? -1.5 : innerWidth < innerHeight * 1.2 ? -2.15 : -2.7, -2.15, 1.2); tw.scale.setScalar(small ? .5 : .56); group.add(tw); const N = 13, base = new THREE.CylinderGeometry(1.15, 1.25, .16, 6); add(tw, base, gloss('#2a0f33'), 0, .08, 0);
  const cols = ['#ff4fd0', '#b65cff', '#4f7bff', '#32c8ff'].map(c => new THREE.Color(c)), mix = k => { const x = k * 3, i = Math.min(2, Math.floor(x)); return cols[i].clone().lerp(cols[i + 1], x - i); };
  const plates = Array.from({ length: N }, (_, i) => { const k = i / (N - 1), g = new THREE.Group(), r = .92 - .34 * Math.sin(k * Math.PI); g.position.y = .3 + i * .25; tw.add(g); add(g, new RoundedBoxGeometry(r * 1.5, .13, r * 1.5, 4, .06), gloss('#3a1048', { metalness: .3 })); const ring = add(g, new RoundedBoxGeometry(r * 1.36, .1, r * 1.36, 3, .03), new THREE.MeshBasicMaterial({ color: mix(k).multiplyScalar(2) }), 0, .11, 0); g.userData = { k, ring, c: mix(k) }; return g; });
  add(tw, new THREE.CylinderGeometry(.14, .14, 3.2, 24), gloss('#2a0f33'), 0, 1.7, 0);
  // a cup of fizzy coffee floats on top
  const cup = new THREE.Group(); tw.add(cup); add(cup, new THREE.LatheGeometry([[0, 0], [.26, 0], [.3, .05], [.4, .55], [.43, .6], [.39, .6], [.35, .5], [.35, .5]].map(p => new THREE.Vector2(...p)), 48), gloss('#ffffff', { side: THREE.DoubleSide })); add(cup, new THREE.CircleGeometry(.37, 40), std('#5a2a12', .25), 0, .52, 0).rotation.x = -Math.PI / 2; add(cup, new THREE.TorusGeometry(.16, .04, 16, 40), gloss('#ffffff'), .45, .33, 0); add(cup, new THREE.CylinderGeometry(.385, .345, .24, 48, 1, true), gloss('#ff4fd0'), 0, .27, 0);
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 14), new THREE.MeshPhysicalMaterial({ color: '#ffd9f7', roughness: .05, clearcoat: 1, transparent: true, opacity: .6 }), 46), M = new THREE.Matrix4(); bub.frustumCulled = false; group.add(bub);
  const waves = [0, 1, 2, 3].map(() => { const r = add(group, new THREE.TorusGeometry(1, .012, 8, 120), new THREE.MeshBasicMaterial({ color: '#ff8be4', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), tw.position.x, -1.2, 1.2); r.rotation.x = Math.PI / 2; return r; });
  const h = small ? 1.6 : 2.3, sc = screen('fizz', h); sc.position.set(small ? .9 : 2.05, .55, -.6); sc.rotation.y = -.2; group.add(sc); const f = new THREE.Group(); sc.add(f); frame(f, h * 16 / 9, h, gloss('#f7ecff'), .06, .1);
  const tags = [['13 twisted plates', 10], ['Light rings', 6], ['Moves like sound', 2]].map(([text, i]) => { const o = new THREE.Object3D(); tw.add(o); o.position.set(-.72, plates[i].position.y, .2); return { text, o, side: -1 }; });
  return { group, screen: sc, hero: { o: sc, s: sc, pad: .04, ratio: 16 / 9, gap: .1 }, tags: [], update(t, act) { const beat = Math.pow(1 - (t * 2 % 1), 3); plates.forEach((p, i) => { const { k, ring, c } = p.userData, e = back(act * 2 - i * .07), l = .5 + .5 * Math.sin(t * 5 - i * .75) * Math.sin(t * 2.3 + i * .4); p.scale.setScalar(Math.max(.001, e)); p.rotation.y = i * .16 * act + Math.sin(t * .5) * .25 + t * .15; const s = 1 + l * .16 + beat * .05; ring.scale.set(s, 1, s); ring.material.color.copy(c).multiplyScalar(.55 + l * 1.5 + beat * .4); });
    cup.position.y = 3.72 + Math.sin(t * 1.4) * .08; cup.rotation.set(Math.sin(t) * .08, t * .5, .1); cup.scale.setScalar(1.25 * Math.max(.001, back(act * 1.8 - .7)));
    for (let i = 0; i < 46; i++) { const q = (t * (.12 + (i % 5) * .03) + i * .137) % 1, a = i * 2.4, r = .25 + (i % 7) * .32 * q, b = (.05 + (i % 4) * .035) * act * Math.sin(q * Math.PI) + 1e-4; bub.setMatrixAt(i, M.makeScale(b, b, b).setPosition(tw.position.x + Math.cos(a + t * .4) * r * .6, .1 + q * 1.9 - (i % 3) * .8, 1.2 + Math.sin(a + t * .4) * r * .6)); } bub.instanceMatrix.needsUpdate = true;
    waves.forEach((r, i) => { const q = (t * .4 + i / 4) % 1; r.scale.setScalar(.9 + q * 3.2); r.material.opacity = (1 - q) * .55 * act; }); } };
}

/* ---------- Discipline: chess, clocks and falling glass ---------- */
export function discipline({ screen, small }) {
  const group = new THREE.Group(), black = gloss('#0c0c0e'), ivory = gloss('#efe6d2'), gold = new THREE.MeshStandardMaterial({ color: '#c99a4a', metalness: 1, roughness: .25 });
  const tiles = new THREE.InstancedMesh(new RoundedBoxGeometry(1, .16, 1, 3, .03), new THREE.MeshPhysicalMaterial({ roughness: .16, clearcoat: 1 }), 63), M = new THREE.Matrix4(); group.add(tiles); for (let i = 0; i < 63; i++) { const x = i % 9, z = Math.floor(i / 9); tiles.setMatrixAt(i, M.makeTranslation(-3.6 + x + .1, -2.12, 2.4 - z)); tiles.setColorAt(i, new THREE.Color((x + z) % 2 ? '#e9dfca' : '#141416')); }
  const lathe = (p, m) => new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q))).getPoints(90), 60), m);
  const king = new THREE.Group(); group.add(king); king.add(lathe([[0, 0], [.62, 0], [.66, .1], [.6, .22], [.5, .3], [.52, .4], [.36, .52], [.25, .95], [.21, 1.5], [.24, 1.72], [.4, 1.8], [.4, 1.9], [.27, 1.96], [.33, 2.2], [.44, 2.55], [.42, 2.62], [.2, 2.74], [0, 2.8]], black)); add(king, new THREE.BoxGeometry(.11, .46, .11), black, 0, 3.0, 0); add(king, new THREE.BoxGeometry(.34, .11, .11), black, 0, 3.04, 0); for (const y of [.42, 1.86]) add(king, new THREE.TorusGeometry(y < 1 ? .5 : .405, .022, 12, 70), gold, 0, y, 0).rotation.x = Math.PI / 2;
  king.position.set(small ? -1.3 : -1.9, -2.04, 1.4);
  const pawns = [[-2.5, 2.4], [.5, 2.4], [2.6, 1.4], [3.5, .4], [.5, -.6]].map(([x, z]) => { const p = lathe([[0, 0], [.36, 0], [.38, .08], [.3, .18], [.2, .3], [.12, .62], [.13, .72], [.25, .78], [.13, .84], [.23, .98], [.23, 1.1], [.12, 1.24], [0, 1.27]], ivory); p.position.set(x, -2.04, z); group.add(p); return p; });
  const dial = canvasTex(512, 512, g => { g.fillStyle = '#f3ead6'; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill(); g.fillStyle = '#1b1510'; g.font = '600 50px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => g.fillText(s, 256 + Math.sin(i * Math.PI / 6) * 192, 256 - Math.cos(i * Math.PI / 6) * 192)); for (let i = 0; i < 60; i++) { g.save(); g.translate(256, 256); g.rotate(i * Math.PI / 30); g.fillRect(-2, -244, 4, i % 5 ? 10 : 20); g.restore(); } });
  const clocks = [[-3.2, 1.7, -1.6, .8], [.55, 2.4, -1.9, .55], [4.1, 1.9, -2.2, .7]].map(([x, y, z, s], i) => { const c = new THREE.Group(); c.position.set(x, y, z); c.scale.setScalar(s); group.add(c); add(c, new THREE.CylinderGeometry(1.08, 1.08, .2, 70).rotateX(Math.PI / 2), gold, 0, 0, -.12); add(c, new THREE.TorusGeometry(1.03, .08, 20, 90), gold); add(c, new THREE.CircleGeometry(1, 70), std('#fff', .4, { map: dial }), 0, 0, .002); add(c, new THREE.CylinderGeometry(.12, .12, .22, 24), gold, 0, 1.18, 0); add(c, new THREE.TorusGeometry(.17, .035, 12, 40), gold, 0, 1.42, 0); const hand = (w, l) => { const h = add(c, new THREE.BoxGeometry(w, l, .02).translate(0, l / 2 - .08, 0), black, 0, 0, .04); return h; }; c.userData = { y, m: hand(.045, .8), h: hand(.07, .54), i }; return c; });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, .6, 0, -.45, -.35, 0, .5, -.2, .06], 3)); tri.computeVertexNormals(); const shards = new THREE.InstancedMesh(tri, new THREE.MeshPhysicalMaterial({ color: '#cfd8e6', roughness: .04, metalness: .5, clearcoat: 1, transparent: true, opacity: .75, side: THREE.DoubleSide }), 60), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(0, 0, 0), S = V(1, 1, 1); shards.frustumCulled = false; group.add(shards);
  const h = small ? 3.1 : 3.6, sc = screen('discipline', h); sc.position.set(small ? 1.15 : 1.95, .35, .1); sc.rotation.y = -.2; group.add(sc); const f = new THREE.Group(); sc.add(f); frame(f, h * .5625, h, black, .06, .1);
  return { group, screen: sc, hero: { o: sc, s: sc, pad: .04, ratio: 9 / 16 }, update(t, act, { mx }) { const k = back(act * 1.4); king.position.y = -2.04 + (1 - Math.min(1, k)) * 5; king.rotation.set(0, t * .3, mx * .05); pawns.forEach((p, i) => p.position.y = -2.04 + (1 - Math.min(1, back(act * 1.8 - i * .14))) * 4); clocks.forEach(c => { const d = c.userData; c.position.y = d.y + Math.sin(t * .7 + d.i * 2) * .12; c.rotation.set(0, .25 - d.i * .25 + mx * .2, Math.sin(t * .5 + d.i) * .08); d.m.rotation.z = -t * 1.2 - d.i; d.h.rotation.z = -t * .1 - d.i * 2; c.scale.setScalar([.8, .55, .7][d.i] * Math.max(.001, back(act * 1.6 - d.i * .15))); });
    for (let i = 0; i < 60; i++) { const q = (t * (.035 + (i % 5) * .008) + i * .618) % 1; P.set(-5.5 + (i * 3.77) % 11.5, 4.6 - q * 7, -3.5 + (i * 1.93) % 5.5); E.set(t * .5 + i, t * .3 + i * 2, i); S.setScalar((.05 + (i % 4) * .05) * act * Math.sin(q * Math.PI) + 1e-4); shards.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S)); } shards.instanceMatrix.needsUpdate = true; } };
}

/* ---------- Toko Menus: three films round a glossy star ---------- */
export function toko({ screen, small }) {
  const group = new THREE.Group(), blue = gloss('#4b57ff'), lime = gloss('#c9f03a'), pearl = gloss('#a9b0e6');
  const lap = new THREE.Group(); lap.position.set(small ? .1 : .35, -1.35, .3); lap.scale.setScalar(.82); group.add(lap); const alu = new THREE.MeshStandardMaterial({ color: '#5d6284', metalness: .55, roughness: .5 }), key = std('#15161f', .6);
  add(lap, new RoundedBoxGeometry(4.3, .13, 2.8, 4, .06), alu); add(lap, new THREE.BoxGeometry(3.8, .01, 1.35), key, 0, .067, -.35); add(lap, new RoundedBoxGeometry(1.3, .012, .8, 2, .005), std('#aeb2c8', .35, { metalness: .6 }), 0, .067, .85);
  const kg = new RoundedBoxGeometry(.225, .03, .2, 2, .02), ks = new THREE.InstancedMesh(kg, std('#262837', .55), 70), M = new THREE.Matrix4(); for (let i = 0; i < 70; i++) ks.setMatrixAt(i, M.makeTranslation(-1.73 + (i % 14) * .266, .08, -.88 + Math.floor(i / 14) * .26)); lap.add(ks);
  const lid = new THREE.Group(); lid.position.set(0, .06, -1.38); lap.add(lid); add(lid, new RoundedBoxGeometry(4.3, 2.72, .08, 4, .05), alu, 0, 1.36, -.05); add(lid, new RoundedBoxGeometry(4.2, 2.62, .02, 2, .01), std('#08090f', .2), 0, 1.36, -.005);
  const main = screen('toko-explainer', 2.27); main.position.set(0, 1.37, .012); lid.add(main);
  const cards = [['toko-launch', small ? -1.1 : -1.75, 2.0, -.9, .28], ['toko-restaurants', small ? 1.4 : 3.05, 1.75, -1.2, -.42]].map(([id, x, y, z, r]) => { const s = screen(id, 1.45); s.position.set(x, y, z); s.rotation.y = r; s.userData.y = y; group.add(s); frame(s, 1.45 * 16 / 9, 1.45, pearl, .06, .09); return s; });
  const star = new THREE.Group(); star.position.set(small ? -1.5 : -2.35, -.9, 1.3); group.add(star); for (let i = 0; i < 3; i++) { const a = add(star, new THREE.CapsuleGeometry(.2, 1.15, 12, 30), blue); a.rotation.z = i * Math.PI / 3; }
  const balls = Array.from({ length: 16 }, (_, i) => { const m = add(group, i % 4 === 3 ? new THREE.TorusGeometry(.24, .1, 24, 50) : new THREE.SphereGeometry(.12 + rnd() * .26, 40, 30), [lime, blue, pearl][i % 3]); m.userData.h = small ? V(-5 + rnd() * 11, -1.4 + rnd() * 5, -3.2 + rnd() * 3.2) : i % 4 ? V(-2.4 + rnd() * 8.4, 2.5 + rnd() * 1.1, -3 + rnd() * 2) : V(1.5 + rnd() * 4, -1.6 + rnd() * .7, -2 + rnd() * 2); return m; });
  return { group, screen: main, screens: [cards[0], main, cards[1]], hero: { o: cards[0], s: cards[0], pad: .05, ratio: 16 / 9 }, update(t, act, { mx }) { lid.rotation.x = -.22 + (1 - sm(.3, .95, act)) * 1.75; lap.rotation.y = -.16 + mx * .1; star.rotation.set(.2, t * .7, t * .3); star.scale.setScalar(back(act * 1.3)); cards.forEach((c, i) => c.position.y = c.userData.y + (back(act * 1.5 - .2 - i * .2) - 1) * 5 + Math.sin(t * .9 + i * 2) * .07); balls.forEach((b, i) => { b.position.copy(b.userData.h).addScalar(0); b.position.y += Math.sin(t * .7 + i) * .22; b.rotation.set(t * .4 + i, t * .3, 0); b.scale.setScalar(Math.max(.001, back(act * 1.6 - (i % 5) * .1))); }); } };
}

/* ---------- The end: every film in one ring round the reel ---------- */
export function finale({ screen, small, poster, ids }) {
  // the showreel on top and a curved belt of films in front below it. One film after another with the same gap, so nothing covers anything.
  const group = new THREE.Group(), show = new THREE.Group(), ring = new THREE.Group(), edge = std('#101318', .3, { metalness: .6 }); group.add(show);
  const W = small ? 5 : 8.4, bh = small ? 2 : 1.7, rh = small ? 2.7 : 3.05, gap = small ? .4 : .5, H = rh + bh + .5, R = W * .75, reach = W * .56;
  const box = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); show.add(box); // only for measuring, never drawn
  const sc = screen('reel', rh); sc.position.y = H / 2 - rh / 2; show.add(sc); const f = new THREE.Group(); sc.add(f); frame(f, rh * 16 / 9, rh, edge, .06, .1);
  ring.position.set(0, -H / 2 + bh / 2, 0); show.add(ring);
  // tall and wide films take turns
  const tall = ids.filter(p => p.h >= p.w), wide = ids.filter(p => p.h < p.w), mix = []; for (let a = 0, b = 0; a < tall.length || b < wide.length;) mix.push(b >= wide.length || (a < tall.length && a * wide.length <= b * tall.length) ? tall[a++] : wide[b++]);
  let len = 0; const cards = mix.map(p => { const r = p.w / p.h, h = r > 1 ? bh * .68 : bh, m = poster(p.id, h, r); frame(m, h * r, h, edge, .03, .05); ring.add(m); m.userData.s = len + h * r / 2; len += h * r + gap; return m; });
  return { group, screen: sc, ring, hero: { o: show, s: box, pad: .02, ratio: W / H, d: small ? 6.5 : 5.6 }, update(t, act, { mx }) {
    cards.forEach(m => { const s = ((m.userData.s + t * .28 + mx * .5 + len / 2) % len + len) % len - len / 2, a = s / R, k = sm(reach, reach * .9, Math.abs(s)) * act; m.position.set(Math.sin(a) * R, 0, (Math.cos(a) - 1) * R * .5); m.rotation.y = a * .6; m.scale.setScalar(Math.max(.001, k)); m.visible = k > .01; });
  } };
}

/* Praveen's own Illustrator drawings, cut out like stickers */
const ART = ['brain', 'goggles', 'cell', 'boy', 'mouse', 'eye'];
function sticker(id, size) {
  const N = 640, map = canvasTex(N, N, () => {}), g = map.image.getContext('2d'), img = new Image();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, alphaTest: .5, side: THREE.DoubleSide }));
  img.onload = () => { const k = (N - 40) / Math.max(img.width, img.height), w = img.width * k, h = img.height * k, x = (N - w) / 2, y = (N - h) / 2, c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'); q.drawImage(img, x, y, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff1dc'; q.fillRect(0, 0, N, N); for (let i = 0; i < 32; i++) g.drawImage(c, Math.cos(i / 32 * 6.2832) * 13, Math.sin(i / 32 * 6.2832) * 13); g.drawImage(img, x, y, w, h); map.needsUpdate = true; };
  img.src = `media/art-${id}.webp`; return m;
}

/* ---------- What is hidden inside each stone ---------- */
export function cores({ poster, tints, small }) {
  const film = new THREE.Group(); ['darkside', 'toko-launch', 'robots'].forEach((id, i) => { const a = i / 3 * 6.2832, m = poster(id, .82, 16 / 9); m.position.set(Math.sin(a) * .62, 0, Math.cos(a) * .62); m.rotation.y = a; film.add(m); });
  for (const y of [-.52, .52]) add(film, new THREE.TorusGeometry(.95, .016, 8, 90), lit(tints[1], 2), 0, y, 0).rotation.x = Math.PI / 2;
  const chart = new THREE.Group(), bars = [.35, .55, .8, 1.15, 1.65].map((h, i) => { const m = add(chart, new RoundedBoxGeometry(.26, 1, .26, 3, .04).translate(0, .5, 0), new THREE.MeshPhysicalMaterial({ color: tints[2], emissive: tints[2], emissiveIntensity: .55, roughness: .15, clearcoat: 1 }), -.76 + i * .38, -.8, 0); m.userData.h = h; return m; });
  const rise = add(chart, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.95, -.3, .2), V(-.4, -.1, .2), V(.1, .25, .2), V(.55, .65, .2), V(.95, 1.25, .2)]), 60, .025, 8), lit('#d9fff7', 2)); add(chart, new THREE.ConeGeometry(.1, .24, 20), lit('#d9fff7', 2), 1.0, 1.36, .2).rotation.z = -.6;
  const link = new THREE.Group(), metal = c => new THREE.MeshPhysicalMaterial({ color: c, metalness: .55, roughness: .16, clearcoat: 1, emissive: c, emissiveIntensity: .3 }), a = add(link, new THREE.TorusGeometry(.62, .15, 32, 90), metal('#ff8a2a'), -.36), b = add(link, new THREE.TorusGeometry(.62, .15, 32, 90), metal('#25e0c0'), .36); b.rotation.x = Math.PI / 2;
  const globe = new THREE.Group(), n = 900, p = []; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, q = Math.sqrt(1 - y * y), k = i * 2.39996; p.push(q * Math.cos(k) * .85, y * .85, q * Math.sin(k) * .85); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); globe.add(new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(tints[5]).multiplyScalar(1.8), size: .035 })));
  add(globe, new THREE.SphereGeometry(.4, 40, 30), gloss('#dfe9ff', { emissive: '#5f8fff', emissiveIntensity: .7 })); [0, 1, 2].forEach(i => { const r = add(globe, new THREE.TorusGeometry(1.08 + i * .1, .012, 8, 100), lit(tints[5], 1.7)); r.rotation.set(1.2 + i * .5, i * .8, 0); });
  // models and drawings outside the stone and far behind it. Spots are [what, x, y, distance, size, tilt, turn, roll, air, way of moving]
  const around = spots => {
    const g = new THREE.Group(), all = spots.map(([what, x, y, d, size, tilt, turn, roll, air, move], i) => { const model = typeof what === 'number', o = model ? bp.copy(what, air) : sticker(what, 1); if (!model) o.material.color.setScalar(1 - air * .5); g.add(o); return { o, model, x, y, d, size, tilt, turn, roll, move, i }; });
    return { group: g, update(t, k) { g.visible = k > .01; if (!g.visible) return; for (const { o, model, x, y, d, size, tilt, turn, roll, move, i } of all) {
      const a = cl((model ? k : k * (1 - ak)) * 1.6 - i * .05), s = Math.sin(t * .4 + i * 2), e = 1 - (1 - a) ** 3; o.visible = a > .01; o.scale.setScalar(size * (model ? .7 + .3 * e : Math.max(.001, back(a)))); if (model) o.userData.u.uR.value = a * 1.16;
      o.position.set(x, y + s * .02 * d * .5, -d); o.rotation.set(tilt, turn, roll + s * .04);
      if (move === 'fly') { o.position.x += Math.sin(t * .16) * d * .07 + (1 - e) * -d * .5; o.position.y += Math.sin(t * .32) * d * .015; o.rotation.z += Math.cos(t * .16) * -.12; }
      if (move === 'sail') { o.position.x += Math.sin(t * .07) * d * .05; o.position.y = y + Math.sin(t * .8) * .06; o.rotation.z = Math.sin(t * .6) * .025; }
      if (move === 'dive') { o.position.x += Math.sin(t * .13) * d * .05; o.position.y = y + Math.sin(t * .5) * .12 - (1 - e) * 2; o.rotation.z = roll + Math.cos(t * .5) * .05; }
      if (move === 'spin') o.rotation.y = turn + t * .12;
    } } };
  };
  const draw = new THREE.Group(), art = new THREE.Group(), bp = plans(small); draw.add(art, bp.group); let on = 0, since = 0, chosen = false, was = 0, ak = 0; const film9 = poster('science', 1.5, 9 / 16); film9.position.z = -.1; art.add(film9); const st = ART.map((id, i) => { const m = sticker(id, [1.05, .95, 1.1, 1.05, 1.2, 1.15][i]); art.add(m); return m; });
  return [film, chart, link, draw, globe].map((o, i) => ({ o, around, now: () => on, choose(n) { on = n; chosen = true; }, update(t, k, mouse) { o.visible = k > .01; o.scale.setScalar(Math.max(.001, back(k) * [1.35, 1.1, 1.1, small ? 1.12 : 1.42, 1.1][i])); if (i === 0) o.rotation.set(.12, t * .45, 0); if (i === 1) { o.rotation.y = -.35 + Math.sin(t * .5) * .2; bars.forEach((m, j) => m.scale.y = Math.max(.01, m.userData.h * cl(k * 1.8 - j * .16) * (1 + .03 * Math.sin(t * 2 + j)))); rise.visible = k > .6; } if (i === 2) o.rotation.set(t * .35, t * .5, 0); if (i === 3) { const dt = Math.min(.05, Math.max(0, t - was)); was = t; if (k < .01) since = t; else if (!chosen && t - since > 7) { on = (on + 1) % 5; since = t; } bp.update(t, k, on, mouse, dt); ak += ((on === 4 ? 1 : 0) - ak) * (1 - Math.exp(-dt * 5)); art.visible = ak > .01; art.scale.setScalar(Math.max(.001, ak * (small ? 1.15 : 1))); film9.rotation.y = Math.sin(t * .5) * .25; st.forEach((m, j) => { const a = t * .28 + j * 1.0472; m.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.12 + Math.sin(t * 1.3 + j) * .04, .35 + Math.sin(a * 2) * .12); m.rotation.z = Math.sin(t * .8 + j) * .18; }); } if (i === 4) o.rotation.set(.2, t * .3, .1); } }));
}
