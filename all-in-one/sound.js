// Sound effects for the film. Real recorded sounds (sound/CREDITS.md). Every cue names the moment its loudest point should land.
const FILES = { whoosh: 'whoosh-short', rush: 'whoosh-cinematic', hit: 'impact-bass-1', drop: 'impact-bass-2', riser: 'riser', pop: 'pop', click: 'click', key: 'key-press', keys: 'typing', ping: 'ping', note: 'notification', shine: 'sparkle', chime: 'chime', cut: 'glitch-1' };
// what each job sounds like, in seconds after it starts
export const JOB = [
  [[.45, 'keys', { g: .55, rate: 1.1 }], [.12, 'key', { g: .5 }], [1.75, 'keys', { g: .45 }]],
  [[.14, 'ping', { g: .22, rate: 1.3 }], [.53, 'click', { g: .95, rate: .62 }], [.535, 'pop', { g: .5, rate: .6 }], [1.2, 'click', { g: .4, rate: 1.4 }]],
  [[.37, 'whoosh', { g: .75, rate: 1.55, pan: .2 }], [.42, 'cut', { g: .34, dur: .3, hp: 900, near: 1 }], [1.9, 'whoosh', { g: .5, rate: 1.55, pan: .2 }], [1.94, 'cut', { g: .22, dur: .3, hp: 900, near: 1 }]],
  [[.1, 'whoosh', { g: .55, rate: .8 }], ...[.16, .26, .4, .54, .68].map((t, i) => [t, 'pop', { g: .42, rate: .85 + i * .17, pan: -.5 + i * .25 }]), [1.55, 'whoosh', { g: .22, rate: 1.2 }]],
  [[.32, 'note', { g: .5 }], ...[.5, .66, .8, .98, 1.7, 2.1, 2.45].map((t, i) => [t, 'pop', { g: .32 - (i > 3 ? .1 : 0), rate: 1.2 + (i % 4) * .14, pan: .1 + (i % 3) * .2 }])]
];
const QUICK = [[[.1, 'key', { g: .75 }], [.2, 'key', { g: .6, rate: 1.2 }]], [[.1, 'click', { g: .9, rate: .7 }]], [[.1, 'cut', { g: .3, dur: .2, hp: 900, near: 1 }]], [[.1, 'pop', { g: .6 }], [.19, 'pop', { g: .5, rate: 1.3 }]], [[.1, 'note', { g: .6 }]]];

export function filmCues(p) {
  const c = [[.16, 'whoosh', { g: .3, rate: .8 }], [.42, 'shine', { g: .3 }], [p.T1 - .02, 'whoosh', { g: .55, rate: .9 }]], add = (t, list, k = 1, end = 9) => list.forEach(([a, n, o]) => { if (a < end) c.push([t + a, n, { ...o, g: o.g * k }]); });
  for (let i = 0; i < 5; i++) { const t = p.T1 + i * p.BEAT; c.push([t + .03, 'hit', { g: .5, dur: .55, rate: 1 + i * .05 }]); if (i) c.push([t - .02, 'whoosh', { g: .6, rate: 1 + i * .06, pan: i % 2 ? .3 : -.3 }]); add(t, JOB[i], 1, p.BEAT - .1); }
  c.push([p.LINE, 'whoosh', { g: .6, rate: .85 }], [p.LINE + .1, 'drop', { g: .55, dur: 1.2 }]); for (let i = 0; i < 4; i++) c.push([p.LINE + .2 + i * .07, 'pop', { g: .22, rate: .7 + i * .1, pan: .6 - i * .35 }]);
  c.push([p.HUSH - .03, 'riser', { g: .62, end: p.HUSH + .06 }], [p.HUSH - .55, 'rush', { g: .5, end: p.HUSH + .06 }]); // builds, then everything stops
  c.push([p.BOOM + .02, 'hit', { g: .8, dur: 1.3, fade: .9 }], [p.BOOM + .02, 'drop', { g: .5, rate: .8, dur: 1.7, fade: 1.3 }], [p.BOOM + .12, 'whoosh', { g: .6, rate: .6 }], [p.BOOM + .35, 'shine', { g: .3, rate: .9 }]);
  c.push([p.BOOM + 1.0, 'rush', { g: .3, rate: 1.7 }], [p.BOOM + 1.38, 'chime', { g: .45 }]); // the light goes up over him
  c.push([p.BOOM + 2.02, 'whoosh', { g: .6, rate: .95 }], [p.BOOM + 2.2, 'shine', { g: .25, rate: 1.1 }], [p.BOOM + 3.4, 'hit', { g: .3, dur: .3, rate: .9 }]); // he jumps, he lands
  for (let j = 0; j < 5; j++) { const t = p.FLICK + j * p.STEP; c.push([t + .02, 'whoosh', { g: .5, rate: 1.3 + j * .08, pan: j % 2 ? .35 : -.35 }], [t + .03, 'hit', { g: .34, dur: .3, rate: 1.2 }]); add(t, QUICK[j]); }
  c.push([p.NAME + .03, 'whoosh', { g: .7, rate: .8 }], [p.NAME + .2, 'drop', { g: .65, dur: 1.4, fade: 1.1 }], [p.NAME + .25, 'hit', { g: .35, dur: .8, fade: .6 }], [p.NAME + .4, 'shine', { g: .4 }]); for (let i = 0; i < 5; i++) c.push([p.NAME + .5 + i * .07, 'pop', { g: .2, rate: 1 + i * .12, pan: -.6 + i * .3 }]);
  return c;
}

