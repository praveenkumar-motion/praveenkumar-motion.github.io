// Moving elements that match the heading of a page. Key = stop number on the timeline.
// at = centre in % of the screen for [wide, narrow, phone], null = not shown there. s = size for the same three. r = tilt in degrees. step = moves like paper stop-motion.
const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296);
function paper(W, H, color, seed) {   // torn paper with grain and folds
  const cv = document.createElement('canvas'), k = 2, w = cv.width = W * k, h = cv.height = H * k, g = cv.getContext('2d'), r = rnd(seed), m = 13;
  const edge = grow => { const q = rnd(seed + 7), p = [], side = (n, f) => { let slow = 0; for (let i = 0; i < n; i++) { slow = (slow + (q() - .5) * m * .5) * .86; p.push(f(i / n, m * (1 - grow) + slow + (q() - .5) * m * .5)); } }, a = Math.round(w / 9), b = Math.round(h / 9);
    side(a, (t, d) => [m + (w - 2 * m) * t, d]); side(b, (t, d) => [w - d, m + (h - 2 * m) * t]); side(a, (t, d) => [w - m - (w - 2 * m) * t, h - d]); side(b, (t, d) => [d, h - m - (h - 2 * m) * t]);
    g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  edge(.5); g.fillStyle = '#fffdf6'; g.fill(); edge(0); g.save(); g.clip(); g.fillStyle = color; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 200; i++) { g.fillStyle = r() < .5 ? `rgb(60 40 10/${r() * .1})` : `rgb(255 255 255/${r() * .2})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
  const l = g.createLinearGradient(w * .5 - 26, 0, w * .5 + 26, 0); l.addColorStop(0, 'rgb(0 0 0/0)'); l.addColorStop(.48, 'rgb(40 25 5/.13)'); l.addColorStop(.52, 'rgb(255 255 255/.4)'); l.addColorStop(1, 'rgb(255 255 255/0)'); g.fillStyle = l; g.fillRect(w * .5 - 26, 0, 52, h); g.restore(); return cv;
}
const BOTTLE = 'M44 10H76V62C76 82 104 92 104 124V226C104 236 98 242 88 242H32C22 242 16 236 16 226V124C16 92 44 82 44 62Z';
const NODES = [[44, 10], [76, 10], [76, 62], [104, 124], [104, 226], [88, 242], [32, 242], [16, 226], [16, 124], [44, 62]];
const graph = c => `<svg viewBox="0 0 220 150" style="--k:${c}"><path class="grid" d="M10 10V140H212M10 97H212M10 54H212M78 10V140M145 10V140"/><path class="curve" d="M10 140C92 140 100 14 212 14"/><path class="arm" d="M10 140H92M212 14H100"/><circle cx="92" cy="140" r="5"/><circle cx="100" cy="14" r="5"/><rect x="5" y="135" width="10" height="10"/><rect x="207" y="9" width="10" height="10"/><circle class="run" r="8"/></svg>`;
const layers = [['Title', '#ff8a9a', 4, 58], ['Robot', '#ffd62e', 22, 62], ['Planes', '#8be9ff', 38, 54], ['Sound', '#7ce38b', 0, 92]];

const WAVE = `<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3"/></svg><p>${Array.from({ length: 22 }, (_, i) => `<i style="--h:${(.25 + .75 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * .7))).toFixed(2)};--d:${(-i * .13).toFixed(2)}s"></i>`).join('')}</p>`;

