// "All in one": five people, five jobs, one person. A short film drawn live in 3D.
// allInOne(section) starts it. Later it can be put in any page: seek(seconds), play(), pause(), do(job).
import * as THREE from 'three';
import { EffectComposer } from '../lib/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../lib/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../lib/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../lib/addons/postprocessing/OutputPass.js';
import { ShaderPass } from '../lib/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from '../lib/addons/environments/RoomEnvironment.js';
import { makeBody, solve, BONES } from './body.js';
import { makeJobs, mixPose, STAND, LEAP, FIT, COLORS, NAMES } from './jobs.js?v=5';
import { makeMe } from './me.js?v=7';
import { makeSound } from './sound.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, spring = t => t <= 0 ? 0 : 1 - Math.exp(-6 * t) * Math.cos(11 * t), decay = (t, k) => t < 0 ? 0 : Math.exp(-t * k);
/* ---------- the plan of the film, in seconds ---------- */
// (everything lands on half seconds, so music at 120 beats a minute would fit)
const BEAT = 1.5, T1 = 1.5, start = i => T1 + i * BEAT, LINE = start(5), MERGE = LINE + 2, HUSH = MERGE + 2.2, BOOM = HUSH + .3, FLICK = BOOM + 3.5, STEP = .5, NAME = FLICK + STEP * 5, LIVE = NAME + 2;
const PLAN = { T1, BEAT, LINE, MERGE, HUSH, BOOM, FLICK, STEP, NAME, LIVE };
const LINES = [[.12, T1, 'Every video needs', '#fff', '', 'mid'], ...['a writer', 'a camera person', 'an editor', 'a motion designer', 'a marketer'].map((w, i) => [start(i), start(i + 1), w, '#fff']), [LINE + .1, MERGE + .1, 'That is five people.', '#fff', '', 'mid'], [BOOM + .1, NAME - .15, 'Or just me.', '#fff', '', 'less']];

const BANDS = `float band(vec3 r,float t){return fract(r.y*.62+atan(r.x,r.z+.0001)*.1591549-t*.16)*5.;}`;
const SKIN = `uniform mat4 A[${BONES}];uniform float uTime,uMix,uForm,uId,uHero,uAct,uAny,uEdge;${BANDS}`;
const shardMat = u => new THREE.ShaderMaterial({ side: 2, uniforms: u, vertexShader: `${SKIN}
  attribute vec3 iPos,iNor;attribute vec4 skin,rnd;varying vec3 vP;varying vec4 vR;varying float vHot;uniform float uBig;
  void main(){
    mat4 m=A[int(skin.x+.5)]*skin.z+A[int(skin.y+.5)]*(1.-skin.z);
    vec3 p=(m*vec4(iPos,1.)).xyz,n=normalize(mat3(m)*iNor),t=normalize(mat3(m)*normalize(cross(vec3(0.,1.,.001),iNor))),b=cross(n,t);
    float size=(skin.w>2.5&&skin.w<3.5?.0125:.0168)*mix(.82,1.25,rnd.x*rnd.x)*uBig;
    // one body, five colours: bands of each colour run over it
    float q=band(iPos,uTime)-uId;q-=5.*floor(q/5.);float own=smoothstep(0.,.16,q)*(1.-smoothstep(.9,1.08,q));
    size*=mix(1.,mix(own,uAct,uAny),uHero);float gone=smoothstep(-.12,.03,uEdge-p.y);p+=n*gone*.16*step(.0,uEdge);size*=(1.-gone)*(1.+2.*gone);
    // fly in and lock on
    float f=clamp(uForm*1.55-rnd.y*.55,0.,1.),g=1.-pow(1.-f,3.);vec3 dir=normalize(rnd.xzw-.5+n*.35);float sp=(1.-g);
    p+=dir*sp*(1.1+rnd.w*2.2);float ca=cos(sp*2.4),sa=sin(sp*2.4);p.xz=mat2(ca,-sa,sa,ca)*(p.xz-m[3].xz*0.)+vec2(0.);size*=smoothstep(0.,.25,f)*(1.+sp*1.6);
    // leave the body and spin into the centre
    float k=clamp(uMix*1.5-rnd.y*.42*1.,0.,1.),kk=k*k*(3.-2.*k);vec3 c=vec3(0.,1.18,0.),d=p-c;float a0=atan(d.z,d.x),r0=length(d.xz),turn=a0+k*k*(7.5+rnd.z*5.),r=mix(r0,.05,pow(k,1.7))+sin(3.14159*kk)*(.35+rnd.w*.9);
    vec3 w=c+vec3(cos(turn)*r,mix(d.y,0.,pow(k,1.4))+sin(3.14159*kk)*(rnd.x-.45)*1.5,sin(turn)*r);p=k>0.?w:p;size*=mix(1.,1.7,sin(3.14159*k))*(1.-smoothstep(.93,1.,k));
    float tum=(sp+k)*(9.+rnd.z*14.)+rnd.x*.5*(sp+k);float cs=cos(tum),sn=sin(tum);vec3 t2=t*cs+n*sn,n2=n*cs-t*sn;
    float lift=.0035+.0035*rnd.z;vec3 o=t2*position.x*size+b*position.y*size+n2*(position.z*size+lift);
    vec4 wp=vec4(p+o,1.);vP=wp.xyz;vR=rnd;vHot=sp*1.2+smoothstep(.15,1.,k)*1.6;gl_Position=projectionMatrix*viewMatrix*wp;}`,
  fragmentShader: `uniform vec3 uCol;uniform float uTime;varying vec3 vP;varying vec4 vR;varying float vHot;
  void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP))),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;vec3 k=normalize(vec3(-.55,.75,.65)),h=normalize(k+v),h2=normalize(normalize(vec3(.9,.35,-.45))+v);
    float d=max(dot(n,k),0.),rim=pow(clamp(1.-dot(n,v),0.,1.),3.);vec3 c=mix(uCol,vec3(1.),step(.965,vR.z)*.6)*mix(.6,1.08,vR.w);
    float tw=pow(.5+.5*sin(uTime*(1.4+vR.x*3.)+vR.y*40.),12.);vec3 o=c*(.14+1.2*d)+c*rim*1.3+(c*.75+.25)*(pow(max(dot(n,h),0.),40.)*1.2+pow(max(dot(n,h2),0.),26.)*1.1)+c*tw*.9+c*vHot;gl_FragColor=vec4(o,1.);}` });