export function makeSound(plan) {
  const cues = filmCues(plan); let ctx, out, bank = null, on = false, live = new Set();
  const decode = async c => { const b = {}; await Promise.all(Object.entries(FILES).map(async ([k, f]) => { const buf = await c.decodeAudioData(await (await fetch(new URL(`./sound/${f}.mp3`, import.meta.url))).arrayBuffer()); let m = 0, at = 0, d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > m) { m = v; at = i; } } let first = 0; while (first < d.length && Math.abs(d[first]) < m * .25) first++; b[k] = { buf, gain: 1 / (m || 1), peak: (k === 'riser' || k === 'rush' ? at : first) / buf.sampleRate }; })); return b; };
  const finish = c => { const g = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = .62; k.threshold.value = -10; k.ratio.value = 6; k.attack.value = .003; k.release.value = .18; const v = c.createGain(); v.gain.value = .85; g.connect(k); k.connect(v); v.connect(c.destination); return g; };
  function fire(c, dest, b, name, o, when, late) { // `when` = clock time of the start, `late` = how much of it is already gone
    const s = b[name], n = c.createBufferSource(), g = c.createGain(), r = o.rate || 1, lead = o.near ? Math.max(0, s.peak - .02) : 0, off = lead + late * r; if (off >= s.buf.duration) return null; n.buffer = s.buf; n.playbackRate.value = r; const v = o.g * s.gain; g.gain.setValueAtTime(v, when); let end = o.dur ? when + (o.near ? 0 : s.peak / r) + o.dur : 0; if (o.stop !== undefined) end = o.stop; if (end) { g.gain.setValueAtTime(v, Math.max(when, end - (o.fade || .07))); g.gain.linearRampToValueAtTime(0, end); }
    let x = n; if (o.hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; x.connect(f); x = f; } x.connect(g); x = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = o.pan; x.connect(p); x = p; } x.connect(dest); n.start(when, off); if (end) n.stop(end + .02); return n; }
  const startOf = (b, t, name, o) => t - (o.near ? .02 : b[name].peak / (o.rate || 1));
  const go = (list, a, b, base = 0) => { for (const [t, name, o] of list) { const s = startOf(bank, t, name, o); if ((s >= a && s < b) || (a <= 0 && s < 0 && t >= 0 && b > 0)) { const now = ctx.currentTime, n = fire(ctx, out, bank, name, o.end ? { ...o, stop: now + (o.end - b) } : o, now, Math.max(0, b - s)); if (n) { live.add(n); n.onended = () => live.delete(n); } } } };
  return {
    get on() { return on; }, get ready() { return !!bank; },
    async start() { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume(); out ||= finish(ctx); bank ||= await decode(ctx); on = true; }, stop() { on = false; this.hush(); }, hush() { live.forEach(n => { try { n.stop(); } catch (e) { } }); live.clear(); },
    film(a, b) { if (on && bank) go(cues, a, b); }, job(j, a, b) { if (on && bank) { if (a <= 0) go([[.02, 'whoosh', { g: .3, rate: 1.1 }]], a, b); go(JOB[j], a, b); } },
    async mix(sec, rate = 24000) { const c = new OfflineAudioContext(2, sec * rate, rate), o = finish(c), b = await decode(c); for (const [t, name, x] of cues) { const s = startOf(b, t, name, x); fire(c, o, b, name, x.end ? { ...x, stop: x.end } : x, Math.max(0, s), Math.max(0, -s)); } return c.startRendering(); } // the whole film as one sound, for checks
  };
}
