// Смотровые ямы: выбор длины, чертёж в масштабе, цены трёх производителей.
// Цены живут в таблице на странице (data-p, data-o, data-w, data-i), скрипт читает их оттуда.
// Рядом лежит ceny.csv: если хозяин поправил цену в Excel, страница возьмёт новую из файла.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NB = '\u00a0', rub = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NB);
  const metry = l => String(l / 1000).replace('.', ',') + NB + 'м';
  const IMYA = { titan: 'ТИТАН', tokos: 'ТОКОС', gudpit: 'ГУДПИТ' };

  // ---------- данные из таблицы ----------
  const DATA = {};
  const prochti = () => $$('#tab tbody tr').forEach(tr => {
    const o = DATA[tr.dataset.l] = {};
    $$('td[data-p]', tr).forEach(td => {
      const d = td.dataset;
      o[d.m] = { p: +d.p, o: +d.o, w: d.w, i: +d.i, ot: d.ot === '1' };
    });
  });
  prochti();
  // файл цен: Excel сохраняет CSV то в UTF-8, то в windows-1251, понимаем оба
  const izFajla = async () => {
    if (!/^http/.test(location.protocol)) return;
    const r = await fetch('ceny.csv', { cache: 'no-cache' }); if (!r.ok) return;
    const b = await r.arrayBuffer(); let t = new TextDecoder('utf-8').decode(b); if (t.includes('\ufffd')) t = new TextDecoder('windows-1251').decode(b);
    const chislo = s => +String(s || '').replace(/[^\d]/g, '') || 0, kto = Object.fromEntries(Object.entries(IMYA).map(([k, v]) => [v, k])); let n = 0;
    t.split(/\r?\n/).slice(1).forEach(s => {
      const [marka, l, p, o, w, i, ot] = s.split(/[;\t]/).map(x => x.trim()), m = kto[(marka || '').toUpperCase()];
      const td = m && $(`#tab tr[data-l="${chislo(l)}"] td[data-m="${m}"]`); if (!td || !chislo(p)) return;
      const d = td.dataset, novoe = { p: chislo(p), o: chislo(o), w: w || '', i: chislo(i), ot: ot === '1' ? '1' : '0' };
      if (Object.keys(novoe).some(k => String(novoe[k]) !== (d[k] ?? ''))) { Object.assign(d, novoe); td.textContent = rub(novoe.p); td.className = ''; n++; }
    });
    if (n) { prochti(); ceny(); }
  };

  const S = { l: 5000, m: 'titan', hochu: 'titan', mont: false }; // hochu: кого выбрал человек, m: у кого эта длина есть

  // ---------- рисунки машин, сантиметры, земля = 0, вверх минус ----------
  const koleso = (x, r) => `<g transform="translate(${x},${-r})"><circle class="shina" r="${r}"/><circle class="disk" r="${r * .6}"/><circle class="shina" r="${r * .16}"/></g>`;

  const legk = `
   <path class="kuz" d="M-214,-30C-221,-40 -222,-58 -219,-78C-217,-92 -212,-100 -205,-106L-182,-137C-175,-146 -163,-150 -146,-151C-100,-154 -40,-154 0,-149C28,-145 52,-130 90,-104C138,-100 182,-92 203,-79C216,-70 220,-55 219,-42C218,-32 213,-27 204,-26L179,-25A42,42 0 1 0 97,-25L-91,-22A42,42 0 1 0 -173,-25Z"/>
   <path class="okno" d="M-37,-107L-37,-142C-16,-143 0,-142 12,-138C32,-131 54,-118 71,-107Z"/>
   <path class="okno" d="M-47,-107L-47,-142L-112,-142L-117,-107Z"/>
   <path class="okno" d="M-127,-107L-122,-142C-143,-142 -157,-140 -163,-133L-183,-107Z"/>
   <path class="lin" d="M-42,-107L-42,-30M-122,-107C-126,-84 -112,-70 -98,-52M76,-105C80,-86 78,-62 74,-34M-212,-60L-176,-60M181,-52L216,-52"/>
   <path class="lin" d="M-104,-92L-86,-92M-24,-92L-6,-92"/>
   <path class="fara" d="M190,-84C202,-80 210,-74 214,-66L196,-68Z"/><path class="stop" d="M-219,-90L-206,-103L-200,-84L-219,-80Z"/>
   ${koleso(138, 33)}${koleso(-132, 33)}`;

  const gruz = len => {
    const h = len / 2, c = h - 195, rear = len > 900 ? [-h + 150, -h + 262] : [-h + 185];
    let s = '';
    for (let x = -h + 110; x < h - 230; x += 110) s += `M${x},-335V-88`;
    return `
   <rect class="lin" x="${-h + 12}" y="-88" width="${len - 90}" height="16"/>
   <rect class="kuz" x="${-h}" y="-335" width="${len - 208}" height="247"/><path class="lin tih" d="${s}"/>
   <rect class="kuz" x="${c - 150}" y="-76" width="96" height="42" rx="7"/>
   <path class="kuz" d="M${c},-46L${c},-262C${c},-271 ${c + 6},-276 ${c + 14},-276L${c + 110},-276C${c + 132},-276 ${c + 143},-268 ${c + 151},-247L${c + 180},-168C${c + 188},-150 ${c + 193},-138 ${c + 194},-118L${c + 195},-58C${c + 195},-49 ${c + 190},-44 ${c + 181},-44L${c + 152},-44A57,57 0 1 0 ${c + 38},-44Z"/>
   <path class="okno" d="M${c + 58},-250L${c + 108},-250C${c + 123},-250 ${c + 130},-244 ${c + 136},-229L${c + 160},-166L${c + 58},-166Z"/>
   <path class="lin" d="M${c + 50},-262V-108M${c + 64},-146H${c + 84}"/><path class="fara" d="M${c + 178},-100L${c + 194},-100L${c + 194},-82L${c + 176},-82Z"/>
   ${koleso(c + 95, 50)}${rear.map(x => koleso(x, 50)).join('')}`;
  };

  const fura = (() => {
    let s = '';
    for (let x = -655; x < 520; x += 170) s += `M${x},-400V-125`;
    return `
   <rect class="kuz" x="-825" y="-400" width="1360" height="275"/><path class="lin tih" d="${s}"/>
   <path class="lin" d="M-825,-111H535M-290,-92H150M-290,-70H150M-825,-125V-60H-790M176,-111V-30M190,-111V-30M168,-30H198"/>
   <rect class="kuz" x="250" y="-104" width="345" height="16"/><rect class="kuz" x="450" y="-90" width="110" height="50" rx="8"/>
   <path class="kuz" d="M595,-46L595,-352C595,-374 606,-385 628,-386L770,-386C788,-386 798,-377 802,-360L821,-250C825,-233 826,-220 826,-205L826,-62C826,-52 820,-46 810,-46L784,-46A60,60 0 1 0 666,-46Z"/>
   <path class="okno" d="M650,-322L764,-322C777,-322 783,-317 786,-304L802,-226L650,-226Z"/>
   <path class="lin" d="M640,-334V-120M654,-206H680"/><path class="fara" d="M804,-108L825,-108L825,-88L802,-88Z"/>
   ${koleso(725, 52)}${koleso(365, 52)}${[-640, -505, -370].map(x => koleso(x, 52)).join('')}`;
  })();

  // человек стоит на дне, руки подняты к днищу
  const chel = `<g class="chel"><path d="M-9,-7L-8,-42L-1,-78M11,-7L11,-44L3,-78" stroke-width="14"/><path d="M1,-84L4,-120" stroke-width="27"/>
   <path d="M4,-126L25,-127L31,-157M0,-126L-19,-137L-13,-163" stroke-width="9"/></g><circle class="golova" cx="6" cy="-149" r="11.5"/><path class="kluch" d="M31,-157L35,-171"/>`;

  const garazh = `<path class="stena" d="M-345,0V-262H-362V-282H362V-262H345V0H320V-262H-320V0Z"/>`;

  // ---------- какой вид нужен для длины ----------
  const vid = l => l <= 5000 ? { w: 740, up: 292, dn: 248, m: 'legk', t: 'Гараж 6,4 м, машина 4,4 м' }
    : l <= 8000 ? { w: 1010, up: 352, dn: 264, m: 'g8', t: 'Грузовик 8 м' }
    : l <= 10000 ? { w: 1200, up: 352, dn: 274, m: 'g10', t: 'Грузовик 10 м' }
    : { w: 1860, up: 420, dn: 312, m: 'fura', t: 'Автопоезд 16,5 м' };

  const svg = $('#ch');
  svg.innerHTML = `
   <defs>
    <pattern id="grunt" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#f7f4ef"/><path d="M0,0V9" stroke="#d3cabd" stroke-width="1.4"/></pattern>
    <pattern id="pesok" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#f3c94f"/><g fill="#b98a14"><circle cx="3" cy="4" r="1"/><circle cx="10" cy="2" r=".8"/><circle cx="7" cy="9" r="1"/><circle cx="12" cy="12" r=".8"/><circle cx="2" cy="12" r=".7"/></g></pattern>
    <pattern id="beton" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#e3e6e9"/><path d="M4,5l3,5h-6zM15,14l3,4h-5z" fill="none" stroke="#9aa2aa" stroke-width=".9"/><g fill="#9aa2aa"><circle cx="14" cy="5" r=".9"/><circle cx="6" cy="17" r=".9"/><circle cx="19" cy="8" r=".8"/></g></pattern>
   </defs>
   <g id="fon"></g>
   <g id="mir"><g data-v="gar">${garazh}</g></g>
   <g id="yama"></g>
   <g id="mir2"><g id="lyudi">${chel}</g><g data-v="legk">${legk}</g><g data-v="g8">${gruz(800)}</g><g data-v="g10">${gruz(1000)}</g><g data-v="fura">${fura}</g></g>
   <g id="razm"></g>`;

  const now = { L: 500, w: 740, up: 292, dn: 236, v: { gar: 1, legk: 1, g8: 0, g10: 0, fura: 0 } };
  let raf = 0;

  function risuy() {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    const k = Math.min(W / now.w, H / (now.up + now.dn)), cx = W / 2;
    const gy = H - now.dn * k - Math.max(0, (H - (now.up + now.dn) * k)) * .45;
    const L = now.L, x0 = cx - L / 2 * k, x1 = cx + L / 2 * k, gl = 160 * k, st = 10 * k, r = n => n.toFixed(1);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pol = 14 * k, b = 15 * k, bor = 10 * k;
    $('#fon').innerHTML = `
     <rect x="0" y="${r(gy)}" width="${W}" height="${r(H - gy)}" fill="url(#grunt)"/>
     <path d="M${r(x0 - bor - b)},${r(gy)}H${r(x1 + bor + b)}V${r(gy + gl)}H${r(x0 - bor - b)}Z" fill="url(#beton)" stroke="#aab1b8" stroke-width="1"/>
     <rect x="${r(x0 - bor - b)}" y="${r(gy + gl)}" width="${r(L * k + 2 * (bor + b))}" height="${r(b)}" fill="url(#pesok)" stroke="#b98a14" stroke-width="1"/>
     <rect x="0" y="${r(gy)}" width="${r(x0 - bor)}" height="${r(pol)}" fill="#c3c9cf"/><rect x="${r(x1 + bor)}" y="${r(gy)}" width="${r(W - x1 - bor)}" height="${r(pol)}" fill="#c3c9cf"/>
     <path d="M0,${r(gy)}H${r(x0 - bor)}M${r(x1 + bor)},${r(gy)}H${W}" stroke="#1b2025" stroke-width="1.6"/>`;
    // яма: корпус, рёбра, арматура у ГУДПИТ
    const n = Math.max(2, Math.round(L / 50)); let reb = '', arm = '';
    for (let i = 1; i < n; i++) { const x = r(x0 + (x1 - x0) * i / n); reb += `M${x},${r(gy + 3)}V${r(gy + gl - st)}`; }
    if (S.m === 'gudpit') for (let i = 1; i < 5; i++) { const y = r(gy + gl * i / 5); arm += `M${r(x0 - bor)},${y}H${r(x1 + bor)}`; }
    $('#yama').innerHTML = `
     <rect x="${r(x0 - bor)}" y="${r(gy)}" width="${r(L * k + 2 * bor)}" height="${r(gl)}" fill="#fff" stroke="#f56900" stroke-width="1.2"/>
     <rect x="${r(x0)}" y="${r(gy + gl - st)}" width="${r(L * k)}" height="${r(st)}" fill="url(#beton)" stroke="#aab1b8" stroke-width="1"/>
     <path d="${reb}" stroke="#f56900" stroke-width="1.2" opacity=".5"/>${arm ? `<path d="${arm}" stroke="#1b2025" stroke-width="1.4" stroke-dasharray="7 3" opacity=".6"/>` : ''}
     <path d="M${r(x0 - bor - 5)},${r(gy)}H${r(x1 + bor + 5)}M${r(x0)},${r(gy)}V${r(gy + gl)}H${r(x1)}V${r(gy)}" fill="none" stroke="#f56900" stroke-width="${k < .3 ? 3 : 4.5}"/>`;
    for (const id of ['#mir', '#mir2']) $(id).setAttribute('transform', `translate(${r(cx)},${r(gy)}) scale(${k.toFixed(4)})`);
    $('#lyudi').setAttribute('transform', `translate(${r(Math.min(L / 2 - 62, 40))},150)`);
    $$('[data-v]', svg).forEach(g => { const o = now.v[g.dataset.v]; g.style.opacity = o; g.style.display = o < .01 ? 'none' : ''; });
    // размеры
    const uz = W < 560, y = gy + gl + b + (uz ? 15 : 24), fs = uz ? 15 : 21;
    const xr = x1 + bor + b + (uz ? 11 : 24), mesto = W - xr > (uz ? 44 : 74);
    $('#razm').innerHTML = `
     <path d="M${r(x0)},${r(gy + gl + 4)}V${r(y + 7)}M${r(x1)},${r(gy + gl + 4)}V${r(y + 7)}M${r(x0)},${r(y)}H${r(x1)}M${r(x0 - 5)},${r(y + 5)}l10,-10M${r(x1 - 5)},${r(y + 5)}l10,-10" class="rl"/>
     <text x="${r(cx)}" y="${r(y + fs + 5)}" font-size="${fs}" text-anchor="middle" class="rt">${rub(Math.round(L) * 10)} мм</text>` +
     (mesto ? `<path d="M${r(x1 + 4)},${r(gy + gl)}H${r(xr + 7)}M${r(xr)},${r(gy)}V${r(gy + gl)}M${r(xr - 5)},${r(gy + 5)}l10,-10M${r(xr - 5)},${r(gy + gl + 5)}l10,-10" class="rl"/>
     <text x="${r(xr + 9)}" y="${r(gy + gl / 2 + 5)}" font-size="${uz ? 13 : 16}" class="rt">1${NB}500</text>` : '');
  }

  const tiho = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function kVidu(srazu) {
    const v = vid(S.l), a = { L: now.L, w: now.w, up: now.up, dn: now.dn, v: { ...now.v } };
    const z = { L: S.l / 10, w: v.w, up: v.up, dn: v.dn, v: { gar: 0, legk: 0, g8: 0, g10: 0, fura: 0 } };
    z.v[v.m] = 1; if (v.m === 'legk') z.v.gar = 1;
    cancelAnimationFrame(raf);
    const t0 = performance.now(), T = srazu || tiho ? 0 : 520;
    const shag = t => {
      const q = T ? Math.min(1, (t - t0) / T) : 1, e = q < .5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2;
      for (const p of ['L', 'w', 'up', 'dn']) now[p] = a[p] + (z[p] - a[p]) * e;
      for (const p in z.v) now.v[p] = a.v[p] + (z.v[p] - a.v[p]) * Math.min(1, Math.max(0, z.v[p] > a.v[p] ? e * 2 - 1 : e * 2));
      risuy(); if (q < 1) raf = requestAnimationFrame(shag);
    };
    T ? raf = requestAnimationFrame(shag) : shag(0);
    $('#pod').textContent = 'Длина ямы и машина в одном масштабе. ' + v.t + '. Колёса стоят на полу по бокам ямы';
    svg.setAttribute('aria-label', `Чертёж в масштабе: яма длиной ${metry(S.l)}, глубиной 1,5 метра. ${v.t}`);
  }

  // ---------- цены ----------
  const summa = d => (d.ot ? 'от' + NB : '') + rub(d.p + d.i) + NB + '₽';
  function ceny() {
    $$('#tri article').forEach(a => {
      const m = a.dataset.m, d = DATA[S.l][m], c = $('.cena', a), b = $('.bylo', a), kn = $('.kn', a);
      a.classList.toggle('on', m === S.m);
      $('.ves', a).textContent = d ? (d.w ? d.w + NB + 'кг' : 'уточним') : 'по чертежу';
      $('.mo', a).textContent = d ? (d.i ? (d.ot ? 'от' + NB : '') + rub(d.i) + NB + '₽' : 'посчитаем') : 'посчитаем';
      if (!d) { c.innerHTML = '<small>По чертежу</small>'; b.textContent = `Готовой ${metry(S.l)} нет, сделают под вас`; kn.textContent = 'Узнать цену'; return; }
      kn.textContent = `Заказать ${IMYA[m]} ${metry(S.l)}`;
      if (S.mont && d.i) { c.textContent = summa(d); b.textContent = `яма ${rub(d.p)} + монтаж ${d.ot ? 'от' + NB : ''}${rub(d.i)}`; }
      else { c.textContent = rub(d.p) + NB + '₽'; b.innerHTML = S.mont ? 'монтаж посчитаем отдельно' : (d.o > d.p ? `<s>${rub(d.o)}${NB}₽</s> скидка ${Math.round((1 - d.p / d.o) * 100)}%` : ''); }
    });
    $$('#tab tbody tr').forEach(tr => tr.classList.toggle('on', +tr.dataset.l === S.l));
    const d = DATA[S.l][S.m];
    $('#itog').innerHTML = `<b>${IMYA[S.m]}, длина ${metry(S.l)}</b>` + (!d ? 'Изготовление по чертежу, цену посчитаем'
      : `Яма ${rub(d.p)}${NB}₽` + (S.mont ? (d.i ? `, монтаж ${d.ot ? 'от' + NB : ''}${rub(d.i)}${NB}₽` : ', монтаж посчитаем') : ', без монтажа'));
  }

  function postav(l, m) {
    if (l && DATA[l]) S.l = +l; if (m) S.hochu = m;
    S.m = m || (DATA[S.l][S.hochu] ? S.hochu : Object.keys(DATA[S.l])[0]);
    const r = $(`.dl input[value="${S.l}"]`); if (r) r.checked = true;
    ceny(); kVidu();
    history.replaceState(null, '', `#${S.m}-${S.l}`);
  }

  // ---------- события ----------
  $$('.dl input').forEach(i => i.addEventListener('change', () => { $('.dl').classList.add('vybrali'); postav(i.value); }));
  $('#mont').addEventListener('change', e => { S.mont = e.target.checked; ceny(); });
  $$('#tri article').forEach(a => a.addEventListener('click', e => {
    postav(0, a.dataset.m);
    if (e.target.closest('.kn')) $('#zayavka').scrollIntoView();
  }));
  $$('#tab tbody button').forEach(b => b.addEventListener('click', () => { postav(b.closest('tr').dataset.l); $('#vybor').scrollIntoView(); }));

  $('#ugl').addEventListener('click', () => { $('#itog').innerHTML = `<b>ТИТАН угловая, длина 3${NB}м</b>Яма 129${NB}500${NB}₽, без монтажа`; $('#zayavka').scrollIntoView(); });
  // угловая и Люкс считаются той же формой, только с названием
  let tip = '';
  $$('[data-svoi]').forEach(b => b.addEventListener('click', () => {
    tip = b.dataset.svoi; $('#svoi-h').textContent = tip + ': расчёт под свои размеры';
    $('#svoi').scrollIntoView({ block: 'center' }); $('#svoi').dl.focus({ preventScroll: true });
  }));
  // свои размеры: переносим их в заявку внизу
  $('#svoi').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, n = ['dl', 'sh', 'vy'].map(k => +f[k].value.replace(/\D/g, '')), o = $('#svoi-o');
    const malo = n.findIndex(x => !x), sm = n.findIndex(x => x && x < 400);
    ['dl', 'sh', 'vy'].forEach((k, i) => f[k].setAttribute('aria-invalid', !n[i] || n[i] < 400));
    if (malo > -1 || sm > -1) { o.textContent = malo > -1 ? 'Впишите длину, ширину и высоту' : 'Размеры нужны в миллиметрах: 4,5 метра это 4500'; f[['dl', 'sh', 'vy'][malo > -1 ? malo : sm]].focus(); return; }
    o.textContent = '';
    $('#itog').innerHTML = `<b>${tip || 'Свой размер'}: ${n.map(rub).join(' × ')}${NB}мм</b>Длина × ширина × высота, цену посчитаем`;
    $('#zayavka').scrollIntoView(); $('#forma').tel.focus({ preventScroll: true });
  });
  // видео грузится только по нажатию, до этого Rutube о посетителе не знает
  const kino = $('#kino');
  $$('.vidy button').forEach(b => b.addEventListener('click', () => { $('div', kino).innerHTML = `<iframe src="https://rutube.ru/play/embed/${b.dataset.r}/?autoStart=true" allow="autoplay; fullscreen" allowfullscreen title="${b.firstElementChild.textContent}"></iframe>`; kino.showModal(); }));
  $('button', kino).addEventListener('click', () => kino.close());
  kino.addEventListener('click', e => { if (e.target === kino) kino.close(); });
  kino.addEventListener('close', () => { $('div', kino).innerHTML = ''; });

  $('#forma').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, o = $('#otvet'), tel = f.tel.value.replace(/\D/g, '');
    const bad = tel.length < 10 ? 'Проверьте телефон: в номере не хватает цифр' : !f.sogl.checked ? 'Поставьте галочку согласия, без неё перезвонить нельзя' : '';
    f.tel.setAttribute('aria-invalid', tel.length < 10);
    o.className = 'otvet' + (bad ? ' oshibka' : '');
    o.textContent = bad || 'Это набросок, заявка никуда не ушла. На готовой странице она придёт к вам на почту.';
  });

  // ---------- поперечный разрез ----------
  (() => {
    const s = 2, X = 205, Y = 74, w = 90 * s, h = 150 * s, b = 15 * s, t = (x, y, txt, a = 'start') => `<text x="${x}" y="${y}" text-anchor="${a}" class="pt">${txt}</text>`;
    // на телефоне подписи короче, чтобы не резались
    const k = (x, y, dl, kr) => `<g class="shir">${t(x, y, dl)}</g><g class="uzk">${t(x, y, kr)}</g>`;
    const q = 10 * s, NY = Y + 44, NH = 32; // ниша
    $('#pop').innerHTML = `
     <rect x="0" y="${Y}" width="780" height="${440 - Y}" fill="url(#grunt)"/>
     <path d="M${X - q - b},${Y}H${X + w + q + b}V${Y + h}H${X - q - b}Z" fill="url(#beton)" stroke="#aab1b8"/>
     <rect x="${X - q - b}" y="${Y + h}" width="${w + 2 * (q + b)}" height="${b * .8}" fill="url(#pesok)" stroke="#b98a14" stroke-width="1"/>
     <rect x="0" y="${Y}" width="${X - q}" height="20" fill="#c3c9cf"/><rect x="${X + w + q}" y="${Y}" width="${780 - X - w - q}" height="20" fill="#c3c9cf"/>
     <path d="M0,${Y}H${X - q}M${X + w + q},${Y}H780" stroke="#1b2025" stroke-width="1.6"/>
     <rect x="${X - q}" y="${Y}" width="${w + 2 * q}" height="${h}" fill="#fff" stroke="#f56900" stroke-width="1.2"/>
     <rect x="${X}" y="${Y + h - 26}" width="${w}" height="26" fill="url(#beton)" stroke="#aab1b8"/>
     <rect x="${X - q - 1}" y="${NY}" width="${q + 4}" height="${NH}" fill="#fff"/>
     <path d="M${X - q - 6},${Y}H${X}V${NY}H${X - q - 2}V${NY + NH}H${X}V${Y + h}H${X + w}V${Y}H${X + w + q + 6}" fill="none" stroke="#f56900" stroke-width="5" stroke-linejoin="round"/>
     <path d="${[1, 2, 3, 4].map(i => (i > 1 ? `M${X - q / 2 - 3},${Y + h * i / 5}h6` : '') + `M${X + w + q / 2 - 3},${Y + h * i / 5}h6`).join('')}" stroke="#1b2025" stroke-width="6"/>
     <path class="rl" d="M${X},${Y - 6}V${Y - 34}M${X + w},${Y - 6}V${Y - 34}M${X},${Y - 27}H${X + w}M${X - 5},${Y - 22}l10,-10M${X + w - 5},${Y - 22}l10,-10"/>
     <path class="rl" d="M${X + w - 26},${Y}V${Y + h}M${X + w - 31},${Y + 5}l10,-10M${X + w - 31},${Y + h + 5}l10,-10"/>
     <text x="${X + w / 2}" y="${Y - 38}" text-anchor="middle" class="rt" font-size="20">900 мм</text>
     <text transform="translate(${X + w - 34},${Y + h / 2}) rotate(-90)" text-anchor="middle" class="rt" font-size="20">1${NB}500 мм</text>
     <path class="vyn" d="M${X + w + q + b - 14},150H470M${X + w + q / 2},218H470M${X + w + q + b + 12},286H470M540,${Y + 8}V${Y - 22}M${X + w - 60},${Y + h - 13}L470,344M${X + w + q + b - 10},${Y + h + b * .4}L470,396M${X - q - 2},${NY + NH / 2}H142"/>
     ${k(478, 156, 'Бетон вокруг ямы', 'Бетон')}${k(478, 224, 'Арматура в рёбрах', 'Арматура')}${t(478, 292, 'Грунт')}${k(478, 350, 'Бетонная стяжка 10 см', 'Стяжка 10 см')}${k(478, 402, 'Песчаная подушка', 'Песок')}<g class="shir">${t(136, NY + NH / 2 - 4, 'Ниша для', 'end')}${t(136, NY + NH / 2 + 17, 'инструментов', 'end')}</g><g class="uzk">${t(134, NY + NH / 2 + 8, 'Ниша', 'end')}</g>${t(540, Y - 32, 'Пол гаража', 'middle')}`;
    const uzko = matchMedia('(max-width:760px)'), okno = () => $('#pop').setAttribute('viewBox', uzko.matches ? '58 8 600 432' : '0 0 684 440');
    okno(); uzko.addEventListener('change', okno);
  })();

  const h = location.hash.match(/^#(titan|tokos|gudpit)-(\d+)$/);
  if (h && DATA[h[2]]) { S.m = S.hochu = h[1]; S.l = +h[2]; $(`.dl input[value="${S.l}"]`).checked = true; }
  S.mont = $('#mont').checked;
  ceny(); kVidu(true);
  new ResizeObserver(risuy).observe(svg);
  izFajla().catch(() => {});      // нет файла или сети: остаются цены из страницы
})();
