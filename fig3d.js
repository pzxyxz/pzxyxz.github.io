/* =========================================================================
   fig3d.js — the divers as real 3D figures (Three.js).

   divers.js still works out every joint in 2D (the choreography, the
   hair physics, the water). When this module is ready, Fig.paint() hands
   each figure here: the joints become lit 3D volumes (capsule limbs, a
   round head, a glossy swinging ponytail or bun, a swimsuit), rendered on
   one small offscreen WebGL canvas and dropped into the SVG as an <image>.
   So the SVG rotations and water clip-paths keep working unchanged.
   Original characters: two friends, one in red, one in blue.
   ========================================================================= */
import * as THREE from "./assets/vendor/three.module.min.js";

const LOOKS = {
  long: { skin: "#b9754a", hair: "#2a1c1a", suit: "#d0442e", trim: "#f6e6c8", cheek: "#e07a62" },
  bun:  { skin: "#c88a5a", hair: "#2e1f16", suit: "#2f8fd0", trim: "#f6e6c8", cheek: "#e48a6e" }
};

let R, scene, cam, ok = false;
try {
  const cv = document.createElement("canvas");
  R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1);
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.15;
  R.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 1000);
  cam.position.set(0, 0, 400);
  // warm sunset key from the upper left and front, a cool sky rim from behind, soft fill from below (the water)
  const key = new THREE.DirectionalLight("#ffe0bc", 2.4); key.position.set(-.6, .9, .8); scene.add(key);
  const rim = new THREE.DirectionalLight("#8fe4ff", 2.2); rim.position.set(.8, .4, -.9); scene.add(rim);
  scene.add(new THREE.HemisphereLight("#c4d6ff", "#3a5a8a", .9));
  ok = true;
} catch (e) { ok = false; }

const mats = {};
function mat(kind, color) {
  const k = kind + color;
  if (mats[k]) return mats[k];
  const c = new THREE.Color(color);
  const m = kind === "skin" ? new THREE.MeshPhysicalMaterial({ color: c, roughness: .55, sheen: .6, sheenColor: new THREE.Color("#ffb08a"), sheenRoughness: .5, clearcoat: .15 })
          : kind === "hair" ? new THREE.MeshPhysicalMaterial({ color: c, roughness: .45, clearcoat: .5, clearcoatRoughness: .35, sheen: 1, sheenColor: new THREE.Color("#8a6a5a"), sheenRoughness: .4 })
          : kind === "suit" ? new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, clearcoat: 1, clearcoatRoughness: .1 })
          : kind === "eye"  ? new THREE.MeshPhysicalMaterial({ color: c, roughness: .05, clearcoat: 1 })
          : kind === "glow" ? new THREE.MeshBasicMaterial({ color: c })
          : new THREE.MeshPhysicalMaterial({ color: c, roughness: .6, transparent: true, opacity: .45 });
  return (mats[k] = m);
}

// pooled meshes so nothing is allocated per frame
const SPH = new THREE.SphereGeometry(1, 28, 20);
const cyls = {};
const cyl = q => cyls[q] || (cyls[q] = new THREE.CylinderGeometry(q / 20, 1, 1, 24, 1, true));
const pool = [];
let used = 0;
function mesh(geo, m) {
  let o = pool[used];
  if (!o) { o = new THREE.Mesh(geo, m); pool.push(o); scene.add(o); }
  o.geometry = geo; o.material = m; o.visible = true; o.quaternion.identity(); o.rotation.set(0, 0, 0);
  used++;
  return o;
}
const V = (p, z = 0) => new THREE.Vector3(p.x, -p.y, z);
const Y = new THREE.Vector3(0, 1, 0);
function ball(p, r, m, sx = 1, sy = 1, sz = 1) { const o = mesh(SPH, m); o.position.copy(p); o.scale.set(r * sx, r * sy, r * sz); return o; }
// a tapered capsule from a (radius ra) to b (radius rb)
function limb(a, b, ra, rb, m) {
  ball(a, ra, m); ball(b, rb, m);
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  if (L < 1e-4) return;
  const q = Math.max(1, Math.min(40, Math.round(rb / ra * 20)));
  const o = mesh(cyl(q), m);
  o.position.copy(a).addScaledVector(d, .5);
  o.quaternion.setFromUnitVectors(Y, d.normalize());
  o.scale.set(ra, L, ra);
}

