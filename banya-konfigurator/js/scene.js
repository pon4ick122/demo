/* 3D-баня для конфигуратора: процедурная модель по параметрам {w, l, roof, terrace, svai, kr, col}.
   Three.js r128, без GLB. 1 единица = 1 метр. Ось X — длина бани, Z — ширина, вход с террасы со стороны +X.
   BKScene.create(canvas) → { set(geo), reset(), check(), info() }. check() — самопроверка геометрии для тестов. */
(function () {
  'use strict';

  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y) { var s = 0, a = .5, f = 1; for (var i = 0; i < 4; i++) { s += vnoise(x * f, y * f) * a; f *= 2; a *= .5; } return s; }

  function create(canvas, opts) {
    opts = opts || {};
    var THREE = window.THREE;
    if (!canvas || !THREE) return null;
    var r;
    try { r = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { return null; }
    if (!r.getContext()) return null;

    var mob = matchMedia('(max-width: 820px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2));
    r.outputEncoding = THREE.sRGBEncoding;
    if (!mob) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
    var L = function (h) { return new THREE.Color(h).convertSRGBToLinear(); };

    var sc = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(30, 1.5, .1, 200);

    /* ---------- свет ---------- */
    sc.add(new THREE.HemisphereLight(L('#ffffff'), L('#d6d0c4'), .62));
    var key = new THREE.DirectionalLight(L('#fff6ea'), .9);
    if (!mob) { key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0008; key.shadow.radius = 3; }
    sc.add(key); sc.add(key.target);
    var fill = new THREE.DirectionalLight(L('#eef2f7'), .28); sc.add(fill); sc.add(fill.target);

    /* ---------- текстуры ---------- */
    function canvasTex(w, h, draw, srgb) {
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
      var t = new THREE.CanvasTexture(cv);
      if (srgb) t.encoding = THREE.sRGBEncoding;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
      return t;
    }
    /* дерево: светлая нейтральная основа, цвет пропитки задаётся через material.color */
    var WOOD_BASE = '#EAD9BF';
    function woodTex(w, h, fiber, knots, alongV) {
      return canvasTex(w, h, function (x) {
        var im = x.createImageData(w, h), d = im.data, b = new THREE.Color(WOOD_BASE);
        for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
          var u = i / w, v = j / h;
          var fib = alongV ? fbm(u * fiber, v * 3) : fbm(u * 3, v * fiber);
          var k = (fbm(u * 2, v * 2) - .47) * .22 + (fib - .47) * .3 + (hash(i, j) - .5) * .04;
          var o = (j * w + i) * 4;
          d[o] = Math.max(0, Math.min(255, (b.r + k) * 255)); d[o + 1] = Math.max(0, Math.min(255, (b.g + k * .95) * 255));
          d[o + 2] = Math.max(0, Math.min(255, (b.b + k * .85) * 255)); d[o + 3] = 255;
        }
        x.putImageData(im, 0, 0);
        x.fillStyle = 'rgba(90,60,35,.45)';
        for (var n = 0; n < knots; n++) { var kx = hash(n, 7) * w, ky = hash(n, 13) * h, kr = 2 + hash(n, 3) * 4; x.beginPath(); x.ellipse(kx, ky, alongV ? kr : kr * 2.2, alongV ? kr * 2.2 : kr, 0, 0, 7); x.fill(); }
      }, true);
    }
    /* доски: 1 текстура = 1 м, 7 досок с тёмными швами; vertical — швы вертикальные */
    function boardTex(vertical) {
      var base = woodTex(256, 256, 30, 3, vertical).image;
      return canvasTex(256, 256, function (x, w, h) {
        x.drawImage(base, 0, 0);
        x.fillStyle = 'rgba(60,40,25,.55)';
        for (var i = 0; i < 7; i++) { var p = Math.round(i * h / 7); if (vertical) x.fillRect(p, 0, 2, h); else x.fillRect(0, p, w, 2); }
        x.fillStyle = 'rgba(255,255,255,.08)';
        for (var j = 0; j < 7; j++) { var q = Math.round(j * h / 7) + 2; if (vertical) x.fillRect(q, 0, 1, h); else x.fillRect(0, q, w, 1); }
      }, true);
    }
    /* брус: волокна вдоль, тёмные фаски сверху и снизу каждого бруска (v 0..1 на грань) */
    function brusTex() {
      var base = woodTex(512, 64, 24, 3, false).image;
      return canvasTex(512, 64, function (x, w, h) {
        x.drawImage(base, 0, 0);
        var g = x.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(50,32,18,.6)'); g.addColorStop(.08, 'rgba(50,32,18,0)');
        g.addColorStop(.92, 'rgba(50,32,18,0)'); g.addColorStop(1, 'rgba(50,32,18,.6)');
        x.fillStyle = g; x.fillRect(0, 0, w, h);
      }, true);
    }
    function ringTex() {
      return canvasTex(128, 128, function (x) {
        x.fillStyle = '#F0E2CB'; x.fillRect(0, 0, 128, 128);
        for (var i = 0; i < 14; i++) { x.strokeStyle = 'rgba(120,85,50,' + (.2 + hash(i, 1) * .2) + ')'; x.lineWidth = 1 + hash(i, 2) * 1.4; x.beginPath(); x.arc(64 + hash(i, 5) * 3, 64 + hash(i, 6) * 3, 4 + i * 4.3, 0, 7); x.stroke(); }
        x.strokeStyle = 'rgba(80,55,35,.8)'; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.stroke();
      }, true);
    }
    /* кровля: серые карты (цвет — через material.color) + та же карта как рельеф. 1 текстура = 1 м */
    function roofTex(kind) {
      return canvasTex(256, 256, function (x, w, h) {
        x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, w, h);
        var i, j;
        if (kind === 'metal') {                      /* волна 0,2 м, ступень 0,333 м */
          for (i = 0; i < w; i++) { var s = .5 + .5 * Math.cos(i / w * Math.PI * 2 * 5); x.fillStyle = 'rgba(255,255,255,' + (s * .35) + ')'; x.fillRect(i, 0, 1, h); }
          for (j = 0; j < 3; j++) {
            var y0 = Math.round(j * h / 3);
            var g = x.createLinearGradient(0, y0, 0, y0 + 26);
            g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.25, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = g; x.fillRect(0, y0, w, 26);
          }
        } else if (kind === 'soft') {                 /* ряды 0,2 м, лепестки 0,333 м вразбежку */
          for (j = 0; j < 5; j++) {
            var yr = j * h / 5, off = (j % 2) * w / 6;
            for (i = -1; i < 4; i++) {
              var xx = off + i * w / 3, tone = 190 + Math.round(hash(i + 9, j) * 50);
              x.fillStyle = 'rgb(' + tone + ',' + tone + ',' + tone + ')';
              x.beginPath(); x.moveTo(xx + 3, yr); x.lineTo(xx + w / 3 - 3, yr); x.lineTo(xx + w / 3 - 3, yr + h / 5 - 10);
              x.lineTo(xx + w / 6, yr + h / 5 - 2); x.lineTo(xx + 3, yr + h / 5 - 10); x.closePath(); x.fill();
            }
            x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, yr, w, 2);
          }
          for (i = 0; i < 2000; i++) { x.fillStyle = 'rgba(0,0,0,' + hash(i, 4) * .12 + ')'; x.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2, 2); }
        } else {                                       /* фальц: фальцы каждые 0,5 м */
          for (i = 0; i < 2; i++) {
            var x0 = Math.round(i * w / 2);
            var g2 = x.createLinearGradient(x0 - 6, 0, x0 + 6, 0);
            g2.addColorStop(0, 'rgba(0,0,0,.35)'); g2.addColorStop(.45, 'rgba(255,255,255,.7)'); g2.addColorStop(1, 'rgba(0,0,0,.3)');
            x.fillStyle = g2; x.fillRect(x0 - 6, 0, 12, h); if (i === 0) x.fillRect(w - 6, 0, 6, h);
          }
        }
      }, false);
    }

    var TW = mob ? 512 : 1024;
    var tLog = woodTex(TW, TW / 4, 40, mob ? 6 : 12, true), tBoard = boardTex(false), tBoardV = boardTex(true), tRing = ringTex();
    var mLog = new THREE.MeshStandardMaterial({ map: tLog, roughness: .78 });
    var mEnd = new THREE.MeshStandardMaterial({ map: tRing, roughness: .82 });
    var mBoard = new THREE.MeshStandardMaterial({ map: tBoard, roughness: .8 });
    var mBoardV = new THREE.MeshStandardMaterial({ map: tBoardV, roughness: .8 });
    var mBrus = new THREE.MeshStandardMaterial({ map: brusTex(), roughness: .8 });
    var WOOD = [mLog, mEnd, mBoard, mBoardV, mBrus];
    var ROOF = {
      metal: { tex: roofTex('metal'), color: '#3B3F43', rough: .48, metal: .35, bump: .025 },
      soft: { tex: roofTex('soft'), color: '#6A4636', rough: .92, metal: 0, bump: .02 },
      falc: { tex: roofTex('falc'), color: '#3F5A4B', rough: .42, metal: .38, bump: .03 }
    };
    var mRoof = new THREE.MeshStandardMaterial({ roughness: .5 });
    var mDark = new THREE.MeshStandardMaterial({ color: L('#2a2826'), roughness: .7 });
    var mStone = new THREE.MeshStandardMaterial({ color: L('#6b6760'), roughness: .9 });
    var mPile = new THREE.MeshStandardMaterial({ color: L('#3a3b3d'), roughness: .45, metalness: .6 });
    var mGlass = new THREE.MeshStandardMaterial({ color: L('#26313a'), roughness: .12, metalness: .3 });
    var mPipe = new THREE.MeshStandardMaterial({ color: L('#8f9294'), roughness: .3, metalness: .8 });
    var mGround = new THREE.ShadowMaterial({ opacity: .14 });      /* фон — цвет страницы, на «полу» только тени */
    var mLine = new THREE.MeshBasicMaterial({ color: L('#8a8679') });

    function setWood(hex) {
      var t = new THREE.Color(hex).convertSRGBToLinear(), b = new THREE.Color(WOOD_BASE).convertSRGBToLinear();
      var tint = new THREE.Color(Math.min(1, t.r / b.r), Math.min(1, t.g / b.g), Math.min(1, t.b / b.b));
      WOOD.forEach(function (m) { m.color.copy(tint); });
      mEnd.color.copy(tint).lerp(new THREE.Color(1, 1, 1), .25);
    }
    function setRoof(kind) {
      var k = ROOF[kind] || ROOF.metal;
      mRoof.map = k.tex; mRoof.bumpMap = k.tex; mRoof.bumpScale = k.bump;
      mRoof.color.copy(L(k.color)); mRoof.roughness = k.rough; mRoof.metalness = k.metal; mRoof.needsUpdate = true;
    }

    /* ---------- земля и мягкая тень ---------- */
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mGround);
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; if (!mob) sc.add(ground);
    var blobTex = canvasTex(128, 128, function (x) {
      var g = x.createRadialGradient(64, 64, 10, 64, 64, 64);
      g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.6, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }, false);
    var blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: mob ? .42 : .22 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .004; sc.add(blob);

    /* ---------- постройка ---------- */
    var BASE = .45, OV = .45, OVX = .45, TH = .12;
    /* стены: бревно (венцы в чашу), профилированный брус (концы на выпуск), каркас (панели с обшивкой).
       D — толщина, PITCH — шаг венцов, EXT — выпуск концов за угол. */
    var WALLS = {
      log: { kind: 'log', D: .24, PITCH: .205, N: 11, EXT: .3 },
      brus: { kind: 'brus', D: .15, PITCH: .145, N: 16, EXT: .2 },
      karkas: { kind: 'panel', D: .2, H: 2.3, EXT: 0 }
    };
    var W, D, PITCH, N, EXT, FACE, TOPF, TOPS;
    function setWall(id) {
      W = WALLS[id] || WALLS.log; D = W.D; EXT = W.EXT; FACE = D / 2;      /* FACE — от оси стены до наружной грани */
      if (W.kind === 'panel') { PITCH = 0; N = 0; TOPF = BASE + W.H; TOPS = TOPF; }
      else {
        PITCH = W.PITCH; N = W.N;
        TOPF = W.kind === 'log' ? BASE + D + (N - 1) * PITCH : BASE + N * PITCH;   /* верх длинных стен (на них свесы) */
        TOPS = TOPF - PITCH / 2;                                                   /* торцевые — на полвенца ниже */
      }
    }
    setWall('log');
    var seg = mob ? 12 : 16;

    var house = null, dims = null, built = null, extraTex = [];
    var state = {};

    function add(m, part, parent) {
      m.castShadow = m.receiveShadow = !mob;
      m.userData.part = part;
      (parent || house).add(m);
      return m;
    }
    function box(w, h, d, mat, x, y, z, part) {
      var m = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), part);
      m.position.set(x, y, z); return m;
    }
    function scaleUV(g, su, sv) {
      var uv = g.attributes.uv;
      for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
      uv.needsUpdate = true;
    }

    function logGeo(len, seed) {
      var g = new THREE.CylinderGeometry(.115, .125, len, seg, mob ? 3 : 6, false), p = g.attributes.position, v = new THREE.Vector3();
      for (var i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); var rad = Math.hypot(v.x, v.z); if (rad < .01) continue;
        var a = Math.atan2(v.z, v.x), t = v.y / len;
        var n = 1 + (vnoise(a * 1.6 + seed, t * 3 + seed) - .5) * .022 + Math.sin(t * 6.3 + seed) * .004;
        p.setX(i, v.x * n); p.setZ(i, v.z * n);
      }
      g.computeVertexNormals();
      var uv = g.attributes.uv; for (var k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), uv.getY(k) * len / 3 + seed);
      return g;
    }
    function log(a, b, y, c, alongX, seed) {
      var len = b - a; if (len < .15) return;
      var m;
      if (W.kind === 'log') {
        m = new THREE.Mesh(logGeo(len, seed), [mLog, mEnd, mEnd]);
        if (alongX) { m.rotation.z = -Math.PI / 2; m.position.set((a + b) / 2, y, c); }
        else { m.rotation.x = Math.PI / 2; m.position.set(c, y, (a + b) / 2); }
      } else {                                            /* брусок: длина по локальной X, швы — тёмные фаски текстуры */
        var g = new THREE.BoxGeometry(len, PITCH - .006, D), uv = g.attributes.uv;
        for (var i = 8; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len + seed * .37, uv.getY(i));
        m = new THREE.Mesh(g, [mEnd, mEnd, mBrus, mBrus, mBrus, mBrus]);
        m.position.set(alongX ? (a + b) / 2 : c, y, alongX ? c : (a + b) / 2);
        if (!alongX) m.rotation.y = Math.PI / 2;
      }
      add(m, 'wall');
    }
    /* каркасная стена: обшивка «имитация бруса», проёмы вырезаны кусками */
    function panelWall(u0, u1, c, alongX, openings) {
      var cur = u0, ops = openings.slice().sort(function (p, q) { return p.u - q.u; });
      function piece(a, b, ya, yb) {
        var len = b - a, h = yb - ya; if (len < .01 || h < .01) return;
        var g = new THREE.BoxGeometry(len, h, D); scaleUV(g, len, h);
        var m = add(new THREE.Mesh(g, mBoard), 'wall');
        m.position.set(alongX ? (a + b) / 2 : c, (ya + yb) / 2, alongX ? c : (a + b) / 2);
        if (!alongX) m.rotation.y = Math.PI / 2;
      }
      ops.forEach(function (o) {
        var a = o.u - o.w / 2, b = o.u + o.w / 2;
        piece(cur, a, BASE, TOPF); piece(a, b, BASE, o.y0); piece(a, b, o.y1, TOPF); cur = b;
      });
      piece(cur, u1, BASE, TOPF);
    }
    /* стена из брёвен с проёмами: u — координата вдоль стены */
    function wall(u0, u1, c, alongX, ys, openings, seed) {
      ys.forEach(function (y, i) {
        var cuts = [];
        var eh = W.kind === 'log' ? D / 2 : PITCH / 2;
        openings.forEach(function (o) { if (y + eh > o.y0 && y - eh < o.y1) cuts.push([o.u - o.w / 2 - .06, o.u + o.w / 2 + .06]); });
        cuts.sort(function (p, q) { return p[0] - q[0]; });
        var from = u0, s = seed + i * 1.37;
        cuts.forEach(function (cu) { log(from, cu[0], y, c, alongX, s + cu[0]); from = cu[1]; });
        log(from, u1, y, c, alongX, s + 9);
      });
    }
    /* наличник + полотно: side — 'front' (+Z) или 'right' (+X) */
    function opening(o, side, hx, hz, isDoor) {
      var g = new THREE.Group(), t = .08, h = o.y1 - o.y0;
      [[o.w + 2 * t, t, 0, h / 2 + t / 2], [o.w + 2 * t, t, 0, -h / 2 - t / 2], [t, h, -o.w / 2 - t / 2, 0], [t, h, o.w / 2 + t / 2, 0]].forEach(function (b) {
        var m = add(new THREE.Mesh(new THREE.BoxGeometry(b[0], b[1], .06), mBoard), 'trim', g); m.position.set(b[2], b[3], 0);
      });
      if (isDoor) {
        var leaf = add(new THREE.Mesh(new THREE.BoxGeometry(o.w, h, .05), mBoardV), 'door', g); leaf.position.z = -.09;
        var hd = add(new THREE.Mesh(new THREE.BoxGeometry(.035, .22, .05), mDark), 'door', g); hd.position.set(o.w / 2 - .12, -.05, -.04);
      } else {
        var gl = add(new THREE.Mesh(new THREE.PlaneGeometry(o.w, h), mGlass), 'glass', g); gl.position.z = -.1;
        var mu = add(new THREE.Mesh(new THREE.BoxGeometry(.045, h, .04), mBoard), 'trim', g); mu.position.z = -.08;
        if (o.w > .9) { var mh = add(new THREE.Mesh(new THREE.BoxGeometry(o.w, .045, .04), mBoard), 'trim', g); mh.position.set(0, h * .18, -.08); }
        var sill = add(new THREE.Mesh(new THREE.BoxGeometry(o.w + .26, .05, .14), mBoard), 'trim', g); sill.position.set(0, -h / 2 - t - .02, .04);
      }
      var cy = (o.y0 + o.y1) / 2;
      if (side === 'front') g.position.set(o.u, cy, hz + FACE + .02);
      else { g.rotation.y = Math.PI / 2; g.position.set(hx + FACE + .02, cy, -o.u); }
      house.add(g);
    }
    /* плита (скат кровли, балка): нижняя грань идёт от A (ниже) к B (выше) в плоскости ZY, по X от x0 до x1.
       below=true — тело плиты под линией AB (стропило, балка под кровлей). */
    function slab(x0, x1, za, ya, zb, yb, th, mats, part, below) {
      var dz = zb - za, dy = yb - ya, len = Math.hypot(dz, dy), W = x1 - x0;
      var g = new THREE.BoxGeometry(W, len, th);
      var uv = g.attributes.uv;
      for (var i = 0; i < uv.count; i++) {
        var f = Math.floor(i / 4);
        if (f >= 4) uv.setXY(i, uv.getX(i) * W, uv.getY(i) * len);
        else if (f < 2) uv.setXY(i, uv.getX(i) * th, uv.getY(i) * len);
        else uv.setXY(i, uv.getX(i) * W, uv.getY(i) * th);
      }
      var m = add(new THREE.Mesh(g, mats), part);
      var ang = Math.atan2(dz, dy); m.rotation.x = ang;
      var ny = dy / len, nz = -dz / len, sg = below ? -1 : 1;
      m.position.set((x0 + x1) / 2, (ya + yb) / 2 + sg * ny * th / 2, (za + zb) / 2 + sg * nz * th / 2);
      return m;
    }
    /* фронтон/зашивка: многоугольник в координатах (z, y), толщина по X, центр по X = cx */
    function infill(pts, cx, th, part) {
      var s = new THREE.Shape();
      s.moveTo(-pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) s.lineTo(-pts[i][0], pts[i][1]);
      s.closePath();
      var m = add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }), mBoard), part);
      m.rotation.y = Math.PI / 2; m.position.x = cx - th / 2;
      return m;
    }
    function textSprite(txt) {
      var t = canvasTex(256, 64, function (x, w, h) {
        x.clearRect(0, 0, w, h);
        x.font = '600 34px Manrope, "Segoe UI", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = 'rgba(242,240,235,.92)'; var tw = x.measureText(txt).width + 20; x.fillRect((w - tw) / 2, 10, tw, 44);
        x.fillStyle = '#4a4740'; x.fillText(txt, w / 2, h / 2 + 1);
      }, true);
      extraTex.push(t);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
      sp.scale.set(1.3, .325, 1); sp.userData.part = 'dim';
      return sp;
    }
    /* размерная линия на земле: от a до b вдоль оси, с засечками и подписью */
    function dimLine(a, b, fixed, alongX, label) {
      var g = new THREE.Group(), len = b - a, mid = (a + b) / 2, y = .012;
      var ln = new THREE.Mesh(new THREE.BoxGeometry(alongX ? len : .025, .004, alongX ? .025 : len), mLine);
      ln.position.set(alongX ? mid : fixed, y, alongX ? fixed : mid); g.add(ln);
      [a, b].forEach(function (p) {
        var tk = new THREE.Mesh(new THREE.BoxGeometry(alongX ? .025 : .3, .004, alongX ? .3 : .025), mLine);
        tk.position.set(alongX ? p : fixed, y, alongX ? fixed : p); g.add(tk);
      });
      var sp = textSprite(label); sp.position.set(alongX ? mid : fixed, .3, alongX ? fixed : mid); g.add(sp);
      g.traverse(function (o) { o.userData.part = 'dim'; });
      return g;
    }

    function fmtM(v) { return String(v).replace('.', ',') + ' м'; }

    function build(geo) {
      if (house) {
        sc.remove(house); sc.remove(dims);
        [house, dims].forEach(function (grp) { grp.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.isSprite) o.material.dispose(); }); });
        extraTex.forEach(function (t) { t.dispose(); }); extraTex = [];
      }
      house = new THREE.Group(); dims = new THREE.Group();
      setWall(geo.wall);
      var hx = geo.l / 2, hz = geo.w / 2, T = geo.terrace || 0, top = TOPF;
      var gable = geo.roof !== 'shed';
      var A = (gable ? 30 : 12) * Math.PI / 180, tanA = Math.tan(A);
      var yb = gable
        ? function (z) { return top + .1 + (hz - Math.abs(z)) * tanA; }
        : function (z) { return top + .1 + (hz - z) * tanA; };
      var roofX0 = -hx - OVX, roofX1 = hx + Math.max(OVX, T > 0 ? T + .25 : 0);
      var eave = hz + OV;

      /* стены */
      var wins = geo.l >= 5
        ? [{ u: -hx * .45, w: .7, y0: BASE + 1.0, y1: BASE + 1.55 }, { u: hx * .35, w: 1.1, y0: BASE + .8, y1: BASE + 1.7 }]
        : [{ u: -.35, w: .9, y0: BASE + .9, y1: BASE + 1.6 }];
      var door = { u: 0, w: .8, y0: BASE + .06, y1: BASE + 1.92 };
      var doorCut = [{ u: -door.u, w: door.w, y0: door.y0, y1: door.y1 }];
      if (W.kind === 'panel') {
        panelWall(-hx - FACE, hx + FACE, hz, true, wins);
        panelWall(-hx - FACE, hx + FACE, -hz, true, []);
        panelWall(-hz + FACE, hz - FACE, -hx, false, []);
        panelWall(-hz + FACE, hz - FACE, hx, false, doorCut);
        [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (q) {     /* угловые доски */
          box(D + .05, TOPF - BASE, D + .05, mBoardV, q[0] * hx, (TOPF + BASE) / 2, q[1] * hz, 'wall');
        });
      } else {
        var ysF = [], ysS = [], eh = W.kind === 'log' ? D / 2 : PITCH / 2;
        for (var i = 0; i < N; i++) { var yc = BASE + eh + i * PITCH; ysF.push(yc); if (i < N - 1) ysS.push(yc + PITCH / 2); }
        wall(-hx - EXT, hx + EXT, hz, true, ysF, wins, 1);
        wall(-hx - EXT, hx + EXT, -hz, true, ysF, [], 2);
        wall(-hz - EXT, hz + EXT, -hx, false, ysS, [], 3);
        wall(-hz - EXT, hz + EXT, hx, false, ysS, doorCut, 4);
        /* окладной полувенец под торцами */
        [-hx, hx].forEach(function (x) { box(D * .85, PITCH / 2 + .02, geo.w + .1, W.kind === 'log' ? mLog : mBrus, x, BASE + PITCH / 4, 0, 'wall'); });
      }
      wins.forEach(function (o) { opening(o, 'front', hx, hz, false); });
      opening(door, 'right', hx, hz, true);

      /* фризовая доска под свесом: закрывает зазор между верхним венцом и кровлей */
      (gable ? [1, -1] : [1]).forEach(function (sg) {
        var zf = sg * (hz + FACE + .02), ft = Math.min(yb(zf - .015), yb(zf + .015)) - .01, bot = TOPF - .1;
        box(geo.l - .26, ft - bot, .03, mBoard, 0, (ft + bot) / 2, zf, 'trim');
      });

      /* фронтоны и зашивка */
      var hzE = hz + FACE, gth = W.kind === 'panel' ? D : .1;       /* у каркаса фронтон заподлицо со стеной */
      if (gable) {
        [-hx, hx].forEach(function (x) {
          infill([[-hzE, TOPS], [hzE, TOPS], [hzE, yb(hzE) - .01], [0, yb(0) - .01], [-hzE, yb(hzE) - .01]], x, gth, 'gable');
        });
      } else {
        [-hx, hx].forEach(function (x) {
          infill([[-hzE, TOPS], [hzE, TOPS], [hzE, yb(hzE) - .01], [-hzE, yb(-hzE) - .01]], x, gth, 'gable');
        });
        var hb = yb(-hz + gth / 2 + .01) - .01 - (TOPF - .06);
        var back = new THREE.BoxGeometry(geo.l + 2 * FACE, hb, gth); scaleUV(back, geo.l, hb);
        var bm = add(new THREE.Mesh(back, mBoard), 'gable'); bm.position.set(0, TOPF - .06 + hb / 2, -hz);
      }

      /* кровля */
      var roofMats = [mBoard, mBoard, mBoard, mBoard, mRoof, mBoardV];
      var ridgeTop;
      if (gable) {
        slab(roofX0, roofX1, eave, yb(eave), 0, yb(0), TH, roofMats, 'roof');
        /* дальний скат идёт в обратную сторону, поэтому сверху у него грань −Z: кровля и подшивка меняются местами */
        slab(roofX0, roofX1, -eave, yb(-eave), 0, yb(0), TH, [mBoard, mBoard, mBoard, mBoard, mBoardV, mRoof], 'roof');
        ridgeTop = yb(0) + TH / Math.cos(A);
        var rcg = new THREE.BoxGeometry(roofX1 - roofX0 + .04, .2, .2); scaleUV(rcg, roofX1 - roofX0, .2);
        var rc = add(new THREE.Mesh(rcg, mRoof), 'roof');
        rc.rotation.x = Math.PI / 4; rc.position.set((roofX0 + roofX1) / 2, ridgeTop - .07, 0);
        ridgeTop += .07;
      } else {
        slab(roofX0, roofX1, eave, yb(eave), -eave, yb(-eave), TH, roofMats, 'roof');
        ridgeTop = yb(-eave) + TH / Math.cos(A);
      }
      var roofTop = function (z) { return gable ? yb(z) + TH / Math.cos(A) : yb(z) + TH / Math.cos(A); };

      /* труба над парной */
      var chx = -hx + Math.min(1.1, hx * .5), chz = gable ? -Math.min(.7, hz * .35) : -hz * .2;
      var chTop = Math.max(gable ? ridgeTop + .45 : roofTop(chz) + .8, roofTop(chz) + .6);
      var pipe = add(new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, chTop - TOPF + .3, 16), mPipe), 'chimney');
      pipe.position.set(chx, (chTop + TOPF - .3) / 2, chz);
      var cap = add(new THREE.Mesh(new THREE.ConeGeometry(.17, .12, 16), mPipe), 'chimney'); cap.position.set(chx, chTop + .1, chz);

      /* основание */
      if (geo.svai) {
        var px = [], pz = [-hz, 0, hz];
        var nx = Math.max(2, Math.ceil(geo.l / 2));
        for (var a = 0; a <= nx; a++) px.push(-hx + a * geo.l / nx);
        px.forEach(function (x) { pz.forEach(function (z) {
          var p = add(new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, BASE - .2, 12), mPile), 'pile'); p.position.set(x, (BASE - .2) / 2, z);
          box(.22, .02, .22, mPile, x, BASE - .2, z, 'pile');
        }); });
        box(geo.l + .2, .18, .2, mBoard, 0, BASE - .1, hz, 'base'); box(geo.l + .2, .18, .2, mBoard, 0, BASE - .1, -hz, 'base');
        box(.2, .18, geo.w + .2, mBoard, -hx, BASE - .1, 0, 'base'); box(.2, .18, geo.w + .2, mBoard, hx, BASE - .1, 0, 'base');
      } else {
        box(geo.l + .3, BASE, geo.w + .3, mStone, 0, BASE / 2, 0, 'base');
      }

      /* терраса под общей крышей */
      if (T > 0) {
        var dx0 = hx + FACE + .02, dx1 = hx + T, dw = geo.w + .3, deckTh = .08;
        var deck = new THREE.BoxGeometry(dx1 - dx0, deckTh, dw); scaleUV(deck, dx1 - dx0, dw);
        var dm = add(new THREE.Mesh(deck, [mBoard, mBoard, mBoardV, mBoardV, mBoard, mBoard]), 'deck'); dm.position.set((dx0 + dx1) / 2, BASE - deckTh / 2, 0);
        /* опоры настила */
        [dx0 + .15, (dx0 + dx1) / 2, dx1 - .1].forEach(function (x) { [-hz, 0, hz].forEach(function (z) {
          if (geo.svai) { var p = add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, BASE - deckTh, 10), mPile), 'pile'); p.position.set(x, (BASE - deckTh) / 2, z); }
          else box(.22, BASE - deckTh, .22, mStone, x, (BASE - deckTh) / 2, z, 'base');
        }); });
        /* столбы, обвязка по верху, стропила */
        var pxp = dx1 - .1, post = .14;
        var plateTop = function (z) { return Math.min(yb(z - .06), yb(z + .06)) - .005; };
        [-hz, hz].forEach(function (z) {
          var pt = plateTop(z), pb = pt - .16;
          box(post, pb - BASE, post, mBoard, pxp, (pb + BASE) / 2, z, 'post');
          box(pxp + post / 2 - (hx + FACE), .16, .12, mBoard, (hx + FACE + pxp + post / 2) / 2, pt - .08, z, 'beam');
        });
        if (gable) {
          slab(pxp - .06, pxp + .06, eave, yb(eave), 0, yb(0), .16, mBoard, 'beam', true);
          slab(pxp - .06, pxp + .06, -eave, yb(-eave), 0, yb(0), .16, mBoard, 'beam', true);
          box(.12, .16, geo.w + .24, mBoard, pxp, plateTop(hz) - .08, 0, 'beam');
        } else {
          slab(pxp - .06, pxp + .06, eave, yb(eave), -eave, yb(-eave), .16, mBoard, 'beam', true);
        }
        /* ограждение: по бокам и по краю, в середине края — ступени */
        var rh = .9, railY = BASE + rh;
        var stairW = Math.min(1.4, geo.w * .4);
        var rails = [
          { a: [hx + Math.max(EXT, FACE + .05) + .08, -hz - .1], b: [pxp - .08, -hz - .1] },
          { a: [hx + Math.max(EXT, FACE + .05) + .08, hz + .1], b: [pxp - .08, hz + .1] },
          { a: [pxp, -hz + .08], b: [pxp, -stairW / 2] },
          { a: [pxp, stairW / 2], b: [pxp, hz - .08] }
        ];
        rails.forEach(function (rl) {
          var along = rl.a[1] === rl.b[1], len = along ? rl.b[0] - rl.a[0] : rl.b[1] - rl.a[1];
          if (len < .2) return;
          var cx = (rl.a[0] + rl.b[0]) / 2, cz = (rl.a[1] + rl.b[1]) / 2;
          box(along ? len : .07, .06, along ? .07 : len, mBoard, cx, railY, cz, 'rail');
          box(along ? len : .05, .05, along ? .05 : len, mBoard, cx, BASE + .12, cz, 'rail');
          var n = Math.max(2, Math.round(len / .22));
          for (var k = 0; k <= n; k++) {
            var t = rl.a.slice(); if (along) t[0] += len * k / n; else t[1] += len * k / n;
            box(.045, rh - .12, .045, mBoard, t[0], BASE + .1 + (rh - .12) / 2, t[1], 'rail');
          }
        });
        var steps = 2;
        for (var st = 0; st < steps; st++) {
          var sh = BASE * (steps - st) / (steps + 1);
          box(.3, .05, stairW, mBoard, dx1 + .15 + st * .3, sh, 0, 'step');
          box(.3, sh - .025, stairW - .1, mDark, dx1 + .15 + st * .3, (sh - .025) / 2, 0, 'step');
        }
      } else {
        box(.5, .06, 1.2, mBoard, hx + FACE + .3, BASE * .55, door.u, 'step');
        box(.42, BASE * .55 - .03, 1.1, mDark, hx + FACE + .3, (BASE * .55 - .03) / 2, door.u, 'step');
      }

      /* размеры на земле */
      var fz = eave + .55, fxR = Math.max(roofX1, hx + T + (T > 0 ? .75 : .7)) + .55;
      dims.add(dimLine(-hx, hx, fz, true, fmtM(geo.l)));
      dims.add(dimLine(-hz, hz, fxR, false, fmtM(geo.w)));
      if (T > 0) dims.add(dimLine(hx, hx + T, fz, true, '+' + fmtM(T)));

      sc.add(house); sc.add(dims);
      built = { geo: geo, yb: yb, roofX0: roofX0, roofX1: roofX1, eave: eave, roofTop: roofTop, chTop: chTop, chx: chx, chz: chz, hx: hx, hz: hz, T: T, A: A };

      /* тень и свет под размер */
      var bb = new THREE.Box3().setFromObject(house), sph = bb.clone().union(new THREE.Box3().setFromObject(dims)).getBoundingSphere(new THREE.Sphere());
      blob.scale.set(bb.max.x - bb.min.x + 1.6, bb.max.z - bb.min.z + 1.6, 1);
      blob.position.x = (bb.min.x + bb.max.x) / 2; blob.position.z = (bb.min.z + bb.max.z) / 2;
      var c = sph.center;
      key.target.position.copy(c); key.position.set(c.x - 5, c.y + 11, c.z + 8);
      fill.target.position.copy(c); fill.position.set(c.x + 9, c.y + 3, c.z + 2);
      if (!mob) { var s = key.shadow.camera, R = sph.radius + 1; s.left = -R; s.right = R; s.top = R; s.bottom = -R; s.near = 1; s.far = 40; s.updateProjectionMatrix(); }
      state.fit = { c: c.clone(), R: sph.radius };
    }

    /* ---------- камера: вращение пальцем/мышью, зум ---------- */
    var view = { az: 52 * Math.PI / 180, el: 17 * Math.PI / 180, zoom: 1 };
    var cur = { az: reduce ? view.az : view.az - .45, el: view.el, zoom: 1, dist: 0, tx: 0, ty: 0, tz: 0 };
    var dirty = true, first = true;
    function want() {
      var f = state.fit; if (!f) return null;
      var w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, asp = w / h;
      var vf = cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * asp);
      var d = f.R / Math.sin(Math.min(vf, hf) / 2) * .82;
      return { dist: d * view.zoom, tx: f.c.x, ty: f.c.y * .62, tz: f.c.z };
    }
    function size() {
      var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true;
    }
    if (window.ResizeObserver) new ResizeObserver(size).observe(canvas); else addEventListener('resize', size);

    var ptrs = {}, drag = null, pinch0 = 0, zoom0 = 1;
    canvas.addEventListener('pointerdown', function (e) {
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 1) drag = { x: e.clientX, y: e.clientY };
      if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = view.zoom; drag = null; }
      try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* старые браузеры */ }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 2 && pinch0) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        view.zoom = Math.max(.6, Math.min(1.6, zoom0 * pinch0 / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)))); dirty = true; return;
      }
      if (!drag) return;
      view.az -= (e.clientX - drag.x) * .008;
      view.el = Math.max(.05, Math.min(1.0, view.el + (e.clientY - drag.y) * .005));
      drag = { x: e.clientX, y: e.clientY }; dirty = true;
    });
    function up(e) { delete ptrs[e.pointerId]; if (Object.keys(ptrs).length < 2) pinch0 = 0; if (!Object.keys(ptrs).length) drag = null; }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      view.zoom = Math.max(.6, Math.min(1.6, view.zoom * Math.exp(e.deltaY * .001))); dirty = true;
    }, { passive: false });
    canvas.addEventListener('dblclick', function () { reset(); });

    function reset() { view.az = 52 * Math.PI / 180; view.el = 17 * Math.PI / 180; view.zoom = 1; dirty = true; }

    var vis = true;
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(canvas);
    var last = performance.now();
    (function loop(now) {
      requestAnimationFrame(loop);
      if (!vis || document.hidden) return;
      var t = now || performance.now(), dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t;   /* время кадра rAF бывает раньше старта: без max(0) сглаживание расходится */
      if (!canvas.clientWidth || !canvas.clientHeight) return;      /* вёрстка ещё не готова — иначе камера стартует из бесконечности */
      var w = want(); if (!w) return;
      if (first) { cur.dist = w.dist * (reduce ? 1 : 1.12); cur.tx = w.tx; cur.ty = w.ty; cur.tz = w.tz; first = false; }
      var k = reduce ? 1 : 1 - Math.pow(.0008, dt);              /* плавное догоняние, ~0,4 с */
      var moving = false;
      ['az', 'el'].forEach(function (p) { var d = view[p] - cur[p]; if (Math.abs(d) > 1e-4) { cur[p] += d * k; moving = true; } else cur[p] = view[p]; });
      ['dist', 'tx', 'ty', 'tz'].forEach(function (p) { var d = w[p] - cur[p]; if (Math.abs(d) > 1e-4) { cur[p] += d * k; moving = true; } else cur[p] = w[p]; });
      if (!moving && !dirty) return;
      dirty = false;
      var ce = Math.cos(cur.el);
      cam.position.set(cur.tx + Math.sin(cur.az) * ce * cur.dist, cur.ty + Math.sin(cur.el) * cur.dist, cur.tz + Math.cos(cur.az) * ce * cur.dist);
      cam.lookAt(cur.tx, cur.ty, cur.tz);
      r.render(sc, cam);
    })();

    /* ---------- самопроверка геометрии ---------- */
    function check() {
      var b = built, bad = [], v = new THREE.Vector3(), eps = .02;
      if (!b) return ['не построено'];
      house.updateMatrixWorld(true);
      house.traverse(function (o) {
        if (!o.isMesh) return;
        var p = o.userData.part, pos = o.geometry.attributes.position;
        if (p === 'wall' || p === 'gable' || p === 'trim' || p === 'door' || p === 'glass') {
          var worst = -1e9;
          for (var i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
            if (!isFinite(v.x + v.y + v.z)) { bad.push(p + ': NaN'); return; }
            if (v.x < b.roofX0 - eps || v.x > b.roofX1 + eps || Math.abs(v.z) > b.eave + eps) { bad.push(p + ' вне крыши: ' + v.x.toFixed(2) + ',' + v.z.toFixed(2)); return; }
            worst = Math.max(worst, v.y - b.yb(v.z));
          }
          if (worst > eps) bad.push(p + ' протыкает кровлю на ' + worst.toFixed(3) + ' м');
        }
        if (p === 'post') {
          var bb = new THREE.Box3().setFromObject(o), zc = (bb.min.z + bb.max.z) / 2, gap = b.yb(zc) - bb.max.y;
          if (gap < 0 || gap > .45) bad.push('столб не доходит до кровли: зазор ' + gap.toFixed(2));
          if (Math.abs(bb.min.y - BASE) > .01) bad.push('столб не стоит на настиле');
        }
        if (p === 'deck') {
          var db = new THREE.Box3().setFromObject(o);
          if (db.max.x > b.roofX1 - .1) bad.push('терраса выходит из-под крыши');
        }
      });
      if (b.chTop < b.roofTop(b.chz) + .3) bad.push('труба ниже кровли');
      var hb = new THREE.Box3().setFromObject(house);
      if (hb.min.y < -.01) bad.push('модель уходит под землю: ' + hb.min.y.toFixed(2));
      return bad;
    }

    var lastGeo = null;
    function set(geo) {
      if (!lastGeo || lastGeo.w !== geo.w || lastGeo.l !== geo.l || lastGeo.wall !== geo.wall || lastGeo.roof !== geo.roof || lastGeo.terrace !== geo.terrace || lastGeo.svai !== geo.svai) build(geo);
      setWood(geo.colHex || '#C49A6C'); setRoof(geo.kr);
      lastGeo = geo; dirty = true;
    }
    size();
    return {
      set: set, reset: reset, check: check,
      info: function () { var n = 0; if (house) house.traverse(function (o) { if (o.isMesh) n++; }); var w = want(); return { meshes: n, calls: r.info.render.calls, tris: r.info.render.triangles, dist: +cur.dist.toFixed(2), want: w && +w.dist.toFixed(2), R: state.fit && +state.fit.R.toFixed(2), cw: canvas.clientWidth, ch: canvas.clientHeight }; }
    };
  }

  window.BKScene = { create: create };
})();
