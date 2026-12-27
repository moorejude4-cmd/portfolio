var S = Object.defineProperty;
var M = (i, e, r) => e in i ? S(i, e, { enumerable: !0, configurable: !0, writable: !0, value: r }) : i[e] = r;
var h = (i, e, r) => M(i, typeof e != "symbol" ? e + "" : e, r);
import { l as ne, a as ae } from "./load-splat-data-CI1Uiunx.js";
import { C as oe } from "./chunk-loader-CFAzvNWt.js";
import { d as E, r as m } from "./splat-budget-CjV45Kv_.js";
import { l as C } from "./splat-budget-link-lW-aH77A.js";
import { a as L } from "./splat-count-limits-0wLGHQ8a.js";
import { l as x } from "./limit-splat-count-C478oYZf.js";
import { w as B } from "./logging-BfPdd7NJ.js";
import { s as y, b as k, r as p, c as U, i as A, t as b } from "./loading-BWyTXgYw.js";
import { S as le } from "./loading-BWyTXgYw.js";
import { fetchSuffixBytes as D, MAX_ZIP_COMMENT_PLUS_EOCD as T, peekSogMeta as _ } from "./peek-sog-sh-BBuOkt3b.js";
import { c as F } from "./ply-header-B9WllbPg.js";
const P = 64 * 1024, R = 32, z = 1048576;
async function O(i, e = {}) {
  var r;
  try {
    if ((r = e.signal) == null || r.throwIfAborted(), typeof File < "u" && i instanceof File) {
      const o = g(
        e.format,
        () => y(k(i.name), i.name)
      );
      return await w(o, $(i), {
        size: async () => i.size,
        tail: async () => null
      });
    }
    const a = p(i, e.baseUrl), t = g(
      e.format,
      () => y(U(a), a.href)
    ), n = H(a.href, e.request, e.signal);
    return await w(t, n, {
      size: () => W(a.href, e.request, e.signal),
      tail: () => D(a.href, T, e.request, e.signal)
    });
  } catch (a) {
    if (A(a)) throw a;
    return;
  }
}
function g(i, e) {
  return i === void 0 || i === "auto" ? e() : i;
}
async function w(i, e, r) {
  var a;
  switch (i) {
    case "sog": {
      const t = await r.tail(), n = (t == null ? void 0 : t.size) ?? await r.size();
      if (n === null) return;
      const o = await _(
        (l, f) => e.readExact(l, f),
        n,
        t ?? void 0
      ), s = o == null ? void 0 : o.count;
      return d(s);
    }
    case "ply": {
      const t = await e.read(0, P), n = F(N(t));
      return d((a = n.element("vertex")) == null ? void 0 : a.count);
    }
    case "spz": {
      const t = await e.read(0, 16);
      if (t.byteLength < 12 || t[0] === 31 && t[1] === 139) return;
      const n = new DataView(t.buffer, t.byteOffset, t.byteLength);
      return n.getUint32(0, !0) !== I ? void 0 : d(n.getUint32(8, !0));
    }
    case "ksplat": {
      const t = await e.read(0, 20);
      if (t.byteLength < 20) return;
      const n = new DataView(t.buffer, t.byteOffset, t.byteLength);
      return d(n.getUint32(16, !0));
    }
    case "splat": {
      const t = await r.size();
      return t === null ? void 0 : d(Math.floor(t / R));
    }
    case "rad":
      return;
  }
}
const I = 1347635022;
function d(i) {
  return typeof i == "number" && Number.isSafeInteger(i) && i >= 0 ? i : void 0;
}
function N(i) {
  return i.byteOffset === 0 && i.byteLength === i.buffer.byteLength ? i.buffer : i.slice().buffer;
}
function $(i) {
  const e = async (r, a) => new Uint8Array(await i.slice(r, r + a).arrayBuffer());
  return {
    read: e,
    readExact: async (r, a) => {
      const t = await e(r, a);
      if (t.byteLength !== a) throw new Error("Truncated read.");
      return t;
    }
  };
}
function H(i, e, r) {
  const a = async (t, n) => {
    var s;
    if (n <= 0) return new Uint8Array(0);
    if (n > z) throw new Error("Peek range exceeds the peek size limit.");
    const o = await fetch(i, {
      ...b(e, r),
      headers: { ...(e == null ? void 0 : e.headers) ?? {}, Range: `bytes=${t}-${t + n - 1}` }
    });
    if (o.status !== 206)
      throw await ((s = o.body) == null ? void 0 : s.cancel().catch(() => {
      })), new Error(`Range ignored (HTTP ${o.status}).`);
    return new Uint8Array(await o.arrayBuffer());
  };
  return {
    read: a,
    readExact: async (t, n) => {
      const o = await a(t, n);
      if (o.byteLength !== n) throw new Error("Truncated range response.");
      return o;
    }
  };
}
async function W(i, e, r) {
  const a = await fetch(i, { ...b(e, r), method: "HEAD" });
  if (!a.ok) return null;
  const t = a.headers.get("content-encoding");
  if (t && t !== "identity") return null;
  const n = Number(a.headers.get("content-length"));
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
class ee {
  /**
   * @throws {RangeError} if `options.total` is not a positive finite number.
   */
  constructor(e = {}) {
    /** The ceiling, in splats; at most 2²⁴. */
    h(this, "total");
    h(this, "entries", /* @__PURE__ */ new Set());
    h(this, "byData", /* @__PURE__ */ new WeakMap());
    h(this, "plannedByUrl", /* @__PURE__ */ new Map());
    h(this, "plannedByFile", /* @__PURE__ */ new WeakMap());
    const { total: r } = e;
    if (r !== void 0 && (!Number.isFinite(r) || r <= 0))
      throw new RangeError("SplatSceneBudget: total must be a positive finite number.");
    const a = e.profile === void 0 ? E() : e.profile ?? void 0;
    let t;
    r === void 0 ? t = m(void 0, a) : a ? t = m(void 0, a, { cap: r }) : t = Math.floor(r), this.total = Math.max(1, Math.min(t, L));
  }
  /** Splats held by loaded scenes (decoded data or the meshes built from it). */
  get resident() {
    let e = 0;
    for (const r of this.entries) r.committed && (e += r.held);
    return e;
  }
  /** Splats not yet promised to any load, decoded or in flight. */
  get free() {
    let e = 0;
    for (const r of this.entries) e += r.held;
    return Math.max(0, this.total - e);
  }
  /**
   * Splits the budget across a batch of files in proportion to their sizes,
   * before any of them loads: each gets `⌊total × count / Σ count⌋`, never more
   * than its own count. Later loads of these inputs take their planned share
   * instead of whatever is free.
   *
   * The counts come from each file's header (a few small range requests per
   * URL). A file whose count cannot be read cheaply - a server without `Range`
   * support, a legacy gzip `.spz`, a whole-file `.rad` - is left out of the
   * split and takes what is free when it loads.
   *
   * @param inputs - The URLs (resolved against `options.baseUrl`) or local
   * files about to load. A URL must later be loaded by the same absolute URL.
   * @throws Rejects only with an `AbortError` when `options.signal` fires.
   */
  async plan(e, r = {}) {
    const a = await Promise.all(e.map((n) => O(n, r))), t = Y(
      a.map((n) => n ?? 0),
      this.total
    );
    e.forEach((n, o) => {
      if (a[o] === void 0) return;
      const s = t[o];
      typeof File < "u" && n instanceof File ? this.plannedByFile.set(n, s) : this.plannedByUrl.set(p(n, r.baseUrl).href, s);
    });
  }
  /**
   * Claims a share for a file about to be thinned. The loaders call this from
   * the load worker's request once the decoded count is known; a host does not
   * need to.
   *
   * A file gets what is free, and at least its proportional share of the
   * scene whenever the others can give that up: loaded meshes above their
   * shares shrink at once, and files still loading above theirs are thinned
   * when they commit. The budget can therefore be briefly over-committed
   * while several files decode at the same time, never once they are loaded.
   *
   * @param declared - The file's splat count, when known.
   * @param input - The absolute URL or the `File`, to find a planned share.
   */
  reserve(e, r) {
    const a = r === void 0 ? void 0 : typeof r == "string" ? this.plannedByUrl.get(r) : this.plannedByFile.get(r);
    let t = e === void 0 ? 1 / 0 : Math.max(0, Math.floor(e));
    a !== void 0 && (t = Math.min(t, a));
    let n = Math.min(t, this.free);
    if (e !== void 0 && t > n) {
      const l = { sourceCount: Math.floor(e) }, f = this.fairShares(l);
      this.shrinkLoaded(f);
      let c = 0;
      for (const u of this.entries)
        u.committed || (c += Math.max(0, u.held - (f.get(u) ?? 0)));
      const v = Math.min(t, f.get(l) ?? 0);
      n = Math.min(t, Math.max(this.free, Math.min(v, this.free + c)));
    }
    n = Math.max(0, n);
    const o = {
      sourceCount: e ?? n,
      held: n,
      committed: !1,
      tenant: null
    };
    this.entries.add(o);
    let s = !1;
    return {
      maxSplats: n,
      commit: (l) => {
        if (s) return l;
        s = !0, o.committed = !0, o.sourceCount = l.sourceCount ?? l.count, o.held = l.count;
        let f = l;
        if (this.overCommitted > 0) {
          const c = this.fairShares().get(o) ?? 0;
          l.count > c && l.drawOrder && (f = x(l, Math.max(c, l.count - this.overCommitted)), o.held = f.count), this.shrinkLoaded(this.fairShares());
        }
        return this.byData.set(f, o), C(f, {
          attach: (c) => {
            o.tenant = c, o.held = c.budgetedSplatCount, this.overCommitted > 0 && this.shrinkLoaded(this.fairShares());
          },
          detach: (c) => {
            o.tenant === c && this.entries.delete(o);
          }
        }), f;
      },
      release: () => {
        s || (s = !0, this.entries.delete(o));
      }
    };
  }
  /** Splats promised beyond the total (only while several files decode at once). */
  get overCommitted() {
    let e = 0;
    for (const r of this.entries) e += r.held;
    return Math.max(0, e - this.total);
  }
  /**
   * Each file's proportional share of the scene - `total × sourceCount / Σ`,
   * by its *original* count, so a file thinned before is not penalised twice -
   * never above its own count. `extra` is a newcomer not yet registered.
   */
  fairShares(e) {
    const r = [...this.entries];
    e && r.push(e);
    let a = 0;
    for (const n of r) a += n.sourceCount;
    const t = /* @__PURE__ */ new Map();
    for (const n of r)
      t.set(
        n,
        a <= this.total ? n.sourceCount : Math.min(n.sourceCount, Math.floor(this.total * n.sourceCount / a))
      );
    return t;
  }
  /**
   * Shrinks every loaded mesh holding more than its share to that share,
   * keeping its most visible splats. Runs once per added file, on the main
   * thread.
   */
  shrinkLoaded(e) {
    let r = 0, a = 0;
    for (const t of this.entries) {
      const n = t.tenant, o = e.get(t);
      if (!(n != null && n.budgetShrinkable) || o === void 0 || t.held <= o) continue;
      const s = n.shrinkToBudget(o);
      s >= t.held || (r += t.held - s, t.held = s, a++);
    }
    a > 0 && B(
      `Scene budget of ${this.total.toLocaleString("en-US")} splats re-balanced for a new file: ${a} loaded scene(s) gave up ${r.toLocaleString("en-US")} of their least visible splats.`
    );
  }
  /**
   * Returns the splats of loaded data that will not become a mesh. A no-op
   * for data already built into one (dispose the mesh instead).
   */
  discard(e) {
    const r = this.byData.get(e);
    !r || r.tenant || (this.entries.delete(r), this.byData.delete(e));
  }
}
function Y(i, e) {
  const r = i.reduce((a, t) => a + t, 0);
  return r <= e ? i.slice() : i.map((a) => Math.min(a, Math.floor(e * a / r)));
}
export {
  oe as ChunkLoader,
  le as SplatLoadError,
  ee as SplatSceneBudget,
  A as isAbortError,
  ne as loadSplatData,
  ae as loadSplatDataFile,
  O as peekSplatCount
};
//# sourceMappingURL=loaders.js.map