function build(j, o) {
  used = 0;
  const h = j.h, d = j.d, C = LOOKS[o.hair === "bun" ? "bun" : "long"];
  const skin = mat("skin", C.skin), skinFar = mat("skin", new THREE.Color(C.skin).multiplyScalar(.82).getStyle());
  const hair = mat("hair", C.hair), suit = mat("suit", C.suit);
  const zN = h * .055, zF = -h * .055;                 // near and far side of the body
  // far arm and leg first (they sit behind)
  const legs = (k, f, t, z, m) => {
    const hip = V(j.hip, z * .8), K = V(k, z), F = V(f, z), cf = K.clone().lerp(F, .35);
    limb(hip, K, h * .068, h * .046, m); limb(K, cf, h * .046, h * .05, m); limb(cf, F, h * .05, h * .023, m);
    if (t) limb(F, V(t, z), h * .026, h * .016, m);
  };
  const arms = (e, w, n, z, m) => {
    const S = V(j.sh, z * .9), E = V(e, z * 1.1), W = V(w, z * 1.2);
    limb(S, E, h * .033, h * .027, m); limb(E, W, h * .027, h * .019, m);
    if (n) limb(W, V(n, z * 1.2), h * .021, h * .015, m);
  };
  legs(j.k2, j.f2, j.t2, zF, skinFar); arms(j.e2, j.w2, j.n2, zF, skinFar);
  legs(j.k1, j.f1, j.t1, zN, skin); arms(j.e1, j.w1, j.n1, zN, skin);

  // torso: pelvis, belly and ribcage volumes along the bent spine, with a swimsuit over chest and hips
  const W = j.waist || { x: (j.hip.x + j.sh.x) / 2, y: (j.hip.y + j.sh.y) / 2 };
  const hipV = V(j.hip), waV = V(W), shV = V(j.sh);
  const up = new THREE.Vector3().subVectors(shV, waV).normalize();
  const chest = waV.clone().lerp(shV, .3);
  limb(hipV, waV, h * .075, h * .056, skin);
  limb(waV, shV, h * .056, h * .062, skin);
  ball(shV, h * .06, skin, 1.3, .8, 1.25);                          // shoulders, wide
  const top = mesh(SPH, suit); top.position.copy(chest); top.quaternion.setFromUnitVectors(Y, up); top.scale.set(h * .072, h * .062, h * .075);
  const bot = mesh(SPH, suit); bot.position.copy(hipV).addScaledVector(up, h * .01); bot.quaternion.setFromUnitVectors(Y, new THREE.Vector3().subVectors(waV, hipV).normalize()); bot.scale.set(h * .088, h * .06, h * .086);
  // a cream trim line at the top of the suit
  const trim = mesh(SPH, mat("suit", C.trim)); trim.position.copy(chest).addScaledVector(up, h * .045); trim.quaternion.copy(top.quaternion); trim.scale.set(h * .066, h * .009, h * .067);

  // neck and head
  const nk = V(j.neck), hdir = new THREE.Vector3().subVectors(V(j.head), nk).normalize();
  const r = j.hr * 1.02, hd = V(j.head).addScaledVector(hdir, -j.hr * .42);
  limb(shV, hd.clone().addScaledVector(hdir, -r * .5), h * .036, h * .032, skin);
  const fwd = new THREE.Vector3(hdir.y * d, -hdir.x * d, 0).normalize();     // the way she faces
  // the face is turned three quarters toward us, so features sit on the front-and-near side of the head
  const face = (a, u, zf) => hd.clone().addScaledVector(fwd, r * a).addScaledVector(hdir, r * u).setZ(hd.z + r * zf);
  ball(hd, r, skin, 1, 1.02, 1);
  ball(face(.78, -.32, .1), r * .34, skin, 1, .85, 1);               // cheek and jaw, rounder in front
  ball(face(.98, -.02, .22), r * .12, skin);                         // nose
  // hair cap: covers the crown and back, leaves the face clear
  ball(hd.clone().addScaledVector(fwd, -r * .3).addScaledVector(hdir, r * .14).setZ(hd.z - r * .12), r * .96, hair, 1, 1, .95);
  ball(hd.clone().addScaledVector(hdir, r * .32).addScaledVector(fwd, -r * .05).setZ(hd.z + r * .02), r * .9, hair, 1.04, .78, 1.02);   // crown, down to the hairline
  ball(face(.5, .5, .42), r * .36, hair, 1.1, .5, .9);              // fringe sweeping over the forehead              // fringe sweeping over the forehead
  // eyes: the near one big and bright, the far one smaller near the profile edge
  ball(face(.62, .1, .74), r * .16, mat("eye", "#1a0e08"), .8, 1, .6);
  ball(face(.6, .18, .86), r * .05, mat("glow", "#ffffff"));
  ball(face(.9, .1, .3), r * .11, mat("eye", "#1a0e08"), .7, 1, .6);
  ball(face(.48, -.3, .76), r * .16, mat("cheek", C.cheek), 1, .7, .4);
  const brow = face(.62, .4, .78); limb(brow.clone().addScaledVector(fwd, -r * .18), brow.clone().addScaledVector(fwd, r * .14), r * .035, r * .03, hair);
  const mo = face(.78, -.42, .5); limb(mo.clone().addScaledVector(fwd, -r * .12), mo.clone().addScaledVector(fwd, r * .1).addScaledVector(hdir, r * .05), r * .035, r * .03, mat("eye", "#6a2418"));

  // hair from the physics chain: a smooth run of overlapping beads, thick at the root and thin at the tip
  const pts = o.hairPts;
  if (pts && pts.length > 2) {
    const n = pts.length, w0 = r * (o.hair === "bun" ? .38 : .62), w1 = r * (o.hair === "bun" ? .14 : .22);
    const P = [];
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < 3; s++) {
      const a = pts[i], b = pts[i + 1], u = s / 3;
      P.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
    }
    P.push(pts[n - 1]);
    for (let i = 0; i < P.length - 1; i++) {
      const u = i / (P.length - 1), w = w0 + (w1 - w0) * u, w2 = w0 + (w1 - w0) * (i + 1) / (P.length - 1);
      limb(V(P[i], -r * .3), V(P[i + 1], -r * .3), w, w2, hair);
    }
    if (o.hair === "bun") ball(V(pts[0], -r * .2), r * .42, hair);
  }
  for (let i = used; i < pool.length; i++) pool[i].visible = false;
}

