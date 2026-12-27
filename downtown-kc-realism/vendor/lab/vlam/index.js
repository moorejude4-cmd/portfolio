var E = Object.defineProperty;
var G = (u, r, e) => r in u ? E(u, r, { enumerable: !0, configurable: !0, writable: !0, value: e }) : u[r] = e;
var f = (u, r, e) => G(u, typeof r != "symbol" ? r + "" : r, e);
import { S as _, y as W, U as F, w as P, r as w } from "./splat-mesh-CcZo5KNM.js";
import { D as Z, a as J, W as K, b as ee, c as te, d as re, s as se, e as ne, x as oe } from "./splat-mesh-CcZo5KNM.js";
import { x as ae, y as ce, z as ue, A as le, B as pe, C as he, D as de, E as fe, F as me, G as ge } from "./compute-sorter-BFpkgxQh.js";
import * as h from "../../three.webgpu.js";
import { WebGPURenderer as D } from "../../three.webgpu.js";
import { uniformArray as T } from "../../three.tsl.js";
import { A as ye, c as be, d as xe, e as we, i as Me, p as Ae, a as ve, b as Ee, f as Ge, r as _e, g as We, s as Fe, h as Pe } from "./splat-budget-CjV45Kv_.js";
import { w as x } from "./logging-BfPdd7NJ.js";
import { s as Te } from "./logging-BfPdd7NJ.js";
import { w as Re } from "./splat-data-BZM5dhhx.js";
import { a as Ie } from "./splat-count-limits-0wLGHQ8a.js";
import { M as qe, r as Le } from "./splat-mesh-types-B3H-WN0T.js";
const A = 256, y = "sourceId";
class B {
  constructor(r = A) {
    /** `4 · MAX_MERGED_SPLAT_SOURCES` vec4 columns; the TSL node both consumers index. */
    f(this, "node");
    /** CPU mirror of the same column-major matrices, for the WebGL2 sorter. */
    f(this, "matrices");
    f(this, "columns");
    this.matrices = new Float32Array(16 * r), this.columns = Array.from({ length: 4 * r }, (e, t) => {
      const s = t % 4;
      return new h.Vector4(
        s === 0 ? 1 : 0,
        s === 1 ? 1 : 0,
        s === 2 ? 1 : 0,
        s === 3 ? 1 : 0
      );
    });
    for (let e = 0; e < r; e++) {
      const t = e * 16;
      this.matrices[t] = 1, this.matrices[t + 5] = 1, this.matrices[t + 10] = 1, this.matrices[t + 15] = 1;
    }
    this.node = T(this.columns, "vec4");
  }
  /** Writes source `id`'s world matrix (column-major columns copied verbatim). */
  set(r, e) {
    const t = e.elements, s = r * 4;
    for (let n = 0; n < 4; n++)
      this.columns[s + n].set(
        t[n * 4 + 0],
        t[n * 4 + 1],
        t[n * 4 + 2],
        t[n * 4 + 3]
      ), this.matrices[r * 16 + n * 4 + 0] = t[n * 4 + 0], this.matrices[r * 16 + n * 4 + 1] = t[n * 4 + 1], this.matrices[r * 16 + n * 4 + 2] = t[n * 4 + 2], this.matrices[r * 16 + n * 4 + 3] = t[n * 4 + 3];
  }
}
function R(u, r) {
  r.makeEmpty();
  const e = new h.Vector3(), t = new h.Sphere();
  for (const s of u)
    e.copy(s.center).applyMatrix4(s.matrix), t.set(e, s.radius * C(s.matrix)), r.union(t);
  return r;
}
function C(u) {
  const r = u.elements, e = r[0], t = r[1], s = r[2], n = r[4], i = r[5], o = r[6], a = r[8], c = r[9], l = r[10], d = e * e + t * t + s * s, m = n * n + i * i + o * o, p = a * a + c * c + l * l, g = e * n + t * i + s * o, S = e * a + t * c + s * l, b = n * a + i * c + o * l;
  return Math.sqrt(
    Math.max(
      d + Math.abs(g) + Math.abs(S),
      m + Math.abs(g) + Math.abs(b),
      p + Math.abs(S) + Math.abs(b)
    )
  );
}
class X extends _ {
  constructor(e) {
    const t = e.maxSources ?? A;
    super({ capacity: e.capacity }, e);
    f(this, "matrices");
    f(this, "maxSources");
    /** Indexed by source id; holes are left by {@link removeSource}. */
    f(this, "sources", []);
    f(this, "nextId", 0);
    this.matrices = new B(t), this.maxSources = t, this.defineChannel(y, { type: "float" });
    const s = this.channelTexture(y);
    if (!s) throw new Error("MergedSplatMesh: sourceId channel texture missing.");
    this.perSourceSort = {
      sourceIdTexture: s,
      columns: this.matrices.node,
      sourceIds: this.channelBacking(y),
      matrices: this.matrices.matrices
    }, this.rebuildGraph();
  }
  /** Number of live sources. */
  get sourceCount() {
    let e = 0;
    for (const t of this.sources) t && e++;
    return e;
  }
  /**
   * Adds a cloud at a world placement and returns its id (for
   * {@link setSourceTransform} / {@link removeSource}). The data is copied into
   * the shared pool in its own local frame; the placement is applied live in
   * the shader.
   *
   * @throws if the pool cannot fit the cloud, or the source limit is reached.
   */
  addSource(e, t = new h.Matrix4(), s = {}) {
    const n = this.nextId;
    if (n >= this.maxSources)
      throw new Error(`MergedSplatMesh: source limit reached (${this.maxSources}).`);
    const i = this.appendRange(e);
    this.nextId++;
    const o = new Float32Array(e.count);
    o.fill(n), this.writeChannel(i, y, o);
    const c = (s.orientation ?? "y-up") === "y-up" ? W(e.format) : null, l = new h.Box3().setFromArray(e.positions), d = l.getBoundingSphere(new h.Sphere()), m = {
      range: i,
      count: e.count,
      correction: c,
      placement: t.clone(),
      box: l,
      center: d.center,
      radius: d.radius,
      matrix: new h.Matrix4()
    };
    return this.sources[n] = m, this.applyPlacement(m), n;
  }
  /**
   * Re-places a source. Cheap by design: only the shared matrix uniform and the
   * sort bound change, so it is safe to call every frame while dragging.
   *
   * Bad-id semantics across the triad: this method **throws** (a write to a
   * dead source is a caller bug that would otherwise vanish silently),
   * {@link getSourceTransform} returns `undefined` (querying is how you ask
   * whether a source is live), and {@link removeSource} returns `false`
   * (removal is idempotent).
   *
   * @throws if `id` is not a live source.
   */
  setSourceTransform(e, t) {
    const s = this.sources[e];
    if (!s) throw new Error(`MergedSplatMesh: no live source ${e}.`);
    s.placement.copy(t), this.applyPlacement(s);
  }
  /**
   * The current world matrix of a source (a copy), or `undefined` if `id` is
   * not a live source - see {@link setSourceTransform} for the bad-id triad.
   */
  getSourceTransform(e) {
    var t;
    return (t = this.sources[e]) == null ? void 0 : t.matrix.clone();
  }
  /**
   * Removes a source and frees its pool range. The id is not reused (later ids
   * keep their matrix slots), so long-lived churn should prefer reusing a scene
   * over unbounded add/remove.
   *
   * @returns `true` when a live source was removed, `false` when `id` was not
   * live (idempotent - see {@link setSourceTransform} for the bad-id triad).
   */
  removeSource(e) {
    const t = this.sources[e];
    return t ? (this.removeRange(t.range), this.sources[e] = void 0, this.invalidateSort(), !0) : !1;
  }
  /** Releases per-source CPU query caches alongside the base mesh resources. */
  dispose() {
    if (!this.disposed) {
      for (const e of this.sources)
        e && (e.grid = void 0, e.gridStart = void 0);
      super.dispose();
    }
  }
  /** Nearest undisplaced center, ranked after source placement and the outer world transform. */
  queryNearest(e, t) {
    if (!(t >= 0)) return null;
    let s = null, n = 1 / 0;
    return this.visitQueryCenters(e, t, (i) => {
      const o = i.distanceToSquared(e);
      o <= t * t && o < n && (n = o, s = i.clone());
    }), s ? { point: s, distance: Math.sqrt(n) } : null;
  }
  /** Highest placed center beneath a world point, with world-Y drop and horizontal tolerance. */
  queryHeight(e, t, s = t / 2) {
    if (!(t >= 0) || !(s >= 0)) return null;
    let n = null, i = -1 / 0;
    return this.visitQueryCenters(e, t + s, (o) => {
      const a = e.y - o.y, c = o.x - e.x, l = o.z - e.z;
      a >= 0 && a <= t && c * c + l * l <= s * s && o.y > i && (i = o.y, n = o.clone());
    }), n ? { point: n, drop: e.y - i } : null;
  }
  /** First placed center inside the world-space ray cone; retains a linear scan. */
  queryRay(e, t = 0.025, s = 0.05) {
    if (!(t >= 0) || !(s >= 0) || e.direction.lengthSq() === 0)
      return null;
    const n = e.direction.clone().normalize(), i = new h.Vector3();
    let o = null, a = 1 / 0;
    return this.visitQueryCenters(null, 0, (c) => {
      i.subVectors(c, e.origin);
      const l = i.dot(n);
      if (l < 0 || l >= a) return;
      i.addScaledVector(n, -l);
      const d = Math.max(s, l * t);
      i.lengthSq() <= d * d && (a = l, o = c.clone());
    }), o ? { point: o, distance: a } : null;
  }
  visitQueryCenters(e, t, s) {
    if (this.disposed) return;
    this.updateWorldMatrix(!0, !1);
    const n = new h.Matrix4(), i = new h.Matrix4(), o = new h.Vector3(), a = new h.Vector3();
    for (const c of this.sources) {
      if (!c) continue;
      const { start: l, backing: d } = this.poolRangeBacking(c.range);
      n.multiplyMatrices(this.matrixWorld, c.matrix);
      const m = (S) => {
        a.fromArray(d.centers, S * 4).applyMatrix4(n), s(a);
      };
      if (!e || n.determinant() === 0 || !Number.isFinite(t)) {
        for (let S = 0; S < c.count; S++) m(l + S);
        continue;
      }
      if (!c.grid || c.gridStart !== l) {
        const S = Uint32Array.from({ length: c.count }, (b, v) => l + v);
        c.grid = new F(d.centers, S, c.count), c.gridStart = l;
      }
      i.copy(n).invert(), o.copy(e).applyMatrix4(i);
      const p = i.elements, g = Math.hypot(p[0], p[1], p[2], p[4], p[5], p[6], p[8], p[9], p[10]);
      c.grid.forEachWithin(o.x, o.y, o.z, t * g, m);
    }
  }
  /** Recomputes a source's world matrix (placement · correction) and republishes it. */
  applyPlacement(e) {
    e.correction ? e.matrix.multiplyMatrices(e.placement, e.correction) : e.matrix.copy(e.placement);
    const t = this.sources.indexOf(e);
    this.matrices.set(t, e.matrix), this.invalidateSort();
  }
  /** Sort depth is quantized over the world span of every source, not the pool's local box. */
  refreshSortBounds() {
    if (!this.boundsDirty) return;
    const e = [];
    for (const t of this.sources) t && e.push(t);
    this.includeDisplacementBounds(R(e, this.boundingSphereLocal)), this.boundsDirty = !1;
  }
  /**
   * Mesh-local bounds spanning every source at its **current placement** -
   * the pool's own box would be the union of the sources' data frames, which
   * is not where any of them is drawn. Each source's data-frame box is
   * transformed by its matrix, so a rotated source contributes the (standard,
   * conservative) axis-aligned box of its rotated bounds.
   *
   * Hosts use this to place effects, so it has to agree with what
   * `ctx.localCenter` reports; it tracks {@link setSourceTransform}.
   */
  computeSplatBounds() {
    const e = new h.Box3().makeEmpty(), t = new h.Box3();
    for (const s of this.sources)
      s && e.union(t.copy(s.box).applyMatrix4(s.matrix));
    return this.withDisplacementBounds(e).clone();
  }
}
function I() {
  const u = typeof navigator < "u" ? navigator : void 0, r = u == null ? void 0 : u.gpu;
  return r || null;
}
const U = /* @__PURE__ */ new WeakMap();
function M(u, r) {
  U.set(u, r);
  try {
    u.__vlamGpuAdapter = r;
  } catch {
  }
}
function q(u) {
  const r = u, e = r.popErrorScope;
  if (typeof e != "function") return;
  const t = function() {
    return Promise.resolve(e.call(this)).catch((n) => {
      if ((n instanceof Error ? n.message : String(n)).includes("Instance dropped")) return null;
      throw n;
    });
  };
  try {
    r.popErrorScope = t;
  } catch {
  }
}
async function $(u = {}) {
  const {
    powerPreference: r = "high-performance",
    requireWebGpu: e = !1,
    rejectFallbackAdapter: t = !1,
    xrCompatible: s = !1,
    gpu: n,
    ...i
  } = u, o = r === null ? {} : P(r);
  let a = null, c = null, l = !1;
  if (i.forceWebGL === !0) {
    if (e)
      throw new TypeError(
        "vlam: createWebGPURenderer cannot honour both requireWebGpu and forceWebGL."
      );
  } else {
    const m = n === void 0 ? I() : n;
    if (m) {
      let p = !1;
      try {
        a = await m.requestAdapter({
          ...o,
          ...s ? { xrCompatible: !0 } : {}
        });
      } catch (g) {
        if (e) throw g;
        p = !0, x("WebGPU adapter request failed; falling back to WebGL2.", g);
      }
      if (!a && !p) {
        if (e)
          throw new Error("vlam: no WebGPU adapter was available and requireWebGpu is set.");
        x("No WebGPU adapter was available; falling back to WebGL2.");
      }
      if (a && t && L(a)) {
        if (e)
          throw new Error(
            "vlam: only a fallback (software) WebGPU adapter was available, and requireWebGpu and rejectFallbackAdapter are set."
          );
        a = null, l = !0;
      }
      if (a)
        try {
          c = await a.requestDevice({
            // Every feature the adapter advertises. `core-features-and-limits`
            // is the one that matters: without it three treats the backend as
            // compatibility-mode and forces the sample count to 0.
            requiredFeatures: [...a.features],
            requiredLimits: w(a)
          }), M(c, a), q(c);
        } catch (g) {
          if (e) throw g;
          x("WebGPU device request failed; requesting limits without an owned device.", g);
        }
    } else if (e)
      throw new Error("vlam: WebGPU is unavailable (no navigator.gpu) and requireWebGpu is set.");
  }
  const d = new D({
    antialias: !0,
    ...i,
    ...l ? { forceWebGL: !0 } : {},
    ...o,
    // Without a device, leave three to its own request - it fails the same way,
    // but the WebGL2 fallback behind it is still the right outcome.
    ...c ? { device: c } : a ? { requiredLimits: w(a) } : {}
  });
  return a && M(d, a), d;
}
function L(u) {
  var r;
  return ((r = u.info) == null ? void 0 : r.isFallbackAdapter) === !0 || u.isFallbackAdapter === !0;
}
function H(u) {
  var r;
  return ((r = u.backend) == null ? void 0 : r.isWebGPUBackend) === !0;
}
class j {
  /**
   * @param order Slot names, in fold order. Must be non-empty and unique.
   * @param options See {@link ModifierSlotsOptions}.
   */
  constructor(r, e = {}) {
    f(this, "order");
    f(this, "occupants", /* @__PURE__ */ new Map());
    /** Compacted stack in slot order; rebuilt only on structural change so the
     * array reference itself is stable across uniform-only frames. */
    f(this, "compacted", []);
    /** Occupied slot names in slot order; replaced only when occupancy changes. */
    f(this, "occupied", []);
    f(this, "onOccupancyChange");
    if (r.length === 0)
      throw new Error("ModifierSlots: the slot order must name at least one slot.");
    if (new Set(r).size !== r.length)
      throw new Error(`ModifierSlots: duplicate slot name in order [${r.join(", ")}].`);
    this.order = [...r], this.onOccupancyChange = e.onOccupancyChange;
  }
  /** The declared slot names, in fold order. */
  get slotNames() {
    return this.order;
  }
  /**
   * Fills or clears a slot (`null` clears). Returns `true` when the change is
   * structural - i.e. the next {@link apply} will trigger a material rebuild -
   * and `false` when it was a no-op (same function, or clearing an already
   * empty slot). Unknown slot names throw: a typo must not silently drop an
   * effect.
   */
  set(r, e) {
    var n;
    if (!this.order.includes(r))
      throw new Error(
        `ModifierSlots: unknown slot "${r}" (declared: ${this.order.join(", ")}).`
      );
    const t = this.occupants.get(r) ?? null;
    if (t === e) return !1;
    e === null ? this.occupants.delete(r) : this.occupants.set(r, e);
    const s = [];
    for (const i of this.order) {
      const o = this.occupants.get(i);
      o && s.push(o);
    }
    return this.compacted = s, t === null != (e === null) && (this.occupied = this.order.filter((i) => this.occupants.has(i)), (n = this.onOccupancyChange) == null || n.call(this, this)), !0;
  }
  /** The slot's current occupant, or `null` when empty. */
  get(r) {
    return this.occupants.get(r) ?? null;
  }
  /** Sugar for `set(name, null)`; returns whether the slot was occupied. */
  clear(r) {
    return this.set(r, null);
  }
  /**
   * The compacted stack: occupied slots only, in slot order. The reference is
   * stable while occupancy is unchanged, so it is safe to assign every frame.
   */
  get modifiers() {
    return this.compacted;
  }
  /**
   * Names of the occupied slots, in slot order. The reference is stable while
   * occupancy is unchanged.
   */
  get occupiedSlots() {
    return this.occupied;
  }
  /**
   * The compacted stack without the named slots, in slot order. For a host
   * that provides some effects through the draw owner instead - for example
   * leaving out a per-mesh opacity modifier because the unified mesh's
   * `setSourceOpacity` covers it. Returns a new array; its elements are the
   * occupants themselves, so it compares element-wise equal while the
   * occupants are unchanged. Unknown names throw, as in {@link set}.
   */
  modifiersExcluding(r) {
    for (const t of r)
      if (!this.order.includes(t))
        throw new Error(
          `ModifierSlots: unknown slot "${t}" (declared: ${this.order.join(", ")}).`
        );
    const e = [];
    for (const t of this.order) {
      if (r.includes(t)) continue;
      const s = this.occupants.get(t);
      s && e.push(s);
    }
    return e;
  }
  /**
   * Assigns the compacted stack to `target.modifiers` (a `SplatMesh` or
   * anything with the same setter). The mesh's identity diff makes this free
   * when nothing structural changed, so calling it after every `set` - or
   * even every frame - is fine.
   */
  apply(r) {
    r.modifiers = this.compacted;
  }
}
export {
  ye as ADAPTIVE_PIXEL_RATIO_WARMUP_FRAMES,
  Z as DEFAULT_FOVEATION_DRAW_BUDGET,
  J as DEFAULT_FOVEATION_TARGET_PX,
  ae as MAX_DOF_RADIUS_PX,
  ce as MAX_DOF_VARIANCE,
  Ie as MAX_DRAWABLE_SPLATS,
  A as MAX_MERGED_SPLAT_SOURCES,
  qe as MAX_SH_BANDS,
  X as MergedSplatMesh,
  j as ModifierSlots,
  ue as SPLAT_DATA_TEXTURE_WIDTH,
  _ as SplatMesh,
  le as SplatPool,
  K as WEBGPU_DEFAULT_MAX_STORAGE_BUFFER_BINDING_SIZE,
  pe as apertureAngleFromSize,
  he as assertPoolRowsFitDevice,
  ee as assertStorageBufferFitsDevice,
  de as clampDepthOfFieldSettings,
  be as classifySplatGpuClass,
  fe as computeDofCocVariancePx2,
  me as computeDofOpacityFade,
  $ as createWebGPURenderer,
  te as createYUpTransform,
  xe as detectSplatDeviceProfile,
  re as deviceMaxStorageBufferBindingSize,
  ge as deviceMaxTextureSize,
  we as estimateSplatPoolBytes,
  Me as isFillConstrainedSplatDevice,
  H as isWebGpuBackend,
  Ae as probeSplatGpuClass,
  ve as recommendedMaxPixelRatio,
  Ee as recommendedRadMaxStdDev,
  w as recommendedWebGpuRequiredLimits,
  Ge as recommendedXrFramebufferScale,
  _e as resolveSplatBudget,
  Le as resolveSplatPerformanceProfile,
  We as resolveXrSplatBudget,
  Te as setVlamLogHandler,
  se as sortStrategyLabel,
  Fe as streamedPoolCapacityFactor,
  Pe as suggestAdaptivePixelRatio,
  ne as supportsWebGpuPowerPreference,
  P as webGpuPowerPreferenceOptions,
  Re as writeCovariance,
  oe as xrSessionInit,
  W as yUpTransformForFormat
};
//# sourceMappingURL=index.js.map