export const elements = {
  // Vox style editing: newspaper, map, date and marker
  6: { step: true, list: [
    { cls: 'news', html: '<img src="media/el-news.webp" alt="">', at: [[13, 29], [17, 26], [17, 22]], s: [1.05, .92, .46], r: 4 },
    { cls: 'map', paper: [250, 186, '#e9dfc4', 41], html: '<svg viewBox="0 0 250 186"><g class="land"><path d="M20 60C44 34 82 44 96 62S140 92 128 118 74 150 48 134 4 84 20 60Z"/><path d="M34 70C52 52 78 58 88 72S116 94 108 110 72 132 54 120 22 88 34 70Z"/><path d="M160 26C190 16 232 30 230 62S196 96 176 84 138 36 160 26Z"/><path d="M176 40C194 34 214 44 212 60S194 78 182 70 162 46 176 40Z"/><path d="M168 126C190 114 226 124 228 146S196 170 178 164 152 136 168 126Z"/></g><path class="route" d="M62 98C96 40 142 150 196 58"/><g class="pin"><path d="M186 48 206 68M206 48 186 68"/></g><circle class="from" cx="62" cy="98" r="8"/></svg>', at: [[91.500, 76], [79, 81], [84, 60]], s: [1, .95, .44], r: -5 },
    { cls: 'date', paper: [214, 96, '#f4eddb', 19], html: '<b><i></i>1950s</b>', at: [[33, 21], [27, 45.500], null], s: [1.05, .84, .5], r: -6 },
    { cls: 'mark', html: '<svg viewBox="0 0 170 130"><path d="M12 22C44 6 116 14 140 88"/><path d="M112 74 143 96 156 60"/></svg>', at: [[49, 22], [46, 23], null], s: [1, .9, .5], r: 0 },
  ] },
  // Documentary editing style: old stills on film, timecode, a photo and the interview sound
  8: { list: [
    { cls: 'strip', html: `<div>${[1, 2, 3, 4, 1, 2, 3, 4].map(n => `<img src="media/el-sh${n}.webp" alt="">`).join('')}</div>`, at: [[96, 24], [91, 21], [88, 22]], s: [.7, .64, .5], r: 7 },
    { cls: 'rec', html: '<i></i><b>REC</b><span data-tc>00:00:00:00</span>', at: [[30, 15], [24, 14], [31, 13]], s: [1.05, 1, .7], r: 0 },
    { cls: 'photo', html: '<div><img src="media/el-sh4.webp" alt=""></div><b>Bell Labs</b>', at: [[12, 29], [20, 32], [17, 27]], s: [1, .92, .44], r: -6 },
  ] },
  // Illustration + motion graphics: a bottle being drawn with the pen tool, colours, a shape that changes, a motion curve
  9: { list: [
    { cls: 'pen', html: `<svg viewBox="0 0 120 252"><path class="ghost" d="${BOTTLE}"/><path class="ink" pathLength="1" d="${BOTTLE}"/><path class="arm" d="M76 40V84M104 98V150M16 98V150M44 40V84"/>${NODES.map(([x, y], i) => `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" style="--i:${i}"/>`).join('')}<g class="nib"><path d="M0 0 9 26 20 30 32 18 26 8Z"/><path d="M0 0 15 15"/><circle cx="17" cy="17" r="3"/></g></svg>`, at: [[13, 32], [15, 25], [14, 25]], s: [1.1, .98, .5], r: 0 },
    { cls: 'swatch', html: ['#ffd98a', '#8be9ff', '#2f86ff', '#ff8a9a', '#f3ead9'].map((c, i) => `<i style="--c:${c};--i:${i - 2}"></i>`).join(''), at: [[34, 24], [58, 21], null], s: [1, .9, .5], r: 0 },
    { cls: 'morph', html: '<i></i><u></u><u></u><u></u><u></u>', at: [[94.500, 17], [85, 20], [88, 17]], s: [.82, .9, .48], r: 0 },
    { cls: 'graph', html: graph('#ffd98a'), at: [[90, 81], [80, 81], null], s: [.84, .92, .5], r: 0 },
  ] },
  // Motion graphics intro editing: timeline, countdown, easing curve, a bouncing ball
  10: { list: [
    { cls: 'tl', html: `<header>0:00<span>0:01</span><span>0:02</span><span>0:03</span></header>${layers.map(([n, c, x, w]) => `<p><b>${n}</b><span><i style="--c:${c};left:${x}%;width:${w}%"><u></u><u></u></i></span></p>`).join('')}<em></em>`, at: [[17, 24], [26, 19], null], s: [1.05, .95, .62], r: -2 },
    { cls: 'count', html: '<svg viewBox="0 0 160 160"><path class="x" d="M80 4V156M4 80H156"/><circle cx="80" cy="80" r="66"/><circle cx="80" cy="80" r="54"/><circle class="sweep" cx="80" cy="80" r="33" pathLength="1"/></svg><b>3</b><b>2</b><b>1</b>', at: [[41, 27], [63, 17], [88, 15]], s: [1, .9, .5], r: 0 },
    { cls: 'ball', html: '<i></i><s></s>', at: [[93, 24], [89, 22], null], s: [1, .9, .5], r: 0 },
    { cls: 'graph', html: graph('#ff8a9a'), at: [[74, 82], [80, 82], null], s: [.88, .92, .5], r: 0 },
  ] },
  // UGC: what you see on a phone video
  11: { list: [
    { cls: 'acts3', html: ['M12 20S3.500 14.800 3.500 8.900A4.600 4.600 0 0 1 12 6.500 4.600 4.600 0 0 1 20.500 8.900C20.500 14.800 12 20 12 20Z', 'M12 4C7 4 3 7.300 3 11.500c0 2.300 1.200 4.300 3 5.700L5.500 21l4-2.200c.8.200 1.600.2 2.500.2 5 0 9-3.300 9-7.500S17 4 12 4Z', 'M21 4 3 11l7 3 3 7Z'].map((d, i) => `<svg viewBox="0 0 24 24" style="--i:${i}"><path d="${d}"/></svg>`).join(''), at: [[91.500, 45], [94, 42], [92, 34]], s: [1.1, .95, .62], r: 0 },
    { cls: 'say', html: '<b>wait, look</b><b>so easy</b><b>show me more</b>', at: [[33, 25], [27, 22], [24, 16]], s: [1.05, .95, .62], r: -4 },
    { cls: 'live', html: '<i></i>Filming', at: [[12, 18], [48, 14], null], s: [1, .95, .7], r: 3 },
    { cls: 'steps', html: ['Hook', 'Show it', 'Ask'].map((t, i) => `<b style="--i:${i}">${t}</b>`).join(''), at: [[15, 38], [17, 36], null], s: [1, .92, .6], r: 0 },
  ] },
  // Beat sync + velocity edits: sound with cuts on every beat, a speed curve, a beat light. Everything runs on one half-second beat.
  12: { list: [
    { cls: 'beat', html: `<p>${Array.from({ length: 48 }, (_, i) => `<i style="--h:${(i % 8 === 0 ? 1 : .16 + .5 * Math.abs(Math.sin(i * 2.3)) * (1 - (i % 8) / 11)).toFixed(2)}"></i>`).join('')}</p><div>${Array.from({ length: 6 }, (_, i) => `<b style="--i:${i}"></b>`).join('')}</div><em></em>`, at: [[17, 24], [24, 17], null], s: [1, .95, .58], r: -2 },
    { cls: 'speed', html: '<svg viewBox="0 0 250 120"><path class="grid" d="M0 96H250M0 60H250M0 24H250"/><path class="area" d="M0 96C34 96 36 22 58 22S84 96 122 96 150 14 176 14 206 96 250 96V120H0Z"/><path class="curve" d="M0 96C34 96 36 22 58 22S84 96 122 96 150 14 176 14 206 96 250 96"/><circle r="8"/></svg><span>slow</span><span>fast</span><span>slow</span><span>fast</span>', at: [[87, 80], [80, 80], null], s: [.95, .95, .5], r: 0 },
    { cls: 'pump', html: '<s></s><s></s><i></i><b>Beat</b>', at: [[36.500, 40], [69, 17], [89, 14]], s: [.85, 1, .55], r: 0 },
  ] },
  // AI video generating + editing: write a prompt, pick the best picture, cut it into the film
  13: { list: [
    { cls: 'prompt', html: '<p><span>A mouse in a lab, blue light</span></p><b><i></i><u>Generate</u></b>', at: [[14.500, 19], [25, 14], [36, 13]], s: [1, .95, .6], r: -2 },
    { cls: 'pick', html: [0, 1, 2, 3].map(n => `<i style="--n:${n}"></i>`).join('') + '<svg viewBox="0 0 30 30"><path d="M6 16 12 22 24 8"/></svg>', at: [[33.500, 25], [58, 20], [91, 15.500]], s: [1, 1, .5], r: 3 },
    { cls: 'clips', html: `<div>${[0, 3, 1, 2].map((n, i) => `<i style="--n:${n};--i:${i}"></i>`).join('')}</div><em></em>`, at: [[86, 83], [80, 81], null], s: [.95, .92, .5], r: 0 },
  ] },
  // Product launching videos: countdown to launch, the app arriving on a phone, a rocket
  14: { list: [
    { cls: 'rocket', html: '<svg viewBox="0 0 120 200"><g class="puff"><circle cx="42" cy="172" r="15"/><circle cx="78" cy="172" r="15"/><circle cx="60" cy="184" r="17"/></g><path class="fire" d="M46 134C44 158 54 168 60 184C66 168 76 158 74 134Z"/><path class="fin" d="M36 88 12 124V146L40 130ZM84 88 108 124V146L80 130Z"/><path class="hull" d="M60 6C88 34 92 88 80 136H40C28 88 32 34 60 6Z"/><circle class="win" cx="60" cy="66" r="14"/></svg>', at: [[12, 30], [72, 84], [12, 21]], s: [1.1, 1.05, .5], r: 12 },
    { cls: 'notify', html: '<svg viewBox="0 0 40 40"><path d="M10 13H28V22A9 9 0 0 1 19 31 9 9 0 0 1 10 22ZM28 16H31A4 4 0 0 1 31 24H28M15 5V9M22 5V9"/></svg><p><b>Fizz Coffee</b>The app is here</p>', at: [[33, 21], [88, 62], [72, 46]], s: [1.02, .95, .62], r: -3 },
    { cls: 'get', html: '<svg viewBox="0 0 40 40"><path d="M10 13H28V22A9 9 0 0 1 19 31 9 9 0 0 1 10 22ZM28 16H31A4 4 0 0 1 31 24H28M15 5V9M22 5V9"/></svg><p><b>Get</b><b>Open</b><i></i></p>', at: [[90, 80], [88, 26], null], s: [1, .86, .5], r: 3 },
    { cls: 'count mini', html: '<svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="66"/><circle class="sweep" cx="80" cy="80" r="33" pathLength="1"/></svg><b>3</b><b>2</b><b>1</b>', at: [[87, 20], [39, 34], null], s: [.8, .72, .4], r: 0 },
  ] },
  // Faceless video editing style: a person with no face, words that carry the story, clips from the film, a voice
  15: { list: [
    { cls: 'noface', html: '<svg viewBox="0 0 150 180"><path class="hood" d="M8 174C10 132 30 122 38 108C26 44 48 14 75 14S124 44 112 108C120 122 140 132 142 174Z"/><ellipse class="void" cx="75" cy="72" rx="25" ry="35"/><ellipse class="ring" cx="75" cy="72" rx="25" ry="35"/><path class="cor" d="M2 26V2H26M124 2H148V26M148 154V178H124M26 178H2V154"/><path class="scan" d="M6 20H144"/></svg>', at: [[8.500, 28], [13, 25], [13, 21]], s: [1.1, 1.1, .5], r: 0 },
    { cls: 'reel', html: [1, 2, 3, 4].map(n => `<img src="media/el-dis${n}.webp" style="--i:${n}" alt="">`).join(''), at: [[20.500, 28], [37, 25], [82, 17]], s: [1, 1.05, .46], r: 3 },
    { cls: 'words', html: '<b>No face.</b><b>Just <u>words</u></b><b>and <u>motion</u></b>', at: [[36, 15.500], [66, 16], null], s: [.84, 1, .6], r: 0 },
    { cls: 'wave gold', html: WAVE, at: [[90, 84], [80, 84], null], s: [.9, .95, .6], r: 0 },
  ] },
  // Figma + After Effects with illustration: a design frame, its layers as keyframes, a drawing being made
  16: { list: [
    { cls: 'fig', top: 26, html: '<em>Menu screen</em><div><u></u><i></i><i></i><i></i><i></i></div><s></s><s></s><s></s><s></s><svg viewBox="0 0 30 34"><path d="M3 2 27 14 16 18 11 30Z"/></svg><b>You</b>', at: [[10, 30], null, [12, 14]], s: [1, .95, .34], r: 0 },
    { cls: 'keys', html: ['Position', 'Scale', 'Rotation'].map((n, i) => `<p><b>${n}</b><span><u style="left:${[6, 24, 14][i]}%"></u><u style="left:${[52, 66, 84][i]}%"></u></span></p>`).join('') + '<em></em>', at: [[31, 22], null, null], s: [1, .9, .56], r: -2 },
    { cls: 'draw', html: '<svg viewBox="0 0 200 170"><path class="fill" d="M24 84H176C176 126 146 152 100 152S24 126 24 84Z"/><path class="ln" pathLength="1" d="M24 84H176C176 126 146 152 100 152S24 126 24 84Z"/><path class="ln" pathLength="1" d="M52 84C54 58 78 52 88 66C96 44 128 46 128 66C146 60 152 72 150 84"/><path class="ln steam" pathLength="1" d="M78 40C70 30 86 24 78 10M108 36C100 26 116 20 108 6"/></svg>', at: [[91, 78], [86, 78], null], s: [.95, .85, .5], r: 0 },
  ] },
};

export const dress = (e, x) => { e.className = 'el ' + x.cls; e.innerHTML = x.html; if (x.paper) { const [w, h] = x.paper; e.style.cssText = `width:${w}px;height:${h}px`; e.prepend(paper(...x.paper)); } };
