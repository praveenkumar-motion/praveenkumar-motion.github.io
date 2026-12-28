// 3D blueprints for the illustration stone: jet, submarine, ship, motherboard. All drawn in code, each cut open on one side.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), { sin, cos, PI, sqrt, abs, exp } = Math;

const uni = (air = 0) => ({ uR: { value: 0 }, uF: { value: air }, uC: { value: new THREE.Color('#a024b4') } }); // uF: how much of the sky colour is mixed in, for things far away
const REVEAL = 'float e=mix(-2.4,2.4,uR)-px;';
class Plan {
  L = []; B = []; F = []; N = [];
  line(p, b = .8, close) { for (let i = 0; i < p.length - (close ? 0 : 1); i++) { const a = p[i], c = p[(i + 1) % p.length]; this.L.push(a.x, a.y, a.z, c.x, c.y, c.z); this.B.push(b, b); } }
  quad(a, b, c, d) { const n = b.clone().sub(a).cross(d.clone().sub(a)); if (n.lengthSq() < 1e-14) n.copy(c).sub(b).cross(d.clone().sub(b)); n.normalize(); for (const v of [a, b, c, a, c, d]) { this.F.push(v.x, v.y, v.z); this.N.push(n.x, n.y, n.z); } }
  face(p, b = .8) { this.quad(...p); this.line(p, b, true); }
  // a curved sheet from f(i, j); every "du"th and "dv"th line is drawn
  sheet(f, nu, nv, du, dv, b = .5) {
    const g = []; for (let i = 0; i <= nu; i++) { g[i] = []; for (let j = 0; j <= nv; j++) g[i][j] = f(i / nu, j / nv); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) this.quad(g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]);
    for (let i = 0; i <= nu; i += du) this.line(g[i], i && i < nu ? b : 1); for (let j = 0; j <= nv; j += dv) this.line(g.map(r => r[j]), j && j < nv ? b : 1);
  }
  solid(g, x = 0, y = 0, z = 0, r = [0, 0, 0], b = .8, ang = 25) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(x, y, z); g.applyMatrix4(m); const e = new THREE.EdgesGeometry(g, ang).attributes.position.array, n = g.index ? g.toNonIndexed() : g;
    for (const v of e) this.L.push(v); for (let i = 0; i < e.length / 3; i++) this.B.push(b); for (const v of n.attributes.position.array) this.F.push(v); for (const v of n.attributes.normal.array) this.N.push(v);
  }
  box(w, h, d, x, y, z, b, r) { this.solid(new THREE.BoxGeometry(w, h, d), x, y, z, r, b); }
  tube(r0, r1, h, x, y, z, r, b, n = 12) { this.solid(new THREE.CylinderGeometry(r0, r1, h, n), x, y, z, r, b); }
  ring(R, x, y, z, ax = 'y', b = .8, n = 28) { const p = []; for (let i = 0; i < n; i++) { const c = cos(i / n * 2 * PI) * R, s = sin(i / n * 2 * PI) * R; p.push(ax === 'x' ? V(x, y + c, z + s) : ax === 'z' ? V(x + c, y + s, z) : V(x + c, y, z + s)); } this.line(p, b, true); }
  build() {
    const u = uni(), g = new THREE.Group(), f = new THREE.BufferGeometry(), l = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute(this.F, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); l.setAttribute('position', new THREE.Float32BufferAttribute(this.L, 3)); l.setAttribute('b', new THREE.Float32BufferAttribute(this.B, 1));
    g.add(new THREE.Mesh(f, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, vertexShader: 'varying vec3 n;varying float px;void main(){n=normalMatrix*normal;px=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 n;varying float px;uniform float uR,uF;uniform vec3 uC;void main(){${REVEAL}e-=.45;if(e<0.)discard;vec3 q=normalize(n);if(!gl_FrontFacing)q=-q;float k=max(0.,dot(q,normalize(vec3(-.45,.75,.5))));vec3 c=mix(vec3(.006,.022,.085),vec3(.05,.19,.56),k*k*.9+.06);gl_FragColor=vec4(mix(c+vec3(.2,.55,1.)*exp(-e*14.)*.8,uC*.5,uF),1.);}` })));
    g.add(new THREE.LineSegments(l, new THREE.ShaderMaterial({ uniforms: u, transparent: true, vertexShader: 'attribute float b;varying float px,k;void main(){k=b;px=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying float px,k;uniform float uR,uF;uniform vec3 uC;void main(){${REVEAL}if(e<0.)discard;gl_FragColor=vec4(mix(vec3(.3,.58,1.),vec3(.93,.98,1.),k)*(1.+2.2*exp(-e*9.)),clamp(k*1.05,0.,1.)*(1.-uF*.7));}` })));
    g.userData.u = u; return g;
  }
}

function jet() {
  const P = new Plan(), S = 1 / 13.8, TE = [[0, -18.5], [3.3, -16.4], [6.5, -18.5], [15.5, -12.65], [24.2, -18.3], [26.2, -17.1]];
  const le = x => -.649 * x, te = x => { for (let i = 1; i < TE.length; i++) if (x <= TE[i][0]) { const [a, b] = [TE[i - 1], TE[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return TE.at(-1)[1]; };
  const thick = (x, v) => { const c = 2.5 * sqrt(v) * (1 - v); return c * (1.7 * exp(-((x / 3.6) ** 2)) + .85 * (1 - x / 28)) + 1.15 * exp(-(((x - 6.4) / 1.5) ** 2)) * exp(-(((v - .5) / .3) ** 2)); };
  const at = (x, v, up, s) => V(s * x * S, (up ? thick(x, v) + (x < 2 ? .5 * exp(-((x / 1.2) ** 2) - (((v - .2) / .09) ** 2)) : 0) : -.4 * thick(x, v)) * S * 1.35, (le(x) + (te(x) - le(x)) * v + 10) * S);
  P.sheet((u, v) => at(u * 26.2, v, true, 1), 48, 16, 4, 4, .42); P.sheet((u, v) => at(u * 26.2, v, false, 1), 48, 8, 48, 8, .3); P.sheet((u, v) => at(u * 26.2, v, false, -1), 48, 8, 4, 2, .3);
  for (let x = 1.2; x < 25; x += 1.55) { const n = 14, up = [], lo = []; for (let i = 0; i <= n; i++) { up.push(at(x, i / n, true, -1)); lo.push(at(x, i / n, false, -1)); } for (let i = 0; i < n; i++) P.quad(lo[i], lo[i + 1], up[i + 1], up[i]); P.line(up, .95); }
  for (const v of [.06, .3, .62, .86]) { const n = 40, up = [], lo = []; for (let i = 0; i <= n; i++) { up.push(at(i / n * 25.5, v, true, -1)); lo.push(at(i / n * 25.5, v, false, -1)); } for (let i = 0; i < n; i++) P.quad(lo[i], lo[i + 1], up[i + 1], up[i]); P.line(up, 1); }
  for (const x of [-5.4, -7.3]) { for (const [r0, r1, h, z] of [[.95, .8, 1.2, -5.8], [.8, .95, 2.4, -7.7], [.95, .7, 2, -10], [.7, .9, 1.6, -11.9]]) P.tube(r0 * S, r1 * S, h * S, x * S, 1.75 * S, (z + 10) * S, [PI / 2, 0, 0], .95); for (let z = -6; z > -12.5; z -= .5) P.ring(.98 * S, x * S, 1.75 * S, (z + 10) * S, 'z', .55, 16); }
  for (let i = 0; i < 6; i++) P.box(1.1 * S, .5 * S, 2.6 * S, -(10.2 + i * 2.05) * S, .75 * S * (1 - i * .1), (-9.8 - i * 1.0 + 10) * S, .75);
  for (const [x, z] of [[0, -4.2], [5.4, -12], [-5.4, -12]]) { P.tube(.12 * S, .12 * S, 2.2 * S, x * S, -1.5 * S, (z + 10) * S, undefined, .7, 6); for (const s of [-.45, .45]) P.tube(.62 * S, .62 * S, .35 * S, (x + s) * S, -2.6 * S, (z + 10) * S, [0, 0, PI / 2], .9, 14); }
  return P.build();
}

function submarine() {
  const P = new Plan(), A = 1.72, R = x => x < -1.2 ? .37 * sqrt(Math.max(.002, 1 - ((x + 1.2) / .54) ** 2)) : x > .62 ? .37 * Math.max(.05, cos(cl((x - .62) / 1.12) * PI / 2) ** .85) : .37;
  const hull = (x0, x1, a0, a1, n, m, du, dv, b) => P.sheet((u, v) => { const x = x0 + (x1 - x0) * u, a = a0 + (a1 - a0) * v, r = R(x); return V(x, r * cos(a), r * sin(a)); }, n, m, du, dv, b);
  hull(-1.12, .78, -PI, 0, 38, 14, 2, 7, .3); hull(-1.12, .78, PI * .82, PI, 38, 3, 2, 3, .45); hull(-1.735, -1.12, -PI, PI, 14, 28, 2, 4, .5); hull(.78, A, -PI, PI, 18, 28, 3, 4, .5);
  const half = y => sqrt(Math.max(0, .36 ** 2 - y * y)), deck = (x0, x1, y) => P.face([V(x0, y, -half(y)), V(x1, y, -half(y)), V(x1, y, half(y) * .72), V(x0, y, half(y) * .72)], .95);
  deck(-1.12, -.42, .12); deck(-1.12, -.42, -.05); deck(-1.12, .78, -.21); deck(.42, .78, .05);
  for (const x of [-1.12, -.42, .4, .78]) { const p = []; for (let i = 0; i <= 16; i++) { const a = PI + i / 16 * PI; p.push(V(x, .365 * cos(a), .365 * sin(a))); } for (let i = 0; i < 16; i++) P.quad(V(x, 0, 0), p[i], p[i + 1], V(x, 0, 0)); P.line(p, 1); P.ring(.09, x, .03, -.18, 'x', .8, 12); }
  for (let i = 0; i < 6; i++) for (const z of [-.12, .1]) { const x = -.33 + i * .125; P.tube(.045, .045, .5, x, .03, z, undefined, .95, 12); P.ring(.05, x, .16, z, 'y', .7, 12); P.ring(.05, x, -.08, z, 'y', .7, 12); }
  for (const [y, z] of [[-.13, .08], [-.13, -.1], [.03, .08], [.03, -.1]]) P.tube(.032, .032, .34, -.92, y, z, [0, 0, PI / 2], .9, 10);
  for (let i = 0; i < 5; i++) { P.box(.07, .09, .1, -.98 + i * .12, .17, -.12, .8); P.box(.05, .05, .07, -.96 + i * .12, .15, .1, .8); }
  P.solid(new THREE.SphereGeometry(.12, 12, 8), .53, -.07, 0, undefined, .85, 10); P.tube(.13, .13, .05, .53, -.19, 0, undefined, .9, 16); P.tube(.09, .09, .2, .69, .13, -.05, [0, 0, PI / 2], .9, 14); P.tube(.1, .06, .17, .69, -.1, 0, [0, 0, PI / 2], .9, 14); P.tube(.016, .016, .5, 1.6, 0, 0, [0, 0, PI / 2], .9, 8);
  const sail = new THREE.Shape(); sail.moveTo(-.21, 0); sail.quadraticCurveTo(-.17, .065, 0, .055); sail.lineTo(.23, 0); sail.lineTo(0, -.055); sail.quadraticCurveTo(-.17, -.065, -.21, 0);
  P.solid(new THREE.ExtrudeGeometry(sail, { depth: .32, bevelEnabled: false, curveSegments: 5 }), -.72, .33, 0, [-PI / 2, 0, 0], .95, 18); P.box(.16, .015, .52, -.76, .53, 0, .95); P.tube(.011, .011, .3, -.76, .78, 0, undefined, 1, 6); P.tube(.009, .009, .2, -.68, .73, .015, undefined, 1, 6); P.tube(.012, .012, .13, -.62, .7, -.015, undefined, 1, 6);
  for (const a of [0, PI / 2, PI, -PI / 2]) { const c = cos(a), s = sin(a); P.face([V(1.18, c * .2, s * .2), V(1.32, c * .47, s * .47), V(1.47, c * .47, s * .47), V(1.5, c * .08, s * .08)], 1); }
  P.tube(.05, .02, .14, 1.82, 0, 0, [0, 0, -PI / 2], 1, 12); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI, q = (r, da, x) => V(x, r * cos(a + da), r * sin(a + da)); P.face([q(.04, -.25, 1.77), q(.24, .1, 1.79), q(.25, .5, 1.84), q(.05, .5, 1.85)], .95); }
  return P.build();
}

function ship() {
  const P = new Plan(), X = 1.85, a01 = x => (x + X) / (2 * X), W = x => { const a = cl(a01(x)); return .3 * Math.min(1, a / .34) ** .62 * Math.min(1, (1 - a) / .13) ** .45; }, D = x => .1 + .13 * (2 * a01(x) - 1) ** 2, K = -.46;
  const pt = (x, v, s) => { const y = D(x) + (K - D(x)) * v, k = sqrt(Math.max(0, 1 - v ** 4)); return V(x + (x < -1.2 ? (x + 1.2) / .65 * -.13 * v * 1 : 0), y, s * W(x) * k); };
  const side = (x0, x1, s, n, du, b) => P.sheet((u, v) => pt(x0 + (x1 - x0) * u, v, s), n, 10, du, 2, b);
  side(-X, X, -1, 60, 3, .3); side(-X, -1.18, 1, 14, 2, .5); side(1.32, X, 1, 12, 2, .5);
  const deck = (x0, x1, y, near = .8) => { const n = 30, f = [], b = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, yy = y === 'top' ? D(x) : y, v = cl((yy - D(x)) / (K - D(x))), w = W(x) * sqrt(Math.max(0, 1 - v ** 4)); f.push(V(x, yy, w * near)); b.push(V(x, yy, -w)); } for (let i = 0; i < n; i++) P.quad(b[i], b[i + 1], f[i + 1], f[i]); P.line(f, 1); P.line(b, .6); };
  deck(-X, X, 'top', 1); for (const y of [0, -.1, -.2]) deck(-1.18, 1.32, y); deck(-1.18, 1.32, -.42, .6);
  for (let x = -1.18; x <= 1.33; x += .125) for (const [y0, y1] of [[0, D(x)], [-.1, 0], [-.2, -.1]]) P.face([V(x, y0, -W(x) * .95), V(x, y0, W(x) * .55), V(x, y1, W(x) * .55), V(x, y1, -W(x) * .95)], .6);
  for (let i = 0; i < 6; i++) { const x = -.95 + i * .23; P.tube(.085, .085, .34, x, -.32, .02, [PI / 2, 0, 0], .95, 16); P.ring(.05, x, -.32, .195, 'z', .9, 12); for (const s of [-.03, .03]) P.ring(.014, x + s, -.35, .197, 'z', .9, 8); }
  for (let i = 0; i < 4; i++) { P.box(.1, .2, .2, .55 + i * .15, -.31, 0, .95); P.tube(.035, .035, .08, .55 + i * .15, -.18, 0, undefined, .9, 10); } P.tube(.016, .016, .75, 1.42, -.36, 0, [0, 0, PI / 2], 1, 8);
  for (const [w, y, d, x] of [[2.35, .16, .46, .02], [2.0, .26, .4, .02], [1.55, .36, .33, -.02]]) { P.box(w, .095, d, x, y, 0, .95); for (let i = 0; i < w / .07 - 1; i++) { const q = x - w / 2 + .05 + i * .07; P.line([V(q, y - .02, d / 2 + .002), V(q + .035, y - .02, d / 2 + .002), V(q + .035, y + .025, d / 2 + .002), V(q, y + .025, d / 2 + .002)], .6, true); } }
  P.box(.2, .1, .36, -.72, .45, 0, 1); for (let i = 0; i < 4; i++) { const x = -.42 + i * .32; P.tube(.062, .07, .42, x, .6, 0, [0, 0, -.13], 1, 14); P.tube(.066, .066, .07, x + .022, .77, 0, [0, 0, -.13], 1, 14); }
  for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const g = new THREE.SphereGeometry(.03, 8, 5); g.scale(2.1, .8, .8); P.solid(g, -.6 + i * .17, .345, s * .2, undefined, .75, 30); }
  for (const [x, h] of [[-1.4, .95], [1.35, .85]]) P.tube(.009, .014, h, x, .15 + h / 2, 0, [0, 0, -.07], 1, 6);
  const m0 = V(-1.37, 1.08, 0), m1 = V(1.38, .98, 0); P.line([V(-1.85, .24, 0), m0, m1, V(1.85, .24, 0)], .6); for (const s of [1, -1]) for (const k of [0, .1, .2]) { P.line([V(-1.38, .85, 0), V(-1.45 + k, D(-1.4), s * .18)], .5); P.line([V(1.37, .8, 0), V(1.3 + k, D(1.3), s * .24)], .5); }
  for (let i = 0; i < 4; i++) P.line([V(-.4 + i * .32, .8, .06), V(-.55 + i * .32, .32, .19)], .45);
  P.face([V(1.8, -.12, 0), V(1.92, -.14, 0), V(1.92, -.44, 0), V(1.77, -.44, 0)], 1); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4, q = (r, d, x) => V(x, -.36 + r * cos(a + d), r * sin(a + d)); P.face([q(.01, 0, 1.72), q(.12, -.25, 1.71), q(.14, .25, 1.74), q(.02, .6, 1.75)], 1); }
  return P.build();
}

function motherboard() {
  const P = new Plan(), t = .025; P.box(2.9, .05, 2.2, 0, 0, 0, 1);
  const tr = (p, b = .5) => P.line(p.map(([x, z]) => V(x, t + .003, z)), b);
  for (let i = 0; i < 14; i++) { const d = i * .032; tr([[.28, -.62 + d], [.52 + (13 - i) * .012, -.62 + d], [.62 + (13 - i) * .012, -.74 + d * 1.3], [.8, -.74 + d * 1.3]]); tr([[-.52 + d * 1.1, -.1], [-.52 + d * 1.1, .12 + d * .3], [-.75 + d * 1.6, .32 + d * .3], [-.75 + d * 1.6, .5]]); tr([[-.62, -.6 + d], [-.82 - d * .4, -.6 + d], [-.95 - d * .3, -.72 + d * 1.5], [-1.2, -.72 + d * 1.5]], .4); tr([[.4 + d, .1], [.4 + d, .3 - d * .4], [.62 + d * .6, .45], [.75, .52 + d * .7]], .4); }
  for (const [x, z] of [[-1.36, -1.0], [1.36, -1.0], [-1.36, 1.0], [1.36, 1.0], [.1, 1.0], [.1, .22]]) { P.ring(.05, x, t + .004, z, 'y', 1, 16); P.ring(.026, x, t + .004, z, 'y', 1, 12); }
  P.box(.84, .05, .84, -.15, .05, -.38, 1); P.box(.6, .03, .6, -.15, .09, -.38, 1); for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) if (abs(i - 6) > 2 || abs(j - 6) > 2) { const x = -.41 + i * .0433, z = -.64 + j * .0433; P.line([V(x - .008, .107, z), V(x + .008, .107, z)], .8); }
  for (let i = 0; i < 9; i++) P.box(.76, .24, .022, -.15, .5, -.7 + i * .08, .9); P.box(.8, .05, .8, -.15, .355, -.38, 1); for (const [x, z] of [[-.5, -.73], [.2, -.73], [-.5, -.03], [.2, -.03]]) P.line([V(x, .1, z), V(x, .84, z)], .45);
  P.box(.8, .035, .8, -.15, .85, -.38, 1); for (const r of [.36, .33, .11]) P.ring(r, -.15, .87, -.38, 'y', 1, 40); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, q = (r, d, y) => V(-.15 + r * cos(a + d), y, -.38 + r * sin(a + d)); P.face([q(.11, 0, .872), q(.32, .25, .872), q(.32, .72, .885), q(.11, .45, .885)], .85); }
  for (let i = 0; i < 4; i++) { const x = .84 + i * .125; P.box(.055, .07, 1.3, x, .06, -.3, .95); if (i % 2 === 0) { P.box(.018, .3, 1.2, x, .22, -.3, 1); for (let k = 0; k < 8; k++) P.box(.03, .17, .1, x + .01, .22, -.81 + k * .145, .8); } }
  for (let i = 0; i < 3; i++) { P.box(1.25, .075, .07, -.5, .06, .5 + i * .2, .95); for (let k = 0; k < 24; k++) P.line([V(-1.08 + k * .05, .099, .48 + i * .2), V(-1.08 + k * .05, .099, .52 + i * .2)], .5); }
  P.box(.42, .08, .42, .72, .07, .72, 1); for (let i = 0; i < 6; i++) P.box(.38, .03, .025, .72, .125, .56 + i * .064, .85);
  for (const [z, h, d] of [[-.92, .2, .26], [-.62, .24, .2], [-.36, .14, .24], [-.1, .2, .2], [.14, .12, .2]]) { P.box(.3, h, d, -1.36, h / 2 + t, z, 1); P.box(.02, h * .55, d * .65, -1.515, h / 2 + t, z, .9); }
  for (let i = 0; i < 9; i++) { P.box(.09, .08, .09, -.98 + (i % 2) * .13, .065, -.86 + (i >> 1) * .2, .85); P.tube(.034, .034, .12, -.74 + (i % 3 ? 0 : -.0), .085, -.88 + i * .115, undefined, .9, 14); }
  for (let i = 0; i < 6; i++) P.tube(.038, .038, .14, -.5 + i * .13, .095, -.95, undefined, .95, 14); P.tube(.11, .11, .05, .4, .05, .8, undefined, 1, 24); P.box(.16, .12, .5, 1.36, .085, .55, .9); P.box(.24, .035, .24, .42, .045, .42, .9);
  return P.build();
}

const INFO = [
  ['Stealth jet', 'Flying wing, seen from above', ['Cockpit', 'Engines', 'Air intakes', 'Fuel tanks', 'Wing ribs', 'Main beams', 'Landing wheels'], g => { g.beginPath(); [[0, -40], [150, 58], [138, 66], [88, 32], [37, 66], [19, 54], [0, 66], [-19, 54], [-37, 66], [-88, 32], [-138, 66], [-150, 58]].forEach(p => g.lineTo(...p)); g.closePath(); g.stroke(); }],
  ['Submarine', 'Cut open from bow to stern', ['Sonar', 'Torpedo room', 'Control room', 'Periscope', 'Launch tubes', 'Reactor', 'Turbine', 'Propeller'], g => { g.beginPath(); g.ellipse(0, 20, 150, 26, 0, 0, 7); g.rect(-70, -26, 44, 22); g.stroke(); }],
  ['Steamship', 'Cut open from bow to stern', ['Bridge', 'Funnels', 'Lifeboats', 'Cabins', 'Boilers', 'Engines', 'Propeller', 'Rudder'], g => { g.beginPath(); g.moveTo(-150, 0); g.lineTo(150, 0); g.lineTo(134, 48); g.lineTo(-120, 48); g.closePath(); for (let i = 0; i < 4; i++) g.rect(-62 + i * 34, -46, 14, 34); g.rect(-90, -12, 180, 12); g.stroke(); }],
  ['Motherboard', 'Computer board, pulled apart', ['Processor socket', 'Cooler', 'Fan', 'Memory', 'Card slots', 'Main chip', 'Ports', 'Battery'], g => { g.strokeRect(-96, -52, 192, 120); g.strokeRect(-44, -36, 54, 54); for (let i = 0; i < 4; i++) g.strokeRect(36 + i * 13, -40, 7, 70); g.strokeRect(-70, 34, 90, 8); g.strokeRect(-70, 50, 90, 8); }],
];
function sheet(i) {
  const W = 1536, H = 864, [name, sub, parts, icon] = INFO[i], c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), F = 'Outfit,Helvetica,Arial,sans-serif';
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#12306e'); bg.addColorStop(1, '#0a1c46'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let k = 0; k <= W; k += 32) { g.strokeStyle = `rgba(130,175,255,${k % 160 ? .07 : .17})`; g.beginPath(); g.moveTo(k, 0); g.lineTo(k, H); if (k <= H) { g.moveTo(0, k); g.lineTo(W, k); } g.stroke(); }
  g.strokeStyle = '#cfe0ff'; g.lineWidth = 3; g.strokeRect(26, 26, W - 52, H - 52); g.lineWidth = 1.5; g.strokeRect(36, 36, W - 72, H - 72);
  g.fillStyle = '#f2f6ff'; g.font = `600 92px ${F}`; g.fillText(name, 70, 136); g.font = `400 32px ${F}`; g.fillStyle = '#a9c4ff'; g.fillText(sub, 74, 184);
  g.font = `500 27px ${F}`; parts.forEach((p, k) => { const y = 262 + k * 46; g.strokeStyle = '#a9c4ff'; g.lineWidth = 2; g.beginPath(); g.arc(88, y - 9, 16, 0, 7); g.stroke(); g.fillStyle = '#f2f6ff'; g.textAlign = 'center'; g.fillText(k + 1, 88, y); g.textAlign = 'left'; g.fillText(p, 120, y); });
  g.save(); g.translate(W - 230, 150); g.strokeStyle = '#cfe0ff'; g.lineWidth = 2.5; icon(g); g.setLineDash([10, 8]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-180, 96); g.lineTo(180, 96); g.stroke(); g.restore();
  return c;
}
function sheetMap(i) {
  const m = new THREE.CanvasTexture(sheet(i)); document.fonts?.load('600 92px Outfit').then(() => { m.image = sheet(i); m.needsUpdate = true; }).catch(() => {}); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m;
}

// [sheet, tilt, turn, sway, model scale, x, y]
const POSE = [[1.0, 3.2, .8, .4, -.16, .26], [.3, .34, .8, .42, -.1, .22], [.24, -.3, .76, .42, -.2, .22], [.7, .42, .82, .42, -.16, .26]];
export function plans(small) {
  const group = new THREE.Group(), W = 4.1, H = W * 9 / 16, geo = new THREE.PlaneGeometry(W, H, 40, 1), pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / W * 2; pos.setZ(i, .16 * x * x * x * x + .03 * sin(x * 5)); }
  const items = [jet, submarine, ship, motherboard].map((make, i) => {
    const o = new THREE.Group(), mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { t: { value: sheetMap(i) }, a: { value: 0 } }, vertexShader: 'varying vec2 v;varying float s;void main(){v=uv;s=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;varying float s;uniform sampler2D t;uniform float a;void main(){vec2 u=v;if(!gl_FrontFacing)u.x=1.-u.x;gl_FragColor=vec4(texture2D(t,u).rgb*(.95+s*1.2),smoothstep(0.,.12,a*1.12-v.x));if(gl_FragColor.a<.01)discard;}' });
    const s = new THREE.Mesh(geo, mat); s.position.z = -.95; const m = make(); o.add(s, m); group.add(o); return { o, s, mat, m, k: 0 };
  });
  // the same model again, for the background
  const copy = (i, air) => { const u = uni(air), g = new THREE.Group(); for (const c of items[i].m.children) { const m = c.material.clone(); m.uniforms = u; g.add(new c.constructor(c.geometry, m)); } g.userData.u = u; return g; };
  return { group, copy, update(t, k, on, mouse, dt) {
    items.forEach((it, i) => {
      const want = on === i ? k : 0; it.k = want > it.k ? Math.min(want, it.k + dt * .55) : Math.max(want, it.k - dt * 1.9); const a = it.k; it.o.visible = a > .01; if (!it.o.visible) return;
      const [tilt, turn, sc, x, y, sway] = POSE[i], e = 1 - (1 - a) ** 3; it.mat.uniforms.a.value = cl(a * 2); it.s.rotation.set(-.05 + mouse.y * .05, mouse.x * .1, 0); it.m.userData.u.uR.value = cl(a * 1.5 - .3) * 1.16;
      it.m.position.set(x, y + sin(t * .9) * .035, .1 + e * .25); it.m.scale.setScalar(sc * (small ? 1 : 1.02)); it.m.rotation.set(tilt + sin(t * .43) * .06 - mouse.y * .22, turn + sin(t * .31) * sway + mouse.x * .4 + (1 - e) * .8, 0);
    });
  } };
}
