// Pictures and videos for the 3D scenes. If the internet drops, they try again by themselves; until they arrive you see a soft grey, never black.
import * as THREE from 'three';
const waits = [400, 1000, 2000, 4000, 8000], wait = n => waits[Math.min(n, waits.length - 1)];
let grey; const soft = () => { if (grey) return grey; grey = document.createElement('canvas'); grey.width = grey.height = 64; const g = grey.getContext('2d'), G = g.createLinearGradient(0, 0, 64, 64); G.addColorStop(0, '#5b5d66'); G.addColorStop(.5, '#3b3d45'); G.addColorStop(1, '#4b4d56'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); return grey; };
export let pending = 0; // pictures still on their way
export function picture(url, more = {}, ready) {
  const t = Object.assign(new THREE.Texture(soft()), { colorSpace: THREE.SRGBColorSpace }, more); t.needsUpdate = true; pending++;
  const go = n => { const im = new Image(); im.onload = () => { pending--; t.dispose(); t.image = im; ready?.(t); t.needsUpdate = true; }; im.onerror = () => setTimeout(go, wait(n), n + 1); im.src = url; }; go(0); return t;
}
// v: a video that is not on the page. lost() runs when it breaks, so the still picture can come back while it loads again.
export function keepTrying(v, lost) {
  let n = 0, timer = 0, stuck = 0, at = -1;
  const again = () => { if (timer) return; lost(); timer = setTimeout(() => { timer = 0; v.load(); }, wait(n++)); };
  v.addEventListener('error', again); v.addEventListener('playing', () => { n = 0; });
  setInterval(() => { if (v.paused || timer || document.hidden) { stuck = 0; return; } if (v.currentTime !== at) { at = v.currentTime; stuck = 0; } else if (++stuck > 7) { stuck = 0; again(); } }, 2000); // no movement for 16 seconds: start again
}
