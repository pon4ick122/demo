// Перрон, рулёжная линия и самолёт, который едет по ней вместе с прокруткой. Все размеры на земле в метрах, S = пикселей в метре.
(() => {
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const world = $('#world'), field = $('#field'), planeEl = $('#plane'), shadowEl = $('#shadow'), traffic = $('#traffic'), turn = $('#turn');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const YEL = '#f5b700', INK = '#0e1012', RED = '#bf2a1d';
let S = 12, W = 0, P, CP, g = {}, cur = 0, state = 'roll', fly = null, litL, ready = false;

// ---------- покрытия ----------
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return `url(${c.toDataURL('image/png')})`; }
function speck(x, w, h, n, r, dark, light) { for (let i = 0; i < n; i++) { x.fillStyle = r() < .5 ? dark : light; const d = r() < .85 ? 1 : 2; x.fillRect(r() * w | 0, r() * h | 0, d, d); } }
const concrete = tex(720, 720, (x, w, h) => {
  const r = rnd(41), n = 8, a = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = Math.round((r() - .5) * 5); x.fillStyle = `rgb(${228 + v},${227 + v},${221 + v})`; x.fillRect(i * a, j * a, a, a); }
  [[1, 5, .2, .5, .5, .5], [6, 2, 0, 0, 1, .42]].forEach(([i, j, u, v, p, q]) => { x.fillStyle = 'rgba(120,120,112,.11)'; x.fillRect((i + u) * a, (j + v) * a, p * a, q * a); });
  speck(x, w, h, 26000, r, 'rgba(70,72,70,.07)', 'rgba(255,255,255,.2)');
  x.strokeStyle = '#c6c4bb'; x.lineWidth = 2; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * a, 0); x.lineTo(i * a, h); x.moveTo(0, i * a); x.lineTo(w, i * a); x.stroke(); }
  x.strokeStyle = 'rgba(110,110,104,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(3 * a, 4.3 * a); x.lineTo(3.22 * a, 4.42 * a); x.lineTo(3.4 * a, 4.36 * a); x.lineTo(3.61 * a, 4.55 * a); x.lineTo(4 * a, 4.6 * a); x.stroke();
});
const asphalt = tex(480, 480, (x, w, h) => { const r = rnd(77); x.fillStyle = '#4b4e51'; x.fillRect(0, 0, w, h); speck(x, w, h, 30000, r, 'rgba(20,22,24,.22)', 'rgba(210,214,216,.1)'); });
const grass = tex(480, 480, (x, w, h) => { const r = rnd(19); x.fillStyle = '#a9b08f'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,235,.07)'; x.fillRect(0, 0, w / 2, h); speck(x, w, h, 32000, r, 'rgba(66,78,44,.2)', 'rgba(228,232,196,.22)'); });

// ---------- техника сверху, перёд смотрит вверх ----------
const win = '#2a3035';
const ART = {
  lead: { w: 2, l: 4.7, s: `<rect x="-1" y="-2.35" width="2" height="4.7" rx=".45" fill="${YEL}"/><path d="M-.78 -.95L-.66 -1.5H.66L.78 -.95ZM-.76 1.75L-.62 2.05H.62L.76 1.75Z" fill="${win}"/><path d="M-.93 -.8V1.6M.93 -.8V1.6" stroke="${win}" stroke-width=".12"/><rect x="-.72" y="-.75" width="1.44" height="2.3" fill="#ffd84d"/>${[0, 1, 2, 3, 4, 5].map(i => [0, 1, 2, 3].map(j => (i + j) % 2 ? '' : `<rect x="${-.72 + j * .36}" y="${-.55 + i * .33}" width=".36" height=".33" fill="${INK}"/>`).join('')).join('')}<path d="M-.8 -2.2H-.4M.4 -2.2H.8" stroke="#fff" stroke-width=".16"/>` },
  bus: { w: 3, l: 13.8, s: `<rect x="-1.5" y="-6.9" width="3" height="13.8" rx=".55" fill="#f2f4f4"/><path d="M-1.3 -6.1L-1.2 -6.7H1.2L1.3 -6.1Z" fill="${win}"/><path d="M-1.5 4.9H1.5V5.9H-1.5Z" fill="${YEL}"/><g fill="#d3d9dc" stroke="#aab4ba" stroke-width=".07"><rect x="-1" y="-4.7" width="2" height="2.7" rx=".15"/><rect x="-1" y="1.2" width="2" height="2.7" rx=".15"/><rect x="-.5" y="-1.1" width="1" height="1.3" rx=".1"/></g><path d="M-1.62 -6.5H-1.5M1.5 -6.5H1.62" stroke="${win}" stroke-width=".3"/>` },
  bags: { w: 1.8, l: 17, s: `<rect x="-.8" y="-8.5" width="1.6" height="3.1" rx=".25" fill="${YEL}"/><rect x="-.55" y="-7" width="1.1" height="1.1" rx=".1" fill="${win}"/><path d="M0 -5.4V-4.7M0 -1.2V-.5M0 3V3.7" stroke="#4b4e51" stroke-width=".14"/>${[[-4.7, '#7d5a43', '#2f4a67', '#8a8f92', '#5b6b4a'], [-.5, '#2f4a67', '#9b4a3b', '#3b3f42', '#8f7a52'], [3.7, '#3b3f42', '#8a8f92', '#7d5a43', '#2f4a67']].map(([y, a, b, c, d]) => `<rect x="-.85" y="${y}" width="1.7" height="3.5" fill="#c9cfd2"/><rect x="-.72" y="${y + .15}" width=".68" height="1.05" fill="${a}"/><rect x=".04" y="${y + .15}" width=".68" height=".8" fill="${b}"/><rect x="-.72" y="${y + 1.32}" width=".68" height=".85" fill="${c}"/><rect x=".04" y="${y + 1.08}" width=".68" height="1.15" fill="${d}"/><rect x="-.72" y="${y + 2.3}" width="1" height=".75" fill="${b}"/><rect x=".36" y="${y + 2.38}" width=".38" height=".95" fill="${a}"/>`).join('')}` },
  fuel: { w: 2.5, l: 10, s: `<rect x="-1.25" y="-5" width="2.5" height="2.3" rx=".35" fill="${YEL}"/><path d="M-1.05 -4.25L-.95 -4.75H.95L1.05 -4.25Z" fill="${win}"/><rect x="-1.1" y="-2.7" width="2.200" height="7.7" fill="#8b9499"/><rect x="-1.25" y="-2.3" width="2.5" height="7.1" rx="1" fill="#e9edee"/><path d="M-.35 -2V4.500M.35 -2V4.500" stroke="#aab4ba" stroke-width=".08"/><g fill="#c3cacd" stroke="#8b9499" stroke-width=".06"><circle cx="0" cy="-.8" r=".34"/><circle cx="0" cy="1.300" r=".34"/><circle cx="0" cy="3.400" r=".34"/></g>` }
};
const cone = (x, y) => `<circle cx="${x + .22}" cy="${y + .3}" r=".34" fill="#1e222a" opacity=".2"/><circle cx="${x}" cy="${y}" r=".34" fill="#dc5a1c"/><circle cx="${x}" cy="${y}" r=".15" fill="#fff"/>`;
const still = (a, x, y, deg) => { const t = deg * Math.PI / 180, ox = .55, oy = .7; return `<g transform="translate(${x + ox} ${y + oy}) rotate(${deg})"><rect x="${-a.w / 2}" y="${-a.l / 2}" width="${a.w}" height="${a.l}" rx=".4" fill="#1e222a" opacity=".2"/></g><g transform="translate(${x} ${y}) rotate(${deg})">${a.s}</g>`; };

// ---------- линия движения: ломаная со скруглениями, шаг 2 px, курс считается по основным колёсам ----------
function trace(v, R, base) {
  const raw = [[v[0][0], v[0][1]]];
  for (let i = 1; i < v.length - 1; i++) {
    const [ax, ay] = v[i - 1], [bx, by] = v[i], [cx, cy] = v[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), ux = (bx - ax) / l1, uy = (by - ay) / l1, wx = (cx - bx) / l2, wy = (cy - by) / l2;
    const phi = Math.acos(clamp(ux * wx + uy * wy, -1, 1));
    if (phi < .02) { raw.push([bx, by]); continue; }
    const t = Math.min((v[i][2] || R) * Math.tan(phi / 2), l1 * .49, l2 * .49), r = t / Math.tan(phi / 2), k = ux * wy - uy * wx > 0 ? 1 : -1;
    const px = bx - ux * t, py = by - uy * t, ox = px - uy * k * r, oy = py + ux * k * r, a0 = Math.atan2(py - oy, px - ox), m = Math.ceil(phi * r / 4);
    for (let j = 0; j <= m; j++) { const a = a0 + k * phi * j / m; raw.push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]); }
  }
  raw.push([v[v.length - 1][0], v[v.length - 1][1]]);
  const x = [raw[0][0]], y = [raw[0][1]], t = []; let px = x[0], py = y[0], acc = 0;
  for (let i = 1; i < raw.length; i++) {
    const [qx, qy] = raw[i]; let d = Math.hypot(qx - px, qy - py);
    while (acc + d >= 2) { const f = (2 - acc) / d; px += (qx - px) * f; py += (qy - py) * f; x.push(px); y.push(py); d = Math.hypot(qx - px, qy - py); acc = 0; }
    acc += d; px = qx; py = qy;
  }
  let dx = x[1] - x[0], dy = y[1] - y[0], dl = Math.hypot(dx, dy), mx = x[0] - dx / dl * base, my = y[0] - dy / dl * base, last = null;
  for (let i = 0; i < x.length; i++) {
    const ex = x[i] - mx, ey = y[i] - my, e = Math.hypot(ex, ey); mx = x[i] - ex / e * base; my = y[i] - ey / e * base;
    let a = Math.atan2(ex, -ey); if (last === null) { if (a < 0) a += 2 * Math.PI; } else { while (a - last > Math.PI) a -= 2 * Math.PI; while (a - last < -Math.PI) a += 2 * Math.PI; }
    t.push(a); last = a;
  }
  return { x, y, t, n: x.length };
}
const byY = (p, y, hi) => { let a = 0, b = hi; while (a < b) { const m = (a + b) >> 1; p.y[m] < y ? a = m + 1 : b = m; } return a; };
const at = (p, i) => { i = clamp(i, 0, p.n - 1.001); const k = i | 0, f = i - k; return [p.x[k] + (p.x[k + 1] - p.x[k]) * f, p.y[k] + (p.y[k + 1] - p.y[k]) * f, p.t[k] + (p.t[k + 1] - p.t[k]) * f]; };

