const z = 0.28209479177387814;
function A(c, s, H, L, M, _, b, j, k) {
  const h = Math.hypot(_, b, j, k) || 1, m = _ / h, t = b / h, n = j / h, o = k / h, r = (1 - 2 * (n * n + o * o)) * H, p = 2 * (t * n - m * o) * L, w = 2 * (t * o + m * n) * M, C = 2 * (t * n + m * o) * H, S = (1 - 2 * (t * t + o * o)) * L, f = 2 * (n * o - m * t) * M, g = 2 * (t * o - m * n) * H, v = 2 * (n * o + m * t) * L, y = (1 - 2 * (t * t + n * n)) * M;
  c[s * 6 + 0] = r * r + p * p + w * w, c[s * 6 + 1] = r * C + p * S + w * f, c[s * 6 + 2] = r * g + p * v + w * y, c[s * 6 + 3] = C * C + S * S + f * f, c[s * 6 + 4] = C * g + S * v + f * y, c[s * 6 + 5] = g * g + v * v + y * y;
}
export {
  z as S,
  A as w
};
//# sourceMappingURL=splat-data-BZM5dhhx.js.map
