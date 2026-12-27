var j = Object.defineProperty;
var B = (d, e, t) => e in d ? j(d, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : d[e] = t;
var s = (d, e, t) => B(d, typeof e != "symbol" ? e + "" : e, t);
import { b as w, r as T, i as E, e as x } from "./compute-sorter-BFpkgxQh.js";
import * as a from "../../three.webgpu.js";
import { Fn as P, ivec2 as V, int as u, instanceIndex as p, textureLoad as y, vec4 as f, If as F, textureStore as S, storage as A, atomicLoad as R } from "../../three.tsl.js";
const _ = 4, D = 150;
class W {
  constructor(e) {
    s(this, "finalColor");
    s(this, "pass");
    /** Camera/view refresh over the projector's GPU-visible pool indices. */
    s(this, "visiblePass");
    s(this, "visibleDispatchArgs");
    s(this, "bytes");
    s(this, "enabled", w());
    s(this, "cullToView", w());
    s(this, "localViewProjection");
    s(this, "previousCamera", new a.Vector3());
    s(this, "observedCamera", new a.Vector3());
    s(this, "previousViewProjection", new a.Matrix4());
    s(this, "frustumMargin");
    s(this, "previousFrustumMargin", new a.Vector2());
    s(this, "observedCameraValid", !1);
    s(this, "lastRefreshAt", Number.NEGATIVE_INFINITY);
    s(this, "previousContent", -1);
    s(this, "previousGraph", -1);
    s(this, "previousCount", -1);
    s(this, "completeForCamera", !1);
    s(this, "valid", !1);
    s(this, "disposed", !1);
    s(this, "diagnostics", {
      dispatches: 0,
      invalidations: 0,
      motionFallbacks: 0,
      sortCadenceDeferrals: 0,
      viewCadenceRefreshes: 0,
      visibleListRefreshes: 0,
      lastInvalidation: "initial",
      phase: "unprepared"
    });
    this.bytes = e.capacity * _, this.localViewProjection = e.localViewProjection, this.frustumMargin = e.frustumMargin;
    const t = Math.ceil(e.capacity / e.dataTextureWidth), i = new a.StorageTexture(e.dataTextureWidth, t);
    if (i.name = "vlam-sh-final-color", i.type = a.UnsignedByteType, i.format = a.RGBAFormat, i.colorSpace = a.NoColorSpace, i.minFilter = a.NearestFilter, i.magFilter = a.NearestFilter, i.generateMipmaps = !1, i.mipmapsAutoUpdate = !1, this.finalColor = i, this.pass = P(() => {
      const r = V(
        u(p).mod(u(e.dataTextureWidth)),
        u(p).div(u(e.dataTextureWidth))
      ), o = y(e.colorsTexture, r), c = T(e.centersTexture, r), v = e.localViewProjection.mul(f(c, 1)), n = E(v, e.frustumMargin);
      F(this.cullToView.not().or(n), () => {
        const l = x(
          e.sh,
          { covarianceBTexture: e.covarianceBTexture },
          r,
          c.sub(e.localCameraPosition).normalize()
        );
        S(i, r, f(o.rgb.add(l).clamp(0, 1), o.a));
      });
    })().compute(e.capacity, [256]), this.pass.name = "vlam-sh-final-color", this.visibleDispatchArgs = e.visibleDispatchArgs ?? null, e.visibleIndices && e.visibleCount && this.visibleDispatchArgs) {
      const r = A(e.visibleIndices, "uint", e.capacity), o = A(e.visibleCount, "uint", 1).toAtomic(), c = P(() => {
        F(p.lessThan(R(o.element(0))), () => {
          const v = r.element(p), n = u(v), l = V(
            n.mod(u(e.dataTextureWidth)),
            n.div(u(e.dataTextureWidth))
          ), m = y(e.colorsTexture, l), b = T(e.centersTexture, l), C = x(
            e.sh,
            { covarianceBTexture: e.covarianceBTexture },
            l,
            b.sub(e.localCameraPosition).normalize()
          );
          S(i, l, f(m.rgb.add(C).clamp(0, 1), m.a));
        });
      })().computeKernel([256]);
      this.visiblePass = c, this.visiblePass.name = "vlam-sh-final-color-visible";
    } else
      this.visiblePass = null;
  }
  /** Source order is deliberately absent: a sort never changes pool-indexed colors. */
  prepare(e, t, i, r, o, c = performance.now(), v = !1, n = !1, l = !1) {
    if (this.disposed || t === 0) return "idle";
    const m = this.observedCameraValid && !this.observedCamera.equals(i);
    this.observedCamera.copy(i), this.observedCameraValid = !0;
    const b = this.previousContent !== r || this.previousCount !== t, C = this.previousGraph !== o, M = !this.previousCamera.equals(i), I = !this.previousViewProjection.equals(this.localViewProjection.value) || !this.previousFrustumMargin.equals(this.frustumMargin.value), h = this.valid ? b ? "content" : C ? "graph" : M || !this.completeForCamera && I ? "camera-or-view" : null : "initial-or-view";
    if (h === null)
      return this.completeForCamera && this.previousViewProjection.copy(this.localViewProjection.value), this.enabled.value = !0, this.diagnostics.phase = "cache", "cache";
    if (h === "camera-or-view" && !v && !n && l && this.valid && (m || c - this.lastRefreshAt < D))
      return this.enabled.value = !0, this.diagnostics.sortCadenceDeferrals++, this.diagnostics.lastInvalidation = "camera-or-view", this.diagnostics.phase = "cache-between-sorts", "cache-between-sorts";
    const g = h === "camera-or-view" && this.visiblePass !== null;
    return this.cullToView.value = h === "camera-or-view" && !g, g ? (e.compute(this.visiblePass, this.visibleDispatchArgs), this.diagnostics.visibleListRefreshes++) : e.compute(this.pass), h === "camera-or-view" && !n && this.diagnostics.viewCadenceRefreshes++, this.lastRefreshAt = c, this.previousCamera.copy(i), this.previousViewProjection.copy(this.localViewProjection.value), this.previousFrustumMargin.copy(this.frustumMargin.value), this.previousContent = r, this.previousGraph = o, this.previousCount = t, this.completeForCamera = h !== "camera-or-view", this.valid = !0, this.enabled.value = !0, this.diagnostics.dispatches++, this.diagnostics.invalidations++, this.diagnostics.lastInvalidation = h, this.diagnostics.phase = "cache", "cache";
  }
  /** True when the cache holds colors for exactly this pool content and graph. */
  isCurrentFor(e, t, i) {
    return this.valid && this.previousCount === e && this.previousContent === t && this.previousGraph === i;
  }
  invalidate() {
    this.valid = !1, this.enabled.value = !1;
  }
  snapshot() {
    return {
      ...this.diagnostics,
      gpuBytes: this.bytes,
      cpuMirrorBytes: 0,
      peakBytes: this.bytes
    };
  }
  dispose(e) {
    var t;
    this.disposed || (this.disposed = !0, this.pass.dispose(), (t = this.visiblePass) == null || t.dispose(), this.finalColor.dispose());
  }
}
export {
  _ as SH_CACHE_BYTES_PER_SPLAT,
  D as SH_CACHE_SETTLE_MS,
  W as ShComputeCache
};
//# sourceMappingURL=sh-compute-cache-XFdStdW5.js.map
