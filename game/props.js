// For My Lashes - props built in code: backpack, €20 note, the CCTV camera head, desk + chair, first-person hand, tie.
const {THREE} = window.G3;
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const std = (color, rough = 0.85, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal, ...extra});
const shadow = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

// ---------------- €20 note (canvas texture) ----------------
let NOTE_TEX = null;
function noteTex() {
  if (NOTE_TEX) return NOTE_TEX;
  const c = document.createElement('canvas'); c.width = 512; c.height = 272; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 272); gr.addColorStop(0, '#5b8fc9'); gr.addColorStop(0.55, '#9cc2e6'); gr.addColorStop(1, '#4f79b8');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 272);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(150, 136, 20 + i * 9, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = 'rgba(20,40,90,.85)'; g.font = 'bold 120px Georgia, serif'; g.fillText('20', 300, 150);
  g.font = 'bold 34px Georgia, serif'; g.fillText('EURO', 318, 200); g.fillText('€', 40, 70);
  g.fillStyle = '#f2d24b'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(150 + Math.cos(a) * 60, 136 + Math.sin(a) * 60, 6, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(250, 0, 14, 272);
  NOTE_TEX = new THREE.CanvasTexture(c); NOTE_TEX.colorSpace = THREE.SRGBColorSpace; NOTE_TEX.anisotropy = 4;
  return NOTE_TEX;
}
export function euroNote() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.133, 0.072), new THREE.MeshStandardMaterial({map: noteTex(), roughness: 0.7, side: THREE.DoubleSide}));
  m.castShadow = true; return m;
}

// ---------------- backpack ----------------
export function backpack(color = '#c2185b') {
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

// ---------------- suit details for the guard: white shirt V + red tie ----------------
export function tie() {
  const g = new THREE.Group();
  const shirt = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.075, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0, -0.2)])), std('#e9e7e2', 0.7));
  g.add(shirt);
  const s = new THREE.Shape(); s.moveTo(-0.018, 0); s.lineTo(0.018, 0); s.lineTo(0.012, -0.03); s.lineTo(0.034, -0.36); s.lineTo(0, -0.4); s.lineTo(-0.034, -0.36); s.lineTo(-0.012, -0.03); s.closePath();
  const t = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: 0.008, bevelEnabled: false}), std('#8e1622', 0.55)); t.position.z = 0.004; g.add(t);
  return shadow(g);
}
