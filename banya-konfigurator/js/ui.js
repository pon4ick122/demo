/* Конфигуратор бани: панель опций, расчёт, ссылка на комплектацию, форма заявки.
   Настройки на <body>: data-prices — CSV с прайсом рядом со страницей; data-sheet — ID Google-таблицы
   (Файл → Поделиться → «Все, у кого есть ссылка»: чтение); data-wa — номер WhatsApp менеджера (цифры).
   Форма: data-endpoint — адрес сервера, который передаёт заявку менеджеру. Пусто — демо-режим. */
(function () {
  'use strict';
  var M = window.BKModel;
  if (!M) return;
  var body = document.body, $ = function (id) { return document.getElementById(id); };
  var KR_HEX = { metal: '#3B3F43', soft: '#6A4636', falc: '#3F5A4B' };

  var cfg = M.fromQuery(location.search);
  var table = M.defaultTable();
  var form = $('opts');

  /* ---------- панель опций ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function render() {
    form.textContent = '';
    M.GROUPS.forEach(function (g) {
      var fs = el('fieldset'); fs.dataset.g = g.id;
      fs.appendChild(el('legend', null, g.title));
      if (g.type === 'many') {
        var list = el('div', 'list');
        g.items.forEach(function (it) {
          var lb = el('label', 'row'), inp = el('input');
          inp.type = 'checkbox'; inp.name = g.id; inp.value = it.id;
          lb.appendChild(inp); lb.appendChild(el('span', 'nm')); lb.appendChild(el('span', 'pr'));
          lb.dataset.k = g.id + '-' + it.id; list.appendChild(lb);
        });
        fs.appendChild(list);
      } else {
        var seg = el('div', 'seg' + (g.items.length === 4 && g.id === 'size' ? ' s4' : ''));
        seg.style.setProperty('--n', g.id === 'col' ? 2 : g.items.length);
        g.items.forEach(function (it) {
          var lb = el('label', 'opt'), inp = el('input'), nm = el('span', 'nm');
          inp.type = 'radio'; inp.name = g.id; inp.value = it.id;
          var hex = g.id === 'col' ? it.hex : g.id === 'kr' ? KR_HEX[it.id] : null;
          if (hex) { var sw = el('i', 'sw'); sw.style.background = hex; nm.appendChild(sw); }
          nm.appendChild(el('span', 't'));
          lb.appendChild(inp); lb.appendChild(nm); lb.appendChild(el('span', 'pr'));
          lb.dataset.k = g.id === 'size' ? 'size-' + it.id : g.id + '-' + it.id;
          seg.appendChild(lb);
        });
        fs.appendChild(seg);
      }
      form.appendChild(fs);
    });
  }
  function itemLabel(g, it) { return g.id === 'size' ? it.label : (table.labels[g.id + '-' + it.id] || it.label); }
  function sync() {
    var si = M.sizeIndex(cfg.size);
    M.GROUPS.forEach(function (g) {
      g.items.forEach(function (it) {
        var lb = form.querySelector('[data-k="' + (g.id === 'size' ? 'size-' : g.id + '-') + it.id + '"]');
        if (!lb) return;
        var inp = lb.querySelector('input'), on = g.type === 'many' ? cfg[g.id].indexOf(it.id) !== -1 : cfg[g.id] === it.id;
        inp.checked = on; lb.classList.toggle('on', on);
        (lb.querySelector('.t') || lb.querySelector('.nm')).textContent = itemLabel(g, it).replace('Металлочерепица', 'Металло­черепица');
        var p;
        if (g.id === 'size') p = M.money(table.prices.base[M.sizeIndex(it.id)]);
        else { var v = (table.prices[g.id + '-' + it.id] || [0, 0, 0, 0])[si] || 0; p = v ? '+' + M.money(v) : 'входит'; }
        lb.querySelector('.pr').textContent = p;
      });
    });
  }
  form.addEventListener('change', function () {
    var c = {};
    M.GROUPS.forEach(function (g) {
      var ins = form.querySelectorAll('input[name="' + g.id + '"]:checked');
      c[g.id] = g.type === 'many' ? Array.prototype.map.call(ins, function (i) { return i.value; }) : (ins[0] && ins[0].value);
    });
    cfg = M.normalize(c);
    update();
  });

  /* ---------- расчёт и модель ---------- */
  var scene = null;
  var canvas = $('bk3d');
  try { scene = window.BKScene && window.BKScene.create(canvas, { bg: '#F2F0EB' }); } catch (e) { scene = null; if (window.console) console.error(e); }
  if (!scene) { canvas.hidden = true; $('hint').hidden = true; $('nogl').hidden = false; document.querySelector('.view').classList.add('flat'); }
  canvas.addEventListener('pointerdown', function () { $('hint').classList.add('off'); }, { once: true });

  function shareUrl() { return location.origin + location.pathname + '?' + M.toQuery(cfg); }
  function update() {
    sync();
    var r = M.calc(cfg, table), tb = $('lines').tBodies[0];
    tb.textContent = '';
    r.lines.forEach(function (l) {
      if (!l.price && l.group !== 'size' && l.group !== 'roof' && l.group !== 'kr' && l.group !== 'col' && l.group !== 'terr') return;
      var tr = el('tr'); tr.appendChild(el('td', null, l.label)); tr.appendChild(el('td', null, l.price ? M.money(l.price) : 'входит'));
      tb.appendChild(tr);
    });
    $('total').textContent = M.money(r.total);
    $('barTotal').textContent = M.money(r.total);
    if (scene) {
      var geo = M.geometry(cfg), col = M.group('col').items.filter(function (i) { return i.id === cfg.col; })[0];
      geo.colHex = col.hex; scene.set(geo);
    }
    var wa = (body.dataset.wa || '').replace(/\D/g, '');
    if (wa.length >= 10) { $('wa').hidden = false; $('wa').href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(M.summary(cfg, table, shareUrl())); }
    try { if (/^https?:/.test(location.protocol)) history.replaceState(null, '', '?' + M.toQuery(cfg)); } catch (e) { /* файл открыт локально */ }
  }

  /* ---------- прайс производителя ---------- */
  function loadPrices() {
    var id = (body.dataset.sheet || '').trim(), url = (body.dataset.prices || '').trim(), urls = [];
    if (/^[\w-]{20,80}$/.test(id)) urls.push('https://docs.google.com/spreadsheets/d/' + id + '/export?format=csv', 'https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?tqx=out:csv&headers=1');
    else if (url && !/^[a-z]+:/i.test(url)) urls.push(url);              /* только свой файл рядом со страницей */
    if (!urls.length || !window.fetch) return;
    (function next(i) {
      if (i >= urls.length) return;
      var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
      fetch(urls[i], { cache: 'no-store', signal: ctl && ctl.signal }).then(function (res) {
        if (!res.ok) throw new Error(res.status);
        return res.text();
      }).then(function (t) {
        clearTimeout(to);
        var res = M.applyRows(M.parseCSV(t), M.defaultTable());
        if (!res.applied) return next(i + 1);
        table = res.table; body.dataset.pricesLoaded = String(res.applied); update();
      }).catch(function () { clearTimeout(to); next(i + 1); });
    })(0);
  }

  /* ---------- ссылка на комплектацию ---------- */
  $('share').addEventListener('click', function () {
    var url = shareUrl(), st = $('shareStatus');
    st.classList.remove('err');
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      navigator.share({ title: 'Комплектация бани', text: M.summary(cfg, table, ''), url: url }).catch(function () {});
      return;
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(function () { st.textContent = 'Ссылка на комплектацию скопирована — её можно отправить в мессенджер.'; },
        function () { st.textContent = url; });
    } else st.textContent = url;
  });

  /* ---------- заявка ---------- */
  var lf = $('leadForm'), lastSend = 0;
  lf.addEventListener('submit', function (e) {
    e.preventDefault();
    var st = $('leadStatus'), f = lf.elements, okAll = true;
    st.classList.remove('err'); st.textContent = '';
    function bad(name, cond) { var l = f[name].closest('label'); l.classList.toggle('bad', !!cond); if (cond) okAll = false; }
    var name = f.name.value.trim(), phone = f.phone.value.replace(/[^\d+]/g, ''), digits = phone.replace(/\D/g, '');
    bad('name', name.length < 2);
    bad('phone', digits.length < 10 || digits.length > 15);
    bad('pd', !f.pd.checked);
    if (!okAll) { st.classList.add('err'); st.textContent = !f.pd.checked && name.length >= 2 && digits.length >= 10 ? 'Отметьте согласие на обработку персональных данных.' : 'Проверьте имя и телефон.'; return; }
    if (f.company.value) { st.textContent = 'Заявка не отправлена.'; return; }   /* поле-ловушка для ботов */
    if (Date.now() - lastSend < 60000) { st.classList.add('err'); st.textContent = 'Заявка уже отправлена. Повторно — через минуту.'; return; }
    var endpoint = (lf.dataset.endpoint || '').trim(), r = M.calc(cfg, table);
    if (!endpoint) {
      st.textContent = 'Это демо: заявка никуда не отправлена. На сайте компании комплектация, цена и контакты сразу придут менеджеру — на почту или в Telegram.';
      return;
    }
    var btn = lf.querySelector('button[type="submit"]'); btn.disabled = true;
    fetch(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.slice(0, 60), phone: phone.slice(0, 20), comment: f.comment.value.trim().slice(0, 500),
        config: M.toQuery(cfg), summary: M.summary(cfg, table, shareUrl()), total: r.total, page: location.href.slice(0, 300) })
    }).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      lastSend = Date.now(); lf.reset();
      st.textContent = 'Заявка отправлена. Менеджер свяжется с вами в рабочее время.';
    }).catch(function () {
      st.classList.add('err');
      st.textContent = 'Не получилось отправить заявку. Попробуйте ещё раз через минуту или позвоните нам.';
    }).then(function () { btn.disabled = false; });
  });
  lf.addEventListener('change', function (e) { var l = e.target.closest('label'); if (l) l.classList.remove('bad'); });

  render();
  update();
  loadPrices();
  window.__bk = { scene: scene, get cfg() { return cfg; }, set: function (c) { cfg = M.normalize(c); update(); }, table: function () { return table; } };
})();
