function m(n, o, t) {
  const { count: r } = n, c = I(n.positions, o, 3, t), i = I(n.colors, o, 4, t), f = I(n.covariances, o, 6, t), s = n.sh ? { ...n.sh, labels: I(n.sh.labels, o, 1, t) } : void 0, e = n.shPacked ? {
    ...n.shPacked,
    packed: I(n.shPacked.packed, o, n.shPacked.packed.length / r, t)
  } : void 0, h = n.frontierParent ? I(n.frontierParent, o, 1, t) : void 0, { drawOrder: l, ...u } = n;
  return {
    ...u,
    count: t,
    positions: c,
    colors: i,
    covariances: f,
    ...s ? { sh: s } : {},
    ...e ? { shPacked: e } : {},
    ...h ? { frontierParent: h } : {},
    sourceCount: n.sourceCount ?? r
  };
}
function M(n, o) {
  const t = n.drawOrder, r = Math.max(0, Math.min(n.count, Math.floor(o)));
  if (!t || r >= n.count) return n;
  const c = new Uint32Array(n.count).fill(4294967295);
  for (let e = 0; e < r; e++) c[t[e]] = 0;
  const i = new Uint8Array(n.count);
  let f = 0;
  for (let e = 0; e < n.count; e++)
    c[e] === 0 && (i[e] = 1, c[e] = f++);
  const s = new Uint32Array(r);
  for (let e = 0; e < r; e++) s[e] = c[t[e]];
  return { ...m(n, i, r), drawOrder: s };
}
function P(n, o) {
  const t = n * o;
  return t > 0 && t < 1 / 0 ? Math.log2(t) : -1 / 0;
}
function b(n) {
  let o = 1 / 0, t = -1 / 0;
  for (let f = 0; f < n.length; f++) {
    const s = n[f];
    s !== -1 / 0 && (s < o && (o = s), s > t && (t = s));
  }
  const c = 65534 / (t > o ? t - o : 1), i = new Uint16Array(n.length);
  for (let f = 0; f < n.length; f++) {
    const s = n[f];
    i[f] = s === -1 / 0 ? 0 : 1 + Math.floor((s - o) * c);
  }
  return i;
}
function y(n, o) {
  const t = n.length, r = new Uint8Array(t);
  if (o <= 0) return r;
  const c = new Uint32Array(65536);
  for (let l = 0; l < t; l++) {
    const u = n[l];
    c[u] = c[u] + 1;
  }
  let i = 65535, f = 0;
  for (; i > 0 && f + c[i] < o; )
    f += c[i], i--;
  const s = c[i], e = o - f;
  let h = 0;
  for (let l = 0; l < t; l++) {
    const u = n[l];
    u > i ? r[l] = 1 : u === i && (Math.floor((h + 1) * e / s) > Math.floor(h * e / s) && (r[l] = 1), h++);
  }
  return r;
}
function I(n, o, t, r) {
  let c = 0;
  for (let i = 0; i < o.length; i++)
    if (o[i]) {
      if (c !== i) {
        const f = i * t, s = c * t;
        for (let e = 0; e < t; e++) n[s + e] = n[f + e];
      }
      c++;
    }
  return w(n, r * t);
}
function w(n, o) {
  const t = n.constructor, r = o * n.BYTES_PER_ELEMENT, c = n.buffer;
  return typeof c.transfer == "function" && n.byteOffset === 0 && n.byteLength === c.byteLength ? new t(c.transfer(r)) : new t(c.slice(n.byteOffset, n.byteOffset + r));
}
export {
  b as a,
  P as i,
  y as k,
  M as l
};
//# sourceMappingURL=limit-splat-count-C478oYZf.js.map