// ---------- разметка ----------
function layout() {
  W = world.clientWidth; const mob = W < 860;
  S = mob ? clamp(W / 62, 5.6, 7.4) : clamp(W / 120, 7.4, 14);
  document.documentElement.style.setProperty('--S', S + 'px');
  document.body.style.background = `#e4e3dd ${concrete} 50% 64px/${60 * S}px`;
  const o = world.getBoundingClientRect(), q = e => { const b = e.getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, cx: b.left - o.left + b.width / 2, cy: b.top - o.top + b.height / 2, b: b.bottom - o.top }; };
  const H = world.scrollHeight, st = q($('#stand')), hero = q($('#top')), A = q($('#a .roof')), B = q($('#b .roof')), C = q($('#c .roof')), D = q($('#d .roof')), E = q($('#end'));
  const lane = (id, side) => mob ? W * (side === 'r' ? .69 : .31) : q($(id + ' .lane')).cx;
  const xs = mob ? W * .5 : st.cx, xA = lane('#a', 'l'), xB = lane('#b', 'r'), xC = lane('#c', 'l');
  const ys = st.cy + (mob ? 13 : 12.2) * S, road1 = hero.b + (mob ? 3 : 2.5) * S, road2 = (C.b + D.y) / 2 + (mob ? 11 * S : 0);
  const gr0 = E.y + (mob ? 10 : 5) * S, holdY = gr0 + 5.5 * S, rw0 = holdY + 9 * S, rwC = rw0 + 20 * S, rw1 = rw0 + 40 * S;
  const m = 1.5 * S;
  const v = [[xs, -260], [xs, road1 + 5 * S], [xA, A.y - m], [xA, A.b + m], [xB, B.y - m], [xB, B.b + m], [xC, C.y - m], [xC, rwC, 13 * S], [W + 90 * S, rwC]];
  P = trace(v, 11 * S, 12.6 * S);
  CP = trace([...v.slice(0, 7), [xC, road2 + 2 * S, 5 * S], [W + 30 * S, road2 + 2 * S]], 9 * S, 2.8 * S);
  const iT = P.y.findIndex((y, i) => y >= rwC - 13 * S && P.x[i] > xC - 2 && P.x[i] < xC + 2 && y > C.b);
  const sweep = mob ? (xs - xA) / S + 12 : 39;
  g = { mob, ys, holdY, rwC, rw0, rw1, xC, top: o.top + scrollY, roads: [{ y: road1, x: xs, l: sweep, r: 20.5 }, { y: road2, x: xC, l: 20.5, r: 20.5 }], i0: byY(P, ys, iT), iHold: byY(P, holdY - 6.8 * S, iT), iT, cardB: B, yC: C.y };
  g.iLine = P.x.findIndex((x, i) => i > iT && x >= xC + 27 * S); g.iLift = P.x.findIndex((x, i) => i > g.iLine && x >= Math.max(W * .66, P.x[g.iLine] + 10 * S));
  // травы, полоса
  Object.assign($('#grass').style, { top: gr0 + 'px', height: H - gr0 + 'px', backgroundImage: grass, backgroundSize: 24 * S + 'px' });
  Object.assign($('#rwy').style, { top: rw0 + 'px', height: 40 * S + 'px', backgroundImage: asphalt, backgroundSize: 40 * S + 'px' });
  const line = (p, to, from = 0) => { let d = `M${p.x[from].toFixed(1)} ${p.y[from].toFixed(1)}`; for (let i = from + 4; i < to; i += 4) d += `L${p.x[i].toFixed(1)} ${p.y[i].toFixed(1)}`; return d; };
  const f = []; // дальше рисуем в пикселях, где удобно, и в метрах внутри групп
  const tw = 11.5 * S;
  // рулёжка через траву: бетон с раструбами
  f.push(`<path d="M${xC - tw - 9 * S} ${gr0 - 1}Q${xC - tw} ${gr0} ${xC - tw} ${gr0 + 6 * S}V${rw0 - 6 * S}Q${xC - tw} ${rw0} ${xC - tw - 9 * S} ${rw0 + 1}H${xC + tw + 9 * S}Q${xC + tw} ${rw0} ${xC + tw} ${rw0 - 6 * S}V${gr0 + 6 * S}Q${xC + tw} ${gr0} ${xC + tw + 9 * S} ${gr0 - 1}Z" fill="#dcdbd4"/>`);
  // служебные дороги
  g.roads.forEach(r => f.push(`<rect x="0" y="${r.y - 4 * S}" width="${W}" height="${8 * S}" fill="#d3d2cb"/><path d="M0 ${r.y - 4 * S}H${W}M0 ${r.y + 4 * S}H${W}" stroke="#fff" stroke-width="${.3 * S}"/><path d="M0 ${r.y}H${W}" stroke="#fff" stroke-width="${.22 * S}" stroke-dasharray="${2.4 * S} ${2.4 * S}"/><path d="M${r.x - r.l * S} ${r.y}V${r.y + 3.8 * S}M${r.x + r.r * S} ${r.y}V${r.y - 3.8 * S}" stroke="#fff" stroke-width="${.6 * S}"/>`));
  // стоянка: красная линия безопасности, техника, конусы, номер
  f.push(`<g transform="translate(${xs} ${ys}) rotate(180) scale(${S}) translate(0 -5.07)"><path d="M-3.6 -3.4H3.6L4.6 8.2L20.6 16.6V25.4L8.6 26.4V41H-8.6V26.4L-20.600 25.4V16.600L-4.600 8.200Z" fill="none" stroke="${RED}" stroke-width=".26"/></g>`);
  if (!mob) f.push(`<g transform="translate(${xs} ${ys}) scale(${S}) translate(0 5.07)">${still(ART.bags, 17, -33.4, 62)}${still(ART.fuel, -13.6, -32.6, -24)}${[[-19.3, -18], [-19.3, -21], [19.3, -18], [19.3, -21]].map(c => cone(...c)).join('')}</g>`);
  else f.push(`<g transform="translate(${xs} ${ys}) scale(${S}) translate(0 5.07)">${still(ART.fuel, -16.5, -31, -20)}${still(ART.bags, 17, -31.500, 24)}</g>`);
  // рулёжная линия
  const dl = line(P, P.x.findIndex((x, i) => i > iT && x >= xC + 14 * S), mob ? byY(P, st.y + 1.5 * S, iT) : 0), wB = Math.max(5, .72 * S), wY = Math.max(3, .4 * S);
  f.push(`<path d="${dl}" fill="none" stroke="#1b1d1f" stroke-width="${wB}"/><path d="${dl}" fill="none" stroke="${YEL}" stroke-width="${wY}"/>`);
  const box = (x, y, t, c = INK, k = YEL, fs = 3.1) => { const w = (t.length * .62 * fs + 1.7) * S, h = (fs + 1) * S; return `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="${c}"/><text x="${x}" y="${y + fs * .355 * S}" font-size="${fs * S}" text-anchor="middle" fill="${k}">${t}</text>`; };
  f.push(box(xs + 8.6 * S, ys + 6.4 * S, '12'));
  if (!mob) { f.push(box(xA + 4.6 * S, A.y + 8 * S, 'A')); f.push(box(xB - 4.6 * S, B.y + 8 * S, 'B')); f.push(box(xC + 4.6 * S, C.y + 8 * S, 'C')); }
  // подход к полосе: усиленная осевая, линия ожидания, красный знак
  const hx0 = xC - tw + .8 * S, hx1 = xC + tw - .8 * S, hl = (dy, dash) => `<path d="M${hx0} ${holdY + dy * S}H${hx1}" stroke="${YEL}" stroke-width="${.34 * S}" ${dash ? `stroke-dasharray="${1.1 * S} ${1.1 * S}"` : ''}/>`;
  f.push(`<path d="M${xC - .9 * S} ${E.y}V${holdY - .6 * S}M${xC + .9 * S} ${E.y}V${holdY - .6 * S}" stroke="${YEL}" stroke-width="${.3 * S}" stroke-dasharray="${2 * S} ${1.3 * S}"/><rect x="${hx0 - .3 * S}" y="${holdY - .4 * S}" width="${hx1 - hx0 + .6 * S}" height="${2.9 * S}" fill="#1b1d1f"/>${hl(0)}${hl(.7)}${hl(1.4, 1)}${hl(2.1, 1)}`);
  f.push(`<path d="${line({ x: [xC, xC], y: [holdY - S, holdY + 4 * S] }, 1)}V${holdY + 4 * S}" stroke="${YEL}" stroke-width="${wY}"/>`);
  { const x = xC + tw + (mob ? 7.6 : 8.5) * S, y = holdY + 1.6 * S, w = (mob ? 11.4 : 11.6) * S, h = 4.300 * S; f.push(`<rect x="${x - w / 2 + .5 * S}" y="${y - h / 2 + .7 * S}" width="${w}" height="${h}" fill="#1e222a" opacity=".22"/><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" fill="${RED}"/><text x="${x}" y="${y + 1.05 * S}" font-size="${3 * S}" text-anchor="middle" fill="#fff">09-27</text>`); }
  // полоса: кромки, зебра порога, номер, осевая, огни
  const thr = xC + 15.5 * S, z0 = thr + 3 * S, zl = (mob ? 10 : 20) * S, wh = '#f4f4ef';
  f.push(`<path d="M0 ${rw0 + 1.1 * S}H${W}M0 ${rw1 - 1.1 * S}H${W}" stroke="${wh}" stroke-width="${.9 * S}"/>`);
  for (let tip = 2 * S; tip < xC - 3 * S; tip += 12 * S) f.push(`<path d="M${tip - 15 * S} ${rw0 + 5 * S}L${tip} ${rwC}L${tip - 15 * S} ${rw1 - 5 * S}" fill="none" stroke="${YEL}" stroke-width="${.9 * S}"/>`);
  f.push(`<path d="M${thr} ${rw0 + 3 * S}V${rw1 - 3 * S}" stroke="${wh}" stroke-width="${1.2 * S}"/>`);
  for (let i = 0; i < 6; i++) for (const y of [rw0 + (3.4 + i * 2.35) * S, rw1 - (3.4 + i * 2.35 + 1.3) * S]) f.push(`<rect x="${z0}" y="${y}" width="${zl}" height="${1.3 * S}" fill="${wh}"/>`);
  f.push(`<text transform="translate(${z0 + zl + (mob ? 3 : 5) * S} ${rwC}) rotate(90)" font-size="${11 * S}" text-anchor="middle" fill="${wh}">09</text>`);
  f.push(`<path d="M${z0 + zl + (mob ? 15 : 19) * S} ${rwC}H${W}" stroke="${wh}" stroke-width="${.75 * S}" stroke-dasharray="${15 * S} ${10 * S}"/>`);
  let lamps = ''; for (let x = 4 * S; x < W; x += 15 * S) lamps += (Math.abs(x - xC) < tw + 9 * S ? '' : `<circle cx="${x}" cy="${rw0 - .9 * S}" r="${.32 * S}"/>`) + `<circle cx="${x}" cy="${rw1 + .9 * S}" r="${.32 * S}"/>`;
  f.push(`<g fill="#fff" stroke="#6d7267" stroke-width="${.1 * S}">${lamps}</g>`);
  let blue = ''; for (let y = gr0 + 7 * S; y < rw0 - 5 * S; y += 3.6 * S) blue += `<circle cx="${xC - tw - .9 * S}" cy="${y}" r="${.32 * S}"/><circle cx="${xC + tw + .9 * S}" cy="${y}" r="${.32 * S}"/>`;
  f.push(`<g fill="#2b5fc0">${blue}</g>`);
  field.setAttribute('width', W); field.setAttribute('height', H); field.innerHTML = f.join('');
  // борт
  const vb = 'viewBox="-20 -2 40 42"', pos = `width="${40 * S}" height="${42 * S}" style="left:${-20 * S}px;top:${-7.07 * S}px"`;
  shadowEl.innerHTML = `<svg ${vb} ${pos} fill="#1e222a">${PLANE.shade}</svg>`;
  planeEl.innerHTML = `<svg ${vb} ${pos}>${PLANE.defs}<g>${PLANE.skin}</g><g class="ll">${PLANE.skinL}</g></svg>`; litL = $('.ll', planeEl);
  buildTraffic();
  if (!ready) { cur = aim(); ready = true; } else if (state === 'roll') cur = aim(); else reset();
}

