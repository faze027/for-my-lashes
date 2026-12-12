// For My Lashes - props built in code: backpack, €20 note, the CCTV camera head, desk + chair, first-person hand, tie.
const {THREE} = window.G3;
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const std = (color, rough = 0.85, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal, ...extra});
const shadow = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

// ---------------- €20 note (canvas textures, both sides) ----------------
// A €20 in the style of the Europa series: blue, gothic windows on the front, a gothic bridge on the back, the ring of
// stars, a silver hologram stripe, fine guilloche lines, serial number. Drawn here, so it's ours (no photo of money).
let NOTE = null;
function noteSide(back) {
  const W = 1064, H = 576, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  let sd = back ? 91 : 17; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  // paper: blue fading to grey-green, darker at the right
  let gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#c9dbe9'); gr.addColorStop(0.35, '#8fb4d8'); gr.addColorStop(0.7, '#5f8fc4'); gr.addColorStop(1, '#3f6aa6');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // guilloche: interference rosettes and wavy fine lines
  g.lineWidth = 1; for (let k = 0; k < 90; k++) { g.strokeStyle = `rgba(${k % 2 ? '255,255,255' : '30,60,120'},${0.10 + 0.08 * (k % 3)})`; g.beginPath();
    for (let x = 0; x <= W; x += 6) { const y = H * 0.5 + (k - 45) * 6.5 + Math.sin(x * 0.012 + k * 0.4) * 22 + Math.sin(x * 0.031 + k) * 6; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  const ros = (cx, cy, r0, n, col) => { g.strokeStyle = col; for (let k = 0; k < n; k++) { g.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.02) { const r = r0 * (0.7 + 0.3 * Math.cos(a * 9 + k * 0.35)); const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } };
  // the picture: three gothic windows (front) or a gothic bridge (back), in deep blue line-work
  g.save(); g.translate(back ? 560 : 520, 300);
  const ink = 'rgba(18,40,92,.82)', inkL = 'rgba(18,40,92,.35)';
  if (!back) {
    for (const [ox, sc] of [[-150, 0.8], [0, 1], [150, 0.8]]) { g.save(); g.translate(ox, 0); g.scale(sc, sc);
      g.fillStyle = 'rgba(25,55,115,.30)'; g.beginPath(); g.moveTo(-60, 170); g.lineTo(-60, -40); g.quadraticCurveTo(-60, -150, 0, -200); g.quadraticCurveTo(60, -150, 60, -40); g.lineTo(60, 170); g.closePath(); g.fill();
      g.strokeStyle = ink; g.lineWidth = 5; g.stroke();
      g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -200); g.lineTo(0, 170); g.moveTo(-60, 40); g.lineTo(60, 40); g.stroke();
      for (const dx of [-30, 30]) { g.beginPath(); g.moveTo(dx - 26, 40); g.lineTo(dx - 26, -50); g.quadraticCurveTo(dx - 26, -95, dx, -115); g.quadraticCurveTo(dx + 26, -95, dx + 26, -50); g.lineTo(dx + 26, 40); g.stroke(); }
      g.beginPath(); g.arc(0, -140, 22, 0, Math.PI * 2); g.stroke(); for (let a = 0; a < 6; a++) { g.beginPath(); g.arc(Math.cos(a) * 11, -140 + Math.sin(a) * 11, 10, 0, 7); g.stroke(); }
      for (let y = 60; y < 170; y += 14) { g.strokeStyle = inkL; g.beginPath(); g.moveTo(-56, y); g.lineTo(56, y); g.stroke(); }
      g.restore(); }
  } else {
    g.strokeStyle = ink; g.lineWidth = 5; g.fillStyle = 'rgba(25,55,115,.28)';
    g.beginPath(); g.moveTo(-330, 60); for (let k = 0; k < 4; k++) { const x = -330 + k * 165; g.lineTo(x + 20, 60); g.quadraticCurveTo(x + 82, -40, x + 145, 60); } g.lineTo(330, 60); g.lineTo(330, 0); g.lineTo(-330, 0); g.closePath();
    g.fillRect(-330, -30, 660, 30); g.strokeRect(-330, -30, 660, 30);
    g.beginPath(); for (let k = 0; k < 4; k++) { const x = -330 + k * 165; g.moveTo(x + 20, 60); g.quadraticCurveTo(x + 82, -40, x + 145, 60); } g.stroke();
    g.lineWidth = 2; g.strokeStyle = inkL; for (let y = 80; y < 200; y += 10) { g.beginPath(); for (let x = -340; x <= 340; x += 10) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 3); g.stroke(); }
    g.font = 'bold 44px Georgia, serif'; g.fillStyle = 'rgba(18,40,92,.18)'; g.fillText('', 0, 0);
  }
  g.restore();
  ros(back ? 860 : 210, 290, 120, 26, 'rgba(255,255,255,.22)');
  // white watermark field
  const wx = back ? 70 : 860, wg = g.createRadialGradient(wx + 70, 290, 10, wx + 70, 290, 140); wg.addColorStop(0, 'rgba(255,255,255,.85)'); wg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = wg; g.fillRect(wx - 80, 120, 300, 340);
  // ring of 12 stars
  const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  g.fillStyle = '#f2cf3a'; const sx = back ? 950 : 110, sy = 95; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; star(sx + Math.cos(a) * 46, sy + Math.sin(a) * 46, 10); }
  // value numerals and words
  g.fillStyle = '#0f2a66'; g.font = 'bold 150px Georgia, serif'; g.textAlign = back ? 'right' : 'left';
  g.fillText('20', back ? W - 40 : 40, H - 40); g.font = 'bold 86px Georgia, serif'; g.fillText('20', back ? 250 : W - 250, 110);
  g.textAlign = 'left'; g.font = 'italic bold 44px Georgia, serif'; g.fillStyle = 'rgba(15,42,102,.9)';
  if (!back) { g.fillText('EURO', 300, 520); g.font = 'italic 30px Georgia, serif'; g.fillText('EYPΩ  ЕВРО', 450, 518); g.font = '22px Georgia, serif'; g.fillText('BCE ECB EZB EKP EKT', 300, 70); }
  else { g.fillText('EURO', 420, 110); g.font = '30px "Courier New", monospace'; g.fillStyle = '#7a1420'; g.fillText('SA' + String(Math.floor(R() * 1e10)).padStart(10, '0'), 330, 545); }
  if (!back) { g.font = '30px "Courier New", monospace'; g.fillStyle = '#7a1420'; g.fillText('SA' + String(4127730415).padStart(10, '0'), 640, 560); }
  // silver hologram stripe (front) / security thread (back)
  if (!back) { const hg = g.createLinearGradient(760, 0, 830, H); ['#dfe6ee', '#a9c7f0', '#f4d6f0', '#c9f0dc', '#e7edf5', '#b7c7e8', '#f5f1d4'].forEach((col, i, a) => hg.addColorStop(i / (a.length - 1), col));
    g.fillStyle = hg; g.fillRect(770, 0, 58, H); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; for (let y = 20; y < H; y += 60) { g.beginPath(); g.arc(799, y, 16, 0, 7); g.stroke(); g.font = 'bold 16px Georgia'; g.fillStyle = 'rgba(80,90,120,.7)'; g.fillText('20', 789, y + 6); } }
  else { g.fillStyle = 'rgba(30,30,40,.55)'; for (let y = 0; y < H; y += 18) g.fillRect(300, y, 5, 10); }
  // paper grain + soft wear
  const im = g.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (R() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function noteMats() {
  if (NOTE) return NOTE;
  const paper = {roughness: 0.78, sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color('#dfe9f5')};
  NOTE = [new THREE.MeshPhysicalMaterial({map: noteSide(false), ...paper, side: THREE.FrontSide}), new THREE.MeshPhysicalMaterial({map: noteSide(true), ...paper, side: THREE.FrontSide})];
  return NOTE;
}
export function euroNote() {
  // 133 x 72 mm, a little bowed and with a soft fold, like a note that has been in a pocket
  const geo = new THREE.PlaneGeometry(0.133, 0.072, 24, 8), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.0035 * Math.cos(x / 0.133 * Math.PI) + 0.0025 * Math.abs(x) / 0.066 - 0.002 * Math.sin(y / 0.072 * Math.PI) * x / 0.066); }
  geo.computeVertexNormals();
  const [front, back] = noteMats(), g = new THREE.Group();
  const a = new THREE.Mesh(geo, front), b = new THREE.Mesh(geo, back);         // back print on the back faces (texture flipped so it reads right)
  back.side = THREE.BackSide; back.map.wrapS = THREE.RepeatWrapping; back.map.repeat.x = -1; back.map.offset.x = 1;
  g.add(a, b); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g;
}

