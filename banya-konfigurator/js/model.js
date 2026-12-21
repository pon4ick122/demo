/* Конфигуратор бани: опции, прайс, расчёт, ссылка на комплектацию, разбор таблицы производителя.
   Без DOM и Three.js: работает в браузере (window.BKModel) и в Node (тесты в test/). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BKModel = factory();
})(this, function () {
  'use strict';
  var NB = ' ';

  /* w — ширина (по оси Z модели), l — длина (по оси X). Порядок размеров = порядок столбцов в прайсе. */
  var SIZES = [
    { id: '3x4', w: 3, l: 4, label: '3 × 4 м' },
    { id: '4x5', w: 4, l: 5, label: '4 × 5 м' },
    { id: '5x6', w: 5, l: 6, label: '5 × 6 м' },
    { id: '6x6', w: 6, l: 6, label: '6 × 6 м' }
  ];

  /* q — ключ в ссылке. one — выбор одного, many — несколько галочек. */
  var GROUPS = [
    { id: 'size', q: 's', title: 'Размер', type: 'one', def: '4x5', items: SIZES },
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

  /* Демонстрационный прайс: [3×4, 4×5, 5×6, 6×6]. У производителя подменяется его таблицей. */
  var PRICES = {
    'base':       [389000, 529000, 739000, 869000],
    'roof-gable': [0, 0, 0, 0],
    'roof-shed':  [18000, 24000, 31000, 36000],
    'terr-0':     [0, 0, 0, 0],
    'terr-15':    [49000, 59000, 69000, 79000],
    'terr-25':    [79000, 94000, 109000, 119000],
    'kr-metal':   [0, 0, 0, 0],
    'kr-soft':    [36000, 48000, 64000, 72000],
    'kr-falc':    [42000, 56000, 74000, 84000],
    'col-nat':    [0, 0, 0, 0],
    'col-teak':   [14000, 19000, 26000, 31000],
    'col-oreh':   [14000, 19000, 26000, 31000],
    'col-grey':   [16000, 22000, 29000, 34000],
    'x-svai':     [42000, 52000, 64000, 72000],
    'x-pech':     [28000, 28000, 32000, 32000],
    'x-utepl':    [24000, 32000, 41000, 48000],
    'x-dost':     [35000, 40000, 50000, 55000]
  };
  var BASE_LABEL = 'Сруб из бревна, крыша, дровяная печь';

  function group(id) { for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].id === id) return GROUPS[i]; return null; }
  function has(g, id) { for (var i = 0; i < g.items.length; i++) if (g.items[i].id === id) return g.items[i]; return null; }
  function sizeIndex(id) { for (var i = 0; i < SIZES.length; i++) if (SIZES[i].id === id) return i; return -1; }

  function defaultTable() {
    var prices = {}, labels = { base: BASE_LABEL };
    Object.keys(PRICES).forEach(function (k) { prices[k] = PRICES[k].slice(); });
    GROUPS.forEach(function (g) {
      if (g.id === 'size') return;
      g.items.forEach(function (it) { labels[g.id + '-' + it.id] = it.label; });
    });
    return { prices: prices, labels: labels };
  }
  function copyTable(t) {
    var p = {}, l = {};
    Object.keys(t.prices).forEach(function (k) { p[k] = t.prices[k].slice(); });
    Object.keys(t.labels).forEach(function (k) { l[k] = t.labels[k]; });
    return { prices: p, labels: l };
  }

  function defaults() {
    var c = {};
    GROUPS.forEach(function (g) { c[g.id] = g.type === 'many' ? [] : g.def; });
    return c;
  }
  function normalize(c) {
    c = c || {};
    var out = {};
    GROUPS.forEach(function (g) {
      if (g.type === 'many') {
        var want = Array.isArray(c[g.id]) ? c[g.id] : [];
        out[g.id] = g.items.map(function (it) { return it.id; }).filter(function (id) { return want.indexOf(id) !== -1; });
      } else {
        out[g.id] = has(g, String(c[g.id])) ? String(c[g.id]) : g.def;
      }
    });
    return out;
  }

  function label(t, key) { return (t.labels && t.labels[key]) || key; }
  function calc(c, t) {
    c = normalize(c);
    var i = sizeIndex(c.size), lines = [];
    lines.push({ key: 'base', group: 'size', label: label(t, 'base') + ', ' + SIZES[i].label, price: t.prices.base[i] });
    GROUPS.forEach(function (g) {
      if (g.id === 'size') return;
      var ids = g.type === 'many' ? c[g.id] : [c[g.id]];
      ids.forEach(function (id) {
        var key = g.id + '-' + id;
        lines.push({ key: key, group: g.id, label: label(t, key), price: (t.prices[key] || [0, 0, 0, 0])[i] || 0 });
      });
    });
    var total = 0;
    lines.forEach(function (l) { total += l.price; });
    return { total: total, lines: lines, sizeIndex: i };
  }

  function toQuery(c) {
    c = normalize(c);
    var parts = [];
    GROUPS.forEach(function (g) {
      if (g.type === 'many') { if (c[g.id].length) parts.push(g.q + '=' + c[g.id].join('.')); }
      else parts.push(g.q + '=' + c[g.id]);
    });
    return parts.join('&');
  }
  function fromQuery(search) {
    var raw = {}, c = {};
    String(search || '').replace(/^\?/, '').split('&').forEach(function (p) {
      var i = p.indexOf('=');
      if (i > 0) raw[p.slice(0, i)] = p.slice(i + 1);
    });
    GROUPS.forEach(function (g) {
      var v = raw[g.q];
      if (v == null) return;
      try { v = decodeURIComponent(v); } catch (e) { return; }
      c[g.id] = g.type === 'many' ? v.split('.') : v;
    });
    return normalize(c);
  }

  function money(n) {
    n = Math.round(Number(n) || 0);
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NB) + NB + '₽';
  }

  function summary(c, t, url) {
    c = normalize(c);
    var r = calc(c, t), out = ['Здравствуйте! Хочу рассчитать баню по комплектации:'];
    r.lines.forEach(function (l) {
      var g = group(l.group);
      var name = l.key === 'base' ? 'Размер ' + SIZES[r.sizeIndex].label
        : (g.id === 'roof' || g.id === 'kr' || g.id === 'col') ? g.title + ': ' + l.label : l.label;
      out.push('— ' + name);
    });
    out.push('Предварительно: ' + money(r.total));
    if (url) out.push('Комплектация: ' + url);
    return out.join('\n');
  }

  function parseCSV(t) {
    var rows = [], row = [], f = '', q = false;
    t = String(t || '');
    for (var i = 0; i < t.length; i++) {
      var ch = t[i];
      if (q) {
        if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else f += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && t[i + 1] === '\n') i++;
        row.push(f); rows.push(row); row = []; f = '';
      } else f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function price(s) {
    var d = clean(s).replace(/[\s  ]/g, '').replace(/(₽|руб\.?|р\.?)$/i, '');
    if (!/^\d{1,8}$/.test(d)) return null;
    return parseInt(d, 10);
  }
  /* Таблица: Код | Название | 3×4 | 4×5 | 5×6 | 6×6 | Пояснение. Строка с ошибкой в цене не применяется.
     Без корректной строки base таблица не применяется вовсе: лучше демо-цены, чем дыра в расчёте. */
  function applyRows(rows, t) {
    var out = copyTable(t), applied = 0, skipped = [], hasBase = false, upd = [];
    (rows || []).forEach(function (r) {
      var k = clean(r[0]);
      if (!/^[a-z0-9-]{2,40}$/.test(k) || !out.prices[k]) return;
      var p = [];
      for (var j = 0; j < SIZES.length; j++) {
        var v = price(r[2 + j]);
        if (v === null) { skipped.push(k); return; }
        p.push(v);
      }
      if (k === 'base') { if (p.some(function (v) { return v < 1000; })) { skipped.push(k); return; } hasBase = true; }
      upd.push({ k: k, p: p, name: clean(r[1]).slice(0, 80) });
    });
    if (!hasBase) return { table: copyTable(t), applied: 0, skipped: skipped };
    upd.forEach(function (u) {
      out.prices[u.k] = u.p;
      if (u.name) out.labels[u.k] = u.name;
      applied++;
    });
    return { table: out, applied: applied, skipped: skipped };
  }

  function geometry(c) {
    c = normalize(c);
    var s = SIZES[sizeIndex(c.size)];
    return { w: s.w, l: s.l, roof: c.roof, terrace: Number(c.terr) / 10, svai: c.x.indexOf('svai') !== -1, kr: c.kr, col: c.col };
  }

  return {
    SIZES: SIZES, GROUPS: GROUPS, group: group, sizeIndex: sizeIndex,
    defaultTable: defaultTable, defaults: defaults, normalize: normalize, calc: calc,
    toQuery: toQuery, fromQuery: fromQuery, money: money, summary: summary,
    parseCSV: parseCSV, applyRows: applyRows, geometry: geometry
  };
});
