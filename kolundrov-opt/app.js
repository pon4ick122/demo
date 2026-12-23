/* Пример оптового кабинета KOLUNDROV: Excel → проверка строк → КП в PDF → заказ.
   Разбор файла, проверка, суммы и PDF настоящие. Сервера нет: в рабочей версии цены, остатки и отправка в Битрикс24 живут на нём. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const ekran = $('#ekran'), kto = $('#kto'), golos = $('#golos'), fajl = $('#fajl');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const chislo = n => Math.round(n).toLocaleString('ru-RU');
  const rub = n => chislo(n) + '\u00a0₽';
  const skl = (n, a, b, c) => { const d = n % 100, e = n % 10; return d > 10 && d < 20 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c; };
  const strok = n => `${n}\u00a0${skl(n, 'строка', 'строки', 'строк')}`;
  const ispravit = n => `${n}\u00a0${skl(n, 'строку', 'строки', 'строк')}`;

  const K = new Map(KATALOG.map(([art, nazv, cena, ost]) => [art, { art, nazv, cena, ost }]));
  const S = { kto: null, zakaz: null, proshlye: PROSHLYE.slice(), nomer: 1043, filtr: 'vse' };

  /* ---------- цены и разбор значений ---------- */
  const cena = t => S.kto.osob[t.art] ?? Math.round(t.cena * (1 - S.kto.skidka));

  const normArt = v => {
    const s = String(v ?? '').trim().toUpperCase().replace(/\s+/g, '');
    if (K.has(s)) return s;
    const bez = s.replace(/^0+/, '');
    return K.has(bez) ? bez : s;
  };
  const normKol = v => {
    if (typeof v === 'number') return Number.isInteger(v) && v > 0 && v < 1e6 ? v : null;
    const m = String(v ?? '').trim().match(/^(\d{1,6})(?:[.,]0+)?\s*(?:шт\.?|штук[аи]?)?$/i);
    return m && +m[1] > 0 ? +m[1] : null;
  };

  // Одна опечатка: лишний, пропущенный или другой знак либо два соседних местами
  const odnaOshibka = (a, b) => {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (a.length !== b.length) return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  };
  const podskazka = r => {
    const n = String(r.nazv || '').trim().toLowerCase();
    if (n) for (const t of K.values()) if (t.nazv.toLowerCase() === n) return t;
    const pohozhie = [...K.values()].filter(t => odnaOshibka(t.art, r.art));
    return pohozhie.length === 1 ? pohozhie[0] : null;
  };

  /* ---------- чтение Excel ---------- */
  const skripty = new Map();
  const zagruzit = src => {
    if (!skripty.has(src)) skripty.set(src, new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok;
      s.onerror = () => { skripty.delete(src); no(new Error('Не загрузился модуль. Проверьте интернет и попробуйте ещё раз.')); };
      document.head.append(s);
    }));
    return skripty.get(src);
  };

  async function chitat(imya, bufer) {
    if (!/\.xlsx$/i.test(imya)) throw new Error('Нужен файл .xlsx. Если у вас старый .xls, откройте его в Excel и сохраните как .xlsx.');
    if (bufer.byteLength > 2 * 1024 * 1024) throw new Error('Файл больше 2 МБ. Похоже, это не заказ.');
    await zagruzit('lib/xlsx.full.min.js');
    let list;
    try {
      const kniga = XLSX.read(bufer, { type: 'array', sheetRows: 1100 });
      list = kniga.Sheets[kniga.SheetNames[0]];
    } catch (e) { throw new Error('Файл не читается. Откройте его в Excel, сохраните заново и попробуйте ещё раз.'); }
    if (!list || !list['!ref']) throw new Error('Первый лист пустой. Впишите в него артикулы и количество.');
    const sdvig = XLSX.utils.decode_range(list['!ref']).s.r;
    const M = XLSX.utils.sheet_to_json(list, { header: 1, raw: true, blankrows: true, defval: null });
    let shapka = -1, kA, kK, kN;
    for (let i = 0; i < Math.min(M.length, 15) && shapka < 0; i++) {
      const p = M[i].map(v => String(v ?? '').trim().toLowerCase());
      kA = p.findIndex(v => /^(артикул|арт\.?|код( товара)?)$/.test(v));
      kK = p.findIndex(v => /^(кол-?во|количество|кол\.?|заказ|шт\.?)(,? ?шт\.?)?$/.test(v));
      kN = p.findIndex(v => /^(наименование|название|товар|номенклатура)$/.test(v));
      if (kA >= 0 && kK >= 0) shapka = i;
    }
    if (shapka < 0) throw new Error('Не нашёл столбцы «Артикул» и «Количество». Возьмите образец и перенесите заказ в него.');
    const stroki = [];
    for (let i = shapka + 1; i < M.length; i++) {
      const a = M[i][kA], k = M[i][kK];
      const pusto = v => v === null || String(v).trim() === '';
      if (pusto(a) && pusto(k)) continue;
      stroki.push({ n: sdvig + i + 1, artSyr: String(a ?? '').trim(), art: normArt(a), kolSyr: String(k ?? '').trim(), kol: normKol(k), nazv: kN >= 0 ? String(M[i][kN] ?? '').trim() : '' });
    }
    if (!stroki.length) throw new Error('В файле есть шапка, но нет ни одной строки заказа.');
    if (stroki.length > 1000) throw new Error('В файле больше 1000 строк. Разделите заказ на несколько файлов.');
    return stroki;
  }

  /* ---------- проверка заказа ---------- */
  function proverit(z) {
    const vstrechen = new Map();
    for (const r of z.stroki) {
      r.tip = null;
      if (r.ubrana) continue;
      const t = K.get(r.art);
      if (!t) { r.tip = 'net'; continue; }
      if (!r.kol) { r.tip = 'kol'; continue; }
      if (vstrechen.has(r.art)) { r.tip = 'dubl'; r.para = vstrechen.get(r.art); continue; }
      vstrechen.set(r.art, r.n);
      if (r.kol > t.ost) r.tip = t.ost ? 'malo' : 'nol';
    }
    for (const r of z.stroki) if (r.tip) r.byla = true;
  }
  const svodka = z => {
    const o = { vsego: z.stroki.length, oshibok: 0, poz: 0, sht: 0, summa: 0, roznica: 0 };
    for (const r of z.stroki) {
      if (r.ubrana) continue;
      if (r.tip) { o.oshibok++; continue; }
      const t = K.get(r.art);
      o.poz++; o.sht += r.kol; o.summa += r.kol * cena(t); o.roznica += r.kol * t.cena;
    }
    return o;
  };

  function novyjZakaz(stroki, istochnik) {
    S.zakaz = { nomer: S.nomer++, stroki, istochnik, istoriya: [], nazhato: 0, otpravlen: false };
    proverit(S.zakaz);
    S.filtr = svodka(S.zakaz).oshibok ? 'oshibki' : 'vse';
  }

  /* ---------- экран 1: приглашение ---------- */
  function ekranVhod() {
    S.kto = null; S.zakaz = null; kto.hidden = true; kto.innerHTML = '';
    ekran.innerHTML = `
      <section class="vhod">
        <h1>Кабинет оптового покупателя</h1>
        <p class="vvod">Войти можно только по приглашению: менеджер отправляет ссылку на почту, покупатель придумывает пароль. Для примера откройте кабинет за одного из двух покупателей.</p>
        <ul class="priglasheniya">
          ${POKUPATELI.map(p => `<li><div><b>${esc(p.imya)}</b><span>договор ${esc(p.dogovor)}, скидка ${Math.round(p.skidka * 100)}% и свои цены на часть товаров</span></div><button class="kn glav" data-d="vojti" data-kto="${p.id}">Войти</button></li>`).join('')}
        </ul>
        <div class="chestno">
          <div><h2>Что здесь уже работает</h2><p>Разбор вашего Excel, проверка строк, суммы по договору, КП в PDF, повтор заказа и защита от двойного клика. Можно загрузить свой файл: он никуда не отправляется и остаётся в браузере.</p></div>
          <div><h2>Что добавится в рабочей версии</h2><p>Сервер. На нём лежат выгрузки цен и остатков, браузер получает цены только своего договора. Оттуда же заказ уходит в Битрикс24. В примере этого нет.</p></div>
        </div>
      </section>`;
  }

  /* ---------- экран 2: загрузка ---------- */
  function ekranStart(oshibka) {
    S.zakaz = null;
    const moi = S.proshlye.filter(p => p.chej === S.kto.id);
    ekran.innerHTML = `
      <h1>Новый заказ</h1>
      <div class="start">
        <section class="zagr" id="zagr" aria-label="Загрузка файла">
          <table class="listik" aria-hidden="true">
            <tr><th></th><th>A</th><th>B</th><th>C</th></tr>
            <tr><th>1</th><td><b>Артикул</b></td><td><b>Наименование</b></td><td><b>Количество</b></td></tr>
            <tr><th>2</th><td>1576</td><td>Щепокол-клин «Колкий»</td><td>6</td></tr>
            <tr><th>3</th><td>7301</td><td>Чехол для мангала</td><td>10</td></tr>
          </table>
          <p class="kuda">Перетащите сюда заказ в Excel</p>
          <p class="melko">Нужны два столбца: «Артикул» и «Количество». Остальные не мешают.</p>
          ${oshibka ? `<p class="beda" role="alert">${esc(oshibka)}</p>` : ''}
          <div class="knopki"><button class="kn glav" data-d="vybrat">Выбрать файл</button><button class="kn" data-d="primer">Проверить пример на 30 строк</button></div>
          <p class="melko"><button class="ssylka" data-d="obrazec">Скачать образец файла</button></p>
        </section>
        <section class="proshlye">
          <h2>Прошлые заказы</h2>
          ${moi.length ? `<ul>${moi.map(p => { const s = p.stroki.reduce((o, [, k, c]) => o + k * c, 0); return `<li><div><b>№ ${p.nomer}</b> от ${esc(p.data)}<span>${p.stroki.length} ${skl(p.stroki.length, 'позиция', 'позиции', 'позиций')} на ${rub(s)}</span></div><button class="kn" data-d="povtorit" data-nomer="${p.nomer}">Повторить</button></li>`; }).join('')}</ul>
          <p class="melko">При повторе берём сегодняшние цены и остатки и показываем, что изменилось.</p>` : '<p class="melko">Здесь появятся отправленные заказы. Их можно будет повторить в один клик.</p>'}
        </section>
      </div>`;
  }

  /* ---------- экран 3: проверка ---------- */
  const PRICHINA = {
    net: r => { const t = podskazka(r); return t
      ? [`Артикула ${esc(r.artSyr || 'без номера')} нет в каталоге. Похоже, это ${esc(t.art)}, ${esc(t.nazv)}.`, `<button class="kn mal glav" data-d="zamenit" data-na="${esc(t.art)}">Заменить на ${esc(t.art)}</button>`]
      : [`${r.artSyr ? `Артикула ${esc(r.artSyr)} нет в каталоге.` : 'Артикул не указан.'} Найдите товар по номеру или названию.`, `<label class="poisk"><span class="skryto">Товар для строки ${r.n}</span><input list="tovary" data-d="tovar" placeholder="Номер или название" autocomplete="off"></label>`]; },
    kol: r => [r.kolSyr ? `Количество «${esc(r.kolSyr)}» не подходит. Впишите целое число, например 5.` : 'Количество не указано. Впишите целое число.', ''],
    dubl: r => { const p = S.zakaz.stroki.find(x => x.n === r.para); return [`Этот артикул уже есть в строке ${p.n}. Вместе получится ${p.kol + r.kol}\u00a0шт.`, `<button class="kn mal glav" data-d="obedinit">Объединить со строкой ${p.n}</button>`]; },
    malo: r => { const o = K.get(r.art).ost; return [`На складе ${o}\u00a0шт., в заказе ${r.kol}.`, `<button class="kn mal glav" data-d="skolko-est">Взять ${o}\u00a0шт.</button>`]; },
    nol: () => ['Сейчас этого товара нет на складе.', '']
  };

  function strokaHTML(r) {
    const t = K.get(r.art);
    const kl = r.ubrana ? 'ubrana' : r.tip ? 'oshibka' : r.byla ? 'ispravlena' : '';
    const c = t ? cena(t) : null;
    const staraya = t && r.bylo && r.bylo !== c ? `<small>было ${rub(r.bylo)}</small>` : '';
    const [tekst, knopka] = r.tip ? PRICHINA[r.tip](r) : [];
    return `<tbody class="${kl}" data-n="${r.n}">
      <tr>
        <th scope="row" class="nom"><span class="tolko-tel">Строка </span>${r.n}</th>
        <td class="art">${t ? esc(t.art) : esc(r.artSyr || '—')}</td>
        <td class="nazv">${esc(t ? t.nazv : r.nazv || 'Неизвестный товар')}${r.zametka ? `<small>${esc(r.zametka)}</small>` : ''}</td>
        <td class="kol">${r.ubrana ? '—' : `<label><span class="skryto">Количество, строка ${r.n}</span><input inputmode="numeric" autocomplete="off" data-d="kol" value="${r.kol ?? esc(r.kolSyr)}"${r.tip && r.tip !== 'dubl' && r.tip !== 'net' ? ' aria-invalid="true"' : ''}></label>`}</td>
        <td class="ost"><span class="tolko-tel">На складе </span>${t ? t.ost : '—'}</td>
        <td class="cena"><span class="tolko-tel">Цена </span>${c === null ? '—' : rub(c)}${staraya}</td>
        <td class="sum">${!r.ubrana && !r.tip ? rub(r.kol * c) : '—'}</td>
      </tr>
      ${r.tip ? `<tr class="pochinit"><td></td><td colspan="6"><p>${tekst}</p><div class="knopki">${knopka}<button class="kn mal" data-d="ubrat">Убрать строку</button></div></td></tr>` : ''}
      ${r.ubrana ? `<tr class="pochinit"><td></td><td colspan="6"><div class="knopki"><button class="kn mal" data-d="vernut">Вернуть строку</button></div></td></tr>` : ''}
    </tbody>`;
  }

  function itogHTML(z, o) {
    const gotovo = !o.oshibok && o.poz > 0;
    return `
      <p class="podpis">${o.oshibok ? 'Сумма без строк с ошибками' : 'Заказ по ценам договора'}</p>
      <p class="summa">${rub(o.summa)}</p>
      <p class="melko">В розницу было бы ${rub(o.roznica)}</p>
      <dl><div><dt>Позиций</dt><dd>${o.poz}</dd></div><div><dt>Штук</dt><dd>${chislo(o.sht)}</dd></div></dl>
      <p class="sostoyanie ${gotovo ? 'horosho' : 'ploho'}">${gotovo ? 'Всё сходится, заказ можно отправлять.' : o.oshibok ? `Осталось исправить ${ispravit(o.oshibok)}.<span class="ne-tel"> До этого заказ не уйдёт.</span>` : 'В заказе не осталось товаров.'}</p>
      <button class="kn krasn" data-d="otpravit" ${gotovo && !z.nazhato ? '' : 'disabled'}>${z.nazhato ? 'Отправляем…' : 'Отправить заказ'}</button>
      <button class="kn" data-d="pdf" ${gotovo ? '' : 'disabled'}>Скачать КП в PDF</button>`;
  }

  function ekranProverka() {
    const z = S.zakaz, o = svodka(z);
    const soshibkami = z.stroki.filter(r => r.byla).length;
    if (!soshibkami) S.filtr = 'vse';
    const vidno = S.filtr === 'oshibki' ? z.stroki.filter(r => r.byla) : z.stroki;
    ekran.innerHTML = `
      <div class="zagolovok"><h1>${z.povtor ? `Повтор заказа №\u00a0${z.povtor}` : `Заказ №\u00a0${z.nomer}`}</h1><button class="ssylka" data-d="zanovo">Загрузить другой файл</button></div>
      <p class="vvod">${esc(z.istochnik)}</p>
      <div class="proverka">
        <div>
          <div class="panelka">
            <div class="filtr" role="group" aria-label="Какие строки показать">
              ${soshibkami ? `<button data-d="filtr" data-f="oshibki" aria-pressed="${S.filtr === 'oshibki'}">${o.oshibok ? `С ошибками ${o.oshibok}` : `Исправленные ${soshibkami}`}</button>` : ''}
              <button data-d="filtr" data-f="vse" aria-pressed="${S.filtr === 'vse'}">Все строки ${z.stroki.length}</button>
            </div>
            ${z.istoriya.length ? '<button class="ssylka" data-d="otmenit">Отменить последнее</button>' : ''}
          </div>
          <table class="zakaz">
            <thead><tr><th scope="col">Строка</th><th scope="col">Артикул</th><th scope="col">Товар</th><th scope="col">В заказе</th><th scope="col">На складе</th><th scope="col">Цена</th><th scope="col">Сумма</th></tr></thead>
            ${vidno.map(strokaHTML).join('')}
          </table>
        </div>
        <aside class="itog" id="itog" aria-label="Итог заказа">${itogHTML(z, o)}</aside>
      </div>
      <datalist id="tovary">${KATALOG.filter(k => k[3] > 0).map(k => `<option value="${esc(k[0])}">${esc(k[1])}</option>`).join('')}</datalist>`;
  }

  // После правки перерисовываем и ставим курсор туда, где ждут следующего действия
  function posle(n, soobshchenie) {
    proverit(S.zakaz); ekranProverka();
    const o = svodka(S.zakaz);
    golos.textContent = `${soobshchenie} ${o.oshibok ? `Осталось исправить ${ispravit(o.oshibok)}.` : 'Ошибок больше нет.'}`;
    const ta = $(`tbody[data-n="${n}"].oshibka`) || [...ekran.querySelectorAll('tbody.oshibka')].find(b => +b.dataset.n > n) || $('tbody.oshibka');
    const cel = ta ? $('.pochinit .kn, .pochinit input, .kol input', ta) : $('[data-d="otpravit"]');
    if (cel) { cel.focus({ preventScroll: true }); const p = (ta || cel).getBoundingClientRect(); if (p.top < 80 || p.bottom > innerHeight - 90) (ta || cel).scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }
  const zapomnit = () => S.zakaz.istoriya.push(JSON.stringify(S.zakaz.stroki));

  /* ---------- экран 4: заказ отправлен ---------- */
  function sdelka(z) {
    const o = svodka(z), tov = z.stroki.filter(r => !r.ubrana);
    return { o, tov, zaprosy: [
      ['crm.deal.add', { fields: { TITLE: `Опт № ${z.nomer}, ${S.kto.imya}`, CATEGORY_ID: 'ваша воронка', STAGE_ID: 'NEW', CURRENCY_ID: 'RUB', OPPORTUNITY: o.summa, COMPANY_ID: 'из приглашения', ORIGINATOR_ID: 'opt-kabinet', ORIGIN_ID: String(z.nomer) } }],
      ['crm.deal.productrows.set', { id: 'номер сделки', rows: tov.map(r => ({ PRODUCT_NAME: `${r.art} ${K.get(r.art).nazv}`, PRICE: cena(K.get(r.art)), QUANTITY: r.kol })) }]
    ] };
  }
  function ekranGotovo() {
    const z = S.zakaz, { o, tov, zaprosy } = sdelka(z);
    ekran.innerHTML = `
      <h1>Заказ №\u00a0${z.nomer} отправлен</h1>
      <p class="vvod">Ниже показано, каким его увидит менеджер в Битрикс24. В примере наружу ничего не уходит.</p>
      <div class="gotovo">
        <article class="kartochka">
          <ol class="etapy"><li aria-current="step">Новый заказ</li><li>Подтверждён</li><li>Собран</li><li>Отгружен</li></ol>
          <h2>Опт № ${z.nomer}, ${esc(S.kto.imya)}</h2>
          <p class="summa">${rub(o.summa)}</p>
          <dl class="polya"><div><dt>Покупатель</dt><dd>${esc(S.kto.imya)}</dd></div><div><dt>Договор</dt><dd>${esc(S.kto.dogovor)}</dd></div><div><dt>Откуда</dt><dd>Оптовый кабинет</dd></div><div><dt>Состав</dt><dd>${o.poz} ${skl(o.poz, 'позиция', 'позиции', 'позиций')}, ${chislo(o.sht)}\u00a0шт.</dd></div></dl>
          <table class="sostav"><thead><tr><th>Товар</th><th>Кол-во</th><th>Сумма</th></tr></thead><tbody>${tov.slice(0, 6).map(r => `<tr><td>${esc(r.art)} ${esc(K.get(r.art).nazv)}</td><td>${r.kol}</td><td>${rub(r.kol * cena(K.get(r.art)))}</td></tr>`).join('')}</tbody></table>
          ${tov.length > 6 ? `<p class="melko">И ещё ${tov.length - 6} ${skl(tov.length - 6, 'товар', 'товара', 'товаров')}.</p>` : ''}
          <details><summary>Что именно получит Битрикс24</summary><pre>${zaprosy.map(([m, d]) => esc(m) + '\n' + esc(JSON.stringify(d, null, 2))).join('\n\n')}</pre></details>
        </article>
        <aside class="itog">
          <p class="podpis">Проверка на двойной клик</p>
          <p class="schet">Нажатий: <b>${z.nazhato}</b><br>Сделок: <b>1</b></p>
          <button class="kn" data-d="otpravit">Отправить ещё раз</button>
          <p class="melko">${z.nazhato > 1 ? 'Повтор остановлен: по этому заказу сделка уже есть.' : 'Нажмите сколько угодно раз, вторая сделка не появится.'}</p>
          <hr>
          <button class="kn krasn" data-d="pdf">Скачать КП в PDF</button>
          <button class="kn" data-d="zanovo">Собрать новый заказ</button>
        </aside>
      </div>`;
  }

  function otpravit(kn) {
    const z = S.zakaz;
    if (svodka(z).oshibok) return;
    z.nazhato++;
    if (z.otpravlen) { ekranGotovo(); $('[data-d="otpravit"]').focus(); golos.textContent = 'Повтор остановлен, сделка по этому заказу уже есть.'; return; }
    if (z.nazhato > 1) return;                       // второй клик, пока первый ещё в пути
    kn.textContent = 'Отправляем…'; kn.setAttribute('aria-disabled', 'true'); ekran.querySelectorAll('input').forEach(i => { i.readOnly = true; });
    setTimeout(() => {
      z.otpravlen = true;
      const kogda = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
      S.proshlye.unshift({ nomer: z.nomer, data: kogda, chej: S.kto.id, stroki: z.stroki.filter(r => !r.ubrana).map(r => [r.art, r.kol, cena(K.get(r.art))]) });
      ekranGotovo(); scrollTo(0, 0); ekran.focus(); golos.textContent = `Заказ № ${z.nomer} отправлен.`;
    }, 700);
  }

  /* ---------- КП в PDF ---------- */
  async function pdf(kn) {
    const bylo = kn.textContent; kn.disabled = true; kn.textContent = 'Готовим PDF…';
    try {
      await zagruzit('lib/pdfmake.min.js'); await zagruzit('lib/vfs_fonts.js');
      const z = S.zakaz, o = svodka(z), t = new Date();
      const data = t.toLocaleDateString('ru-RU'), vremya = t.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
      const pravo = x => ({ text: x, alignment: 'right' });
      const telo = z.stroki.filter(r => !r.ubrana).map((r, i) => { const p = K.get(r.art), c = cena(p); return [String(i + 1), p.art, p.nazv, pravo(chislo(r.kol)), pravo(chislo(c)), pravo(chislo(r.kol * c))]; });
      const dd = {
        info: { title: `КП № ${z.nomer} KOLUNDROV` }, pageMargins: [40, 40, 40, 50], defaultStyle: { fontSize: 9.5, color: '#2b2b2b', lineHeight: 1.15 },
        content: [
          { columns: [{ text: 'KOLUNDROV', bold: true, fontSize: 20, characterSpacing: 2 }, { text: '8 804 333-01-25\nzakaz@kolundrov.ru', alignment: 'right', color: '#555555' }] },
          { canvas: [{ type: 'line', x1: 0, y1: 6, x2: 515, y2: 6, lineWidth: 2, lineColor: '#6bb867' }], margin: [0, 0, 0, 18] },
          { text: `Коммерческое предложение № ${z.nomer} от ${data}`, bold: true, fontSize: 15, margin: [0, 0, 0, 8] },
          { text: `Покупатель: ${S.kto.imya}, договор ${S.kto.dogovor}`, margin: [0, 0, 0, 14] },
          { table: { headerRows: 1, widths: [18, 42, '*', 42, 56, 66], body: [['№', 'Артикул', 'Товар', pravo('Кол-во'), pravo('Цена, ₽'), pravo('Сумма, ₽')].map(x => typeof x === 'string' ? { text: x, bold: true } : { ...x, bold: true }), ...telo] },
            layout: { hLineWidth: i => i === 0 ? 0 : .5, vLineWidth: () => 0, hLineColor: () => '#cfcfd4', fillColor: i => i === 0 ? '#ececee' : null, paddingTop: () => 5, paddingBottom: () => 5 } },
          { text: `Итого ${rub(o.summa)}`, bold: true, fontSize: 14, alignment: 'right', margin: [0, 14, 0, 14] },
          { text: `Цены по договору. Остатки проверены ${data} в ${vremya}, товар до подтверждения заказа не резервируется.`, color: '#555555' },
          { text: 'Это пример: остатки, скидка и покупатель придуманы.', color: '#9a5b00', margin: [0, 6, 0, 0] }
        ],
        footer: (s, v) => ({ text: `${s} из ${v}`, alignment: 'center', color: '#777777', fontSize: 8, margin: [0, 16, 0, 0] })
      };
      await new Promise(ok => pdfMake.createPdf(dd).download(`KP-${z.nomer}-KOLUNDROV.pdf`, ok));
      golos.textContent = 'КП скачано.';
    } catch (e) { golos.textContent = 'PDF не собрался. Попробуйте ещё раз.'; kn.insertAdjacentHTML('afterend', '<p class="beda" role="alert">PDF не собрался. Обновите страницу и попробуйте ещё раз.</p>'); }
    kn.disabled = false; kn.textContent = bylo;
  }

  /* ---------- действия ---------- */
  const izBase64 = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer;
  const skachat = (b, imya) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([izBase64(b)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = imya; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };

  async function otkryt(imya, bufer) {
    try {
      const stroki = await chitat(imya, bufer);
      novyjZakaz(stroki, '');
      const o = svodka(S.zakaz);
      S.zakaz.istochnik = `Файл ${imya}: ${strok(o.vsego)}, ${o.oshibok ? `с ошибками ${o.oshibok}` : 'все в порядке'}.`;
      ekranProverka(); scrollTo(0, 0); ekran.focus({ preventScroll: true }); golos.textContent = S.zakaz.istochnik;
    } catch (e) { ekranStart(e.message); $('#zagr .beda')?.scrollIntoView({ block: 'center' }); }
  }

  function povtorit(nomer) {
    const p = S.proshlye.find(x => x.nomer === nomer && x.chej === S.kto.id);
    novyjZakaz(p.stroki.map(([art, kol, bylo], i) => ({ n: i + 1, artSyr: art, art, kolSyr: String(kol), kol, nazv: '', bylo })), '');
    const z = S.zakaz; z.povtor = nomer;
    const cen = z.stroki.filter(r => r.bylo !== cena(K.get(r.art))).length, malo = svodka(z).oshibok;
    z.istochnik = `Сверили с сегодняшними ценами и остатками. ${cen ? `Цена изменилась у ${cen} ${skl(cen, 'товара', 'товаров', 'товаров')}` : 'Цены прежние'}, ${malo ? `не хватает остатка по ${malo} ${skl(malo, 'товару', 'товарам', 'товарам')}` : 'остатка хватает на всё'}.`;
    S.filtr = 'vse'; ekranProverka(); scrollTo(0, 0); ekran.focus({ preventScroll: true }); golos.textContent = z.istochnik;
  }

  const DEJSTVIYA = {
    vojti: kn => { S.kto = POKUPATELI.find(p => p.id === kn.dataset.kto); kto.innerHTML = `<span><b>${esc(S.kto.imya)}</b> договор ${esc(S.kto.dogovor)}</span><button class="ssylka" data-d="vyjti">Выйти</button>`; kto.hidden = false; ekranStart(); scrollTo(0, 0); ekran.focus({ preventScroll: true }); },
    vyjti: () => { ekranVhod(); scrollTo(0, 0); },
    vybrat: () => { fajl.value = ''; fajl.click(); },
    primer: () => otkryt('primer-30-strok.xlsx', izBase64(FAJL_PRIMER)),
    obrazec: () => skachat(FAJL_OBRAZEC, 'obrazec-zakaza.xlsx'),
    zanovo: () => { ekranStart(); scrollTo(0, 0); ekran.focus({ preventScroll: true }); },
    povtorit: kn => povtorit(+kn.dataset.nomer),
    filtr: kn => { S.filtr = kn.dataset.f; ekranProverka(); $(`[data-f="${S.filtr}"]`)?.focus(); },
    otmenit: () => { S.zakaz.stroki = JSON.parse(S.zakaz.istoriya.pop()); proverit(S.zakaz); ekranProverka(); golos.textContent = 'Последняя правка отменена.'; ($('[data-d="otmenit"]') || $('[data-d="filtr"]'))?.focus(); },
    otpravit, pdf,
    zamenit: (kn, r) => { zapomnit(); r.zametka = `в файле был артикул ${r.artSyr || 'без номера'}`; r.art = kn.dataset.na; posle(r.n, `Строка ${r.n}: артикул заменён.`); },
    obedinit: (kn, r) => { zapomnit(); const p = S.zakaz.stroki.find(x => x.n === r.para); p.zametka = `${p.kol} + ${r.kol} из строки ${r.n}`; p.kol += r.kol; r.slito = p.kol; r.ubrana = true; r.zametka = `добавлена к строке ${p.n}`; p.byla = true; posle(r.n, `Строки ${p.n} и ${r.n} объединены.`); },
    'skolko-est': (kn, r) => { zapomnit(); r.zametka = `в файле было ${r.kol}`; r.kol = K.get(r.art).ost; posle(r.n, `Строка ${r.n}: количество исправлено.`); },
    ubrat: (kn, r) => { zapomnit(); r.ubrana = true; r.zametka = 'убрана из заказа'; posle(r.n, `Строка ${r.n} убрана.`); },
    vernut: (kn, r) => { const m = /^добавлена к строке (\d+)/.exec(r.zametka || ''); zapomnit(); if (m) { const p = S.zakaz.stroki.find(x => x.n === +m[1]); if (p && !p.ubrana && p.kol === r.slito) { p.kol -= r.kol; p.zametka = ''; } } r.ubrana = false; r.zametka = ''; posle(r.n, `Строка ${r.n} возвращена.`); }
  };
  const uhodit = () => !!S.zakaz && S.zakaz.nazhato > 0 && !S.zakaz.otpravlen;   // заказ уже нажали, ответа ещё нет
  const strokaOt = el => { const b = el.closest('tbody[data-n]'); return b && S.zakaz ? S.zakaz.stroki.find(r => r.n === +b.dataset.n) : null; };

  document.addEventListener('click', e => {
    const kn = e.target.closest('button[data-d]');
    if (kn && uhodit() && kn.dataset.d !== 'otpravit') return;
    if (kn && DEJSTVIYA[kn.dataset.d]) DEJSTVIYA[kn.dataset.d](kn, strokaOt(kn));
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el === fajl) { const f = fajl.files[0]; if (f) f.arrayBuffer().then(b => otkryt(f.name, b)); return; }
    const r = strokaOt(el); if (!r || uhodit()) return;
    if (el.dataset.d === 'kol') {
      const novoe = normKol(el.value);
      if (novoe === r.kol && novoe) return;
      zapomnit(); if (r.kol && novoe && !r.zametka) r.zametka = `в файле было ${r.kol}`; else if (!r.kol && novoe) r.zametka = `в файле было «${r.kolSyr}»`;
      r.kol = novoe; r.kolSyr = el.value.trim(); posle(r.n, `Строка ${r.n}: количество изменено.`);
    }
    if (el.dataset.d === 'tovar') {
      const v = el.value.trim(), t = K.get(normArt(v)) || [...K.values()].find(x => x.nazv.toLowerCase() === v.toLowerCase());
      if (!t) { el.setAttribute('aria-invalid', 'true'); golos.textContent = 'Такого товара нет в каталоге. Выберите из списка.'; return; }
      zapomnit(); r.zametka = `в файле было ${r.artSyr || 'пусто'}`; r.art = t.art; posle(r.n, `Строка ${r.n}: выбран ${t.nazv}.`);
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input[data-d]')) e.target.blur(); });
  // Файл можно бросить в любое место страницы, браузер его не откроет
  for (const s of ['dragenter', 'dragover', 'dragleave', 'drop']) addEventListener(s, e => {
    if (![...(e.dataTransfer?.types || [])].includes('Files')) return;
    e.preventDefault();
    const z = $('#zagr'); if (!z) return;
    z.classList.toggle('nad', s === 'dragenter' || s === 'dragover');
    if (s === 'drop' && e.dataTransfer.files[0]) { const f = e.dataTransfer.files[0]; f.arrayBuffer().then(b => otkryt(f.name, b)); }
  });

  ekranVhod();
})();