// ---------------- nylon fabric for the backpack (procedural: weave + ripstop grid, wear) ----------------
let FAB = null;
function fabricMaps() {
  if (FAB) return FAB;
  const N = 512, h = new Float32Array(N * N); let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const tw = Math.sin((x + y) * Math.PI / 4) * 0.35 + Math.sin(x * Math.PI / 2) * 0.15 * (y % 4 < 2) + Math.sin(y * Math.PI / 2) * 0.15 * (y % 4 >= 2);   // fine twill
    const rip = (x % 32 < 2 || y % 32 < 2) ? 0.9 : 0;           // ripstop grid
    h[y * N + x] = tw + rip + (R() - 0.5) * 0.12; }
  const nc = document.createElement('canvas'); nc.width = nc.height = N; const ng = nc.getContext('2d'), ni = ng.createImageData(N, N);
  const ac = document.createElement('canvas'); ac.width = ac.height = N; const ag = ac.getContext('2d'), ai = ag.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, l = h[y * N + (x + N - 1) % N], r = h[y * N + (x + 1) % N], u = h[((y + N - 1) % N) * N + x], d = h[((y + 1) % N) * N + x];
    let dx = (l - r) * 1.2, dy = (u - d) * 1.2, L = Math.hypot(dx, dy, 1); ni.data.set([(dx / L * 0.5 + 0.5) * 255, (dy / L * 0.5 + 0.5) * 255, (1 / L * 0.5 + 0.5) * 255, 255], i * 4);
    const v = 222 + h[i] * 14 + Math.sin(x * 0.02) * Math.sin(y * 0.017) * 8; ai.data.set([v, v, v, 255], i * 4); }
  ng.putImageData(ni, 0, 0); ag.putImageData(ai, 0, 0);
  const nor = new THREE.CanvasTexture(nc), alb = new THREE.CanvasTexture(ac); alb.colorSpace = THREE.SRGBColorSpace;
  for (const t of [nor, alb]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.anisotropy = 8; }
  return (FAB = {nor, alb});
}
function nylon(color, shade) {
  const {nor, alb} = fabricMaps(), c = new THREE.Color(color).multiplyScalar(shade);
  return new THREE.MeshPhysicalMaterial({color: c, map: alb, normalMap: nor, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.8,
    sheen: 0.8, sheenRoughness: 0.45, sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.35), name: 'nylon'});
}

