import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const canvas = document.getElementById('scene');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { canvas.remove(); }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const root = new THREE.Group();
  scene.add(root);

  // Sphère principale qui "respire"
  const geo = new THREE.SphereGeometry(1.5, 128, 128);
  const base = geo.attributes.position.array.slice();
  const blob = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    color: 0x4f66a0, metalness: 0.35, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06,
    iridescence: 0.35, iridescenceIOR: 1.3
  }));
  root.add(blob);

  // Anneau
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.018, 16, 200),
    new THREE.MeshPhysicalMaterial({ color: 0xe6e8ee, metalness: 1, roughness: 0.2 }));
  ring.rotation.set(Math.PI / 2.25, 0.25, 0);
  root.add(ring);

  // Satellites chromés
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12 });
  const sats = [[0.34, 2.0, 1.3, 0.6], [0.14, -2.1, -1.1, 0.9], [0.09, 1.6, -1.7, -0.4]].map(([r, x, y, z]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 48), chrome);
    m.position.set(x, y, z); m.userData.base = m.position.clone(); root.add(m); return m;
  });

  // Particules
  const pts = new Float32Array(600 * 3);
  for (let i = 0; i < pts.length; i += 3) {
    const r = 3 + Math.random() * 4, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
    pts[i] = r * Math.sin(p) * Math.cos(t); pts[i + 1] = r * Math.sin(p) * Math.sin(t); pts[i + 2] = r * Math.cos(p) - 2;
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x9aabc9, size: 0.018, transparent: true, opacity: 0.7 }));
  scene.add(dust);

  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9aabd8, 2.6); rim.position.set(-5, -2, -3); scene.add(rim);

  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const wide = w > 1000;
    root.position.set(wide ? 2.3 : 0, wide ? 0.1 : 1.75, 0);
    root.userData.s = wide ? 1 : 0.5;
  }
  addEventListener('resize', layout); layout();

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; });

  let introStart = null;
  const startIntro = () => { if (introStart === null) introStart = performance.now(); };
  addEventListener('intro', startIntro);
  setTimeout(startIntro, 3500);
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);

  function deform(t) {
    const a = geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i], y = base[i + 1], z = base[i + 2];
      const n = Math.sin(x * 1.3 + t * 0.8) * Math.sin(y * 1.5 + t * 0.6) * Math.sin(z * 1.2 + t * 0.9);
      const k = 1 + n * 0.055;
      a[i] = x * k; a[i + 1] = y * k; a[i + 2] = z * k;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const still = reduce.matches;
    const t = still ? 0 : now / 1000;
    const p = introStart === null ? 0 : still ? 1 : Math.min(1, (now - introStart) / 1800);
    const e = easeOut(p);
    const s = (root.userData.s || 1) * (0.001 + e * 0.999);
    root.scale.setScalar(s);
    camera.position.z = 9 + (1 - e) * 4;
    root.rotation.y = (1 - e) * -1.2 + t * 0.12;
    if (!still) {
      deform(t);
      mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
      root.rotation.x = mouse.y * 0.35;
      root.position.x += ((canvas.clientWidth > 1000 ? 2.3 : 0) + mouse.x * 0.4 - root.position.x) * 0.05;
      ring.rotation.z = t * 0.25;
      sats.forEach((m, i) => { m.position.y = m.userData.base.y + Math.sin(t * 1.2 + i * 2) * 0.15; });
      dust.rotation.y = t * 0.02;
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
