(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- Intro (compteur 0 → 100 puis ouverture) ---------- */
  var loader = document.getElementById('loader');
  var count = document.getElementById('loaderCount');
  var bar = document.getElementById('loaderBar');
  document.body.classList.add('is-loading');
  function openSite() {
    loader.classList.add('is-out');
    document.body.classList.remove('is-loading');
    dispatchEvent(new Event('intro'));
    document.querySelectorAll('.hero .reveal').forEach(function (el, i) {
      setTimeout(function () { el.classList.add('is-in'); }, reduce ? 0 : 350 + i * 120);
    });
    setTimeout(function () { loader.remove(); }, 1200);
  }
  if (reduce) { openSite(); } else {
    var t0 = performance.now(), dur = 1600;
    (function tick(now) {
      var p = Math.min(1, (now - t0) / dur);
      var v = Math.round((1 - Math.pow(1 - p, 3)) * 100);
      count.textContent = v; bar.style.width = v + '%';
      if (p < 1) requestAnimationFrame(tick); else setTimeout(openSite, 200);
    })(t0);
  }

  /* ---------- Vidéo et photo (activées dans config.js) ---------- */
  var cfg0 = window.SITE_CONFIG || {};
  var vid = document.getElementById('luckyVideo'), fb = document.getElementById('luckyFallback');
  if (cfg0.videoLucky) {
    vid.innerHTML = '<source src="assets/lucky-demo.mp4" type="video/mp4">';
    vid.addEventListener('error', function () { fb.classList.add('is-on'); }, true);
  } else { vid.removeAttribute('controls'); vid.removeAttribute('poster'); fb.classList.add('is-on'); }
  if (cfg0.photoPerso) {
    var ph = document.querySelector('.about__photo');
    ph.style.backgroundImage = 'url(assets/photo.jpg)'; ph.classList.add('has-img');
  }

  /* ---------- Navigation et apparitions ---------- */
  var nav = document.getElementById('nav');
  function onScroll() { nav.classList.toggle('is-solid', scrollY > 40); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(function (el) { if (!el.closest('.hero')) io.observe(el); });

  /* ---------- Transitions entre sections (façon Lusion) ---------- */
  var warp = document.getElementById('warp'), warpLabel = document.getElementById('warpLabel');
  var LABELS = { top: 'Accueil', nous: 'Qui sommes-nous', realisations: 'Réalisations', modules: 'Ce que j\'automatise', offres: 'Offres', methode: 'Méthode', diagnostic: 'Lançons votre projet' };
  var busy = false;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey) return;
    var id = a.getAttribute('href').slice(1), target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    if (reduce) { target.scrollIntoView(); return; }
    if (busy) return; busy = true;
    var fromHero = scrollY < innerHeight * 0.8;
    if (fromHero) dispatchEvent(new Event('warp'));
    warpLabel.textContent = LABELS[id] || a.textContent.trim();
    setTimeout(function () {
      warp.classList.remove('is-out', 'no-anim'); void warp.offsetWidth; warp.classList.add('is-in');
    }, fromHero ? 450 : 0);
    setTimeout(function () {
      var anchor = id === 'top' ? target : (target.firstElementChild || target);
      var y = id === 'top' ? 0 : anchor.getBoundingClientRect().top + scrollY - 110;
      document.documentElement.style.scrollBehavior = 'auto';
      scrollTo(0, Math.max(0, y));
      document.documentElement.style.scrollBehavior = '';
      target.querySelectorAll('.reveal').forEach(function (el) { el.classList.remove('is-in'); setTimeout(function () { el.classList.add('is-in'); }, 500); });
      warp.classList.add('is-out');
      setTimeout(function () {
        warp.classList.add('no-anim'); warp.classList.remove('is-in', 'is-out');
        busy = false;
      }, 900);
    }, (fromHero ? 450 : 0) + 1250);
  });

  /* ---------- Formulaire diagnostic ---------- */
  var form = document.getElementById('diagForm');
  var panes = form.querySelectorAll('.pane[data-step]');
  var stepsNav = document.querySelectorAll('#diagSteps li');
  var prev = document.getElementById('prev'), next = document.getElementById('next');
  var err = document.getElementById('diagErr');
  var step = 1, counts = { techniciens: 3, bureau: 1 }, files = [];
  var MAX_FILES = 10, MAX_SIZE = 10 * 1024 * 1024;
  var nextHTML = next.innerHTML;

  function show(n) {
    step = n; err.textContent = '';
    panes.forEach(function (p) { p.classList.toggle('is-on', +p.dataset.step === n); });
    stepsNav.forEach(function (li, i) { li.classList.toggle('is-on', i + 1 === n); li.classList.toggle('is-done', i + 1 < n); });
    document.getElementById('diagLabel').textContent = 'Étape ' + n + ' sur 5';
    document.getElementById('diagProgress').style.width = (n * 20) + '%';
    prev.style.visibility = n === 1 ? 'hidden' : 'visible';
    next.innerHTML = n === 5 ? 'Envoyer mon diagnostic' : nextHTML;
    if (n === 5) buildRecap();
  }

  function validStep1() {
    var ok = true;
    ['entreprise', 'nom', 'telephone', 'email'].forEach(function (k) {
      var el = form.elements[k], bad = !el.value.trim() || (k === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
      el.classList.toggle('is-bad', bad); if (bad) ok = false;
    });
    if (!ok) err.textContent = 'Merci de remplir le nom de l\'entreprise, votre nom, votre téléphone et un e-mail valide.';
    return ok;
  }

  stepsNav.forEach(function (li, i) {
    li.querySelector('button').addEventListener('click', function () {
      if (i + 1 > 1 && step === 1 && !validStep1()) return;
      show(i + 1);
    });
  });
  prev.addEventListener('click', function () { if (step > 1) show(step - 1); });
  next.addEventListener('click', function () {
    if (step === 1 && !validStep1()) return;
    if (step < 5) { show(step + 1); form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' }); }
    else submit();
  });

  form.querySelectorAll('[data-count]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.dataset.count, min = k === 'bureau' ? 0 : 1;
      counts[k] = Math.max(min, Math.min(500, counts[k] + +b.dataset.d));
      document.getElementById('out-' + k).textContent = counts[k];
    });
  });

  /* Fichiers */
  var input = document.getElementById('files'), list = document.getElementById('fileList'), drop = document.getElementById('drop');
  function addFiles(fl) {
    Array.prototype.forEach.call(fl, function (f) {
      if (files.length >= MAX_FILES) { err.textContent = 'Maximum ' + MAX_FILES + ' fichiers.'; return; }
      if (f.size > MAX_SIZE) { err.textContent = '« ' + f.name + ' » dépasse 10 Mo.'; return; }
      if (!/^image\/|application\/pdf/.test(f.type)) { err.textContent = '« ' + f.name + ' » : seulement des images ou des PDF.'; return; }
      files.push(f);
    });
    renderFiles(); input.value = '';
  }
  function renderFiles() {
    list.innerHTML = '';
    files.forEach(function (f, i) {
      var li = document.createElement('li'); li.textContent = f.name;
      var x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Retirer ' + f.name);
      x.onclick = function () { files.splice(i, 1); renderFiles(); };
      li.appendChild(x); list.appendChild(li);
    });
  }
  input.addEventListener('change', function () { err.textContent = ''; addFiles(input.files); });
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-over'); }); });
  drop.addEventListener('drop', function (e) { err.textContent = ''; addFiles(e.dataTransfer.files); });

  function values(name) { return Array.prototype.map.call(form.querySelectorAll('[name="' + name + '"]:checked'), function (i) { return i.value; }); }
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function buildRecap() {
    var mods = values('modules'), tools = values('outils');
    document.getElementById('recap').innerHTML =
      '<div><small>Équipe</small><strong>' + counts.techniciens + ' tech. · ' + counts.bureau + ' bureau</strong></div>' +
      '<div><small>Outils actuels</small><strong>' + tools.length + ' choisi(s)</strong></div>' +
      '<div><small>Photos jointes</small><strong>' + files.length + ' fichier(s)</strong></div>' +
      '<div class="wide"><small>Modules choisis</small><strong>' + (mods.length ? esc(mods.join(' · ')) : 'Aucun pour l\'instant') + '</strong></div>';
  }

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }

  function submit() {
    if (!document.getElementById('consent').checked) { err.textContent = 'Merci de cocher la case pour qu\'on puisse vous recontacter.'; return; }
    if (form.elements.site_web.value) return; // robot
    var cfg = window.SITE_CONFIG || {};
    var id = uuid();
    var row = {
      id: id,
      entreprise: form.elements.entreprise.value.trim(),
      metier: form.elements.metier.value,
      ville: form.elements.ville.value.trim(),
      nom: form.elements.nom.value.trim(),
      telephone: form.elements.telephone.value.trim(),
      email: form.elements.email.value.trim(),
      techniciens: counts.techniciens,
      bureau: counts.bureau,
      volume: (values('volume')[0] || null),
      outils: values('outils'),
      probleme: form.elements.probleme.value.trim(),
      modules: values('modules'),
      fichiers: []
    };
    next.disabled = true; next.textContent = 'Envoi en cours…'; err.textContent = '';

    if (!cfg.supabaseUrl || !cfg.supabaseKey) {
      console.info('[Mode démo] Diagnostic non envoyé :', row, files);
      return setTimeout(done, 700);
    }
    var h = { apikey: cfg.supabaseKey, Authorization: 'Bearer ' + cfg.supabaseKey };
    var uploads = files.map(function (f, i) {
      var safe = (i + 1) + '-' + f.name.normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(-80);
      var path = id + '/' + safe;
      return fetch(cfg.supabaseUrl + '/storage/v1/object/' + cfg.bucket + '/' + path, {
        method: 'POST', headers: Object.assign({ 'Content-Type': f.type || 'application/octet-stream', 'x-upsert': 'false' }, h), body: f
      }).then(function (r) { if (!r.ok) throw new Error('upload'); row.fichiers.push(path); });
    });
    Promise.all(uploads).then(function () {
      return fetch(cfg.supabaseUrl + '/rest/v1/diagnostics', {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, h), body: JSON.stringify(row)
      });
    }).then(function (r) {
      if (!r.ok) throw new Error('insert');
      done();
    }).catch(function () {
      next.disabled = false; next.textContent = 'Réessayer';
      err.textContent = 'L\'envoi n\'a pas marché. Vérifiez votre connexion et réessayez, ou écrivez-nous directement.';
    });
  }

  function done() {
    panes.forEach(function (p) { p.classList.remove('is-on'); });
    document.getElementById('done').hidden = false;
    document.getElementById('diagNav').hidden = true;
    stepsNav.forEach(function (li) { li.classList.remove('is-on'); li.classList.add('is-done'); });
    document.getElementById('diagProgress').style.width = '100%';
    document.getElementById('diagLabel').textContent = 'Terminé';
  }

  show(1);
})();