// ---------------- modelled props (glb, built by tools/make_backpack.py and tools/make_hand.py) ----------------
const GLB = {};
const glbURL = n => new URL(`../assets/${n}.glb`, import.meta.url).href;
export async function preload() {                  // call once before the first backpack() / hand()
  const L = new window.G3.GLTFLoader();
  await Promise.all(['backpack', 'hand'].map(async n => { try { GLB[n] = await L.loadAsync(glbURL(n)); } catch (e) { console.warn('[props] no', n, e); } }));
}
export async function loadBackpack(c) { if (!GLB.backpack) await preload(); return backpack(c); }
export async function loadHand() { if (!GLB.hand) await preload(); return hand(); }

// ---------------- backpack ----------------
export function backpack(color = '#c2185b') {
  if (GLB.backpack) {
    const g = new THREE.Group(), o = GLB.backpack.scene.clone(true), base = new THREE.Color(color);
    o.traverse(m => { if (!m.isMesh) return;
      const n = m.material.name;
      if (n === 'Fabric' || n === 'FabricDark') { const uv = m.geometry.attributes.uv; m.material = n === 'Fabric' ? nylon(base, 0.95) : nylon('#2a272d', 1);
        if (!uv) m.material.map = m.material.normalMap = null; }   // two-tone: colour body, black bottom / pocket / trims
      if (n === 'Webbing') m.material.roughness = 0.75;
      if (n === 'Zip') { m.material.roughness = 0.25; m.material.metalness = 1; } });
    g.add(o);
    // little extras: a fluffy pompom charm on the zip (pink, of course) and a woven brand tab
    const charm = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0018, 6, 16), new THREE.MeshStandardMaterial({color: '#d9d9de', metalness: 1, roughness: 0.25}));
    charm.add(ring); const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.022, 3), new THREE.MeshPhysicalMaterial({color: '#ffd1e6', roughness: 1, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color('#ffffff')}));
    const pp = pom.geometry.attributes.position; for (let i = 0; i < pp.count; i++) { const k = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.25; pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k, pp.getZ(i) * k); } pom.geometry.computeVertexNormals();
    pom.position.y = -0.03; charm.add(pom); charm.position.set(0.12, 0.33, 0.07); charm.rotation.z = 0.25; g.add(charm);
    const tab = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.016), new THREE.MeshStandardMaterial({map: (() => { const c = document.createElement('canvas'); c.width = 180; c.height = 64; const x = c.getContext('2d');
      x.fillStyle = '#16171b'; x.fillRect(0, 0, 180, 64); x.fillStyle = '#f4f4f4'; x.font = 'bold 34px Arial'; x.textAlign = 'center'; x.fillText('LASH', 90, 45); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: 0.7}));
    tab.position.set(0, 0.075, 0.137); tab.rotation.x = -0.12; g.add(tab);
    const note = euroNote(); note.position.set(0.035, 0.248, 0.14); note.rotation.set(-0.3, 0, 0.16); g.add(note); g.userData.note = note;   // well out of the pocket
    return shadow(g);
  }
  const g = new THREE.Group(), base = new THREE.Color(color), dark = base.clone().multiplyScalar(0.55);
  const fab = std(base, 0.92), fab2 = std(dark, 0.9), trim = std('#1b1d22', 0.6), zip = std('#c9c9c9', 0.35, 0.8);
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.31, 0.42, 0.17, 4, 0.065), fab); body.position.y = 0.21; g.add(body);
  const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.19, 0.07, 3, 0.03), fab2); pocket.position.set(0, 0.13, 0.095); g.add(pocket);
  const zp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.008, 0.012), zip); zp.position.set(0, 0.215, 0.13); g.add(zp);
  const top = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 16, Math.PI), trim); top.position.set(0, 0.415, -0.01); g.add(top);
  for (const sx of [-0.08, 0.08]) { const s = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.34, 0.02, 2, 0.008), trim); s.position.set(sx, 0.2, -0.095); s.rotation.x = 0.06; g.add(s); }
  const zt = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.005, 6, 24, Math.PI), zip); zt.position.set(0, 0.29, 0.0); zt.rotation.y = Math.PI / 2; zt.scale.set(1, 1, 0.65); g.add(zt);
  const note = euroNote(); note.position.set(0.03, 0.235, 0.105); note.rotation.set(-0.25, 0, 0.12); g.add(note); g.userData.note = note;
  return shadow(g);
}

