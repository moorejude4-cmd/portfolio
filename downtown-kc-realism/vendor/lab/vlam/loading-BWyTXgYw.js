var c = Object.defineProperty;
var l = (e, r, a) => r in e ? c(e, r, { enumerable: !0, configurable: !0, writable: !0, value: a }) : e[r] = a;
var s = (e, r, a) => l(e, typeof r != "symbol" ? r + "" : r, a);
class n extends Error {
  constructor(a, t) {
    super(a, { cause: t.cause });
    s(this, "phase");
    s(this, "url");
    s(this, "status");
    s(this, "retryable");
    this.name = "SplatLoadError", this.phase = t.phase, this.url = t.url, this.status = t.status, this.retryable = t.retryable;
  }
}
function h(e, r) {
  var a;
  if (e instanceof URL) return new URL(e.href);
  try {
    const t = r ?? ((a = globalThis.location) == null ? void 0 : a.href);
    return t === void 0 ? new URL(e) : new URL(e, t);
  } catch (t) {
    throw new n(`Unable to resolve splat URL "${e}".`, {
      phase: "resolve",
      url: e,
      retryable: !1,
      cause: t
    });
  }
}
function E(e) {
  return u(e.pathname);
}
function u(e) {
  const r = e.toLowerCase(), a = r.lastIndexOf(".");
  return a < 0 ? "" : r.slice(a);
}
function i(e, r) {
  switch (e) {
    case ".ply":
      return "ply";
    case ".spz":
      return "spz";
    case ".splat":
      return "splat";
    case ".ksplat":
      return "ksplat";
    case ".sog":
      return "sog";
    case ".rad":
      return "rad";
    default:
      throw new n(`Unsupported splat file extension in ${r}.`, {
        phase: "resolve",
        url: r,
        retryable: !1
      });
  }
}
function b(e, r) {
  return {
    ...e != null && e.headers ? { headers: { ...e.headers } } : {},
    ...e != null && e.credentials ? { credentials: e.credentials } : {},
    ...e != null && e.mode ? { mode: e.mode } : {},
    ...e != null && e.cache ? { cache: e.cache } : {},
    ...r ? { signal: r } : {}
  };
}
function w(e) {
  if (typeof DOMException < "u") return new DOMException(e, "AbortError");
  const r = new Error(e);
  return r.name = "AbortError", r;
}
function o(e) {
  return e instanceof Error && e.name === "AbortError";
}
function m(e, r) {
  if (e instanceof n) return e;
  const a = e instanceof Error ? e.message : String(e);
  return new n(a, {
    ...r,
    retryable: f(r.status, r.phase),
    cause: e
  });
}
function y(e) {
  return new n(e.message, e);
}
function f(e, r) {
  return e !== void 0 ? e === 408 || e === 425 || e === 429 || e >= 500 : r === "fetch" || r === "manifest" || r === "worker";
}
export {
  n as S,
  m as a,
  u as b,
  E as c,
  w as d,
  y as e,
  o as i,
  h as r,
  i as s,
  b as t
};
//# sourceMappingURL=loading-BWyTXgYw.js.map
