var S = Object.defineProperty;
var C = (r, e, n) => e in r ? S(r, e, { enumerable: !0, configurable: !0, writable: !0, value: n }) : r[e] = n;
var h = (r, e, n) => C(r, typeof e != "symbol" ? e + "" : e, n);
import { S as E, r as P, s as v, b as U, d, e as F, c as D } from "./loading-BWyTXgYw.js";
import { w as _ } from "./logging-BfPdd7NJ.js";
import { a as R } from "./splat-count-limits-0wLGHQ8a.js";
const L = `var Yt = Object.defineProperty;
var Ht = (e, t, n) => t in e ? Yt(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var ae = (e, t, n) => Ht(e, typeof t != "symbol" ? t + "" : t, n);
const pe = [2047, 1023, 2047];
function ot(e) {
  return Number.isFinite(e) ? e : 0;
}
function Ae(e, t) {
  return Math.max(e, Math.abs(ot(t)));
}
function Ce(e, t, n) {
  return Math.min(
    n,
    Math.max(0, Math.round((ot(e) / t + 1) * 0.5 * n))
  );
}
function z(e) {
  return [0, 3, 8, 15][e] ?? 0;
}
function Fe(e) {
  return {
    min: [-e, -e, -e],
    max: [e, e, e]
  };
}
function ge(e, t, n, r) {
  const s = r || 1;
  return (Ce(e, s, pe[0]) | Ce(t, s, pe[1]) << 11 | Ce(n, s, pe[2]) << 21) >>> 0;
}
function Wt(e, t, n, r) {
  const s = z(n);
  let o = r ?? 0;
  if (r === void 0)
    for (const i of e) o = Ae(o, i);
  const a = Fe(o), f = new Uint32Array(t * s);
  for (let i = 0; i < f.length; i++) {
    const c = i * 3;
    f[i] = ge(
      e[c],
      e[c + 1],
      e[c + 2],
      o
    );
  }
  return { bands: n, packed: f, range: a };
}
function Xt(e, t, n, r) {
  const s = z(n), o = z(e.bands), a = e.paletteWidth, f = Math.min(s, o), i = /* @__PURE__ */ new Map();
  let c = 0;
  for (let w = 0; w < t; w++) {
    const y = e.labels[w];
    if (i.has(y)) continue;
    const b = y % 64 * o, _ = Math.floor(y / 64);
    if (b + o > a || (_ * a + b + o) * 4 > e.palette.length)
      throw new Error(\`packPaletteSh: splat \${w} has SH label \${y} outside the palette.\`);
    i.set(y, new Uint32Array(s));
    for (let m = 0; m < f; m++) {
      const p = (_ * a + b + m) * 4;
      for (let E = 0; E < 3; E++)
        c = Ae(c, e.palette[p + E]);
    }
  }
  const l = Fe(c), h = r !== void 0 && !st(l, r), d = ge(0, 0, 0, c);
  for (const [w, y] of i) {
    y.fill(d);
    const b = w % 64 * o, _ = Math.floor(w / 64);
    for (let m = 0; m < f; m++) {
      const p = (_ * a + b + m) * 4;
      y[m] = ge(
        e.palette[p],
        e.palette[p + 1],
        e.palette[p + 2],
        c
      );
    }
    if (h)
      for (let m = 0; m < s; m++)
        y[m] = at(y[m], l, r);
  }
  const u = new Uint32Array(t * s);
  for (let w = 0; w < t; w++)
    u.set(i.get(e.labels[w]), w * s);
  return { bands: n, packed: u, range: r ?? l };
}
function Vt(e) {
  const t = (n, r, s) => {
    if (r === n) return 0;
    const o = (0 - n) / (r - n);
    return Math.max(0, Math.min(s, Math.round(o * s)));
  };
  return (t(e.min[0], e.max[0], 2047) | t(e.min[1], e.max[1], 1023) << 11 | t(e.min[2], e.max[2], 2047) << 21) >>> 0;
}
function st(e, t) {
  return e.min[0] === t.min[0] && e.min[1] === t.min[1] && e.min[2] === t.min[2] && e.max[0] === t.max[0] && e.max[1] === t.max[1] && e.max[2] === t.max[2];
}
function Zt(e, t, n) {
  return e + (t - e) * n;
}
function at(e, t, n) {
  const r = [e & 2047, e >>> 11 & 1023, e >>> 21 & 2047];
  let s = 0, o = 0;
  for (let a = 0; a < 3; a++) {
    const f = pe[a], i = Zt(
      t.min[a],
      t.max[a],
      r[a] / f
    ), c = n.min[a], l = n.max[a], h = l === c ? 0 : (i - c) / (l - c), d = Math.max(0, Math.min(f, Math.round(h * f)));
    s |= d << o, o += a === 0 ? 11 : 10;
  }
  return s >>> 0;
}
const it = 0.28209479177387814;
function Z(e, t, n, r, s, o, a, f, i) {
  const c = Math.hypot(o, a, f, i) || 1, l = o / c, h = a / c, d = f / c, u = i / c, w = (1 - 2 * (d * d + u * u)) * n, y = 2 * (h * d - l * u) * r, b = 2 * (h * u + l * d) * s, _ = 2 * (h * d + l * u) * n, m = (1 - 2 * (h * h + u * u)) * r, p = 2 * (d * u - l * h) * s, E = 2 * (h * u - l * d) * n, g = 2 * (d * u + l * h) * r, A = (1 - 2 * (h * h + d * d)) * s;
  e[t * 6 + 0] = w * w + y * y + b * b, e[t * 6 + 1] = w * _ + y * m + b * p, e[t * 6 + 2] = w * E + y * g + b * A, e[t * 6 + 3] = _ * _ + m * m + p * p, e[t * 6 + 4] = _ * E + m * g + p * A, e[t * 6 + 5] = E * E + g * g + A * A;
}
const Le = {
  float: 4,
  float32: 4,
  double: 8,
  float64: 8,
  int: 4,
  int32: 4,
  uint: 4,
  uint32: 4,
  short: 2,
  int16: 2,
  ushort: 2,
  uint16: 2,
  char: 1,
  int8: 1,
  uchar: 1,
  uint8: 1
};
function Ne(e) {
  const t = new Uint8Array(e, 0, Math.min(e.byteLength, 65536)), n = new TextDecoder("ascii").decode(t), r = /end_header\\r?\\n/.exec(n);
  if (!/^ply\\r?\\n/.test(n))
    throw new Error('Not a PLY file (missing "ply" magic).');
  if (!r)
    throw new Error(
      'Unsupported PLY file: no "end_header" within the first 64 KiB - the header exceeds the supported window, or the file is truncated.'
    );
  if (!n.includes("format binary_little_endian 1.0"))
    throw new Error("Unsupported PLY format; expected binary_little_endian 1.0.");
  const s = [];
  for (const i of n.slice(0, r.index).split(\`
\`)) {
    const c = i.trim().split(/\\s+/);
    if (c[0] === "element") {
      const l = c[1], h = Number(c[2]);
      if (l === void 0) throw new Error(\`Malformed PLY element: "\${i.trim()}"\`);
      if (!Number.isSafeInteger(h) || h < 0)
        throw new Error(\`Invalid PLY \${l} count: \${c[2]}.\`);
      s.push({
        name: l,
        count: h,
        properties: /* @__PURE__ */ new Map(),
        propertyNames: [],
        listProperties: /* @__PURE__ */ new Map(),
        stride: 0,
        hasListProperty: !1
      });
    } else if (c[0] === "property") {
      const l = s[s.length - 1];
      if (!l) throw new Error(\`PLY property declared before any element: "\${i.trim()}"\`);
      if (c[1] === "list") {
        const w = c[2] ?? "", y = c[3] ?? "", b = c[4];
        if (Le[w] === void 0 || Le[y] === void 0 || b === void 0)
          throw new Error(\`Unsupported PLY property: "\${i.trim()}"\`);
        if (l.properties.has(b) || l.listProperties.has(b))
          throw new Error(\`Duplicate PLY property "\${b}" in element "\${l.name}".\`);
        l.listProperties.set(b, { countType: w, itemType: y }), l.hasListProperty = !0;
        continue;
      }
      const h = c[1] ?? "", d = Le[h], u = c[2];
      if (d === void 0 || u === void 0)
        throw new Error(\`Unsupported PLY property: "\${i.trim()}"\`);
      if (l.properties.has(u) || l.listProperties.has(u))
        throw new Error(\`Duplicate PLY property "\${u}" in element "\${l.name}".\`);
      l.properties.set(u, { type: h, offset: l.stride }), l.propertyNames.push(u), l.stride += d;
    }
  }
  let o = r.index + r[0].length, a = !0;
  const f = [];
  for (const i of s)
    f.push({
      name: i.name,
      count: i.count,
      properties: i.properties,
      propertyNames: i.propertyNames,
      listProperties: i.listProperties,
      stride: i.stride,
      offset: a ? o : -1,
      hasListProperty: i.hasListProperty
    }), i.hasListProperty ? a = !1 : o += i.count * i.stride;
  return {
    elements: f,
    element: (i) => f.find((c) => c.name === i)
  };
}
function fe(e, t) {
  if (e.offset < 0)
    throw new Error(
      \`Unsupported PLY layout: element "\${e.name}" follows a list property, so its position cannot be determined.\`
    );
  const n = e.offset + e.count * e.stride;
  if (n > t)
    throw new Error(
      \`Truncated PLY file: element "\${e.name}" needs \${n} bytes but the file is \${t}.\`
    );
}
function H(e, t) {
  const n = e.properties.get(t);
  if (!n)
    throw new Error(\`PLY element "\${e.name}" is missing property "\${t}".\`);
  return n.offset;
}
function oe(e, t, n, r) {
  for (const s of t) {
    const o = e.properties.get(s);
    if (!o)
      throw new Error(\`\${r}: missing property "\${s}".\`);
    if (!n.includes(o.type))
      throw new Error(
        \`Unsupported PLY property type for "\${s}": expected \${n.join(" or ")}, got \${o.type}.\`
      );
  }
}
const we = 256, jt = [
  "min_x",
  "min_y",
  "min_z",
  "max_x",
  "max_y",
  "max_z",
  "min_scale_x",
  "min_scale_y",
  "min_scale_z",
  "max_scale_x",
  "max_scale_y",
  "max_scale_z"
], Kt = ["min_r", "min_g", "min_b", "max_r", "max_g", "max_b"], Qt = [
  "packed_position",
  "packed_rotation",
  "packed_scale",
  "packed_color"
], Ye = { 1: 3, 2: 8, 3: 15 }, Me = -4, Se = 4;
function ct(e) {
  const t = e.element("vertex");
  return t !== void 0 && t.properties.has("packed_position");
}
function N(e, t) {
  const n = (1 << t) - 1;
  return (e & n) / n;
}
function G(e, t, n) {
  return e + (t - e) * n;
}
function ft(e, t) {
  const n = t.element("chunk"), r = t.element("vertex");
  if (!n || !r)
    throw new Error('Compressed PLY is missing its "chunk" or "vertex" element.');
  oe(r, Qt, ["uint", "uint32"], "Compressed PLY vertex"), oe(n, jt, ["float", "float32"], "Compressed PLY chunk");
  const s = n.properties.has("min_r");
  s && oe(
    n,
    Kt,
    ["float", "float32"],
    "Compressed PLY chunk"
  ), fe(n, e.byteLength), fe(r, e.byteLength);
  const o = r.count, a = Math.ceil(o / we);
  if (n.count < a)
    throw new Error(
      \`Compressed PLY declares \${n.count} chunks, too few for \${o} splats (needs \${a} at \${we} splats per chunk).\`
    );
  const f = new DataView(e, n.offset), i = new DataView(e, r.offset), c = (m, p) => f.getFloat32(m * n.stride + H(n, p), !0), l = H(r, "packed_position"), h = H(r, "packed_rotation"), d = H(r, "packed_scale"), u = H(r, "packed_color"), w = new Float32Array(o * 3), y = new Uint8Array(o * 4), b = new Float32Array(o * 6);
  for (let m = 0; m < a; m++) {
    const p = c(m, "min_x"), E = c(m, "min_y"), g = c(m, "min_z"), A = c(m, "max_x"), S = c(m, "max_y"), D = c(m, "max_z"), T = c(m, "min_scale_x"), M = c(m, "min_scale_y"), L = c(m, "min_scale_z"), $ = c(m, "max_scale_x"), W = c(m, "max_scale_y"), R = c(m, "max_scale_z"), v = s ? c(m, "min_r") : 0, k = s ? c(m, "min_g") : 0, x = s ? c(m, "min_b") : 0, C = s ? c(m, "max_r") : 1, P = s ? c(m, "max_g") : 1, I = s ? c(m, "max_b") : 1, B = m * we, se = Math.min(B + we, o);
    for (let F = B; F < se; F++) {
      const K = F * r.stride, xe = i.getUint32(K + l, !0);
      w[F * 3 + 0] = G(p, A, N(xe >>> 21, 11)), w[F * 3 + 1] = G(E, S, N(xe >>> 11, 10)), w[F * 3 + 2] = G(g, D, N(xe, 11));
      const de = i.getUint32(K + u, !0), qe = N(de >>> 24, 8), ze = N(de >>> 16, 8), Ge = N(de >>> 8, 8), Ft = N(de, 8);
      y[F * 4 + 0] = me(s ? G(v, C, qe) : qe), y[F * 4 + 1] = me(s ? G(k, P, ze) : ze), y[F * 4 + 2] = me(s ? G(x, I, Ge) : Ge), y[F * 4 + 3] = me(Ft);
      const ve = i.getUint32(K + d, !0), Nt = Math.exp(G(T, $, N(ve >>> 21, 11))), Ot = Math.exp(G(M, W, N(ve >>> 11, 10))), It = Math.exp(G(L, R, N(ve, 11))), Q = i.getUint32(K + h, !0), J = (N(Q >>> 20, 10) - 0.5) * Math.SQRT2, ee = (N(Q >>> 10, 10) - 0.5) * Math.SQRT2, te = (N(Q, 10) - 0.5) * Math.SQRT2, ue = Math.sqrt(Math.max(0, 1 - (J * J + ee * ee + te * te))), [Bt, qt, zt, Gt] = Q >>> 30 ? Q >>> 30 === 1 ? [J, ue, ee, te] : Q >>> 30 === 2 ? [J, ee, ue, te] : [J, ee, te, ue] : [ue, J, ee, te];
      Z(b, F, Nt, Ot, It, Bt, qt, zt, Gt);
    }
  }
  const _ = Jt(e, t, o);
  return { count: o, positions: w, colors: y, covariances: b, ..._ ? { shPacked: _ } : {} };
}
function me(e) {
  return Math.max(0, Math.min(255, Math.round(e * 255)));
}
function Jt(e, t, n) {
  const r = t.element("sh");
  if (!r || r.count === 0) return;
  if (r.count !== n)
    throw new Error(\`Compressed PLY "sh" element has \${r.count} records for \${n} splats.\`);
  const s = r.propertyNames.length / 3, o = Number(
    Object.keys(Ye).find((l) => Ye[Number(l)] === s)
  );
  if (!o)
    throw new Error(
      \`Compressed PLY "sh" element has \${r.propertyNames.length} properties, which is not 3, 8 or 15 coefficients across three channels.\`
    );
  const a = Array.from({ length: s * 3 }, (l, h) => \`f_rest_\${h}\`);
  oe(r, a, ["uchar", "uint8"], "Compressed PLY sh"), fe(r, e.byteLength);
  const f = new Uint8Array(e, r.offset), i = a.map((l) => H(r, l)), c = new Uint32Array(n * s);
  for (let l = 0; l < n; l++) {
    const h = l * r.stride;
    for (let d = 0; d < s; d++) {
      const u = f[h + i[d]] / 255, w = f[h + i[s + d]] / 255, y = f[h + i[2 * s + d]] / 255;
      c[l * s + d] = (Math.round(u * 2047) | Math.round(w * 1023) << 11 | Math.round(y * 2047) << 21) >>> 0;
    }
  }
  return {
    bands: o,
    packed: c,
    range: { min: [Me, Me, Me], max: [Se, Se, Se] }
  };
}
const en = 100;
function tn(e, t = en) {
  let n = -1 / 0;
  return (r, s) => {
    const o = s > 0 && r >= s, a = sn();
    !o && a - n < t || (n = a, e(r, s));
  };
}
class He extends Error {
  constructor(n, r) {
    super(n, { cause: r.cause });
    ae(this, "phase");
    ae(this, "url");
    ae(this, "status");
    ae(this, "retryable");
    this.name = "SplatLoadError", this.phase = r.phase, this.url = r.url, this.status = r.status, this.retryable = r.retryable;
  }
}
function Oe(e, t) {
  return {
    ...e != null && e.headers ? { headers: { ...e.headers } } : {},
    ...e != null && e.credentials ? { credentials: e.credentials } : {},
    ...e != null && e.mode ? { mode: e.mode } : {},
    ...e != null && e.cache ? { cache: e.cache } : {},
    ...t ? { signal: t } : {}
  };
}
const nn = 2 ** 31;
function rn(e) {
  return \`\${(e / 1e9).toFixed(1)} GB\`;
}
async function lt(e) {
  if (e.size > nn)
    throw new Error(
      \`\${e.name} is \${rn(e.size)}. A browser cannot read more than 2 GB of a file at once, and this format has to be decoded in one piece. Convert it to SOG (npx @playcanvas/splat-transform in.ply out.sog) or a compressed .ply.\`
    );
  try {
    return await e.arrayBuffer();
  } catch (t) {
    throw q(t) ? t : t instanceof Error && t.name === "NotReadableError" ? new Error(
      \`\${e.name} could not be read. It may have been moved, renamed or changed since it was dropped, or it may be on a drive the browser cannot reach.\`,
      { cause: t }
    ) : t;
  }
}
function q(e) {
  return e instanceof Error && e.name === "AbortError";
}
function U(e, t) {
  if (e instanceof He) return e;
  const n = e instanceof Error ? e.message : String(e);
  return new He(n, {
    ...t,
    retryable: an(t.status, t.phase),
    cause: e
  });
}
function on(e) {
  return {
    name: e.name,
    message: e.message,
    phase: e.phase,
    url: e.url,
    ...e.status === void 0 ? {} : { status: e.status },
    retryable: e.retryable
  };
}
function sn() {
  var e;
  return ((e = globalThis.performance) == null ? void 0 : e.now()) ?? Date.now();
}
function an(e, t) {
  return e !== void 0 ? e === 408 || e === 425 || e === 429 || e >= 500 : t === "fetch" || t === "manifest" || t === "worker";
}
const le = 65536;
function We(e, t, n = {}) {
  const { count: r } = e, s = r > t;
  if (!s && !n.drawOrder) return e;
  if (e.radTree) {
    if (!s) return e;
    throw new Error(
      \`A streamed RAD chunk holds \${r} splats, above the drawable maximum of \${t}.\`
    );
  }
  const o = _e(fn(e));
  if (!s) return { ...e, drawOrder: Xe(o, null, r) };
  const a = Math.max(0, Math.floor(t)), f = Re(o, a);
  return {
    ...cn(e, f, a),
    ...n.drawOrder ? { drawOrder: Xe(o, f, a) } : {}
  };
}
function cn(e, t, n) {
  const { count: r } = e, s = ne(e.positions, t, 3, n), o = ne(e.colors, t, 4, n), a = ne(e.covariances, t, 6, n), f = e.sh ? { ...e.sh, labels: ne(e.sh.labels, t, 1, n) } : void 0, i = e.shPacked ? {
    ...e.shPacked,
    packed: ne(e.shPacked.packed, t, e.shPacked.packed.length / r, n)
  } : void 0, c = e.frontierParent ? ne(e.frontierParent, t, 1, n) : void 0, { drawOrder: l, ...h } = e;
  return {
    ...h,
    count: n,
    positions: s,
    colors: o,
    covariances: a,
    ...f ? { sh: f } : {},
    ...i ? { shPacked: i } : {},
    ...c ? { frontierParent: c } : {},
    sourceCount: e.sourceCount ?? r
  };
}
function Ie(e, t) {
  const n = e * t;
  return n > 0 && n < 1 / 0 ? Math.log2(n) : -1 / 0;
}
function fn(e) {
  const { count: t, colors: n, covariances: r } = e, s = new Float32Array(t);
  for (let o = 0; o < t; o++) {
    const a = o * 6;
    s[o] = Ie(
      n[o * 4 + 3] / 255,
      r[a] + r[a + 3] + r[a + 5]
    );
  }
  return s;
}
function _e(e) {
  let t = 1 / 0, n = -1 / 0;
  for (let a = 0; a < e.length; a++) {
    const f = e[a];
    f !== -1 / 0 && (f < t && (t = f), f > n && (n = f));
  }
  const r = n > t ? n - t : 1, s = (le - 2) / r, o = new Uint16Array(e.length);
  for (let a = 0; a < e.length; a++) {
    const f = e[a];
    o[a] = f === -1 / 0 ? 0 : 1 + Math.floor((f - t) * s);
  }
  return o;
}
function Re(e, t) {
  const n = e.length, r = new Uint8Array(n);
  if (t <= 0) return r;
  const s = new Uint32Array(le);
  for (let l = 0; l < n; l++) {
    const h = e[l];
    s[h] = s[h] + 1;
  }
  let o = le - 1, a = 0;
  for (; o > 0 && a + s[o] < t; )
    a += s[o], o--;
  const f = s[o], i = t - a;
  let c = 0;
  for (let l = 0; l < n; l++) {
    const h = e[l];
    h > o ? r[l] = 1 : h === o && (Math.floor((c + 1) * i / f) > Math.floor(c * i / f) && (r[l] = 1), c++);
  }
  return r;
}
function Xe(e, t, n) {
  const r = new Uint32Array(le);
  for (let f = 0; f < e.length; f++) {
    if (t && !t[f]) continue;
    const i = e[f];
    r[i] = r[i] + 1;
  }
  let s = 0;
  for (let f = le - 1; f >= 0; f--) {
    const i = r[f];
    r[f] = s, s += i;
  }
  const o = new Uint32Array(n);
  let a = 0;
  for (let f = 0; f < e.length; f++) {
    if (t && !t[f]) continue;
    const i = e[f];
    o[r[i]] = a++, r[i] = r[i] + 1;
  }
  return o;
}
function ne(e, t, n, r) {
  let s = 0;
  for (let o = 0; o < t.length; o++)
    if (t[o]) {
      if (s !== o) {
        const a = o * n, f = s * n;
        for (let i = 0; i < n; i++) e[f + i] = e[a + i];
      }
      s++;
    }
  return ln(e, r * n);
}
function ln(e, t) {
  const n = e.constructor, r = t * e.BYTES_PER_ELEMENT, s = e.buffer;
  return typeof s.transfer == "function" && e.byteOffset === 0 && e.byteLength === s.byteLength ? new n(s.transfer(r)) : new n(s.slice(e.byteOffset, e.byteOffset + r));
}
const hn = [
  "x",
  "y",
  "z",
  "f_dc_0",
  "f_dc_1",
  "f_dc_2",
  "opacity",
  "scale_0",
  "scale_1",
  "scale_2",
  "rot_0",
  "rot_1",
  "rot_2",
  "rot_3"
], dn = { 3: 1, 8: 2, 15: 3 };
function ht(e) {
  return 1 / (1 + Math.exp(-e));
}
function un(e, t = {}) {
  const n = Ne(e);
  if (ct(n)) return ft(e, n);
  const r = ut(n);
  fe(r, e.byteLength);
  const s = r.count, o = pt(r), a = wt(r), f = new DataView(e, r.offset), { maxSplats: i } = t;
  let c = null, l = s;
  if (i !== void 0 && s > i) {
    l = Math.max(0, Math.floor(i));
    const u = new Float32Array(s);
    dt(f, o, r.stride, 0, 0, s, u), c = Re(_e(u), l);
  }
  const h = yt(l);
  bt(f, o, r.stride, 0, 0, s, h, c, 0);
  let d;
  if (a) {
    const u = gt(f, r.stride, 0, 0, s, a, 0);
    d = Et(l, a, u), At(f, r.stride, 0, 0, s, a, u, d.packed, c, 0);
  }
  return mt(l, h, d, c ? s : void 0);
}
const wn = 64 * 1024 * 1024, mn = 64 * 1024;
async function yn(e, t = {}) {
  const { signal: n, onProgress: r } = t, s = t.windowBytes ?? wn, o = await e.slice(0, Math.min(e.size, mn)).arrayBuffer(), a = Ne(o);
  if (ct(a)) return ft(await lt(e), a);
  const f = ut(a);
  fe(f, e.size), n == null || n.throwIfAborted();
  const i = f.count, c = f.stride, l = pt(f), h = wt(f), d = Math.max(1, Math.floor(s / c)), u = async (M, L) => {
    n == null || n.throwIfAborted();
    const $ = e.slice(f.offset + M * c, f.offset + L * c);
    return new DataView(await $.arrayBuffer());
  }, w = typeof t.maxSplats == "function" ? await t.maxSplats(i) : t.maxSplats, y = w !== void 0 && i > w, b = y ? Math.max(0, Math.floor(w)) : i, _ = i * c, m = 1 + (h ? 1 : 0) + (y ? 1 : 0), p = _ * m;
  let E = 0;
  r == null || r(0, p);
  let g = null;
  if (y) {
    const M = new Float32Array(i);
    for (let L = 0; L < i; L += d) {
      const $ = Math.min(L + d, i);
      dt(await u(L, $), l, c, L, L, $, M), r == null || r($ * c, p);
    }
    g = Re(_e(M), b), E++;
  }
  const A = yt(b);
  let S = 0, D = 0;
  for (let M = 0; M < i; M += d) {
    const L = Math.min(M + d, i), $ = await u(M, L);
    D = bt($, l, c, M, M, L, A, g, D), h && (S = gt($, c, M, M, L, h, S)), r == null || r(E * _ + L * c, p);
  }
  E++;
  let T;
  if (h) {
    T = Et(b, h, S);
    let M = 0;
    for (let L = 0; L < i; L += d) {
      const $ = Math.min(L + d, i), W = await u(L, $);
      M = At(
        W,
        c,
        L,
        L,
        $,
        h,
        S,
        T.packed,
        g,
        M
      ), r == null || r(E * _ + $ * c, p);
    }
  }
  return mt(b, A, T, g ? i : void 0);
}
function dt(e, t, n, r, s, o, a) {
  const f = new Float32Array(6);
  for (let i = s; i < o; i++) {
    const c = (i - r) * n, l = (h) => e.getFloat32(c + h, !0);
    Z(
      f,
      0,
      Math.exp(l(t.s0)),
      Math.exp(l(t.s1)),
      Math.exp(l(t.s2)),
      l(t.q0),
      l(t.q1),
      l(t.q2),
      l(t.q3)
    ), a[i] = Ie(
      Math.round(ht(l(t.alpha)) * 255) / 255,
      f[0] + f[3] + f[5]
    );
  }
}
function ut(e) {
  const t = e.element("vertex");
  if (!t) throw new Error('PLY file is not a Gaussian splat file: no "vertex" element.');
  return oe(
    t,
    hn,
    ["float", "float32"],
    "PLY file is not a Gaussian splat file"
  ), t;
}
function wt(e) {
  const t = e.propertyNames.filter((a) => a.startsWith("f_rest_"));
  if (t.length === 0) return null;
  if (t.length % 3 !== 0)
    throw new Error(
      \`PLY vertex has \${t.length} f_rest_* properties, which is not divisible by three.\`
    );
  const n = t.length / 3, r = dn[n];
  if (!r)
    throw new Error(
      \`PLY vertex has \${n} SH coefficients per channel; expected 3, 8 or 15.\`
    );
  const s = Array.from({ length: n * 3 }, (a, f) => \`f_rest_\${f}\`);
  oe(e, s, ["float", "float32"], "PLY f_rest");
  const o = s.map((a) => H(e, a));
  return { bands: r, coefficients: n, offsets: o };
}
function mt(e, t, n, r) {
  return {
    count: e,
    ...t,
    ...n ? { shPacked: n } : {},
    ...r === void 0 ? {} : { sourceCount: r }
  };
}
function yt(e) {
  return {
    positions: new Float32Array(e * 3),
    colors: new Uint8Array(e * 4),
    covariances: new Float32Array(e * 6)
  };
}
function pt(e) {
  const t = (n) => H(e, n);
  return {
    x: t("x"),
    y: t("y"),
    z: t("z"),
    r: t("f_dc_0"),
    g: t("f_dc_1"),
    b: t("f_dc_2"),
    alpha: t("opacity"),
    s0: t("scale_0"),
    s1: t("scale_1"),
    s2: t("scale_2"),
    q0: t("rot_0"),
    q1: t("rot_1"),
    q2: t("rot_2"),
    q3: t("rot_3")
  };
}
function bt(e, t, n, r, s, o, a, f = null, i = s) {
  const { positions: c, colors: l, covariances: h } = a;
  let d = f ? i : s;
  for (let u = s; u < o; u++) {
    if (f && !f[u]) continue;
    const w = d++, y = (u - r) * n, b = (m) => e.getFloat32(y + m, !0);
    c[w * 3 + 0] = b(t.x), c[w * 3 + 1] = b(t.y), c[w * 3 + 2] = b(t.z);
    const _ = (m) => Math.max(0, Math.min(255, Math.round((0.5 + it * m) * 255)));
    l[w * 4 + 0] = _(b(t.r)), l[w * 4 + 1] = _(b(t.g)), l[w * 4 + 2] = _(b(t.b)), l[w * 4 + 3] = Math.round(ht(b(t.alpha)) * 255), Z(
      h,
      w,
      Math.exp(b(t.s0)),
      Math.exp(b(t.s1)),
      Math.exp(b(t.s2)),
      b(t.q0),
      b(t.q1),
      b(t.q2),
      b(t.q3)
    );
  }
  return d;
}
function gt(e, t, n, r, s, o, a) {
  const { offsets: f } = o;
  let i = a;
  for (let c = r; c < s; c++) {
    const l = (c - n) * t;
    for (const h of f)
      i = Ae(i, e.getFloat32(l + h, !0));
  }
  return i;
}
function Et(e, t, n) {
  return {
    bands: t.bands,
    packed: new Uint32Array(e * z(t.bands)),
    range: Fe(n)
  };
}
function At(e, t, n, r, s, o, a, f, i = null, c = r) {
  const { coefficients: l, offsets: h } = o;
  let d = i ? c : r;
  for (let u = r; u < s; u++) {
    if (i && !i[u]) continue;
    const w = (u - n) * t, y = d++ * l;
    for (let b = 0; b < l; b++)
      f[y + b] = ge(
        e.getFloat32(w + h[b], !0),
        e.getFloat32(w + h[l + b], !0),
        e.getFloat32(w + h[2 * l + b], !0),
        a
      );
  }
  return d;
}
const pn = {
  remotePly: "buffered"
}, Y = 1 << 24, bn = 1 << 25, gn = 101010256, En = 33639248, An = 67324752, _n = 65535, Ee = 4294967295;
function Rn(e, t, n = 0) {
  return n < 0 || n + 30 > e.byteLength || V(e, n) !== An || O(e, n + 8) !== t.method ? null : 30 + O(e, n + 26) + O(e, n + 28);
}
function xn(e) {
  const t = Math.max(0, e.byteLength - 22 - 65535);
  for (let n = e.byteLength - 22; n >= t; n--) {
    if (V(e, n) !== gn) continue;
    const r = O(e, n + 4), s = O(e, n + 6), o = O(e, n + 8), a = O(e, n + 10), f = V(e, n + 12), i = V(e, n + 16), c = O(e, n + 20);
    if (n + 22 + c === e.byteLength)
      return r !== 0 || s !== 0 || o !== a || a === _n || f === Ee || i === Ee ? null : { entryCount: a, centralDirectoryOffset: i, centralDirectorySize: f };
  }
  return null;
}
function vn(e, t) {
  const n = [];
  let r = 0;
  for (let s = 0; s < t; s++) {
    if (r + 46 > e.byteLength || V(e, r) !== En)
      return null;
    const o = O(e, r + 10), a = V(e, r + 20), f = O(e, r + 28), i = O(e, r + 30), c = O(e, r + 32), l = V(e, r + 42), h = 46 + f + i + c;
    if (r + h > e.byteLength || a === Ee || l === Ee)
      return null;
    n.push({
      name: new TextDecoder().decode(e.subarray(r + 46, r + 46 + f)),
      method: o,
      compressedSize: a,
      localOffset: l
    }), r += h;
  }
  return r === e.byteLength ? n : null;
}
function Cn(e, t, n = 0) {
  const r = Rn(e, t, n);
  if (r === null) return null;
  const s = O(e, n + 26);
  return n + r > e.byteLength || new TextDecoder().decode(e.subarray(n + 30, n + 30 + s)) !== t.name ? null : { dataOffset: n + r };
}
async function Ln(e, t, n) {
  if (t === 0) return e;
  if (t === 8) {
    const r = new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(r).arrayBuffer());
  }
  throw new Error(\`Unsupported ZIP compression method \${t} for "\${n}".\`);
}
function Mn(e) {
  const t = new Uint8Array(e), n = xn(t);
  if (n === null) throw new Error("Unsupported or corrupt ZIP archive end-of-directory record.");
  if (n.centralDirectoryOffset + n.centralDirectorySize > t.byteLength)
    throw new Error("Corrupt ZIP central directory.");
  const r = t.subarray(
    n.centralDirectoryOffset,
    n.centralDirectoryOffset + n.centralDirectorySize
  ), s = vn(r, n.entryCount);
  if (s === null) throw new Error("Corrupt or unsupported ZIP central directory.");
  return new Map(
    s.map((o) => [
      o.name,
      async () => {
        const a = Cn(t, o, o.localOffset);
        if (a === null)
          throw new Error(\`Corrupt ZIP entry "\${o.name}": local header mismatch.\`);
        if (a.dataOffset + o.compressedSize > t.byteLength)
          throw new Error(\`Corrupt ZIP entry "\${o.name}": data extends past the archive.\`);
        return Ln(
          t.subarray(a.dataOffset, a.dataOffset + o.compressedSize),
          o.method,
          o.name
        );
      }
    ])
  );
}
function O(e, t) {
  return e[t] | e[t + 1] << 8;
}
function V(e, t) {
  return (e[t] | e[t + 1] << 8 | e[t + 2] << 16 | e[t + 3] << 24) >>> 0;
}
const Ve = bn;
async function Sn(e, t = {}) {
  const n = Mn(e);
  return _t(
    async (r) => {
      const s = n.get(r);
      if (!s) throw new Error(\`SOG bundle is missing "\${r}".\`);
      return s();
    },
    t.signal,
    t.maxSplats
  );
}
async function kn(e, t = {}) {
  const n = t.files ? null : new URL(e);
  return n && !n.pathname.endsWith("/") && (n.pathname += "/"), _t(async (r) => {
    Un(r);
    const s = t.files && Object.hasOwn(t.files, r) ? t.files[r] : void 0;
    if (t.files && s === void 0)
      throw new Error(\`SOG chunk is missing "\${r}".\`);
    const o = s === void 0 ? new URL(r, n) : new URL(s);
    if (s === void 0 && (o.protocol !== n.protocol || o.origin !== n.origin || !o.pathname.startsWith(n.pathname)))
      throw new Error(\`SOG meta.json references a file outside its directory: "\${r}".\`);
    let a;
    try {
      a = await fetch(o, Oe(t.request, t.signal));
    } catch (f) {
      throw q(f) ? f : U(f, { phase: "fetch", url: o.href });
    }
    if (!a.ok)
      throw U(new Error(\`Failed to load \${o.href}: HTTP \${a.status}\`), {
        phase: "fetch",
        url: o.href,
        status: a.status
      });
    return new Uint8Array(await a.arrayBuffer());
  }, t.signal);
}
async function _t(e, t, n) {
  const r = JSON.parse(new TextDecoder().decode(await e("meta.json")));
  $n(r), t == null || t.throwIfAborted();
  const [s, o, a, f, i] = await Promise.all([
    e(r.means.files[0] ?? "means_l.webp").then(X),
    e(r.means.files[1] ?? "means_u.webp").then(X),
    e(r.quats.files[0] ?? "quats.webp").then(X),
    e(r.scales.files[0] ?? "scales.webp").then(X),
    e(r.sh0.files[0] ?? "sh0.webp").then(X)
  ]);
  t == null || t.throwIfAborted();
  const c = r.count;
  re(s, "means_l", c), re(o, "means_u", c), re(a, "quats", c), re(f, "scales", c), re(i, "sh0", c);
  const { mins: l, maxs: h } = r.means, d = (R) => Math.sign(R) * (Math.exp(Math.abs(R)) - 1), u = (R) => (R / 255 - 0.5) * Math.SQRT2, w = (R) => {
    const v = u(a.data[R + 0]), k = u(a.data[R + 1]), x = u(a.data[R + 2]), C = Math.sqrt(Math.max(0, 1 - (v * v + k * k + x * x))), P = a.data[R + 3] - 252;
    return P === 0 ? [C, v, k, x] : P === 1 ? [v, C, k, x] : P === 2 ? [v, k, C, x] : [v, k, x, C];
  }, y = (R) => {
    const v = (a.data[R + 0] - 128) / 127, k = (a.data[R + 1] - 128) / 127, x = (a.data[R + 2] - 128) / 127, C = Math.sqrt(v * v + k * k + x * x);
    if (C === 0) return [1, 0, 0, 0];
    const P = Math.PI / 2 * C, I = Math.sin(P) / C;
    return [Math.cos(P), v * I, k * I, x * I];
  }, b = r.version === 3 ? y : w, _ = new Uint8Array(256);
  for (let R = 0; R < 256; R++)
    _[R] = r.version === 3 ? Math.round(Math.min(1, (R / 204) ** 2) * 255) : R;
  const m = (R, v) => Math.exp(r.scales.codebook[f.data[R + v]]), p = (R) => Math.max(0, Math.min(255, Math.round((0.5 + R * it) * 255))), E = async () => {
    await new Promise((R) => setTimeout(R, 0)), t == null || t.throwIfAborted();
  }, g = typeof n == "function" ? await n(c) : n;
  t == null || t.throwIfAborted();
  const A = g !== void 0 && c > g ? await D(Math.max(0, g)) : null, S = A ? Math.max(0, Math.floor(g)) : c;
  async function D(R) {
    const v = new Float32Array(c), k = new Float32Array(6);
    for (let x = 0; x < c; x++) {
      t && (x & 65535) === 0 && x > 0 && await E();
      const C = x * 4, [P, I, B, se] = b(C);
      Z(k, 0, m(C, 0), m(C, 1), m(C, 2), P, I, B, se), v[x] = Ie(
        _[i.data[C + 3]] / 255,
        k[0] + k[3] + k[5]
      );
    }
    return Re(_e(v), R);
  }
  const T = new Float32Array(S * 3), M = new Uint8Array(S * 4), L = new Float32Array(S * 6);
  let $ = 0;
  for (let R = 0; R < c; R++) {
    if (t && (R & 65535) === 0 && R > 0 && await E(), A && !A[R]) continue;
    const v = R * 4, k = $++;
    for (let B = 0; B < 3; B++) {
      const se = (o.data[v + B] << 8 | s.data[v + B]) / 65535, F = l[B], K = h[B];
      T[k * 3 + B] = d(F + (K - F) * se);
    }
    M[k * 4 + 0] = p(r.sh0.codebook[i.data[v + 0]]), M[k * 4 + 1] = p(r.sh0.codebook[i.data[v + 1]]), M[k * 4 + 2] = p(r.sh0.codebook[i.data[v + 2]]), M[k * 4 + 3] = _[i.data[v + 3]];
    const [x, C, P, I] = b(v);
    Z(L, k, m(v, 0), m(v, 1), m(v, 2), x, C, P, I);
  }
  t == null || t.throwIfAborted();
  const W = r.shN ? await Dn(r.shN, r.version, c, e, A, S) : void 0;
  return {
    count: S,
    positions: T,
    colors: M,
    covariances: L,
    sh: W,
    antialias: r.antialias === !0 || r.model === "antialiased",
    ...A ? { sourceCount: c } : {}
  };
}
function $n(e) {
  var t, n, r, s;
  if (e.version !== 2 && e.version !== 3)
    throw new Error(\`Unsupported SOG version: \${e.version}.\`);
  if (!Number.isSafeInteger(e.count) || e.count < 0)
    throw new Error(\`SOG meta.json declares an invalid splat count: \${e.count}.\`);
  if (e.count > Ve)
    throw new Error(
      \`SOG meta.json declares \${e.count} splats, above the supported maximum of \${Ve}.\`
    );
  if (Ze((t = e.means) == null ? void 0 : t.mins, "means.mins"), Ze((n = e.means) == null ? void 0 : n.maxs, "means.maxs"), ke((r = e.scales) == null ? void 0 : r.codebook, "scales"), ke((s = e.sh0) == null ? void 0 : s.codebook, "sh0"), e.shN) {
    ke(e.shN.codebook, "shN");
    const o = e.shN.bands, a = e.version === 3 ? 4 : 3;
    if (!Number.isInteger(o) || o < 1 || o > a)
      throw new Error(\`SOG meta.json declares an invalid shN band count: \${o}.\`);
  }
}
function Ze(e, t) {
  if (!Array.isArray(e) || e.length !== 3 || e.some((n) => typeof n != "number" || !Number.isFinite(n)))
    throw new Error(\`SOG meta.json: "\${t}" must be an array of 3 finite numbers.\`);
}
function ke(e, t) {
  if (!Array.isArray(e) || e.length < 256)
    throw new Error(\`SOG meta.json: the "\${t}" codebook must contain at least 256 entries.\`);
  for (const n of e)
    if (typeof n != "number" || !Number.isFinite(n))
      throw new Error(\`SOG meta.json: the "\${t}" codebook contains a non-finite entry.\`);
}
function re(e, t, n) {
  if (n > e.width * e.height)
    throw new Error(
      \`SOG "\${t}" image (\${e.width}×\${e.height}) holds fewer than the declared \${n} splats.\`
    );
}
function Un(e) {
  if (typeof e != "string" || e.length === 0 || /^[a-z][a-z0-9+.-]*:/i.test(e) || e.startsWith("/") || e.includes("\\\\") || e.split("/").some((n) => n === ".."))
    throw new Error(\`SOG meta.json references a file outside its directory: "\${e}".\`);
}
const Pn = 3;
async function Dn(e, t, n, r, s, o) {
  const [a, f] = await Promise.all([
    r(e.files[0] ?? "shN_centroids.webp").then(X),
    r(e.files[1] ?? "shN_labels.webp").then(X)
  ]);
  re(f, "shN labels", n);
  const i = je(e.bands), c = new Uint32Array(o), l = t === 3 ? 3 : 2;
  let h = 0;
  for (let m = 0; m < n; m++) {
    if (s && !s[m]) continue;
    const p = f.data[m * 4] | f.data[m * 4 + 1] << 8 | (l === 3 ? f.data[m * 4 + 2] << 16 : 0), E = Math.floor(p / 64), g = p % 64 * i;
    if (E >= a.height || g + i > a.width)
      throw new Error(
        \`SOG shN label \${p} (splat \${m}) lies outside the \${a.width}×\${a.height} centroids palette.\`
      );
    c[h++] = p;
  }
  const d = Math.min(e.bands, Pn), u = je(d);
  if (u === i) {
    const m = new Float32Array(a.width * a.height * 4);
    for (let p = 0; p < a.width * a.height; p++)
      m[p * 4 + 0] = e.codebook[a.data[p * 4 + 0]], m[p * 4 + 1] = e.codebook[a.data[p * 4 + 1]], m[p * 4 + 2] = e.codebook[a.data[p * 4 + 2]];
    return {
      bands: d,
      labels: c,
      palette: m,
      paletteWidth: a.width,
      paletteHeight: a.height
    };
  }
  const w = Math.floor(a.width / i), y = w * u, b = a.height, _ = new Float32Array(y * b * 4);
  for (let m = 0; m < b; m++)
    for (let p = 0; p < w; p++)
      for (let E = 0; E < u; E++) {
        const g = (m * a.width + p * i + E) * 4, A = (m * y + p * u + E) * 4;
        _[A + 0] = e.codebook[a.data[g + 0]], _[A + 1] = e.codebook[a.data[g + 1]], _[A + 2] = e.codebook[a.data[g + 2]];
      }
  return { bands: d, labels: c, palette: _, paletteWidth: y, paletteHeight: b };
}
function je(e) {
  return (e + 1) * (e + 1) - 1;
}
let ie, Rt = !1;
function Tn() {
  if (!("OffscreenCanvas" in globalThis) || !("createImageBitmap" in globalThis) || Rt) return;
  if (ie && !ie.isContextLost()) return ie;
  const t = new OffscreenCanvas(1, 1).getContext("webgl2", {
    alpha: !1,
    antialias: !1,
    depth: !1,
    premultipliedAlpha: !1,
    preserveDrawingBuffer: !0,
    stencil: !1
  });
  if (t)
    return ie = t, t;
}
async function Fn(e, t) {
  const n = e, r = await createImageBitmap(new Blob([n], { type: "image/webp" }), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none"
  });
  let s = null, o = null;
  try {
    if (s = t.createTexture(), o = t.createFramebuffer(), !s || !o)
      throw new Error("Could not allocate a WebGL texture for SOG WebP decoding.");
    if (t.bindTexture(t.TEXTURE_2D, s), t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL, !1), t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), t.pixelStorei(t.UNPACK_COLORSPACE_CONVERSION_WEBGL, t.NONE), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MIN_FILTER, t.NEAREST), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MAG_FILTER, t.NEAREST), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_S, t.CLAMP_TO_EDGE), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_T, t.CLAMP_TO_EDGE), t.texImage2D(
      t.TEXTURE_2D,
      0,
      t.RGBA,
      t.RGBA,
      t.UNSIGNED_BYTE,
      r
    ), t.bindFramebuffer(t.FRAMEBUFFER, o), t.framebufferTexture2D(
      t.FRAMEBUFFER,
      t.COLOR_ATTACHMENT0,
      t.TEXTURE_2D,
      s,
      0
    ), t.checkFramebufferStatus(t.FRAMEBUFFER) !== t.FRAMEBUFFER_COMPLETE)
      throw new Error("Could not read the decoded SOG WebP texture.");
    const a = new Uint8Array(r.width * r.height * 4);
    return t.readPixels(
      0,
      0,
      r.width,
      r.height,
      t.RGBA,
      t.UNSIGNED_BYTE,
      a
    ), { width: r.width, height: r.height, data: a };
  } finally {
    t.bindFramebuffer(t.FRAMEBUFFER, null), t.bindTexture(t.TEXTURE_2D, null), t.deleteFramebuffer(o), t.deleteTexture(s), r.close();
  }
}
async function X(e) {
  const t = Tn();
  if (t)
    try {
      return await Fn(e, t);
    } catch (s) {
      if (!t.isContextLost()) throw s;
      Rt = !0, ie = void 0;
    }
  if ("ImageDecoder" in globalThis) {
    const s = new ImageDecoder({
      data: e,
      type: "image/webp",
      colorSpaceConversion: "none"
    });
    try {
      const { image: o } = await s.decode();
      try {
        const a = o.codedWidth, f = o.codedHeight, i = new Uint8Array(a * f * 4);
        return await o.copyTo(i, { format: "RGBA" }), { width: a, height: f, data: i };
      } finally {
        o.close();
      }
    } finally {
      s.close();
    }
  }
  const n = e, r = await createImageBitmap(new Blob([n], { type: "image/webp" }), {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none"
  });
  try {
    const o = new OffscreenCanvas(r.width, r.height).getContext("2d");
    if (!o) throw new Error("Could not create a 2D canvas context.");
    o.drawImage(r, 0, 0);
    const a = o.getImageData(0, 0, r.width, r.height);
    return {
      width: a.width,
      height: a.height,
      data: new Uint8Array(a.data.buffer)
    };
  } finally {
    r.close();
  }
}
function Be(e) {
  const t = e & 32768 ? -1 : 1, n = e >>> 10 & 31, r = e & 1023;
  return n === 0 ? t * 2 ** -14 * (r / 1024) : n === 31 ? r === 0 ? t * (1 / 0) : Number.NaN : t * 2 ** (n - 15) * (1 + r / 1024);
}
const Nn = new Float32Array(1);
new Uint32Array(Nn.buffer);
function xt(e) {
  switch (e.encoding) {
    case "f32":
    case "f32_lebytes":
      return 4;
    case "f16":
    case "f16_lebytes":
    case "ln_f16":
      return 2;
    case "r8":
    case "r8_delta":
    case "s8":
    case "s8_delta":
    case "ln_0r8":
      return 1;
    default:
      throw new Error(\`Unsupported RAD "\${e.property}" encoding "\${e.encoding}".\`);
  }
}
function $e(e) {
  if (e.min === void 0 || e.max === void 0)
    throw new Error(\`RAD "\${e.property}" (\${e.encoding}) is missing its min/max range.\`);
  return { min: e.min, max: e.max };
}
function Ke(e) {
  if (e.max === void 0)
    throw new Error(\`RAD "\${e.property}" (\${e.encoding}) is missing its max range.\`);
  return e.max;
}
function j(e, t, n, r, s) {
  if (e.byteLength < r * n * s)
    throw new Error(
      \`RAD "\${t.property}" column holds \${e.byteLength} bytes, fewer than the \${r * n * s} its declared \${r} splats need.\`
    );
}
function ce(e, t, n, r) {
  switch (j(e, t, n, r, xt(t)), t.encoding) {
    case "f32":
      return vt(e, n, r);
    case "f16":
      return Ct(e, n, r);
    case "f32_lebytes":
      return zn(e, n, r);
    case "f16_lebytes":
      return Gn(e, n, r);
    case "r8": {
      const { min: s, max: o } = $e(t);
      return Yn(e, n, r, s, o);
    }
    case "r8_delta": {
      const { min: s, max: o } = $e(t);
      return Hn(e, n, r, s, o);
    }
    case "s8":
      return Wn(e, n, r, Ke(t));
    case "s8_delta":
      return Xn(e, n, r, Ke(t));
    case "ln_0r8": {
      const { min: s, max: o } = $e(t);
      return Vn(e, n, r, s, o);
    }
    case "ln_f16":
      return Zn(e, n, r);
    default:
      throw new Error(\`Unsupported RAD "\${t.property}" encoding "\${t.encoding}".\`);
  }
}
function On(e, t, n) {
  if (t.encoding === "oct88r8")
    return j(e, t, 3, n, 1), jn(e, n);
  (t.encoding === "f32" || t.encoding === "f16") && j(e, t, 3, n, t.encoding === "f32" ? 4 : 2);
  const r = t.encoding === "f32" ? vt(e, 3, n) : t.encoding === "f16" ? Ct(e, 3, n) : void 0;
  if (!r) throw new Error(\`Unsupported RAD orientation encoding "\${t.encoding}".\`);
  const s = new Float32Array(n * 4);
  for (let o = 0; o < n; o++) {
    const a = r[o * 3 + 0], f = r[o * 3 + 1], i = r[o * 3 + 2];
    s[o * 4 + 0] = a, s[o * 4 + 1] = f, s[o * 4 + 2] = i, s[o * 4 + 3] = Math.sqrt(Math.max(0, 1 - a * a - f * f - i * i));
  }
  return s;
}
function In(e, t, n) {
  if (t.encoding !== "u16")
    throw new Error(\`Unsupported RAD child_count encoding "\${t.encoding}".\`);
  return j(e, t, 1, n, 2), Lt(e, n);
}
function Bn(e, t, n) {
  if (t.encoding !== "u32")
    throw new Error(\`Unsupported RAD child_start encoding "\${t.encoding}".\`);
  return j(e, t, 1, n, 4), Mt(e, n);
}
const Qe = new DataView(new ArrayBuffer(4));
function qn(e) {
  return Qe.setUint32(0, e, !0), Qe.getFloat32(0, !0);
}
function vt(e, t, n) {
  const r = new DataView(e.buffer, e.byteOffset, e.byteLength), s = new Float32Array(n * t);
  for (let o = 0; o < n; o++) {
    let a = o * 4;
    for (let f = 0; f < t; f++)
      s[o * t + f] = r.getFloat32(a, !0), a += n * 4;
  }
  return s;
}
function Ct(e, t, n) {
  const r = new DataView(e.buffer, e.byteOffset, e.byteLength), s = new Float32Array(n * t);
  for (let o = 0; o < n; o++) {
    let a = o * 2;
    for (let f = 0; f < t; f++)
      s[o * t + f] = Be(r.getUint16(a, !0)), a += n * 2;
  }
  return s;
}
function zn(e, t, n) {
  const r = n * t, s = new Float32Array(n * t);
  for (let o = 0; o < n; o++)
    for (let a = 0; a < t; a++) {
      const f = n * a + o, i = (e[f] | e[f + r] << 8 | e[f + r * 2] << 16 | e[f + r * 3] << 24) >>> 0;
      s[o * t + a] = qn(i);
    }
  return s;
}
function Gn(e, t, n) {
  const r = n * t, s = new Float32Array(n * t);
  for (let o = 0; o < n; o++)
    for (let a = 0; a < t; a++) {
      const f = n * a + o, i = e[f] | e[f + r] << 8;
      s[o * t + a] = Be(i);
    }
  return s;
}
function Yn(e, t, n, r, s) {
  const o = new Float32Array(n * t), a = s - r;
  for (let f = 0; f < n; f++) {
    let i = f;
    for (let c = 0; c < t; c++)
      o[f * t + c] = e[i] / 255 * a + r, i += n;
  }
  return o;
}
function Hn(e, t, n, r, s) {
  const o = new Float32Array(n * t), a = s - r, f = new Uint8Array(t);
  for (let i = 0; i < n; i++) {
    let c = i;
    for (let l = 0; l < t; l++) {
      const h = f[l] + e[c] & 255;
      f[l] = h, o[i * t + l] = h / 255 * a + r, c += n;
    }
  }
  return o;
}
function Wn(e, t, n, r) {
  const s = new Float32Array(n * t);
  for (let o = 0; o < n; o++) {
    let a = o;
    for (let f = 0; f < t; f++) {
      const i = e[a], c = i >= 128 ? i - 256 : i;
      s[o * t + f] = c / 127 * r, a += n;
    }
  }
  return s;
}
function Xn(e, t, n, r) {
  const s = new Float32Array(n * t), o = new Uint8Array(t);
  for (let a = 0; a < n; a++) {
    let f = a;
    for (let i = 0; i < t; i++) {
      const c = o[i] + e[f] & 255;
      o[i] = c;
      const l = c >= 128 ? c - 256 : c;
      s[a * t + i] = l / 127 * r, f += n;
    }
  }
  return s;
}
function Vn(e, t, n, r, s) {
  const o = new Float32Array(n * t), a = (s - r) / 254;
  for (let f = 0; f < n; f++) {
    let i = f;
    for (let c = 0; c < t; c++) {
      const l = e[i];
      o[f * t + c] = l === 0 ? 0 : Math.exp(r + (l - 1) * a), i += n;
    }
  }
  return o;
}
function Zn(e, t, n) {
  const r = new DataView(e.buffer, e.byteOffset, e.byteLength), s = new Float32Array(n * t);
  for (let o = 0; o < n; o++) {
    let a = o * 2;
    for (let f = 0; f < t; f++)
      s[o * t + f] = Math.exp(Be(r.getUint16(a, !0))), a += n * 2;
  }
  return s;
}
function jn(e, t) {
  const n = new Float32Array(t * 4);
  for (let r = 0; r < t; r++) {
    const s = r * 3, o = e[s], a = e[s + 1], f = e[s + 2];
    let i = o / 255 * 2 - 1, c = a / 255 * 2 - 1;
    const l = 1 - Math.abs(i) - Math.abs(c), h = Math.max(-l, 0);
    i = i >= 0 ? i - h : i + h, c = c >= 0 ? c - h : c + h;
    const d = Math.hypot(i, c, l) || 1, u = f / 255 * 0.5 * Math.PI, w = Math.sin(u), y = Math.cos(u);
    n[r * 4 + 0] = i / d * w, n[r * 4 + 1] = c / d * w, n[r * 4 + 2] = l / d * w, n[r * 4 + 3] = y;
  }
  return n;
}
function Lt(e, t) {
  const n = new DataView(e.buffer, e.byteOffset, e.byteLength), r = new Uint16Array(t);
  for (let s = 0; s < t; s++) r[s] = n.getUint16(s * 2, !0);
  return r;
}
function Mt(e, t) {
  const n = new DataView(e.buffer, e.byteOffset, e.byteLength), r = new Uint32Array(t);
  for (let s = 0; s < t; s++) r[s] = n.getUint32(s * 4, !0);
  return r;
}
const Kn = 809779538, St = 1128546642, he = 1 << 24;
function kt(e, t) {
  if (!Number.isSafeInteger(e) || e < 0)
    throw new Error(\`Invalid RAD \${t} splat count: \${e}.\`);
}
function Qn(e, t) {
  if (kt(e, t), e > he)
    throw new Error(
      \`RAD \${t} declares \${e} splats, above the supported maximum of \${he}.\`
    );
}
async function Jn(e) {
  var c;
  const t = new Uint8Array(e);
  if (t.byteLength < 8) throw new Error("Truncated RAD file.");
  if (new DataView(t.buffer, t.byteOffset, t.byteLength).getUint32(0, !0) === St)
    return Je([await Ue(t, 0)]);
  const { meta: s, chunksStart: o } = er(e);
  if (s.count > he)
    throw new Error(
      \`RAD header declares \${s.count} splats, above the supported maximum of \${he} for a one-shot decode; load this file as a streamed scene instead.\`
    );
  const a = [];
  let f, i;
  for (const [l, h] of s.chunks.entries()) {
    if (h.filename !== void 0)
      throw new Error(
        \`RAD chunk \${l} is an external .radc file ("\${h.filename}"); one-shot loading only supports a single self-contained .rad file.\`
      );
    const d = o + h.offset;
    if (d + h.bytes > t.byteLength)
      throw new Error(\`RAD chunk \${l} extends past the file.\`);
    const u = await Ue(t, d, !0, f, i);
    f ?? (f = u.shCodebook), i ?? (i = (c = u.shPacked) == null ? void 0 : c.range.max[0]), a.push(u);
  }
  return Je(a);
}
function er(e) {
  const t = new Uint8Array(e);
  if (t.byteLength < 8) throw new Error("Truncated RAD file.");
  const n = new DataView(t.buffer, t.byteOffset, t.byteLength), r = n.getUint32(0, !0);
  if (r !== Kn)
    throw new Error(\`Not a RAD file (magic 0x\${r.toString(16).padStart(8, "0")}).\`);
  const s = n.getUint32(4, !0);
  if (t.byteLength < 8 + s) throw new Error("Truncated RAD header.");
  const o = JSON.parse(Ut(t, 8, s));
  if (o.version !== 1) throw new Error(\`Unsupported RAD version \${o.version}.\`);
  if (o.type !== "gsplat") throw new Error(\`Unsupported RAD type "\${o.type}".\`);
  if (kt(o.count, "header"), !Array.isArray(o.chunks)) throw new Error("RAD header is missing its chunk list.");
  const a = o.chunks;
  for (const [f, i] of a.entries())
    if (!Number.isSafeInteger(i == null ? void 0 : i.offset) || i.offset < 0 || !Number.isSafeInteger(i == null ? void 0 : i.bytes) || i.bytes < 0)
      throw new Error(\`RAD chunk \${f} declares an invalid byte range.\`);
  if (o.chunkSize !== void 0) {
    if (!Number.isSafeInteger(o.chunkSize) || o.chunkSize <= 0 || o.chunkSize > he)
      throw new Error(\`Invalid RAD chunk size: \${o.chunkSize}.\`);
    if (o.count > o.chunkSize * a.length)
      throw new Error(
        \`RAD header declares \${o.count} splats, more than its \${a.length} chunks of \${o.chunkSize} can hold.\`
      );
  }
  return { meta: o, chunksStart: 8 + $t(s) };
}
async function tr(e, t, n, r = !0) {
  const s = await Ue(new Uint8Array(e), 0, !0, t, n);
  return nr(s, r);
}
function nr(e, t) {
  const { count: n } = e, r = new Float32Array(n * 3), s = new Uint8Array(n * 4), o = new Float32Array(n * 6);
  if (!e.childCount || !e.childStart) {
    for (let u = 0; u < n; u++) Pe(e, u, u, r, s, o);
    return {
      count: n,
      positions: r,
      colors: s,
      covariances: o,
      ...e.shPacked ? { shPacked: e.shPacked } : {},
      ...e.shCodebook ? { radShCodebook: e.shCodebook } : {}
    };
  }
  const a = e.childCount, f = e.childStart, i = t ? ar(a, f, n) : sr(n), c = ir(e.shPacked, i), l = new Uint16Array(n), h = new Uint32Array(n), d = new Float32Array(n);
  for (let u = 0; u < n; u++) {
    const w = i[u];
    Pe(e, w, u, r, s, o), l[u] = a[w], h[u] = f[w], d[u] = or(e.alpha[w], e.scale, w);
  }
  return {
    count: n,
    positions: r,
    colors: s,
    covariances: o,
    radTree: { childCount: l, childStart: h, size: d },
    ...c ? { shPacked: c } : {},
    ...e.shCodebook ? { radShCodebook: e.shCodebook } : {}
  };
}
function rr(e) {
  return e <= 1 ? 1 : 1 + 0.7 * (e * 4 - 4);
}
function or(e, t, n) {
  const r = (t[n * 3] + t[n * 3 + 1] + t[n * 3 + 2]) / 3;
  return 2 * rr(e) * r;
}
function sr(e) {
  const t = new Uint32Array(e);
  for (let n = 0; n < e; n++) t[n] = n;
  return t;
}
function ar(e, t, n) {
  const r = new Uint32Array(n);
  for (let o = 0; o < n; o++) r[o] = o;
  const s = (o) => e[o] === 0 ? Number.MAX_SAFE_INTEGER : t[o];
  return r.sort((o, a) => s(a) - s(o));
}
async function Ue(e, t, n, r, s) {
  const o = new DataView(e.buffer, e.byteOffset, e.byteLength), a = o.getUint32(t, !0);
  if (a !== St)
    throw new Error(\`Not a RAD chunk (magic 0x\${a.toString(16).padStart(8, "0")}).\`);
  const f = o.getUint32(t + 4, !0), i = t + 8 + $t(f), c = JSON.parse(Ut(e, t + 8, f));
  if (c.version !== 1)
    throw new Error(\`Unsupported RAD chunk version \${c.version}.\`);
  const l = Number(o.getBigUint64(i, !0)), h = i + 8;
  if (h + l > e.byteLength)
    throw new Error("RAD chunk payload extends past the file.");
  const { count: d } = c;
  Qn(d, "chunk");
  const u = c.lodTree ?? !1;
  if (!Array.isArray(c.properties))
    throw new Error("RAD chunk metadata is missing its property list.");
  const w = c.properties, y = new Map(w.map((x) => [x.property, x])), b = async (x) => {
    const C = y.get(x);
    if (!C) return;
    if (!Number.isSafeInteger(C.offset) || C.offset < 0 || !Number.isSafeInteger(C.bytes) || C.bytes < 0)
      throw new Error(\`RAD property "\${x}" declares an invalid byte range.\`);
    const P = h + C.offset;
    if (C.offset + C.bytes > l || P + C.bytes > e.byteLength)
      throw new Error(\`RAD property "\${x}" extends past its chunk.\`);
    const I = e.subarray(P, P + C.bytes);
    return C.compression === void 0 ? I : ur(I);
  }, _ = u, m = [
    "center",
    "alpha",
    "rgb",
    "scales",
    "orientation",
    ..._ ? ["child_count", "child_start"] : [void 0, void 0],
    "sh1",
    "sh2",
    "sh3",
    "sh_label",
    "sh1_code",
    "sh2_code",
    "sh3_code"
  ], [
    p,
    E,
    g,
    A,
    S,
    D,
    T,
    M,
    L,
    $,
    W,
    R,
    v,
    k
  ] = await Promise.all(
    m.map((x) => x === void 0 ? Promise.resolve(void 0) : b(x))
  );
  if (!p) throw new Error('RAD chunk is missing its "center" property.');
  if (!E) throw new Error('RAD chunk is missing its "alpha" property.');
  if (!g) throw new Error('RAD chunk is missing its "rgb" property.');
  if (!A) throw new Error('RAD chunk is missing its "scales" property.');
  if (!S) throw new Error('RAD chunk is missing its "orientation" property.');
  return {
    count: d,
    lodTree: u,
    center: ce(p, y.get("center"), 3, d),
    alpha: ce(E, y.get("alpha"), 1, d),
    rgb: ce(g, y.get("rgb"), 3, d),
    scale: ce(A, y.get("scales"), 3, d),
    quat: On(S, y.get("orientation"), d),
    ..._ && D ? { childCount: In(D, y.get("child_count"), d) } : {},
    ..._ && T ? { childStart: Bn(T, y.get("child_start"), d) } : {},
    ...cr({
      count: d,
      byName: y,
      sh1Raw: M,
      sh2Raw: L,
      sh3Raw: $,
      shLabelRaw: W,
      sh1CodeRaw: R,
      sh2CodeRaw: v,
      sh3CodeRaw: k,
      knownShCodebook: r,
      knownShExtent: s
    })
  };
}
function Je(e) {
  var i;
  let t = 0;
  for (const c of e)
    t += c.childCount ? dr(c.childCount) : c.count;
  if (t === 0) throw new Error("RAD file has no leaf splats.");
  const n = new Float32Array(t * 3), r = new Uint8Array(t * 4), s = new Float32Array(t * 6), o = (i = e.find((c) => c.shPacked)) == null ? void 0 : i.shPacked, a = o ? new Uint32Array(t * z(o.bands)) : void 0;
  a && o && a.fill(Vt(o.range));
  let f = 0;
  for (const c of e)
    for (let l = 0; l < c.count; l++)
      if (!(c.childCount && c.childCount[l] !== 0)) {
        if (Pe(c, l, f, n, r, s, !1), a && c.shPacked) {
          const h = z(o.bands);
          a.set(c.shPacked.packed.subarray(l * h, (l + 1) * h), f * h);
        }
        f++;
      }
  return {
    count: t,
    positions: n,
    colors: r,
    covariances: s,
    ...o && a ? { shPacked: { ...o, packed: a } } : {}
  };
}
function ir(e, t) {
  if (!e) return;
  const n = z(e.bands), r = new Uint32Array(e.packed.length);
  for (let s = 0; s < t.length; s++) {
    const o = t[s];
    r.set(e.packed.subarray(o * n, (o + 1) * n), s * n);
  }
  return { ...e, packed: r };
}
function cr(e) {
  const t = [e.sh1Raw, e.sh2Raw, e.sh3Raw], n = [e.sh1CodeRaw, e.sh2CodeRaw, e.sh3CodeRaw], r = t.reduce((c, l, h) => l ? h + 1 : c, 0), s = n.reduce((c, l, h) => l ? h + 1 : c, 0);
  if (r === 0 && s === 0 && !e.shLabelRaw) return {};
  if (r > 0 && s > 0)
    throw new Error("RAD chunk mixes direct and codebook SH columns.");
  let o, a, f, i;
  if (r > 0)
    a = r, o = et(t, e.byName, e.count, a), i = fr(e.byName, a) ?? e.knownShExtent;
  else {
    if (f = e.knownShCodebook, !f && s > 0) {
      a = s;
      const h = lr(
        n[s - 1],
        e.byName.get(\`sh\${s}_code\`)
      );
      f = {
        bands: a,
        count: h,
        coefficients: et(n, e.byName, h, a, "_code")
      };
    }
    if (!f) throw new Error("RAD SH labels require the codebook stored in chunk zero.");
    if (!e.shLabelRaw)
      throw new Error('RAD SH codebook chunk is missing its "sh_label" property.');
    a = f.bands;
    const c = hr(e.shLabelRaw, e.byName.get("sh_label"), e.count);
    o = new Float32Array(e.count * z(a) * 3);
    const l = z(a) * 3;
    for (let h = 0; h < e.count; h++) {
      const d = c[h];
      if (d >= f.count)
        throw new Error(\`RAD SH label \${d} exceeds its \${f.count}-entry codebook.\`);
      o.set(
        f.coefficients.subarray(d * l, (d + 1) * l),
        h * l
      );
    }
    i = 0;
    for (const h of f.coefficients) i = Ae(i, h);
  }
  return {
    shPacked: Wt(o, e.count, a, i),
    ...f ? { shCodebook: f } : {}
  };
}
function fr(e, t, n = "") {
  let r = 0;
  for (let s = 1; s <= t; s++) {
    const o = e.get(\`sh\${s}\${n}\`);
    if (!o) return;
    let a;
    switch (o.encoding) {
      case "s8":
      case "s8_delta":
        if (o.max === void 0) return;
        a = Math.abs(o.max);
        break;
      case "r8":
      case "r8_delta":
        if (o.min === void 0 || o.max === void 0) return;
        a = Math.max(Math.abs(o.min), Math.abs(o.max));
        break;
      default:
        return;
    }
    r = Math.max(r, a);
  }
  return r;
}
function et(e, t, n, r, s = "") {
  const o = z(r), a = new Float32Array(n * o * 3);
  let f = 0;
  for (let i = 1; i <= r; i++) {
    const c = e[i - 1], l = t.get(\`sh\${i}\${s}\`);
    if (!c || !l) throw new Error(\`RAD SH is missing its "sh\${i}\${s}" column.\`);
    const h = i === 1 ? 9 : i === 2 ? 15 : 21, d = ce(c, l, h, n);
    for (let u = 0; u < n; u++) {
      const w = (u * o + f) * 3;
      for (let y = 0; y < h; y++) a[w + y] = d[u * h + y];
    }
    f += h / 3;
  }
  return a;
}
function lr(e, t) {
  const n = t.property.startsWith("sh1") ? 9 : t.property.startsWith("sh2") ? 15 : 21, r = xt(t);
  if (e.byteLength % (n * r) !== 0)
    throw new Error(\`RAD "\${t.property}" has an invalid SH column length.\`);
  return e.byteLength / (n * r);
}
function hr(e, t, n) {
  if (t.encoding === "u16")
    return j(e, t, 1, n, 2), Uint32Array.from(Lt(e, n));
  if (t.encoding === "u32")
    return j(e, t, 1, n, 4), Mt(e, n);
  throw new Error(\`Unsupported RAD sh_label encoding "\${t.encoding}".\`);
}
function Pe(e, t, n, r, s, o, a = !0) {
  const f = e.alpha[t];
  r[n * 3 + 0] = e.center[t * 3 + 0], r[n * 3 + 1] = e.center[t * 3 + 1], r[n * 3 + 2] = e.center[t * 3 + 2], s[n * 4 + 0] = ye(e.rgb[t * 3 + 0] * 255), s[n * 4 + 1] = ye(e.rgb[t * 3 + 1] * 255), s[n * 4 + 2] = ye(e.rgb[t * 3 + 2] * 255), s[n * 4 + 3] = ye(f * (a ? 0.5 : 1) * 255), Z(
    o,
    n,
    e.scale[t * 3 + 0],
    e.scale[t * 3 + 1],
    e.scale[t * 3 + 2],
    e.quat[t * 4 + 3],
    // w
    e.quat[t * 4 + 0],
    // x
    e.quat[t * 4 + 1],
    // y
    e.quat[t * 4 + 2]
    // z
  );
}
function dr(e) {
  let t = 0;
  for (const n of e) n === 0 && t++;
  return t;
}
function ye(e) {
  return Math.max(0, Math.min(255, Math.round(e)));
}
function $t(e) {
  return e + 7 & -8;
}
function Ut(e, t, n) {
  return new TextDecoder().decode(e.subarray(t, t + n));
}
async function ur(e) {
  if (typeof DecompressionStream > "u")
    throw new Error("This runtime does not provide decompression required for RAD files.");
  const t = e[0] === 31 && e[1] === 139 ? "gzip" : e[0] === 120 ? "deflate" : "deflate-raw", n = new Uint8Array(e.byteLength);
  n.set(e);
  const r = new Blob([n.buffer]).stream().pipeThrough(new DecompressionStream(t));
  return new Uint8Array(await new Response(r).arrayBuffer());
}
const be = 32, De = 64, tt = 1 << 24;
function wr(e) {
  return e === 1 ? 3 : e === 2 ? 8 : 15;
}
function mr(e) {
  const t = e >>> 30 & 3, n = [0, 0, 0, 0];
  let r = 0;
  for (let o = 0; o < 4; o++) {
    if (o === t) continue;
    const a = e >>> 10 * r & 1023;
    n[o] = (a - 511) * yr, r++;
  }
  const s = n[0] ** 2 + n[1] ** 2 + n[2] ** 2 + n[3] ** 2;
  return n[t] = Math.sqrt(Math.max(0, 1 - s)), [n[3], n[0], n[1], n[2]];
}
const yr = 1 / (511 * Math.SQRT2);
async function pr(e, t, n, r) {
  var E;
  const s = t.stride;
  if (s !== be && s !== be + De)
    throw new Error(\`LCC chunk declares an unsupported \${s}-byte record.\`);
  if (((E = t.sh) == null ? void 0 : E.source) === "inline" && s === be)
    throw new Error("LCC chunk asks for inline SH but its records have no room for it.");
  if (e.byteLength % s !== 0)
    throw new Error(
      \`LCC chunk is \${e.byteLength} bytes, not a multiple of the \${s}-byte record.\`
    );
  const o = e.byteLength / s;
  if (o > tt)
    throw new Error(
      \`LCC chunk holds \${o} splats, above the supported maximum of \${tt}.\`
    );
  const a = new DataView(e), f = new Float32Array(o * 3), i = new Uint8Array(o * 4), c = new Float32Array(o * 6), l = new Uint8Array(e), { min: h, max: d } = t.scale, u = h[0], w = h[1], y = h[2], b = d[0] - h[0], _ = d[1] - h[1], m = d[2] - h[2];
  for (let g = 0; g < o; g++) {
    r && (g & 65535) === 0 && g > 0 && (await new Promise((L) => setTimeout(L, 0)), r.throwIfAborted());
    const A = g * s;
    f[g * 3 + 0] = a.getFloat32(A, !0), f[g * 3 + 1] = a.getFloat32(A + 4, !0), f[g * 3 + 2] = a.getFloat32(A + 8, !0), i[g * 4 + 0] = l[A + 12], i[g * 4 + 1] = l[A + 13], i[g * 4 + 2] = l[A + 14], i[g * 4 + 3] = l[A + 15];
    const [S, D, T, M] = mr(a.getUint32(A + 22, !0));
    Z(
      c,
      g,
      u + b * (a.getUint16(A + 16, !0) / 65535),
      w + _ * (a.getUint16(A + 18, !0) / 65535),
      y + m * (a.getUint16(A + 20, !0) / 65535),
      S,
      D,
      T,
      M
    );
  }
  r == null || r.throwIfAborted();
  const p = t.sh ? br(e, n, t.sh, o, s) : void 0;
  return {
    count: o,
    positions: f,
    colors: i,
    covariances: c,
    ...p ? { shPacked: p } : {}
  };
}
function br(e, t, n, r, s) {
  const o = wr(n.bands), a = new Uint32Array(r * o);
  if (n.source === "inline") {
    const c = new DataView(e);
    for (let l = 0; l < r; l++) {
      const h = l * s + be;
      for (let d = 0; d < o; d++)
        a[l * o + d] = c.getUint32(h + d * 4, !0);
    }
    return nt(a, n);
  }
  if (!t) throw new Error("LCC chunk expected shcoef.bin bytes but none were fetched.");
  const f = r * De;
  if (t.byteLength !== f)
    throw new Error(
      \`LCC shcoef.bin range is \${t.byteLength} bytes; expected \${f} for \${r} splats.\`
    );
  const i = new DataView(t);
  for (let c = 0; c < r; c++) {
    const l = c * De;
    for (let h = 0; h < o; h++)
      a[c * o + h] = i.getUint32(l + h * 4, !0);
  }
  return nt(a, n);
}
function nt(e, t) {
  const n = t.requantizeTo;
  if (!n || st(t.range, n))
    return { bands: t.bands, packed: e, range: t.range };
  for (let r = 0; r < e.length; r++)
    e[r] = at(e[r], t.range, n);
  return { bands: t.bands, packed: e, range: n };
}
function Pt(e) {
  const t = e.indexOf("#");
  return t < 0 ? e : e.slice(0, t);
}
async function Te(e, t, n, r, s) {
  const o = Oe(r, s);
  let a;
  try {
    a = await fetch(e, {
      ...o,
      headers: { ...(r == null ? void 0 : r.headers) ?? {}, Range: \`bytes=\${t}-\${t + n - 1}\` }
    });
  } catch (i) {
    throw q(i) ? i : U(i, { phase: "fetch", url: e });
  }
  try {
    if (!a.ok)
      throw U(new Error(\`Failed to load \${e}: HTTP \${a.status}\`), {
        phase: "fetch",
        url: e,
        status: a.status
      });
    if (a.status !== 206)
      throw U(
        new Error(
          \`\${e} ignored a Range request (HTTP \${a.status}); LCC streaming needs a server that answers 206 Partial Content.\`
        ),
        { phase: "fetch", url: e, status: a.status }
      );
    const i = a.headers.get("Content-Range"), c = t + n - 1;
    if (i !== null) {
      const l = i.match(/^bytes\\s+(\\d+)-(\\d+)\\/(\\d+|\\*)$/i);
      if (!l)
        throw U(
          new Error(\`\${e} returned an invalid Content-Range header: \${i}.\`),
          { phase: "fetch", url: e, status: a.status }
        );
      const h = Number(l[1]), d = Number(l[2]);
      if (h !== t || d !== c)
        throw U(
          new Error(
            \`\${e} returned Content-Range bytes \${h}-\${d}, expected bytes \${t}-\${c}.\`
          ),
          { phase: "fetch", url: e, status: a.status }
        );
    }
  } catch (i) {
    throw await Tt(a), i;
  }
  let f;
  try {
    f = await a.arrayBuffer();
  } catch (i) {
    throw q(i) ? i : U(i, { phase: "fetch", url: e });
  }
  if (f.byteLength !== n)
    throw U(
      new Error(\`\${e} returned \${f.byteLength} bytes for a \${n}-byte range.\`),
      { phase: "fetch", url: e }
    );
  return f;
}
async function Dt(e, t, n, r) {
  const s = await gr(e, t, n);
  try {
    return !r || !s.body ? await s.arrayBuffer() : await Er(s, r);
  } catch (o) {
    throw q(o) ? o : U(o, { phase: "fetch", url: e });
  }
}
async function gr(e, t, n) {
  let r;
  try {
    r = await fetch(e, Oe(t, n));
  } catch (s) {
    throw q(s) ? s : U(s, { phase: "fetch", url: e });
  }
  if (!r.ok)
    throw await Tt(r), U(new Error(\`Failed to load \${e}: HTTP \${r.status}\`), {
      phase: "fetch",
      url: e,
      status: r.status
    });
  return r;
}
async function Er(e, t) {
  const n = Number(e.headers.get("Content-Length")), r = e.headers.get("Content-Encoding"), s = e.type === "cors" && r === null, a = (r === null || /^identity$/i.test(r.trim())) && Number.isSafeInteger(n) && n > 0 ? n : 0, f = s ? 0 : a, i = e.body.getReader(), c = [];
  let l = a > 0 ? new Uint8Array(a) : null, h = 0, d = !1;
  try {
    for (t(0, f); ; ) {
      const { done: y, value: b } = await i.read();
      if (y) {
        d = !0;
        break;
      }
      if (l && h + b.byteLength > l.length) {
        if (!s)
          throw new Error(\`Response body is longer than its Content-Length of \${f} bytes.\`);
        h > 0 && c.push(l.subarray(0, h)), l = null;
      }
      l ? l.set(b, h) : c.push(b), h += b.byteLength, t(h, f);
    }
    if (l) {
      if (!s && h !== f)
        throw new Error(
          \`Response body ended at \${h} bytes, short of its \${f}-byte length.\`
        );
      return h === l.length ? l.buffer : l.buffer.slice(0, h);
    }
    const u = new Uint8Array(h);
    let w = 0;
    for (const y of c)
      u.set(y, w), w += y.byteLength;
    return u.buffer;
  } finally {
    if (!d)
      try {
        await i.cancel();
      } catch {
      }
    i.releaseLock();
  }
}
async function Tt(e) {
  var t;
  try {
    await ((t = e.body) == null ? void 0 : t.cancel());
  } catch {
  }
}
function Ar(e) {
  const t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map();
  self.onmessage = async (r) => {
    var _, m;
    const s = self, o = r.data;
    if (o.type === "cancel") {
      (_ = t.get(o.id)) == null || _.abort();
      return;
    }
    if (o.type === "grant") {
      (m = n.get(o.id)) == null || m(o.maxSplats), n.delete(o.id);
      return;
    }
    const a = new AbortController();
    t.set(o.id, a);
    const f = o.source.from === "url" ? o.source.url : o.source.file.name;
    let i, c;
    const l = (p, E) => {
      if (a.signal.aborted || !t.has(o.id)) return;
      c = [p, E];
      const g = { type: "progress", id: o.id, loaded: p, total: E };
      s.postMessage(g);
    }, h = tn(l), d = o.progress ? (p, E) => {
      i = [p, E], h(p, E);
    } : void 0, u = () => {
      i && (i[0] !== (c == null ? void 0 : c[0]) || i[1] !== (c == null ? void 0 : c[1])) && l(...i);
    }, w = (p) => {
      if (p === "decoding" && u(), !o.status || a.signal.aborted || !t.has(o.id)) return;
      const E = { type: "status", id: o.id, status: p };
      s.postMessage(E);
    };
    let y;
    const b = o.budgeted ? (p) => y ?? (y = new Promise((E, g) => {
      const { signal: A } = a, S = () => {
        n.delete(o.id), g(A.reason instanceof Error ? A.reason : new Error("Aborted."));
      };
      if (A.aborted) return S();
      A.addEventListener("abort", S, { once: !0 }), n.set(o.id, (T) => {
        A.removeEventListener("abort", S), E(T);
      });
      const D = { type: "budget", id: o.id, count: p };
      s.postMessage(D);
    })) : void 0;
    try {
      const p = await e(o, a.signal, d, w, b);
      a.signal.throwIfAborted(), u();
      const E = "data" in p ? p.data : p, g = b ? We(
        E,
        Math.min(
          await b(E.sourceCount ?? E.count),
          Y
        ),
        { drawOrder: !0 }
      ) : We(E, Y);
      a.signal.throwIfAborted();
      const A = "data" in p ? p.metrics : void 0, S = [g.positions.buffer, g.colors.buffer, g.covariances.buffer];
      g.drawOrder && S.push(g.drawOrder.buffer), g.sh && S.push(g.sh.labels.buffer, g.sh.palette.buffer), g.shPacked && S.push(g.shPacked.packed.buffer), g.radTree && S.push(
        g.radTree.childCount.buffer,
        g.radTree.childStart.buffer,
        g.radTree.size.buffer
      );
      const D = {
        type: "result",
        id: o.id,
        ok: !0,
        data: g,
        ...A ? { metrics: A } : {}
      };
      s.postMessage(D, S);
    } catch (p) {
      const E = {
        type: "result",
        id: o.id,
        ok: !1,
        error: on(U(p, { phase: "worker", url: f })),
        cancelled: a.signal.aborted || q(p)
      };
      s.postMessage(E);
    } finally {
      t.delete(o.id), n.delete(o.id);
    }
  };
}
Ar(
  (e, t, n, r, s) => _r(
    e.source,
    e.format,
    t,
    e.lcc,
    e.rad,
    e.files,
    e.sog,
    e.resourceId,
    n,
    r,
    s
  )
);
async function _r(e, t, n, r, s, o, a, f, i, c, l) {
  var u;
  if (n.throwIfAborted(), e.from === "url" && e.kind === "directory") {
    c == null || c("reading-and-decoding");
    const w = await kn(e.url, {
      signal: n,
      ...e.request ? { request: e.request } : {},
      ...o ? { files: o } : {}
    });
    return a ? rt(w, a) : w;
  }
  if (t === "lcc-bin") {
    if (e.from !== "url") throw new Error("LCC chunks must be loaded from a URL.");
    if (!r) throw new Error("LCC chunk request is missing its byte range.");
    return Rr(e, r, n, c);
  }
  if (t === "rad-chunk") {
    if (e.from !== "url") throw new Error("RAD chunks must be loaded from a URL.");
    if (!s) throw new Error("RAD chunk request is missing its byte range.");
    return xr(e, s, n, c);
  }
  const h = e.from === "url" ? e.url : e.file.name;
  if (e.from === "file" && t === "ply") {
    c == null || c("reading-and-decoding");
    try {
      return await yn(e.file, {
        signal: n,
        maxSplats: l ? async (w) => Math.min(await l(w), Y) : Y,
        ...i ? { onProgress: i } : {}
      });
    } catch (w) {
      throw q(w) ? w : U(w, { phase: "decode", url: h });
    }
  }
  e.from === "url" && t === "ply" && pn.remotePly, n.throwIfAborted(), c == null || c("reading");
  const d = e.from === "url" ? await Dt(e.url, e.request, n, i) : await lt(e.file);
  n.throwIfAborted(), e.from === "file" && (i == null || i(e.file.size, e.file.size)), c == null || c("decoding");
  try {
    switch (t) {
      case "ply": {
        const w = ((u = Ne(d).element("vertex")) == null ? void 0 : u.count) ?? 0, y = l ? Math.min(await l(w), Y) : Y;
        return un(d, { maxSplats: y });
      }
      case "sog": {
        const w = await Sn(d, {
          signal: n,
          maxSplats: l ? async (y) => Math.min(await l(y), Y) : Y
        });
        return a ? rt(w, a) : w;
      }
      case "rad":
        return Jn(d);
      // \`ChunkLoader\` routes spz/splat/ksplat to the one-shot worker; reaching
      // this worker with one of them means the routing table lost an entry.
      default:
        throw new Error(\`The streaming worker does not decode \${t}.\`);
    }
  } catch (w) {
    throw q(w) ? w : U(w, { phase: "decode", url: h });
  }
}
function rt(e, t) {
  if (!e.sh) return e;
  const n = Xt(e.sh, e.count, t.packShBands, t.targetRange), { sh: r, ...s } = e;
  return { ...s, shPacked: n };
}
async function Rr(e, t, n, r) {
  var i;
  r == null || r("reading");
  const s = Pt(e.url), o = ((i = t.sh) == null ? void 0 : i.source) === "sidecar" ? t.sh : void 0, [a, f] = await Promise.all([
    Te(s, t.start, t.length, e.request, n),
    (o == null ? void 0 : o.url) === void 0 ? Promise.resolve(void 0) : (
      // shcoef.bin holds 64 bytes per splat against data.bin's 32, aligned
      // 2:1, so this chunk's SH is exactly its doubled byte range.
      Te(o.url, t.start * 2, t.length * 2, e.request, n)
    )
  ]);
  try {
    return n.throwIfAborted(), r == null || r("decoding"), await pr(a, t, f, n);
  } catch (c) {
    throw q(c) ? c : U(c, { phase: "decode", url: s });
  }
}
async function xr(e, t, n, r) {
  r == null || r("reading");
  const s = Pt(e.url);
  n.throwIfAborted();
  const o = t.start !== void 0 && t.length !== void 0 ? await Te(s, t.start, t.length, e.request, n) : await Dt(s, e.request, n);
  try {
    return n.throwIfAborted(), r == null || r("decoding"), await tr(o, t.shCodebook, t.shExtent, t.reorder ?? !0);
  } catch (a) {
    throw q(a) ? a : U(a, { phase: "decode", url: s });
  }
}
//# sourceMappingURL=load-worker-BSwTC9iK.js.map
`, x = typeof self < "u" && self.Blob && new Blob(["URL.revokeObjectURL(import.meta.url);", L], { type: "text/javascript;charset=utf-8" });
function T(r) {
  let e;
  try {
    if (e = x && (self.URL || self.webkitURL).createObjectURL(x), !e) throw "";
    const n = new Worker(e, {
      type: "module",
      name: r == null ? void 0 : r.name
    });
    return n.addEventListener("error", () => {
      (self.URL || self.webkitURL).revokeObjectURL(e);
    }), n;
  } catch {
    return new Worker(
      "data:text/javascript;charset=utf-8," + encodeURIComponent(L),
      {
        type: "module",
        name: r == null ? void 0 : r.name
      }
    );
  }
}
const M = /* @__PURE__ */ new WeakMap();
function $(r, e) {
  M.set(r, e);
}
function O(r) {
  return M.get(r) ?? null;
}
const N = "vlam-ply-experiment";
async function I(r) {
  var e, n;
  !((e = navigator.storage) != null && e.getDirectory) || !((n = navigator.locks) != null && n.request) || await navigator.locks.request(`vlam-ply-${r}`, { mode: "exclusive" }, async () => {
    const i = await (await navigator.storage.getDirectory()).getDirectoryHandle(N).catch((a) => {
      if (a instanceof DOMException && a.name === "NotFoundError") return null;
      throw a;
    });
    i && await i.removeEntry(r).catch((a) => {
      if (!(a instanceof DOMException && a.name === "NotFoundError")) throw a;
    });
  });
}
const q = /* @__PURE__ */ new Set(["spz", "splat", "ksplat"]);
class g {
  constructor(e, n = null) {
    h(this, "nextRequestId", 0);
    /** Outlives immediate abort settlement until worker acknowledgment/termination. */
    h(this, "ownedPlyFiles", /* @__PURE__ */ new Map());
    h(this, "pending", /* @__PURE__ */ new Map());
    h(this, "disposed", !1);
    /** Terminal worker failure; subsequent loads reject instead of hanging. */
    h(this, "workerFailure", null);
    this.worker = e, this.workerFailure = n, e !== null && (e.onmessage = (t) => {
      var i, a, s, f, l;
      try {
        t.data.type === "result" && this.ownedPlyFiles.delete(t.data.id);
        const o = this.pending.get(t.data.id);
        if (!o) return;
        if (t.data.type === "status") {
          (i = o.onStatus) == null || i.call(o, t.data.status);
          return;
        }
        if (t.data.type === "progress") {
          (a = o.onProgress) == null || a.call(o, t.data.loaded, t.data.total);
          return;
        }
        if (t.data.type === "budget") {
          const c = {
            type: "grant",
            id: t.data.id,
            maxSplats: ((s = o.onBudget) == null ? void 0 : s.call(o, t.data.count)) ?? R
          };
          (f = this.worker) == null || f.postMessage(c);
          return;
        }
        this.pending.delete(t.data.id), (l = o.removeAbortListener) == null || l.call(o), t.data.ok ? (t.data.metrics && $(t.data.data, t.data.metrics), o.resolve(t.data.data)) : t.data.cancelled ? o.reject(d("Chunk load was cancelled.")) : o.reject(F(t.data.error));
      } catch (o) {
        this.fail(o);
      }
    }, e.onerror = (t) => this.fail(t), e.onmessageerror = (t) => this.fail(t));
  }
  /** Posts one load to this worker and tracks its pending promise. */
  request(e, n, t, i, a) {
    var o;
    if (this.disposed) return Promise.reject(d("ChunkLoader has been disposed."));
    if (n != null && n.aborted) return Promise.reject(d("Chunk load was cancelled."));
    if (this.workerFailure) return Promise.reject(this.workerFailure);
    const s = this.nextRequestId++, f = new Promise((c, u) => {
      this.pending.set(s, { resolve: c, reject: u, onProgress: t, onStatus: i, onBudget: a });
    });
    if (n) {
      const c = () => {
        const w = this.pending.get(s);
        if (!w) return;
        this.pending.delete(s);
        const A = { type: "cancel", id: s };
        if (!this.disposed && this.worker)
          try {
            this.worker.postMessage(A);
          } catch (p) {
            this.fail(p);
          }
        w.reject(d("Chunk load was cancelled."));
      };
      n.addEventListener("abort", c, { once: !0 });
      const u = this.pending.get(s);
      u && (u.removeAbortListener = () => n.removeEventListener("abort", c));
    }
    const l = { ...e, id: s };
    try {
      (o = this.worker) == null || o.postMessage(l);
    } catch (c) {
      this.fail(c);
    }
    return f;
  }
  /** Terminates this worker and rejects its in-flight requests. */
  dispose() {
    var e;
    this.disposed || (this.disposed = !0, (e = this.worker) == null || e.terminate(), this.cleanupOwnedPlyFiles(), this.rejectAll(d("ChunkLoader has been disposed.")));
  }
  cleanupOwnedPlyFiles() {
    const e = [...this.ownedPlyFiles.values()];
    this.ownedPlyFiles.clear();
    for (const n of e) I(n).catch(() => {
    });
  }
  rejectAll(e) {
    var n;
    for (const t of this.pending.values())
      (n = t.removeAbortListener) == null || n.call(t), t.reject(e);
    this.pending.clear();
  }
  /** Moves this client to its one-way terminal failure state. */
  fail(e) {
    if (this.workerFailure) return;
    const n = e && typeof e == "object" && "message" in e && typeof e.message == "string" || e instanceof Error ? e.message : "", t = new E(
      n ? `Chunk loading worker failed. ${n}` : "Chunk loading worker failed.",
      { phase: "worker", url: "", retryable: !1, cause: e }
    );
    this.workerFailure = t, this.worker && (this.worker.onmessage = null, this.worker.onerror = null, this.worker.onmessageerror = null, this.worker.terminate()), this.cleanupOwnedPlyFiles(), this.rejectAll(t);
  }
}
class X {
  constructor() {
    h(this, "streaming");
    /** The in-flight construction; `null` until a one-shot format is requested. */
    h(this, "oneShot", null);
    /** The constructed one-shot client, so `dispose` does not have to await. */
    h(this, "oneShotClient", null);
    h(this, "waitingForWorker", /* @__PURE__ */ new Set());
    h(this, "disposed", !1);
    try {
      this.streaming = new g(new T());
    } catch (e) {
      this.streaming = new g(
        null,
        new E("Chunk loading worker could not be constructed.", {
          phase: "worker",
          url: "",
          retryable: !1,
          cause: e
        })
      );
    }
  }
  /**
   * Fetches and decodes one scene file or chunk directory.
   *
   * @param url - Scene URL, absolute or relative to the page.
   * @param options.kind - 'file' (default) selects a parser by extension;
   * 'directory' decodes an unbundled SOG chunk directory.
   * @param options.format - Explicit parser; `lcc-bin` additionally needs
   * `options.lcc` to say which byte range of the file to fetch.
   * @param options.signal - Abort signal for cancellation; the returned
   * promise then rejects with a `DOMException` named `AbortError`.
   * @param options.lcc - Byte-range plumbing for `lcc-bin`. This path exists
   * for {@link StreamedSplatMesh} and is **not** part of the stable surface;
   * the type is nameable as `LccChunkParams` on `@voluma/vlam/formats/lcc`.
   * @param options.rad - Byte-range plumbing for `rad-chunk`, on the same
   * footing; the type is `RadChunkRangeRequest` on `@voluma/vlam/formats/rad`.
   * @throws Rejects only with {@link SplatLoadError} (resolve, fetch, decode or
   * worker failures - `error.phase` says which; a worker that cannot start at
   * all, e.g. under a CSP that blocks `blob:` workers, reports
   * `phase: 'worker'`) or an `Error` named `AbortError` (cancellation or
   * {@link dispose}).
   */
  // `async` so a URL or format that will not resolve rejects the returned
  // promise rather than throwing synchronously into the caller.
  async load(e, n = {}) {
    const t = n.kind ?? "file", i = P(e, n.baseUrl).href, a = Y(i, t, n.format ?? "auto"), f = t === "file" && a !== "lcc-bin" && a !== "rad-chunk" ? n.sceneBudget : void 0;
    return this.budgeted(
      f,
      i,
      i,
      a,
      (l) => this.request(
        {
          from: "url",
          url: i,
          kind: t,
          ...n.request ? { request: n.request } : {}
        },
        a,
        n.signal,
        n.lcc,
        n.rad,
        n.files,
        n.sog,
        n.onProgress,
        n.onStatus,
        l
      )
    );
  }
  /**
   * Decodes a local file (from a file input or a drop) in the worker - the
   * bytes are read worker-side, so a multi-million-splat decode still never
   * blocks the main thread.
   *
   * Only self-contained files are supported: `.ply`, `.spz`, `.splat`,
   * `.ksplat` and bundled `.sog`. An unbundled SOG directory needs sibling
   * fetches and so requires {@link load} with `kind: 'directory'`.
   *
   * @param file - The file; its name selects the parser unless `format` is given.
   * @throws Rejects only with {@link SplatLoadError} (unknown extension, read
   * or decode failures) or an `Error` named `AbortError` (cancellation or
   * {@link dispose}).
   */
  // `async` so an unknown extension rejects the returned promise rather than
  // throwing synchronously into the caller.
  async loadFile(e, n = {}) {
    const t = n.format ?? "auto", i = t === "auto" ? v(U(e.name), e.name) : t;
    return this.budgeted(
      n.sceneBudget,
      e,
      e.name,
      i,
      (a) => this.request(
        { from: "file", file: e },
        i,
        n.signal,
        void 0,
        void 0,
        void 0,
        void 0,
        n.onProgress,
        n.onStatus,
        a
      )
    );
  }
  /**
   * Runs one load, holding a share of `budget` from the moment the worker
   * knows the decoded count until the data is returned (committed) or the
   * load fails (released).
   */
  async budgeted(e, n, t, i, a) {
    let s;
    const f = e ? (u) => (s == null || s.release(), s = e.reserve(u, n), s.maxSplats) : void 0;
    let l;
    try {
      l = await a(f);
    } catch (u) {
      throw s == null || s.release(), u;
    }
    if (s && s.maxSplats === 0 && l.count === 0)
      throw s.release(), new E(
        `${t} cannot be loaded: the scene budget of ${e == null ? void 0 : e.total.toLocaleString("en-US")} splats is taken by scenes that cannot shrink. Dispose a mesh or raise the budget.`,
        { phase: "decode", url: typeof n == "string" ? n : "", retryable: !1 }
      );
    const o = G(l, i), c = s ? s.commit(o) : o;
    return z(c, t, e), c;
  }
  /** Routes one load to the worker that owns its format. */
  request(e, n, t, i, a, s, f, l, o, c) {
    if (this.disposed) return Promise.reject(d("ChunkLoader has been disposed."));
    if (t != null && t.aborted) return Promise.reject(d("Chunk load was cancelled."));
    const u = {
      type: "load",
      source: e,
      format: n,
      ...i ? { lcc: i } : {},
      ...a ? { rad: a } : {},
      ...f ? { sog: f } : {},
      ...s ? { files: s } : {},
      ...l ? { progress: !0 } : {},
      ...o ? { status: !0 } : {},
      ...c ? { budgeted: !0 } : {}
    };
    if (o == null || o("initializing"), t != null && t.aborted || this.disposed)
      return Promise.reject(d("Chunk load was cancelled."));
    const w = this.clientFor(n);
    return w instanceof Promise ? new Promise((A, p) => {
      let y = !0;
      const k = () => {
        y = !1, t == null || t.removeEventListener("abort", b), this.waitingForWorker.delete(b);
      }, b = () => {
        y && (k(), p(
          d(
            this.disposed ? "ChunkLoader has been disposed." : "Chunk load was cancelled."
          )
        ));
      };
      this.waitingForWorker.add(b), t == null || t.addEventListener("abort", b, { once: !0 }), w.then(
        (m) => {
          y && (k(), m.request(u, t, l, o, c).then(A, p));
        },
        (m) => {
          y && (k(), p(m instanceof Error ? m : new Error(String(m))));
        }
      );
    }) : w.request(u, t, l, o, c);
  }
  /**
   * The worker for `format`, constructing the one-shot worker on first need.
   *
   * The in-flight promise is cached, not just the resolved client, so two
   * concurrent `.spz` loads share one worker instead of racing to build two.
   */
  clientFor(e) {
    return q.has(e) ? this.oneShotClient ? this.oneShotClient : (this.oneShot ?? (this.oneShot = import("./one-shot-worker-ByC0E9ga.js").then(({ default: n }) => {
      const t = new g(new n());
      return this.oneShotClient = t, this.disposed && t.dispose(), t;
    }).catch(
      (n) => new g(
        null,
        new E("One-shot loading worker could not be constructed.", {
          phase: "worker",
          url: "",
          retryable: !1,
          cause: n
        })
      )
    )), this.oneShot) : this.streaming;
  }
  /** Terminates both workers and rejects all in-flight requests. */
  dispose() {
    var e;
    if (!this.disposed) {
      this.disposed = !0;
      for (const n of this.waitingForWorker) n();
      this.streaming.dispose(), (e = this.oneShotClient) == null || e.dispose();
    }
  }
}
const B = ["ply", "spz", "splat", "ksplat", "sog", "rad"];
function z(r, e, n) {
  if (r.sourceCount === void 0) return;
  const t = (i) => i.toLocaleString("en-US");
  if (n && r.sourceCount <= R) {
    _(
      `${e} holds ${t(r.sourceCount)} splats; showing the ${t(r.count)} most visible to fit the scene budget of ${t(n.total)}.`
    );
    return;
  }
  _(
    `${e} holds ${t(r.sourceCount)} splats, above the drawable maximum; showing the ${t(r.count)} most visible` + (n ? ` to fit the scene budget of ${t(n.total)}` : "") + ". Convert it to Streamed SOG to keep every splat."
  );
}
function G(r, e) {
  if (!B.includes(e)) return r;
  const n = { ...r, format: e }, t = O(r);
  return t && $(n, t), n;
}
function Y(r, e, n) {
  return n === "lcc-bin" || n === "rad-chunk" ? n : e === "directory" ? "sog" : n !== "auto" ? n : v(D(new URL(r)), r);
}
export {
  X as C
};
//# sourceMappingURL=chunk-loader-CFAzvNWt.js.map