// ---------------- CCTV camera head ----------------
export function cameraHead() {
  const g = new THREE.Group(), housing = new THREE.Group(); g.add(housing);
  const body = std('#141518', 0.45, 0.35), metal = std('#2b2d31', 0.35, 0.8), white = std('#d8d8d6', 0.5);
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 16), metal); mount.position.y = 0.07; g.add(mount);
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), metal); joint.position.y = 0.15; g.add(joint);
  housing.position.y = 0.2;
  const box = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.17, 0.36, 4, 0.025), body); box.position.z = 0.03; housing.add(box);
  const hood = new THREE.Mesh(new RoundedBoxGeometry(0.235, 0.025, 0.43, 2, 0.01), body); hood.position.set(0, 0.098, 0.065); housing.add(hood);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 32), metal); ring.rotation.x = Math.PI / 2; ring.position.set(0, -0.005, 0.22); housing.add(ring);
  const lensM = new THREE.MeshPhysicalMaterial({color: '#05060a', roughness: 0.05, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03});
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.02, 32), lensM); lens.rotation.x = Math.PI / 2; lens.position.set(0, -0.005, 0.236); housing.add(lens);
  const irisM = new THREE.MeshStandardMaterial({color: '#200', emissive: '#ff1a1a', emissiveIntensity: 0.6, roughness: 0.2});
  const iris = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), irisM); iris.position.set(0, -0.005, 0.2475); housing.add(iris);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const d = new THREE.Mesh(new THREE.CircleGeometry(0.006, 8), new THREE.MeshStandardMaterial({color: '#300', emissive: '#801010', emissiveIntensity: 0.4}));
    d.position.set(Math.cos(a) * 0.043, -0.005 + Math.sin(a) * 0.043, 0.2472); housing.add(d); }
  const ledM = new THREE.MeshStandardMaterial({color: '#200', emissive: '#ff2020', emissiveIntensity: 2});
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), ledM); led.position.set(0.075, 0.05, 0.215); housing.add(led);
  const label = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.03, 0.12), white); label.position.set(0.101, 0.0, -0.02); housing.add(label);
  g.userData = {housing, irisM, ledM};
  return shadow(g);
}