const bodyMat = u => new THREE.ShaderMaterial({ uniforms: u, vertexShader: `${SKIN}
  attribute vec4 skin;varying vec3 vN,vP,vO;varying float vM;void main(){mat4 m=A[int(skin.x+.5)]*skin.z+A[int(skin.y+.5)]*(1.-skin.z);vec4 p=m*vec4(position,1.);vP=p.xyz;vO=position;vN=mat3(m)*normal;vM=skin.w;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: `uniform vec3 uCol,uAll[5];uniform float uTime,uMix,uForm,uHero,uAny,uEdge;varying vec3 vN,vP,vO;varying float vM;${BANDS}
  float hash(vec3 p){return fract(sin(dot(floor(p),vec3(12.99,78.23,37.72)))*43758.5);}
  void main(){float cut=hash(vO*70.);if(cut<uMix*5.||cut>uForm*2.4-.9||vP.y<uEdge)discard;vec3 n=normalize(vN),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;
    int i=int(mod(band(vO,uTime),5.));vec3 col=mix(uCol,uAll[i],uHero*(1.-uAny));
    vec3 base=vM<1.5?vec3(.028,.03,.042):vM<2.5?vec3(.15,.145,.16):vM<3.5?vec3(.012,.012,.018):vec3(.42,.42,.47);
    vec3 k=normalize(vec3(-.55,.75,.65)),h=normalize(k+v);float d=max(dot(n,k),0.),nv=max(dot(n,v),0.),f=pow(clamp(1.-nv,0.,1.),2.6);
    float side=.35+.65*smoothstep(-.2,.9,abs(n.x)+n.y*.4);vec3 o=base*(.25+1.5*d)+col*f*side*1.35+(col*.4+.6)*pow(max(dot(n,h),0.),38.)*.28+base*col*.5;gl_FragColor=vec4(o,1.);}` });

export function allInOne(root, { auto = true, room = null } = {}) {
  const $ = s => root.querySelector(s), canvas = $('canvas'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* words */
  const says = LINES.map(([a, b, text, c, , cls]) => { const p = document.createElement('p'); let n = 0; if (cls) p.className = cls; p.style.setProperty('--c', c); p.innerHTML = text.split(' ').map(w => `<span class="o-l">${[...w].map(x => `<i style="--n:${n++}">${x}</i>`).join('')}</span>`).join(' '); $('.o-say').append(p); return { a, b, p, s: '' }; });
  const btns = NAMES.map((name, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.style.cssText = `--c:${COLORS[i]};--i:${i}`; b.setAttribute('aria-pressed', 'false'); $('.o-jobs').append(b); return b; });

  let ren; try { ren = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' }); } catch (e) { root.classList.add('plain', 'done'); return null; }
  ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 80); { const pm = new THREE.PMREMGenerator(ren); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55; pm.dispose(); }
  const key = new THREE.DirectionalLight('#fff', 2.1), rimL = new THREE.PointLight('#fff', 5, 9, 1.6), rimR = new THREE.PointLight('#fff', 5, 9, 1.6); key.position.set(-3, 5, 4); scene.add(key, rimL, rimR);

  /* back of the stage: colour, glow and five beams of light */
  const all = COLORS.map(C), stageU = { uBg: { value: C('#1a1a2a') }, uAt: { value: new THREE.Vector2(.5, .5) }, uAsp: { value: 1 }, uGlow: { value: 1 }, uFan: { value: 0 }, uTime: { value: 0 }, uAll: { value: all }, uFlash: { value: 0 }, uHor: { value: .3 } };
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: stageU, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 v;uniform vec3 uBg,uAll[5];uniform vec2 uAt;uniform float uAsp,uGlow,uFan,uTime,uFlash,uHor;
    void main(){vec2 p=(v-uAt)*vec2(uAsp,1.);float r=length(p),g=exp(-r*r*2.4);vec3 c=uBg*(.05+.85*g*uGlow)+uBg*.32*exp(-abs(v.y-uHor)*9.)*uGlow;
      vec2 q=(v-vec2(uAt.x,uHor-.12))*vec2(uAsp,1.);float a=atan(q.x,q.y),l=length(q);for(int i=0;i<5;i++){float s=float(i)-2.,w=a-s*.36-sin(uTime*.35+float(i)*1.9)*.07;c+=uAll[i]*uFan*exp(-w*w*95.)*(.42*smoothstep(0.,.35,l)*exp(-l*1.05));}
      c+=vec3(1.)*uFlash*exp(-r*2.2);gl_FragColor=vec4(c,1.);}` })); back.frustumCulled = false; back.renderOrder = -10; scene.add(back);

  /* shiny floor */
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }), mcam = new THREE.PerspectiveCamera(), floorU = { tM: { value: mirror.texture }, uM: { value: new THREE.Matrix4() }, uBg: stageU.uBg, uRing: { value: 9 }, uRingK: { value: 0 }, uAll: { value: all }, uFan: stageU.uFan, uTime: stageU.uTime, uC: { value: V(0, 0, 0) } };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: floorU, vertexShader: 'uniform mat4 uM;varying vec4 m;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;m=uM*p;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `uniform sampler2D tM;uniform vec3 uBg,uAll[5],uC;uniform float uRing,uRingK,uFan,uTime;varying vec4 m;varying vec3 w;
    void main(){vec2 u=m.xy/m.w;float d=distance(w.xz,uC.xz);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);vec3 r=vec3(0.);for(int i=0;i<8;i++){float a=(float(i)+n)*2.4,s=sqrt((float(i)+.5)/8.)*.011;r+=min(texture2D(tM,u+vec2(cos(a),sin(a)*1.6)*s).rgb,vec3(3.));}r/=8.;
      vec3 v=normalize(cameraPosition-w);float f=mix(.3,.85,pow(1.-abs(v.y),3.));vec3 c=r*f+uBg*.3*exp(-d*.62);
      c*=1.;float g=(uRing-d);vec3 rc=uAll[int(mod(atan(w.z,w.x)*.7957747+5.+uTime*.8,5.))];c+=rc*uRingK*(exp(-g*g*34.)*2.6+step(0.,g)*exp(-g*1.6)*.5);
      float rings=0.;for(int i=0;i<3;i++){float q=d-(1.05+float(i)*.42);rings+=exp(-q*q*9000.);}c+=rc*rings*uFan*.55;
      gl_FragColor=vec4(c,1.-smoothstep(4.5,11.,d));}` })); floor.renderOrder = -5; scene.add(floor);

  /* people */
  const uBig = { value: 1 }, uEdge = { value: -1 }; let me = null; // me = Praveen, comes when his files are loaded
  const geo = makeBody(), FULL = geo.shards.instanceCount, bandG = new THREE.TorusGeometry(.128, .012, 12, 48, Math.PI), cup = new THREE.CylinderGeometry(.05, .05, .035, 32).rotateZ(Math.PI / 2), pad = new THREE.TorusGeometry(.034, .017, 12, 32).rotateY(Math.PI / 2);
  const people = all.map((c, i) => { const A = Array.from({ length: BONES }, () => new THREE.Matrix4()), u = { A: { value: A }, uTime: stageU.uTime, uMix: { value: 0 }, uForm: { value: 0 }, uId: { value: i }, uHero: { value: 0 }, uAct: { value: 0 }, uAny: { value: 0 }, uCol: { value: c.clone() }, uAll: { value: all }, uEdge, uBig };
    const sh = new THREE.Mesh(geo.shards, shardMat(u)), body = new THREE.Mesh(geo.body, bodyMat(u)); sh.frustumCulled = body.frustumCulled = false;
    // headphones
    const hp = new THREE.Group(), hm = new THREE.MeshStandardMaterial({ color: '#15171f', roughness: .3, metalness: .6 }), gl = new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(1.5) }), add = (g, m, x, y) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, 0); hp.add(o); }; add(bandG, hm, 0, 1.672); [-1, 1].forEach(s => { add(cup, hm, .136 * s, 1.655); add(pad, gl, .152 * s, 1.655); add(pad, hm, .117 * s, 1.655); }); hp.children.forEach(o => { o.position.z = -.005; }); hp.matrixAutoUpdate = false;
    // glasses, one curved piece in the colour of the job
    const eye = new THREE.Group(), gg = new THREE.CylinderGeometry(.109, .104, .05, 48, 1, true, -1.2, 2.4), vm = new THREE.MeshPhysicalMaterial({ color: c.clone().multiplyScalar(.5), emissive: c, emissiveIntensity: .55, roughness: .08, metalness: .3, clearcoat: 1, side: 2 }), g1 = new THREE.Mesh(gg, vm); g1.position.set(0, 1.662, .012); g1.scale.z = 1.14; eye.add(g1); eye.matrixAutoUpdate = false; scene.add(eye);
    scene.add(sh, body, hp); return { A, u, sh, body, hp, gl, eye, vm, world: new THREE.Matrix4() }; });
  const jobs = makeJobs(); jobs.forEach(j => { scene.add(j.tool, j.props); j.tool.matrixAutoUpdate = false; });

  /* the bright diamond everything falls into */
  const gemG = new THREE.OctahedronGeometry(.2, 0); gemG.scale(1, 1.25, 1); const gemM = new THREE.MeshBasicMaterial({ color: '#fff' }), gem = new THREE.Mesh(gemG, gemM); scene.add(gem);
  // sparks thrown out at the big moment, then left hanging in the air
  const NS = 900, sg = new THREE.InstancedBufferGeometry(), so = new THREE.OctahedronGeometry(1, 0); sg.setAttribute('position', so.attributes.position); { const a = new Float32Array(NS * 4); let s = 11; for (let i = 0; i < a.length; i++) a[i] = (s = (s * 16807) % 2147483647) / 2147483647; sg.setAttribute('r', new THREE.InstancedBufferAttribute(a, 4)); sg.instanceCount = NS; }
  const sparkU = { uT: { value: -1 }, uTime: stageU.uTime, uAll: { value: all } }, sparks = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: sparkU, vertexShader: `attribute vec4 r;uniform float uT,uTime;uniform vec3 uAll[5];varying vec3 c;void main(){float th=r.x*6.2832,z=r.y*2.-1.;vec3 d=vec3(sqrt(1.-z*z)*vec2(cos(th),sin(th)),z).xzy;d.y=abs(d.y)*.9-.1;float g=1.-exp(-uT*(2.2+r.z*2.));vec3 p=vec3(0.,1.18,0.)+d*(.6+r.w*r.w*5.5)*g+vec3(sin(uTime*.5+r.x*30.),sin(uTime*.6+r.y*30.),cos(uTime*.4+r.z*30.))*.1;p.y=max(p.y,.02);vec3 v1=(viewMatrix*vec4(p,1.)).xyz,v0=(viewMatrix*vec4(0.,1.2,0.,1.)).xyz;float side=abs(v1.x/v1.z-v0.x/v0.z)*-v0.z,clear=v1.z>v0.z-.3?smoothstep(.42,.6,side):1.;float s=mix(1.,clear,smoothstep(.5,1.3,uT))*smoothstep(2.2,4.5,distance(p,cameraPosition))*(.005+.012*r.z*r.z)*(1.+3.*exp(-uT*3.))*step(0.,uT);float a=uTime*(1.+r.w*3.)+r.x*9.;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 q=position;q.xy=m*q.xy;q.yz=m*q.yz;c=uAll[int(r.w*4.99)]*(.55+3.*exp(-uT*2.5)+.8*pow(.5+.5*sin(uTime*2.+r.y*40.),8.));gl_Position=projectionMatrix*viewMatrix*vec4(p+q*s,1.);}`, fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}' })); sparks.frustumCulled = false; scene.add(sparks);
  const shock = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float k;void main(){float r=length(v),e=(r-.86);gl_FragColor=vec4(vec3(1.)*k*(exp(-e*e*900.)*1.4+exp(-e*e*60.)*.22)*step(r,1.),1.);}' })); scene.add(shock);

  /* picture finish */
  const comp = new EffectComposer(ren, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .65, 1.0);
  const film = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uV: { value: 0 }, uC: { value: new THREE.Vector2(.5, .5) }, uK: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float uT,uV,uK;uniform vec2 uC;void main(){vec2 c=v-uC;float d=dot(v-.5,v-.5),j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec3 k=vec3(0.);
    if(uV<.01&&uV>-.01){vec2 h=(v-.5)*d*.01;k=vec3(texture2D(tDiffuse,v+h).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-h).b);}else{for(int i=0;i<12;i++){float f=(float(i)+j)/12.;vec2 q=v-c*f*uV*.42,h=c*.035*uV;k+=vec3(texture2D(tDiffuse,q+h).r,texture2D(tDiffuse,q).g,texture2D(tDiffuse,q-h).b);}k/=12.;}
    k*=1.-d*.85;gl_FragColor=vec4(k*uK+(fract(j+uT*7.13)-.5)*.028,1.);}` });
  const clean = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D tDiffuse;void main(){vec3 c=texture2D(tDiffuse,v).rgb;bvec3 ok=lessThan(abs(c),vec3(1e4));gl_FragColor=vec4(ok.x&&ok.y&&ok.z?clamp(c,0.,6.):vec3(0.),1.);}' }); // broken pixels would spread in the glow
  comp.addPass(new RenderPass(scene, cam)); comp.addPass(clean); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(film);

  let W = 1, H = 1, ratio = Math.min(devicePixelRatio, 1.5), tall = false;
  const resize = () => { W = root.clientWidth; H = root.clientHeight; tall = W / H < 1 || W < 760; ren.setPixelRatio(ratio); ren.setSize(W, H, false); comp.setPixelRatio(ratio); comp.setSize(W, H); mirror.setSize(W * ratio * .5 | 0, H * ratio * .5 | 0); cam.aspect = W / H; stageU.uAsp.value = W / H; };
  new ResizeObserver(() => { resize(); draw(); }).observe(root);

  /* ---------- the film at time t ---------- */
  const BG = ['#a87400', '#b3102f', '#2440d8', '#c24a00', '#00937f'].map(C), bgIn = C('#23222e'), bgLine = C('#2c2b3d'), bgEnd = C('#2a2350'), mouse = new THREE.Vector2(), sway = new THREE.Vector2();
  const m4 = new THREE.Matrix4(), p3 = V(), q4 = new THREE.Quaternion(), s3 = V(), eu = new THREE.Euler(), look = V(), at = V(), col = C('#000');
  const bar = V(), restHands = [{ y: [-.55, -.42, .72], n: [-.86, -.12, -.5] }, { y: [.55, -.42, .72], n: [.86, -.12, -.5] }];
  const holding = (j, pose) => { if (j === 3 || pose.leap) return [{ y: [.62, .8, .05], n: [-.1, .1, 1] }, { y: [-.55, .85, .05], n: [.1, .05, 1] }]; if (j < 0) return restHands; const axis = bar.set(0, 1, 0).applyQuaternion(pose.tool.q).clone(); return j === 4 ? [{ y: [.25, 1, .1], n: [-.25, 0, 1] }, { axis }] : [{ axis }, { axis }]; };
  const spot = i => tall ? [(i - 2) * .6, [-.1, -1.0, .45, -1.0, -.1][i]] : [(i - 2) * 1.32, [.25, -.05, -.15, -.05, .25][i]];
  const face = [.12, -.2, -.05, .05, -.12];
  let manual = null, t = 0;
  function acting(t) { // which job the one person is doing now, and before
    if (manual) { const e = t - manual.t0; if (e < 4.2) return { j: manual.j, e, was: manual.was }; if (e < 5.4) return { j: -1, e: e - 4.2, was: manual.j }; manual = null; }
    if (t < FLICK) return { j: -1, e: 9, was: -1 }; if (t < FLICK + STEP * 5) { const j = Math.floor((t - FLICK) / STEP); return { j, e: t - FLICK - j * STEP, was: j - 1, fast: 1 }; }
    if (t < LIVE) return { j: -1, e: t - FLICK - STEP * 5, was: 4 }; const n = Math.floor((t - LIVE) / 4.4), e = (t - LIVE) % 4.4; return e < 3.3 ? { j: n % 5, e, was: -1 } : { j: -1, e: e - 3.3, was: n % 5 };
  }
  function draw() {
    const T = t, hero = T >= BOOM, one = T - BOOM, beat = T >= T1 && T < LINE ? Math.min(4, Math.floor((T - T1) / BEAT)) : -1, e = beat < 0 ? 0 : T - start(beat); stageU.uTime.value = T;
    const line = T >= LINE && T < BOOM, le = T - LINE, mix = hero ? 0 : ease(MERGE, HUSH, T) * .35 + Math.pow(clamp((T - MERGE) / (HUSH - MERGE)), 1.6) * .65, act = hero ? acting(T) : null;
    let any = 0, active = -1, w = [0, 0, 0, 0, 0], jt = [0, 0, 0, 0, 0];
    /* poses */
    FIT.me = !!(hero && me);
    if (hero) { let k = ease(0, act.fast ? .15 : .42, act.e), jobT = act.fast ? .42 + act.e * 1.1 : act.e, poseOf = (j, x) => j < 0 ? STAND : jobs[j].pose(x), was = act.was < 0 ? 0 : act.fast ? .9 : 3.3 + act.e;
      let from = poseOf(act.was, was), to = poseOf(act.j, jobT); const jump = me ? ease(2.0, 2.3, one) * (1 - ease(3.3, 3.55, one)) : 0; if (jump && one < 3.5) { from = STAND; to = { ...LEAP(.3 * Math.sin(Math.PI * clamp((one - 1.95) / 1.75)) + .1, .01), leap: true }; k = jump; } /* he jumps like in his picture */ let hq = null, grips; if (me) { const a = me.hold(from, holding(act.was, from)), b = me.hold(to, holding(act.j, to)); from = a.pose; to = b.pose; hq = a.Q.map((q, i) => q.clone().slerp(b.Q[i], k)); grips = k > .5 ? b.grip : a.grip; }
      const pose = mixPose({ ...from, tool: [], u: [], s: [], w: [], y: [] }, to, k); if (act.j < 0) { const b = Math.sin(T * 1.9) * .006; pose.hips[1] += b; pose.chestR[0] -= b; pose.headR[1] += Math.sin(T * .5) * .16; }
      if (act.j >= 0) { w[act.j] = k; jt[act.j] = jobT; } if (act.was >= 0 && act.was !== act.j) { w[act.was] = 1 - k; jt[act.was] = was; } any = Math.min(1, w.reduce((a, b) => a + b)); active = act.j;
      m4.makeRotationY((act.j < 0 ? 0 : face[act.j]) * k + sway.x * .16); solve(pose, m4, people[0].A); people.forEach((p, i) => { p.world.copy(m4); if (i) p.A.forEach((a, n) => a.copy(people[0].A[n])); });
      if (me) { const b = (T * .37 + .1) % 1 * 2.7, bl = b < .16 ? Math.sin(b / .16 * Math.PI) : 0, bounce = decay(act.e, 7) * Math.sin(act.e * 19); uEdge.value = calm && T > BOOM + .4 ? 9 : one < .7 ? -1 : one > 1.55 ? 9 : ease(.7, 1.5, one) * 2.35;
        me.dress(m4, people[0].A, hq, grips, { edge: uEdge.value, any, color: active < 0 ? C('#fff') : all[active], blink: bl, rim: 1, sway: [bounce * .05, Math.sin(T * 1.3) * .012 + bounce * .03, bounce * .05] }); } } else { uEdge.value = -1; if (me) me.root.visible = false; }
    people.forEach((p, i) => { const u = p.u, [x, z] = spot(i), on = hero ? true : line ? true : beat === i, form = hero ? clamp(one / .95) : line ? (i === 4 ? 1 : clamp((le - Math.abs(4 - i) * .07) / .42)) : beat === i ? clamp((e + .06) / .5) : 0;
      u.uMix.value = hero ? 0 : mix; u.uForm.value = form; u.uHero.value = hero ? 1 : 0; u.uAct.value = w[i]; u.uAny.value = any; const real = hero && me; p.sh.visible = on && form > 0 && !(real && uEdge.value > 3); p.body.visible = on && (!hero || i === 0) && mix < .3 && !(real && uEdge.value > 3); p.hp.visible = (hero ? i === 0 && !me : i === 2 && on) && form > .55 && mix < .06;
      u.uCol.value.copy(all[i]); if (hero && !i && active >= 0) p.gl.color.copy(all[active]).multiplyScalar(1.5); else p.gl.color.copy(hero ? C('#fff') : all[i]).multiplyScalar(1.5);
      if (!hero && on) { p.world.makeRotationY(face[i] - (line ? x * .12 : 0)).setPosition(x, 0, z); const lt = Math.max(0, T - start(i)), pose = jobs[i].pose(lt); p.pose = pose; solve(pose, p.world, p.A); }
      p.hp.matrix.copy(p.A[2]); p.eye.matrix.copy(p.A[2]); p.eye.visible = p.body.visible && !real && form > .55 && mix < .06; if (hero && !i) { p.vm.emissive.copy(p.gl.color).multiplyScalar(.7); p.vm.color.copy(p.gl.color).multiplyScalar(.3); } else { p.vm.emissive.copy(all[i]); p.vm.color.copy(all[i]).multiplyScalar(.5); } });
    /* tools and what is round them */
    jobs.forEach((J, i) => { const p = people[i]; let k = 0, tm = 0, tool = 0, pose; if (hero) { tm = jt[i]; k = w[i]; pose = jobs[i].pose(tm);
        const s = i - 2, a = s * .56 + Math.sin(T * .6) * .05, R = 1.02 + Math.sin(T * 1.1 + i * 1.7) * .035, grow = spring((one - .28 - i * .07) * 1.1) * [.46, .8, .44, .72, .72][i]; m4.compose(p3.copy(pose.tool.p), q4.copy(pose.tool.q), s3.setScalar(1)); m4.premultiply(p.world); m4.decompose(at, q4, s3);
        const o = [.42, 0, .36, 0, 0][i], tilt = [-a - .1, 0, -a, 0, .35][i]; p3.set(Math.sin(a) * R * (tall ? .74 : 1.02) + Math.sin(tilt) * o, 1.3 + Math.cos(a) * R - Math.cos(tilt) * o, -.35).lerp(at, k); const qo = new THREE.Quaternion().setFromEuler(eu.set(i === 4 ? -.3 : .1, [.4, .9, .2, 0, 1.05][i] + Math.sin(T * .9 + i * 2) * .4, tilt)); qo.slerp(q4, k); p.toolM = m4.compose(p3, qo, s3.setScalar(Math.max(.0001, lerp(grow, 1, k)))); tool = 1; }
      else if (p.sh.visible) { pose = p.pose; tm = Math.max(0, T - start(i)); k = line ? 1 - ease(0, .3, le) : 1 - ease(BEAT - .1, BEAT, e) * 0; const g = line ? p.u.uForm.value : spring((e + .02) * 1.7), pull = ease(0, .75, mix); m4.compose(p3.copy(pose.tool.p), q4.copy(pose.tool.q), s3.setScalar(1)).premultiply(p.world).decompose(at, q4, s3);
        if (pull > 0) { const a = pull * pull * 7, dx = at.x, dz = at.z, r = 1 - pull; at.set((dx * Math.cos(a) - dz * Math.sin(a)) * r, lerp(at.y, 1.18, pull), (dx * Math.sin(a) + dz * Math.cos(a)) * r); q4.multiply(new THREE.Quaternion().setFromEuler(eu.set(a, a * 1.3, 0))); }
        m4.compose(at, q4, s3.setScalar(Math.max(.0001, g * (1 - pull)))); tool = 1; }
      J.tool.visible = !!tool; if (tool) { J.tool.matrix.copy(m4); J.tool.matrixWorldNeedsUpdate = true; } J.props.visible = k > .004; if (tool) { const pp = pose || p.pose; pp.name = T >= NAME && !tall; J.run(tm, k, pp); } if (J.props.visible) { p.world.decompose(J.props.position, J.props.quaternion, s3); } });
    /* bright diamond */
    const born = T < T1 ? spring(T * 1.2) * .55 * (1 - ease(T1 - .14, T1, T)) : 0, core = line ? Math.pow(mix, 2.2) * (1.5 + Math.sin(T * 40) * .06 * mix) * (1 - ease(HUSH - .02, HUSH + .16, T)) : 0; gem.visible = born + core > .001; gem.scale.setScalar(Math.max(.0001, born + core)); const [x0, z0] = T < T1 ? spot(0) : [0, 0]; gem.position.set(x0, T < T1 ? 1.05 + 2.2 * decay(T, 5) : 1.18, z0); gem.rotation.y = T * (1.6 + mix * 9); gemM.color.setScalar(T < T1 ? 2.2 : 2 + mix * 3);
    /* big moment */
    sparkU.uT.value = hero ? one : -1; sparks.visible = hero; shock.visible = hero && one < .9; const sq = 1 - decay(one, 3.4); shock.material.uniforms.k.value = hero ? decay(one, 4.4) * 1.5 : 0; floorU.uRing.value = hero ? sq * 9 : 9; floorU.uRingK.value = hero ? decay(one, 1.7) : 0;
    /* camera */
    const tan = Math.tan(cam.fov * Math.PI / 360); let ox = 0, oy = 0, yaw = 0, pitch = .06, dist, rush = 0, shake = 0, wide, high; const near = tall ? ease(.52, .85, cam.aspect) : 0; look.set(0, 1.05, 0); // near: nearly square screens need room for the words on top
    if (T < T1) { look.set(x0, 1.05, z0); wide = 2.2; high = 3.4; dist = Math.max(high, wide / cam.aspect) / 2 / tan * (1.12 - .1 * T / T1) * (1 - .55 * Math.pow(ease(T1 - .3, T1, T), 2)); rush = ease(T1 - .28, T1, T); oy = tall ? -.04 : -.07; }
    else if (beat >= 0) { const [x, z] = spot(beat); look.set(x, [1.12, 1.12, 1.08, 1.32, 1.16][beat], z); wide = [2.1, 2.05, 2.2, 2.3, 2.3][beat]; high = [2.55, 2.6, 2.75, 2.85, 2.65][beat] + near * .75; const inn = decay(e, 6.5), outk = Math.pow(ease(BEAT - .24, BEAT, e), 2), s = beat % 2 ? 1 : -1;
      yaw = s * (.24 - 1.5 * inn - e * .13); pitch = [.05, .02, .1, -.02, .04][beat] + inn * .3; dist = Math.max(high, wide / cam.aspect) / 2 / tan * (1 + 1.1 * inn) * (1 - .42 * outk); rush = Math.max(inn * .9, outk); if (tall) oy = -.115 + near * .015; else ox = .21; }
    else if (line) { const g = 1 - decay(le, 3.2); wide = tall ? 3.5 : 7.1; high = 3.4 + near * .75; dist = Math.max(high, wide / cam.aspect) / 2 / tan * (.55 + .45 * g) * (1 - .16 * mix) ; yaw = -.34 * (1 - g) + le * .035 + mix * .5; pitch = .09 + mix * .1; rush = Math.max(decay(le, 7), mix * .35 * (1 - ease(HUSH, HUSH + .1, T))); oy = tall ? -.07 - near * .03 : -.09 * (1 - ease(0, .6, mix)); shake = mix * mix * .03 * (1 - ease(HUSH, HUSH + .08, T)); look.y = 1.05 + .1 * mix; }
    else { const g = ease(NAME - .3, NAME + .5, T), b = decay(one, 2.6); wide = tall ? 2.08 : 2.7; high = tall ? 2.95 + near * .95 : 3.2; dist = Math.max(high, wide / cam.aspect) / 2 / tan * (1 + .75 * b); yaw = Math.sin((T - BOOM) * .3) * .16 + b * .5 + sway.x * .12; pitch = .05 + sway.y * .05; shake = decay(one, 5) * .07; rush = Math.max(decay(one, 5), act.fast ? decay(act.e, 14) * .38 : 0); look.y = 1.21; const c = me ? ease(.95, 1.5, one) * (1 - ease(1.85, 2.2, one)) : 0; if (c) { look.y = lerp(1.21, 1.5, c); dist *= lerp(1, .52, c); yaw += c * (-.2 + (one - 1.5) * .12); rush = Math.max(rush, Math.sin(Math.PI * ease(1.9, 2.2, one)) * .3); } /* a close look at his face */ if (tall) { oy = lerp(-.1, -.075 + near * .015, g); const j = me ? ease(1.9, 2.25, one) * (1 - ease(3.3, 3.55, one)) : 0; oy -= j * .05; dist *= 1 + j * .12; } else { ox = .2 * (1 - g); oy = .035 * g; } }
    if (calm) rush = shake = 0; const free = room ? room(W, H) : 0; dist *= H / (H - free); /* free = pixels kept clear at the bottom */ cam.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * dist, Math.max(.12, look.y + Math.sin(pitch) * dist), look.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.position.x += Math.sin(T * 71) * shake * dist * .3; cam.position.y += Math.cos(T * 83) * shake * dist * .3; cam.lookAt(look); cam.setViewOffset(W, H, -ox * W, oy * H + free / 2, W, H); cam.updateMatrixWorld();
    shock.position.set(0, 1.18, 0); shock.quaternion.copy(cam.quaternion); shock.scale.setScalar(.01 + sq * 7.5);
    /* light and colour */
    const hush = ease(HUSH, HUSH + .1, T); let bg = T < T1 ? bgIn : beat >= 0 ? BG[beat] : line ? bgLine : bgEnd; col.copy(bg); if (hero && any > .01) { const x = C('#000'); w.forEach((k, i) => { x.r += BG[i].r * k; x.g += BG[i].g * k; x.b += BG[i].b * k; }); col.lerp(x, any * .75); } if (line) col.multiplyScalar(1 - .8 * hush); stageU.uBg.value.copy(col);
    stageU.uGlow.value = hero ? 1 + decay(one, 3) * 1.6 : 1 + .7 * decay(e, 5) * (beat >= 0 ? 1 : 0); stageU.uFan.value = hero ? ease(.1, .9, one) * (1 - any * .55) : 0; stageU.uFlash.value = hero ? decay(one, 7) * 1.5 : 0; p3.copy(look).project(cam); stageU.uAt.value.set(p3.x * .5 + .5, p3.y * .5 + .5); film.uniforms.uC.value.copy(stageU.uAt.value); p3.set(cam.position.x - Math.sin(yaw) * 60, 0, cam.position.z - Math.cos(yaw) * 60).project(cam); stageU.uHor.value = p3.y * .5 + .5;
    floorU.uC.value.copy(look); const lc = hero ? (active >= 0 ? all[active] : all[Math.floor(T * .6) % 5]) : beat >= 0 ? all[beat] : bgLine; rimL.color.lerpColors(C('#fff'), lc, .8); rimR.color.copy(rimL.color); rimL.position.set(look.x - 1.7, 1.9, look.z - 1.1); rimR.position.set(look.x + 1.7, 1.5, look.z - 1.1);
    film.uniforms.uT.value = T % 9; film.uniforms.uV.value = rush; film.uniforms.uK.value = T < .3 ? T / .3 : 1;
    /* words */
    says.forEach(q => { const s = T >= q.a && T < q.b ? 'on' : T >= q.b && T < q.b + .2 ? 'off' : ''; if (s !== q.s) { q.p.classList.remove('on', 'off'); if (s) { void q.p.offsetWidth; q.p.classList.add(s); } q.s = s; } }); root.classList.toggle('done', T >= NAME); btns.forEach((b, i) => { const v = String(T >= NAME && active === i); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); });
    render();
  }
  function render() { // first the reflection, then the picture
    mcam.copy(cam); mcam.position.set(cam.position.x, -cam.position.y, cam.position.z); const f = V(0, 0, -1).applyQuaternion(cam.quaternion), u = V(0, 1, 0).applyQuaternion(cam.quaternion); f.y *= -1; u.y *= -1; mcam.up.copy(u); mcam.lookAt(p3.copy(mcam.position).add(f)); mcam.updateMatrixWorld(); mcam.projectionMatrix.copy(cam.projectionMatrix);
    const pm = mcam.projectionMatrix.elements; pm[8] = -pm[8]; mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert(); floorU.uM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
    floor.visible = back.visible = shock.visible = false; const s = shock.material.uniforms.k.value > .01; ren.setRenderTarget(mirror); ren.setClearColor(0, 1); ren.clear(); geo.shards.instanceCount = FULL * .36 | 0; uBig.value = 1.6; if (me) me.simple(true); ren.render(scene, mcam); if (me) me.simple(false); geo.shards.instanceCount = FULL; uBig.value = 1; ren.setRenderTarget(null); floor.visible = back.visible = true; shock.visible = s; comp.render();
  }

  /* ---------- sound: it starts only after a click, browsers ask for that ---------- */
  const snd = makeSound(PLAN); let jobKey = '', jobE = 0;
  function noise(t0) { if (!snd.on) return; snd.film(t0, t); if (t < NAME) { jobKey = ''; return; } const a = acting(t); if (a.j < 0) { jobKey = ''; return; } const k = a.j + ':' + Math.round((t - a.e) * 10); if (k !== jobKey) { jobKey = k; jobE = -1; } if (t >= LIVE || manual) snd.job(a.j, jobE, a.e); jobE = a.e; }

  /* ---------- run ---------- */
  let playing = false, last = 0, slow = 0, n = 0, seen = true;
  const tick = now => { if (!playing) return; requestAnimationFrame(tick); const real = now - last, dt = Math.min(.12, real / 1000); last = now; if (!seen) return; const t0 = t; t += dt; sway.lerp(mouse, 1 - Math.exp(-dt * 3)); draw(); noise(t0); if (real < 200 && ++n > 30) { slow = slow * .94 + real * .06; if (n > 90 && slow > 26 && ratio > .9) { ratio = Math.max(.9, ratio * .85); n = 0; slow = 0; resize(); } } };
  const play = () => { if (playing) return; playing = true; last = performance.now(); requestAnimationFrame(tick); }, pause = () => { playing = false; }, seek = x => { t = x; manual = null; draw(); };
  const doJob = j => { if (t < NAME) return; const a = acting(t); manual = { j, t0: t, was: a.j === j ? -1 : a.j }; if (calm) { t += 1.2; draw(); manual.t0 = t - 1.2; } };
  btns.forEach((b, j) => b.onclick = () => doJob(j)); const again = () => { snd.hush(); manual = null; if (calm) return; t = 0; jobKey = ''; play(); }; $('.again').onclick = again;
  const sb = $('.snd'); sb.onclick = async () => { if (snd.on) { snd.stop(); sb.textContent = 'Turn sound on'; sb.setAttribute('aria-pressed', 'false'); return; } const first = !snd.ready; sb.disabled = true; try { await snd.start(); sb.textContent = 'Turn sound off'; sb.setAttribute('aria-pressed', 'true'); if (first) again(); } catch (e) { sb.textContent = 'No sound here'; } sb.disabled = false; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) snd.hush(); });
  addEventListener('pointermove', e => mouse.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1)); new IntersectionObserver(x => { seen = x[0].isIntersecting; last = performance.now(); }).observe(root);
  resize(); const api = { play, pause, seek, hush: () => snd.hush(), do: doJob, get t() { return t; }, get ms() { return slow; }, get ratio() { return ratio; }, _: { ren, scene, cam, mcam, mirror, comp, bloom, film, people, floor, geo, snd, get me() { return me; } }, plan: PLAN };
  api.ready = Promise.all([document.fonts.ready, makeMe(scene, all, stageU.uTime, true).then(m => { me = m; }, e => console.warn('character did not load', e))]).then(() => { people.forEach(p => { p.sh.visible = p.body.visible = true; }); ren.setRenderTarget(mirror); return ren.compileAsync(scene, cam).finally(() => ren.setRenderTarget(null)); }).then(async () => { const rest = () => new Promise(r => setTimeout(r, 60)); await rest(); seek(BOOM + 1.1); await rest(); seek(BOOM + 1.8); await rest(); seek(calm ? LIVE - .3 : 0); if (auto && !calm) play(); if (me && W >= 760) me.sharpen(ren, () => new Promise(r => setTimeout(r, 90))).then(() => { api.sharp = true; }, e => console.warn('full detail did not load', e)); });
  return api;
}