let px = 0;
function paint(j, o = {}) {
  // a square around the figure (and its hair), in SVG units
  const ps = [j.hip, j.neck, j.head, j.k1, j.f1, j.t1, j.k2, j.f2, j.t2, j.e1, j.w1, j.n1, j.e2, j.w2, j.n2].concat(o.hairPts || []).filter(Boolean);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of ps) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const pad = j.h * .14, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, side = Math.max(x1 - x0, y1 - y0) + pad * 2;
  // pixels: enough for the size it shows at on this screen (the SVG is scaled with the page)
  const svg = document.querySelector("svg.cave.dive"), m = svg && svg.getScreenCTM && svg.getScreenCTM();
  const want = Math.max(64, Math.min(360, Math.ceil(side * (m ? Math.hypot(m.a, m.b) : 1) * (window.devicePixelRatio || 1) * 1.5 / 16) * 16));
  if (want !== px) { px = want; R.setSize(px, px, false); }
  cam.left = cx - side / 2; cam.right = cx + side / 2; cam.top = -cy + side / 2; cam.bottom = -cy - side / 2; cam.updateProjectionMatrix();
  build(j, o);
  R.render(scene, cam);
  const url = R.domElement.toDataURL("image/png");
  const f = v => Math.round(v * 100) / 100;
  return `<image class="fig fig-3d" href="${url}" x="${f(cx - side / 2)}" y="${f(cy - side / 2)}" width="${f(side)}" height="${f(side)}" opacity="${f(o.op ?? 1)}"/>`;
}

window.Fig3D = ok ? { paint, scale: 1, ready: true } : { ready: false };
document.dispatchEvent(new Event("fig3d:ready"));