// ---------------- desk + chair ----------------
export function desk(tex) {
  const g = new THREE.Group(), top = std('#b98f63', 0.55, 0, tex ? {map: tex} : {}), leg = std('#3a3d42', 0.4, 0.7);
  const t = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.035, 0.8, 2, 0.01), top); t.position.y = 0.74; g.add(t);
  for (const x of [-0.65, 0.65]) for (const z of [-0.35, 0.35]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), leg); l.position.set(x, 0.36, z); g.add(l); }
  const modesty = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.3, 0.015), leg); modesty.position.set(0, 0.55, 0.36); g.add(modesty);
  return shadow(g);
}
export function chair() {
  const g = new THREE.Group(), seat = std('#2d3138', 0.8), leg = std('#9aa0a6', 0.35, 0.8);
  const s = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.05, 0.44, 2, 0.015), seat); s.position.y = 0.46; g.add(s);
  const b = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.36, 0.035, 2, 0.012), seat); b.position.set(0, 0.74, -0.21); b.rotation.x = -0.1; g.add(b);
  for (const x of [-0.2, 0.2]) for (const z of [-0.19, 0.19]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 8), leg); l.position.set(x, 0.225, z); g.add(l); }
  return shadow(g);
}

// ---------------- first-person hand (your right hand, reaching) ----------------
export function hand(skin = '#c99a7a', sleeve = '#3b2f4a') {
  if (GLB.hand) return realHand(sleeve);
  const g = new THREE.Group(), sk = std(skin, 0.6, 0, {}), sl = std(sleeve, 0.95);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.5, 16), sl); arm.rotation.x = Math.PI / 2; arm.position.z = 0.3; g.add(arm);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.04, 16), std(sleeve, 0.9)); cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.06; g.add(cuff);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.06, 12), sk); wrist.rotation.x = Math.PI / 2; wrist.position.z = 0.02; g.add(wrist);
  const palm = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.028, 0.095, 3, 0.012), sk); palm.position.z = -0.045; g.add(palm);
  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Group(); f.position.set(-0.03 + i * 0.02, 0, -0.092); g.add(f);
    const L = [0.045, 0.052, 0.05, 0.04][i];
    const p1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, L * 0.55, 4, 8), sk); p1.rotation.x = Math.PI / 2; p1.position.z = -L * 0.3; f.add(p1);
    const k = new THREE.Group(); k.position.z = -L * 0.6; f.add(k);
    const p2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0088, L * 0.45, 4, 8), sk); p2.rotation.x = Math.PI / 2; p2.position.z = -L * 0.25; k.add(p2);
    fingers.push({f, k});
  }
  const th = new THREE.Group(); th.position.set(-0.045, -0.004, -0.03); th.rotation.set(0, 0.7, 0.3); g.add(th);
  const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.04, 4, 8), sk); t1.rotation.x = Math.PI / 2; t1.position.z = -0.03; th.add(t1);
  g.userData = {fingers, th, curl(c) { for (const {f, k} of fingers) { f.rotation.x = -0.25 - 0.9 * c; k.rotation.x = -0.3 - 1.1 * c; } th.rotation.y = 0.7 - 0.6 * c; }};
  g.userData.curl(0.15);
  return shadow(g);
}