// ---------- движение техники ----------
let cars = [];
function buildTraffic() {
  const old = cars;
  cars = [['bags', 0, 1, .3], ['bus', 0, -1, .55], ['bus', 1, -1, .62], ['lead', -1, 1, 0]].map(([k, road, dir, p], i) => ({ k, road, dir, a: ART[k], x: old[i] ? old[i].x / old[i].W * W : W * p, W, v: 0 }));
  traffic.innerHTML = cars.map(c => { const { w, l, s } = c.a, box = `width="${4 * S}" height="${(l + 1) * S}" viewBox="-2 ${-(l + 1) / 2} 4 ${l + 1}" style="left:${-2 * S}px;top:${-(l + 1) / 2 * S}px"`; return `<div class="mover"><svg ${box}><rect x="${-w / 2}" y="${-l / 2}" width="${w}" height="${l}" rx=".4" fill="#1e222a" opacity=".22"/></svg></div><div class="mover"><svg ${box}>${s}</svg></div>`; }).join('');
  $$('.mover', traffic).forEach((e, i) => { const c = cars[i >> 1]; i % 2 ? c.el = e : c.sh = e; });
}
const put = (e, x, y, t, z = 1) => { e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${t.toFixed(4)}rad) scale(${z.toFixed(4)})`; };
function drive(dt, py) {
  for (const c of cars) {
    if (c.k === 'lead') { // машина сопровождения едет впереди и съезжает на дорогу перед полосой
      const i = Math.min(cur, g.iHold) + (5.07 + 7.4) * S / 2 + (cur - g.i0) * .035, on = i < CP.n - 2; c.el.style.opacity = c.sh.style.opacity = on ? 1 : 0; if (!on) continue;
      const [x, y, t] = at(CP, i); put(c.sh, x + .5 * S, y + .65 * S, t); put(c.el, x, y, t); continue;
    }
    const r = g.roads[c.road], len = c.a.l * S / 2, sp = (c.k === 'bus' ? 6.5 : 4.6) * S;
    const busy = py > r.y - 17 * S && py < r.y + 34 * S, zin = c.dir > 0 ? r.x - r.l * S : r.x + r.r * S, zout = c.dir > 0 ? r.x + r.r * S : r.x - r.l * S, gap = (zin - (c.x + c.dir * len)) * c.dir, out = (c.x - c.dir * len - zout) * c.dir > 0;
    let goal = sp; if (busy) { if (gap > -.3 * S) goal = Math.min(sp, Math.sqrt(Math.max(0, gap - .4 * S) * 9 * S)); else if (!out) goal = sp * 2.4; }
    c.v += (goal - c.v) * Math.min(1, dt * 4); if (goal < 1 && c.v < 2) c.v = 0; if (!calm) c.x += c.dir * c.v * dt;
    if (c.dir > 0 && c.x - len > W + 6 * S) c.x = -len - 12 * S; if (c.dir < 0 && c.x + len < -6 * S) c.x = W + len + 12 * S;
    const y = r.y + c.dir * 2 * S, t = c.dir * Math.PI / 2; put(c.sh, c.x + .5 * S, y + .65 * S, t); put(c.el, c.x, y, t);
  }
}

// ---------- самолёт за прокруткой ----------
function aim() {
  const vh = innerHeight, sc = scrollY, k0 = (g.ys + g.top) / vh, span = Math.max(.8, Math.abs(k0 - .56) * 2) * vh;
  const y = sc + vh * (k0 + (.56 - k0) * smooth(sc / span)) - g.top;
  return clamp(byY(P, y, g.iT), g.i0, g.iHold);
}
function reset() { state = 'roll'; fly = null; cur = aim(); }
let last = performance.now();
let hand = false;
function frame(now) { if (hand) return; tick(Math.min(.05, (now - last) / 1000)); last = now; requestAnimationFrame(frame); }
function tick(dt) {
  let h = 0;
  if (state === 'roll') { const to = aim(); cur += (to - cur) * (calm ? 1 : 1 - Math.exp(-dt * 5.5)); }
  else if (state === 'fly') {
    if (fly.p === 0) { const left = (g.iLine - cur) * 2, max = Math.min(25 * S, Math.sqrt(Math.max(0, left) * 14 * S) + 6); fly.v += (max - fly.v) * Math.min(1, dt * 2.6); cur += fly.v * dt / 2; if (left < 3) { fly.p = 1; fly.t = 0; } }
    else if (fly.p === 1) { fly.t += dt; if (fly.t > .55) { fly.p = 2; fly.v = 0; } }
    else { fly.v += (g.mob ? 20 : 26) * S * dt; cur += fly.v * dt / 2; if (cur > g.iLift) fly.h = Math.min(1, fly.h + dt / 1.500); h = fly.h * fly.h * (3 - 2 * fly.h); }
    if (cur >= P.n - 4) { state = 'gone'; if (!hand) done.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  } else if (state === 'gone' && scrollY + innerHeight * .56 - g.top < g.yC) { reset(); restore(); }
  const [x, y, t] = at(P, cur), gone = state === 'gone';
  planeEl.style.opacity = gone ? 0 : 1; shadowEl.style.opacity = gone ? 0 : .22 - .11 * h;
  put(planeEl, x, y, t, 1 + .34 * h); put(shadowEl, x + (.9 + 9 * h) * S, y + (1.2 + 12 * h) * S, t, 1 + .06 * h);
  litL.style.opacity = smooth((.25 + .6 * Math.cos(t) + .8 * Math.sin(t)) / .5).toFixed(3);
  drive(dt, state === 'roll' ? y : g.rwC);
  turn.style.setProperty('--q', clamp((y + 5 * S - g.cardB.y - 90) / (g.cardB.b - g.cardB.y - 90), 0, 1).toFixed(4));
  const mid = scrollY + innerHeight * .5 - g.top; let onNow = '';
  for (const s of ['a', 'b', 'c', 'd']) { const r = $('#' + s + ' .roof'); if (r.getBoundingClientRect().top < innerHeight * .55) onNow = s; }
  $$('.sign').forEach(e => e.classList.toggle('on', e.dataset.s === onNow));
}

// ---------- заявка ----------
const form = $('#form'), done = $('#done'), err = $('#err');
form.addEventListener('submit', e => {
  e.preventDefault(); let bad = null;
  for (const f of [form.name, form.contact].map((_, i) => form.elements[i ? 'contact' : 'name'])) { const no = !f.value.trim(); f.classList.toggle('bad', no); f.setAttribute('aria-invalid', no); if (no && !bad) bad = f; }
  const ag = form.elements.agree; ag.closest('.ok').classList.toggle('bad', !ag.checked);
  err.textContent = bad ? 'Заполните имя и контакт' : ag.checked ? '' : 'Нужно согласие на обработку данных';
  if (bad || !ag.checked) { (bad || ag).focus(); return; }
  const h = form.offsetHeight; form.hidden = true; form.style.display = 'none'; done.hidden = false; done.style.minHeight = h + 'px'; done.focus({ preventScroll: true });
  if (calm) return;
  if (!hand) scrollTo({ top: g.top + g.rwC - innerHeight * .62, behavior: 'smooth' });
  state = 'fly'; fly = { p: 0, v: 0, h: 0, t: 0 };
});
function restore() { form.hidden = false; form.style.display = ''; done.hidden = true; }
$('#again').addEventListener('click', () => { restore(); reset(); form.reset(); $('#d').scrollIntoView(); });
$$('.stands details').forEach((d, _, all) => d.addEventListener('toggle', () => { if (d.open) all.forEach(o => { if (o !== d) o.open = false; }); layout(); }));

let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (world.clientWidth !== W) layout(); }, 120); });
layout(); layout(); requestAnimationFrame(frame);
document.fonts.ready.then(layout); addEventListener('load', layout);
window.__avia = { tick, hand() { hand = true; }, get s() { return { S, W, cur, state, g }; } };
})();
