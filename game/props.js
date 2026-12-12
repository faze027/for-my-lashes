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
      if (n === 'Fabric' || n === 'FabricDark') { m.material = m.material.clone(); m.material.color.copy(base).multiplyScalar(n === 'Fabric' ? 1 : 0.5); } });
    g.add(o);
    const note = euroNote(); note.position.set(0.035, 0.232, 0.135); note.rotation.set(-0.35, 0, 0.14); g.add(note); g.userData.note = note;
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