// realistic hand (CC0 Quaternius body, tools/make_hand.py): re-oriented so the wrist is at the origin, fingers point -Z and the
// back of the hand faces +Y (same frame as the old hand), finger bones curled about the hand's side axis.
function realHand(sleeve) {
  const T = THREE, src = GLB.hand.scene, o = window.G3.SkeletonUtils.clone(src);
  o.updateMatrixWorld(true);
  const bone = n => { let b = null; o.traverse(x => { if (x.isBone && x.name === n) b = x; }); return b; };
  const wp = n => bone(n).getWorldPosition(new T.Vector3());
  const wrist = wp('hand_r'), f = wp('middle_01_r').sub(wrist).normalize(), sd = wp('pinky_01_r').sub(wp('index_01_r')).normalize();
  const Z = f.clone().negate(), X = sd.sub(Z.clone().multiplyScalar(sd.dot(Z))).normalize(), Y = new T.Vector3().crossVectors(Z, X);
  const M = new T.Matrix4().makeBasis(X, Y, Z), q = new T.Quaternion().setFromRotationMatrix(M).invert();
  const inner = new T.Group(); inner.add(o); inner.quaternion.copy(q); inner.position.copy(wrist.clone().applyQuaternion(q).negate());
  const g = new T.Group(); g.add(inner); g.updateMatrixWorld(true);
  o.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.material = m.material.clone(); m.material.roughness = 0.55; } });
  // sleeve over the forearm
  const sl = std(sleeve, 0.95);
  const elbow = g.worldToLocal(wp('lowerarm_r')), d = elbow.clone().normalize(), up = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d);
  const arm = new T.Mesh(new T.CylinderGeometry(0.05, 0.058, 0.5, 20), sl); arm.quaternion.copy(up); arm.position.copy(d).multiplyScalar(0.075 + 0.25); g.add(arm);
  const cuff = new T.Mesh(new T.TorusGeometry(0.05, 0.009, 8, 20), std(sleeve, 0.9)); cuff.quaternion.copy(up).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2));
  cuff.position.copy(d).multiplyScalar(0.075); g.add(cuff);
  // curl: each finger joint turns about the hand's side axis (g's +X), expressed in that bone's parent space
  const joints = [];
  const axisW = new T.Vector3(1, 0, 0).applyQuaternion(g.getWorldQuaternion(new T.Quaternion()));
  for (const fn of ['index', 'middle', 'ring', 'pinky', 'thumb']) for (const k of [1, 2, 3]) {
    const b = bone(`${fn}_0${k}_r`); if (!b) continue;
    const pq = b.parent.getWorldQuaternion(new T.Quaternion()).invert();
    joints.push({b, rest: b.quaternion.clone(), ax: axisW.clone().applyQuaternion(pq).normalize(), thumb: fn === 'thumb', k,
      spread: {index: -0.04, middle: 0, ring: 0.05, pinky: 0.1}[fn] || 0});
  }
  const tmp = new T.Quaternion();
  g.userData = {curl(c) {
    for (const j of joints) {
      const ang = j.thumb ? -(0.15 + 0.5 * c) * (j.k === 1 ? 0.4 : 1) : -[0, 0.2 + 1.0 * c, 0.25 + 1.15 * c, 0.15 + 0.8 * c][j.k] - j.spread * c;
      j.b.quaternion.copy(j.rest).premultiply(tmp.setFromAxisAngle(j.ax, ang));   // turn about the side axis, in the parent's space
    } }};
  g.userData.curl(0.15);
  return shadow(g);
}

// ---------------- suit details for the guard: white shirt V + red tie ----------------
export function tie() {
  const g = new THREE.Group();
  const shirt = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.075, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0, -0.2)])), std('#e9e7e2', 0.7));
  g.add(shirt);
  const s = new THREE.Shape(); s.moveTo(-0.018, 0); s.lineTo(0.018, 0); s.lineTo(0.012, -0.03); s.lineTo(0.034, -0.36); s.lineTo(0, -0.4); s.lineTo(-0.034, -0.36); s.lineTo(-0.012, -0.03); s.closePath();
  const t = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: 0.008, bevelEnabled: false}), std('#8e1622', 0.55)); t.position.z = 0.004; g.add(t);
  return shadow(g);
}
