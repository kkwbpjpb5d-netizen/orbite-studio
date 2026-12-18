import * as THREE from './vendor/three.module.min.js';

/* Globe de cartes "métiers" : les cartes arrivent en tourbillon, forment un monde,
   réagissent à la souris, puis s'ouvrent en tunnel quand on fait défiler la page.
   Pour mettre de vraies photos : déposer assets/metiers/1.jpg … 12.jpg (même ordre que METIERS). */

const canvas = document.getElementById('scene');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { canvas.remove(); }

const ACCENT = '#7F97CF';
const METIERS = [
  ['Climatisation', 'M12 2v20M4.9 6.5l14.2 11M4.9 17.5l14.2-11M9 3l3 3 3-3M9 21l3-3 3 3'],
  ['Plomberie', 'M4 7h7v4h6a3 3 0 0 1 3 3v6h-4v-5H11v1H4zM4 5v4M14 20h8'],
  ['Électricité', 'M13 2L4 14h7l-1 8 9-12h-7z'],
  ['Chauffage', 'M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z'],
  ['Alarme & vidéo', 'M3 8l12-4 2 6-12 4zM7 13l1 3h3M17 7l4-1M6 20h6v-4'],
  ['Chantier', 'M3 20h18M5 20V10l7-6 7 6v10M9 20v-6h6v6'],
  ['Planning', 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4M8 13h3M13 13h3M8 16h3'],
  ['Bons signés', 'M6 3h9l4 4v14H6zM14 3v5h5M8 17c2-3 3 1 5-1s2 1 4 0'],
  ['Photos chantier', 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z'],
  ['Tickets SAV', 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM10 7v10'],
  ['Facturation', 'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4'],
  ['Techniciens', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6M8 6h8']
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawCard(c, i, photo) {
  const [label, path] = METIERS[i];
  const ctx = c.getContext('2d'), W = c.width, H = c.height;
  ctx.clearRect(0, 0, W, H);
  ctx.save(); roundRect(ctx, 4, 4, W - 8, H - 8, 36); ctx.clip();
  if (photo) {
    const s = Math.max(W / photo.width, H / photo.height);
    ctx.drawImage(photo, (W - photo.width * s) / 2, (H - photo.height * s) / 2, photo.width * s, photo.height * s);
    const g = ctx.createLinearGradient(0, H * 0.4, 0, H); g.addColorStop(0, 'rgba(10,10,11,0)'); g.addColorStop(1, 'rgba(10,10,11,.85)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, i % 3 === 0 ? '#26304A' : '#1B1F2B'); g.addColorStop(1, '#0E0F14');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.38, 10, W * 0.5, H * 0.38, W * 0.55);
    glow.addColorStop(0, 'rgba(127,151,207,.35)'); glow.addColorStop(1, 'rgba(127,151,207,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W * 0.5 - 96, H * 0.38 - 96); ctx.scale(8, 8);
    ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(path)); ctx.restore();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(154,171,201,.45)'; ctx.lineWidth = 3; roundRect(ctx, 5, 5, W - 10, H - 10, 35); ctx.stroke();
  ctx.fillStyle = '#F2F2F0'; ctx.font = '500 40px "Space Grotesk", sans-serif'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, 36, H - 52);
  ctx.fillStyle = ACCENT; ctx.font = '500 22px Inter, sans-serif';
  ctx.fillText(String(i + 1).padStart(2, '0'), 36, 64);
}

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0a0a0b, 8.5, 15);
  const camera = new THREE.PerspectiveCamera(38, 1, 2.2, 100);
  camera.position.set(0, 0, 10);

  const world = new THREE.Group(); scene.add(world);
  const globe = new THREE.Group(); world.add(globe);

  // Textures (une par métier, partagées)
  const mats = METIERS.map((_, i) => {
    const c = document.createElement('canvas'); c.width = 400; c.height = 500;
    drawCard(c, i, null);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide });
    m.userData = { c, tex, i };
    return m;
  });
  const redraw = () => mats.forEach((m) => { drawCard(m.userData.c, m.userData.i, m.userData.photo); m.userData.tex.needsUpdate = true; });
  if (document.fonts) document.fonts.ready.then(redraw);
  if ((window.SITE_CONFIG || {}).photosMetiers) mats.forEach((m) => {
    const img = new Image();
    img.onload = () => { m.userData.photo = img; drawCard(m.userData.c, m.userData.i, img); m.userData.tex.needsUpdate = true; };
    img.src = 'assets/metiers/' + (m.userData.i + 1) + '.jpg';
  });

  // Cartes réparties sur une sphère (Fibonacci)
  const small = innerWidth < 700;
  const N = small ? 54 : 96, R = 3, golden = Math.PI * (3 - Math.sqrt(5));
  const geo = new THREE.PlaneGeometry(0.62, 0.775);
  const cards = [];
  const tmp = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
    const dir = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r);
    const mesh = new THREE.Mesh(geo, mats[i % mats.length]);
    tmp.position.copy(dir).multiplyScalar(R); tmp.lookAt(dir.clone().multiplyScalar(R * 2));
    const endQ = tmp.quaternion.clone();
    const a = Math.random() * Math.PI * 2, d = 14 + Math.random() * 10;
    const start = new THREE.Vector3(Math.cos(a) * d, (Math.random() - 0.5) * 12, Math.sin(a) * d - 4);
    const startQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
    mesh.userData = { dir, start, startQ, endQ, delay: (i / N) * 0.9 + Math.random() * 0.2, s: 1, ts: 1, wob: Math.random() * 6 };
    mesh.position.copy(start); mesh.quaternion.copy(startQ);
    globe.add(mesh); cards.push(mesh);
  }

  // Coeur lumineux + poussière
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  const gx = gc.getContext('2d'), rg = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, 'rgba(180,196,235,.9)'); rg.addColorStop(0.25, 'rgba(127,151,207,.35)'); rg.addColorStop(1, 'rgba(127,151,207,0)');
  gx.fillStyle = rg; gx.fillRect(0, 0, 256, 256);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  core.scale.setScalar(4.2); world.add(core);

  const P = 900, pts = new Float32Array(P * 3);
  for (let i = 0; i < P * 3; i += 3) {
    const r = 4 + Math.random() * 9, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
    pts[i] = r * Math.sin(p) * Math.cos(t); pts[i + 1] = r * Math.sin(p) * Math.sin(t); pts[i + 2] = r * Math.cos(p);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x9aabc9, size: 0.02, transparent: true, opacity: 0.75, fog: false }));
  scene.add(dust);

  // Mise en page
  let wide = true;
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    wide = w > 1000;
    world.userData.x = wide ? 3.1 : 0; world.userData.y = wide ? 0 : 2.35; world.userData.s = wide ? 0.8 : 0.46;
  }
  addEventListener('resize', layout); layout();
  world.position.set(world.userData.x, world.userData.y, 0);

  // Souris / toucher
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, nx: 0, ny: 0, on: false };
  addEventListener('pointermove', (e) => {
    mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5;
    const b = canvas.getBoundingClientRect();
    mouse.nx = ((e.clientX - b.left) / b.width) * 2 - 1; mouse.ny = -((e.clientY - b.top) / b.height) * 2 + 1; mouse.on = true;
  });
  // Faire tourner le globe à la souris ou au doigt, avec de l'élan
  const hero = canvas.parentElement;
  const drag = { on: false, x: 0, y: 0, rx: 0, ry: 0, vx: 0, vy: 0 };
  hero.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a,button')) return;
    drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.vx = drag.vy = 0;
    hero.classList.add('is-grabbing');
  });
  addEventListener('pointermove', (e) => {
    if (!drag.on) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    drag.vy = dx * 0.006; drag.vx = dy * 0.004;
    drag.ry += drag.vy; drag.rx = Math.max(-0.9, Math.min(0.9, drag.rx + drag.vx));
  });
  const endDrag = () => { drag.on = false; hero.classList.remove('is-grabbing'); };
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);

  // Effet "warp" quand on clique sur un bouton (déclenché par main.js)
  let warpAt = -1;
  addEventListener('warp', () => { warpAt = performance.now(); });

  const ray = new THREE.Raycaster();

  // Intro
  let introStart = null;
  const startIntro = () => { if (introStart === null) introStart = performance.now(); };
  addEventListener('intro', startIntro); setTimeout(startIntro, 3500);
  const ease = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

  let spin = 0, last = performance.now();
  const v = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    const still = reduce.matches;
    const T = introStart === null ? 0 : still ? 99 : (now - introStart) / 1000;
    const scroll = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.9)));

    // Assemblage + ouverture au scroll
    const wt = warpAt < 0 ? 1e9 : (now - warpAt) / 1000;
    const burst = wt < 0.9 ? ease(wt / 0.9) : wt < 2.4 ? 1 : Math.max(0, 1 - (wt - 2.4) / 1.2);
    const open = (1 + scroll * scroll * 2.6) * (1 + burst * 2.2);
    let hovered = null;
    if (mouse.on && !still && T > 2 && !drag.on) {
      ray.setFromCamera(new THREE.Vector2(mouse.nx, mouse.ny), camera);
      const hit = ray.intersectObjects(cards, false)[0];
      if (hit) hovered = hit.object;
    }
    for (const m of cards) {
      const u = m.userData;
      const p = ease(Math.min(1, Math.max(0, (T - u.delay) / 1.6)));
      const breathe = still ? 0 : Math.sin(now / 900 + u.wob) * 0.04;
      v.copy(u.dir).multiplyScalar(R * open + breathe + (m === hovered ? 0.35 : 0));
      m.position.lerpVectors(u.start, v, p);
      m.quaternion.slerpQuaternions(u.startQ, u.endQ, p);
      u.ts = m === hovered ? 1.45 : 1; u.s += (u.ts - u.s) * 0.12;
      m.scale.setScalar(u.s);
    }
    mats.forEach((mt) => { mt.opacity = 1 - Math.min(1, scroll * 1.15); });
    core.material.opacity = (1 - scroll) * Math.min(1, T / 2.2);

    // Rotation, souris, caméra
    if (!still) { spin += dt * (0.12 + Math.max(0, 1.4 - T) * 0.9 + burst * 5); }
    if (!drag.on) { drag.ry += drag.vy; drag.rx = Math.max(-0.9, Math.min(0.9, drag.rx + drag.vx)); drag.vy *= 0.94; drag.vx *= 0.9; drag.rx *= 0.985; }
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    globe.rotation.y = spin + drag.ry;
    globe.rotation.x = drag.rx + mouse.y * 0.35 + (still ? 0.2 : Math.sin(now / 5000) * 0.12);
    globe.rotation.z = mouse.x * -0.12;
    const s = world.userData.s;
    world.scale.setScalar(s);
    world.position.x += (world.userData.x * (1 - scroll) + mouse.x * 0.3 - world.position.x) * 0.06;
    world.position.y += (world.userData.y * (1 - scroll * 0.5) - world.position.y) * 0.06;
    const introCam = still ? 0 : Math.max(0, 1 - T / 2.6);
    camera.position.z = 10 + introCam * introCam * 6 - scroll * 5.5 - burst * 3;
    camera.lookAt(world.position.x * 0.3, world.position.y * 0.3, 0);
    dust.rotation.y = now / 60000; dust.rotation.x = scroll * 0.6;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
