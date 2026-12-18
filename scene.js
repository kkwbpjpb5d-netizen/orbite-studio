import * as THREE from './vendor/three.module.min.js';

/* Planète "puzzle" : la sphère est entièrement couverte de cases, une photo de métier par case.
   Les cases arrivent en orbite, s'assemblent, ondulent, se soulèvent et se retournent pour changer de métier.
   On la fait tourner à la souris ou au doigt. Photos : assets/metiers/<nom>.jpg, le nom étant le 3e champ de METIERS
   (un métier sans nom de fichier garde son icône). */

const canvas = document.getElementById('scene');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { canvas.remove(); }

const METIERS = [
  ['Climatisation', 'M12 2v20M4.9 6.5l14.2 11M4.9 17.5l14.2-11M9 3l3 3 3-3M9 21l3-3 3 3'],
  ['Plomberie', 'M4 7h7v4h6a3 3 0 0 1 3 3v6h-4v-5H11v1H4zM4 5v4M14 20h8', 'plomberie'],
  ['Électricité', 'M13 2L4 14h7l-1 8 9-12h-7z', 'electricite'],
  ['Chauffage', 'M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z'],
  ['Alarme & vidéo', 'M3 8l12-4 2 6-12 4zM7 13l1 3h3M17 7l4-1M6 20h6v-4'],
  ['Maçonnerie', 'M3 20h18M5 20V10l7-6 7 6v10M9 20v-6h6v6'],
  ['Charpente', 'M2 20L12 4l10 16M6 14h12M12 4v16', 'charpente'],
  ['Plaquiste', 'M3 4h18v6H3zM3 14h18v6H3zM9 4v6M15 14v6', 'plaquiste'],
  ['Toiture', 'M2 13l10-8 10 8M5 11v9h14v-9', 'toiture'],
  ['Serrurerie', 'M8 11V8a4 4 0 0 1 8 0v3M6 11h12v10H6zM12 15v2'],
  ['Énergie solaire', 'M3 18l3-9h12l3 9zM9 9l-1 9M15 9l1 9M4.5 13.5h15M12 2v3M5 4l2 2M19 4l-2 2'],
  ['Dépannage', 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z'],
  ['Peinture', 'M5 3h12v6H5zM11 9v4M9 13h4v8H9z', 'peinture'],
  ['Paysagiste', 'M5 19c0-8 6-14 15-14 0 9-6 15-14 15M5 19l8-8', 'paysagiste'],
  ['Réseaux électriques', 'M12 2l-6 20M12 2l6 20M8 9h8M7 14h10M9 4h6', 'reseaux']
];

function drawTile(c, i, photo) {
  const [label, path] = METIERS[i];
  const ctx = c.getContext('2d'), W = c.width, H = c.height;
  if (photo) {
    const s = Math.max(W / photo.width, H / photo.height);
    ctx.drawImage(photo, (W - photo.width * s) / 2, (H - photo.height * s) / 2, photo.width * s, photo.height * s);
    const g = ctx.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(10,12,20,0)'); g.addColorStop(1, 'rgba(10,12,20,.78)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#F2F2F0'; ctx.font = '500 24px "Space Grotesk", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(label, 18, H - 20);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, i % 3 === 0 ? '#2A3554' : i % 3 === 1 ? '#1E2436' : '#232B40'); g.addColorStop(1, '#0F1118');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, H * 0.42, 8, W / 2, H * 0.42, W * 0.6);
    glow.addColorStop(0, 'rgba(127,151,207,.4)'); glow.addColorStop(1, 'rgba(127,151,207,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2 - 60, H * 0.42 - 60); ctx.scale(5, 5);
    ctx.strokeStyle = '#B9C6E6'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(path)); ctx.restore();
    ctx.fillStyle = '#F2F2F0'; ctx.font = '500 26px "Space Grotesk", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, W / 2, H - 34);
  }
  ctx.strokeStyle = 'rgba(185,198,230,.55)'; ctx.lineWidth = 6; ctx.strokeRect(0, 0, W, H);
}

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0a0a0b, 8.6, 13.5);
  const camera = new THREE.PerspectiveCamera(38, 1, 2.2, 100);
  camera.position.set(0, 0, 10);

  const world = new THREE.Group(); scene.add(world);
  const globe = new THREE.Group(); world.add(globe);

  // Une texture par métier
  const mats = METIERS.map((_, i) => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    drawTile(c, i, null);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true });
    m.userData = { c, tex, i, slug: METIERS[i][2] };
    return m;
  });
  const glass = new THREE.MeshBasicMaterial({ color: 0x1a2030, side: THREE.DoubleSide, transparent: true });
  const redraw = () => mats.forEach((m) => { drawTile(m.userData.c, m.userData.i, m.userData.photo || null); m.userData.tex.needsUpdate = true; });
  if (document.fonts) document.fonts.ready.then(redraw);
  mats.forEach((m) => {
    if (!m.userData.slug) return;
    const img = new Image();
    img.onload = () => { m.userData.photo = img; drawTile(m.userData.c, m.userData.i, img); m.userData.tex.needsUpdate = true; };
    img.src = 'assets/metiers/' + m.userData.slug + '.jpg';
  });
  const photoIdx = METIERS.map((x, i) => (x[2] ? i : -1)).filter((i) => i >= 0);
  const pickTrade = (n) => (photoIdx.length && Math.random() < 0.6 ? photoIdx[n % photoIdx.length] : n % METIERS.length);

  // Découpe de la sphère en cases (rangées décalées comme un puzzle)
  const small = innerWidth < 700;
  const R = 3, ROWS = small ? 10 : 13, COLS = small ? 20 : 26;
  const tiles = [];
  const up = new THREE.Vector3(0, 1, 0);
  let k = 0;
  for (let r = 0; r < ROWS; r++) {
    const th0 = (r / ROWS) * Math.PI, thL = Math.PI / ROWS, mid = th0 + thL / 2;
    const cols = Math.max(5, Math.round(COLS * Math.sin(mid)));
    const phL = (Math.PI * 2) / cols;
    for (let c = 0; c < cols; c++) {
      const ph0 = c * phL + (r % 2) * phL * 0.5;
      const gp = phL * 0.045, gt = thL * 0.06;
      const geo = new THREE.SphereGeometry(R, 6, 4, ph0 + gp, phL - 2 * gp, th0 + gt, thL - 2 * gt);
      const phM = ph0 + phL / 2;
      const dir = new THREE.Vector3(-Math.cos(phM) * Math.sin(mid), Math.cos(mid), Math.sin(phM) * Math.sin(mid)).normalize();
      geo.translate(-dir.x * R, -dir.y * R, -dir.z * R);
      const plain = Math.random() < 0.14;
      const trade = pickTrade(k * 7 + r * 3); k++;
      const mesh = new THREE.Mesh(geo, plain ? glass : mats[trade]);
      const pivot = new THREE.Group(); pivot.add(mesh);
      const orbit = new THREE.Group(); orbit.add(pivot); globe.add(orbit);
      const tangent = new THREE.Vector3().crossVectors(dir, up); if (tangent.lengthSq() < 1e-4) tangent.set(1, 0, 0); tangent.normalize();
      const startQ = new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5));
      const t = { mesh, pivot, orbit, dir, tangent, plain, trade, startQ, delay: Math.random() * 0.8 + (1 - Math.abs(dir.y)) * 0.25,
        lift: 0, liftT: 0, flip: -1, swapped: false, wave: phM * 2 + mid * 3 };
      mesh.userData.tile = t;
      tiles.push(t);
    }
  }

  // Lueur derrière la planète + poussière
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  const gx = gc.getContext('2d'), rg = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, 'rgba(180,196,235,.85)'); rg.addColorStop(0.3, 'rgba(127,151,207,.28)'); rg.addColorStop(1, 'rgba(127,151,207,0)');
  gx.fillStyle = rg; gx.fillRect(0, 0, 256, 256);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  core.scale.setScalar(9); core.position.z = -3.5; world.add(core);

  const P = 900, pts = new Float32Array(P * 3);
  for (let i = 0; i < P * 3; i += 3) {
    const rr = 4.2 + Math.random() * 9, a = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
    pts[i] = rr * Math.sin(p) * Math.cos(a); pts[i + 1] = rr * Math.sin(p) * Math.sin(a); pts[i + 2] = rr * Math.cos(p);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x9aabc9, size: 0.02, transparent: true, opacity: 0.75, fog: false }));
  scene.add(dust);

  // Mise en page
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const wide = w > 1000;
    world.userData.x = wide ? 3.1 : 0; world.userData.y = wide ? 0 : 2.35; world.userData.s = wide ? 0.82 : 0.46;
  }
  addEventListener('resize', layout); layout();
  world.position.set(world.userData.x, world.userData.y, 0);

  // Souris / doigt
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, nx: 0, ny: 0, px: 0, py: 0, on: false };
  addEventListener('pointermove', (e) => {
    mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5;
    const b = canvas.getBoundingClientRect();
    mouse.nx = ((e.clientX - b.left) / b.width) * 2 - 1; mouse.ny = -((e.clientY - b.top) / b.height) * 2 + 1;
    mouse.px = e.clientX; mouse.py = e.clientY; mouse.on = e.pointerType === 'mouse';
  });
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
  const ray = new THREE.Raycaster();
  const tip = document.getElementById('globeTip');
  const meshes = tiles.map((t) => t.mesh);

  let warpAt = -1;
  addEventListener('warp', () => { warpAt = performance.now(); });
  let introStart = null;
  const startIntro = () => { if (introStart === null) introStart = performance.now(); };
  addEventListener('intro', startIntro); setTimeout(startIntro, 3500);
  const ease = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

  let spin = 0, last = performance.now(), nextLift = 0, nextFlip = 0;
  const qI = new THREE.Quaternion(), qF = new THREE.Quaternion(), v2 = new THREE.Vector2();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) { if (tip) tip.classList.remove('is-on'); return; }
    const still = reduce.matches;
    const T = introStart === null ? 0 : still ? 99 : (now - introStart) / 1000;
    const sec = now / 1000;
    const scroll = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.9)));
    const wt = warpAt < 0 ? 1e9 : (now - warpAt) / 1000;
    const burst = wt < 0.9 ? ease(wt / 0.9) : wt < 2.4 ? 1 : Math.max(0, 1 - (wt - 2.4) / 1.2);
    const open = scroll * scroll * 5 + burst * 6;

    // Case survolée
    let hov = null;
    if (mouse.on && !still && T > 2.2 && !drag.on && scroll < 0.3) {
      ray.setFromCamera(v2.set(mouse.nx, mouse.ny), camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      if (hit) hov = hit.object.userData.tile;
    }
    if (tip) {
      if (hov && !hov.plain) {
        tip.textContent = METIERS[hov.trade][0];
        tip.style.transform = 'translate(' + (mouse.px + 18) + 'px,' + (mouse.py + 18) + 'px)';
        tip.classList.add('is-on');
      } else tip.classList.remove('is-on');
    }

    // Cases qui bougent toutes seules : une se soulève, une se retourne
    if (!still && T > 2.5) {
      if (sec > nextLift) { tiles[(Math.random() * tiles.length) | 0].liftT = sec; nextLift = sec + 0.12; }
      if (sec > nextFlip) { const t = tiles[(Math.random() * tiles.length) | 0]; if (!t.plain && t.flip < 0) t.flip = sec; nextFlip = sec + 0.3; }
    }

    for (const t of tiles) {
      const p = ease(Math.min(1, Math.max(0, (T - t.delay) / 1.7)));
      t.orbit.quaternion.slerpQuaternions(t.startQ, qI, p);
      const wave = still ? 0 : Math.max(0, Math.sin(sec * 1.6 - t.wave)) * 0.07;
      const pop = t.liftT ? Math.max(0, 1 - Math.abs(sec - t.liftT - 0.6) / 0.6) : 0;
      const target = (t === hov ? 0.5 : 0) + pop * 0.32;
      t.lift += (target - t.lift) * 0.15;
      const dist = R + (1 - p) * 9 + wave + t.lift + open * (0.6 + (t.delay % 0.4));
      t.pivot.position.copy(t.dir).multiplyScalar(dist);
      let ang = 0;
      if (t.flip >= 0) {
        const f = (sec - t.flip) / 0.9;
        if (f >= 1) { t.flip = -1; t.swapped = false; }
        else {
          ang = Math.sin(f * Math.PI) * (Math.PI / 2);
          if (f > 0.5 && !t.swapped) { t.trade = pickTrade((Math.random() * 97) | 0); t.mesh.material = mats[t.trade]; t.swapped = true; }
        }
      }
      t.pivot.quaternion.copy(qF.setFromAxisAngle(t.tangent, ang + (1 - p) * 2.5));
      t.pivot.scale.setScalar(t === hov ? 1.12 : 1);
    }
    const fade = 1 - Math.min(1, scroll * 1.15);
    mats.forEach((m) => { m.opacity = fade; }); glass.opacity = fade;
    core.material.opacity = (1 - scroll) * Math.min(1, T / 2.2) * 0.9;

    // Rotation, souris, caméra
    if (!still) spin += dt * (0.1 + Math.max(0, 1.5 - T) * 0.8 + burst * 5);
    if (!drag.on) { drag.ry += drag.vy; drag.rx = Math.max(-0.9, Math.min(0.9, drag.rx + drag.vx)); drag.vy *= 0.94; drag.vx *= 0.9; drag.rx *= 0.985; }
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    globe.rotation.y = spin + drag.ry;
    globe.rotation.x = 0.28 + drag.rx + mouse.y * 0.3 + (still ? 0 : Math.sin(sec / 5) * 0.1);
    globe.rotation.z = -0.12 + mouse.x * -0.1;
    world.scale.setScalar(world.userData.s);
    world.position.x += (world.userData.x * (1 - scroll) + mouse.x * 0.3 - world.position.x) * 0.06;
    world.position.y += (world.userData.y * (1 - scroll * 0.5) - world.position.y) * 0.06;
    const introCam = still ? 0 : Math.max(0, 1 - T / 2.6);
    camera.position.z = 10 + introCam * introCam * 5 - scroll * 4 - burst * 2.5;
    camera.lookAt(world.position.x * 0.3, world.position.y * 0.3, 0);
    dust.rotation.y = sec / 60; dust.rotation.x = scroll * 0.6;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
