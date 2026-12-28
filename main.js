import { skills } from './skills.js';
import { elements, dress } from './elements.js';
import * as THREE from 'three';
import { EffectComposer } from './lib/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './lib/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './lib/addons/postprocessing/OutputPass.js';
import { ShaderPass } from './lib/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from './lib/addons/environments/RoomEnvironment.js';
import { bake, stoneGeometry, stonePieces, stoneMaterial, moonMaterial, drawnMaterial, outlineMaterial } from './rock.js';
import * as W3 from './worlds.js?v=14';
import { picture, keepTrying, pending } from './load.js?v=14';
import { projects, drawings, topics } from './projects.js';

try { delete sessionStorage.tries; } catch (e) { /* no storage */ } // all the code arrived
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- pages on top of the 3D: work grid and player ---------- */
const player = $('#player'), video = player.querySelector('video'), work = $('#work');
function play(id) {
  const p = projects.find(x => x.id === id);
  video.poster = `media/${id}.webp`; video.src = `media/${id}.mp4`;
  $('#playTitle').textContent = p.title; player.querySelector('p').textContent = `${p.kind}. ${p.credit}${p.silent ? ' No sound.' : ''}`;
  player.showModal(); video.play().catch(() => {});
}
player.addEventListener('close', () => { if (player.open) return; video.pause(); video.removeAttribute('src'); video.load(); });
$('#art').innerHTML = drawings.map(([id, name]) => `<figure><img src="media/art-${id}.webp" loading="lazy" alt=""><figcaption>${name}</figcaption></figure>`).join('');
work.querySelector('.grid').innerHTML = projects.map(p => `<button class="card" data-play="${p.id}"><span><img src="media/${p.id}.webp" width="${p.w * 60}" height="${p.h * 60}" loading="lazy" alt=""></span><b>${p.title}</b><small>${p.kind}</small></button>`).join('');
// kinds of work: pick a name, see up to two examples (moving, silent; a click plays them with sound)
const stage = work.querySelector('.stage'), list = work.querySelector('#topics .list'), narrow = matchMedia('(max-width:760px)');
list.innerHTML = topics.map(([g, ts]) => `<section><h3>${g}</h3>${ts.map(([n]) => `<button data-topic="${n}">${n}</button>`).join('')}</section>`).join('');
let topic = '';
const example = x => {
  if (x.startsWith('go:')) return `<button class="pill solid" data-go="${x.slice(3)}">See the numbers</button>`;
  if (x === 'site') return `<button class="card" data-go="0" style="--r:${16 / 9}"><span><img src="media/site.webp" alt=""></span><b>This website</b><small>3D portfolio, made with code</small></button>`;
  if (x.startsWith('art-')) return `<button class="card drawn" data-art style="--r:1"><span><img src="media/${x}.webp" alt=""></span><b>${drawings.find(d => 'art-' + d[0] === x)[1]}</b><small>Drawing</small></button>`;
  const p = projects.find(q => q.id === x);
  return `<button class="card" data-play="${x}" style="--r:${p.w / p.h}"><span><video src="media/${x}.mp4" poster="media/${x}.webp" muted loop playsinline preload="none"></video></span><b>${p.title}</b><small>${p.kind}. ${p.credit}</small></button>`;
};
const running = on => stage.querySelectorAll('video').forEach(v => { if (on && !calm) v.play().catch(() => {}); else v.pause(); });
function choose(name) {
  const t = topics.flatMap(g => g[1]).find(x => x[0] === name); topic = name;
  list.querySelectorAll('button[data-topic]').forEach(b => { const on = b.dataset.topic === name; b.setAttribute('aria-pressed', on); if (on && narrow.matches) b.after(stage); });
  if (!narrow.matches) list.after(stage);
  stage.innerHTML = `<h2>${t[0]}</h2><p>${t[1]}</p><div class="pair">${t[2].map(example).join('')}</div>`;
  stage.querySelectorAll('video').forEach(v => { v.muted = true; v.onloadedmetadata = () => { if (v.duration > 8) v.currentTime = v.duration * (v.src.includes('darkside') ? .6 : .22); }; }); running(work.open);
}
narrow.addEventListener('change', () => topic && choose(topic));
function openWork(name) { if (!work.open) work.showModal(); choose(name || topic || 'Motion graphics'); if (name) (narrow.matches ? list.querySelector('[aria-pressed=true]') : work).scrollIntoView({ block: 'start' }); }
work.addEventListener('close', () => running(false)); player.addEventListener('close', () => running(work.open));
// letters of each heading rise in one by one
$$('.panel h1,.panel h2').forEach(h => { let n = 0; const rise = t => (/^\s/.test(t) && t.trim() ? ' ' : '') + t.trim().split(/\s+/).map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<i style="--n:${n++}">${c}</i>`).join('')}</span>`).join(' ');
  h.setAttribute('aria-label', h.textContent.trim()); h.innerHTML = [...h.childNodes].map(c => c.nodeName === 'B' ? `<b>${rise(c.textContent)}</b>` : rise(c.textContent)).join(''); });
addEventListener('click', e => {
  const t = e.target.closest('[data-play],[data-close],[data-work],[data-topic],[data-art],#openWork,[data-go]'); if (!t) return;
  if (t.dataset.play) { running(false); play(t.dataset.play); }
  else if (t.dataset.topic) { if (work.open) { choose(t.dataset.topic); if (narrow.matches) t.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); } else openWork(t.dataset.topic); }
  else if ('art' in t.dataset) $('#artTitle').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  else if ('close' in t.dataset) t.closest('dialog').close();
  else if (t.dataset.go) { e.preventDefault(); if (work.open) work.close(); go(+t.dataset.go); }
  else openWork();
});

/* ---------- chapters and scroll ---------- */
const CH = [ // name on the timeline, colour, background, the big word that flies past on the way in
  ['Home', '#ffb27a', '#07080b', ''], ['Motion', '#ff8526', '#1c0902', 'Motion'], ['Marketing', '#1fe3c2', '#011a18', 'Growth'], ['Both', '#c3ea3f', '#0e1702', 'Together'], ['Illustration', '#f06bff', '#170320', 'Draw'], ['Studies', '#7fb2ff', '#050d1e', 'Me'],
  ['Vox style', '#e3ebf5', '#04070c', 'Work'], ['Dark side', '#ff4d1a', '#120301', 'Dark side'], ['Documentary', '#ffad26', '#180c01', '0101'], ['Art + motion', '#2f86ff', '#020d28', '1,000 bottles'], ['Intro edit', '#ff4a68', '#1f030b', 'Robots'],
  ['UGC', '#a07bff', '#0b0424', 'Look'], ['Beat sync', '#ffd53a', '#171002', 'Cut'], ['AI video', '#2ee37a', '#011a0b', 'Create'], ['Launch', '#ff4fd0', '#1c0319', 'Listen'], ['Faceless', '#d9d2c4', '#08080a', 'Focus'], ['Figma + AE', '#5a69ff', '#040620', 'Launch'], ['All in one', '#f6f3ec', '#05060b', 'All in one'], ['Contact', '#ffb27a', '#08080b', 'Hello?'],
];
const NAMES = CH.map(c => c[0]), TINT = CH.map(c => c[1]);
// Studies is a stone on the first page only: its facts are on the contact page, so it has no stop of its own
const ABOUT = 5, STOPS = NAMES.map((_, i) => i).filter(i => i !== ABOUT), END = STOPS.length - 1;
const between = p => { const i = p > ABOUT - 1 && p < ABOUT + 1 ? ABOUT - 1 : Math.min(Math.floor(p), LAST - 1), j = i === ABOUT - 1 ? ABOUT + 1 : i + 1; return [i, j, (p - i) / (j - i)]; }; // the two stops around p, and how far along
const LAST = NAMES.length - 1, panels = NAMES.map((_, i) => $(`.panel[data-i="${i}"]`)), track = $('#track'), line = $('#timeline');
let flat = false;
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
function go(i) {
  if (i === ABOUT) i = LAST;
  if (flat) return panels[Math.round(i)].scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  scrollTo({ top: maxScroll() * STOPS.indexOf(i) / END, behavior: calm ? 'auto' : 'smooth' });
}
STOPS.forEach((i, k) => {
  const n = NAMES[i];
  const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-label', n); b.style.left = `calc(7px + (100% - 14px) * ${k / END})`; b.style.setProperty('--c', TINT[i]);
  b.onclick = e => { if (!dragged) go(i); }; line.append(b);
});
let drag = false, dragged = false, downX = 0;
const scrub = e => { const r = line.getBoundingClientRect(); scrollTo(0, maxScroll() * clamp((e.clientX - r.left - 7) / (r.width - 14))); };
line.addEventListener('pointerdown', e => { drag = true; dragged = false; downX = e.clientX; });
addEventListener('pointermove', e => { if (drag && (dragged || Math.abs(e.clientX - downX) > 5)) { dragged = true; scrub(e); } });
addEventListener('pointerup', () => { drag = false; }); addEventListener('pointercancel', () => { drag = false; });
line.addEventListener('click', e => { if (e.target.tagName !== 'BUTTON' && !dragged) scrub(e); });

