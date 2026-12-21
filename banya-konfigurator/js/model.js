/* Конфигуратор бани: опции, прайс, расчёт, ссылка на комплектацию, разбор таблицы производителя.
   Без DOM и Three.js: работает в браузере (window.BKModel) и в Node (тесты в test/).

   Прайс (таблица): { sizes: [{id, w, l, label}], prices: {ключ: [цена|null по размерам]}, labels: {ключ: название} }.
   null — опции нет для этого размера. Ключи: base, wall-*, roof-*, terr-*, kr-*, col-*, x-*.
   Таблица производителя задаёт всё предложение: размеры берутся из шапки, чего нет в таблице — то не предлагается. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BKModel = factory();
})(this, function () {
  'use strict';
  var NB = ' ';

  /* Размер: w — ширина (ось Z модели, меньшая сторона), l — длина (ось X). */
  function sizeLabel(w, l) { return String(w).replace('.', ',') + ' × ' + String(l).replace('.', ',') + ' м'; }
  function mkSize(a, b) { var w = Math.min(a, b), l = Math.max(a, b); return { id: w + 'x' + l, w: w, l: l, label: sizeLabel(w, l) }; }
  var DEMO_SIZES = [mkSize(3, 4), mkSize(4, 5), mkSize(5, 6), mkSize(6, 6)];

  /* q — ключ в ссылке. one — выбор одного, many — несколько галочек. Размеры берутся из прайса. */
  var GROUPS = [
    { id: 'size', q: 's', title: 'Размер', type: 'one', def: '4x5' },
    { id: 'wall', q: 'm', title: 'Стены', type: 'one', def: 'log', items: [
      { id: 'log', label: 'Бревно' },
      { id: 'brus', label: 'Брус' },
      { id: 'karkas', label: 'Каркас' } ] },
    { id: 'roof', q: 'r', title: 'Крыша', type: 'one', def: 'gable', items: [
      { id: 'gable', label: 'Двускатная' },
      { id: 'shed', label: 'Односкатная' } ] },
    { id: 'terr', q: 't', title: 'Терраса', type: 'one', def: '15', items: [
      { id: '0', label: 'Без террасы' },
      { id: '15', label: 'Терраса 1,5 м' },
      { id: '25', label: 'Терраса 2,5 м' } ] },
    { id: 'kr', q: 'k', title: 'Кровля', type: 'one', def: 'metal', items: [
      { id: 'metal', label: 'Металлочерепица' },
      { id: 'soft', label: 'Гибкая черепица' },
      { id: 'falc', label: 'Фальцевая кровля' } ] },
    { id: 'col', q: 'c', title: 'Пропитка', type: 'one', def: 'nat', items: [
      { id: 'nat', label: 'Натуральная', hex: '#C49A6C' },
      { id: 'teak', label: 'Тик', hex: '#A8683A' },
      { id: 'oreh', label: 'Орех', hex: '#6E4A2F' },
      { id: 'grey', label: 'Скандинавский серый', hex: '#9C9A92' } ] },
    { id: 'x', q: 'x', title: 'Дополнительно', type: 'many', def: [], items: [
      { id: 'svai', label: 'Винтовые сваи' },
      { id: 'pech', label: 'Печь с баком и выносной топкой' },
      { id: 'utepl', label: 'Утепление пола и потолка' },
      { id: 'dost', label: 'Доставка и сборка до 100 км' } ] }
  ];
  /* что рисуем, если группы нет в прайсе производителя */
  var GEO_DEF = { wall: 'log', roof: 'gable', terr: '0', kr: 'metal', col: 'nat' };

  /* Демонстрационный прайс: [3×4, 4×5, 5×6, 6×6]. Только для демо-страницы (data-demo), у производителя — его таблица. */
  var DEMO_PRICES = {
    'base':        [339000, 459000, 649000, 759000],
    'wall-log':    [50000, 70000, 90000, 110000],
    'wall-brus':   [38000, 52000, 72000, 84000],
    'wall-karkas': [0, 0, 0, 0],
    'roof-gable':  [0, 0, 0, 0],
    'roof-shed':   [18000, 24000, 31000, 36000],
    'terr-0':      [0, 0, 0, 0],
    'terr-15':     [49000, 59000, 69000, 79000],
    'terr-25':     [79000, 94000, 109000, 119000],
    'kr-metal':    [0, 0, 0, 0],
    'kr-soft':     [36000, 48000, 64000, 72000],
    'kr-falc':     [42000, 56000, 74000, 84000],
    'col-nat':     [0, 0, 0, 0],
    'col-teak':    [14000, 19000, 26000, 31000],
    'col-oreh':    [14000, 19000, 26000, 31000],
    'col-grey':    [16000, 22000, 29000, 34000],
    'x-svai':      [42000, 52000, 64000, 72000],
    'x-pech':      [28000, 28000, 32000, 32000],
    'x-utepl':     [24000, 32000, 41000, 48000],
    'x-dost':      [35000, 40000, 50000, 55000]
  };
  var BASE_LABEL = 'Баня под ключ: коробка, крыша, дровяная печь';

  var KEYS = { base: true };
  GROUPS.forEach(function (g) { (g.items || []).forEach(function (it) { KEYS[g.id + '-' + it.id] = true; }); });

  function group(id) { for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].id === id) return GROUPS[i]; return null; }
  function key(g, id) { return g.id + '-' + id; }
  function sizeIndex(t, id) { for (var i = 0; i < t.sizes.length; i++) if (t.sizes[i].id === id) return i; return -1; }
  function items(g, t) { return g.id === 'size' ? t.sizes : g.items; }
  function priceOf(t, k, si) { var p = t.prices[k]; return p && p[si] != null ? p[si] : null; }
  function avail(t, g, id, si) { return g.id === 'size' ? sizeIndex(t, id) !== -1 : priceOf(t, key(g, id), si) !== null; }
  function availItems(t, g, si) { return items(g, t).filter(function (it) { return avail(t, g, it.id, si); }); }
  /* что производитель предлагает хотя бы для одного размера (остальное не показываем вовсе) */
  function offered(t, g) {
    if (g.id === 'size') return t.sizes;
    return g.items.filter(function (it) { return (t.prices[key(g, it.id)] || []).some(function (v) { return v != null; }); });
  }

  function demoTable() {
    var prices = {}, labels = { base: BASE_LABEL };
    Object.keys(DEMO_PRICES).forEach(function (k) { prices[k] = DEMO_PRICES[k].slice(); });
    GROUPS.forEach(function (g) { (g.items || []).forEach(function (it) { labels[key(g, it.id)] = it.label; }); });
    return { sizes: DEMO_SIZES.map(function (s) { return { id: s.id, w: s.w, l: s.l, label: s.label }; }), prices: prices, labels: labels };
  }

  /* Комплектация: { size, wall, roof, terr, kr, col, x: [] }. null — группы нет у производителя. */
  function normalize(c, t) {
    c = c || {}; t = t || demoTable();
    var out = {}, sz = group('size');
    out.size = sizeIndex(t, String(c.size)) !== -1 ? String(c.size) : sizeIndex(t, sz.def) !== -1 ? sz.def : t.sizes[0].id;
    var si = sizeIndex(t, out.size);
    GROUPS.forEach(function (g) {
      if (g.id === 'size') return;
      var ok = availItems(t, g, si).map(function (it) { return it.id; });
      if (g.type === 'many') {
        var want = Array.isArray(c[g.id]) ? c[g.id] : [];
        out[g.id] = ok.filter(function (id) { return want.indexOf(id) !== -1; });
      } else {
        var v = String(c[g.id]);
        out[g.id] = ok.indexOf(v) !== -1 ? v : ok.indexOf(g.def) !== -1 ? g.def : (ok[0] || null);
      }
    });
    return out;
  }
  function defaults(t) { return normalize({}, t); }

  function label(t, k) { return (t.labels && t.labels[k]) || k; }
  function calc(c, t) {
    c = normalize(c, t);
    var si = sizeIndex(t, c.size), lines = [];
    lines.push({ key: 'base', group: 'size', label: label(t, 'base') + ', ' + t.sizes[si].label, price: priceOf(t, 'base', si) });
    GROUPS.forEach(function (g) {
      if (g.id === 'size' || c[g.id] == null) return;
      (g.type === 'many' ? c[g.id] : [c[g.id]]).forEach(function (id) {
        var k = key(g, id);
        lines.push({ key: k, group: g.id, label: label(t, k), price: priceOf(t, k, si) || 0 });
      });
    });
    var total = 0;
    lines.forEach(function (l) { total += l.price; });
    return { total: total, lines: lines, sizeIndex: si };
  }

  function toQuery(c, t) {
    c = normalize(c, t);
    var parts = [];
    GROUPS.forEach(function (g) {
      var v = c[g.id];
      if (g.type === 'many') { if (v.length) parts.push(g.q + '=' + v.join('.')); }
      else if (v != null) parts.push(g.q + '=' + v);
    });
    return parts.join('&');
  }
  /* Сырая комплектация из адреса — без проверки: прайс производителя может прийти позже. */
  function parseQuery(search) {
    var raw = {}, c = {};
    String(search || '').replace(/^\?/, '').split('&').forEach(function (p) {
      var i = p.indexOf('=');
      if (i > 0) raw[p.slice(0, i)] = p.slice(i + 1);
    });
    GROUPS.forEach(function (g) {
      var v = raw[g.q];
      if (v == null) return;
      try { v = decodeURIComponent(v); } catch (e) { return; }
      if (v.length > 120) return;
      c[g.id] = g.type === 'many' ? v.split('.') : v;
    });
    return c;
  }
  function fromQuery(search, t) { return normalize(parseQuery(search), t); }

  function money(n) {
    n = Math.round(Number(n) || 0);
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NB) + NB + '₽';
  }

  function summary(c, t, url, noPrice) {
    c = normalize(c, t);
    var r = calc(c, t), out = ['Здравствуйте! Хочу рассчитать баню по комплектации:'];
    r.lines.forEach(function (l) {
      var g = group(l.group);
      var name = l.key === 'base' ? 'Размер ' + t.sizes[r.sizeIndex].label
        : (g.id === 'wall' || g.id === 'roof' || g.id === 'kr' || g.id === 'col') ? g.title + ': ' + l.label : l.label;
      out.push('— ' + name);
    });
    if (!noPrice) out.push('Предварительно: ' + money(r.total));
    if (url) out.push('Комплектация: ' + url);
    return out.join('\n');
  }

  function parseCSV(text) {
    var rows = [], row = [], f = '', q = false, s = String(text || '');
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (q) {
        if (ch === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else f += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && s[i + 1] === '\n') i++;
        row.push(f); rows.push(row); row = []; f = '';
      } else f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  /* «3×4», «3x4», «3х4 м», «2,35 × 6» → размер; ширина 2–7 м, длина 3–10 м (что модель умеет рисовать) */
  function parseSize(s) {
    var m = clean(s).replace(/\s*м\.?$/i, '').match(/^(\d{1,2}(?:[.,]\d{1,2})?)\s*[x×хХ*]\s*(\d{1,2}(?:[.,]\d{1,2})?)$/);
    if (!m) return null;
    var a = parseFloat(m[1].replace(',', '.')), b = parseFloat(m[2].replace(',', '.'));
    var w = Math.min(a, b), l = Math.max(a, b);
    if (!(w >= 2 && w <= 7 && l >= 3 && l <= 10)) return null;
    return mkSize(w, l);
  }
  var NONE = /^(нет|-|—|–|н\/д)?$/i;
  /* число → цена; «нет», «—» или пусто → опции нет; иное → ошибка (undefined) */
  function cell(s) {
    var c = clean(s);
    if (NONE.test(c)) return null;
    var d = c.replace(/[\s  ]/g, '').replace(/(₽|руб\.?|р\.?)$/i, '');
    if (!/^\d{1,8}$/.test(d)) return undefined;
    return parseInt(d, 10);
  }
  /* Таблица: Код | Название | <размер> | <размер> … | Пояснение. Размеры — из шапки.
     Строка с ошибкой в цене не применяется (опции не будет) и попадает в skipped. Без строки base прайса нет (table: null). */
  function applyRows(rows) {
    var head = -1, cols = [];
    rows = rows || [];
    for (var i = 0; i < rows.length && head < 0; i++) {
      var r = rows[i], cs = [];
      for (var j = 2; j < r.length; j++) { var sz = parseSize(r[j]); if (!sz) break; cs.push({ j: j, size: sz }); }
      if (cs.length) { head = i; cols = cs; }
    }
    if (head < 0) return { table: null, applied: 0, skipped: [] };
    var seen = {};
    cols = cols.filter(function (c) { if (seen[c.size.id]) return false; seen[c.size.id] = 1; return true; });
    var prices = {}, labels = {}, skipped = [], applied = 0;
    for (var k = head + 1; k < rows.length; k++) {
      var row = rows[k], code = clean(row[0]);
      if (!KEYS[code] || prices[code]) continue;
      var p = [], bad = false;
      cols.forEach(function (c) { var v = cell(row[c.j]); if (v === undefined) bad = true; p.push(v === undefined ? null : v); });
      if (bad) { skipped.push(code); continue; }                    /* ошибка в цене — опцию не показываем */
      if (p.every(function (v) { return v === null; })) continue;   /* «нет» везде — производитель её не предлагает */
      prices[code] = p; applied++;
      var nm = clean(row[1]).slice(0, 80);
      labels[code] = nm || defaultLabel(code);
    }
    if (!prices.base) return { table: null, applied: 0, skipped: skipped };
    /* размер без базовой цены не продаётся */
    var keep = [];
    cols.forEach(function (c, i) { if (prices.base[i] != null && prices.base[i] >= 1000) keep.push(i); });
    if (!keep.length) return { table: null, applied: 0, skipped: skipped };
    Object.keys(prices).forEach(function (c) { prices[c] = keep.map(function (i) { return prices[c][i]; }); });
    GROUPS.forEach(function (g) { (g.items || []).forEach(function (it) { var kk = key(g, it.id); if (!labels[kk]) labels[kk] = it.label; }); });
    if (!labels.base) labels.base = BASE_LABEL;
    return { table: { sizes: keep.map(function (i) { return cols[i].size; }), prices: prices, labels: labels }, applied: applied, skipped: skipped };
  }
  function defaultLabel(code) {
    if (code === 'base') return BASE_LABEL;
    var i = code.indexOf('-'), g = group(code.slice(0, i)), id = code.slice(i + 1);
    for (var n = 0; g && n < g.items.length; n++) if (g.items[n].id === id) return g.items[n].label;
    return code;
  }

  function geometry(c, t) {
    c = normalize(c, t);
    var s = t.sizes[sizeIndex(t, c.size)];
    function v(id) { return c[id] != null ? c[id] : GEO_DEF[id]; }
    return { w: s.w, l: s.l, wall: v('wall'), roof: v('roof'), terrace: Number(v('terr')) / 10, svai: c.x.indexOf('svai') !== -1, kr: v('kr'), col: v('col') };
  }

  return {
    GROUPS: GROUPS, group: group, items: items, offered: offered, availItems: availItems, sizeIndex: sizeIndex, priceOf: priceOf,
    demoTable: demoTable, defaults: defaults, normalize: normalize, calc: calc,
    toQuery: toQuery, parseQuery: parseQuery, fromQuery: fromQuery, money: money, summary: summary,
    parseCSV: parseCSV, parseSize: parseSize, applyRows: applyRows, geometry: geometry
  };
});
