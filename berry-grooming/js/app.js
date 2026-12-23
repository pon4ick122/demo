// Берри Груминг, концепт главной. Без библиотек.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const tiho = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mysh = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const zazhim = (v, a, b) => Math.min(b, Math.max(a, v));
  const vidno = (el, f, m = '0px') => new IntersectionObserver(z => z.forEach(e => f(e.isIntersecting)), { rootMargin: m }).observe(el);

  /* ---------- меню ---------- */
  const menu = $('#menu'), burger = $('.burger');
  const zakrMenu = () => { menu.classList.remove('otkr'); burger.setAttribute('aria-expanded', 'false'); burger.textContent = 'Меню'; };
  burger.addEventListener('click', () => {
    const o = menu.classList.toggle('otkr'); burger.setAttribute('aria-expanded', o); burger.textContent = o ? 'Закрыть' : 'Меню';
  });
  menu.addEventListener('click', e => e.target.closest('a') && zakrMenu());
  document.addEventListener('keydown', e => e.key === 'Escape' && menu.classList.contains('otkr') && (zakrMenu(), burger.focus()));
  const ssylki = new Map($$('a', menu).map(a => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(z => z.forEach(e => {
    if (!e.isIntersecting) return;
    ssylki.forEach(a => a.removeAttribute('aria-current')); ssylki.get(e.target.id)?.setAttribute('aria-current', 'true');
  }), { rootMargin: '-45% 0px -50%' });
  ssylki.forEach((a, id) => { const s = document.getElementById(id); s && io.observe(s); });
  io.observe($('.geroj')); // на первом экране ничего не подчёркиваем

  /* ---------- кудри на первом экране: расчёска распрямляет, потом завиваются обратно ---------- */
  (() => {
    const sek = $('.geroj'), cv = $('canvas', sek), cx = cv.getContext('2d'), greben = $('.greben', sek);
    let W, H, K = [], ydet = false, prosh = 0, mx = -999, my = -999, vx = 0, vy = 0, teper = 0, avto = 0;
    const ZAV = 6.3, SH = 26, LN = Array.from({ length: SH }, (_, i) => -Math.log(1 - .86 * (i + .5) / SH));
    const slu = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(77);
    // строки текста, под которые кудри не залезают
    function stroki() {
      const b = sek.getBoundingClientRect(), r = document.createRange();
      return $$('.geroj-tekst h1,.geroj-tekst p,.geroj-kn>*', sek).flatMap(e => { r.selectNodeContents(e); return [...r.getClientRects()].filter(q => q.width > 2).map(q => [q.left - b.left - 12, q.top - b.top - 3, q.right - b.left + 12, q.bottom - b.top + 3]); });
    }
    const zadel = (p, S) => { // рамка кудри в завитом виде и пересечение со строками
      let x = p.x, y = p.y, x0 = x, x1 = x, y0 = y, y1 = y; const ds = p.L / SH;
      for (let i = 0; i < SH; i++) { const t = p.a + p.z * ZAV * LN[i]; x += Math.cos(t) * ds; y += Math.sin(t) * ds; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return S.some(q => x1 > q[0] && x0 < q[2] && y1 > q[1] && y0 < q[3]);
    };
    function razmer() {
      const d = Math.min(devicePixelRatio || 1, 2); W = sek.clientWidth; H = sek.clientHeight;
      cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); cx.lineCap = cx.lineJoin = 'round';
      K = []; const sh = W < 700 ? 74 : 92, vys = H - $('.stol', sek).offsetHeight + 30;
      for (let r = 0, y = 26; y < vys; y += sh * .82, r++) for (let x = (r % 2 ? sh / 2 : 0) - 10; x < W + 40; x += sh)
        K.push({ x: x + (slu() - .5) * 34, y: y + (slu() - .5) * 30, a: slu() * 6.283, L: 66 + slu() * 46, z: slu() < .5 ? 1 : -1, k: 1, c: 1, v: 0, w: 2.2 + slu() * 1.3 });
      const S = stroki(); K = K.filter(p => !zadel(p, S)); risuj();
    }
    function risuj() {
      cx.clearRect(0, 0, W, H);
      for (const p of K) {
        let x = p.x, y = p.y; const ds = p.L / SH, q = p.z * ZAV * p.k;
        cx.beginPath(); cx.moveTo(x, y);
        for (let i = 0; i < SH; i++) { const t = p.a + q * LN[i]; x += Math.cos(t) * ds; y += Math.sin(t) * ds; cx.lineTo(x, y); }
        cx.lineWidth = p.w; cx.strokeStyle = p.k < .985 ? '#B5CCE2' : '#CFDFEE'; cx.stroke();
      }
    }
    function cheshi(x, y, dx, dy, R) {
      const s = Math.hypot(dx, dy); if (s < .4) return; const na = Math.atan2(dy, dx);
      for (const p of K) {
        const d = Math.hypot(p.x - x, p.y - y); if (d > R) continue;
        p.c = 0; p.do = performance.now() + 900 + slu() * 900;
        const sm = (1 - d / R) * .5; let r = (na - p.a) % 6.283; if (r > Math.PI) r -= 6.283; if (r < -Math.PI) r += 6.283; p.a += r * sm;
      }
    }
    function kadr(t) {
      const dt = Math.min(.034, (t - prosh) / 1000 || .016); prosh = t; let zhiv = false;
      if (avto) { // один проход расчёской при загрузке: слева направо поперёк экрана
        const f = zazhim((t - avto) / 2300, 0, 1), px = mx, py = my;
        mx = -80 + (W + 200) * f; my = H * .3 + Math.sin(f * 5.4) * H * .15; cheshi(mx, my, mx - px, my - py, 150);
        if (mysh || f < 1) { greben.style.opacity = f > .02 && f < .98 ? 1 : 0; polozhi(mx, my, mx - px, my - py); }
        if (f >= 1) avto = 0; zhiv = true;
      }
      for (const p of K) {
        if (p.c < 1 && t > p.do) p.c = 1;
        const zh = p.c ? 26 : 150, zt = p.c ? 5.4 : 21; // завивается медленно и с пружинкой, распрямляется быстро
        p.v += (zh * (p.c - p.k) - zt * p.v) * dt; p.k += p.v * dt;
        if (Math.abs(p.c - p.k) > .002 || Math.abs(p.v) > .004 || p.c < 1) zhiv = true; else { p.k = p.c; p.v = 0; }
      }
      risuj(); if (zhiv) requestAnimationFrame(kadr); else ydet = false;
    }
    const pusk = () => { if (!ydet) { ydet = true; prosh = performance.now(); requestAnimationFrame(kadr); } };
    const polozhi = (x, y, dx) => { vx += (dx - vx) * .2; greben.style.transform = `translate(${x - 37}px,${y - 10}px) rotate(${zazhim(vx * 1.6, -28, 28)}deg)`; };
    addEventListener('resize', () => { if (sek.clientWidth !== W || Math.abs(sek.clientHeight - H) > 90) razmer(); });
    razmer(); document.fonts?.ready.then(razmer);
    if (tiho) return;
    sek.addEventListener('pointermove', e => {
      if (avto) return; const b = sek.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (mx > -900) { cheshi(x, y, x - mx, y - my, e.pointerType === 'mouse' ? 104 : 80); pusk(); }
      if (e.pointerType === 'mouse') { const nad = e.target.closest('a,button,h1,p,.geroj-foto img'); greben.style.opacity = nad ? 0 : 1; polozhi(x, y, x - mx); }
      mx = x; my = y;
    }, { passive: true });
    sek.addEventListener('pointerleave', () => { greben.style.opacity = 0; mx = my = -999; });
    setTimeout(() => { mx = -80; my = H * .3; avto = performance.now(); pusk(); }, 700);
  })();

  /* ---------- круговая карусель ---------- */
  (() => {
    const box = $('.kolco'), set = $('.kolco-set'), kar = $$('.karta', set), okn = $$('.okoshki button'), fraza = $('#prichina');
    const n = kar.length, shag = 360 / n; let R = 400, i = 0, ugol = 0, tyan = null, sdvig = 0, taimer = 0, naVidu = false, pauza = false;
    // крутим каждую карточку, а не общую рамку: когда рамка стоит ребром (90° и 270°), Chrome не ловит клики внутри неё
    const polozhi = () => kar.forEach((k, j) => { k.style.transform = `translateZ(${-R}px) rotateY(${ugol + j * shag}deg) translateZ(${R}px)`; });
    function razmer() { R = Math.round(kar[0].offsetWidth / 2 / Math.tan(Math.PI / n) * (innerWidth < 700 ? 1.13 : 1.4)); polozhi(); }
    function pokazhi(j, krut = true) {
      i = (j % n + n) % n; if (krut) { const cel = -i * shag; ugol = cel + 360 * Math.round((ugol - cel) / 360); }
      kar.forEach((k, m) => { const d = Math.min((m - i + n) % n, (i - m + n) % n); k.dataset.m = d; k.tabIndex = d ? -1 : 0; k.setAttribute('aria-hidden', d ? 'true' : 'false'); });
      okn.forEach((o, m) => o.setAttribute('aria-pressed', m === i)); fraza.textContent = okn[i].dataset.t;
      const li = okn[i].parentElement, ol = li.parentElement; if (ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: li.offsetLeft - ol.offsetLeft - 18, behavior: 'smooth' });
      polozhi();
    }
    const dalshe = k => { ugol -= k * shag; pokazhi(i + k, false); zavod(); };
    function zavod() { clearInterval(taimer); if (!tiho) taimer = setInterval(() => { if (naVidu && !pauza && !tyan && !$('dialog[open]')) { ugol -= shag; pokazhi(i + 1, false); } }, 4600); }
    $('#k-l').onclick = () => dalshe(-1); $('#k-r').onclick = () => dalshe(1);
    okn.forEach((o, m) => o.addEventListener('click', () => { let d = (m - i + n) % n; if (d > n / 2) d -= n; dalshe(d); }));
    box.addEventListener('pointerdown', e => { if (e.button) return; tyan = { x: e.clientX, u: ugol }; sdvig = 0; });
    addEventListener('pointermove', e => {
      if (!tyan) return; const dx = e.clientX - tyan.x; sdvig = Math.max(sdvig, Math.abs(dx));
      if (sdvig > 6) { box.classList.add('tyanut'); ugol = tyan.u + dx * .16; const j = (Math.round(-ugol / shag) % n + n) % n; j !== i ? pokazhi(j, false) : polozhi(); }
    });
    const otpusti = () => { if (!tyan) return; tyan = null; box.classList.remove('tyanut'); if (sdvig > 6) { pokazhi(Math.round(-ugol / shag)); zavod(); } };
    addEventListener('pointerup', otpusti); addEventListener('pointercancel', otpusti);
    kar.forEach((k, m) => k.addEventListener('click', e => { if (sdvig > 6) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (m !== i) { e.stopImmediatePropagation(); okn[m].click(); } }));
    box.addEventListener('mouseenter', () => { pauza = true; }); box.addEventListener('mouseleave', () => { pauza = false; });
    box.addEventListener('focusin', () => { pauza = true; }); box.addEventListener('focusout', () => { pauza = false; });
    vidno(box, v => { naVidu = v; }); addEventListener('resize', razmer); razmer(); pokazhi(0); zavod();
  })();

  /* ---------- музыка: тихая шкатулка, звук рождается в браузере, файлов и прав не нужно ---------- */
  (() => {
    const kn = $('#muzyka'); let ac, gr, tm, shag = 0;
    const N = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66], U = [0, 2, 4, 5, 4, 2, 3, 1, 0, 3, 5, 6, 5, 3, 4, 2], B = [130.81, 174.61, 196, 146.83];
    const nota = (f, t, g, d, v = 'sine') => { const o = ac.createOscillator(), a = ac.createGain(); o.type = v; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .012); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(gr); o.start(t); o.stop(t + d + .05); };
    const takt = () => { const t = ac.currentTime + .06, f = N[U[shag % 16]]; nota(f, t, .16, 1.7); nota(f * 2.01, t, .035, .9); if (shag % 4 === 0) { const b = B[(shag / 4 | 0) % 4]; nota(b, t, .1, 2.6, 'triangle'); nota(b * 1.5, t, .05, 2.4); } shag++; };
    kn.onclick = () => {
      const v = kn.getAttribute('aria-pressed') !== 'true'; kn.setAttribute('aria-pressed', v); kn.textContent = v ? 'Выключить музыку' : 'Включить музыку';
      if (v) { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); gr = ac.createGain(); gr.gain.value = .5; gr.connect(ac.destination); takt(); tm = setInterval(takt, 420); }
      else { clearInterval(tm); gr.gain.linearRampToValueAtTime(0, ac.currentTime + .5); }
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden && kn.getAttribute('aria-pressed') === 'true') kn.click(); });
  })();

  /* ---------- круглое видео ---------- */
  (() => {
    const kn = $('#video'), v = $('video', kn), hod = $('.hod', kn); let sam = true;
    const podpis = () => kn.setAttribute('aria-label', v.paused ? 'Запустить видео' : 'Остановить видео');
    v.addEventListener('timeupdate', () => { hod.style.strokeDashoffset = 100 - 100 * (v.currentTime / (v.duration || 1)); });
    v.addEventListener('play', podpis); v.addEventListener('pause', podpis);
    kn.onclick = () => { sam = v.paused; v.paused ? v.play().catch(() => { }) : v.pause(); };
    if (tiho) { sam = false; podpis(); }
    vidno(kn, z => { if (z && sam) v.play().catch(() => { }); else if (!z) v.pause(); }, '80px');
  })();

  /* ---------- ленты: породы, мастера, отзывы ---------- */
  $$('.str[data-list]').forEach(kn => {
    const l = document.getElementById(kn.dataset.list), k = +kn.dataset.k;
    kn.addEventListener('click', () => l.scrollBy({ left: k * Math.max(l.firstElementChild.offsetWidth, l.clientWidth * .78), behavior: tiho ? 'auto' : 'smooth' }));
    const krai = () => { kn.disabled = k < 0 ? l.scrollLeft < 6 : l.scrollLeft > l.scrollWidth - l.clientWidth - 6; l.style.setProperty(k < 0 ? '--ml' : '--mr', kn.disabled || innerWidth < 641 ? '0px' : '56px'); };
    l.addEventListener('scroll', krai, { passive: true }); addEventListener('resize', krai); krai(); setTimeout(krai, 800);
  });
  if (mysh) $$('.stroj,.lenta').forEach(l => { // тянуть мышкой
    let s = null, d = 0;
    l.addEventListener('pointerdown', e => { if (e.button || e.pointerType !== 'mouse') return; s = { x: e.clientX, l: l.scrollLeft }; d = 0; });
    addEventListener('pointermove', e => { if (!s) return; const dx = e.clientX - s.x; d = Math.max(d, Math.abs(dx)); if (d > 6) { l.style.scrollSnapType = 'none'; l.style.cursor = 'grabbing'; l.scrollLeft = s.l - dx; } });
    addEventListener('pointerup', () => { if (!s) return; s = null; l.style.scrollSnapType = l.style.cursor = ''; });
    l.addEventListener('click', e => { if (d > 6) { e.preventDefault(); e.stopPropagation(); d = 0; } }, true);
    l.addEventListener('dragstart', e => e.preventDefault());
  });

  /* ---------- поиск породы и цена ---------- */
  (() => {
    const P = window.PRAJS, VH = window.VHODIT, pole = $('#poroda'), sp = $('#spis'), cena = $('#cena'); let nash = [], tek = -1;
    const DRUG = { 'лабрадудель': 'лабрадудль', 'шпиц': 'шпиц', 'йорк': 'йоркширский', 'корги': 'корги', 'вести': 'вест-хайленд', 'вестик': 'вест-хайленд', 'кавалер': 'кавалер', 'хаски': 'хаски', 'алабай': '', 'дворняга': 'метис', 'дворняжка': 'метис', 'беспородная': 'метис', 'померанец': 'немецкий шпиц', 'королевский': 'стандартный', 'большой пудель': 'стандартный пудель', 'карликовый': 'миниатюрный', 'овчарка': 'овчарка', 'ретривер': 'ретривер', 'лабрадор': 'лабрадор', 'той терьер': 'той-терьер', 'сибаину': 'сиба ину', 'сиба-ину': 'сиба ину', 'самоедская': 'самоед', 'джек рассел': 'джек-рассел', 'кокер': 'кокер', 'ризен': 'ризеншнауцер', 'цверг': 'цвергшнауцер', 'мальтийская': 'мальтезе', 'болонка': 'болонка', 'ши тцу': 'ши-тцу', 'стафф': 'стаффордширский' };
    const norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[«»"]/g, '').trim();
    const chas = t => t ? (/^1$/.test(t) ? t + ' час' : t + (/(^|–)(1,5|2|2,5|3|3,5|4|4,5)$/.test(t) ? ' часа' : ' часов')) : '';
    const strok = (a, m, c) => `<div><dt>${a}${m ? `<small>${m}</small>` : ''}</dt><dd>${c}\u00a0₽</dd></div>`;
    function pokazhi(e) {
      const chto = e.c0 || 'Комплекс у мастера студии';
      cena.innerHTML = `<h4>${e.n}</h4><dl>${strok(chto, chas(e.t), e.c)}${e.c2 ? strok(e.c2n, chas(e.t2), e.c2) : ''}${e.a ? strok('У Анны Бардышевой', '', e.a) : ''}${e.g ? strok('Гигиенический уход', chas(e.gt) + ', без стрижки по корпусу', e.g) : ''}</dl><p>В комплекс входят ${VH[e.v]}. Колтуны отдельно, 3\u00a0500\u00a0₽ за час.</p><button class="kn kn-t" data-zapis="${e.n}">Записаться</button>`;
      $$('.eshche button').forEach(b => b.setAttribute('aria-pressed', b.dataset.por === e.n));
    }
    const po = n => { const g = norm(n).replace(/\u00a0/g, ' '); return P.find(e => norm(e.n) === g); };
    function ishchi() {
      const q = norm(pole.value); if (!q) return zakroj();
      const z = DRUG[Object.keys(DRUG).find(k => q === k || (k.length > 4 && k.startsWith(q) && q.length > 4)) || ''] || q, sl = z.split(/[\s-]+/);
      nash = P.filter(e => { const w = norm(e.n); return sl.every(s => w.split(/[\s(/-]+/).some(x => x.startsWith(s)) || w.includes(z)); }).slice(0, 9); tek = -1;
      sp.innerHTML = nash.length ? nash.map((e, i) => `<li role="option" id="v${i}" aria-selected="false">${e.n}</li>`).join('') : '<li class="net">Такой строки в прайсе нет. Позвоните, назовём цену: 8\u00a0(495)\u00a0740-87-36</li>';
      sp.hidden = false; pole.setAttribute('aria-expanded', 'true');
    }
    const zakroj = () => { sp.hidden = true; pole.setAttribute('aria-expanded', 'false'); pole.removeAttribute('aria-activedescendant'); };
    const vyberi = e => { if (!e) return; pole.value = e.n; pokazhi(e); zakroj(); };
    pole.addEventListener('input', ishchi); pole.addEventListener('focus', () => pole.value && pole.select());
    pole.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (sp.hidden) ishchi(); if (!nash.length) return; e.preventDefault(); tek = (tek + (e.key === 'ArrowDown' ? 1 : -1) + nash.length) % nash.length; $$('li', sp).forEach((l, i) => { l.setAttribute('aria-selected', i === tek); if (i === tek) l.scrollIntoView({ block: 'nearest' }); }); pole.setAttribute('aria-activedescendant', 'v' + tek); }
      else if (e.key === 'Enter') { e.preventDefault(); vyberi(nash[Math.max(0, tek)]); } else if (e.key === 'Escape') zakroj();
    });
    sp.addEventListener('pointerdown', e => { const l = e.target.closest('[role=option]'); if (l) { e.preventDefault(); vyberi(nash[+l.id.slice(1)]); } });
    pole.addEventListener('blur', () => setTimeout(zakroj, 120));
    $$('.eshche button').forEach(b => b.addEventListener('click', () => { const e = po(b.dataset.por); pole.value = ''; e && pokazhi(e); }));
    pokazhi(po('Самоед') || P[0]);
  })();

  /* ---------- до и после ---------- */
  (() => {
    const sh = $('#shtorka'), r = $('input', sh), d = $('.do', sh), p = $('.po', sh), bd = $('.birka-do', sh), bp = $('.birka-po', sh); let ruk = false, an = 0;
    const stav = v => { sh.style.setProperty('--x', v + '%'); bp.style.opacity = v < 16 ? 0 : 1; bd.style.opacity = v > 86 ? 0 : 1; };
    r.addEventListener('input', () => { ruk = true; cancelAnimationFrame(an); stav(+r.value); });
    function provedi(ot, k, ms) { cancelAnimationFrame(an); if (tiho) { r.value = k; return stav(k); } const t0 = performance.now(); (function f(t) { const q = zazhim((t - t0) / ms, 0, 1), v = ot + (k - ot) * (1 - Math.pow(1 - q, 3)); r.value = v; stav(v); if (q < 1) an = requestAnimationFrame(f); })(t0); }
    $$('.dp-spis button').forEach(b => b.addEventListener('click', () => {
      $$('.dp-spis button').forEach(x => x.setAttribute('aria-pressed', x === b)); const k = b.dataset.p, im = $('b', b).textContent;
      Promise.all([[d, 'do', ' до груминга'], [p, 'po', ' после груминга']].map(([el, s, t]) => { const n = new Image(); n.src = `img/dp-${k}-${s}.webp`; return (n.decode ? n.decode() : Promise.resolve()).catch(() => { }).then(() => { el.src = n.src; el.alt = im + t; }); })).then(() => provedi(6, 62, 1500));
    }));
    let raz = false; vidno(sh, v => { if (v && !raz && !ruk) { raz = true; provedi(2, 52, 1900); } }, '-25% 0px'); if (!tiho) stav(2);
  })();

  /* ---------- галерея и просмотр фото ---------- */
  (() => {
    const okno = $('#foto'), img = $('img', okno), pod = $('figcaption', okno); let sp = [], i = 0;
    const stav = j => { i = (j + sp.length) % sp.length; img.src = sp[i].dataset.full; img.alt = pod.textContent = sp[i].dataset.pod; };
    const otkr = (s, el) => { sp = s; stav(s.indexOf(el)); okno.showModal(); };
    $$('.karta').forEach(k => k.addEventListener('click', () => otkr($$('.karta'), k)));
    $$('.setka button').forEach(k => k.addEventListener('click', () => otkr($$('.setka li:not([hidden]) button'), k)));
    $('.nazad', okno).onclick = () => stav(i - 1); $('.dalshe', okno).onclick = () => stav(i + 1);
    okno.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') stav(i - 1); if (e.key === 'ArrowRight') stav(i + 1); });
    let sx = null; okno.addEventListener('pointerdown', e => { sx = e.clientX; });
    okno.addEventListener('pointerup', e => { if (sx === null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 46) stav(i + (d < 0 ? 1 : -1)); else if (!e.target.closest('button,img')) okno.close(); });
    $$('.filtr button').forEach(b => b.addEventListener('click', () => {
      $$('.filtr button').forEach(x => x.setAttribute('aria-pressed', x === b));
      const f = () => { $('#setka').classList.toggle('f', !!b.dataset.g); $$('.setka li').forEach(l => { l.hidden = !!b.dataset.g && l.dataset.g !== b.dataset.g; }); };
      document.startViewTransition && !tiho ? document.startViewTransition(f) : f();
    }));
  })();

  /* ---------- окна записи и мастера ---------- */
  const zap = $('#zapis'), mas = $('#master');
  function zapis(chto) {
    const m = /^к мастеру: (.+)/.exec(chto || ''), t = m ? `Мастер: ${m[1]}.` : chto ? `Порода: ${chto}.` : '';
    $('#z-h').textContent = 'Запись на груминг'; $('#z-t').textContent = (t ? t.replace(/(\d) (см|кг)/g, '$1\u00a0$2') + ' ' : '') + 'Позвоните или напишите, Женя подберёт удобное время. Работаем каждый день с\u00a010 до\u00a020.';
    $('#z-wa').href = 'https://wa.me/79257408736?text=' + encodeURIComponent('Здравствуйте! Хочу записаться на груминг.' + (t ? ' ' + t : '')); mas.open && mas.close(); zap.showModal();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-zapis]'); if (b) zapis(b.dataset.zapis.replace(/\u00a0/g, ' ')); });
  $$('.master button').forEach(b => b.addEventListener('click', () => {
    const [f, im, t, u, fon] = window.MASTERA[+b.dataset.m]; $('#m-f').src = `img/${f}.webp`; $('#m-f').alt = im; $('.lico', mas).style.setProperty('--f', fon); $('#m-h').textContent = im; $('#m-t').textContent = t;
    $('#m-p').href = u; $('#m-p').hidden = !/portfolio/.test(u); $('#m-p').style.display = /portfolio/.test(u) ? 'inline-block' : 'none'; $('#m-z').onclick = () => zapis('к мастеру: ' + im); $('#m-z').style.display = /Евгения/.test(im) ? 'none' : ''; mas.showModal();
  }));
  $$('dialog').forEach(d => { $('.zakr', d).addEventListener('click', () => d.close()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); });

  /* ---------- круглая кнопка катится вместе с прокруткой, карта грузится, когда до неё дошли ---------- */
  const shar = $('.shar'); let zhdem = false;
  if (!tiho) addEventListener('scroll', () => { if (!zhdem) { zhdem = true; requestAnimationFrame(() => { shar.style.setProperty('--r', scrollY * .16 % 360 + 'deg'); zhdem = false; }); } }, { passive: true });
  $$('iframe[data-src]').forEach(f => vidno(f, v => { if (v && !f.src) f.src = f.dataset.src; }, '500px'));
})();
