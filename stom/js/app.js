// «Смальта» — 3D-модели (Three.js r128) и motion (GSAP + ScrollTrigger)
(function () {
  if (!window.THREE) return;
  const RED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.registerPlugin(ScrollTrigger);

  // ---------- материалы ----------
  const M = {
    enamel: () => new THREE.MeshPhysicalMaterial({ color: 0xebe4d4, roughness: .32, clearcoat: .8, clearcoatRoughness: .2 }),
    ceramic: () => new THREE.MeshPhysicalMaterial({ color: 0xf3efe6, roughness: .22, clearcoat: 1, clearcoatRoughness: .12, transmission: 0, transparent: true, opacity: .97 }),
    root: () => new THREE.MeshStandardMaterial({ color: 0xe2d3b4, roughness: .55 }),
    ti: () => new THREE.MeshStandardMaterial({ color: 0xb3bec6, metalness: .5, roughness: .32 }),
    ti2: () => new THREE.MeshStandardMaterial({ color: 0xd4dadf, metalness: .45, roughness: .3 }),
  };

  // ---------- геометрия ----------
  function crownGeo(r = 1.25) {
    const g = new THREE.SphereGeometry(r, 96, 64), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); let y = v.y; const top = Math.max(0, y);
      const cusp = .16 * Math.max(0, Math.cos(v.x * 2.6)) * Math.max(0, Math.cos(v.z * 2.6)) * top;
      v.x *= 1.05; v.z *= .95;
      if (y > 0) y = y * .62 + cusp + .06 * (Math.abs(v.x) + Math.abs(v.z));
      else { y = y * .9; const k = 1 + y * .32; v.x *= k; v.z *= k; }
      p.setXYZ(i, v.x, y, v.z);
    }
    g.computeVertexNormals(); return g;
  }
  function implantGeo() {
    const pts = [];
    for (let i = 0; i <= 140; i++) {
      const t = i / 140, y = -t * 3.1, r = (.58 - .2 * t * t) + .09 * Math.max(0, Math.sin(t * Math.PI * 26)) * (t < .95 ? 1 : 0);
      pts.push(new THREE.Vector2(Math.max(.05, r), y));
    }
    pts.push(new THREE.Vector2(0, -3.15));
    return new THREE.LatheGeometry(pts.reverse(), 64);
  }
  const abutGeo = () => new THREE.CylinderGeometry(.42, .52, .6, 48);

  function makeImplantSet() {
    const g = new THREE.Group();
    const crown = new THREE.Mesh(crownGeo(), M.enamel()); crown.position.y = 1.15;
    const ab = new THREE.Mesh(abutGeo(), M.ti2()); ab.position.y = -.05;
    const im = new THREE.Mesh(implantGeo(), M.ti()); im.position.y = -.35;
    g.add(crown, ab, im); g.userData = { crown, ab, im }; return g;
  }
  function makeMolar() {
    const g = new THREE.Group();
    const c = new THREE.Mesh(crownGeo(1.2), M.enamel()); c.position.y = .75; g.add(c);
    [[-.45, .1, .25], [.45, -.05, -.2], [0, .42, 0]].forEach(([x, z, tilt]) => {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(.46, .1, 1.9, 32), M.root());
      r.position.set(x, -.65, z); r.rotation.z = tilt; g.add(r);
    });
    return g;
  }
  // контур резца спереди: шире у края, уже к шейке
  function incisorShape(s = 1) {
    const sh = new THREE.Shape();
    sh.moveTo(-.42 * s, 1.05 * s);
    sh.quadraticCurveTo(0, 1.22 * s, .42 * s, 1.05 * s);
    sh.lineTo(.62 * s, -.75 * s);
    sh.quadraticCurveTo(.6 * s, -1.05 * s, .3 * s, -1.08 * s);
    sh.quadraticCurveTo(0, -1.12 * s, -.3 * s, -1.08 * s);
    sh.quadraticCurveTo(-.6 * s, -1.05 * s, -.62 * s, -.75 * s);
    sh.lineTo(-.42 * s, 1.05 * s);
    return sh;
  }
  function makeVeneer() {
    const g = new THREE.Group();
    const tg = new THREE.ExtrudeGeometry(incisorShape(1), { depth: .55, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 6, curveSegments: 32 });
    tg.translate(0, 0, -.6);
    const tooth = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: 0xc9ad6e, roughness: .55 }));
    const vg = new THREE.ExtrudeGeometry(incisorShape(1.05), { depth: .04, bevelEnabled: true, bevelThickness: .05, bevelSize: .06, bevelSegments: 6, curveSegments: 32 });
    const ven = new THREE.Mesh(vg, M.ceramic());
    g.add(tooth, ven); g.rotation.x = -.12; g.userData = { ven }; return g;
  }

  // ---------- сцена-обёртка ----------
  function stage(canvas, camZ = 10.5, fov = 32) {
    const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(fov, 1, .1, 100); C.position.set(0, 0, camZ);
    S.add(new THREE.HemisphereLight(0xffffff, 0x7d8a95, .75));
    const d = new THREE.DirectionalLight(0xffffff, .9); d.position.set(4, 6, 6); S.add(d);
    const d2 = new THREE.DirectionalLight(0xdfeeff, .4); d2.position.set(-5, -2, -3); S.add(d2);
    let vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe(canvas);
    function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); }
    addEventListener('resize', size); size();
    return { R, S, C, size, get vis() { return vis; } };
  }

  // ---------- 1. герой: имплант, вращение мышью ----------
  (function hero() {
    const c = document.getElementById('tooth'); if (!c) return;
    const st = stage(c), G = makeImplantSet(); st.S.add(G);
    G.position.y = .75; G.scale.setScalar(.92); G.rotation.z = .08;
    let tx = 0, ty = 0, rx = 0, ry = 0, dn = false, lx = 0, ly = 0, auto = true;
    c.addEventListener('pointerdown', e => { dn = true; auto = false; lx = e.clientX; ly = e.clientY; c.style.cursor = 'grabbing'; });
    addEventListener('pointerup', () => { dn = false; c.style.cursor = 'grab'; });
    addEventListener('pointermove', e => { if (!dn) return; ty += (e.clientX - lx) * .01; tx += (e.clientY - ly) * .006; tx = Math.max(-.6, Math.min(.6, tx)); lx = e.clientX; ly = e.clientY; });
    // сборка при загрузке: коронка и абатмент «прилетают» на имплант
    const u = G.userData;
    if (!RED) {
      gsap.from(u.im.position, { y: -4, duration: 1.2, ease: 'power3.out' });
      gsap.from(u.im.rotation, { y: -8, duration: 1.4, ease: 'power3.out' });
      gsap.from(u.ab.position, { y: 3, duration: .9, delay: .7, ease: 'power3.out' });
      gsap.from(u.crown.position, { y: 4.5, duration: 1, delay: 1, ease: 'back.out(1.4)' });
      gsap.from('.stage .tag', { opacity: 0, y: 10, duration: .5, delay: 1.6, stagger: .15 });
    }
    gsap.to(G.position, { y: 1.9, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    (function loop() { requestAnimationFrame(loop); if (!st.vis) return; if (auto && !RED) ty += .004; rx += (tx - rx) * .08; ry += (ty - ry) * .08; G.rotation.x = rx; G.rotation.y = ry; st.R.render(st.S, st.C); })();
  })();

  // ---------- 2. сборка импланта по скроллу ----------
  (function assembly() {
    const c = document.getElementById('asm'); if (!c) return;
    const st = stage(c, 11, 30);
    st.C.position.set(4.2, 2.2, 15.5); st.C.lookAt(0, -.5, 0);
    // кость и десна в разрезе
    const bone = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.6, 2.4), new THREE.MeshStandardMaterial({ color: 0xe6d6b8, roughness: .8, transparent: true, opacity: .38, depthWrite: false }));
    bone.position.y = -2.3;
    const gum = new THREE.Mesh(new THREE.BoxGeometry(4.6, .5, 2.4), new THREE.MeshStandardMaterial({ color: 0xd98c8c, roughness: .6, transparent: true, opacity: .55, depthWrite: false }));
    gum.position.y = -.25;
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4.6, 4.1, 2.4)), new THREE.LineBasicMaterial({ color: 0x9aa3aa }));
    edge.position.y = -2.05;
    st.S.add(bone, gum, edge);
    const G = makeImplantSet(); st.S.add(G); const u = G.userData;
    // старт: всё над десной
    u.im.position.y = 3.6; u.ab.position.y = 5.2; u.crown.position.y = 7; u.ab.scale.setScalar(.001); u.crown.scale.setScalar(.001);
    const steps = [...document.querySelectorAll('.as-steps li')];
    const setStep = i => steps.forEach((s, j) => s.classList.toggle('on', j === i));
    setStep(0);
    const tl = gsap.timeline({ defaults: { ease: 'none' },
      scrollTrigger: { trigger: '#kak', start: 'top top', end: '+=2200', scrub: .6, pin: true, anticipatePin: 1,
        onUpdate: s => setStep(s.progress < .4 ? 0 : s.progress < .7 ? 1 : 2) } });
    tl.to(u.im.position, { y: -.35, duration: 4 }, 0)
      .to(u.im.rotation, { y: Math.PI * 8, duration: 4 }, 0)
      .to(u.ab.scale, { x: 1, y: 1, z: 1, duration: .4 }, 4)
      .to(u.ab.position, { y: -.05, duration: 2 }, 4)
      .to(u.crown.scale, { x: 1, y: 1, z: 1, duration: .4 }, 6.6)
      .to(u.crown.position, { y: 1.15, duration: 2.4, ease: 'power2.out' }, 6.6)
      .to(G.rotation, { y: Math.PI * .5, duration: 9 }, 0);
    (function loop() { requestAnimationFrame(loop); if (!st.vis) return; st.R.render(st.S, st.C); })();
  })();

  // ---------- 3. мини-модели в карточках услуг ----------
  const minis = { implant: () => { const g = makeImplantSet(); g.scale.setScalar(.62); g.position.y = .35; return g; }, veneer: () => { const g = makeVeneer(); g.scale.setScalar(.95); return g; }, tooth: () => { const g = makeMolar(); g.scale.setScalar(.72); g.position.y = .2; return g; } };
  document.querySelectorAll('canvas[data-model]').forEach(c => {
    const st = stage(c, 8, 30), G = minis[c.dataset.model](); st.S.add(G);
    const card = c.closest('.card'); let hov = 0, sp = 0, ang = 0; const osc = c.dataset.model === 'veneer';
    card.addEventListener('pointerenter', () => hov = 1); card.addEventListener('pointerleave', () => hov = 0);
    if (c.dataset.model === 'veneer') {
      // винир «надевается» на зуб при наведении
      const ven = G.userData.ven; ven.position.z = 1.4; ven.material.opacity = 0;
      ScrollTrigger.create({ trigger: card, start: 'top 80%', once: true, onEnter: () => { gsap.to(ven.position, { z: .02, duration: 1.2, ease: 'power3.out' }); gsap.to(ven.material, { opacity: .97, duration: .8 }); } });
    }
    (function loop() { requestAnimationFrame(loop); if (!st.vis) return; sp += ((hov ? .03 : .008) - sp) * .05; if (!RED) { ang += sp; G.rotation.y = osc ? Math.sin(ang) * .85 : ang; } st.R.render(st.S, st.C); })();
  });

  // ---------- motion интерфейса ----------
  if (!RED) {
    if (document.querySelector('.hero h1 .ln')) gsap.from('.hero h1 .ln span', { yPercent: 110, duration: .9, stagger: .1, ease: 'power4.out', delay: .1 });
    if (document.querySelector('.hero .lead')) gsap.from('.hero .kick, .hero .lead, .hero .cta', { opacity: 0, y: 16, duration: .7, stagger: .1, delay: .45, ease: 'power2.out' });
    // счётчики
    document.querySelectorAll('[data-count]').forEach(el => {
      const to = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length, suf = el.dataset.suf || '', o = { v: 0 };
      gsap.to(o, { v: to, duration: 1.8, delay: .6, ease: 'power2.out', onUpdate: () => el.textContent = o.v.toLocaleString('ru-RU', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf });
    });
    // цены: строки въезжают при переключении вкладки
    document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => gsap.from('#pt tr', { opacity: 0, x: -14, duration: .4, stagger: .05 })));
  }
  addEventListener('load', () => ScrollTrigger.refresh());
})();