// each chapter holds still for a while, then the camera travels
const hold = s => { const i = Math.min(Math.floor(s), END - 1), f = s - i, t = clamp((f - .2) / .6); return STOPS[i] + (STOPS[i + 1] - STOPS[i]) * t * t * t * (t * (6 * t - 15) + 10); };

/* ---------- 3D ---------- */
// add ?simple to the address to see the plain page
try { if (location.search.includes('simple')) throw new Error('simple page asked for'); start(); } catch (e) { console.error(e); flat = true; document.body.classList.add('flat'); document.body.classList.remove('loading'); }

function start() {
  const canvas = $('#scene'), ren = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15;
  track.style.height = `${STOPS.length * 135}vh`;
  const small = innerWidth < 760, texSize = small ? 512 : 1024, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 400), GROUND = -4.6;
  scene.fog = new THREE.FogExp2(0x05080b, .011);
  { const pm = new THREE.PMREMGenerator(ren); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); }

  const accent = C(TINT[0]), tints = TINT.map(C), BG = CH.map(c => C(c[2])), bg = C(BG[0].getHex()), white = C('#ffffff');

  /* backdrop: slow clouds and a glowing horizon in the chapter colour */
  const backU = { uBg: { value: bg }, uAc: { value: accent }, uT: { value: 0 }, uAsp: { value: 1 }, uHor: { value: .5 }, uK: { value: .2 } };
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: backU, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 v;uniform vec3 uBg,uAc;uniform float uT,uAsp,uK,uHor;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.1+3.;a*=.5;}return s;}
      void main(){vec2 q=v*vec2(uAsp,1.);float c=fb(q*2.+vec2(uT*.014,uT*.006)+fb(v*3.+uT*.012));float y=v.y-uHor;
      float band=exp(-abs(y)*5.5)*(.35+c)+exp(-y*y*900.)*.55*(.4+.6*fb(vec2(q.x*2.-uT*.03,1.)));
      vec2 p=(v-vec2(.66,uHor+.12))*vec2(uAsp,1.);float spot=exp(-dot(p,p)*3.2);
      vec3 o=uBg*(.5+1.7*c)+uAc*uK*(band*.75+spot*.5*(.4+c));gl_FragColor=vec4(o,1.);}` }));
  back.frustumCulled = false; back.renderOrder = -10; scene.add(back);

  const key = new THREE.DirectionalLight(0xfff4e8, 2.1); key.position.set(-7, 8, 9); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 4); rim.position.set(6, 3, -9); scene.add(rim);
  const amb = new THREE.HemisphereLight(0x8fa3b5, 0x1a1512, .35); scene.add(amb);

  /* the endless field: ground and grass that follow the camera */
  const fieldU = { uT: { value: 0 }, uAc: { value: accent }, uBg: { value: bg }, uGem: { value: V(0, 0, 0) }, uCam: { value: V(0, 0, 0) }, uK: { value: 1 }, uY: { value: GROUND } }, S = small ? 30 : 46;
  const HILL = 'float hill(vec2 p){return sin(p.x*.21+p.y*.13)*.34+sin(p.x*.07-p.y*.11+1.7)*.5+sin(p.y*.37+p.x*.05)*.14;}float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}';
  const LIGHT = 'vec3 shade(vec3 c,vec3 w){float z=length(w-uCam);float g=length(w-uGem);c+=uAc*.9*exp(-g*.75)*uK;vec3 far=uBg*.8+uAc*.13;return mix(c,far,1.-exp(-pow(z*.034,1.6)));}';
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(200, 200, 100, 100).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: fieldU,
    vertexShader: `uniform float uY;varying vec3 w;${HILL}void main(){w=(modelMatrix*vec4(position,1.)).xyz;w.y=uY+hill(w.xz);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `varying vec3 w;uniform vec3 uAc,uBg,uGem,uCam;uniform float uK;${HILL}${LIGHT}void main(){float n=ns(w.xz*3.)*.6+ns(w.xz*11.)*.4;gl_FragColor=vec4(shade(uBg*.25+uAc*.012*n,w),1.);}` })); soil.frustumCulled = false; scene.add(soil);
  const blades = small ? 11000 : 34000, bg0 = new THREE.InstancedBufferGeometry(), bo = new Float32Array(blades * 4);
  bg0.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.8, .4, 0, .8, .4, 0, -.45, .75, 0, .45, .75, 0, 0, 1, 0], 3)); bg0.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  for (let i = 0; i < blades; i++) bo.set([Math.random() * S, Math.random() * S, Math.random(), Math.random() * 6.283], i * 4);
  bg0.setAttribute('b', new THREE.InstancedBufferAttribute(bo, 4)); bg0.instanceCount = blades;
  const grass = new THREE.Mesh(bg0, new THREE.ShaderMaterial({ uniforms: fieldU, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 b;uniform float uT,uY;uniform vec3 uCam,uGem;varying vec3 w;varying float t,r;${HILL}
      void main(){const float S=${S.toFixed(1)};vec2 c=mod(b.xy-uCam.xz,S)-S*.5;float edge=smoothstep(S*.5,S*.36,length(c))*smoothstep(1.5,5.,length(c));c+=uCam.xz;
      float clump=ns(c*.55);float H=(.35+.95*b.z*b.z)*(.35+1.1*clump)*edge;t=position.y;r=b.z;
      float wind=sin(uT*1.3+c.x*.45+c.y*.3)*.16+sin(uT*2.9+c.x*1.7+b.w)*.05;vec2 away=c-uGem.xz;float push=exp(-dot(away,away)*.35)*.5*smoothstep(3.5,.5,uGem.y-uY);
      vec2 dir=vec2(cos(b.w),sin(b.w));vec2 bend=dir*(.12+.3*b.z)+vec2(wind)+normalize(away+.001)*push;
      w=vec3(c.x,uY+hill(c),c.y);w.xz+=vec2(-dir.y,dir.x)*position.x*(.012+.016*b.z)+bend*t*t*H;w.y+=t*H*(1.-.25*dot(bend,bend));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `varying vec3 w;varying float t,r;uniform vec3 uAc,uBg,uGem,uCam;uniform float uK;${LIGHT}void main(){vec3 c=mix(uBg*.16,uAc*(.08+.42*r*r),t*t);gl_FragColor=vec4(shade(c,w),1.);}` })); grass.frustumCulled = false; scene.add(grass);

  /* screens and still pictures */
  const RATIO = Object.fromEntries(projects.map(p => [p.id, p.w / p.h])); RATIO.reel = 16 / 9;
  const stills = {}, still = id => stills[id] ??= picture(`media/${id}.webp`, { anisotropy: 4 });
  const panelMat = (map, ratio, a) => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: map }, a: { value: a }, r: { value: ratio }, o: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D t;uniform float a,r,o;void main(){vec2 p=abs(v-.5)*vec2(r,1.)-vec2(r,1.)*.5+.035;float d=length(max(p,0.))-.035;float w=fwidth(d);vec2 u=v;if(!gl_FrontFacing)u.x=1.-u.x;
      vec3 c=min(vec3(.93),pow(texture2D(t,u).rgb,vec3(1.12))*1.02)+smoothstep(-.012,0.,d)*.12;gl_FragColor=vec4(c*(1.+.15*o),a*(1.-smoothstep(-w,w*.5,d)));}` });
  const BEST = { robots: 5.3, wine: 48, 'toko-explainer': 6, 'toko-launch': 1.5, 'toko-restaurants': 3, shannon: 90, shop: 6.6, elon: 12, cuts: 4.3, nobel: 61, fizz: 6.2, discipline: 1, moon: 4, darkside: 29 }; // good moment to start each film on
  const poster = (id, h, ratio) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(h * ratio, h), panelMat(still(id), ratio, 1)); m.userData.id = id; return m; };
  const screens = [];
  const screen = (id, h) => {
    const v = Object.assign(document.createElement('video'), { src: `media/${id}.mp4`, muted: true, loop: true, playsInline: true, preload: 'none' }), tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * RATIO[id], h), panelMat(still(id), RATIO[id], 0)); m.userData = { id, v, at: -9, still: m.material.uniforms.t.value }; v.addEventListener('loadedmetadata', () => { v.currentTime = BEST[id] ?? 0; }); v.addEventListener('playing', () => { m.material.uniforms.t.value = tex; }); keepTrying(v, () => { m.material.uniforms.t.value = m.userData.still; }); screens.push(m); return m;
  };

  /* the four stones, each cut into pieces with something hidden inside */
  const spec = [ // pattern, colours, stretch, place on wide screens, place on phones
    [0, TINT[1], TINT[1], V(1.12, .92, .95), V(-7, 2.7, 0), V(-1.65, 5.75, 0)],
    [1, TINT[2], TINT[2], V(.9, 1.12, .92), V(-2.1, 3.3, -2), V(1.65, 5.5, 0)],
    [2, TINT[1], TINT[2], V(1.2, .95, 1), V(2.9, 3, -1), V(-1.65, 2.95, 0)],
    [4, TINT[4], TINT[4], V(1.05, 1, 1), V(7.9, 2.6, -.6), V(1.65, 2.5, 0)],
    [3, TINT[5], TINT[5], V(1, 1, 1.05), V(5, -1.45, .4), V(0, .5, .2)],
  ];
  const rockMap = bake(ren, 'stone', texSize), size = small ? .38 : .8, inside = W3.cores({ poster, tints, small });
  const stones = spec.map(([m, a, b, s, wide, tall], i) => {
    const g = new THREE.Group(), drawn = m === 4, mat = drawn ? drawnMaterial(rockMap) : stoneMaterial(m, C(a), C(b), rockMap), line = drawn && outlineMaterial(), home = (small ? tall : wide).clone(); g.position.copy(home); g.scale.setScalar(size);
    const bits = stonePieces(11 + i * 17, s, small ? 10 : 14, small ? 12 : 20).map(({ geometry, seat }) => {
      const p = new THREE.Mesh(geometry, mat), d = seat.clone().normalize(), out = V(d.x, d.y, d.z * .3); if (out.length() < .45) out.set(d.x + .5 * Math.sign(d.x || 1), d.y + .6 * Math.sign(d.y || 1), 0);
      out.normalize().multiplyScalar(1.15 + Math.random() * .5 + (d.z > .55 ? .5 : 0) + (drawn ? 1.05 : 0)); out.z -= drawn ? 1.1 : d.z > .3 ? .2 : .5; p.position.copy(seat); p.userData = { seat, out, ax: V(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), sp: Math.random() * 6 }; if (drawn) p.add(new THREE.Mesh(geometry, line)); g.add(p); return p;
    });
    const proxy = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); proxy.userData.i = i + 1; g.add(proxy, inside[i].o);
    g.userData = { home, i: i + 1, spin: 0, mat, bits, proxy, k: 0, g: 0 }; scene.add(g); return g;
  });

  /* pebbles drifting between the big stones */
  const peb = new THREE.InstancedMesh(stoneGeometry(5, V(1, .8, .9), 5), new THREE.MeshStandardMaterial({ color: 0x3d4246, roughness: .95, envMapIntensity: .2 }), 70), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, r = 7 + Math.random() * 14; peb.setMatrixAt(i, M.compose(V(Math.cos(a) * r, 2 + Math.abs(Math.sin(a)) * r * .6 - 3, 4 - Math.random() * 62), Q.random(), V(1, 1, 1).multiplyScalar(.03 + Math.random() ** 3 * .28))); }
  scene.add(peb);

  /* moon */
  const MP = V(small ? 1.5 : 6, 5, -72), MR = 7, moon = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 110), moonMaterial(C('#ff5a1a'), bake(ren, 'moon', texSize)));
  moon.position.copy(MP); moon.scale.setScalar(MR); moon.material.envMapIntensity = 0; scene.add(moon);

  /* project worlds, one after another along the field */
  const ORDER = ['documentary', 'wine', 'robots', 'ugc', 'cuts', 'ai', 'fizz', 'discipline', 'toko', 'finale'], FIRST = 8, FILM = 17; // FILM = the All in one film, a stop without a world
  const ground = at => V((at % 2 ? 9 : -7), GROUND + 2.4, -158 - (at - FIRST) * 46), over = at => { const a = ground(at - 1), o = ground(at), low = at % 2; return [V((a.x + o.x) / 2 + (low ? 7 : -8), low ? GROUND + 1.9 : GROUND + 8.5, a.z - 16), V((a.x + o.x) / 2 + (low ? -2 : 3), low ? GROUND + 2 : GROUND + 1.2, a.z - 34)]; }; // over = the camera swoop on the way to a world
  const worlds = ORDER.map((n, k) => {
    const w = W3[n]({ screen, small, poster, ids: projects }); w.at = FIRST + k + (FIRST + k >= FILM); w.group.position.copy(ground(w.at)); scene.add(w.group);
    for (const s of w.screens ?? [w.screen]) s.userData.at = w.at; w.pick = [...(w.screens ?? [w.screen]), ...(w.ring ? w.ring.children : [])]; return w;
  });

  /* camera stops: position, look-at. Stops in between make the camera swoop. */
  const stop = (s, yaw, up, dist, shift, drop) => { const dir = V(Math.sin(yaw), up, Math.cos(yaw)).normalize(), right = V(Math.cos(yaw), 0, -Math.sin(yaw)), look = s.clone().add(small ? V(0, -drop, 0) : right.multiplyScalar(-shift)); return [look.clone().addScaledVector(dir, dist), look]; };
  const H = stones.map(s => s.userData.home), D = small ? 6.6 : 8.3, AT = [], stops = [], put = (p, s) => { AT.push(p); stops.push(s); return s; };
  put(0, [V(0, small ? .6 : 0, small ? 18.5 : 17.5), V(0, small ? .6 : 0, 0)]);
  [[-.42, .1], [.3, .05], [-.35, .12], [.5, .06]].forEach(([y, u], i) => put(i + 1, stop(H[i], y, u, D, 2.05, small ? 1.06 : 1.35)));
  const s5 = put(6, [V(0, 2.5, -42), V(small ? 0 : .5, 2.5, -60)]); put(6.5, [V(27, 8, -70), V(MP.x, 5, MP.z)]);
  const s6 = put(7, [V(MP.x + 4, 4, -96), V(small ? MP.x : MP.x + 5, small ? 2 : 4, MP.z)]); put(7.5, [V(20, 0, -118), V(0, 1, -128)]);
  worlds.forEach((w, k) => {
    const o = w.group.position, s = stop(o.clone().add(V(0, .45, 0)), [.12, -.2, .16, .14, -.14, .12, -.16, .14, -.14, 0][k], [.03, .16, .05, .1, .05, .13, .05, .14, .13, .06][k], small ? 21 : 11.6, 2.75, 2.3);
    if (w.at === FILM + 1) { put(FILM - .5, over(FILM)); put(FILM, stop(ground(FILM), .1, .06, 14, 0, 0)); }
    if (k) put(w.at - .5, over(w.at));
    put(w.at, s);
  });
  const KN = AT.length - 1, toKey = p => { let k = 0; while (k < KN - 1 && p > AT[k + 1]) k++; return (k + (p - AT[k]) / (AT[k + 1] - AT[k])) / KN; }, fromKey = u => { const x = u * KN, k = Math.min(KN - 1, Math.floor(x)); return AT[k] + (AT[k + 1] - AT[k]) * (x - k); };
  const camP = new THREE.CatmullRomCurve3(stops.map(s => s[0]), false, 'centripetal'), camL = new THREE.CatmullRomCurve3(stops.map(s => s[1]), false, 'centripetal');

  /* the keyframe and the line of light it draws through every scene */
  const inView = ([p, l], x, y, d) => { const f = l.clone().sub(p).normalize(), rt = f.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(f); return p.clone().addScaledVector(f, d).addScaledVector(rt, x).addScaledVector(up, y); };
  const z = small ? .62 : 1, gemAt = AT.map((p, i) => {
    if (p === 0) return V(small ? 0 : .2, small ? 3 : -.3, 3); if (p < 6) return inView(stops[i], [0, -.25, 3.9, 3.8, -.2, .1][p] * z + (small ? -.9 : 0), [0, 1.75, -1.7, 1.8, -1.9, 1.75][p] * z + (small ? 1.6 : 0), D - 1.2);
    if (p === 6) return inView(s5, small ? -1.1 : -.2, small ? 2.5 : 1.9, 10); if (p === 6.5) return MP.clone(); if (p === 7) return inView(s6, small ? -1 : -.6, small ? 2.6 : 2.1, 11);
    if (p % 1) return V(stops[i][1].x, GROUND + 1.5, stops[i][0].z - 13); // skim over the grass between worlds
    return inView(stops[i], small ? -1.3 : -.9, small ? 4.6 : 2.7, small ? 17 : 10.5);
  });
  const path = new THREE.CatmullRomCurve3(gemAt, false, 'centripetal'); path.getPointAt = path.getPoint; path.getTangentAt = path.getTangent;
  const SEG = 2200, tg = new THREE.TubeGeometry(path, SEG, .022, 6), tc = new Float32Array((SEG + 1) * 7 * 3), mixC = C('#fff');
  for (let i = 0; i <= SEG; i++) { const p = fromKey(i / SEG), [a, b, f] = between(p); mixC.lerpColors(tints[a], tints[b], f); for (let j = 0; j < 7; j++) tc.set([mixC.r, mixC.g, mixC.b], (i * 7 + j) * 3); }
  tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  const pathU = { uP: { value: 0 }, uT: { value: 0 } }, tube = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: pathU, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float u,z;varying vec3 c;void main(){u=uv.x;c=color;vec4 m=modelViewMatrix*vec4(position,1.);z=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying float u,z;varying vec3 c;uniform float uP,uT;void main(){float k=(uP-u)*${KN.toFixed(1)};float a=k>0.?smoothstep(2.4,.3,k)*(.9+2.6*exp(-k*7.)):.3*smoothstep(1.3,0.,-k);
      a*=.8+.5*pow(.5+.5*sin(u*900.-uT*5.),6.);gl_FragColor=vec4(c*a*1.5*smoothstep(.3,2.5,z)*exp(-z*.022),1.);}` })); tube.frustumCulled = false; scene.add(tube);
  const gem = new THREE.Group(), gemM = new THREE.MeshBasicMaterial({ color: 0xffffff }), gemG = new THREE.OctahedronGeometry(.17); gemG.scale(1, 1, .45); gem.add(new THREE.Mesh(gemG, gemM));
  const lamp = new THREE.PointLight(0xffffff, 9, 14, 1.8); gem.add(lamp); scene.add(gem);
  const flare = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: accent }, k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;uniform vec3 c;uniform float k;void main(){float s=exp(-abs(v.y)*70.)*exp(-abs(v.x)*8.)*.8;float g=exp(-dot(v*vec2(9.,1.6),v*vec2(9.,1.6))*30.)*.7;gl_FragColor=vec4(c*(s+g)*k*smoothstep(.5,.3,abs(v.x))*smoothstep(.5,.3,abs(v.y)),1.);}' })); scene.add(flare);
  const coreLamp = new THREE.PointLight(0xffffff, 0, 9, 1.6); scene.add(coreLamp);

  /* dust that follows the camera */
  const DN = small ? 900 : 2200, DS = 34, dp = new Float32Array(DN * 3), ds = new Float32Array(DN); for (let i = 0; i < DN; i++) { dp.set([Math.random() * DS, Math.random() * DS, Math.random() * DS], i * 3); ds[i] = Math.random(); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('s', new THREE.BufferAttribute(ds, 1));
  const dustU = { uT: { value: 0 }, uC: { value: accent }, uH: { value: 1 }, uCam: fieldU.uCam }, dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float s;uniform float uT,uH;uniform vec3 uCam;varying float a,b;void main(){const float S=${DS.toFixed(1)};vec3 p=position+vec3(sin(uT*.12+s*40.),uT*(.1+s*.2),sin(uT*.08+s*20.));p=mod(p-uCam,S)-S*.5+uCam;vec4 m=viewMatrix*vec4(p,1.);float z=-m.z;
      b=smoothstep(5.5,1.2,z);float sz=mix(.012,.05,s*s)*uH/z;gl_PointSize=clamp(sz*(1.+b*6.),1.2,120.);a=(.3+.8*s)*smoothstep(.4,1.4,z)*smoothstep(17.,9.,z)/(1.+b*13.)*smoothstep(${(GROUND - .5).toFixed(1)},${(GROUND + 1).toFixed(1)},p.y);gl_Position=projectionMatrix*m;}`,
    fragmentShader: 'uniform vec3 uC;varying float a,b;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float k=mix(exp(-d*d*5.),smoothstep(1.,.82,d),b);gl_FragColor=vec4(mix(vec3(.8,.85,.9),uC,.75)*a*k,1.);}' })); dust.frustumCulled = false; scene.add(dust);

  /* the video is the main thing on every page: measure the free space beside (or above) the text and fill it.
     The film sits closer to the camera than the scene, so nothing covers it. */
  const sizeOf = (W, H0) => W < 760 ? 2 : W < H0 * 1.2 ? 1 : 0;
  const textBox = at => { const el = panels[at], b = { left: el.offsetLeft, top: el.offsetTop, right: 0, bottom: el.offsetTop + el.offsetHeight }, q = document.createRange();
    for (const c of el.children) { q.selectNodeContents(c); b.right = Math.max(b.right, el.offsetLeft + c.offsetLeft + q.getBoundingClientRect().width); } return b; };
  const slotOf = (at, { ratio, pad = 0, gap = 0 }) => { const W = document.documentElement.clientWidth, H0 = innerHeight, n = sizeOf(W, H0), t = textBox(at), land = ratio > 1; let x0, x1, y0, y1;
    if (n === 2) [x0, x1, y0, y1] = [12, W - 12, 72, t.top - 16]; else if (n === 1 && land) [x0, x1, y0, y1] = [W * .035, W * .965, 98, t.top - 26]; else [x0, x1, y0, y1] = [t.right + 34 + (H0 < 560 ? 0 : gap * W), W * .972, 78, H0 - (H0 < 560 ? 74 : 98)];
    const p = 1 + pad * 2, h = Math.min((y1 - y0) / p, (x1 - x0) / (ratio + pad * 2)), w = h * ratio, ow = w + pad * 2 * h, oh = h * p, fx = n === 2 || (n === 1 && land) ? .5 : land ? 1 : .72, fy = n === 2 ? (land ? .3 : .5) : land ? .42 : .5;
    return { h, cx: x0 + ow / 2 + (x1 - x0 - ow) * fx, cy: y0 + oh / 2 + (y1 - y0 - oh) * fy, ow, oh }; };
  const slots = {}, heroes = [], aim = new THREE.PerspectiveCamera();
  const seat = (o, at, s, view, d, turn) => { aim.fov = fov; aim.updateMatrixWorld(); const hh = Math.tan(fov * Math.PI / 360) * d, W = document.documentElement.clientWidth, H0 = innerHeight; o.position.copy(inView(view, (s.cx / W * 2 - 1) * hh * cam.aspect * W / innerWidth, (1 - s.cy / H0 * 2) * hh, d)); aim.position.copy(view[0]); aim.lookAt(view[1]); o.quaternion.copy(aim.quaternion); o.rotateY(turn); return s.h / H0 * 2 * hh; };
  worlds.forEach((w, k) => { const q = w.hero; if (!q) return; w.update(0, 1, { mx: 0, my: 0, dt: .016, h: 900 }); w.group.updateMatrixWorld(true);
    const m = new THREE.Matrix4().copy(w.group.matrixWorld).invert().multiply(q.s.matrixWorld), pos = V(), rot = new THREE.Quaternion(), sc = V(); m.decompose(pos, rot, sc);
    const mount = new THREE.Group(), turn = new THREE.Group(), back = new THREE.Group(); w.group.add(mount); mount.add(turn); turn.add(back); turn.quaternion.copy(rot).invert(); back.position.copy(pos).negate(); back.add(q.o);
    heroes.push({ at: w.at, q, mount, base: w.group, rest: q.s.geometry.parameters.height * sc.y, view: stops[AT.indexOf(w.at)], d: q.d ?? (small ? 13 : 7), turn: -.07 }); });
  [['moon', s5, 6, 9 / 16], ['darkside', s6, 7, 16 / 9]].forEach(([id, view, at, ratio]) => { const m = screen(id, 1); m.userData.at = at; scene.add(m); heroes.push({ at, q: { ratio, pad: .01 }, mount: m, rest: 1, view, d: small ? 9 : 7, turn: -.07 }); });
  const frameUp = () => heroes.forEach(e => { const s = slots[e.at] = slotOf(e.at, e.q), h = seat(e.mount, e.at, s, e.view, e.d, small ? 0 : e.turn); if (e.base) e.mount.position.sub(e.base.position); e.mount.scale.setScalar(h / e.rest);
    // a friend that stands beside the video: keep it in the gap between the words and the video
    const side = worlds.find(w => w.at === e.at)?.side; if (!side || sizeOf(document.documentElement.clientWidth, innerHeight)) return;
    const want = ((textBox(e.at).right * .4 + (s.cx - s.ow / 2) * .6) / innerWidth) * 2 - 1, c = new THREE.PerspectiveCamera(fov, cam.aspect); c.position.copy(e.view[0]); c.lookAt(e.view[1]); c.updateMatrixWorld();
    const seen = x => { side.move(x); return side.at.position.clone().add(e.base.position).project(c).x; }; let x = side.at.position.x; for (let i = 0; i < 6; i++) { const a = seen(x), b = seen(x + .1); x = clamp(x + (want - a) / ((b - a) / .1), -8, 3); } side.move(x); });

  /* blueprints and drawings all around the illustration stone */
  const outside = inside[3].around(small ? [
    [2, -1.9, -1.15, 26, 1.15, .02, -.25, 0, .2, 'sail'], [0, -1.5, 2.5, 14, .5, 1, 3.3, .1, .12, 'fly'], [3, 1.2, 2.5, 15, .52, .8, .5, 0, .25, 'spin'], [1, .45, -.95, 9, .42, .2, .4, .06, 0, 'dive'],
    ['brain', 1.0, -.1, 10, .75, 0, 0, .1, .1], ['cell', -.95, -.75, 8.5, .6, 0, 0, -.12, 0],
  ] : [
    [2, -9.3, .35, 27, 2.15, .02, -.3, 0, .18, 'sail'], [0, -5.3, 2.5, 15, 1.35, 1, 3.35, .1, .06, 'fly'], [0, -.4, 5.1, 24, .8, 1, 3.35, .1, .3, 'fly'], [0, -3.6, 6, 26, .8, 1, 3.35, .1, .3, 'fly'],
    [3, 5.6, 2.6, 15, 1.25, .8, .5, 0, .18, 'spin'], [1, 2.9, -2.75, 10.5, 1.05, .2, .32, .07, 0, 'dive'],
    ['brain', -1.7, 1.75, 11.5, 1.35, 0, 0, .1, 0], ['cell', 5.0, -2.1, 9.5, 1.1, 0, 0, .14, 0], ['eye', -.1, -2.3, 9, 1.35, 0, 0, -.06, 0], ['mouse', 6.95, -1.2, 12, 1.7, 0, 0, .06, .05],
  ]);
  outside.group.position.copy(stops[4][0]); outside.group.rotation.y = Math.atan2(stops[4][0].x - stops[4][1].x, stops[4][0].z - stops[4][1].z); scene.add(outside.group);

  /* words that float beside things */
  const LABEL = ['Motion graphics designer', 'Digital marketer', 'Motion graphics and digital marketing', 'Illustration', 'Studies and personal info'], box = $('#labels');
  const labels = stones.map((s, i) => { const b = document.createElement('button'); b.textContent = LABEL[i]; b.dataset.go = i + 1; b.style.setProperty('--c', TINT[i + 1]); b.onpointerenter = () => hover = s.userData.proxy; b.onpointerleave = () => hover = null; box.append(b); return b; });
  const tags = [], tag = (at, text, o, side = 1) => { const e = document.createElement('span'); e.className = 'tag' + (side < 0 ? ' left' : ''); e.textContent = text; e.setAttribute('aria-hidden', 'true'); e.style.setProperty('--c', TINT[at]); $('#tags').append(e); tags.push({ at, e, o, side }); };
  if (!small) {
    [['After Effects', 'Premiere Pro', 'Photoshop', 'Illustrator', 'CapCut Pro'], [], ['Idea', 'Script', 'Shoot', 'Edit', 'Post']].forEach((list, i) => {
      const ring = stones[i].userData.bits.filter(b => Math.hypot(b.userData.out.x, b.userData.out.y) > 1.05 && b.userData.out.x > -.9 && b.userData.out.y > -1.05).sort((a, b) => Math.atan2(b.userData.out.y, b.userData.out.x) - Math.atan2(a.userData.out.y, a.userData.out.x)); list.forEach((t, j) => { const o = ring[Math.floor((j + .5) * ring.length / list.length)]; if (o) tag(i + 1, t, o); });
    });
    worlds.forEach(w => w.tags?.forEach(t => tag(w.at, t.text, t.o, t.side)));
  }
  /* moving elements that match the heading of a page */
  const sets = Object.entries(elements).map(([at, { step, list }]) => { const box = document.createElement('div'); box.className = 'set' + (step ? ' stop' : ''); box.hidden = true; $('#elements').append(box);
    return { at: +at, step, box, list: list.map(x => { const e = document.createElement('div'); dress(e, x); box.append(e); return { x, e }; }) }; });
  // Places for the elements: as near as possible to where elements.js wants them, never on the video, the words, the menu or each other. No room = smaller, then hidden.
  const spots = {}, layout = (at, list, W, H0, n) => { const key = [at, W, H0].join(); if (spots[key]) return spots[key];
    const t = textBox(at), v = slots[at], full = [[0, t.top - 12, t.right + 14, H0], [0, 0, W, 72], [0, H0 - 76, W, H0]]; if (v) full.push([v.cx - v.ow / 2 - 12, v.cy - v.oh / 2 - 12, v.cx + v.ow / 2 + 12, v.cy + v.oh / 2 + 12]);
    { const r = line.getBoundingClientRect(), rx = r.left + 7 + (r.width - 14) * STOPS.indexOf(at) / END; full.push([rx - 34, r.top - 40, rx + 34, H0]); } // room for the runner
    return spots[key] = list.map(({ x, e }) => { const c = x.at[n]; e.style.display = ''; if (!c) return null; const w0 = e.offsetWidth, h0 = e.offsetHeight, base = x.s[n] * (n ? .85 : .8 * clamp(H0 / 810, .8, 1.3)), tilt = Math.abs(x.r) * Math.PI / 180;
      for (const m of [1, .85, .72, .6]) { const s = base * m, w = (w0 * Math.cos(tilt) + h0 * Math.sin(tilt)) * s / 2 + 7, up = (x.top || 0) * s, h = (h0 * Math.cos(tilt) + w0 * Math.sin(tilt)) * s / 2 + 7; let best = null, far = 1e9;
        for (let X = w + 6; X <= W - w - 6; X += 10) for (let Y = h + up + 72; Y <= H0 - h - 76; Y += 10) { const d = Math.hypot(X - c[0] / 100 * W, Y - c[1] / 100 * H0); if (d < far && !full.some(([a, b, q, r]) => X + w > a && X - w < q && Y + h > b && Y - h - up < r)) { far = d; best = [X, Y, s]; } }
        if (best) { const [X, Y] = best; full.push([X - w, Y - h - up, X + w, Y + h]); return best; } }
      return null; }); };
  const drift = p => { const W = document.documentElement.clientWidth, H0 = innerHeight, n = sizeOf(W, H0);
    sets.forEach(({ at, step, box, list }) => { const a = Math.abs(p - at), off = a > .4 || H0 < 560; if (box.hidden !== off) box.hidden = off; if (off) return;
      const t = step ? Math.floor(T * 6) / 6 : T; const at0 = layout(at, list, W, H0, n); list.forEach(({ x, e }, j) => { const c = at0[j]; e.style.display = c ? '' : 'none'; if (!c) return;
        const k = smooth(.36 - j * .035, .05, a), o = 1 - Math.pow(1 - k, 3), d = .7 + (j % 3) * .7, [X, Y, S] = c;
        e.style.opacity = smooth(.05, .5, k); e.style.transform = `translate(-50%,-50%) translate(${X + (X - W * .5) * (1 - o) * 1.1 + sway.x * 18 * d + Math.sin(t * .6 + j * 2) * 4}px,${Y + (Y - H0 * .5) * (1 - o) * 1.1 + sway.y * 11 * d + Math.sin(t * .9 + j * 1.6) * 6}px) rotate(${x.r + (1 - o) * (j % 2 ? 38 : -38) + Math.sin(t * .8 + j * 1.3) * 1.5}deg) scale(${S * (.55 + .45 * o)})`; });
      const tc = box.querySelector('[data-tc]'); if (tc) { const f = Math.floor(T * 25), z = v => String(v).padStart(2, '0'); tc.textContent = `00:${z(Math.floor(f / 1500) % 60)}:${z(Math.floor(f / 25) % 60)}:${z(f % 25)}`; } }); };

  /* marketing skills: logo badges that fly out of the stone and hang round the whole page */
  const badges = skills.map((s, j) => { const e = document.createElement('div'); e.className = 'skill'; e.innerHTML = `<i style="background:${s.tile};color:${s.ink || '#000'}">${s.icon}</i><b>${s.name}</b>`; $('#skills').append(e); return { e, at: s.at, left: s.left || 0, j }; });
  const hang = p => { const a = Math.abs(p - 2); if (a > .4) { badges.forEach(b => b.e.style.visibility = 'hidden'); return; }
    const W = document.documentElement.clientWidth, H0 = innerHeight, size = H0 < 560 && W >= 700 ? 3 : W < 760 ? 2 : W < H0 * 1.2 ? 1 : 0, [sx, sy] = place(stones[1], 0, 0);
    badges.forEach(({ e, at, left, j }) => { const k = smooth(.34 - j * .03, .05, a), o = 1 - Math.pow(1 - k, 3), [ax, ay] = at[size], d = 1 + (j % 3) * .6, half = e.offsetWidth / 2 + 14;
      const x = clamp(ax / 100 * W + sway.x * 16 * d + Math.sin(T * .7 + j * 2.1) * 5, size ? half : Math.max(half, left + half), W - half), y = ay / 100 * H0 + sway.y * 10 * d + Math.sin(T * 1.1 + j * 1.7) * 8;
      e.style.visibility = k > .01 ? 'visible' : 'hidden'; e.style.opacity = smooth(.05, .6, k);
      e.style.transform = `translate(-50%,-50%) translate(${sx + (x - sx) * o}px,${sy + (y - sy) * o}px) rotate(${(1 - o) * (j % 2 ? 40 : -40) + Math.sin(T * .9 + j) * 1.6}deg) scale(${.25 + .75 * o})`; }); };
  const chips = [...document.querySelectorAll('#plans button')]; chips.forEach((b, n) => b.onclick = () => inside[3].choose(n));
  const big = $('#big');

  /* picture finish: glow, soft focus at the edges, speed blur, grain */
  const comp = new EffectComposer(ren, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .5, .7, 1.02);
  const film = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, uV: { value: 0 }, uAsp: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float t,uV,uAsp;void main(){vec2 c=v-.5;float d=dot(c,c);float soft=smoothstep(.34,0.,v.y)*.0075+smoothstep(.2,.5,d)*.005;
      float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec3 k=vec3(0);
      for(int i=0;i<10;i++){float f=(float(i)+j)/10.;float a=float(i)*2.4+j*6.28;vec2 o=vec2(cos(a),sin(a)*uAsp)*sqrt(f)*soft-c*f*uV*.16*smoothstep(0.,.12,d);vec2 q=v+o,h=c*d*(.012+.05*uV);k+=vec3(texture2D(tDiffuse,q+h).r,texture2D(tDiffuse,q).g,texture2D(tDiffuse,q-h).b);}
      k/=10.;k=mix(k,k*k*(3.-2.*k),.55);k*=1.-d*1.05;float g=fract(sin(dot(gl_FragCoord.xy+t*61.,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(k+g*.04,1.);}` });
  // clean out broken or far too bright pixels first, or the glow spreads them into squares
  const clean = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D tDiffuse;void main(){vec3 c=texture2D(tDiffuse,v).rgb;bvec3 ok=lessThan(abs(c),vec3(1e4));gl_FragColor=vec4(ok.x&&ok.y&&ok.z?clamp(c,0.,5.):vec3(0.),1.);}' });
  comp.addPass(new RenderPass(scene, cam)); comp.addPass(clean); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(film);

  let ratio = Math.min(devicePixelRatio, small ? 1.6 : 1.5), W = 0, fov = 40, px = 900;
  function resize() {
    if (W && (innerWidth < 760) !== small) return location.reload(); // phone and desktop have different layouts
    W = innerWidth; const h = canvas.clientHeight || innerHeight; ren.setPixelRatio(ratio); ren.setSize(W, h, false); comp.setPixelRatio(ratio); comp.setSize(W, h);
    cam.aspect = W / h; fov = small ? 40 : clamp(2 * Math.atan(Math.tan(20 * Math.PI / 180) * 1.62 / cam.aspect) * 180 / Math.PI, 38, 72); backU.uAsp.value = film.uniforms.uAsp.value = cam.aspect; px = h * ratio * 1.37; dustU.uH.value = px; frameUp();
  }
  addEventListener('resize', resize); resize();

  /* pointer */
  const mouse = new THREE.Vector2(), sway = new THREE.Vector2(), ray = new THREE.Raycaster(); let hover = null, shown = 0;
  const pick = e => { mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (e.target.closest?.('button,a,dialog,nav')) return null; ray.setFromCamera(mouse, cam);
    if (shown < .4) return ray.intersectObjects(stones.map(s => s.userData.proxy), false)[0]?.object ?? null;
    const w = worlds.find(w => Math.abs(shown - w.at) < .3), list = w ? w.pick : screens.filter(s => Math.abs(shown - s.userData.at) < .3), hit = ray.intersectObjects(list, false)[0];
    if (w?.hit) { const q = ray.intersectObject(w.hit, true)[0]; if (q && (!hit || q.distance < hit.distance)) return w.hit; } return hit?.object ?? null; };
  let dirty = null; addEventListener('pointermove', e => { dirty = e; });
  addEventListener('click', e => { const o = pick(e); if (!o) return; const d = o.userData; if (d.toy) worlds.find(w => w.hit === o).poke(); else if (d.id === 'reel') work.showModal(); else d.id ? play(d.id) : go(d.i); });

  /* the All in one film: a second 3D stage on top of this one. It loads when you stop somewhere near, plays when you arrive and waits when you leave. */
  const show = $('#allinone'), oneV = '?v=14'; let one = null, asked = false, seenAt = 0, oneOn = false, cover = 0;
  const room = (W, H) => W < 760 ? 150 : W < H ? 140 : 84; // space for the timeline
  // get the film's light files ready while people read the first page
  let early = false; const fetchEarly = () => { if (early || asked) return; early = true; ['me.json', 'mesh.json', 'body.jpg', 'body-n.jpg', 'head.jpg', 'head-n.jpg'].forEach(f => fetch('all-in-one/me/small/' + f + '?v=2').then(r => r.blob()).catch(() => {})); };
  if (!navigator.connection?.saveData) { const soon = () => pending ? setTimeout(soon, 500) : fetchEarly(); setTimeout(soon, 3000); } $('.watch').addEventListener('pointerenter', fetchEarly);
  $('.watch').addEventListener('click', () => { fetchEarly(); if (one) one.seek(0); }); // the button on the first page always shows it from the start
  const filmStop = (p, now) => {
    if (!asked && p > 10.5 && speed < .02) { asked = true; import('./all-in-one/body.js').then(b => b.prepare()).then(() => import('./all-in-one/one.js' + oneV)).then(m => { const o = m.allInOne(show, { auto: false, room }); return o ? o.ready.then(() => { one = o; }) : 0; }).catch(e => console.warn('film did not load', e)).then(() => show.classList.add('ready')); }
    const k = smooth(.42, .22, Math.abs(p - FILM)); if (k !== cover) { cover = k; show.style.opacity = k; show.style.visibility = k ? 'visible' : 'hidden'; show.classList.toggle('o-on', k === 1); }
    if (k < 1) seenAt = now; const on = !!one && !player.open && !work.open && now - seenAt > 250; if (on === oneOn) return; oneOn = on;
    if (!on) { one.pause(); one.hush(); } else if (!calm) { if (one.t < one.plan.NAME) one.seek(0); one.play(); }
  };

  /* loop */
  /* the runner on the timeline: runs as fast as you scroll, turns round when you go back, jogs on the spot when you stop */
  const run = $('#runner'), limb = q => run.querySelector(q), parts = ['.leg.b', '.leg.f', '.arm.b', '.arm.f', '.torso', '.band'].map(limb), skull = limb('.skull');
  let step = 0, face = 1, pace = 0, was = raw0();
  function raw0() { return scrollY / Math.max(1, maxScroll()) * END || 0; }
  const jog = (at, dt, tint) => {
    const w = line.clientWidth - 14, dx = (at - was) * w / END; was = at; if (Math.abs(dx) > .15) face += (Math.sign(dx) - face) * (1 - Math.exp(-dt * 14)); pace += (clamp(Math.abs(dx) / dt / 260) - pace) * (1 - Math.exp(-dt * 8));
    if (calm) step = .9; else step += dt * (7.5 + pace * 13);
    const A = .5 + pace * .5, lean = .06 + pace * .3, hip = [22, 25], neck = [22 + Math.sin(lean) * 12, 25 - Math.cos(lean) * 12], P = (o, a, l) => [o[0] + Math.sin(a) * l, o[1] + Math.cos(a) * l], T = a => a.map(v => v.toFixed(1)).join(' ');
    const leg = f => { const a = Math.sin(f) * A + .16, bend = .22 + (.75 + pace * .75) * (.5 + .5 * Math.cos(f)), knee = P(hip, a, 8.5), foot = P(knee, a - bend, 8.5), toe = P(foot, a - bend + 1.35, 3); return { d: `M${T(hip)}L${T(knee)}L${T(foot)}L${T(toe)}`, low: Math.max(foot[1], toe[1]) }; };
    const arm = f => { const a = Math.sin(f) * A * .95 - .1, elbow = P(neck, a, 6), hand = P(elbow, a + 1.45, 5.5); return `M${T(neck)}L${T(elbow)}L${T(hand)}`; };
    const back = leg(step + Math.PI), front = leg(step), hop = 40.5 - Math.max(back.low, front.low) - Math.abs(Math.sin(step)) * pace * 2.5, head = P(neck, Math.PI - lean, 6.5), wag = Math.sin(step * 2) * 1.6;
    [back.d, front.d, arm(step), arm(step + Math.PI), `M${T(hip)}L${T(neck)}`, `M${T([head[0] - 3.5, head[1] - 1.2])}q-3 ${(-1 + wag).toFixed(1)} -5 ${(wag * .4 + 1).toFixed(1)}t${(-3 - pace * 5).toFixed(1)} ${(1 - wag).toFixed(1)}`].forEach((d, n) => parts[n].setAttribute('d', d)); skull.setAttribute('cx', head[0]); skull.setAttribute('cy', head[1]);
    limb('g').setAttribute('transform', `translate(0 ${hop.toFixed(2)})`);
    const gap = w / END, off = Math.abs(((at * gap + gap / 2) % gap) - gap / 2), over = 7.5 * smooth(13, 5, off); // little hop over every diamond
    run.style.transform = `translate(${at * gap}px,${-over}px) scale(var(--k)) scaleX(${(Math.abs(face) < .15 ? .15 : face).toFixed(2)})`; run.style.setProperty('--run', `#${tint.getHexString()}`); run.style.setProperty('--fast', pace.toFixed(2));
  };
  let raw = scrollY / maxScroll() * END || 0, last = performance.now(), T = 0, slow = 0, frames = 0, cur = -1, before = 0, speed = 0;
  const pos = V(0, 0, 0), look = V(0, 0, 0), tmp = V(0, 0, 0), sun = V(-7, 8, 9), q2 = new THREE.Quaternion();
  const place = (o, dx, dy) => { o.getWorldPosition(tmp).project(cam); return [(tmp.x * .5 + .5) * innerWidth + dx, (.5 - tmp.y * .5) * innerHeight + dy, tmp.z < 1]; };
  function frame(now) {
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)), real = now - last; last = now; T += calm ? 0 : dt;
    raw += (scrollY / Math.max(1, maxScroll()) * END - raw) * (calm ? 1 : 1 - Math.exp(-dt * 5)); raw = clamp(raw, 0, END);
    const p = shown = hold(raw), [i, j, f] = between(p), k = toKey(p);
    speed += (clamp(Math.abs(p - before) / dt * .5) - speed) * (1 - Math.exp(-dt * 7)); before = p; const rush = calm ? 0 : speed;
    if (dirty) { const o = pick(dirty); hover = o ?? (dirty.target.closest?.('#labels') ? hover : null); document.body.style.cursor = o ? 'pointer' : ''; dirty = null; }

    accent.lerpColors(tints[i], tints[j], f); bg.lerpColors(BG[i], BG[j], f); scene.fog.color.copy(bg).multiplyScalar(.8).lerp(accent, .1); scene.fog.density = .011 + .009 * smooth(7.4, 8, p);
    sway.lerp(mouse, 1 - Math.exp(-dt * 2.5));
    camP.getPoint(k, pos); camL.getPoint(k, look); cam.position.copy(pos); cam.lookAt(look); cam.fov = fov + rush * 15; cam.updateProjectionMatrix();
    if (!calm) { cam.translateX(sway.x * .5); cam.translateY(sway.y * .28 + Math.sin(T * .5) * .05); cam.lookAt(look); cam.rotateZ(-sway.x * .012 + Math.sin(f * Math.PI * 2) * rush * .05); }
    cam.updateMatrixWorld();
    cam.getWorldDirection(tmp); tmp.y = 0; tmp.normalize().multiplyScalar(300).add(cam.position); tmp.y = cam.position.y - 6; tmp.project(cam); backU.uHor.value = clamp(tmp.y * .5 + .5, -.4, 1.4);

    const near = p < 6.3; coreLamp.intensity = 0;
    stones.forEach((s, n) => {
      const d = s.userData, dist = d.i === ABOUT ? 9 : Math.abs(p - d.i), act = smooth(.7, .1, dist), hov = hover === d.proxy ? 1 : 0, u = d.mat.userData.u; s.visible = near; if (!near) return;
      const want = smooth(.42, .04, dist) + hov * .16; d.k += (want - d.k) * (1 - Math.exp(-dt * 6)); const o = d.k;
      d.spin += dt * (calm ? 0 : .07 + hov * .25) * (1 - act * .6); const away = smooth(.45, .95, p) * smooth(5.6, 5.2, p) * (1 - act);
      s.position.copy(d.home); s.position.y += Math.sin(T * .6 + n * 1.7) * .1 + away * 6; s.position.z -= away * 24; s.rotation.set(Math.sin(T * .2 + n) * .07, Math.sin(d.spin + n * .4) * .45 * (1 - act * .7) + Math.atan2(cam.position.x - s.position.x, cam.position.z - s.position.z), Math.sin(T * .17 + n * 2) * .06);
      d.bits.forEach((b, j) => { const e = b.userData, w = clamp(o * 1.25 - (j % 5) * .05, 0, 1.05), ease = w < 1 ? 1 - (1 - w) ** 3 : 1; b.position.copy(e.seat).addScaledVector(e.out, ease * (1 + .03 * Math.sin(T + e.sp))); b.quaternion.setFromAxisAngle(e.ax, ease * (1.1 + Math.sin(T * .35 + e.sp) * .3)); b.scale.setScalar(1 - ease * .3); });
      d.g += ((act + hov * .5) - d.g) * (1 - Math.exp(-dt * 5)); u.uGlow.value = .42 + d.g * .85; u.uHot.value = .5 + Math.sin(T * 1.7 + n) * .15 + o * 1.1; u.uTime.value = T; u.uDraw.value = Math.max(.72 * smooth(.9, 0, p), smooth(.55, .02, dist), p > d.i ? .72 : 0);
      inside[n].update(T, clamp(o * 1.5 - .45), sway); if (o > .2 && dist < .5) { coreLamp.position.copy(s.position); coreLamp.color.copy(accent); coreLamp.intensity = o * 16; }
    });
    outside.update(T, smooth(.85, .12, Math.abs(p - 4)));
    const space = smooth(5.4, 6, p) * smooth(7.75, 7.4, p); rim.color.copy(accent).lerp(white, .15); rim.intensity = 4.4 * (1 - space); amb.intensity = .35 - space * .29; amb.color.copy(accent).lerp(white, .6); scene.environmentIntensity = p < 7.5 ? .12 * (1 - space) : .42;
    key.position.copy(sun).lerp(tmp.set(-9, 6, 8), space); key.intensity = 2.1 + space * 1.6 - smooth(7.6, 8, p) * .5; peb.visible = p < 7;
    moon.visible = p > 4.1 && p < 7.95; moon.rotation.y = T * .012; const mu = moon.material.userData.u; mu.uDraw.value = smooth(6.12, 7.0, p); mu.uB.value.copy(path.getPoint(toKey(6.25))).sub(MP).applyAxisAngle(tmp.set(0, 1, 0), -moon.rotation.y).normalize(); mu.uTime.value = T;

    fieldU.uT.value = T; fieldU.uCam.value.copy(cam.position); fieldU.uGem.value.copy(gem.position); soil.position.set(Math.round(cam.position.x / 2) * 2, 0, Math.round(cam.position.z / 2) * 2);
    const ctx = { mx: sway.x, my: sway.y, dt, h: px };
    worlds.forEach(w => { const d = Math.abs(p - w.at); w.group.visible = d < .74; if (w.group.visible) w.update(T, smooth(.62, .06, d), ctx); });

    path.getPoint(k, gem.position); gem.quaternion.copy(cam.quaternion); flare.position.copy(gem.position); flare.quaternion.copy(cam.quaternion); flare.material.uniforms.k.value = .55 + rush * .9 + Math.sin(T * 3.1) * .05; gem.rotateY(Math.sin(T * 1.1) * .7); gem.rotateZ(Math.sin(f * Math.PI) * 1.57);
    gem.scale.setScalar((p < .5 ? 1.7 - p * 1.4 : 1) * (1 + Math.sin(T * 2.2) * .05)); gemM.color.copy(accent).lerp(white, .5).multiplyScalar(2.2); lamp.color.copy(accent); lamp.intensity = 10 + 14 * smooth(.6, 0, p);
    pathU.uP.value = k; pathU.uT.value = dustU.uT.value = backU.uT.value = T; backU.uK.value = .26 + .3 * smooth(0, .8, p) - .5 * space + rush * .25; bloom.strength = .5 + rush * .3;

    screens.forEach(m => { const d = m.userData, g = Math.abs(p - d.at), u = m.material.uniforms; u.a.value = smooth(.45, .12, g); m.visible = g < .45; u.o.value = hover === m ? 1 : 0;
      if (g < .55 && !player.open && !work.open && !calm) { if (d.v.paused && (speed < .3 || d.v.readyState > 2)) d.v.play().catch(() => {}); } else { if (!d.v.paused) d.v.pause(); if (asked && !one && g > .6 && d.v.networkState === 2) { d.v.load(); u.t.value = d.still; } } }); // videos you only pass do not load, and the film comes first

    panels.forEach((el, n) => { if (!el) return; const d = p - n, a = smooth(.34, .1, Math.abs(d)); el.classList.toggle('on', a > .02); el.style.opacity = a; el.style.transform = `translateY(${d * -90}px)`; });
    const la = smooth(.3, .04, p); box.style.display = la > .01 ? '' : 'none';
    if (la > .01) labels.forEach((b, n) => { tmp.copy(stones[n].position); tmp.y -= (small ? .85 : 1.75); tmp.project(cam); b.style.transform = `translate(${(tmp.x * .5 + .5) * innerWidth}px,${(.5 - tmp.y * .5) * innerHeight}px)`; b.style.opacity = la; });
    tags.forEach(t => { const a = smooth(.16, .03, Math.abs(p - t.at)); t.e.style.opacity = a; if (a > .01) { const [x, y] = place(t.o, 0, 0); if (y < 84 || y > innerHeight - 130 || x > innerWidth - 170 || x < 40) t.e.style.opacity = 0; t.e.style.transform = `translate(${x}px,${y}px)`; } });
    hang(p); drift(p); filmStop(p, now);
    const bw = f > .02 && f < .98 && !calm ? CH[j][3] : ''; if (big.textContent !== bw) { big.textContent = bw; big.style.color = TINT[j]; } if (bw) { const s = smooth(.05, .95, f); big.style.transform = `translate(${(1 - s * 2) * 85 - 50}vw,-50%)`; big.style.opacity = Math.sin(f * Math.PI) * .95; }
    $('.fill').style.scale = `${raw / END} 1`; jog(raw, dt, accent);
    chips.forEach((b, n) => { const v = String(n === inside[3].now()); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); });
    const c = f < .5 ? i : j; if (c !== cur) { cur = c; line.querySelectorAll('button').forEach((b, n) => STOPS[n] === c ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); }

    if (!player.open && !work.open && cover < 1) { film.uniforms.t.value = calm ? 0 : T % 10; film.uniforms.uV.value = rush; comp.render(); }
    // lower the resolution a little if this computer cannot keep up
    if (cover) frames = 0; else if (++frames > 40 && real < 200) { slow = slow * .95 + real * .05; if (frames > 100 && slow > 27 && ratio > 1) { ratio = Math.max(1, ratio * .82); resize(); frames = 0; slow = 0; } }
    requestAnimationFrame(frame);
  }
  window.__pf = { get one() { return one; }, get p() { return shown; }, get ratio() { return ratio; }, get ms() { return slow; }, info: ren.info,
    bench(n = 20) { const g = ren.getContext(), b = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { comp.render(); ren.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); } return +((performance.now() - t) / n).toFixed(1); } };
  // get every material ready before showing anything, so nothing stutters on the way
  scene.traverse(o => { o.userData.fc = o.frustumCulled; o.frustumCulled = false; o.visible = true; }); cam.position.copy(stops[0][0]); comp.render(); scene.traverse(o => { o.frustumCulled = o.userData.fc; });
  window.__pf.boot = Math.round(performance.now());
  requestAnimationFrame(t => { last = t; frame(t); document.body.classList.remove('loading'); });
}
$('#openArt').onclick = () => { $('#openWork').click(); $('#artTitle').scrollIntoView(); };
