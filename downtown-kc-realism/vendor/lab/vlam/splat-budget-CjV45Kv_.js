import { s as N } from "./sh-pack-CfgtY9E7.js";
const y = 2048, O = 65536, l = 1 << 22, g = 256, U = 256 * 8, _ = 16, X = _ * (256 / 32), W = {
  // Both measured: 600k held 45-50 fps where 750k managed 31-39. The default
  // now accepts the sharper 750k trade on current phones. Keep the ceiling and
  // memory-less default aligned: an Android flagship reporting 8 GiB has no
  // more fill rate for wide discs than an iPhone that reports nothing.
  lcc: { ceiling: 75e4, withoutMemorySignal: 75e4 },
  // Today's numbers, unchanged. `sandwijck` on iPhone had visible headroom
  // (52-57 fps while losing centre detail). Galaxy S24 Ultra SD at ~827k was still
  // streaming (164k holes); do not raise this ceiling from that capture.
  sampled: { ceiling: 1e6, withoutMemorySignal: 75e4 }
}, C = {
  lcc: 1e6,
  sampled: 2e6
};
function L(t) {
  if ((t == null ? void 0 : t.isFallbackAdapter) === !0) return "fallback";
  const e = ((t == null ? void 0 : t.vendor) ?? "").toLowerCase(), a = ((t == null ? void 0 : t.architecture) ?? "").toLowerCase(), s = ((t == null ? void 0 : t.device) ?? "").toLowerCase(), c = ((t == null ? void 0 : t.description) ?? "").toLowerCase(), n = `${e} ${a} ${s} ${c}`;
  if (e === "apple" || n.includes("apple")) return "integrated";
  if (e === "intel" || a.startsWith("gen-") || /iris|uhd|xe-lp|xe-hpg|alderlake|tigerlake|meteorlake|arrowlake/.test(n))
    return /\barc\b|dg2|battlemage|xe2-hpg/.test(n) && !/iris|uhd|xe-lp/.test(n) ? "discrete" : "integrated";
  if (e === "amd" || e.includes("amd")) {
    if (/igpu|vega-igpu|gfx1\d-igpu|radeon\s*graphics(?!\s*pro)/.test(n))
      return "integrated";
    if (/radeon\s*rx|radeon\s*pro|navi|rdna/.test(n)) return "discrete";
  }
  return "discrete";
}
function p() {
  const t = typeof navigator < "u" ? navigator : void 0, e = t == null ? void 0 : t.gpu;
  return e || null;
}
function E(t) {
  return [
    (t == null ? void 0 : t.vendor) ?? "",
    (t == null ? void 0 : t.architecture) ?? "",
    (t == null ? void 0 : t.device) ?? "",
    (t == null ? void 0 : t.description) ?? ""
  ].join("\0");
}
async function j(t = typeof navigator < "u" ? p() : null) {
  if (!t) return;
  let e, a;
  try {
    const u = await Promise.all([
      t.requestAdapter({ powerPreference: "low-power" }),
      t.requestAdapter({ powerPreference: "high-performance" })
    ]);
    e = u[0] ?? null, a = u[1] ?? null;
  } catch {
    return;
  }
  if (!e && !a) return;
  const s = e == null ? void 0 : e.info, c = a == null ? void 0 : a.info;
  if (s != null && s.isFallbackAdapter || c != null && c.isFallbackAdapter) return "fallback";
  const n = E(s), i = E(c);
  return e != null && a != null && n.length > 3 && i.length > 3 && n !== i ? "discrete" : L(c ?? s);
}
function w(t = h()) {
  return (t == null ? void 0 : t.isMobile) === !0 || (t == null ? void 0 : t.gpuClass) === "integrated" || (t == null ? void 0 : t.gpuClass) === "fallback";
}
function q(t) {
  if (t.pageTable) return 2;
  if (!t.stagedSwaps) return 1.4;
  const e = t.profile;
  return (e == null ? void 0 : e.gpuClass) === "discrete" && e.isMobile !== !0 && e.isHeadset !== !0 ? 1.75 : 1.5;
}
function S(t) {
  return t === "rad" || t === "lcc" || t === "lcc2" ? "lcc" : "sampled";
}
const A = 6e5, K = 5e5, b = 4e5;
function h() {
  var r;
  if (typeof navigator > "u") return;
  const t = navigator, e = /iPhone|iPad|iPod/.test(t.userAgent) || t.platform === "MacIntel" && t.maxTouchPoints > 1, a = e || /Android/i.test(t.userAgent) || t.maxTouchPoints > 0 && typeof matchMedia == "function" && matchMedia("(pointer: coarse)").matches, s = /OculusBrowser|Quest|Pico(?: Neo)?[ /]|Wolvic|VRBrowser|Vive|XRBrowser/i.test(
    t.userAgent
  ), c = (a || s) && t.deviceMemory !== void 0 && t.deviceMemory <= 4, n = ((r = t.userAgentData) == null ? void 0 : r.platform) ?? t.platform ?? "", i = !a && !s && (/mac/i.test(n) || /Macintosh/.test(t.userAgent));
  return {
    ...t.deviceMemory === void 0 ? {} : { deviceMemoryGb: t.deviceMemory },
    isIOS: e,
    isMobile: a || s,
    isMacDesktop: i,
    isHeadset: s,
    isLowPower: c,
    hasWebGpu: "gpu" in t
  };
}
function Q(t, e = h(), a = {}) {
  const s = a.cap;
  if (s !== void 0 && (!Number.isFinite(s) || s <= 0))
    throw new RangeError("Splat budget cap must be a positive finite number.");
  if (t !== void 0) {
    if (!Number.isFinite(t) || t <= 0)
      throw new RangeError("Splat budget must be a positive finite number.");
    return Math.floor(t);
  }
  const c = (M) => s === void 0 ? M : Math.min(M, Math.floor(s)), n = W[S(a.format)], i = S(a.format), r = [];
  e != null && e.isHeadset && r.push(A), e != null && e.isLowPower && r.push(K), e != null && e.isMobile && r.push(n.ceiling), e != null && e.isMobile && e.hasWebGpu === !1 && r.push(b), !(e != null && e.isMobile) && (e == null ? void 0 : e.gpuClass) === "integrated" && r.push(C[i]), !(e != null && e.isMobile) && (e == null ? void 0 : e.gpuClass) === "fallback" && r.push(b);
  const d = r.length === 0 ? 1 / 0 : Math.min(...r), u = e == null ? void 0 : e.deviceMemoryGb;
  if (u !== void 0) {
    if (!Number.isFinite(u) || u <= 0)
      throw new RangeError("Device memory must be a positive finite number.");
    const M = v(Math.round(u * 1e6), 5e5, 8e6);
    return c(Math.min(M, d));
  }
  return e != null && e.isMobile ? c(Math.min(n.withoutMemorySignal, d)) : (e == null ? void 0 : e.gpuClass) === "integrated" ? c(Math.min(C[i], d)) : (e == null ? void 0 : e.gpuClass) === "fallback" ? c(Math.min(b, d)) : c((e == null ? void 0 : e.isIOS) === !1 ? 8e6 : 1e6);
}
function Z(t) {
  if (!Number.isFinite(t) || t <= 0)
    throw new RangeError("Splat budget must be a positive finite number.");
  return Math.min(Math.floor(t), A);
}
const H = 8e6;
function z(t, e, a = h()) {
  return w(a) || !Number.isFinite(e) || e <= t || e > H ? t : Math.floor(e);
}
function J(t, e = {}) {
  if (!Number.isFinite(t) || t <= 0)
    throw new RangeError("Splat count must be a positive finite number.");
  const a = e.capacityFactor ?? 1.5;
  if (!Number.isFinite(a) || a < 1)
    throw new RangeError("Pool capacityFactor must be a finite number >= 1.");
  const s = e.floatTextures === "float16", n = Math.ceil(N(e.shBands ?? 0) / 4) * 16, i = s ? 8 : 16, r = s ? 8 : 16, d = i + 4 + r + 16 + n, u = s ? 16 : 0, M = e.includeCpuBacking === !1 ? 0 : 52 + n + 4 + 4 + 4 + 4 + u, o = Math.ceil(t * a / y) * y, m = e.sortStrategy ?? "counting", G = V(o), P = o * 12 + // draw index + source index + bucket value
  G * 4 + (l / g + l / g / g) * 4, R = Math.ceil(o / U), x = _ * R, B = o * 24 + // draw/source + keys A/B + values A/B
  (x + Math.ceil(x / g) + R * X) * 4, F = o * 44 + // center/source mirrors + five retained scratch arrays
  65536 * 4, k = o * 4, D = m === "counting" ? P : m === "worker" ? k : B, I = e.includeCpuBacking === !1 ? 0 : m === "worker" ? F : 0;
  return o * (d + M) + D + I;
}
function V(t) {
  const e = 2 ** Math.ceil(Math.log2(Math.max(1, t)));
  return Math.min(Math.max(e, O), l);
}
function Y(t = h()) {
  return w(t) ? 1.5 : 2;
}
function f(t = h()) {
  return w(t) ? void 0 : Math.SQRT2 * 2;
}
function tt(t = h()) {
  return t != null && t.isHeadset ? 0.8 : 1;
}
const et = 5;
function at(t) {
  const e = t.min ?? 1, a = Math.max(e, t.max), s = t.targetFrameMs ?? 18, c = t.pressureFrameMs ?? 22, n = Number.isFinite(t.frameMs) ? Math.max(0, t.frameMs) : s, i = v(t.current, e, a), r = t.warmupRemaining, d = r !== void 0 && Number.isFinite(r) && r > 0 ? Math.floor(r) : 0;
  if (d > 0)
    return { pixelRatio: i, emaMs: t.emaMs, warmupRemaining: d - 1 };
  if (t.emaMs !== void 0 && Number.isFinite(t.emaMs) && n > Math.max(t.emaMs * 4, c * 4))
    return { pixelRatio: i, emaMs: t.emaMs, warmupRemaining: 0 };
  const u = 0.15, o = (t.emaMs ?? s) * (1 - u) + n * u;
  let m = i;
  return o > c && m > e ? m = Math.max(e, T(m - 0.25)) : o < s * 0.95 && m < a && (m = Math.min(a, T(m + 0.25))), { pixelRatio: v(m, e, a), emaMs: o, warmupRemaining: 0 };
}
function T(t) {
  return Math.round(t * 4) / 4;
}
function st(t = h()) {
  const e = t === void 0 ? 1 : t.deviceMemoryGb ?? 4, a = 1024 * 1024;
  return Math.min(256 * a, Math.max(32 * a, e * 32 * a));
}
function v(t, e, a) {
  return Math.min(a, Math.max(e, t));
}
export {
  et as A,
  Y as a,
  f as b,
  L as c,
  h as d,
  J as e,
  tt as f,
  Z as g,
  at as h,
  w as i,
  st as j,
  z as l,
  j as p,
  Q as r,
  q as s
};
//# sourceMappingURL=splat-budget-CjV45Kv_.js.map
