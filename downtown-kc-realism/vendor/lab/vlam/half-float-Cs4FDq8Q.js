function N(r) {
  const o = r & 32768 ? -1 : 1, t = r >>> 10 & 31, n = r & 1023;
  return t === 0 ? o * 2 ** -14 * (n / 1024) : t === 31 ? n === 0 ? o * (1 / 0) : Number.NaN : o * 2 ** (t - 15) * (1 + n / 1024);
}
function c(r) {
  if (Number.isNaN(r)) return 32256;
  if (!Number.isFinite(r)) return r > 0 ? 31744 : 64512;
  s[0] = r;
  const o = a[0], t = o >>> 16 & 32768;
  let n = o >>> 23 & 255, e = o & 8388607;
  if (n < 113) {
    if (n < 103) return t;
    e |= 8388608;
    const f = 113 - n, u = (e >>> f + 13) + (e >>> f + 12 & 1);
    return t | u;
  }
  if (n > 142) return t | 31743;
  const i = e + 4095 + (e >>> 13 & 1);
  return i & 8388608 ? (n += 1, n > 142 ? t | 31743 : t | n - 112 << 10) : t | n - 112 << 10 | i >>> 13;
}
function l(r, o, t = 0, n = r.length - t, e = 0) {
  for (let i = 0; i < n; i++)
    o[e + i] = c(r[t + i]);
}
const s = new Float32Array(1), a = new Uint32Array(s.buffer);
export {
  l as e,
  N as h
};
//# sourceMappingURL=half-float-Cs4FDq8Q.js.map
