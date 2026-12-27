const w = [2047, 1023, 2047];
function b(t) {
  return Number.isFinite(t) ? t : 0;
}
function C(t, n) {
  return Math.max(t, Math.abs(b(n)));
}
function k(t, n, o) {
  return Math.min(
    o,
    Math.max(0, Math.round((b(t) / n + 1) * 0.5 * o))
  );
}
function A(t) {
  return [0, 3, 8, 15][t] ?? 0;
}
function v(t) {
  return {
    min: [-t, -t, -t],
    max: [t, t, t]
  };
}
function U(t, n, o, c) {
  const a = c || 1;
  return (k(t, a, w[0]) | k(n, a, w[1]) << 11 | k(o, a, w[2]) << 21) >>> 0;
}
function R(t, n, o, c) {
  const a = A(o);
  let e = c ?? 0;
  if (c === void 0)
    for (const i of t) e = C(e, i);
  const r = v(e), u = new Uint32Array(n * a);
  for (let i = 0; i < u.length; i++) {
    const s = i * 3;
    u[i] = U(
      t[s],
      t[s + 1],
      t[s + 2],
      e
    );
  }
  return { bands: o, packed: u, range: r };
}
function q(t, n, o, c) {
  const a = A(o), e = A(t.bands), r = t.paletteWidth, u = Math.min(a, e), i = /* @__PURE__ */ new Map();
  let s = 0;
  for (let l = 0; l < n; l++) {
    const f = t.labels[l];
    if (i.has(f)) continue;
    const h = f % 64 * e, x = Math.floor(f / 64);
    if (h + e > r || (x * r + h + e) * 4 > t.palette.length)
      throw new Error(`packPaletteSh: splat ${l} has SH label ${f} outside the palette.`);
    i.set(f, new Uint32Array(a));
    for (let m = 0; m < u; m++) {
      const d = (x * r + h + m) * 4;
      for (let g = 0; g < 3; g++)
        s = C(s, t.palette[d + g]);
    }
  }
  const p = v(s), S = U(0, 0, 0, s);
  for (const [l, f] of i) {
    f.fill(S);
    const h = l % 64 * e, x = Math.floor(l / 64);
    for (let m = 0; m < u; m++) {
      const d = (x * r + h + m) * 4;
      f[m] = U(
        t.palette[d],
        t.palette[d + 1],
        t.palette[d + 2],
        s
      );
    }
  }
  const M = new Uint32Array(n * a);
  for (let l = 0; l < n; l++)
    M.set(i.get(t.labels[l]), l * a);
  return { bands: o, packed: M, range: c ?? p };
}
function E(t) {
  const n = (o, c, a) => {
    if (c === o) return 0;
    const e = (0 - o) / (c - o);
    return Math.max(0, Math.min(a, Math.round(e * a)));
  };
  return (n(t.min[0], t.max[0], 2047) | n(t.min[1], t.max[1], 1023) << 11 | n(t.min[2], t.max[2], 2047) << 21) >>> 0;
}
function W(t, n) {
  return t.min[0] === n.min[0] && t.min[1] === n.min[1] && t.min[2] === n.min[2] && t.max[0] === n.max[0] && t.max[1] === n.max[1] && t.max[2] === n.max[2];
}
function F(t, n, o) {
  return t + (n - t) * o;
}
function y(t, n, o) {
  const c = [t & 2047, t >>> 11 & 1023, t >>> 21 & 2047];
  let a = 0, e = 0;
  for (let r = 0; r < 3; r++) {
    const u = w[r], i = F(
      n.min[r],
      n.max[r],
      c[r] / u
    ), s = o.min[r], p = o.max[r], S = p === s ? 0 : (i - s) / (p - s), M = Math.max(0, Math.min(u, Math.round(S * u)));
    a |= M << e, e += r === 0 ? 11 : 10;
  }
  return a >>> 0;
}
function z(t, n) {
  const o = new Uint32Array(2048), c = new Uint32Array(1024), a = new Uint32Array(2048);
  for (let e = 0; e < o.length; e++)
    o[e] = y(e, t, n) & 2047, a[e] = y(e << 21, t, n) & 4292870144;
  for (let e = 0; e < c.length; e++)
    c[e] = y(e << 11, t, n) & 2095104;
  return [o, c, a];
}
export {
  v as a,
  U as b,
  W as c,
  z as d,
  q as e,
  C as g,
  E as n,
  R as p,
  y as r,
  A as s
};
//# sourceMappingURL=sh-pack-CfgtY9E7.js.map
