/* Кольцо с бриллиантом КР-57: трассировка лучей внутри камня (57 граней + рундист), металл через поле расстояний.
   Единицы: миллиметры. Ось кольца Z, площадка камня смотрит по +Y. */
(() => {
  // ---------- 57 граней круглой огранки ----------
  const rad = Math.PI / 180, YG = .017, TABLE = .56, CROWN = 34.5 * rad, PAV = 40.8 * rad, STAR = .52, LOWER = .78;
  const planes = [];
  const add = (n, d) => planes.push(n[0], n[1], n[2], d);
  const three = (a, b, c, up) => { // плоскость через три точки, нормаль наружу
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) * (Math.sign(n[1]) === up ? 1 : -1); n = n.map(v => v / l);
    add(n, n[0] * a[0] + n[1] * a[1] + n[2] * a[2]);
  };
  const at = (r, y, a) => [r * Math.cos(a), y, r * Math.sin(a)], H = 22.5 * rad;
  const hT = YG + (1 - TABLE) * Math.tan(CROWN), dC = Math.sin(CROWN) + Math.cos(CROWN) * YG, dP = Math.sin(PAV) + Math.cos(PAV) * YG;
  const rT = TABLE * Math.cos(H), rS = rT + (1 - rT) * STAR, yS = (dC - Math.sin(CROWN) * rS * Math.cos(H)) / Math.cos(CROWN);
  const rL = 1 - LOWER, yL = -(dP - Math.sin(PAV) * rL * Math.cos(H)) / Math.cos(PAV), CUL = dP / Math.cos(PAV);
  add([0, 1, 0], hT);
  for (let k = 0; k < 8; k++) {
    const a = k * 45 * rad, m = a + H;
    add([Math.sin(CROWN) * Math.cos(a), Math.cos(CROWN), Math.sin(CROWN) * Math.sin(a)], dC);
    add([Math.sin(PAV) * Math.cos(a), -Math.cos(PAV), Math.sin(PAV) * Math.sin(a)], dP);
    const b = Math.atan2(hT - yS, rS - rT); add([Math.sin(b) * Math.cos(m), Math.cos(b), Math.sin(b) * Math.sin(m)], Math.sin(b) * rT + Math.cos(b) * hT);
    for (const s of [0, 1]) { // верхние и нижние клинья рундиста
      const e = a + s * 45 * rad;
      three(at(rS, yS, m), at(1, YG, e), at(1, YG, m), 1);
      three(at(rL, yL, m), at(1, -YG, e), at(1, -YG, m), -1);
    }
  }
  const N = planes.length / 4;

  const VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 R, J; uniform vec3 ro, ta; uniform float F, S, LT, RI, RING, SH, DISP; uniform vec3 M; uniform vec4 P[${N}];
const float PI = 3.14159265;
#define BOUNCE 8

// ---------- свет студии ----------
const vec3 SPOT[12] = vec3[12](vec3(.30,.88,.36),vec3(-.42,.82,.38),vec3(.08,.72,-.69),vec3(.71,.62,-.34),vec3(-.74,.58,-.33),vec3(.55,.42,.72),vec3(-.60,.36,.71),vec3(.92,.34,.20),vec3(-.95,.26,.16),vec3(.20,.95,-.24),vec3(-.18,.52,.83),vec3(.40,.24,-.88));
vec3 V; // взгляд камеры: сама камера в камне отражается тёмным пятном
vec3 rotY(vec3 d, float a){ float c = cos(a), s = sin(a); return vec3(c*d.x + s*d.z, d.y, -s*d.x + c*d.z); }
float env(vec3 d){
  float head = smoothstep(.965, .84, dot(d, -V));
  vec3 q = rotY(d, LT);
  float a = atan(q.z, q.x);
  float e = mix(.07, .30, smoothstep(-.95, .0, q.y));
  float win = smoothstep(-.10, .28, sin(a * 3. + .6)) * smoothstep(.16, .30, q.y) * smoothstep(.93, .80, q.y);
  e += win * 1.55;
  e += smoothstep(.90, .97, q.y) * 1.3;
  e += .42 * smoothstep(-.05, -.30, q.y) * smoothstep(.1, .5, sin(a * 2. - .4));
  float s = 0.;
  for (int i = 0; i < 12; i++) { float c = dot(q, normalize(SPOT[i])); s += smoothstep(.9980, .9992, c) * 34.; }
  return e * head + s * mix(.5, 1., head);
}
float envM(vec3 d){ // то же, но помягче: для металла
  vec3 q = rotY(d, LT * .3);
  float a = atan(q.z, q.x);
  float e = mix(.16, 1.02, smoothstep(-.80, .22, q.y));
  e += 1.05 * smoothstep(.14, .36, q.y) * smoothstep(-.25, .35, sin(a * 2. + 1.1));
  e -= .92 * smoothstep(.13, .03, abs(q.y - .04 - .12 * sin(a * 2.)));
  e += 2.6 * smoothstep(.945, .985, dot(q, normalize(vec3(.35, .75, .55))));
  return max(e, .04);
}
// ---------- камень: выпуклое тело из ${N} плоскостей и рундиста ----------
bool enter(vec3 o, vec3 d, out float t, out vec3 n){
  float tn = -1e9, tf = 1e9; n = vec3(0.);
  float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - 1., D = b*b - a*c;
  if (D < 0.) return false;
  D = sqrt(D); tn = (-b - D) / a; tf = (-b + D) / a; vec3 p = o + d * tn; n = vec3(p.x, 0., p.z);
  for (int i = 0; i < ${N}; i++) { float dn = dot(P[i].xyz, d), h = P[i].w - dot(P[i].xyz, o), q = h / dn; if (dn < 0.) { if (q > tn) { tn = q; n = P[i].xyz; } } else if (q < tf) tf = q; }
  t = tn; return tn < tf && tn > 0.;
}
float leave(vec3 o, vec3 d, out vec3 n){
  float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - 1.;
  float t = a > 1e-6 ? (-b + sqrt(max(b*b - a*c, 0.))) / a : 1e9; vec3 p = o + d * t; n = vec3(p.x, 0., p.z);
  for (int i = 0; i < ${N}; i++) { float dn = dot(P[i].xyz, d); if (dn > 1e-5) { float q = (P[i].w - dot(P[i].xyz, o)) / dn; if (q < t) { t = q; n = P[i].xyz; } } }
  return max(t, 0.);
}
float fres(float ci, float eta){ // eta = n1/n2, точная формула
  float s2 = eta*eta*(1. - ci*ci); if (s2 >= 1.) return 1.; float ct = sqrt(1. - s2);
  float a = (eta*ci - ct) / (eta*ci + ct), b = (ci - eta*ct) / (ci + eta*ct); return .5*(a*a + b*b);
}
float inside(vec3 p, vec3 d, vec3 n, float ior){
  vec3 r = refract(d, n, 1./ior), m; float thr = 1. - fres(-dot(d, n), 1./ior), L = 0.;
  for (int k = 0; k < BOUNCE; k++) {
    float t = leave(p, r, m); p += r * t;
    float f = fres(dot(r, m), ior);
    if (f < 1.) { L += thr * (1. - f) * env(refract(r, -m, ior)); thr *= f; if (thr < .015) break; }
    r = reflect(r, m);
  }
  return L + thr * .22;
}
vec3 stone(vec3 p, vec3 d, vec3 n){
  float f = fres(-dot(d, n), 1./2.418);
  vec3 c; for (int i = 0; i < 3; i++) c[i] = inside(p, d, n, 2.418 + DISP * (i == 0 ? -.0105 : i == 1 ? 0. : .0335));
  return c + f * env(reflect(d, n));
}
// ---------- металл ----------
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 q = p - a, e = b - a; return length(q - e*clamp(dot(q, e)/dot(e, e), 0., 1.)) - r; }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.)/k; return min(a, b) - h*h*k*.25; }
float cy(){ return RI + 1.62 + .93*S; }
float map(vec3 p){
  float an = abs(atan(p.x, p.y));
  float w = mix(.92, 1.16, smoothstep(.25, 2.2, an)), th = mix(.74, .82, smoothstep(.2, 1.6, an));
  vec2 q = abs(vec2(length(p.xy) - RI - .80, p.z)) - vec2(th, w) + .62;
  float band = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .62;
  vec3 l = p - vec3(0., cy(), 0.); float r = length(l.xz), a = atan(l.z, l.x);
  a = mod(a + PI/6., PI/3.) - PI/6.; vec3 k = vec3(r*cos(a), l.y, r*sin(a));
  float w1 = .21 + .032*S;
  float pr = cap(k, vec3(.16*S, -1.02*S, 0.), vec3(1.0*S + w1*.55, -.08*S, 0.), w1);
  pr = smin(pr, cap(k, vec3(1.0*S + w1*.55, -.08*S, 0.), vec3(1.0*S + w1*.35, .03*S, 0.), w1), .10);
  pr = smin(pr, cap(k, vec3(1.0*S + w1*.20, .055*S + w1*.1, 0.), vec3(.905*S, .068*S + w1*.36, 0.), w1*.74), .42);
  float ga = length(vec2(r - .60*S, l.y + .47*S)) - (.13 + .02*S);
  pr = smin(pr, length(l + vec3(0., 1.0*S, 0.)) - .20*S - .22, .45);
  return smin(band, min(pr, ga), .55);
}
vec3 nor(vec3 p){ vec2 e = vec2(1., -1.)*.0035; return normalize(e.xyy*map(p + e.xyy) + e.yyx*map(p + e.yyx) + e.yxy*map(p + e.yxy) + e.xxx*map(p + e.xxx)); }
float march(vec3 o, vec3 d, float t, float tmax, int steps){
  float h = 1.; for (int i = 0; i < 110; i++) { if (i >= steps) break; h = map(o + d*t); if (h < .0022) return t; t += h*.92; if (t > tmax) return -1.; }
  return h < .03 ? t : -1.;
}
vec3 metal(vec3 p, vec3 d){
  vec3 n = nor(p), r = reflect(d, n);
  float ao = clamp(.35 + .65*map(p + n*.55)/.55, 0., 1.) * clamp(.5 + .5*map(p + n*1.3)/1.3, 0., 1.);
  float f = pow(1. - max(-dot(d, n), 0.), 5.);
  vec3 col = mix(M, vec3(1.), f*.8);
  float t = march(p + n*.03, r, .02, 3.4, 30);
  vec3 L;
  if (t > 0.) { vec3 p2 = p + n*.03 + r*t, n2 = nor(p2); L = M * envM(reflect(r, n2)) * .8; } else L = vec3(envM(r));
  return col * L * mix(.35, 1., ao);
}
vec3 tone(vec3 c){ c *= .92; c = c*(2.51*c + .03)/(c*(2.43*c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1./2.2)); }
void main(){
  vec2 u = (gl_FragCoord.xy + J - .5*R) / R.y;
  vec3 f = normalize(ta - ro), s = normalize(cross(f, vec3(0., 1., 0.))), up = cross(s, f), d = normalize(f*F + s*u.x + up*u.y);
  V = f;
  vec3 c0 = vec3(0., cy(), 0.); float ts = 1e9, tm = -1.; vec3 n;
  bool hs = enter((ro - c0)/S, d, ts, n); ts = hs ? ts*S : 1e9;
  float RB = RI + 3.2 + 2.6*S, b = dot(ro, d), D = b*b - dot(ro, ro) + RB*RB;
  if (RING > .5 && D > 0.) tm = march(ro, d, max(-b - sqrt(D), 0.), min(-b + sqrt(D), ts), 100);
  vec3 col = vec3(0.); float A = 1.;
  if (tm > 0.) col = tone(metal(ro + d*tm, d));
  else if (hs) col = tone(stone((ro + d*ts - c0)/S, d, n));
  else {
    A = 0.; float fl = -(RI + 1.62); float t = (fl - ro.y)/d.y;
    if (RING > .5 && t > 0. && SH > 0.) { vec3 q = ro + d*t; A = SH*(.50*exp(-q.x*q.x/14. - q.z*q.z/1.5) + .20*exp(-q.x*q.x/75. - q.z*q.z/9.)); col = vec3(.10, .14, .19); }
  }
  O = vec4(col*A, A);
}`;

  window.Almaz = function (cv, opt = {}) {
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: !!opt.keep, powerPreference: 'high-performance' });
    if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr); const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = {}; for (const k of ['R', 'J', 'ro', 'ta', 'F', 'S', 'LT', 'RI', 'RING', 'SH', 'DISP', 'M', 'P']) U[k] = gl.getUniformLocation(pr, k);
    gl.uniform4fv(U.P, new Float32Array(planes)); gl.clearColor(0, 0, 0, 0);
    // накопитель: складывает кадры со сдвигом меньше пикселя, края становятся гладкими
    const okF = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); let FB = null, TX, fw = 0, fh = 0;
    const pq = gl.createProgram(); gl.attachShader(pq, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pq, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform sampler2D T; uniform float K; out vec4 O;
void main(){ vec4 c = texelFetch(T, ivec2(gl_FragCoord.xy), 0)*K; float n = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; c.a = c.a > 0. ? clamp(c.a + n/255., 0., 1.) : 0.; O = vec4(min(c.rgb + n/255.*c.a, c.a), c.a); }`));
    gl.bindAttribLocation(pq, 0, 'a'); gl.linkProgram(pq); const uK = gl.getUniformLocation(pq, 'K');
    const size = () => { if (fw === cv.width && fh === cv.height) return; fw = cv.width; fh = cv.height; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fw, fh, 0, gl.RGBA, gl.HALF_FLOAT, null); };
    if (okF) { TX = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, TX); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); size(); FB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, FB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, TX, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) FB = null; gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    const draw = (q, spp = 1) => { // q: {s: радиус рундиста, yaw, pitch, dist, fov, zoom: 0 кольцо … 1 камень, light, metal, ring}
      const RI = 8.5, cy = RI + 1.62 + .93 * q.s, ty = q.ty0 + (cy + .02 * q.s - q.ty0) * q.zoom;
      const cp = Math.cos(q.pitch), ro = [Math.sin(q.yaw) * cp * q.dist, ty + Math.sin(q.pitch) * q.dist, Math.cos(q.yaw) * cp * q.dist];
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.R, cv.width, cv.height); gl.uniform3fv(U.ro, ro); gl.uniform3f(U.ta, 0, ty, 0); gl.uniform1f(U.F, q.fov); gl.uniform1f(U.S, q.s);
      gl.uniform1f(U.LT, q.light); gl.uniform1f(U.RI, RI); gl.uniform1f(U.RING, q.ring === false ? 0 : 1); gl.uniform1f(U.SH, q.shadow ?? 1); gl.uniform1f(U.DISP, q.disp ?? 1.55); gl.uniform3fv(U.M, q.metal);
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT);
      if (spp === 1 || !FB) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.uniform2f(U.J, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      else {
        size(); gl.bindFramebuffer(gl.FRAMEBUFFER, FB); if (!q.keep) gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        const from = q.from || 0; for (let i = from; i < from + spp; i++) { gl.uniform2f(U.J, ((i * .7548777 + .5) % 1) - .5, ((i * .5698403 + .5) % 1) - .5); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pq); gl.uniform1f(uK, 1 / (from + spp)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.useProgram(pr);
      }
      return { ro, ty, cy };
    };
    return { gl, draw, planes, N, proj(p, q, cam) { // точка сцены → доли холста
      const f = [-Math.sin(q.yaw) * Math.cos(q.pitch), -Math.sin(q.pitch), -Math.cos(q.yaw) * Math.cos(q.pitch)], s0 = [-f[2], 0, f[0]], l = Math.hypot(...s0), s = s0.map(v => v / l);
      const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]], v = p.map((x, i) => x - cam.ro[i]), dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], z = dt(v, f);
      return [.5 * cv.width + dt(v, s) / z * q.fov * cv.height, .5 * cv.height - dt(v, u) / z * q.fov * cv.height];
    } };
  };
  window.Almaz.N = N;
})();
