var Nt = Object.defineProperty;
var Gt = (u, a, t) => a in u ? Nt(u, a, { enumerable: !0, configurable: !0, writable: !0, value: t }) : u[a] = t;
var o = (u, a, t) => Gt(u, typeof a != "symbol" ? a + "" : a, t);
import { r as dt, M as qt, s as zt, b as Ht, a as Xt } from "./splat-mesh-types-B3H-WN0T.js";
import * as S from "../../three.webgpu.js";
import { uniform as E, textureLoad as K, mat3 as $t, vec3 as rt } from "../../three.tsl.js";
import { v as Yt, w as Zt, z as Jt, L as pt, U as nt, V as Qt, S as Kt, W as ft, X as mt, Y as te, Z as ee, _ as ie, D as se, G as re, K as ot, $ as ne, a0 as oe, m as ae, I as ce, a1 as gt, a2 as at, T as St, O as le, J as he, A as ue } from "./compute-sorter-BFpkgxQh.js";
import { l as wt, w as z } from "./logging-BfPdd7NJ.js";
import { d as vt, c as de } from "./splat-budget-CjV45Kv_.js";
import { e as tt } from "./half-float-Cs4FDq8Q.js";
import { c as pe, d as fe, n as me } from "./sh-pack-CfgtY9E7.js";
import { t as ge } from "./splat-budget-link-lW-aH77A.js";
const Se = {
  initialPoolUpload: "skip-empty",
  radResidency: "chunk-pages"
};
function we() {
  return new S.Matrix4().makeRotationX(Math.PI);
}
function ve(u) {
  switch (u) {
    case "ply":
    case "splat":
    case "ksplat":
    case "sog":
    case "rad":
    case "streamed-sog":
      return we();
    case "spz":
    case "lcc":
    case "lcc2":
    case void 0:
      return null;
  }
}
const Ft = `const A = new Uint32Array(65536);
let $ = 0, F = new Uint32Array(0), B = new Uint32Array(0), Z = new Uint32Array(0);
function N(r, t, f, n) {
  t > $ && ($ = t, F = new Uint32Array(t), B = new Uint32Array(t), Z = new Uint32Array(t));
  const S = 4294967295 / (n - f || 1);
  let s = B;
  for (let l = 0; l < t; l++)
    F[l] = Math.floor(
      Math.min(Math.max((r[l] - f) * S, 0), 4294967295)
    ), s[l] = l;
  let h = Z;
  for (let l = 0; l < 32; l += 16) {
    A.fill(0);
    for (let c = 0; c < t; c++) {
      const y = F[s[c]] >>> l & 65535;
      A[y] = A[y] + 1;
    }
    let U = 0;
    for (let c = 0; c < 65536; c++) {
      const y = A[c];
      A[c] = U, U += y;
    }
    for (let c = 0; c < t; c++) {
      const y = s[c], d = F[y] >>> l & 65535, M = A[d];
      h[M] = y, A[d] = M + 1;
    }
    [s, h] = [h, s];
  }
  return B = s, Z = h, s.subarray(0, t);
}
let u = new Float32Array(0), k = new Float32Array(0), g = 0, I = new Uint32Array(0), z = new Float32Array(0);
function P(r) {
  r <= g || (g = r, I = new Uint32Array(r), z = new Float32Array(r));
}
function Q(r, t, f, n, S, s) {
  const h = r[0], l = r[4], U = r[8], c = r[12], y = r[1], d = r[5], M = r[9], j = r[13], C = r[2], G = r[6], H = r[10], J = r[14];
  let i = (f == null ? void 0 : f.length) ?? 0;
  if (!f)
    for (let e = 0; e < t.length; e += 2) i += t[e + 1];
  if (P(i), f)
    I.set(f, 0);
  else {
    let e = 0;
    for (let a = 0; a < t.length; a += 2) {
      const p = t[a], E = p + t[a + 1];
      for (let o = p; o < E; o++) I[e++] = o;
    }
  }
  let Y = 1 / 0, b = -1 / 0;
  for (let e = 0; e < i; e++) {
    const a = I[e], p = a * 4, E = k[a], o = n ? E * 16 : 0, x = u[p], D = u[p + 1], X = u[p + 2], K = n ? n[o] * x + n[o + 4] * D + n[o + 8] * X + n[o + 12] : x, _ = n ? n[o + 1] * x + n[o + 5] * D + n[o + 9] * X + n[o + 13] : D, q = n ? n[o + 2] * x + n[o + 6] * D + n[o + 10] * X + n[o + 14] : X, T = C * K + G * _ + H * q + J, w = S === "radial" ? -Math.hypot(
      h * K + l * _ + U * q + c,
      y * K + d * _ + M * q + j,
      T
    ) : T;
    z[e] = w, s || (w < Y && (Y = w), w > b && (b = w));
  }
  const L = N(
    z,
    i,
    (s == null ? void 0 : s.min) ?? Y,
    (s == null ? void 0 : s.max) ?? b
  ), O = new Uint32Array(i);
  for (let e = 0; e < i; e++) O[e] = I[L[e]];
  return O;
}
self.onmessage = (r) => {
  const t = r.data;
  if (t.type === "init") {
    u = new Float32Array(t.capacity * 4), k = new Float32Array(t.capacity);
    return;
  }
  if (t.type === "write") {
    u.set(t.centers, t.start * 4), t.sourceIds && k.set(t.sourceIds, t.start);
    return;
  }
  const f = Q(
    t.modelView,
    t.spans,
    t.indices,
    t.matrices,
    t.sortMetric,
    t.sortRange
  ), n = { type: "order", requestId: t.requestId, order: f };
  self.postMessage(n, [f.buffer]);
};
//# sourceMappingURL=sort-worker-CuCetoAF.js.map
`, bt = typeof self < "u" && self.Blob && new Blob(["URL.revokeObjectURL(import.meta.url);", Ft], { type: "text/javascript;charset=utf-8" });
function be(u) {
  let a;
  try {
    if (a = bt && (self.URL || self.webkitURL).createObjectURL(bt), !a) throw "";
    const t = new Worker(a, {
      type: "module",
      name: u == null ? void 0 : u.name
    });
    return t.addEventListener("error", () => {
      (self.URL || self.webkitURL).revokeObjectURL(a);
    }), t;
  } catch {
    return new Worker(
      "data:text/javascript;charset=utf-8," + encodeURIComponent(Ft),
      {
        type: "module",
        name: u == null ? void 0 : u.name
      }
    );
  }
}
class ye {
  constructor(a, t = "depth") {
    o(this, "kind", "worker");
    o(this, "passCount", 2);
    o(this, "submissionCount", 0);
    o(this, "worker");
    o(this, "splatIndexAttribute");
    o(this, "host");
    o(this, "sortMetric");
    o(this, "inFlight", !1);
    /** Set by {@link dispose}; drops any already-delivered order message. */
    o(this, "disposed", !1);
    /** The active spans the in-flight sort was computed against. */
    o(this, "sentSpans", null);
    o(this, "completedCount", 0);
    o(this, "lastSubmittedAt", -1 / 0);
    o(this, "lastCompletedAt", -1 / 0);
    o(this, "lastLatencyMs", Number.NaN);
    o(this, "inFlightRequestId", null);
    o(this, "nextRequestId", 0);
    this.host = a, this.sortMetric = t, this.splatIndexAttribute = a.splatIndexAttribute, this.worker = new be(), this.worker.onmessage = (i) => {
      this.applyOrder(i.data);
    }, this.worker.onerror = (i) => {
      wt("sort worker error - retrying on a later frame.", i.message), this.failInFlight();
    }, this.worker.onmessageerror = () => {
      wt("sort worker message deserialization failed."), this.failInFlight();
    };
    const e = { type: "init", capacity: a.capacity };
    this.worker.postMessage(e), this.pushCenters([{ start: 0, count: Math.ceil(a.capacity / a.rowWidth) }]);
  }
  sort(a, t, e, i) {
    var l, h, d, f;
    if (this.disposed || this.inFlight || (h = (l = this.host).hasPendingPublication) != null && h.call(l)) return !1;
    const s = (f = (d = this.host).captureSnapshot) == null ? void 0 : f.call(d);
    if (this.host.captureSnapshot && !s) return !1;
    this.inFlight = !0;
    const r = (s == null ? void 0 : s.requestId) ?? ++this.nextRequestId;
    this.inFlightRequestId = r, this.submissionCount++, this.lastSubmittedAt = performance.now(), s ? this.pushCenterWrites(s.centerWrites) : this.pushCenters(this.host.takeDirtyRows());
    const n = (s == null ? void 0 : s.spans) ?? this.host.getActiveSpans();
    this.sentSpans = n;
    const c = {
      type: "sort",
      requestId: r,
      sortMetric: this.sortMetric,
      modelView: new Float32Array(a.elements),
      spans: n,
      indices: s == null ? void 0 : s.indices,
      matrices: this.host.perSource ? new Float32Array(this.host.perSource.matrices) : void 0,
      sortRange: Yt(
        Zt(a, e, this.sortMetric),
        i
      )
    };
    return this.worker.postMessage(c), !0;
  }
  /** Internal timing diagnostics used by the demo's opt-in XR A/B harness. */
  snapshot() {
    return {
      submittedCount: this.submissionCount,
      completedCount: this.completedCount,
      lastSubmittedAt: this.lastSubmittedAt,
      lastCompletedAt: this.lastCompletedAt,
      lastLatencyMs: this.lastLatencyMs
    };
  }
  dispose() {
    this.disposed || (this.disposed = !0, this.worker.terminate());
  }
  /** Sends written pool rows to keep the worker's centers mirror current. */
  pushCenters(a) {
    var e;
    const t = this.host.rowWidth;
    for (const i of a) {
      const s = this.host.centers.slice(
        i.start * t * 4,
        (i.start + i.count) * t * 4
      ), r = i.start * t, n = i.count * t, c = (e = this.host.perSource) == null ? void 0 : e.sourceIds.slice(r, r + n), l = { type: "write", start: r, centers: s, sourceIds: c };
      this.worker.postMessage(l, [s.buffer]);
    }
  }
  pushCenterWrites(a) {
    for (const t of a) {
      const e = {
        type: "write",
        start: t.start,
        centers: t.centers,
        sourceIds: t.sourceIds
      };
      this.worker.postMessage(e);
    }
  }
  applyOrder(a) {
    var r, n;
    if (a.requestId !== this.inFlightRequestId) return;
    const t = a.order;
    if (this.inFlight = !1, this.inFlightRequestId = null, this.completedCount++, this.lastCompletedAt = performance.now(), this.lastLatencyMs = this.lastCompletedAt - this.lastSubmittedAt, this.disposed) return;
    if (this.host.onOrderReady) {
      this.host.onOrderReady(a.requestId, t);
      return;
    }
    const e = this.host.getActiveSpans(), i = this.sentSpans;
    if (this.sentSpans = null, !i || i.length !== e.length) return;
    for (let c = 0; c < i.length; c++)
      if (i[c] !== e[c]) return;
    const s = this.splatIndexAttribute.array;
    for (let c = 0; c < t.length; c++)
      s[c] = t[c];
    this.splatIndexAttribute.addUpdateRange(0, t.length), this.splatIndexAttribute.needsUpdate = !0, (n = (r = this.host).onOrderApplied) == null || n.call(r);
  }
  failInFlight() {
    var t, e;
    const a = this.inFlightRequestId;
    this.inFlight = !1, this.inFlightRequestId = null, a !== null && ((e = (t = this.host).onSortFailure) == null || e.call(t, a));
  }
}
const xe = 2e6, Ae = 5e6, Re = 8e6, Pe = 1e-6, Me = 1e-3, Ce = 1e-3, ke = 2, Te = 32, Ie = 0.2, Ee = 4, De = 5e3, Ve = 1e3 / 60, it = 1e3, ct = 20, yt = 33, Le = 48;
function Ut(u) {
  if (u !== void 0 && (!Number.isFinite(u) || u < 0))
    throw new RangeError(
      "SplatMesh sortIntervalMs must be a finite number greater than or equal to 0."
    );
  return u;
}
function je(u, a = !1) {
  return u < xe ? a ? 33 : 0 : u < Ae ? a ? 66 : 50 : u < Re ? a ? 133 : 100 : 1e3 / 6;
}
function Fe(u, a, t, e) {
  if (e < t) return it;
  if (a <= ct) return u;
  if (a >= yt) return it;
  const i = (a - ct) / (yt - ct);
  return u + i * (it - u);
}
class Ue {
  constructor(a, t = !1) {
    o(this, "sortIntervalMs");
    o(this, "isMobile");
    o(this, "xrJitterToleranceEnabled", !1);
    o(this, "previousModelView", new S.Matrix4());
    o(this, "currentInverseModelView", new S.Matrix4());
    o(this, "acceptedInverseModelView", new S.Matrix4());
    o(this, "hasPreviousModelView", !1);
    o(this, "legacyWasMoving", !1);
    o(this, "forcePending", !0);
    o(this, "lastAcceptedAt", -1 / 0);
    o(this, "acceptedCount", 0);
    o(this, "submissionSerialValue", 0);
    o(this, "submissionFrameValue", -1);
    o(this, "submissionInputCountValue", 0);
    o(this, "submissionActionValue", "none");
    o(this, "submissionTrackingValue", null);
    o(this, "submissionAcknowledgementMsValue", null);
    o(this, "submissionInFlight", !1);
    o(this, "submissionAwaitingRender", !1);
    o(this, "submissionAcknowledgedFrame", -1);
    o(this, "submissionFallbackReleaseFrame", -1);
    o(this, "submissionFallbackReleaseAt", -1 / 0);
    o(this, "deferredSubmission", !1);
    o(this, "lastBeginAt", Number.NEGATIVE_INFINITY);
    o(this, "frameIntervalEma", Ve);
    o(this, "hitchCooldownUntil", Number.NEGATIVE_INFINITY);
    this.sortIntervalMs = Ut(a), this.isMobile = t;
  }
  /** Ignore submillimetre headset tracking noise only while XR presents. */
  setXrJitterTolerance(a) {
    this.xrJitterToleranceEnabled = a;
  }
  /** Forces the next changed or content-invalidated pose to bypass throttling. */
  invalidate() {
    this.forcePending = !0;
  }
  /**
   * Content changes replace pool indices underneath the current draw order.
   * They must bypass cadence so a newly active range never renders through a
   * stale sort while the camera is moving.
   */
  invalidateContent() {
    this.forcePending = !0;
  }
  /**
   * Whether an invalidation is still waiting for an accepted sort. The WebGL2
   * worker path consults this directly: it has no cadence, but a content swap
   * under a stationary camera must still trigger a re-sort - the swap reset
   * the draw list to unsorted active order, and without this the scene would
   * render in that unsorted order until the camera next moved (visible
   * blend-order flicker on every streaming swap).
   */
  hasPendingForce() {
    return this.forcePending;
  }
  /**
   * Returns whether a sort should be submitted at this timestamp.
   */
  shouldSubmit(a, t, e, i) {
    return this.shouldSubmitLegacy(a, t, e, i);
  }
  /**
   * Whether the adaptive cadence would admit a sort at `now`, without touching
   * the motion tracking {@link shouldSubmit} maintains (it is consulted once
   * per frame). A compute-projection re-dispatch under a held gate asks this
   * so the replacement projection and sort follow the cadence the vertex path
   * and the SH refresh already share, instead of landing on every frame the
   * GPU fence outlasts: at 8.7M splats that per-frame re-projection doubled
   * the overview frame p95 on an RTX 3090. Interval 0 (small scenes, explicit
   * `sortIntervalMs: 0`) is always due, so those still re-project every held
   * frame.
   */
  isCadenceDue(a, t) {
    const e = this.resolveInterval(a, t);
    return e === 0 || t - this.lastAcceptedAt >= e;
  }
  /**
   * Commits timing state only after the sorter accepts a submission.
   */
  markAccepted(a) {
    this.lastAcceptedAt = a, this.acceptedCount++, this.forcePending = !1;
  }
  /** Starts a render frame and reports whether a previous sort still holds the gate. */
  beginSubmissionFrame(a, t) {
    return this.noteFrameDuration(t), this.submissionActionValue = "none", !this.submissionInFlight || this.submissionAwaitingRender ? !1 : this.submissionTrackingValue === "render-ack-fallback" && this.submissionAcknowledgedFrame >= 0 && a >= this.submissionFallbackReleaseFrame && t >= this.submissionFallbackReleaseAt ? (this.completeSubmission(), !1) : !0;
  }
  /**
   * Records that the current sort candidate was skipped because a previous
   * GPU pass still owns the order buffer. Pass `true` only for content /
   * active-list changes that must re-sort when the buffer is free. Camera-only
   * motion should pass `false` and keep {@link shouldSubmit} cadence.
   */
  markSubmissionSuppressed(a) {
    this.submissionActionValue = a ? "coalesced" : "suppressed", a && (this.deferredSubmission = !0);
  }
  /**
   * Assigns a serial to an accepted sort. GPU work is queued, never awaited
   * here: {@link acknowledgeSubmission} watches `onSubmittedWorkDone` only to
   * release this gate so a second radix pass cannot stack on the same order
   * buffer.
   */
  markSubmission(a, t) {
    this.submissionSerialValue++, this.submissionFrameValue = a, this.submissionInputCountValue = t, this.submissionActionValue = "submitted", this.submissionTrackingValue = "pending", this.submissionAcknowledgementMsValue = null, this.submissionInFlight = !0, this.submissionAwaitingRender = !0, this.submissionAcknowledgedFrame = -1, this.submissionFallbackReleaseFrame = -1, this.submissionFallbackReleaseAt = -1 / 0, this.deferredSubmission = !1;
  }
  /** Whether a GPU sort still owns the shared order buffer. */
  hasSubmissionInFlight() {
    return this.submissionInFlight;
  }
  /** Whether the matching draw callback still needs to acknowledge the submission. */
  hasSubmissionAwaitingRender() {
    return this.submissionAwaitingRender;
  }
  /** Acknowledges the rendered submission and arms either the GPU or Chromium fallback release. */
  acknowledgeSubmission(a, t, e) {
    if (!this.submissionInFlight || !this.submissionAwaitingRender) return;
    const i = this.submissionSerialValue;
    this.submissionAwaitingRender = !1, this.submissionAcknowledgedFrame = a, this.submissionAcknowledgementMsValue = Math.max(0, t - this.lastAcceptedAt), e ? (this.submissionTrackingValue = "gpu-completion", e.then(
      () => this.completeSubmission(i),
      () => this.armFallback(a, t, i)
    )) : this.armFallback(a, t, i);
  }
  /** Development-only state for the frame diagnostics. */
  submissionDiagnostics() {
    return {
      serial: this.submissionSerialValue,
      frame: this.submissionFrameValue,
      action: this.submissionActionValue,
      tracking: this.submissionTrackingValue,
      acknowledgementMs: this.submissionAcknowledgementMsValue,
      inputCount: this.submissionInputCountValue
    };
  }
  /** Internal diagnostics for the demo HUD; it does not alter scheduling. */
  snapshot() {
    return { acceptedCount: this.acceptedCount, lastAcceptedAt: this.lastAcceptedAt };
  }
  noteFrameDuration(a) {
    if (Number.isFinite(this.lastBeginAt)) {
      const t = a - this.lastBeginAt;
      t >= Ee && t <= De && (this.frameIntervalEma += Ie * (t - this.frameIntervalEma), t >= Le && (this.hitchCooldownUntil = a + it));
    }
    this.lastBeginAt = a;
  }
  resolveInterval(a, t) {
    const e = this.sortIntervalMs ?? je(a, this.isMobile);
    return this.sortIntervalMs !== void 0 ? e : Fe(e, this.frameIntervalEma, this.hitchCooldownUntil, t);
  }
  armFallback(a, t, e) {
    e === this.submissionSerialValue && (this.submissionTrackingValue = "render-ack-fallback", this.submissionFallbackReleaseFrame = a + ke, this.submissionFallbackReleaseAt = t + Te);
  }
  completeSubmission(a) {
    a !== void 0 && a !== this.submissionSerialValue || (this.submissionInFlight = !1, this.submissionAwaitingRender = !1, this.deferredSubmission && (this.deferredSubmission = !1, this.forcePending = !0));
  }
  shouldSubmitLegacy(a, t, e, i) {
    let s = !1;
    if (this.hasPreviousModelView) {
      const c = Be(a, this.previousModelView) > Pe;
      s = this.legacyWasMoving && !c, this.legacyWasMoving = c;
    } else
      this.hasPreviousModelView = !0;
    this.previousModelView.copy(a);
    const r = this.resolveInterval(e, i), n = r === 0 || i - this.lastAcceptedAt >= r;
    return this.forcePending ? !0 : a.equals(t) ? !1 : s ? !0 : this.isMobile && this.xrJitterToleranceEnabled && this.isWithinMobilePoseTolerance(a, t) ? !1 : n;
  }
  isWithinMobilePoseTolerance(a, t) {
    const e = a.elements, i = t.elements;
    for (const n of [0, 1, 2, 4, 5, 6, 8, 9, 10])
      if (Math.abs(e[n] - i[n]) > Me)
        return !1;
    const s = this.currentInverseModelView.copy(a).invert().elements, r = this.acceptedInverseModelView.copy(t).invert().elements;
    return [12, 13, 14].every(
      (n) => Math.abs(s[n] - r[n]) <= Ce
    );
  }
}
function Be(u, a) {
  let t = 0;
  for (let e = 0; e < 16; e++)
    t = Math.max(t, Math.abs(u.elements[e] - a.elements[e]));
  return t;
}
const We = (1 << 24) - 1, xt = new S.Vector2(), Y = new S.Raycaster(), At = new S.Vector3();
function Oe(u, a, t) {
  return ((u & 255) << 16 | (a & 255) << 8 | t & 255) / We;
}
function _e(u, a, t) {
  return a + u * (t - a);
}
function Ne(u, a, t, e, i) {
  xt.set(u, a), Y.setFromCamera(xt, e), At.copy(Y.ray.direction).transformDirection(e.matrixWorldInverse);
  const s = t / -At.z;
  return i.copy(Y.ray.origin).addScaledVector(Y.ray.direction, s), { point: i, distance: i.distanceTo(Y.ray.origin) };
}
const lt = new S.Vector2();
function Ge(u, a) {
  var c;
  const t = a.xr;
  if ((t == null ? void 0 : t.isPresenting) !== !0 || typeof t.getCamera != "function") return null;
  t.cameraAutoUpdate !== !1 && typeof t.updateCamera == "function" && t.updateCamera(u);
  const e = t.getCamera(), i = (c = e.cameras) == null ? void 0 : c[0];
  if (!i) return null;
  const s = i.viewport;
  let r = (s == null ? void 0 : s.z) ?? 0, n = (s == null ? void 0 : s.w) ?? 0;
  return (!(r > 0) || !(n > 0)) && (a.getDrawingBufferSize(lt), r = lt.x, n = lt.y), { head: e, eye: i, width: r, height: n };
}
function qe(u) {
  return u.isArrayCamera === !0;
}
function ki(u, a = {}) {
  const t = u.backend.isWebGPUBackend === !0, e = [...a.requiredFeatures ?? [], ...t ? ["webgpu"] : []], i = a.optionalFeatures ?? [];
  return {
    ...a,
    ...e.length > 0 ? { requiredFeatures: e } : {},
    ...i.length > 0 ? { optionalFeatures: i } : {}
  };
}
const Rt = /* @__PURE__ */ new WeakMap();
function ze(u, a) {
  const e = (Rt.get(u) ?? Promise.resolve()).catch(() => {
  }).then(a);
  return Rt.set(u, e), e;
}
const He = (u) => Object.assign(new S.StorageBufferAttribute(new Uint32Array(u), 1), {
  isInstancedBufferAttribute: !0,
  meshPerAttribute: 1
});
class Xe {
  constructor(a) {
    /** Alpha below which a splat is transparent enough to pick through. */
    o(this, "alphaThreshold", E(0.1));
    /** Camera planes for the pick material's depth encoding. */
    o(this, "near", E(0.1));
    o(this, "far", E(1e3));
    o(this, "material", null);
    o(this, "proxy", null);
    o(this, "unculledGeometry", null);
    o(this, "target", null);
    /** Renderer/material pair whose validation scopes compileAsync has drained. */
    o(this, "compiledRenderer", null);
    o(this, "compiledMaterialVersion", -1);
    /** In-flight validation shared by render-only preparation and the first pick. */
    o(this, "compilation", null);
    /** Reused sub-frustum camera; preserves the caller's concrete camera type. */
    o(this, "pickCamera", null);
    o(this, "scene", new S.Scene());
    /** Serializes picks: they share one render target and one renderer. */
    o(this, "queue", Promise.resolve());
    o(this, "point", new S.Vector3());
    o(this, "savedClearColor", new S.Color());
    this.host = a;
  }
  /** The pick uniforms the material graph binds. */
  get uniforms() {
    return { alphaThreshold: this.alphaThreshold, near: this.near, far: this.far };
  }
  pick(a, t, e, i) {
    return this.pickMany([a], t, e, i).then((s) => s[0] ?? null);
  }
  /** Runs one bounded pick pass for an ordered set of screen coordinates. */
  pickMany(a, t, e, i) {
    t.updateMatrixWorld(!0);
    const s = t.clone(), r = a.map((l) => l.clone()), n = e.getDrawingBufferSize(new S.Vector2()), c = this.queue.then(
      () => this.runMany(r, s, e, n, i)
    );
    return this.queue = c.then(
      () => {
      },
      () => {
      }
    ), c;
  }
  /**
   * Builds and validates the lazy pick bindings while CPU storage still exists.
   *
   * Three's `NodeStorageBuffer` captures `attribute.array` while compiling a
   * new material. Render-only meshes replace that array with a zero-length
   * mirror after upload, so compiling the pick material afterwards can create
   * an invalid WebGPU binding on strict backends such as SwiftShader. The mesh
   * awaits this preparation before releasing those mirrors.
   */
  async prepareForCpuRelease(a, t) {
    this.host.isDisposed() || this.host.getActiveCount() === 0 || (this.ensureResources(a), await this.compilePipeline(t, this.target, this.pickCamera));
  }
  /** Rebuilds the pick graph after a settings change. No-op before the first pick. */
  rebuildMaterial() {
    this.material && (this.host.applyPickGraph(this.material), this.compiledRenderer = null);
  }
  /** Flags the pick graph for recompile (e.g. the modifier list changed). */
  markNeedsUpdate() {
    this.material && (this.material.needsUpdate = !0, this.compiledRenderer = null);
  }
  dispose() {
    var a, t, e;
    (a = this.material) == null || a.dispose(), this.material = null, this.scene.clear(), this.proxy = null, (t = this.unculledGeometry) == null || t.dispose(), this.unculledGeometry = null, (e = this.target) == null || e.dispose(), this.target = null, this.pickCamera = null, this.compiledRenderer = null, this.compiledMaterialVersion = -1, this.compilation = null;
  }
  async runMany(a, t, e, i, s) {
    var O, _;
    const r = () => a.map(() => null);
    if (a.length === 0) return [];
    if (this.host.isDisposed() || this.host.getActiveCount() === 0) return r();
    if (qe(t))
      throw new Error(
        "SplatMesh.pick/pickMany: an XR array camera has no single frustum to pick through. Pass one eye (renderer.xr.getCamera().cameras[i]) or a mono camera, and give `ndc` in that eye’s viewport."
      );
    const n = Math.max(1, Math.floor(i.x)), c = Math.max(1, Math.floor(i.y)), l = a.map((P) => ({
      x: Math.floor((P.x * 0.5 + 0.5) * n),
      // NDC +y is up, so this row is measured from the bottom edge.
      y: Math.floor((P.y * 0.5 + 0.5) * c)
    })), h = l.filter(({ x: P, y: T }) => P >= 0 && T >= 0 && P < n && T < c);
    if (h.length === 0) return r();
    const d = Math.min(...h.map(({ x: P }) => P)), f = Math.min(...h.map(({ y: P }) => P)), g = Math.max(...h.map(({ x: P }) => P)), m = Math.max(...h.map(({ y: P }) => P)), p = g - d + 1, w = m - f + 1;
    this.ensureResources(t, p, w);
    const v = this.target, x = this.proxy, b = this.pickCamera;
    this.cropCameraToRect(b, t, n, c, d, f, p, w);
    const R = "near" in t && typeof t.near == "number" ? t.near : 0.1, A = "far" in t && typeof t.far == "number" ? t.far : 1e3;
    this.near.value = R, this.far.value = A, this.alphaThreshold.value = (s == null ? void 0 : s.alphaThreshold) !== void 0 ? s.alphaThreshold : 0.1;
    try {
      await this.compilePipeline(e, v, b);
    } catch (P) {
      if (this.host.isDisposed()) return r();
      throw P;
    }
    if (this.host.isDisposed()) return r();
    if (x !== this.proxy || this.compiledMaterialVersion !== ((O = this.material) == null ? void 0 : O.version))
      return this.runMany(a, t, e, i, s);
    const M = this.host.captureView(), k = this.host.mesh, N = e.getRenderTarget(), F = e.getScissorTest();
    e.getClearColor(this.savedClearColor);
    const U = e.getClearAlpha(), W = e.autoClear;
    x.matrix.copy(k.matrixWorld), x.matrixWorld.copy(k.matrixWorld), x.visible = this.host.getPickVisible(), x.layers.mask = k.layers.mask, x.renderOrder = k.renderOrder, v.viewport.set(0, 0, p, w), v.scissor.set(0, 0, p, w);
    const D = (() => {
      try {
        return this.host.updateWorldMatrix(), this.host.prepare(t, e), this.ensureResources(t, p, w), x.matrix.copy(k.matrixWorld), x.matrixWorld.copy(k.matrixWorld), x.visible = this.host.getPickVisible(), this.host.setView(b, p, w), e.setRenderTarget(v), e.setScissorTest(!1), e.setClearColor(0, 0), e.autoClear = !0, e.clear(), e.setScissorTest(!0), e.autoClear = !1, e.render(this.scene, b), e.readRenderTargetPixelsAsync(v, 0, 0, p, w);
      } finally {
        M(), e.setRenderTarget(N), e.setScissorTest(F), e.setClearColor(this.savedClearColor, U), e.autoClear = W;
      }
    })();
    let C;
    try {
      C = await D;
    } catch (P) {
      if (this.host.isDisposed()) return r();
      throw P;
    }
    if (this.host.isDisposed()) return r();
    const V = p * 4, G = C.length === V * w ? V : Math.ceil(V / 256) * 256, q = ((_ = e.backend) == null ? void 0 : _.isWebGPUBackend) === !0;
    return a.map((P, T) => {
      const B = l[T];
      if (B.x < 0 || B.y < 0 || B.x >= n || B.y >= c) return null;
      const Q = (q ? m - B.y : B.y - f) * G + (B.x - d) * 4, Bt = C[Q], Wt = C[Q + 1], Ot = C[Q + 2];
      if (C[Q + 3] === 0) return null;
      const _t = _e(Oe(Bt, Wt, Ot), R, A), ut = Ne(P.x, P.y, _t, t, this.point);
      return { point: ut.point.clone(), distance: ut.distance };
    });
  }
  ensureResources(a, t = 1, e = 1) {
    this.target === null ? this.target = new S.RenderTarget(t, e, {
      format: S.RGBAFormat,
      type: S.UnsignedByteType,
      depthBuffer: !0,
      stencilBuffer: !1
    }) : (this.target.width !== t || this.target.height !== e) && this.target.setSize(t, e), this.material === null && (this.material = new S.NodeMaterial(), this.host.applyPickGraph(this.material), this.proxy = new S.Mesh(this.host.mesh.geometry, this.material), this.proxy.matrixAutoUpdate = !1, this.proxy.frustumCulled = !1, this.scene.add(this.proxy)), (this.pickCamera === null || this.pickCamera.constructor !== a.constructor) && (this.pickCamera = a.clone()), this.host.usesUnculledPickList() ? (this.unculledGeometry || (this.unculledGeometry = new S.InstancedBufferGeometry(), this.unculledGeometry.setIndex(this.host.mesh.geometry.index.clone()), this.unculledGeometry.setAttribute(
      "position",
      this.host.mesh.geometry.getAttribute("position").clone()
    )), this.unculledGeometry.instanceCount = this.host.getActiveCount(), this.proxy.geometry = this.unculledGeometry) : this.proxy.geometry = this.host.mesh.geometry;
  }
  /** Compiles for the pick target while restoring renderer state before the first async yield. */
  async compilePipeline(a, t, e) {
    var l;
    const i = this.material;
    if (this.compiledRenderer === a && this.compiledMaterialVersion === i.version)
      return;
    const s = this.compilation;
    if ((s == null ? void 0 : s.renderer) === a && s.material === i && s.version === i.version) {
      await s.promise;
      return;
    }
    const r = ze(a, async () => {
      const h = a.getRenderTarget();
      let d;
      try {
        a.setRenderTarget(t), d = a.compileAsync(this.scene, e);
      } finally {
        a.setRenderTarget(h);
      }
      try {
        await d;
      } finally {
        a.getRenderTarget() === t && a.setRenderTarget(h);
      }
    }), n = i.version, c = r.then(() => {
      this.material === i && i.version === n && !this.host.isDisposed() && (this.compiledRenderer = a, this.compiledMaterialVersion = n);
    });
    this.compilation = { renderer: a, material: i, version: n, promise: c };
    try {
      await c;
    } finally {
      ((l = this.compilation) == null ? void 0 : l.promise) === c && (this.compilation = null);
    }
  }
  /** Maps a source framebuffer rectangle onto the complete pick target. */
  cropCameraToRect(a, t, e, i, s, r, n, c) {
    a.copy(t);
    const l = a.projectionMatrix, h = l.elements, d = 2 * s + n - e, f = 2 * r + c - i;
    for (let g = 0; g < 4; g++) {
      const m = h[g * 4 + 3];
      h[g * 4] = (h[g * 4] * e - d * m) / n, h[g * 4 + 1] = (h[g * 4 + 1] * i - f * m) / c;
    }
    a.projectionMatrixInverse.copy(l).invert();
  }
}
const $e = 1024, Ye = 1 << 21;
class Ze {
  /**
   * @param centers - The pool's CPU centers (stride 4: x,y,z,_ per splat).
   * @param poolIndices - The pool indices to index (e.g. the active list).
   * @param count - How many entries of `poolIndices` are valid.
   */
  constructor(a, t, e) {
    /** Populated-region minimum corner (local space). */
    o(this, "min", new Float64Array(3));
    /** Per-axis cell size (local units). */
    o(this, "cellSize", new Float64Array(3));
    /** Per-axis cell counts. */
    o(this, "dims", new Int32Array(3));
    /** CSR cell offsets: cell c owns `items[start[c] .. start[c+1])`. */
    o(this, "cellStart");
    /** Pool indices, bucketed by cell. */
    o(this, "items");
    /** Pool centers array this grid points into (RGBA stride 4). */
    o(this, "centers");
    o(this, "count");
    if (this.centers = a, this.count = e, e === 0) {
      this.dims.set([1, 1, 1]), this.cellSize.set([1, 1, 1]), this.cellStart = new Int32Array(2), this.items = new Uint32Array(0);
      return;
    }
    const i = [1 / 0, 1 / 0, 1 / 0], s = [-1 / 0, -1 / 0, -1 / 0];
    for (let m = 0; m < e; m++) {
      const p = t[m] * 4;
      for (let w = 0; w < 3; w++) {
        const v = a[p + w];
        v < i[w] && (i[w] = v), v > s[w] && (s[w] = v);
      }
    }
    const r = [
      s[0] - i[0],
      s[1] - i[1],
      s[2] - i[2]
    ], n = r.filter((m) => m > 0), c = n.reduce((m, p) => m * p, 1);
    let l = n.length > 0 ? Math.pow(c / e, 1 / n.length) : 1;
    (!(l > 0) || !Number.isFinite(l)) && (l = 1);
    const h = (m) => {
      for (let p = 0; p < 3; p++) {
        const w = r[p];
        this.dims[p] = w > 0 ? Math.max(1, Math.min($e, Math.round(w / m) || 1)) : 1, this.cellSize[p] = this.dims[p] > 0 && w / this.dims[p] || 1, this.min[p] = i[p];
      }
    };
    for (h(l); this.dims[0] * this.dims[1] * this.dims[2] > Ye; )
      l *= 1.5, h(l);
    const d = this.dims[0] * this.dims[1] * this.dims[2], f = new Int32Array(d + 1);
    for (let m = 0; m < e; m++) f[this.cellOf(t[m]) + 1]++;
    for (let m = 0; m < d; m++) f[m + 1] += f[m];
    this.cellStart = f, this.items = new Uint32Array(e);
    const g = Int32Array.from(f.subarray(0, d));
    for (let m = 0; m < e; m++) {
      const p = t[m];
      this.items[g[this.cellOf(p)]++] = p;
    }
  }
  /** The cell index of pool splat `p`, clamped into range. */
  cellOf(a) {
    const t = a * 4, e = this.axisCell(0, this.centers[t]), i = this.axisCell(1, this.centers[t + 1]);
    return (this.axisCell(2, this.centers[t + 2]) * this.dims[1] + i) * this.dims[0] + e;
  }
  axisCell(a, t) {
    const e = Math.floor((t - this.min[a]) / this.cellSize[a]);
    return Math.max(0, Math.min(this.dims[a] - 1, e));
  }
  /**
   * Visits every indexed splat within `radius` (local units) of the local
   * point, calling `visit(poolIndex, distanceSq)`. Cells are pruned by their
   * axis span and each candidate is distance-filtered here, so the callback
   * only ever sees splats truly within the radius.
   */
  forEachWithin(a, t, e, i, s) {
    if (this.count === 0 || i < 0) return;
    const r = i * i, n = [0, 0, 0], c = [0, 0, 0], l = [a, t, e];
    for (let h = 0; h < 3; h++) {
      const d = Math.ceil(i / this.cellSize[h]), f = this.axisCell(h, l[h]);
      n[h] = Math.max(0, f - d), c[h] = Math.min(this.dims[h] - 1, f + d);
    }
    for (let h = n[2]; h <= c[2]; h++)
      for (let d = n[1]; d <= c[1]; d++) {
        const f = (h * this.dims[1] + d) * this.dims[0], g = this.cellStart[f + n[0]], m = this.cellStart[f + c[0] + 1];
        for (let p = g; p < m; p++) {
          const w = this.items[p], v = w * 4, x = this.centers[v] - a, b = this.centers[v + 1] - t, R = this.centers[v + 2] - e, A = x * x + b * b + R * R;
          A <= r && s(w, A);
        }
      }
  }
  /**
   * The nearest indexed splat to the local point within `radius`, or null.
   * Returns its pool index and squared local distance.
   */
  nearest(a, t, e, i) {
    let s = -1, r = 1 / 0;
    return this.forEachWithin(a, t, e, i, (n, c) => {
      c < r && (r = c, s = n);
    }), s < 0 ? null : { poolIndex: s, distSq: r };
  }
}
const Je = 134217728;
function Ti(u) {
  return {
    maxStorageBufferBindingSize: u.limits.maxStorageBufferBindingSize,
    maxBufferSize: u.limits.maxBufferSize,
    // Spec minimum, so an adapter that somehow reports nothing still requests a
    // legal value rather than `undefined` (which requestDevice rejects).
    maxTextureDimension2D: u.limits.maxTextureDimension2D ?? 8192
  };
}
function Qe(u = typeof navigator < "u" ? navigator : void 0) {
  var t;
  if (!u) return !0;
  const a = (t = u.userAgentData) == null ? void 0 : t.platform;
  return typeof a == "string" && a.length > 0 ? a !== "Windows" : /^Win/i.test(u.platform ?? "") ? !1 : !/Windows/i.test(u.userAgent ?? "");
}
function Ii(u = "high-performance", a) {
  return Qe(a) ? { powerPreference: u } : {};
}
function Ke(u) {
  var e, i;
  const a = u.backend;
  if ((a == null ? void 0 : a.isWebGPUBackend) !== !0) return 0;
  const t = (i = (e = a.device) == null ? void 0 : e.limits) == null ? void 0 : i.maxStorageBufferBindingSize;
  return typeof t == "number" && t > 0 ? t : 0;
}
function ti(u, a, t) {
  const e = Ke(u);
  if (e <= 0 || a <= e) return;
  const i = (a / (1024 * 1024)).toFixed(1), s = (e / (1024 * 1024)).toFixed(1), r = (Je / (1024 * 1024)).toFixed(0);
  throw new Error(
    `vlam: storage buffer needs ${i} MiB for ${t.toLocaleString("en-US")} splats, but device maxStorageBufferBindingSize is ${s} MiB (WebGPU default is ${r}). Pass recommendedWebGpuRequiredLimits(adapter) to WebGPURenderer, or lower the splat budget.`
  );
}
function st(u) {
  return typeof u != "string" && u.kind === "compute";
}
function H(u) {
  return st(u) && u.mode === "auto";
}
function Ei(u) {
  return u === "counting" || u === "worker" ? u : u.exactDepth ? "exact" : "radix";
}
function ei(u) {
  if (u === "counting" || u === "worker") return !0;
  if (typeof u != "object" || u === null) return !1;
  const a = u;
  return a.kind === "radix" && typeof a.exactDepth == "boolean" && typeof a.create == "function";
}
function Pt(u, a) {
  if (ei(u)) return;
  const t = typeof u == "string" ? JSON.stringify(u) : typeof u;
  throw new RangeError(
    `${a}: unsupported sortStrategy ${t}. Pass radixSort() or exactSort() from @voluma/vlam/sorting/radix.`
  );
}
const ii = 64, si = 256 * 1024;
function ri(u) {
  const a = u.filter((e) => e.count > 0).map((e) => ({ start: e.start, count: e.count })).sort((e, i) => e.start - i.start), t = [];
  for (const e of a) {
    const i = t.at(-1);
    i && e.start <= i.start + i.count ? t[t.length - 1] = {
      start: i.start,
      count: Math.max(i.count, e.start + e.count - i.start)
    } : t.push(e);
  }
  return t;
}
function ni(u, a, t) {
  const e = [];
  let i = -1;
  const s = (n) => {
    i >= 0 && (e.push({ start: i, count: n - i }), i = -1);
  }, r = Math.min(t, a.length);
  for (let n = 0; n < r; n++)
    u[n] !== a[n] ? i < 0 && (i = n) : s(n);
  return s(r), a.length > t && e.push({ start: t, count: a.length - t }), ri(e);
}
function Z(u) {
  const a = u.sort((e, i) => e.start - i.start), t = [];
  for (const e of a) {
    const i = t[t.length - 1];
    i && e.start <= i.start + i.count ? i.count = Math.max(i.count, e.start + e.count - i.start) : t.push({ start: e.start, count: e.count });
  }
  return t;
}
const oi = 12, ai = 64 * 1024 * 1024, Mt = 8e6, ci = /* @__PURE__ */ new Set([
  "auto-xr",
  "auto-unified-source",
  "auto-source-placement",
  "auto-modifiers"
]);
function Ct(u) {
  const a = Math.max(1, u | 0);
  return a >= 1073741824 ? a : 1 << 32 - Math.clz32(a - 1);
}
const li = {}, y = class y extends S.Mesh {
  constructor(t, e = {}) {
    var O, _, P;
    const i = Ut(e.sortIntervalMs), s = e.shEvaluation ?? "auto";
    if (!["auto", "vertex", "compute"].includes(s))
      throw new RangeError("SplatMesh: invalid shEvaluation.");
    const r = e.projectionStrategy ?? "vertex";
    if (r !== "vertex" && !st(r))
      throw new RangeError("SplatMesh: invalid projectionStrategy.");
    const n = ((O = vt()) == null ? void 0 : O.isMobile) === !0, c = Lt(e.maxStdDev) ?? 3, l = di(e.minSplatSizePx) ?? (n ? 1.5 : 0), h = jt(e.minPixelSize, "minPixelSize"), d = jt(e.minContribution, "minContribution"), f = !("capacity" in t), g = f ? t.count : t.capacity;
    if (g <= 0) throw new Error("SplatMesh capacity must be positive.");
    const m = e.storageMode ?? "editable";
    if (m !== "editable" && m !== "render-only")
      throw new RangeError("SplatMesh: invalid storageMode.");
    if (m === "render-only") {
      if (!f)
        throw new Error('SplatMesh: storageMode "render-only" requires a static SplatData source.');
      if (new.target !== y)
        throw new Error('SplatMesh: storageMode "render-only" does not support subclasses.');
      if (e.pool)
        throw new Error('SplatMesh: storageMode "render-only" does not support a shared pool.');
      if (e.sortStrategy === "worker")
        throw new Error('SplatMesh: storageMode "render-only" does not support worker sorting.');
    }
    Pt(e.sortStrategy ?? "counting", "SplatMesh");
    const p = (e.shBands ?? (dt(e.performanceProfile) === "smooth" ? 0 : qt)) !== 0, w = f ? p ? ((_ = t.shPacked) == null ? void 0 : _.bands) ?? 0 : 0 : e.shBands ?? 0, v = e.pool, x = () => new ue({
      capacity: g,
      floatTextures: e.poolFloatTextures,
      packedShBands: w,
      packedShTextureCount: w === 0 ? 0 : Math.ceil(nt(w) / 4),
      ...e.maxTextureSize === void 0 ? {} : { maxTextureSize: e.maxTextureSize }
    }), b = v !== void 0 && w !== 0 && w !== v.packedShBands && !v.allocatePackedSh(
      w,
      Math.ceil(nt(w) / 4)
    ), R = b ? 0 : w;
    if (b) {
      const B = e[zt] ?? (f ? `${t.format ?? "SplatData"} source` : "dynamic-capacity mesh");
      z(
        `SplatMesh: source ${JSON.stringify(B)} requests packed SH${w}, but the supplied pool provides SH${v.packedShBands}; higher-order SH was disabled for this mesh to preserve the shared-pool memory limit.`
      );
    }
    const A = v === void 0, M = v ?? x();
    if (!f && v === void 0 && Se.initialPoolUpload === "skip-empty")
      for (const T of [
        M.centersTexture,
        M.colorsTexture,
        M.covarianceATexture,
        M.covarianceBTexture,
        ...M.shPackedTextures
      ])
        T.source.dataReady = !1;
    const k = Math.min(
      M.capacity,
      Math.ceil(g / y.DATA_TEXTURE_WIDTH) * y.DATA_TEXTURE_WIDTH
    ), N = M.centersTexture, F = M.colorsTexture, U = M.covarianceATexture, W = M.covarianceBTexture, D = f && t.sh && p ? Qt(
      t.sh.palette,
      t.sh.paletteWidth,
      t.sh.paletteHeight,
      S.FloatType
    ) : null, C = R === 0 ? [] : M.shPackedTextures, V = new S.InstancedBufferGeometry();
    V.setIndex([0, 1, 2, 0, 2, 3]), V.setAttribute(
      "position",
      new S.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)
    );
    const G = new Float32Array(k);
    for (let T = 0; T < k; T++) G[T] = T;
    const q = new S.StorageInstancedBufferAttribute(G, 1);
    V.setAttribute("splatIndex", q), V.instanceCount = 0;
    super(V, new S.NodeMaterial());
    /**
     * Brand shared by every VLAM splat draw (`SplatMesh` and its subclasses, and
     * both unified meshes), for code that must find them in a scene without
     * importing each class.
     */
    o(this, "isSplatDraw", !0);
    /**
     * The storage this mesh draws from. Held rather than inlined because a
     * splat's draw identity is already independent of its pool slot (`splatIndex`
     * indirects every instance), so the pool is a separable concern - see
     * {@link SplatPool}.
     */
    o(this, "pool");
    /** False when the pool was supplied by the caller, and so outlives this mesh. */
    o(this, "ownsPool");
    /** Packed SH bands this mesh may read or write, independent of the pool. */
    o(this, "packedShBandsValue");
    /** True when a supplied pool forced packed SH off for this mesh. */
    o(this, "packedShDowngraded");
    o(this, "splatIndexAttribute");
    o(this, "sourceIndexAttribute");
    o(this, "dataTextures");
    /** True when constructed from a complete SplatData (single fixed range). */
    o(this, "isStatic");
    o(this, "storageModeValue");
    o(this, "renderingOnlyAttributeMirrors");
    o(this, "renderingOnlyExtraTextures");
    o(this, "renderingOnlyExtraTexturesReleased", !1);
    o(this, "releasedCpuBytesValue", 0);
    o(this, "renderingOnlyRenderer", null);
    /** Pick-pipeline validation that must finish before CPU mirrors can be dropped. */
    o(this, "renderingOnlyReleasePreparation", null);
    o(this, "shEvaluation");
    o(this, "shCache", null);
    o(this, "shCacheSh", null);
    o(this, "shCacheRenderer", null);
    o(this, "ShCacheCtor", null);
    o(this, "shCacheLoading", !1);
    o(this, "shCacheFailed", !1);
    o(this, "shEvaluationState", { reason: "not-prepared" });
    /** Constructor-created range, retained for static in-place LOD replacement. */
    o(this, "staticRange");
    /**
     * Rows of the static range ranked most visible first, from
     * {@link SplatData.drawOrder}. Retained only for a budgeted load into a plain
     * `SplatMesh` with its own pool, so a scene budget can shrink it to a prefix
     * ({@link shrinkToBudget}). The active list itself stays in pool order: the
     * sorters do not need importance order, it is rebuilt in pool order on
     * several paths, and pool order keeps the unified gather's reads coherent.
     */
    o(this, "staticDrawOrder", null);
    /** The scene budget this mesh's data was loaded under, if any. */
    o(this, "budgetLink", null);
    o(this, "shEnabled");
    /**
     * Dequantization range for the packed SH, shared by every coefficient.
     * Uniforms rather than constants: the first chunk to arrive supplies it,
     * long after the material is built.
     */
    o(this, "shRange");
    /** Set once the first packed-SH chunk has supplied {@link shRange}. */
    o(this, "shRangeSet", !1);
    /** The pool range locks once; weak keys let evicted chunk lookups be collected. */
    o(this, "shRequantizationLookups", /* @__PURE__ */ new WeakMap());
    /** Whether SH-less rows were neutral-filled before the scene range locked. */
    o(this, "wrotePreLockNeutralSh", !1);
    o(this, "ranges", /* @__PURE__ */ new Map());
    /** Pool rows held by this mesh's ranges, active or not (see {@link drawableFreeSplatCapacity}). */
    o(this, "heldRows", 0);
    o(this, "activeCount", 0);
    /** Count in the last atomically published worker snapshot, not pending CPU state. */
    o(this, "publishedActiveCount", 0);
    /** WebGL2 and explicit WebGPU worker sorts publish texture rows and order together. */
    o(this, "workerPublicationEnabled", !1);
    /** Pooled unified owner, if any. */
    o(this, "pooledOwner", null);
    o(this, "workerPublicationGeneration", 0);
    o(this, "workerSnapshotInFlight", null);
    o(this, "workerPublicationPending", null);
    /**
     * CPU active list changed while a GPU sort still owns `splatIndex`. Keep
     * the previous `instanceCount` and GPU `sourceIndex` until that pass
     * completes and the matching sort can run. Uploading the new list sooner
     * lets the in-flight scatter finish over new indices; advancing the draw
     * count sooner renders a stale permutation (removed splats linger, live
     * ones vanish).
     */
    o(this, "gpuDrawListHeld", !1);
    /**
     * Bumped whenever the resident splat set or its positions change (activate,
     * deactivate, compact) - the signal the lazy spatial-query grid rebuilds on.
     * A depth re-sort reorders the active list but changes neither, so it does
     * not bump this. See {@link queryNearest}.
     */
    o(this, "queryEpoch", 0);
    o(this, "queryGrid", null);
    o(this, "queryGridEpoch", -1);
    /**
     * True when the shared depth-order buffer holds a *secondary* view's order
     * (left by {@link renderView}), so the next primary {@link update} must
     * re-sort even if its camera has not moved. See {@link renderView}.
     */
    o(this, "orderIsForeign", !1);
    /**
     * True while the draw list holds a CPU-worker depth permutation rather than
     * the identity active order. Active-list mutations must then resync the
     * whole drawn prefix instead of patching slots: patching a *permutation*
     * with identity active-list values creates duplicates and drops live splats
     * for every frame until the worker's next order lands (the WebGL2 streamed
     * flicker, ROADMAP L5).
     */
    o(this, "drawListSorted", !1);
    /** CPU timings from the most recent render-preparation update (reset in place per frame). */
    o(this, "updateTimings", {
      activeListMs: 0,
      uploadMs: 0,
      sortSubmitMs: 0,
      stagingTextureAllocations: 0,
      textureCopyCount: 0,
      textureCopyBytes: 0,
      activeListUpdateRanges: 0,
      sortSubmissions: 0,
      sortPasses: 0,
      projectionSubmissions: 0,
      projectionPasses: 0,
      sortSerial: 0,
      sortSubmissionFrame: -1,
      sortAction: "none",
      sortTracking: null,
      sortAcknowledgementMs: null,
      sortInputCount: 0
    });
    // Protected so a unified {@link MergedSplatMesh} subclass can substitute a
    // world-space sort bound (see {@link refreshSortBounds}).
    o(this, "localBounds", new S.Box3().makeEmpty());
    o(this, "boundingSphereLocal", new S.Sphere());
    o(this, "boundsDirty", !0);
    /** See {@link displacementBounds}; a private copy, never the caller's box. */
    o(this, "declaredDisplacementBounds", null);
    /** Scratch for {@link withDisplacementBounds}, so `localBounds` stays grow-only data bounds. */
    o(this, "displacedBoundsScratch", new S.Box3());
    /** Cached {@link getUnifiedSourceView} result; see the invalidation checks there. */
    o(this, "cachedUnifiedView", null);
    o(this, "cachedUnifiedViewMatrixWorld", new S.Matrix4().makeScale(0, 0, 0));
    o(this, "cachedUnifiedViewLocalBounds", new S.Sphere());
    o(this, "cachedUnifiedViewWorldBounds", new S.Sphere());
    /** Row spans written since the last flush, awaiting GPU upload. */
    o(this, "pendingUploadRows", []);
    /**
     * Rows whose core attributes (center, color, covariance) changed but whose
     * packed SH did not ({@link overwriteRangeCore}): uploaded to the core
     * textures only.
     */
    o(this, "pendingCoreOnlyRows", []);
    /** Persistent copy sources avoid allocating four temporary textures per upload region. */
    o(this, "uploadStaging", /* @__PURE__ */ new Map());
    /** Reusable float→half encode buffers keyed like {@link uploadStaging}. */
    o(this, "halfEncodeBuffers", /* @__PURE__ */ new Map());
    /** Opt-in per-splat channels by name; see {@link defineChannel}. */
    o(this, "channels", /* @__PURE__ */ new Map());
    /** Created on the first update, when the renderer backend is known. */
    o(this, "sorter", null);
    o(this, "projectedSorter", null);
    o(this, "projectedPipeline", null);
    /**
     * State of the most recent projected-list submission. Unlike
     * {@link lastSortedState}, this deliberately includes the projection and
     * raster inputs: the compute projector both culls and writes per-splat
     * screen-space data, so a stationary depth key alone is not enough to reuse
     * it safely.
     */
    o(this, "lastProjectedModelView", new S.Matrix4().makeScale(0, 0, 0));
    o(this, "lastProjectedProjection", new S.Matrix4().makeScale(0, 0, 0));
    o(this, "projectedActiveListVersion", -1);
    o(this, "projectedContentRevision", -1);
    o(this, "projectedActiveCount", -1);
    o(this, "projectedViewportX", Number.NaN);
    o(this, "projectedViewportY", Number.NaN);
    o(this, "projectedDofFocusDistance", Number.NaN);
    o(this, "projectedDofAperture", Number.NaN);
    o(this, "projectionStrategyValue");
    /**
     * Auto selection is deliberately made once, never retuned from camera motion.
     * It stays open only while the verdict rests on state the mesh can leave again
     * (see {@link TRANSIENT_AUTO_PROJECTION_REASONS}).
     */
    o(this, "automaticProjectionStrategy", null);
    o(this, "automaticProjectionReason", "auto-pending");
    /** Adapter and device signals of the auto policy; read once, they cannot change for a mesh. */
    o(this, "automaticProjectionDevice", null);
    o(this, "computeProjectionActive", !1);
    o(this, "projectionStrategyState", {
      effective: "vertex",
      reason: "not-prepared"
    });
    o(this, "projectionPipelineFailed", !1);
    /**
     * Set by a unified {@link MergedSplatMesh} subclass before the first sort: makes
     * the WebGPU sorter transform each splat's center to world space by its
     * source's matrix before measuring depth. `null` for an ordinary mesh, whose
     * sorter is byte-identical to before. See `source-transform.ts`.
     */
    o(this, "perSourceSort", null);
    /** Effect hooks folded into the vertex graph; see {@link modifiers}. */
    o(this, "modifierList", []);
    /** Increments when a unified gather must rebuild its source graph. */
    o(this, "graphRevision", 0);
    /** Version for unified work-buffer caching; source pool writes are observable. */
    o(this, "contentRevision", 0);
    /** Material-graph inputs kept for rebuilds when the modifier list changes. */
    o(this, "materialInputs");
    /** Projection focal lengths in pixels; updated every frame. */
    o(this, "focal", E(new S.Vector2()));
    /** Drawing-buffer size in pixels; updated every frame. */
    o(this, "viewport", E(new S.Vector2()));
    o(this, "frustumMargin", E(new S.Vector2()));
    /** Camera position in this mesh's local space, for SH view dependence. */
    o(this, "localCameraPosition", E(new S.Vector3()));
    /** Mesh-local center to clip space, for conservative SH generation culling. */
    o(this, "shViewProjection", E(new S.Matrix4()));
    /**
     * Frontier-cut limit for `foveationMode: 'frontier'` - the maximum
     * `own_size / distance` a splat may have and still draw (Spark's
     * `pixelScaleLimit`). Set each frame to `foveationTargetPx / focalPx` so the
     * cut targets a fixed on-screen size. Unused in `'band'` mode.
     */
    o(this, "pixelScaleLimit", E(0));
    /** Internal draw multiplier for streamed startup reveal gates. */
    o(this, "revealMultiplier", E(1));
    /**
     * Core projected-2D depth of field (live uniforms). Aperture `0` disables.
     * Prefer this over the `depthOfFieldPreset` modifier for camera DoF.
     */
    o(this, "dofFocusDistance", E(10));
    o(this, "dofAperture", E(0));
    o(this, "displayColorModifierValue", null);
    /**
     * Live screen-radius band bounds (px), seeded from
     * {@link SplatMeshOptions.minSplatScreenRadius} / `maxSplatScreenRadius` and
     * moved by {@link setScreenRadiusBand} - so a foveated mesh can widen the band
     * as its LOD cut refines rather than culling the detail the refinement bought.
     */
    o(this, "screenBandMin", E(0));
    o(this, "screenBandMax", E(0));
    /** The pick pass and everything it allocates; see `splat-mesh-picking.ts`. */
    o(this, "picker", new Xe({
      mesh: this,
      isDisposed: () => this.disposed,
      getActiveCount: () => this.workerPublicationEnabled ? this.publishedActiveCount : this.activeCount,
      getViewportSize: () => this.viewport.value,
      getPickVisible: () => this.effectiveVisibility,
      hasSorter: () => this.sorter !== null,
      usesUnculledPickList: () => this.computeProjectionActive || this.unifiedPickVisibility !== null,
      updateWorldMatrix: () => this.updateWorldMatrix(!0, !1),
      prepare: (t, e) => {
        this.cpuStorageReleased || (this.prepareWorkerPublication(e), !this.computeProjectionActive && this.sorter !== null && this.requestSortIfNeeded(t, e)), this.refreshProjectionUniforms(t, e);
      },
      setView: (t, e, i) => this.writeViewUniforms(t, e, i),
      captureView: () => {
        const t = this.viewport.value.clone(), e = this.focal.value.clone(), i = this.frustumMargin.value.clone(), s = this.localCameraPosition.value.clone(), r = this.shViewProjection.value.clone(), n = this.pixelScaleLimit.value;
        return () => {
          this.viewport.value.copy(t), this.focal.value.copy(e), this.frustumMargin.value.copy(i), this.localCameraPosition.value.copy(s), this.shViewProjection.value.copy(r), this.pixelScaleLimit.value = n;
        };
      },
      applyPickGraph: (t) => {
        const e = this.graphInputs(this.materialInputs.textures, this.materialInputs.sh);
        (this.computeProjectionActive || this.unifiedPickVisibility !== null) && (e.pickSource = { indices: this.sourceIndexAttribute, capacity: this.capacity }), pt(t, "pick", e);
      }
    }));
    /**
     * One entry per unified mesh that draws this source, with the visibility that
     * mesh gives it. A source may sit in several unified meshes at once (split
     * views, a mesh being replaced), so ownership is counted rather than held by
     * whichever mesh wrote last.
     */
    o(this, "unifiedClaims", /* @__PURE__ */ new Map());
    /** `Object3D.visible` from before the first unified claim, restored after the last. */
    o(this, "visibleBeforeUnified", !0);
    /** Set by {@link dispose}; subclasses use it to drop late async results. */
    o(this, "disposed", !1);
    /** The renderer this mesh last updated with, so {@link dispose} can free
     * storage-attribute GPU buffers that never sat in a geometry. */
    o(this, "lastRenderer", null);
    o(this, "currentModelView", new S.Matrix4());
    /** Pose components that can actually change the selected sort key. */
    o(this, "currentSortState", new S.Matrix4());
    /** Initialized to an impossible matrix so the first frame always sorts. */
    o(this, "lastSortedState", new S.Matrix4().makeScale(0, 0, 0));
    o(this, "sortScheduler");
    o(this, "sortFrameNumber", 0);
    o(this, "sortSubmissionMarkedFrame", -1);
    /** One-frame queue-headroom hint used before a staged atomic commit. */
    o(this, "deferSortRequestOnce", !1);
    /** Bumped by every active-list mutation; identifies a draw list. */
    o(this, "activeListVersion", 0);
    /** The active list the current depth order was built from. */
    o(this, "sortedActiveListVersion", -1);
    /** Modifiers whose offset the standalone GPU sort key includes; see {@link sortDisplacement}. */
    o(this, "sortDisplacementList", []);
    /** Bumped by {@link invalidateSortDisplacement}; read by a unified owner too. */
    o(this, "sortDisplacementRevision", 0);
    /** {@link sortDisplacementRevision} the current standalone order was built from. */
    o(this, "sortedDisplacementRevision", 0);
    /** Last active-list version whose matching order reached a real draw. */
    o(this, "renderedActiveListVersion", -1);
    /** Active-list version with a post-render notification queued. */
    o(this, "renderedActiveListQueuedVersion", -1);
    o(this, "sortStrategyValue");
    o(this, "sortMetric");
    o(this, "performanceProfileValue");
    /** Gaussian cutoff radius in σ; baked into the material graph. */
    o(this, "maxStdDevValue");
    /** Screen-space minimum splat radius in px; baked into the material graph. */
    o(this, "minSplatSizePx");
    /** Optional contribution culls; unset follows the performance profile. */
    o(this, "minPixelSizeOption");
    o(this, "minContributionOption");
    /** Mip-Splatting 2D antialiasing filter; baked into the material graph. */
    o(this, "antialias");
    /** Format-selected low-pass and opacity-compensation policy. */
    o(this, "projectedFilterProfile");
    /** Emit sRGB colors for gamma-space compositing; baked into the material graph. */
    o(this, "srgbOutput");
    /** Screen-radius cull threshold in px (0 = off); baked into the material graph. */
    o(this, "maxSplatScreenRadius");
    o(this, "minSplatScreenRadius");
    /** `.rad` foveation cut selector; baked into the material graph. */
    o(this, "foveationMode");
    /** Finest on-screen node size (px) the frontier cut may request. */
    o(this, "foveationTargetPx");
    /** Target upper bound on the frontier cut's drawn-splat count. */
    o(this, "foveationDrawBudget");
    /** Rendered major/minor axis-ratio cap (0 = off); baked into the material graph. */
    o(this, "maxSplatAspect");
    /** Spark LOD alpha encoding + merged-node rendering; baked into the material. */
    o(this, "lodAlpha");
    /** Live frontier limit in px; self-adjusts between `foveationTargetPx` (finest)
     * and coarser to hold `foveationDrawBudget`. Feeds `pixelScaleLimit` each frame. */
    o(this, "foveationLimitPx");
    /** Throttle timestamp for the adaptive-limit estimate (ms, `performance.now`). */
    o(this, "lastFoveationAdaptAt", -1 / 0);
    /** Y-up normalization policy; drives the static self-orientation below. */
    o(this, "orientation");
    /** Set once the pool has been checked against the device texture limit. */
    o(this, "textureLimitChecked", !1);
    /** Obsolete addresses were cleared centrally before this tenant rebuilds. */
    o(this, "rebuildingCompactedPool", !1);
    if (this.shEvaluation = s, this.projectionStrategyValue = r, this.pool = M, this.ownsPool = A, this.packedShBandsValue = R, this.packedShDowngraded = b, M.register(this), this.sortScheduler = new Ue(i, n), this.sortStrategyValue = e.sortStrategy ?? "counting", this.sortMetric = e.sortMetric ?? "depth", this.performanceProfileValue = dt(e.performanceProfile), this.maxStdDevValue = c, this.minSplatSizePx = l, this.minPixelSizeOption = h, this.minContributionOption = d, this.antialias = e.antialias ?? (f ? t.antialias ?? !1 : !1), this.projectedFilterProfile = e.projectedFilterProfile ?? "default", this.srgbOutput = e.srgbOutput ?? !1, this.maxSplatScreenRadius = ht(e.maxSplatScreenRadius), this.minSplatScreenRadius = ht(e.minSplatScreenRadius), this.screenBandMin.value = this.minSplatScreenRadius, this.screenBandMax.value = this.maxSplatScreenRadius, this.foveationMode = Ht(e.foveationMode), this.foveationTargetPx = fi(e.foveationTargetPx), this.foveationDrawBudget = gi(e.foveationDrawBudget), this.foveationLimitPx = this.foveationTargetPx, this.maxSplatAspect = ht(e.maxSplatAspect), this.lodAlpha = e.lodAlpha ?? !1, this.orientation = e.orientation ?? "y-up", this.splatIndexAttribute = q, this.sourceIndexAttribute = He(k), this.dataTextures = M.coreTextures, this.isStatic = f, this.storageModeValue = m, this.renderingOnlyAttributeMirrors = m === "render-only" ? new Kt([this.splatIndexAttribute, this.sourceIndexAttribute]) : null, this.shEnabled = D !== null, this.shRange = { min: ft(), max: ft() }, this.frustumCulled = !1, D && (this.dataTextures = [...this.dataTextures, D]), C.length > 0 && (this.dataTextures = [...this.dataTextures, ...C]), this.renderingOnlyExtraTextures = m === "render-only" ? this.dataTextures.filter((T) => !this.pool.isPoolTexture(T)) : [], this.renderingOnlyExtraTexturesReleased = this.renderingOnlyExtraTextures.length === 0, this.materialInputs = {
      textures: { centersTexture: N, colorsTexture: F, covarianceATexture: U, covarianceBTexture: W },
      sh: f && t.sh && D ? { mode: "palette", bands: t.sh.bands, paletteTexture: D } : R !== 0 ? {
        mode: "packed",
        bands: R,
        textures: C,
        range: this.shRange
      } : null
    }, this.buildMaterial(this.materialInputs.textures, this.materialInputs.sh), f) {
      if (this.staticRange = this.appendRangeWithState(t, !0), t.drawOrder) {
        if (t.drawOrder.length !== t.count)
          throw new RangeError("SplatMesh: drawOrder must hold one entry per splat.");
        new.target === y && A && m === "editable" && (this.staticDrawOrder = t.drawOrder);
      }
      A && (this.pendingUploadRows = []), this.poolFloatTextures === "float16" && this.syncHalfFloatPoolImages();
      const T = this.orientation === "y-up" ? ve(t.format) : null;
      T && (this.matrix.copy(T), this.matrix.decompose(this.position, this.quaternion, this.scale), this.matrixWorldNeedsUpdate = !0), this.budgetLink = ge(t) ?? null, (P = this.budgetLink) == null || P.attach(this);
    }
  }
  /**
   * Pool index → this mesh's packed active-list slot. Lives on the pool: it is
   * keyed by pool index, so a per-mesh copy would span the whole pool and
   * several meshes sharing one would each pay for all of it. A row has one
   * owner at a time, so the single array is unambiguous.
   */
  get activeSlotByPoolIndex() {
    return this.pool.activeSlotByPoolIndex;
  }
  /**
   * Ensures the shared pool has `rows` free rows, asking sibling tenants to
   * shed rows they hold beyond their share. Returns whether they are free.
   */
  reclaimSharedPoolRows(t) {
    return this.pool.freeRows >= t ? !0 : this.pool.reclaimRows(this, t) >= t;
  }
  /** Rows in the pool backing this mesh. */
  get poolRows() {
    return this.pool.rows;
  }
  get centersTexture() {
    return this.pool.centersTexture;
  }
  get backing() {
    return this.pool.backing;
  }
  get freeRowSpans() {
    return this.pool.freeRowSpans;
  }
  set freeRowSpans(t) {
    this.pool.freeRowSpans = t;
  }
  get poolFloatTextures() {
    return this.pool.floatTextures;
  }
  /** Bands of per-splat (non-palette) SH this mesh stores; 0 when disabled. */
  get packedShBands() {
    return this.packedShBandsValue;
  }
  get shPackedTextures() {
    return this.packedShBands === 0 ? [] : this.pool.shPackedTextures;
  }
  /**
   * Records the renderer before a streamed reschedule mutates the active list,
   * so WebGPU counting/radix paths do not write an unsorted CPU draw list
   * while {@link sorter} is still null.
   */
  noteRenderer(t) {
    this.lastRenderer = t;
  }
  /**
   * Higher-order SH bands this mesh actually renders (0 when it has none),
   * whatever the source: a static mesh's palette shN, or per-splat SH in a
   * dynamic pool. Reflects what was resolved at construction, not what was
   * asked for - useful for a debug readout.
   */
  get shBands() {
    var t;
    return ((t = this.materialInputs.sh) == null ? void 0 : t.bands) ?? 0;
  }
  /** CPU scene-storage lifetime selected at construction. */
  get storageMode() {
    return this.storageModeValue;
  }
  /** Bytes of mesh-owned CPU scene storage released after WebGPU upload. */
  get releasedCpuBytes() {
    return this.releasedCpuBytesValue;
  }
  /** Whether a render-only mesh has released every eligible CPU mirror. */
  get cpuStorageReleased() {
    var t;
    return this.storageModeValue === "render-only" && this.pool.cpuMirrorsReleased && this.renderingOnlyExtraTexturesReleased && ((t = this.renderingOnlyAttributeMirrors) == null ? void 0 : t.settled) === !0;
  }
  /**
   * The contribution-culling profile currently in effect (resolved at
   * construction, or the last {@link setPerformanceProfile} value).
   */
  get performanceProfile() {
    return this.performanceProfileValue;
  }
  /** Resolved on-screen diameter cull in px (0 = off). */
  get minPixelSize() {
    return this.resolvedContributionCulls().minPixelSize;
  }
  /** Resolved opacity × major × minor cull (0 = off). */
  get minContribution() {
    return this.resolvedContributionCulls().minContribution;
  }
  resolvedContributionCulls() {
    return Xt({
      minPixelSize: this.minPixelSizeOption,
      minContribution: this.minContributionOption,
      performanceProfile: this.performanceProfileValue
    });
  }
  /** Selected sorting strategy. WebGL2 always uses the worker fallback. */
  get sortStrategy() {
    return this.sortStrategyValue;
  }
  /** Requested experimental projection strategy. */
  get projectionStrategy() {
    return this.projectionStrategyValue;
  }
  /** Resolved strategy and fallback reason after the most recent update. */
  get projectionStrategyStatus() {
    return this.projectionStrategyState;
  }
  /** Additional projected-list and projected-sorter memory, excluding SH cache storage. */
  get projectionMemoryBytes() {
    return this.projectionStrategyValue === "vertex" || H(this.projectionStrategyValue) && this.automaticProjectionStrategy !== "compute" ? { steadyGpu: 0, peakCpuAndGpu: 0 } : this.projectionStrategyValue.estimateMemoryBytes(this.capacity);
  }
  /** Asynchronously reads the last GPU-visible count for benchmark diagnostics. */
  async readGpuVisibleSplatCount() {
    const t = this.projectedPipeline;
    return t ? await t.readVisibleCount() : null;
  }
  /** GPU submission counters for projection benchmark attribution. */
  get projectionDispatchCounts() {
    var i, s;
    const t = ((i = this.projectedPipeline) == null ? void 0 : i.projectionDispatches) ?? 0, e = ((s = this.projectedSorter) == null ? void 0 : s.submissionCount) ?? 0;
    return { projection: t, cull: t, sort: e };
  }
  /**
   * Replaces the sorter without reloading scene data. The latest request wins.
   * Resolves once selected, with the new sort submitted on the next update,
   * even at rest.
   */
  async setSortStrategy(t) {
    var s, r, n, c, l;
    if (Pt(t, "SplatMesh.setSortStrategy"), this.storageModeValue === "render-only" && t === "worker")
      throw new Error("SplatMesh.setSortStrategy: worker sorting requires editable CPU storage.");
    if (this.disposed || t === this.sortStrategyValue) return;
    this.invalidateWorkerPublications();
    const e = this.usesCpuDrawList();
    this.setComputeProjectionActive(!1), (s = this.sorter) == null || s.dispose(), this.sorter = null, (r = this.projectedSorter) == null || r.dispose(), this.projectedSorter = null, (n = this.projectedPipeline) == null || n.dispose(), this.projectedPipeline = null, this.sortStrategyValue = t, ((l = (c = this.lastRenderer) == null ? void 0 : c.backend) == null ? void 0 : l.isWebGPUBackend) === !0 && t !== "worker" && (this.workerPublicationEnabled = !1), e !== this.usesCpuDrawList() && (this.drawListSorted = !1, this.rebuildActiveList()), this.invalidateSort();
  }
  /**
   * Changes contribution culling without changing scene data or persisted
   * settings.
   *
   * Mutator convention: state that is plain data is a property (get/set pair);
   * a `setX` method exists where the write has behavior - this one rebuilds the
   * material graph, {@link StreamedSplatMesh.setBudget} returns its clamp.
   * Every mutator has a matching readable property.
   */
  setPerformanceProfile(t) {
    t !== this.performanceProfileValue && (this.performanceProfileValue = t, this.resetProjectedPipeline(), this.rebuildGraph());
  }
  /**
   * Gaussian cutoff radius currently in effect, in standard deviations.
   * Resolved at construction, or the last {@link setMaxStdDev} value.
   */
  get maxStdDev() {
    return this.maxStdDevValue;
  }
  /**
   * Changes the Gaussian cutoff without changing scene data.
   *
   * Lowering it shrinks every quad and is the main fill-rate lever in a busy
   * view; raising it restores the faint outer tail. Rebuilds the material
   * graph, same convention as {@link setPerformanceProfile}.
   */
  setMaxStdDev(t) {
    const e = Lt(t);
    e === void 0 || e === this.maxStdDevValue || (this.maxStdDevValue = e, this.resetProjectedPipeline(), this.cachedUnifiedView = null, this.rebuildGraph());
  }
  /**
   * Copies a decoded scene (or chunk) into the pool and activates it.
   * Ranges are row-aligned in the pool textures, so each allocation may
   * round up to the next multiple of the texture width internally.
   *
   * @returns A handle to pass to {@link removeRange}.
   * @throws {Error} when the remaining pool capacity cannot fit the range, or
   *   when the range would push this mesh past its own `capacity` of active
   *   splats. A mesh on a shared pool sizes its draw list by its own
   *   `{ capacity }`, not by the pool, so the latter can fail long before the
   *   pool runs out of rows. Either way nothing is allocated.
   */
  appendRange(t) {
    return this.assertEditableStorage("appendRange"), this.appendRangeWithState(t, !0);
  }
  /** Appends uploaded data without exposing it to draw/sort until activated. */
  appendInactiveRange(t) {
    return this.appendRangeWithState(t, !1);
  }
  /** Appends data into a fixed-capacity inactive range. */
  appendInactivePage(t, e) {
    return this.appendRangeWithState(t, !1, e);
  }
  /** Reserves an inactive pool range whose data can be filled over multiple frames. */
  reserveInactiveRange(t) {
    if (!Number.isInteger(t) || t < 0)
      throw new RangeError("SplatMesh.reserveInactiveRange: count must be a non-negative integer.");
    if (t === 0) {
      const c = Object.freeze({ count: 0 });
      return this.ranges.set(c, { startRow: 0, rowCount: 0, start: 0, count: 0, active: !1 }), c;
    }
    this.assertDrawCapacity("reserveInactiveRange", t, 0);
    const e = y.DATA_TEXTURE_WIDTH, i = Math.ceil(t / e), s = mt(this.freeRowSpans, i, this.poolRows), r = s * e, n = Object.freeze({ count: t });
    this.ranges.set(n, { startRow: s, rowCount: i, start: r, count: t, active: !1 }), this.heldRows += i;
    for (const c of this.channels.values())
      c.backing.fill(c.fill, r, r + i * e), c.pendingRows.push({ start: s, count: i });
    return n;
  }
  /** Writes one contiguous segment of a reserved inactive range. */
  writeInactiveRange(t, e, i) {
    const s = this.ranges.get(t);
    if (!s) throw new Error("SplatMesh.writeInactiveRange: unknown range handle.");
    if (s.active) throw new Error("SplatMesh.writeInactiveRange: range is already active.");
    if (!Number.isInteger(i) || i < 0 || i + e.count > s.count)
      throw new RangeError("SplatMesh.writeInactiveRange: write exceeds the reserved range.");
    if (e.count === 0) return;
    this.warnOnIgnoredSh(e, "writeInactiveRange");
    const r = s.start + i;
    this.writeSplatRows(r, e);
    const n = y.DATA_TEXTURE_WIDTH, c = Math.floor(r / n), l = Math.floor((r + e.count - 1) / n);
    this.markRowsWritten(c, l - c + 1), X.setFromArray(e.positions), this.localBounds.union(X), this.boundsDirty = !0;
  }
  /**
   * Overwrites splats at `offset` within a range **in place** - unlike
   * {@link writeInactiveRange} this allows an *active* range, so the frontier
   * page table can page individual slots of its always-active slab. Queues the
   * touched rows for upload; the caller must {@link invalidateSort} once per
   * batch since splat depths changed.
   */
  overwriteRangeData(t, e, i) {
    const s = this.ranges.get(t);
    if (!s) throw new Error("SplatMesh.overwriteRangeData: unknown range handle.");
    if (!Number.isInteger(i) || i < 0 || i + e.count > s.count)
      throw new RangeError("SplatMesh.overwriteRangeData: write exceeds the range.");
    if (e.count === 0) return;
    this.warnOnIgnoredSh(e, "overwriteRangeData");
    const r = s.start + i;
    this.writeSplatRows(r, e);
    const n = y.DATA_TEXTURE_WIDTH, c = Math.floor(r / n), l = Math.floor((r + e.count - 1) / n);
    this.markRowsWritten(c, l - c + 1);
    const h = this.localBounds.min, d = this.localBounds.max;
    let f = h.x, g = h.y, m = h.z, p = d.x, w = d.y, v = d.z;
    const x = e.positions;
    for (let b = 0; b < x.length; b += 3) {
      const R = x[b], A = x[b + 1], M = x[b + 2];
      f = Math.min(f, R), g = Math.min(g, A), m = Math.min(m, M), p = Math.max(p, R), w = Math.max(w, A), v = Math.max(v, M);
    }
    if (h.set(f, g, m), d.set(p, w, v), this.boundsDirty = !0, this.tracksActivePoolSlots()) {
      for (let b = r; b < r + e.count; b++)
        if (this.activeSlotByPoolIndex[b] !== 4294967295) {
          this.contentRevision++;
          break;
        }
    }
  }
  /**
   * {@link overwriteRangeData} for the core attributes only: centers, colors
   * (with opacity) and covariances are written in place and their rows queued
   * for the core textures, while the splats' packed SH words stay as they are
   * and are not re-uploaded. For animated content whose view-dependent color
   * is fixed while it moves (a 4DGS clip within one section), this saves the
   * larger half of every frame's upload. `data.shPacked` is ignored. The
   * caller must {@link invalidateSort} once per batch.
   */
  overwriteRangeCore(t, e, i) {
    const s = this.ranges.get(t);
    if (!s) throw new Error("SplatMesh.overwriteRangeCore: unknown range handle.");
    if (!Number.isInteger(i) || i < 0 || i + e.count > s.count)
      throw new RangeError("SplatMesh.overwriteRangeCore: write exceeds the range.");
    if (e.count === 0) return;
    const r = s.start + i;
    this.writeSplatRows(r, e, !1);
    const n = y.DATA_TEXTURE_WIDTH, c = Math.floor(r / n), l = Math.floor((r + e.count - 1) / n) - c + 1;
    this.workerPublicationEnabled ? this.markRowsWritten(c, l) : this.pendingCoreOnlyRows.push({ start: c, count: l }), X.setFromArray(e.positions), this.localBounds.union(X), this.boundsDirty = !0, s.active && this.contentRevision++;
  }
  /**
   * Existing CPU mirrors and absolute pool start for an owned range.
   * @internal
   */
  poolRangeBacking(t) {
    const e = this.ranges.get(t);
    if (!e) throw new Error("SplatMesh.poolRangeBacking: unknown range handle.");
    return { start: e.start, backing: this.backing };
  }
  /**
   * Zeros splats `[offset, offset + count)` of a range so they draw nothing
   * (zero covariance → degenerate quad, zero color). Used to free frontier slab
   * slots that leave the frontier. Queues the rows for upload.
   */
  degenerateRange(t, e, i) {
    const s = this.ranges.get(t);
    if (!s) throw new Error("SplatMesh.degenerateRange: unknown range handle.");
    if (i <= 0) return;
    if (!Number.isInteger(e) || e < 0 || e + i > s.count)
      throw new RangeError("SplatMesh.degenerateRange: range out of bounds.");
    const r = s.start + e, { centers: n, colors: c, covarianceA: l, covarianceB: h } = this.backing;
    n.fill(0, r * 4, (r + i) * 4), c.fill(0, r * 4, (r + i) * 4), l.fill(0, r * 4, (r + i) * 4), h.fill(0, r * 4, (r + i) * 4);
    const d = y.DATA_TEXTURE_WIDTH, f = Math.floor(r / d), g = Math.floor((r + i - 1) / d);
    this.markRowsWritten(f, g - f + 1), this.contentRevision++;
  }
  /**
   * Copies one chunk's splats into the pool's backing arrays at `destination`.
   * Shared by the append and staged-write paths, which differ only in where
   * the rows come from and when they are activated.
   */
  writeSplatRows(t, e, i = !0) {
    const { centers: s, colors: r, covarianceA: n, covarianceB: c } = this.backing;
    te(this.centersTexture, r, t, e.colors, e.count);
    const l = e.count, h = e.positions, d = e.covariances, f = this.shEnabled && e.sh ? e.sh.labels : null, g = e.frontierParent ?? null;
    for (let m = 0; m < l; m++) {
      const p = (t + m) * 4, w = m * 3, v = m * 6;
      s[p + 0] = h[w + 0], s[p + 1] = h[w + 1], s[p + 2] = h[w + 2], n[p + 0] = d[v + 0], n[p + 1] = d[v + 1], n[p + 2] = d[v + 2], n[p + 3] = d[v + 3], c[p + 0] = d[v + 4], c[p + 1] = d[v + 5], c[p + 2] = f ? f[m] : 0, c[p + 3] = g ? g[m] : 0;
    }
    i && this.writePackedSh(t, e);
  }
  /**
   * Scatters a chunk's packed SH words into the per-group pool textures.
   *
   * A chunk without SH still writes: pool rows are reused, so leaving the
   * previous occupant's words behind would give a DC-only chunk somebody
   * else's view-dependent color. Zero is not neutral (the range is signed and
   * rarely symmetric), so the code for "0.0" in this scene's range is.
   */
  writePackedSh(t, e) {
    if (this.packedShBands === 0) return;
    const i = this.backing.shPacked, s = nt(this.packedShBands), r = e.shPacked;
    if (r && r.bands === this.packedShBands) {
      this.applyShRange(r);
      const c = this.currentShRange(), l = c !== null && !pe(r.range, c);
      let h = l ? this.shRequantizationLookups.get(r.range) : void 0;
      l && !h && (h = fe(r.range, c), this.shRequantizationLookups.set(r.range, h));
      for (let d = 0; d < e.count; d++)
        for (let f = 0; f < s; f++) {
          const g = r.packed[d * s + f];
          i[f >> 2][(t + d) * 4 + (f & 3)] = h ? h[0][g & 2047] | h[1][g >>> 11 & 1023] | h[2][g >>> 21] : g;
        }
      return;
    }
    this.shRangeSet || (this.wrotePreLockNeutralSh = !0);
    const n = this.neutralShWord();
    for (let c = 0; c < e.count; c++)
      for (let l = 0; l < s; l++)
        i[l >> 2][(t + c) * 4 + (l & 3)] = n;
  }
  /**
   * Adopts the first packed-SH chunk's dequantization range as the scene's one
   * pool uniform. LCC/`.rad` chunks already share one range; a streamed SOG
   * chunk measures its own extent, so later chunks are requantized into this
   * one at write time ({@link writePackedSh}) rather than ignored.
   */
  applyShRange(t) {
    if (!this.shRangeSet && (this.shRange.min.value.set(t.range.min[0], t.range.min[1], t.range.min[2]), this.shRange.max.value.set(t.range.max[0], t.range.max[1], t.range.max[2]), this.shRangeSet = !0, this.wrotePreLockNeutralSh)) {
      const e = this.neutralShWord();
      for (const i of this.backing.shPacked) i.fill(e);
      this.markRowsWritten(0, this.poolRows), this.wrotePreLockNeutralSh = !1;
    }
  }
  /** The scene's locked packed-SH range as a plain tuple, or null if unset. */
  currentShRange() {
    if (!this.shRangeSet) return null;
    const { min: t, max: e } = this.shRange;
    return {
      min: [t.value.x, t.value.y, t.value.z],
      max: [e.value.x, e.value.y, e.value.z]
    };
  }
  /** The packed word decoding to 0 in every channel under the scene's range. */
  neutralShWord() {
    const t = this.currentShRange();
    return t ? me(t) : 0;
  }
  /** Warns once per call site when a source's SH cannot be stored. */
  warnOnIgnoredSh(t, e) {
    t.sh && !this.isStatic && z(
      `SplatMesh.${e}: palette shN data on appended ranges is ignored in dynamic-capacity mode (per-file palettes cannot be merged into a shared pool).`
    ), t.shPacked && this.packedShBands === 0 && !this.packedShDowngraded && z(
      `SplatMesh.${e}: per-splat SH was supplied but the pool has none allocated ` + (this.isStatic ? "(the static source had no `shPacked` at construction)." : "(construct the mesh with `shBands` to store it).")
    );
  }
  /** Atomically includes or excludes a resident range on the next active-list rebuild. */
  setRangeActive(t, e) {
    const i = this.ranges.get(t);
    if (!i) throw new Error("SplatMesh.setRangeActive: unknown range handle.");
    i.active !== e && (e ? this.activateRecord(i) : this.deactivateRecord(i), i.active = e, this.contentRevision++);
  }
  /**
   * Activates only the first `prefix` splats of a range (see
   * {@link RangeRecord.activePrefix}). The page-table slab keeps its used slots
   * densely packed at the front, so this bounds per-frame sorting and vertex
   * work to the *drawn* frontier instead of the whole pool-sized slab. Write
   * APIs (`overwriteRangeData` / `degenerateRange`) still address the full range.
   */
  setRangeActivePrefix(t, e) {
    const i = this.ranges.get(t);
    if (!i) throw new Error("SplatMesh.setRangeActivePrefix: unknown range handle.");
    const s = Math.max(0, Math.min(i.count, Math.floor(e))), r = i.active ? i.activePrefix ?? i.count : 0;
    s !== r && (this.assertDrawCapacity("setRangeActivePrefix", s, this.activeCount - r), i.active && (this.deactivateRecord(i), i.active = !1), i.activePrefix = s, s > 0 && (i.active = !0, this.activateRecord(i)), this.contentRevision++);
  }
  /**
   * Replaces the drawn pool indices for an immutable static hierarchy.
   *
   * This is intentionally narrower than the range API: subclasses may select
   * an arbitrary hierarchy frontier, but the referenced pool rows must remain
   * resident for the lifetime of the mesh.
   */
  replaceActiveIndices(t) {
    const e = this.sourceIndexAttribute.array;
    if (t.length > e.length)
      throw new RangeError("SplatMesh.replaceActiveIndices: frontier exceeds pool capacity.");
    const i = this.activeCount;
    let s = ni(e, t, i);
    const r = s.reduce(
      (l, h) => l + h.count * Uint32Array.BYTES_PER_ELEMENT,
      0
    ), n = s.length > ii || r > si;
    n && (s = Math.max(i, t.length) > 0 ? [{ start: 0, count: Math.max(i, t.length) }] : []);
    const c = this.tracksActivePoolSlots();
    if (!c)
      return e.set(t), this.activeCount = t.length, n && (this.sourceIndexAttribute.clearUpdateRanges(), this.splatIndexAttribute.clearUpdateRanges()), this.commitActiveListMutationRanges(s), this.queryEpoch++, this.contentRevision++, this.activeListVersion;
    this.clearActiveSlotMap(e, i);
    for (let l = 0; l < t.length; l++) {
      const h = t[l];
      if (h >= this.pool.capacity)
        throw new RangeError(
          "SplatMesh.replaceActiveIndices: frontier contains an invalid pool index."
        );
      if (c && this.activeSlotByPoolIndex[h] !== 4294967295)
        throw new Error(
          "SplatMesh.replaceActiveIndices: frontier contains duplicate pool indices."
        );
      e[l] = h, c && (this.activeSlotByPoolIndex[h] = l);
    }
    return this.activeCount = t.length, n && (this.sourceIndexAttribute.clearUpdateRanges(), this.splatIndexAttribute.clearUpdateRanges()), this.commitActiveListMutationRanges(s), this.queryEpoch++, this.contentRevision++, this.activeListVersion;
  }
  /** Whether arbitrary active-index replacements need a reverse pool-slot map. */
  tracksActivePoolSlots() {
    return !0;
  }
  /** @internal Hands the worker publication to `unified/pooled`. */
  adoptPooledPublication(t) {
    if (this.pooledOwner && this.pooledOwner !== t)
      throw new Error("SplatMesh: already drawn by another pooled unified mesh.");
    return this.pooledOwner = t, this.invalidateWorkerPublications(), this.enableWorkerPublicationBoundary(), {
      capture: () => this.captureWorkerPublication(!1),
      queue: (e) => {
        var i;
        return this.queueWorkerPublication(e, Tt), ((i = this.workerPublicationPending) == null ? void 0 : i.snapshot.generation) === e;
      },
      restore: (e) => this.restoreWorkerPublication(e),
      discard: () => this.invalidateWorkerPublications(),
      publish: (e) => {
        const i = this.workerPublicationPending !== null;
        return this.prepareWorkerPublication(e, !0), this.geometry.instanceCount = 0, i;
      },
      release: () => {
        this.pooledOwner === t && (this.pooledOwner = null, this.invalidateWorkerPublications(), this.publishedActiveCount = 0, this.geometry.instanceCount = 0, this.sortedActiveListVersion = -1, this.invalidateSort());
      }
    };
  }
  /** Called when a matching order has been installed and is ready to draw. */
  onActiveListReady(t) {
  }
  /** Called from a microtask after the matching order has actually rendered. */
  onActiveListRendered(t) {
  }
  /**
   * Called when unified rendering tried to publish an older active list.
   * The in-flight candidate stays queued; a later matching gather/sort acks it.
   */
  onActiveListSuperseded(t) {
  }
  /**
   * Unified rendering has submitted this mesh's current indices with a matching
   * sort. Receipt of a source view is not, by itself, publication.
   *
   * A token that does not match the live active list is ignored. Subclasses
   * must not drop the in-flight candidate: the next matching unified frame
   * still has to acknowledge that live generation.
   */
  notifyUnifiedPublication(t = this.activeListVersion) {
    if (!this.disposed) {
      if (t !== this.activeListVersion) {
        this.onActiveListSuperseded(t);
        return;
      }
      this.onActiveListRendered(t);
    }
  }
  /** Fast identity-frontier variant that avoids allocating a large index array. */
  replaceActivePrefix(t) {
    const e = this.sourceIndexAttribute.array, i = Math.max(0, Math.min(e.length, Math.floor(t))), s = this.activeCount;
    this.clearActiveSlotMap(e, s);
    for (let r = 0; r < i; r++)
      e[r] = r, this.activeSlotByPoolIndex[r] = r;
    this.activeCount = i, this.commitActiveListMutation(0, Math.max(s, i)), this.queryEpoch++, this.contentRevision++;
  }
  /** Replaces a static mesh's resident cut without increasing its fixed pool allocation. */
  replaceStaticData(t) {
    if (!this.isStatic || !this.staticRange)
      throw new Error("SplatMesh.replaceStaticData: mesh was not constructed from static data.");
    if (t.count > this.capacity)
      throw new RangeError("SplatMesh.replaceStaticData: cut exceeds pool capacity.");
    this.overwriteRangeData(this.staticRange, t, 0), this.setRangeActivePrefix(this.staticRange, t.count), this.invalidateSort();
  }
  appendRangeWithState(t, e, i = t.count) {
    if (!Number.isInteger(i) || i < t.count)
      throw new RangeError("SplatMesh.appendRange: reserved capacity must fit the data.");
    if (t.count === 0) {
      const d = Object.freeze({ count: 0 });
      return this.ranges.set(d, { startRow: 0, rowCount: 0, start: 0, count: 0, active: e }), d;
    }
    this.assertDrawCapacity("appendRange", i, e ? this.activeCount : 0);
    const s = y.DATA_TEXTURE_WIDTH, r = Math.ceil(i / s), n = mt(this.freeRowSpans, r, this.poolRows), c = n * s;
    this.warnOnIgnoredSh(t, "appendRange"), this.writeSplatRows(c, t);
    const l = Object.freeze({ count: i }), h = { startRow: n, rowCount: r, start: c, count: i, active: e };
    this.ranges.set(l, h), this.heldRows += r, this.markRowsWritten(n, r);
    for (const d of this.channels.values())
      d.backing.fill(d.fill, c, c + r * s), d.pendingRows.push({ start: n, count: r });
    return X.setFromArray(t.positions), this.localBounds.union(X), this.boundsDirty = !0, e && this.activateRecord(h), e && this.contentRevision++, l;
  }
  /**
   * Deactivates a previously appended range and frees its pool rows for
   * reuse. The bounding sphere used for depth quantization stays a
   * conservative superset until new ranges grow it again.
   */
  removeRange(t) {
    this.assertEditableStorage("removeRange");
    const e = this.ranges.get(t);
    if (!e) throw new Error("SplatMesh.removeRange: unknown range handle.");
    e.active && this.deactivateRecord(e), this.ranges.delete(t), e.rowCount > 0 && (this.freeRowSpans = ee(this.freeRowSpans, e.startRow, e.rowCount), this.heldRows -= e.rowCount), e.active && this.contentRevision++;
  }
  /** Maximum number of splats the pool can hold (row-aligned internally). */
  get capacity() {
    return this.poolRows * y.DATA_TEXTURE_WIDTH;
  }
  /** Number of splats currently active (drawn and depth-sorted). */
  get activeSplatCount() {
    return this.activeCount;
  }
  /** @internal {@link SplatBudgetTenant}: the splats this mesh holds for its scene budget. */
  get budgetedSplatCount() {
    var t;
    return this.staticRange ? ((t = this.ranges.get(this.staticRange)) == null ? void 0 : t.count) ?? 0 : 0;
  }
  /** @internal {@link SplatBudgetTenant}: whether {@link shrinkToBudget} can free splats. */
  get budgetShrinkable() {
    const t = this.staticRange ? this.ranges.get(this.staticRange) : void 0;
    return this.staticDrawOrder !== null && t !== void 0 && t.start === 0 && !this.disposed && this.pooledOwner === null && this.pool.tenantCount === 1 && !this.pool.cpuMirrorsReleased;
  }
  /**
   * @internal {@link SplatBudgetTenant}: shrinks a budgeted static mesh to its
   * `count` most visible splats - a prefix of its {@link SplatData.drawOrder} -
   * and reallocates its pool textures and CPU backing at the smaller size.
   * Returns the count it now holds, unchanged when it cannot shrink (no draw
   * order, a shared or render-only pool, a subclass). Lossy and synchronous;
   * the per-mesh draw-list attributes keep their original size.
   */
  shrinkToBudget(t) {
    var m;
    const e = this.budgetedSplatCount, i = Math.max(0, Math.min(e, Math.floor(t))), s = this.staticDrawOrder, r = this.staticRange ? this.ranges.get(this.staticRange) : void 0;
    if (i >= e || !this.budgetShrinkable || !s || !r) return e;
    const n = new Uint32Array(e).fill(4294967295);
    for (let p = 0; p < i; p++) n[s[p]] = 0;
    let c = 0;
    for (let p = 0; p < e; p++) n[p] === 0 && (n[p] = c++);
    const l = (p, w) => {
      for (let v = 0; v < e; v++) {
        const x = n[v];
        if (x === 4294967295 || x === v) continue;
        const b = v * w, R = x * w;
        for (let A = 0; A < w; A++) p[R + A] = p[b + A];
      }
    }, h = this.backing;
    l(h.centers, 4), l(h.colors, 4), l(h.covarianceA, 4), l(h.covarianceB, 4);
    for (const p of h.shPacked) l(p, 4);
    for (const p of this.channels.values()) l(p.backing, 1);
    const d = new Uint32Array(i);
    for (let p = 0; p < i; p++) d[p] = n[s[p]];
    const f = y.DATA_TEXTURE_WIDTH, g = Math.max(1, Math.ceil(i / f));
    this.pool.shrinkRows(g);
    for (const p of this.channels.values())
      p.backing = p.backing.slice(0, g * f), ie(p.texture, p.backing, f, g), p.pendingRows = [];
    return this.poolFloatTextures === "float16" && this.syncHalfFloatPoolImages(), r.count = i, r.rowCount = g, this.staticDrawOrder = d, this.invalidateWorkerPublications(!1), this.pendingUploadRows = [], this.pendingCoreOnlyRows = [], this.workerPublicationEnabled && i > 0 && this.markRowsWritten(0, g), (m = this.shCache) == null || m.invalidate(), this.invalidateProjectedSortCache(), this.rebuildActiveList(), (this.gpuDrawListHeld || this.workerPublicationEnabled) && (this.publishedActiveCount = 0, this.geometry.instanceCount = 0), this.queryEpoch++, this.contentRevision++, i;
  }
  /**
   * Draw slots this mesh owns: the most splats it can have active at once.
   * Sized from the `{ capacity }` the mesh was constructed with (rounded up to
   * whole rows), which on a shared pool is smaller than {@link capacity}.
   * Subclasses that decide whether data can ever fit must check this, not
   * {@link capacity}: appends past it throw.
   */
  get drawCapacity() {
    return this.sourceIndexAttribute.array.length;
  }
  /**
   * Throws before any state changes when `count` more active splats on top of
   * `activeCount` would overflow this mesh's draw list. Validation only: the
   * per-mesh `sourceIndex` / `splatIndex` attributes never grow after
   * construction.
   */
  assertDrawCapacity(t, e, i = this.activeCount) {
    const s = this.drawCapacity;
    if (i + e <= s) return;
    const r = this.capacity;
    throw new Error(
      `SplatMesh.${t}: capacity exceeded - ${e} splats on top of ${i} already active would overflow this mesh's capacity of ${s}.` + (r !== s ? ` The limit is the \`{ capacity }\` this mesh was constructed with, not the ${r}-splat shared pool it draws from.` : "")
    );
  }
  /**
   * Returns this mesh's current pool state for an internal unified gather.
   * Call {@link update} first for streamed sources so the active list reflects
   * the current LOD cut. Consumers must treat the returned GPU resources as
   * read-only; range lifecycle remains owned by this mesh.
   *
   * @experimental The raw GPU resource layout may change in a minor release.
   */
  getUnifiedSourceView() {
    this.updateWorldMatrix(!0, !1), this.refreshSortBounds();
    const t = this.cachedUnifiedView;
    return t !== null && t.contentRevision === this.contentRevision && t.graphRevision === this.graphRevision && t.activeCount === this.activeCount && t.activeListVersion === this.activeListVersion && t.sh === this.materialInputs.sh && t.modifiers === this.modifierList && t.hasSourcePlacement === (this.perSourceSort !== null) && t.centersTexture === this.centersTexture && t.colorsTexture === this.materialInputs.textures.colorsTexture && t.minPixelSize === this.minPixelSize && t.minContribution === this.minContribution && t.revealMultiplier === this.revealMultiplier.value && this.cachedUnifiedViewMatrixWorld.equals(this.matrixWorld) && this.cachedUnifiedViewLocalBounds.equals(this.boundingSphereLocal) ? t : (this.cachedUnifiedViewMatrixWorld.copy(this.matrixWorld), this.cachedUnifiedViewLocalBounds.copy(this.boundingSphereLocal), this.cachedUnifiedViewWorldBounds.copy(this.boundingSphereLocal).applyMatrix4(this.matrixWorld), this.cachedUnifiedView = {
      capacity: this.capacity,
      sourceIndex: this.sourceIndexAttribute,
      activeCount: this.activeCount,
      activeListVersion: this.activeListVersion,
      centersTexture: this.centersTexture,
      colorsTexture: this.materialInputs.textures.colorsTexture,
      covarianceATexture: this.materialInputs.textures.covarianceATexture,
      covarianceBTexture: this.materialInputs.textures.covarianceBTexture,
      dataTextureWidth: y.DATA_TEXTURE_WIDTH,
      matrixWorld: this.matrixWorld,
      worldBounds: this.cachedUnifiedViewWorldBounds,
      sh: this.materialInputs.sh,
      modifiers: this.modifierList,
      hasSourcePlacement: this.perSourceSort !== null,
      channels: this.channels,
      localCameraPosition: this.localCameraPosition,
      graphRevision: this.graphRevision,
      srgbOutput: this.srgbOutput,
      maxStdDev: this.maxStdDev,
      minSplatSizePx: this.minSplatSizePx,
      minPixelSize: this.minPixelSize,
      minContribution: this.minContribution,
      antialias: this.antialias,
      projectedFilterProfile: this.projectedFilterProfile,
      // Fixed at construction, so it needs no cache-invalidation key.
      lodAlpha: this.lodAlpha,
      revealMultiplier: this.revealMultiplier.value,
      contentRevision: this.contentRevision
    }, this.cachedUnifiedView);
  }
  /**
   * Marks this mesh as a source drawn by a unified mesh. The source stays
   * invisible to the regular scene draw, while its own picker (and
   * {@link effectiveVisibility}) follows the visibility the unified meshes give
   * it: shown when any of them shows it.
   *
   * Called by the unified meshes with themselves as `owner`: `null` releases
   * that owner's claim, and when the last claim goes the source's standalone
   * `visible` is restored to its value from before the first claim. Without an
   * `owner`, a boolean overrides every current claim (creating one when there is
   * none) and `null` releases them all.
   */
  setUnifiedPickVisibility(t, e) {
    if (t !== null && this.storageModeValue === "render-only")
      throw new Error(
        'SplatMesh.setUnifiedPickVisibility: storageMode "render-only" does not support UnifiedSplatMesh sources.'
      );
    const i = this.unifiedClaims, s = i.size > 0;
    if (t === null)
      e === void 0 ? i.clear() : i.delete(e);
    else if (s || (this.visibleBeforeUnified = this.visible), e !== void 0) i.set(e, t);
    else if (s) for (const n of i.keys()) i.set(n, t);
    else i.set(li, t);
    const r = i.size > 0;
    r !== s && (this.picker.rebuildMaterial(), this.picker.markNeedsUpdate(), r || (this.visible = this.visibleBeforeUnified, this.sortedActiveListVersion = -1, this.invalidateSort()));
  }
  /** The unified meshes' combined visibility for this source, or `null` when none owns it. */
  get unifiedPickVisibility() {
    if (this.unifiedClaims.size === 0) return null;
    for (const t of this.unifiedClaims.values()) if (t) return !0;
    return !1;
  }
  /**
   * The visibility that actually decides whether this mesh's splats reach the
   * screen: the owning {@link UnifiedSplatMesh}'s per-source visibility
   * while one owns the draw, else `Object3D.visible`. Consumers that gate on
   * "is this mesh showing" - the picker, `CameraBudgetGovernor` - must read
   * this rather than `visible`, which a unified renderer forces to `false` on
   * every source it owns purely to keep the regular scene draw from
   * double-drawing them.
   */
  get effectiveVisibility() {
    return this.unifiedPickVisibility ?? this.visible;
  }
  /** True while a CPU-order worker sorter owns the draw-list publication boundary. */
  isWorkerPublicationEnabled() {
    return this.workerPublicationEnabled;
  }
  /** True while an owning UnifiedSplatMesh is responsible for publication. */
  isUnifiedSource() {
    return this.unifiedPickVisibility !== null;
  }
  /** True when the live active list already has a matching accepted sort. */
  hasMatchingPublishedSort() {
    return this.sortedActiveListVersion === this.activeListVersion;
  }
  /** Keeps a staged active list from changing the standalone draw count before publication. */
  retainVisibleInstanceCount(t) {
    this.workerPublicationEnabled || (this.geometry.instanceCount = t);
  }
  /** Sets an internal visual multiplier without changing the active draw list. */
  setRevealMultiplier(t) {
    if (!Number.isFinite(t) || t < 0 || t > 1)
      throw new RangeError("SplatMesh reveal multiplier must be a finite number in [0, 1].");
    this.revealMultiplier.value = t;
    const e = Array.isArray(this.material) ? this.material[0] : this.material;
    e && (e.colorWrite = t !== 0);
  }
  /**
   * Pool splats still allocatable, in whole rows. Because allocation is
   * row-aligned, an append of n splats fits when
   * `ceil(n / rowWidth) · rowWidth ≤ freeSplatCapacity` *and* a contiguous
   * span exists; callers use this for conservative pre-checks before
   * falling back to {@link compact}.
   */
  get freeSplatCapacity() {
    let t = 0;
    for (const e of this.freeRowSpans) t += e.count;
    return t * y.DATA_TEXTURE_WIDTH;
  }
  /**
   * Splats this mesh can still stage *and later draw*: {@link freeSplatCapacity}
   * capped by its own draw list. A mesh on a shared {@link SplatPool} sizes its
   * draw list by its `{ capacity }`, so the pool can have rows this mesh may
   * never activate. Streaming admits staged replacements against this number;
   * admitting them against the pool's free rows let a pooled mesh stage past its
   * draw list, and every commit then threw (a classic `.lcc` main on a WebGL2
   * pooled scene). Counts every held row, active or staged, so an admitted
   * swap always fits once its removals land. Equals {@link freeSplatCapacity}
   * for a mesh that owns its pool.
   */
  get drawableFreeSplatCapacity() {
    const t = this.freeSplatCapacity;
    if (this.ownsPool) return t;
    const e = y.DATA_TEXTURE_WIDTH, i = Math.floor(this.drawCapacity / e);
    return Math.min(t, Math.max(0, i - this.heldRows) * e);
  }
  /**
   * Declares a named per-splat data channel - one extra value per pool slot,
   * in its own pool-aligned data texture. Channels are opt-in: nothing is
   * allocated until you call this. Read a channel from a modifier with
   * `ctx.channel(name)` and write values per range with {@link writeChannel}.
   *
   * Because a splat keeps its pool row for its whole residency, a channel
   * value follows the splat across depth re-sorts and pool {@link compact}ion
   * - the persistent per-splat label the SDF/selection effects build on. Call
   * this **before** assigning a modifier that reads the channel; a modifier
   * that reads an undeclared channel is a material-build error.
   *
   * @throws {Error} if a channel of this name already exists.
   */
  defineChannel(t, e = {}) {
    if (this.assertEditableStorage("defineChannel"), this.channels.has(t))
      throw new Error(`SplatMesh.defineChannel: channel "${t}" already defined.`);
    const i = e.type ?? "float", s = y.DATA_TEXTURE_WIDTH, r = s * this.poolRows, n = i === "byte" ? new Uint8Array(r) : new Float32Array(r), c = e.fill ?? 0;
    c && n.fill(c);
    const l = i === "byte" ? S.UnsignedByteType : S.FloatType, h = new S.DataTexture(
      n,
      s,
      this.poolRows,
      S.RedFormat,
      l
    );
    h.needsUpdate = !0, this.channels.set(t, { type: i, fill: c, backing: n, texture: h, textureType: l, pendingRows: [] });
  }
  /**
   * Writes channel values for a resident range, at `[offset, offset + data.length)`
   * splats within it (default `offset` 0). Values ride the same staging-upload
   * path as pool data, flushed on the next {@link update}. `byte` channels take
   * raw `0..255`; `float` channels take the value verbatim.
   *
   * @throws {Error} for an unknown channel or range, or a write past the range.
   */
  writeChannel(t, e, i, s = 0) {
    this.assertEditableStorage("writeChannel");
    const r = this.channels.get(e);
    if (!r) throw new Error(`SplatMesh.writeChannel: channel "${e}" is not defined.`);
    const n = this.ranges.get(t);
    if (!n) throw new Error("SplatMesh.writeChannel: unknown range handle.");
    if (s < 0 || s + i.length > n.count)
      throw new Error(
        `SplatMesh.writeChannel: write of ${i.length} at offset ${s} exceeds range count ${n.count}.`
      );
    if (i.length === 0) return;
    const c = y.DATA_TEXTURE_WIDTH, l = n.start + s;
    r.backing.set(i, l);
    const h = Math.floor(l / c), d = Math.floor((l + i.length - 1) / c);
    r.pendingRows.push({ start: h, count: d - h + 1 }), this.contentRevision++, this.workerPublicationEnabled && this.invalidateSort();
  }
  /**
   * Effect hooks, folded into the vertex stage in array order - each
   * modifier sees the running result of the ones before it. Assigning a
   * changed list rebuilds the material (a pipeline recompile); animating a
   * modifier's own uniforms or storage buffers never does. With an empty
   * list the material is exactly the unhooked renderer.
   * See `docs/guide/effects-and-modifiers.md`.
   */
  get modifiers() {
    return this.modifierList;
  }
  set modifiers(t) {
    if (t.length === this.modifierList.length && t.every((s, r) => s === this.modifierList[r])) return;
    const i = this.modifierList;
    this.modifierList = [...t];
    try {
      this.rebuildGraph();
    } catch (s) {
      throw this.modifierList = i, this.buildMaterial(this.materialInputs.textures, this.materialInputs.sh), s;
    }
  }
  /**
   * Modifiers whose `offset` the standalone WebGPU sorter applies before it
   * measures each splat's depth, so splats a modifier carries elsewhere sort
   * where they are drawn instead of at their pool position. Opt-in and empty
   * by default: with an empty list the sort pass is the original graph.
   *
   * List modifiers that move splats (a transform or carry volume): usually
   * the displacing members of {@link modifiers}, or a cheaper stand-in that
   * computes only their offset (a clip's position curve without its color
   * and shape), which need not be in {@link modifiers}. The sort folds just these, starting
   * from a zero offset, with a context that has `index`, `localCenter`,
   * `sourceCenter`, `cameraLocal`, `baseColor` (before SH), `normal` and
   * channels; `worldCenter`, `viewCenter`, `localToView` and `cameraWorld` throw there.
   * Only the offset is used. Each extra modifier adds its arithmetic to every
   * sort, so keep the list to the ones that need it.
   *
   * After changing these modifiers' uniforms, call
   * {@link invalidateSortDisplacement}, or the order waits for camera motion.
   * Assigning a changed list rebuilds the sorter (not the material).
   *
   * Not applied by the WebGL2 worker sorter, which sorts CPU centers, nor by
   * a per-source placement pool. A unified draw already sorts gathered,
   * displaced centers and ignores this list, but still honours
   * {@link invalidateSortDisplacement}. Splats carried outside the mesh
   * bounds clamp to the nearest or farthest sort key: set
   * {@link displacementBounds} to where the modifiers can carry them.
   */
  get sortDisplacement() {
    return this.sortDisplacementList;
  }
  set sortDisplacement(t) {
    t.length === this.sortDisplacementList.length && t.every((i, s) => i === this.sortDisplacementList[s]) || (this.sortDisplacementList = [...t], this.sorter !== null && this.sorter.kind !== "worker" && (this.sorter.dispose(), this.sorter = null), this.sortDisplacementRevision++, this.invalidateSort());
  }
  /**
   * Marks the displaced positions as moved (a transform volume animated), so
   * the next sort the cadence admits re-sorts with a stationary camera. Unlike
   * a content change it does not bypass the cadence: an animation re-sorts at
   * the rate camera motion does, not on every frame. Cheap; call it on every
   * uniform write of a displacing modifier.
   */
  invalidateSortDisplacement() {
    this.sortDisplacementRevision++;
  }
  /**
   * Mesh-local box that every splat stays inside while {@link modifiers} move
   * it (an animation's reach: a clip's every pose, a rig's every limb), or
   * `null` (default) for the appended data alone.
   *
   * The sort quantizes depth over the mesh bounds, and a splat carried outside
   * them clamps to the nearest or farthest key, so a modifier that moves
   * splats away from where they were written declares here how far. The box
   * is united with the data bounds for every sort path and for a unified
   * draw's view of this mesh, and {@link computeSplatBounds} reports the union.
   *
   * The box is copied: assign again after changing it. Setting it re-sorts.
   *
   * @experimental The API may change in a minor release.
   */
  get displacementBounds() {
    var t;
    return ((t = this.declaredDisplacementBounds) == null ? void 0 : t.clone()) ?? null;
  }
  set displacementBounds(t) {
    const e = this.declaredDisplacementBounds;
    (t === null ? e === null : e !== null && e.equals(t)) || (this.declaredDisplacementBounds = t === null || t.isEmpty() ? null : t.clone(), this.invalidateSort());
  }
  /**
   * `bounds` united with {@link displacementBounds}, in a scratch box the
   * next call overwrites. Subclasses that build their own sort bound call it
   * (or {@link includeDisplacementBounds}) so the declared reach is kept.
   */
  withDisplacementBounds(t) {
    const e = this.displacedBoundsScratch.copy(t);
    return this.declaredDisplacementBounds && e.union(this.declaredDisplacementBounds), e;
  }
  /** Grows a sort sphere (in the same frame as {@link displacementBounds}) to contain it. */
  includeDisplacementBounds(t) {
    const e = this.declaredDisplacementBounds;
    return e && t.union(e.getBoundingSphere(new S.Sphere())), t;
  }
  /**
   * Recompiles the material graph from the mesh's current inputs and publishes
   * the rebuild (`needsUpdate`, `graphRevision`, picker invalidation).
   *
   * A seam rather than inline code because a subclass can change a *build
   * input* without changing the modifier list - `MergedSplatMesh` installs its
   * per-source placement in the constructor, after the base class has already
   * built a placement-free graph. Note `defineChannel` deliberately does *not*
   * rebuild; only structural graph changes come through here.
   *
   * @internal
   */
  rebuildGraph() {
    this.buildMaterial(this.materialInputs.textures, this.materialInputs.sh), this.material.needsUpdate = !0, this.graphRevision++, this.picker.markNeedsUpdate();
  }
  /**
   * Core projected-2D depth of field. Adds an isotropic screen-space CoC disc
   * after EWA projection (not the stylized scale modifier). Live uniforms
   * - no material rebuild. Pass `aperture: 0` to disable.
   */
  setDepthOfField(t) {
    const e = se(t, this.getDepthOfField());
    this.dofFocusDistance.value = e.focusDistance, this.dofAperture.value = e.aperture;
  }
  /**
   * Optional RGB transform in the display fragment, before alpha
   * premultiplication. Replacing it rebuilds only the display material graph;
   * it never changes picking, covariance, sorting, or unified gathering.
   */
  get displayColorModifier() {
    return this.displayColorModifierValue;
  }
  set displayColorModifier(t) {
    t !== this.displayColorModifierValue && (this.displayColorModifierValue = t, this.rebuildGraph());
  }
  /**
   * Moves the screen-radius band (px) without rebuilding the material.
   *
   * Only meaningful on a mesh constructed *with* a band - the graph decides at
   * build time whether to cull on radius at all, from
   * {@link SplatMeshOptions.minSplatScreenRadius} / `maxSplatScreenRadius`.
   *
   * A foveated mesh uses this to keep the band aligned with its LOD cut: the
   * band spans roughly one level, so refining the cut to spend spare budget
   * selects smaller splats, and a band left where it was would cull precisely
   * the detail that refinement bought.
   */
  setScreenRadiusBand(t, e) {
    this.screenBandMin.value = Math.max(0, t), this.screenBandMax.value = Math.max(0, e);
  }
  /** Current core DoF uniforms (`aperture === 0` means off). */
  getDepthOfField() {
    return {
      focusDistance: this.dofFocusDistance.value,
      aperture: this.dofAperture.value
    };
  }
  /**
   * Packs the resident ranges toward the start of the pool, removing the
   * gaps that add/remove churn leaves behind and restoring a single
   * contiguous free span. Use this when {@link appendRange} throws despite
   * enough total free rows (row-alignment fragmentation).
   *
   * The CPU backing arrays are authoritative, so no data is re-fetched;
   * moved rows are re-uploaded to the GPU on the next {@link update}.
   */
  compact() {
    this.assertEditableStorage("compact"), this.pool.compact(this.lastRenderer);
  }
  /** {@link SplatPoolTenant}: the ranges this mesh holds in the pool. */
  poolRanges() {
    return this.ranges.values();
  }
  /**
   * {@link SplatPoolTenant}: follow one range to its new rows. The pool has
   * already moved the splat data (on the GPU too when `movedOnGpu`); this
   * moves what the mesh keys by pool row.
   */
  relocatePoolRange(t, e, i = !1) {
    const s = t, r = y.DATA_TEXTURE_WIDTH;
    for (const n of this.channels.values()) {
      const c = s.startRow * r, l = e * r, h = s.rowCount * r;
      n.backing.copyWithin(l, c, c + h), n.pendingRows.push({ start: e, count: s.rowCount });
    }
    s.startRow = e, s.start = e * r, i || this.markRowsWritten(e, s.rowCount);
  }
  /**
   * {@link SplatPoolTenant}: whether the GPU textures hold these rows' current
   * data. Worker publication defers uploads behind captured snapshots keyed by
   * row, so that path always re-uploads.
   */
  poolRowsResidentOnGpu(t, e) {
    if (this.workerPublicationEnabled || this.workerSnapshotInFlight || this.workerPublicationPending)
      return !1;
    const i = t + e, s = (r) => r.start < i && t < r.start + r.count;
    return !this.pendingUploadRows.some(s) && !this.pendingCoreOnlyRows.some(s);
  }
  /** {@link SplatPoolTenant}: rebuild everything keyed by pool index. */
  onPoolCompacted() {
    this.queryEpoch++, this.rebuildingCompactedPool = !0;
    try {
      this.rebuildActiveList();
    } finally {
      this.rebuildingCompactedPool = !1;
    }
    this.contentRevision++;
  }
  /**
   * Per-frame update: uploads pending pool writes, refreshes the projection
   * uniforms and requests a depth re-sort when the camera or the content
   * has changed. Call this every frame, before `renderer.render`.
   */
  update(t, e, i = {}) {
    var A, M, k, N, F, U, W, D;
    if (this.disposed) return;
    this.bindRenderingOnlyRenderer(e, "update"), this.lastRenderer = e, this.pooledOwner && i.sort !== !1 && (i = { ...i, sort: !1 }), this.pooledOwner ? this.enableWorkerPublicationBoundary() : i.sort === !1 && this.unifiedPickVisibility !== null ? this.workerPublicationEnabled && (this.invalidateWorkerPublications(), this.workerPublicationEnabled = !1, this.rebuildActiveList()) : this.usesCpuDrawList() && this.enableWorkerPublicationBoundary(), this.assertPoolFitsDevice(e), t.updateMatrixWorld(), this.updateWorldMatrix(!0, !1), this.updateTimings.activeListMs = 0, this.updateTimings.uploadMs = 0, this.updateTimings.sortSubmitMs = 0, this.updateTimings.stagingTextureAllocations = 0, this.updateTimings.textureCopyCount = 0, this.updateTimings.textureCopyBytes = 0, this.updateTimings.activeListUpdateRanges = 0, this.updateTimings.sortSubmissions = 0, this.updateTimings.sortPasses = 0, this.updateTimings.projectionSubmissions = 0, this.updateTimings.projectionPasses = 0;
    const s = ++this.sortFrameNumber;
    this.sortSubmissionMarkedFrame = -1, this.workerPublicationEnabled && !this.pooledOwner && this.activeCount === 0 && !this.workerSnapshotInFlight && !this.workerPublicationPending && (this.workerPublicationPending = {
      snapshot: {
        generation: ++this.workerPublicationGeneration,
        activeCount: 0,
        activeListVersion: this.activeListVersion,
        spans: new Uint32Array(0),
        activeIndices: new Uint32Array(0),
        coreRows: [],
        channels: /* @__PURE__ */ new Map()
      },
      order: new Uint32Array(0)
    });
    const r = performance.now();
    this.prepareWorkerPublication(e), this.updateTimings.uploadMs = performance.now() - r;
    const n = Ge(t, e);
    this.sortScheduler.setXrJitterTolerance(n !== null);
    let c = t, l = t, h, d;
    n ? (c = n.eye, l = n.head, h = n.width, d = n.height) : (e.getDrawingBufferSize(j), h = j.x, d = j.y), this.adaptFoveationLimit(c, d), this.writeViewUniforms(c, h, d, l), this.currentModelView.multiplyMatrices(l.matrixWorldInverse, this.matrixWorld), this.writeSortState(l);
    const f = this.unifiedPickVisibility !== null;
    i.sort === !1 && f && this.acknowledgeSortSubmission(e);
    const g = (i.sort !== !1 || f) && this.sortScheduler.beginSubmissionFrame(s, performance.now()), m = ((A = this.projectedPipeline) == null ? void 0 : A.projectionDispatches) ?? 0, p = (((M = this.sorter) == null ? void 0 : M.submissionCount) ?? 0) + (((k = this.projectedSorter) == null ? void 0 : k.submissionCount) ?? 0);
    if (i.sort !== !1 && g) {
      const C = this.sortScheduler.hasPendingForce() || this.activeListVersion !== this.sortedActiveListVersion || this.orderIsForeign;
      this.sortScheduler.markSubmissionSuppressed(C), this.orderIsForeign ? this.restorePrimaryOrderWhileHeld(c, l, e) : C || this.reprojectWhileHeld(c, l, e);
    }
    this.updateTimings.activeListUpdateRanges = this.sourceIndexAttribute.updateRanges.length;
    let w = !1;
    if (i.sort !== !1 && !g) {
      const C = performance.now();
      w = this.prepareProjectedSort(
        c,
        l,
        e,
        this.orderIsForeign
      ), !w && !this.computeProjectionActive && (w = this.requestSortIfNeeded(l, e)), this.updateTimings.sortSubmitMs = performance.now() - C;
    } else i.sort === !1 && (this.setComputeProjectionActive(!1), st(this.projectionStrategyValue) && this.projectionStrategyValue.mode === "explicit" && (this.projectionStrategyState.reason = "unified-source"));
    const v = ((N = this.projectedPipeline) == null ? void 0 : N.projectionDispatches) ?? 0, x = (((F = this.sorter) == null ? void 0 : F.submissionCount) ?? 0) + (((U = this.projectedSorter) == null ? void 0 : U.submissionCount) ?? 0);
    this.updateTimings.projectionSubmissions = Math.max(
      0,
      v - m
    ), this.updateTimings.projectionPasses = this.updateTimings.projectionSubmissions > 0 && this.computeProjectionActive ? 4 : 0, this.updateTimings.sortSubmissions = Math.max(0, x - p), this.updateTimings.sortPasses = this.updateTimings.sortSubmissions > 0 ? ((W = this.projectedSorter) == null ? void 0 : W.passCount) ?? ((D = this.sorter) == null ? void 0 : D.passCount) ?? 1 : 0;
    const b = this.sortScheduler.submissionDiagnostics();
    this.updateTimings.sortSerial = b.serial, this.updateTimings.sortSubmissionFrame = b.frame, this.updateTimings.sortAction = b.action, this.updateTimings.sortTracking = b.tracking, this.updateTimings.sortAcknowledgementMs = b.acknowledgementMs, this.updateTimings.sortInputCount = b.inputCount;
    let R = w;
    if (this.computeProjectionActive && i.sort !== !1) {
      const C = performance.now();
      this.writeSortState(l), R = this.sortScheduler.shouldSubmit(
        this.currentSortState,
        this.lastSortedState,
        this.activeCount,
        C
      ), R && (this.lastSortedState.copy(this.currentSortState), this.sortScheduler.markAccepted(C));
    }
    this.prepareShEvaluation(e, !1, R, i.sort !== !1);
  }
  /** Returns the render-preparation CPU timings for the current update. */
  getUpdateTimings() {
    return this.updateTimings;
  }
  /**
   * CPU timings and counters of the most recent {@link update}, for host
   * diagnostics. The record is reused between updates: copy what must outlive
   * the frame. Subclasses add their own stages.
   */
  get lastUpdateTimings() {
    return this.getUpdateTimings();
  }
  /**
   * Revision of the draw list, bumped by every active-list mutation. Two equal
   * readings mean the same set of splats is active; it says nothing about
   * whether that list has been sorted or drawn yet.
   */
  get activeListRevision() {
    return this.activeListVersion;
  }
  /** True while a GPU sort still owns the shared order buffer. */
  hasInFlightSortSubmission() {
    return this.sortScheduler.hasSubmissionInFlight();
  }
  /**
   * GPU `splatIndex` still describes the previous active list. Mutating the
   * CPU list is fine; publishing it (or the new instance count) is not.
   */
  shouldRetainGpuDrawList() {
    return !this.usesCpuDrawList() && this.sortScheduler.hasSubmissionInFlight();
  }
  /** Uploads a held CPU active list immediately before the matching GPU sort. */
  flushHeldGpuActiveList() {
    this.gpuDrawListHeld && (this.sourceIndexAttribute.needsUpdate = !0);
  }
  /** Drops a speculative `sourceIndex` upload when that GPU sort did not run. */
  abandonHeldGpuActiveListUpload() {
    this.gpuDrawListHeld && (this.sourceIndexAttribute.needsUpdate = !1);
  }
  /**
   * Advances the drawn instance count once a GPU sort has been accepted for
   * the held list. Page-table sources may overwrite this in
   * {@link onActiveListReady} with the same pending count.
   */
  publishHeldGpuDrawCount() {
    this.gpuDrawListHeld && (this.workerPublicationEnabled || (this.geometry.instanceCount = this.activeCount), this.gpuDrawListHeld = !1);
  }
  markSortSubmission(t) {
    this.sortSubmissionMarkedFrame !== this.sortFrameNumber && (this.sortScheduler.markSubmission(this.sortFrameNumber, t), this.sortSubmissionMarkedFrame = this.sortFrameNumber);
  }
  /**
   * Skips one otherwise ordinary sort request, but only while the active list
   * is unchanged since the last sort. Streamed staging uses this immediately
   * before a forced commit sort so the GPU queue has a frame to drain; a
   * concurrent swap group that mutates the active list revokes the request,
   * because the depth order must always describe the list being drawn.
   */
  deferNextSortRequest() {
    this.deferSortRequestOnce = !0;
  }
  /**
   * Once, on the first update (when the backend is known), fails loudly if the
   * pool's `2048 × poolRows` data textures exceed the device's maximum texture
   * dimension - otherwise the upload fails with a cryptic backend error and a
   * frozen canvas. Streamed scenes stay under the limit (budget-bounded); this
   * guards very large *static* scenes, especially on mobile (≈8192 max → about
   * 16.7 M splats). If the limit can't be read, the check is skipped rather
   * than risk a false rejection.
   */
  assertPoolFitsDevice(t) {
    if (this.textureLimitChecked) return;
    this.textureLimitChecked = !0;
    const e = re(t);
    if (e > 0 && this.poolRows > e) {
      const i = y.DATA_TEXTURE_WIDTH;
      throw new Error(
        `SplatMesh: this scene needs a ${i}×${this.poolRows} data texture, but this device caps texture dimensions at ${e} (about ${(e * i).toLocaleString("en-US")} splats). Stream it with StreamedSplatMesh, or reduce the splat count.`
      );
    }
  }
  /**
   * Bounding box of the appended splats, in this mesh's local space, united
   * with {@link displacementBounds} when one is set.
   */
  computeSplatBounds() {
    return this.withDisplacementBounds(this.localBounds).clone();
  }
  /**
   * Asynchronously picks the frontmost visible splat under an NDC coordinate.
   *
   * Renders a one-pixel GPU depth pass (shared projection/Gaussian math with
   * the display material), reads the encoded view depth, and reconstructs a
   * world-space point on the splat's rendered center plane. Concurrent calls
   * on this mesh are serialized. Returns `null` for misses, empty meshes,
   * out-of-canvas coordinates, or after {@link dispose}.
   *
   * Does not return a persistent splat id - LOD streaming and pool reuse make
   * identity unstable across frames.
   */
  pick(t, e, i, s) {
    if (this.disposed) return Promise.resolve(null);
    this.bindRenderingOnlyRenderer(i, "pick");
    const r = () => this.picker.pick(t, e, i, s);
    return this.renderingOnlyReleasePreparation ? this.renderingOnlyReleasePreparation.then(r, r) : r();
  }
  /**
   * Batched form of {@link pick}. One bounded depth pass covers every input
   * coordinate and returns results in the same order. Camera and viewport state
   * are captured when called, so a queued brush stroke cannot drift to a later
   * camera frame.
   */
  pickMany(t, e, i, s) {
    if (this.disposed) return Promise.resolve(t.map(() => null));
    this.bindRenderingOnlyRenderer(i, "pickMany");
    const r = () => this.picker.pickMany(t, e, i, s);
    return this.renderingOnlyReleasePreparation ? this.renderingOnlyReleasePreparation.then(r, r) : r();
  }
  /**
   * The resident splat center nearest a world point, within `radius` (world
   * units), or `null` if none. A synchronous CPU query over the pool's decoded
   * centers - no GPU round-trip - backed by a uniform grid rebuilt only when
   * the resident set changes. The primitive behind measurement markers and
   * proximity tests.
   *
   * **Resident-only:** a {@link StreamedSplatMesh} searches only the splats
   * currently in the pool (the LOD the camera has resolved), so the answer is
   * the nearest *loaded* splat - coarser far from the camera, absent where no
   * chunk has streamed in. A static mesh searches its whole scene.
   *
   * World-correct under any rotation + per-axis (including non-uniform) scale:
   * candidates are gathered in local space with a conservative radius
   * (`radius / min axis scale`) and then ranked by **world** distance, so the
   * nearest-in-world splat wins even when the axes stretch differently. Shear
   * in an ancestor transform is not supported. Splats displaced by GPU
   * modifiers are queried at their undisplaced CPU positions.
   */
  queryNearest(t, e) {
    if (this.assertEditableStorage("queryNearest"), this.activeCount === 0 || !(e >= 0)) return null;
    this.updateWorldMatrix(!0, !1), I.copy(t), this.worldToLocal(I);
    const i = this.ensureQueryGrid(), s = e / this.queryWorldMinScale(), r = e * e;
    let n = -1, c = 1 / 0;
    return i.forEachWithin(I.x, I.y, I.z, s, (h) => {
      this.splatWorldPosition(h, L);
      const d = L.distanceToSquared(t);
      d <= r && d < c && (c = d, n = h);
    }), n < 0 ? null : { point: this.splatWorldPosition(n, new S.Vector3()), distance: Math.sqrt(c) };
  }
  /**
   * Returns the first resident splat center inside a world-space ray cone.
   * This is a synchronous CPU query, intended for interactions that cannot
   * wait for (or rely on) a GPU readback. `radiusAtUnitDistance` is the cone's
   * world-space radius one unit from the origin; `minimumRadius` keeps nearby
   * point-like splats practical to target.
   *
   * Like {@link queryNearest}, this searches resident, undisplaced CPU centers.
   */
  queryRay(t, e = 0.025, i = 0.05) {
    if (this.assertEditableStorage("queryRay"), this.activeCount === 0 || !(e >= 0) || !(i >= 0) || t.direction.lengthSq() === 0)
      return null;
    this.updateWorldMatrix(!0, !1);
    const s = this.sourceIndexAttribute.array.subarray(0, this.activeCount);
    let r = -1, n = 1 / 0;
    for (const c of s) {
      this.splatWorldPosition(c, L), I.subVectors(L, t.origin);
      const l = I.dot(t.direction);
      if (l < 0 || l >= n) continue;
      I.addScaledVector(t.direction, -l);
      const h = Math.max(i, l * e);
      I.lengthSq() <= h * h && (r = c, n = l);
    }
    return r < 0 ? null : {
      point: this.splatWorldPosition(r, new S.Vector3()),
      distance: n
    };
  }
  /**
   * The supporting surface beneath a world point: the highest resident splat
   * that lies no more than `maxDrop` below it (world −Y) and within `radius`
   * horizontally, or `null` if none. A downward probe over splat centers - the
   * primitive behind floor-following and teleport validation - without a GPU
   * pick or a collision mesh, so it works for every format, not only the
   * `.lcc2` captures that ship collision geometry.
   *
   * `radius` (default `maxDrop / 2`) is the horizontal tolerance: splats are
   * points, so an exact vertical hit is unlikely and a small disc is searched.
   * Resident-only semantics and the world-correctness contract (rotation +
   * per-axis scale supported, shear not) are the same as {@link queryNearest};
   * every candidate is judged in world space, where the −Y probe direction is
   * defined, so the vertical test never assumes local axis alignment.
   */
  queryHeight(t, e, i = e / 2) {
    if (this.assertEditableStorage("queryHeight"), this.activeCount === 0 || !(e >= 0) || !(i >= 0)) return null;
    this.updateWorldMatrix(!0, !1), I.copy(t), this.worldToLocal(I);
    const s = this.ensureQueryGrid(), r = (e + i) / this.queryWorldMinScale(), n = i * i;
    let c = -1 / 0, l = -1;
    if (s.forEachWithin(I.x, I.y, I.z, r, (d) => {
      this.splatWorldPosition(d, L);
      const f = t.y - L.y;
      if (f < 0 || f > e) return;
      const g = L.x - t.x, m = L.z - t.z;
      g * g + m * m > n || L.y > c && (c = L.y, l = d);
    }), l < 0) return null;
    const h = this.splatWorldPosition(l, new S.Vector3());
    return { point: h, drop: t.y - h.y };
  }
  /**
   * Renders this mesh from a second camera - into `target`, or the canvas when
   * omitted - with depth order **and** projection correct for *that* camera
   * The primitive behind mirrors, portals, split panes, and thumbnails.
   *
   * Depth order is view-dependent, but a mesh keeps one sorted order buffer:
   * `update()` sorts it for the single camera it is given, so a second view
   * drawn with that order shows transparency/pop errors. `renderView` re-sorts
   * for `camera` into the shared buffer, sets the view-dependent uniforms
   * (viewport from `target`), draws, and marks the primary order stale so the
   * next `update()` re-sorts for the main camera. GPU submissions execute in
   * order, so each view's draw reads the order and uniforms it just wrote.
   *
   * Call once per extra view per frame, before or after the primary
   * `update()` + render - both are correct. On the WebGL2 fallback the sorter
   * is an asynchronous worker owned by the primary view, so `renderView` does
   * not sort at all there: the secondary view draws with the primary view's
   * order (projection is still per-camera correct) - a documented single-view
   * ordering limitation; WebGPU gets exact per-view order.
   *
   * @param target - Destination render target, or `null`/omitted for the canvas.
   * @param options.reuseShColor - Draw with the primary view's cached SH color
   *   instead of re-evaluating SH for `camera`. The cache stays valid, so the
   *   next `update()` does not pay a full pool-wide SH refresh. Only affects a
   *   mesh whose SH compute cache is active; vertex SH is always per-view. If
   *   the pool changed since the cache last refreshed (e.g. `appendRange`
   *   before any `update()`), this view re-evaluates SH as without the option.
   *   Suits low-resolution or distorted views (water, minimaps) where the
   *   view-dependent color shift is not visible.
   */
  renderView(t, e, i = null, s = {}) {
    var l, h;
    if (this.disposed) return;
    this.bindRenderingOnlyRenderer(e, "renderView"), this.lastRenderer = e, t.updateMatrixWorld(), this.updateWorldMatrix(!0, !1), this.usesCpuDrawList() && this.enableWorkerPublicationBoundary(), this.prepareWorkerPublication(e), i ? j.set(i.width, i.height) : e.getDrawingBufferSize(j), this.writeViewUniforms(t, j.x, j.y);
    const r = s.reuseShColor === !0 && ((l = this.shCache) == null ? void 0 : l.isCurrentFor(this.activeCount, this.contentRevision, this.graphRevision)) === !0;
    r || this.prepareShEvaluation(e, !0);
    const n = this.sortForView(t, e), c = e.getRenderTarget();
    try {
      e.setRenderTarget(i), e.render(this, t);
    } finally {
      e.setRenderTarget(c), n && (this.orderIsForeign = !0), r || (h = this.shCache) == null || h.invalidate();
    }
  }
  /**
   * Sorts the shared order buffer for a secondary view's camera, bypassing the
   * primary view's sort scheduler and its last-sorted pose record (that
   * state belongs to `update()`'s camera). WebGPU dispatches synchronously into
   * the render queue, so the following draw reads this order.
   */
  sortForView(t, e) {
    var s;
    return this.activeCount === 0 || !(e.backend.isWebGPUBackend === !0) || this.sortStrategy === "worker" || ((s = this.sorter) == null ? void 0 : s.kind) === "worker" ? !1 : this.prepareProjectedSort(t, t, e) ? !0 : this.computeProjectionActive || (this.currentModelView.multiplyMatrices(t.matrixWorldInverse, this.matrixWorld), this.refreshSortBounds(), this.sorter ?? (this.sorter = this.createSorter(e)), !this.sorter) ? !1 : (this.sorter.sort(this.currentModelView, this.activeCount, this.boundingSphereLocal), !0);
  }
  /**
   * A held gate must not leave a secondary view's order under the primary
   * draw. Like {@link sortForView}, the vertex-path sort here is not a tracked
   * submission, so the in-flight one still releases the gate and its coalesced
   * work proceeds. The compute path re-projects through
   * {@link prepareProjectedSort}, which re-marks the gate for its replacement
   * dispatch. A held draw list is left to the tracked sort to publish.
   */
  restorePrimaryOrderWhileHeld(t, e, i) {
    if (!(this.activeCount === 0 || this.gpuDrawListHeld)) {
      if (this.computeProjectionActive) {
        this.prepareProjectedSort(t, e, i, !0);
        return;
      }
      !this.sorter || this.sorter.kind === "worker" || (this.refreshSortBounds(), this.sorter.sort(
        this.currentModelView,
        this.activeCount,
        this.boundingSphereLocal,
        ot(e, this.sortMetric, this.viewport.value)
      ) && (this.orderIsForeign = !1));
    }
  }
  /**
   * Compute projection draws from cached clip-space centers and axes, so a
   * camera move cannot wait out a held gate the way a vertex-path sort can
   * (there only the blend order lags a frame). Dropping it draws the previous
   * pose under the new camera until the gate releases - on a real adapter the
   * acknowledged `onSubmittedWorkDone` often lands after the next frame's
   * update, so every such frame rendered the camera one pose behind. Content
   * is unchanged here (callers keep coalescing content changes), so the
   * replacement projection and sort read the same inputs as the queued pass
   * and simply supersede it; {@link prepareProjectedSort} re-marks the gate so
   * it follows the newer dispatch. A held draw list still waits for the sort
   * that publishes it, and {@link needsProjectedSort} keeps stationary frames
   * from dispatching.
   *
   * The hold was also the compute path's only throttle: a free frame always
   * re-projects a moved camera, so once the fence outlasts a frame this path
   * decides the dispatch rate. It therefore follows the adaptive sort cadence
   * (the clock the SH refresh below already advances), not every held frame:
   * an 8.7M-splat overview orbit on an RTX 3090 went from ~73% to 100% of
   * frames dispatching and doubled its frame p95 when every held frame
   * re-projected. A skipped held frame draws one pose behind, as the vertex
   * path's blend order does, until the gate releases or the cadence is due.
   */
  reprojectWhileHeld(t, e, i) {
    !this.computeProjectionActive || this.activeCount === 0 || this.gpuDrawListHeld || this.sortScheduler.isCadenceDue(this.activeCount, performance.now()) && this.prepareProjectedSort(t, e, i, !1);
  }
  /** Rebuilds the query grid if the resident set changed since it was built. */
  ensureQueryGrid() {
    if (this.queryGrid && this.queryGridEpoch === this.queryEpoch) return this.queryGrid;
    const t = this.sourceIndexAttribute.array.subarray(0, this.activeCount);
    return this.queryGrid = new Ze(this.backing.centers, t, this.activeCount), this.queryGridEpoch = this.queryEpoch, this.queryGrid;
  }
  /** World-space position of pool splat `poolIndex`, written into `out`. */
  splatWorldPosition(t, e) {
    const i = t * 4;
    return e.set(
      this.backing.centers[i],
      this.backing.centers[i + 1],
      this.backing.centers[i + 2]
    ), e.applyMatrix4(this.matrixWorld);
  }
  /**
   * The smallest world axis scale, for conservatively mapping a world radius
   * into local space: a world sphere of radius `r` fits inside a local sphere
   * of `r / minAxisScale`, for any per-axis (non-uniform) scale.
   */
  queryWorldMinScale() {
    return this.getWorldScale(et), Math.min(Math.abs(et.x), Math.abs(et.y), Math.abs(et.z)) || 1;
  }
  assertEditableStorage(t) {
    if (this.storageModeValue === "render-only")
      throw new Error(
        `SplatMesh.${t}: unavailable with storageMode "render-only"; construct an editable mesh to retain CPU scene data.`
      );
  }
  bindRenderingOnlyRenderer(t, e) {
    if (this.storageModeValue !== "render-only") return;
    if (t.backend.isWebGPUBackend !== !0)
      throw new Error(
        `SplatMesh.${e}: storageMode "render-only" requires a WebGPU backend; WebGL2 worker sorting requires retained CPU scene data.`
      );
    if (this.renderingOnlyRenderer && this.renderingOnlyRenderer !== t)
      throw new Error(
        `SplatMesh.${e}: storageMode "render-only" is bound to its first WebGPU renderer; construct a new mesh to use another renderer.`
      );
    this.renderingOnlyRenderer = t;
  }
  /** Releases render-only mirrors once every display and pick GPU consumer exists. */
  releaseRenderingOnlyCpuStorage(t) {
    var e;
    this.disposed || this.storageModeValue !== "render-only" || this.cpuStorageReleased || (this.bindRenderingOnlyRenderer(t, "releaseCpuStorage"), this.releasedCpuBytesValue += this.pool.releaseCpuMirrors(t), !this.renderingOnlyExtraTexturesReleased && ne(t, this.renderingOnlyExtraTextures) && (this.releasedCpuBytesValue += oe(this.renderingOnlyExtraTextures), this.renderingOnlyExtraTexturesReleased = !0), this.releasedCpuBytesValue += ((e = this.renderingOnlyAttributeMirrors) == null ? void 0 : e.release(t)) ?? 0);
  }
  /** Waits until WebGPU has consumed every upload backed by the CPU mirrors. */
  async waitForRenderingOnlyGpuIdle(t) {
    var i;
    const e = (i = t.backend.device) == null ? void 0 : i.queue;
    if (typeof (e == null ? void 0 : e.onSubmittedWorkDone) != "function")
      throw new Error("the WebGPU queue does not expose onSubmittedWorkDone().");
    await e.onSubmittedWorkDone();
  }
  acknowledgeSortSubmission(t) {
    var e, i;
    if (this.sortScheduler.hasSubmissionAwaitingRender()) {
      const s = (i = (e = t.backend) == null ? void 0 : e.device) == null ? void 0 : i.queue;
      let r;
      if (typeof (s == null ? void 0 : s.onSubmittedWorkDone) == "function")
        try {
          r = s.onSubmittedWorkDone();
        } catch {
          r = void 0;
        }
      this.sortScheduler.acknowledgeSubmission(this.sortFrameNumber, performance.now(), r);
    }
  }
  /**
   * Marks the first successful draw. The lazy pick pipeline is compiled before
   * mirrors drop: three captures storage binding arrays during material
   * compilation, and an empty post-release array can poison SwiftShader.
   */
  onAfterRender(t, e, i) {
    this.acknowledgeSortSubmission(t);
    const s = this.activeListVersion;
    if (!this.disposed && !this.orderIsForeign && this.sortedActiveListVersion === s && this.renderedActiveListVersion !== s && this.renderedActiveListQueuedVersion !== s && (this.renderedActiveListQueuedVersion = s, queueMicrotask(() => {
      this.renderedActiveListQueuedVersion === s && (this.renderedActiveListQueuedVersion = -1), !(this.disposed || this.activeListVersion !== s || this.sortedActiveListVersion !== s || this.orderIsForeign || this.renderedActiveListVersion === s) && (this.renderedActiveListVersion = s, this.onActiveListRendered(s));
    })), this.storageModeValue !== "render-only" || this.cpuStorageReleased || this.renderingOnlyReleasePreparation)
      return;
    const r = t;
    this.bindRenderingOnlyRenderer(r, "releaseCpuStorage");
    const n = Promise.resolve().then(() => this.picker.prepareForCpuRelease(i, r)).then(() => this.waitForRenderingOnlyGpuIdle(r));
    this.renderingOnlyReleasePreparation = n, n.then(() => this.releaseRenderingOnlyCpuStorage(r)).catch((c) => {
      z(
        `SplatMesh: retaining render-only CPU storage because pick preparation failed: ${String(c)}`
      );
    }).finally(() => {
      this.cpuStorageReleased || (this.renderingOnlyReleasePreparation = null);
    });
  }
  /**
   * Releases every GPU resource and worker this mesh owns. Idempotent: a
   * second call is a no-op, and a render loop that outlives the mesh by a
   * frame is safe - {@link update}, {@link renderView} and {@link pick} all
   * become no-ops after dispose.
   */
  dispose() {
    var t, e, i, s, r;
    if (!this.disposed) {
      this.disposed = !0, (t = this.budgetLink) == null || t.detach(this), this.budgetLink = null, this.pooledOwner = null, this.invalidateWorkerPublications(!1), super.dispose(), this.shCacheRenderer && ((e = this.shCache) == null || e.dispose(this.shCacheRenderer)), this.shCache = null, this.shCacheRenderer = null, (i = this.sorter) == null || i.dispose(), this.sorter = null, (s = this.projectedSorter) == null || s.dispose(), this.projectedSorter = null, (r = this.projectedPipeline) == null || r.dispose(), this.projectedPipeline = null, this.geometry.dispose(), this.material.dispose(), this.picker.dispose();
      for (const n of this.ranges.values())
        n.rowCount > 0 && this.pool.releaseRows(n.startRow, n.rowCount);
      this.pool.unregister(this), this.ownsPool && this.pool.dispose();
      for (const n of this.dataTextures)
        !this.ownsPool && this.pool.isPoolTexture(n) || n.dispose();
      for (const n of this.channels.values()) n.texture.dispose();
      this.channels.clear();
      for (const n of this.uploadStaging.values())
        for (const c of n.values()) c.dispose();
      this.uploadStaging.clear(), this.halfEncodeBuffers.clear(), this.lastRenderer && (ae(this.lastRenderer, [this.sourceIndexAttribute]), this.lastRenderer = null), this.renderingOnlyRenderer = null, this.pendingUploadRows = [], this.pendingCoreOnlyRows = [], this.queryGrid = null, this.ranges.clear(), this.heldRows = 0;
    }
  }
  /** Matches the viewport / focal / local-camera uniforms written by {@link update}. */
  refreshProjectionUniforms(t, e) {
    e.getDrawingBufferSize(j), this.writeViewUniforms(t, j.x, j.y);
  }
  /**
   * Writes the three view-dependent uniforms - viewport, focal (splat screen
   * size), and the camera position in mesh-local space (SH view direction +
   * screen-radius math) - for a camera drawing into a viewport of the given
   * pixel size. {@link update} passes the canvas size (or, while an XR session
   * presents, the per-eye viewport); {@link renderView} passes its render
   * target's size.
   *
   * @param positionCamera - Camera whose world position seeds the SH view
   * direction and screen-radius math. Defaults to `camera`; in XR it is the
   * head, so both eyes shade from one cyclopean point while each still
   * projects through its own eye.
   */
  writeViewUniforms(t, e, i, s = t) {
    this.viewport.value.set(e, i), ce(this.viewport.value, this.frustumMargin.value, this.minSplatSizePx);
    const r = t.projectionMatrix.elements, n = r[5] * i / 2;
    this.focal.value.set(r[0] * e / 2, n), s.getWorldPosition(this.localCameraPosition.value), this.worldToLocal(this.localCameraPosition.value), this.shViewProjection.value.multiplyMatrices(t.matrixWorldInverse, this.matrixWorld).premultiply(t.projectionMatrix), this.foveationMode === "frontier" && n > 0 && (this.pixelScaleLimit.value = this.foveationLimitPx / n);
  }
  /**
   * Self-adjusts {@link foveationLimitPx} so the frontier cut's drawn-splat count
   * tracks {@link foveationDrawBudget} (Spark's `maxSplats` feedback). Estimates
   * the drawn count by replaying the cut on a strided sample of the pool, then
   * coarsens (grows the limit) when over budget and refines (shrinks toward the
   * finest {@link foveationTargetPx}) when comfortably under. Throttled; a no-op
   * outside `'frontier'` mode.
   *
   * `viewportY` must be the **same** height {@link writeViewUniforms} is given
   * for this frame - the two share `foveationLimitPx` in pixels and each
   * converts it with its own `focalY`, so a mismatch (the full drawing buffer
   * here against a per-eye viewport there) makes the estimator judge a cut the
   * shader is not applying, and the ratchet runs away toward the maximum.
   */
  adaptFoveationLimit(t, e) {
    if (this.foveationMode !== "frontier") return;
    const i = performance.now();
    if (i - this.lastFoveationAdaptAt < hi) return;
    this.lastFoveationAdaptAt = i;
    const s = t.projectionMatrix.elements[5] * e / 2;
    if (!(s > 0)) return;
    const r = this.foveationLimitPx / s;
    t.getWorldPosition(J), this.worldToLocal(J), Et.copy(t.matrixWorld).invert(), Dt.multiplyMatrices(Et, this.matrixWorld).premultiply(t.projectionMatrix);
    const n = Dt.elements, { covarianceA: c, covarianceB: l, centers: h } = this.backing, d = l.length / 4;
    let f = 0, g = 0;
    for (let w = 0; w < d; w += Vt) {
      const v = w * 4, x = l[v + 3];
      if (x === 0) continue;
      f++;
      const b = h[v], R = h[v + 1], A = h[v + 2], k = (n[3] * b + n[7] * R + n[11] * A + n[15]) * 1.2;
      if (n[2] * b + n[6] * R + n[10] * A + n[14] <= -k) continue;
      const F = n[0] * b + n[4] * R + n[8] * A + n[12];
      if (F > k || F < -k) continue;
      const U = n[1] * b + n[5] * R + n[9] * A + n[13];
      if (U > k || U < -k) continue;
      const W = c[v] + c[v + 3] + l[v + 1], D = 2 * Math.sqrt(Math.max(W, 0) / 3), C = x < 0, V = Math.abs(x), G = b - J.x, q = R - J.y, O = A - J.z, _ = r * Math.sqrt(G * G + q * q + O * O), P = C ? 0 : D;
      V > _ && P <= _ && g++;
    }
    if (f === 0) return;
    const m = g * Vt, p = this.foveationDrawBudget;
    m > p * 1.1 ? this.foveationLimitPx = Math.min(this.foveationLimitPx * 1.15, ui) : m < p * 0.7 && (this.foveationLimitPx = Math.max(this.foveationLimitPx / 1.12, this.foveationTargetPx));
  }
  /** Records a written row span for GPU upload and the sort-worker mirror. */
  markRowsWritten(t, e) {
    const i = this.pendingUploadRows[this.pendingUploadRows.length - 1], s = t + e;
    if (i && t <= i.start + i.count && s >= i.start) {
      const r = Math.min(t, i.start);
      i.count = Math.max(s, i.start + i.count) - r, i.start = r;
      return;
    }
    this.pendingUploadRows.push({ start: t, count: e });
  }
  /** Enables atomic worker publication once the renderer has selected that path. */
  enableWorkerPublicationBoundary() {
    this.workerPublicationEnabled || (this.workerPublicationEnabled = !0, this.publishedActiveCount = 0, this.geometry.instanceCount = 0);
  }
  /**
   * The sole worker-path publication point. Keep texture rows, depth order,
   * and count in this order: changing any one earlier visibly combines two
   * scenes (the historical streamed WebGL flash). This is deliberately not
   * folded into `flushPendingUploads` as a performance shortcut.
   */
  prepareWorkerPublication(t, e = !1) {
    var r;
    if (!this.workerPublicationEnabled) {
      this.flushPendingUploads(t);
      return;
    }
    const i = this.workerPublicationPending;
    if (!i || this.pooledOwner && !e) return;
    this.uploadCapturedPublication(t, i.snapshot), (r = this.shCache) == null || r.invalidate(), this.splatIndexAttribute.array.set(i.order, 0), this.splatIndexAttribute.clearUpdateRanges(), i.order.length > 0 && this.splatIndexAttribute.addUpdateRange(0, i.order.length), this.splatIndexAttribute.needsUpdate = !0, this.geometry.instanceCount = i.snapshot.activeCount, this.publishedActiveCount = i.snapshot.activeCount, this.drawListSorted = !0, this.sortedActiveListVersion = i.snapshot.activeListVersion, this.workerPublicationPending = null, this.onActiveListReady(i.snapshot.activeListVersion);
  }
  /**
   * Captures the current CPU scene into the sole worker request allowed in flight.
   * These copies are bounded by merged dirty rows, never a duplicate pool; they
   * must nevertheless remain immutable until the reply publishes.
   */
  captureWorkerPublication(t = !0) {
    if (this.workerSnapshotInFlight || this.workerPublicationPending) return null;
    this.pendingCoreOnlyRows.length > 0 && (this.pendingUploadRows.push(...this.pendingCoreOnlyRows), this.pendingCoreOnlyRows = []);
    const e = y.DATA_TEXTURE_WIDTH, i = Z(this.pendingUploadRows).map((l) => {
      const h = l.start * e * 4, d = l.count * e * 4;
      return {
        ...l,
        centers: this.backing.centers.slice(h, h + d),
        colors: this.backing.colors.slice(h, h + d),
        covarianceA: this.backing.covarianceA.slice(h, h + d),
        covarianceB: this.backing.covarianceB.slice(h, h + d),
        shPacked: this.packedShBands === 0 ? [] : this.backing.shPacked.map((f) => f.slice(h, h + d))
      };
    });
    this.pendingUploadRows = [];
    const s = /* @__PURE__ */ new Map();
    for (const [l, h] of this.channels) {
      const d = Z(h.pendingRows).map((f) => {
        const g = f.start * e, m = f.count * e;
        return { ...f, data: h.backing.slice(g, g + m) };
      });
      h.pendingRows = [], d.length > 0 && s.set(l, d);
    }
    const r = this.currentWorkerSpans(), n = t ? this.sourceIndexAttribute.array.slice(0, this.activeCount) : Tt, c = {
      generation: ++this.workerPublicationGeneration,
      activeCount: this.activeCount,
      activeListVersion: this.activeListVersion,
      spans: r,
      activeIndices: n,
      coreRows: i,
      channels: s
    };
    return this.workerSnapshotInFlight = c, {
      requestId: c.generation,
      spans: r,
      indices: n,
      centerWrites: i.map((l) => {
        var h;
        return {
          start: l.start * e,
          centers: l.centers,
          sourceIds: (h = this.perSourceSort) == null ? void 0 : h.sourceIds.slice(
            l.start * e,
            (l.start + l.count) * e
          )
        };
      })
    };
  }
  currentWorkerSpans() {
    const t = new Uint32Array(this.ranges.size * 2);
    let e = 0;
    for (const i of this.ranges.values()) {
      if (!i.active) continue;
      const s = i.activePrefix ?? i.count;
      s !== 0 && (t[e++] = i.start, t[e++] = s);
    }
    return t.subarray(0, e);
  }
  queueWorkerPublication(t, e) {
    const i = this.workerSnapshotInFlight;
    !i || i.generation !== t || this.disposed || (this.workerSnapshotInFlight = null, this.workerPublicationPending = { snapshot: i, order: e });
  }
  restoreWorkerPublication(t) {
    const e = this.workerSnapshotInFlight;
    if (!(!e || e.generation !== t)) {
      this.workerSnapshotInFlight = null, this.pendingUploadRows.push(...e.coreRows.map(({ start: i, count: s }) => ({ start: i, count: s })));
      for (const [i, s] of e.channels) {
        const r = this.channels.get(i);
        r && r.pendingRows.push(...s.map(({ start: n, count: c }) => ({ start: n, count: c })));
      }
      this.invalidateSort();
    }
  }
  /** Invalidates replies owned by a discarded sorter and releases their copies. */
  invalidateWorkerPublications(t = !0) {
    var i;
    const e = [
      this.workerSnapshotInFlight,
      ((i = this.workerPublicationPending) == null ? void 0 : i.snapshot) ?? null
    ];
    if (this.workerSnapshotInFlight = null, this.workerPublicationPending = null, !!t) {
      for (const s of e)
        if (s) {
          this.pendingUploadRows.push(
            ...s.coreRows.map(({ start: r, count: n }) => ({ start: r, count: n }))
          );
          for (const [r, n] of s.channels) {
            const c = this.channels.get(r);
            c && c.pendingRows.push(...n.map(({ start: l, count: h }) => ({ start: l, count: h })));
          }
        }
    }
  }
  /** Uploads exact snapshot bytes; never read mutable CPU backing during publication. */
  uploadCapturedPublication(t, e) {
    const i = this.poolFloatTextures === "float16" ? S.HalfFloatType : S.FloatType;
    for (const s of e.coreRows)
      this.uploadCapturedRow(t, s.start, s.count, 4, [
        {
          key: "centers",
          texture: this.centersTexture,
          data: gt(this.centersTexture, s.centers),
          type: this.centersTexture.type,
          encodeHalf: this.poolFloatTextures === "float16"
        },
        {
          key: "colors",
          texture: this.dataTextures[1],
          data: s.colors,
          type: S.UnsignedByteType
        },
        {
          key: "covarianceA",
          texture: this.dataTextures[2],
          data: s.covarianceA,
          type: i,
          encodeHalf: this.poolFloatTextures === "float16"
        },
        {
          key: "covarianceB",
          texture: this.dataTextures[3],
          data: s.covarianceB,
          type: S.FloatType
        }
      ]), this.shPackedTextures.length > 0 && this.uploadCapturedRow(
        t,
        s.start,
        s.count,
        4,
        this.shPackedTextures.map((r, n) => ({
          key: `shPacked${n}`,
          texture: r,
          data: s.shPacked[n],
          type: S.UnsignedIntType
        }))
      );
    for (const [s, r] of e.channels) {
      const n = this.channels.get(s);
      if (n)
        for (const c of r)
          this.uploadCapturedRow(t, c.start, c.count, 1, [
            {
              key: `channel:${s}`,
              texture: n.texture,
              data: c.data,
              type: n.textureType
            }
          ]);
    }
  }
  uploadCapturedRow(t, e, i, s, r) {
    const n = y.DATA_TEXTURE_WIDTH;
    for (const { key: c, texture: l, data: h, type: d, encodeHalf: f } of r) {
      let g = h;
      if (f) {
        const p = this.acquireHalfEncodeBuffer(c, h.length);
        tt(h, p, 0, h.length), g = p;
      }
      const m = this.acquireUploadStaging(
        c,
        g,
        n,
        i,
        l.format,
        d,
        s
      );
      $.min.set(0, 0), $.max.set(n, i), t.copyTextureToTexture(
        m,
        l,
        $,
        It.set(0, e)
      ), this.updateTimings.textureCopyCount++, this.updateTimings.textureCopyBytes += i * n * s * g.BYTES_PER_ELEMENT;
    }
  }
  /** Appends one newly active pool range to the packed source-index list. */
  activateRecord(t) {
    const e = t.activePrefix ?? t.count;
    if (e === 0) return;
    this.assertDrawCapacity("activateRecord", e), this.queryEpoch++;
    const i = this.sourceIndexAttribute.array, s = this.getPoolIndexTemplate(), r = this.activeCount;
    i.set(s.subarray(t.start, t.start + e), r), this.activeSlotByPoolIndex.set(
      s.subarray(r, r + e),
      t.start
    ), this.activeCount += e, this.commitActiveListMutation(r, e);
  }
  /**
   * Removes one active range and backfills its holes from the packed tail.
   * The common contiguous case uses one native block copy; the fallback
   * handles a range split by earlier tail backfills in O(record.count).
   */
  deactivateRecord(t) {
    const e = t.activePrefix ?? t.count;
    if (e === 0) return;
    this.queryEpoch++;
    const i = this.sourceIndexAttribute.array, s = this.activeSlotByPoolIndex[t.start];
    let r = !0;
    for (let l = 1; l < e; l++)
      if (this.activeSlotByPoolIndex[t.start + l] !== s + l) {
        r = !1;
        break;
      }
    let n = this.activeCount, c = 0;
    if (r) {
      const l = this.activeCount - e, h = Math.min(e, Math.max(0, l - s));
      if (h > 0) {
        i.copyWithin(s, this.activeCount - h, this.activeCount);
        for (let d = 0; d < h; d++) {
          const f = i[s + d];
          this.activeSlotByPoolIndex[f] = s + d;
        }
        n = s, c = s + h;
      }
      this.activeCount = l;
    } else {
      for (let l = t.start; l < t.start + e; l++) {
        const h = this.activeSlotByPoolIndex[l], d = this.activeCount - 1;
        if (h !== d) {
          const f = i[d];
          i[h] = f, this.activeSlotByPoolIndex[f] = h, n = Math.min(n, h), c = Math.max(c, h + 1);
        }
        this.activeCount--;
      }
      c = Math.min(c, this.activeCount);
    }
    this.commitActiveListMutation(n, Math.max(0, c - n));
  }
  /** Uploads only the changed packed slots and invalidates the current depth order. */
  commitActiveListMutation(t, e) {
    this.commitActiveListMutationRanges(e > 0 ? [{ start: t, count: e }] : []);
  }
  commitActiveListMutationRanges(t) {
    for (const i of t)
      at(this.sourceIndexAttribute, i.start, i.count);
    const e = this.shouldRetainGpuDrawList();
    if (e ? (this.gpuDrawListHeld = !0, this.sourceIndexAttribute.needsUpdate = !1) : t.length > 0 && (this.sourceIndexAttribute.needsUpdate = !0), this.usesCpuDrawList() && !this.workerPublicationEnabled) {
      const i = this.sourceIndexAttribute.array, s = this.splatIndexAttribute.array;
      if (this.drawListSorted)
        s.set(i.subarray(0, this.activeCount)), this.activeCount > 0 && at(this.splatIndexAttribute, 0, this.activeCount), this.splatIndexAttribute.needsUpdate = !0, this.drawListSorted = !1;
      else if (t.length > 0) {
        for (const r of t)
          s.set(i.subarray(r.start, r.start + r.count), r.start), at(this.splatIndexAttribute, r.start, r.count);
        this.splatIndexAttribute.needsUpdate = !0;
      }
    }
    !this.workerPublicationEnabled && !e && (this.geometry.instanceCount = this.activeCount), this.activeListVersion++, this.sortScheduler.invalidateContent();
  }
  /**
   * WebGL / explicit `sortStrategy: 'worker'` draw through a CPU permutation
   * that must stay a valid active-list identity until the worker returns.
   * WebGPU counting/radix scatter into `splatIndex` themselves — even on the
   * first commit, before {@link sorter} is constructed.
   */
  usesCpuDrawList() {
    var e, i;
    if (((e = this.sorter) == null ? void 0 : e.kind) === "worker") return !0;
    if (this.sorter !== null) return !1;
    if (this.sortStrategy === "worker") return !0;
    const t = (i = this.lastRenderer) == null ? void 0 : i.backend;
    return (t == null ? void 0 : t.isWebGPUBackend) !== !0;
  }
  /** Rewrites the active-splat list (pool indices, range by range). */
  rebuildActiveList() {
    const t = this.sourceIndexAttribute.array, e = this.getPoolIndexTemplate();
    this.clearActiveSlotMap(t, this.activeCount);
    let i = 0;
    for (const r of this.ranges.values()) {
      if (!r.active) continue;
      const n = r.activePrefix ?? r.count;
      t.set(e.subarray(r.start, r.start + n), i), this.activeSlotByPoolIndex.set(e.subarray(i, i + n), r.start), i += n;
    }
    this.activeCount = i, this.sourceIndexAttribute.clearUpdateRanges(), i > 0 && this.sourceIndexAttribute.addUpdateRange(0, i);
    const s = this.shouldRetainGpuDrawList();
    s ? (this.gpuDrawListHeld = !0, this.sourceIndexAttribute.needsUpdate = !1) : this.sourceIndexAttribute.needsUpdate = !0, this.usesCpuDrawList() && !this.workerPublicationEnabled && (this.splatIndexAttribute.array.set(t.subarray(0, i)), this.splatIndexAttribute.clearUpdateRanges(), i > 0 && this.splatIndexAttribute.addUpdateRange(0, i), this.splatIndexAttribute.needsUpdate = !0, this.drawListSorted = !1), !this.workerPublicationEnabled && !s && (this.geometry.instanceCount = i), this.activeListVersion++, this.sortScheduler.invalidateContent();
  }
  /** Clears only the pool indices that were active, not the whole pool map. */
  clearActiveSlotMap(t, e) {
    if (this.rebuildingCompactedPool) return;
    const i = Math.min(e, t.length);
    for (let s = 0; s < i; s++)
      this.activeSlotByPoolIndex[t[s]] = 4294967295;
  }
  /** The pool's reusable index ramp; shared by every mesh drawing from it. */
  getPoolIndexTemplate() {
    return this.pool.indexTemplate();
  }
  /**
   * Uploads rows written since the last flush by copying only those rows
   * through a staging texture. (Constructor-time writes never appear here;
   * they ride the textures' initial full upload instead.)
   */
  flushPendingUploads(t) {
    if (this.pendingUploadRows.length > 0 || this.pendingCoreOnlyRows.length > 0) {
      const e = this.pendingCoreOnlyRows.length > 0, i = Z(
        e ? [...this.pendingUploadRows, ...this.pendingCoreOnlyRows] : this.pendingUploadRows
      ), s = e ? Z(this.pendingUploadRows) : i, r = this.poolFloatTextures === "float16" ? S.HalfFloatType : S.FloatType;
      this.uploadRows(t, i, 4, [
        {
          key: "centers",
          texture: this.centersTexture,
          data: gt(this.centersTexture, this.backing.centers),
          type: this.centersTexture.type,
          encodeHalf: this.poolFloatTextures === "float16"
        },
        {
          key: "colors",
          texture: this.dataTextures[1],
          data: this.backing.colors,
          type: S.UnsignedByteType
        },
        {
          key: "covarianceA",
          texture: this.dataTextures[2],
          data: this.backing.covarianceA,
          type: r,
          encodeHalf: this.poolFloatTextures === "float16"
        },
        {
          key: "covarianceB",
          texture: this.dataTextures[3],
          data: this.backing.covarianceB,
          type: S.FloatType
        }
      ]), this.shPackedTextures.length > 0 && s.length > 0 && this.uploadRows(
        t,
        s,
        4,
        this.shPackedTextures.map((n, c) => ({
          key: `shPacked${c}`,
          texture: n,
          data: this.backing.shPacked[c],
          type: S.UnsignedIntType
        }))
      ), this.pendingUploadRows = [], this.pendingCoreOnlyRows = [];
    }
    for (const [e, i] of this.channels.entries()) {
      if (i.pendingRows.length === 0) continue;
      const s = Z(i.pendingRows);
      this.uploadRows(t, s, 1, [
        {
          key: `channel:${e}`,
          texture: i.texture,
          data: i.backing,
          type: i.textureType
        }
      ]), i.pendingRows = [];
    }
  }
  /**
   * Packs float32 CPU backing into the half GPU images for centers/covA.
   * Used once after a static constructor write so the initial `needsUpdate`
   * upload carries half bits (staging is skipped for that path).
   */
  syncHalfFloatPoolImages() {
    const t = this.dataTextures[0], e = this.dataTextures[2], i = t.image.data, s = e.image.data;
    tt(this.backing.centers, i), tt(this.backing.covarianceA, s), t.needsUpdate = !0, e.needsUpdate = !0;
  }
  /**
   * Uploads the given row spans of one or more same-layout pool textures via
   * per-region staging copies. Callers provide normalized spans so shared core
   * and packed-SH rows use one merge. The copyTextureToTexture call count, not
   * pixel volume, dominates. Staging textures are sized to a power-of-two
   * height bucket and reused; only the live row count is copied into the pool.
   */
  uploadRows(t, e, i, s) {
    const r = y.DATA_TEXTURE_WIDTH;
    for (const n of e)
      for (const { key: c, texture: l, data: h, type: d, encodeHalf: f } of s) {
        const g = h.subarray(
          n.start * r * i,
          (n.start + n.count) * r * i
        );
        let m = g;
        if (f) {
          const w = this.acquireHalfEncodeBuffer(c, g.length);
          tt(g, w, 0, g.length), m = w;
        }
        const p = this.acquireUploadStaging(
          c,
          m,
          r,
          n.count,
          l.format,
          d,
          i
        );
        $.min.set(0, 0), $.max.set(r, n.count), t.copyTextureToTexture(
          p,
          l,
          $,
          It.set(0, n.start)
        ), this.updateTimings.textureCopyCount++, this.updateTimings.textureCopyBytes += n.count * r * i * m.BYTES_PER_ELEMENT;
      }
  }
  /** Reuses a same-length half encode buffer for one staging key. */
  acquireHalfEncodeBuffer(t, e) {
    const i = this.halfEncodeBuffers.get(t);
    if (i && i.length >= e) return i.subarray(0, e);
    const s = Ct(e), r = new Uint16Array(s);
    return this.halfEncodeBuffers.set(t, r), r.subarray(0, e);
  }
  /**
   * Reuses a power-of-two-height staging texture for this upload. WebGPU
   * texture dimensions are immutable, so each cached entry is a height bucket;
   * {@link uploadRows} copies only the live row count via `srcRegion`. Keeping
   * a small LRU per channel avoids recreating staging resources when a stream
   * alternates among many exact row counts.
   */
  acquireUploadStaging(t, e, i, s, r, n, c) {
    var p;
    const l = Ct(s);
    let h = this.uploadStaging.get(t);
    h || (h = /* @__PURE__ */ new Map(), this.uploadStaging.set(t, h));
    const d = h.get(l);
    if (d)
      return d.image.data.set(e), d.needsUpdate = !0, h.delete(l), h.set(l, d), d;
    const f = i * l * c;
    let g;
    e instanceof Uint16Array ? g = new Uint16Array(f) : e instanceof Uint8Array ? g = new Uint8Array(f) : e instanceof Uint32Array ? g = new Uint32Array(f) : g = new Float32Array(f), g.set(e);
    const m = new S.DataTexture(
      g,
      i,
      l,
      r,
      n
    );
    if (r === S.RGBAIntegerFormat && (m.magFilter = S.NearestFilter, m.minFilter = S.NearestFilter), m.needsUpdate = !0, h.set(l, m), h.size > oi) {
      const w = h.keys().next().value;
      (p = h.get(w)) == null || p.dispose(), h.delete(w);
    }
    return this.updateTimings.stagingTextureAllocations++, m;
  }
  /** Gathers everything the material graph reads. See `splat-mesh-material.ts`. */
  graphInputs(t, e) {
    return {
      textures: t,
      sh: e,
      ...this.shCache ? { shFinalColor: this.shCache.finalColor } : {},
      sourcePlacement: this.perSourceSort,
      displayColorModifier: this.displayColorModifierValue,
      // The uniform node instances, shared with the pick graph on purpose: one
      // per-frame write then reaches both.
      uniforms: {
        focal: this.focal,
        viewport: this.viewport,
        frustumMargin: this.frustumMargin,
        localCameraPosition: this.localCameraPosition,
        pixelScaleLimit: this.pixelScaleLimit,
        revealMultiplier: this.revealMultiplier,
        dofFocusDistance: this.dofFocusDistance,
        dofAperture: this.dofAperture,
        screenBandMin: this.screenBandMin,
        screenBandMax: this.screenBandMax
      },
      pick: this.picker.uniforms,
      settings: {
        maxStdDev: this.maxStdDev,
        minSplatSizePx: this.minSplatSizePx,
        antialias: this.antialias,
        projectedFilterProfile: this.projectedFilterProfile,
        srgbOutput: this.srgbOutput,
        performanceProfile: this.performanceProfileValue,
        maxScreenRadiusPx: this.maxSplatScreenRadius,
        minScreenRadiusPx: this.minSplatScreenRadius,
        foveationMode: this.foveationMode,
        maxAspect: this.maxSplatAspect,
        lodAlpha: this.lodAlpha,
        minPixelSize: this.resolvedContributionCulls().minPixelSize,
        minContribution: this.resolvedContributionCulls().minContribution
      },
      // The live map: a rebuild after defineChannel must see the new entry.
      channels: this.channels,
      modifiers: this.modifierList
    };
  }
  buildMaterial(t, e) {
    const i = this.graphInputs(t, e);
    this.computeProjectionActive && this.projectedPipeline && (i.projected = {
      clipCenters: this.projectedPipeline.buffers.clipCenters,
      axes: this.projectedPipeline.buffers.axes,
      parameters: this.projectedPipeline.buffers.parameters,
      capacity: this.capacity,
      packedColor: this.projectedPipeline.packedColor
    }), pt(this.material, "display", i), this.picker.rebuildMaterial();
  }
  clearShCache() {
    this.shCache && (this.shCacheRenderer && this.shCache.dispose(this.shCacheRenderer), this.shCache = null, this.shCacheSh = null, this.shCacheRenderer = null, this.buildMaterial(this.materialInputs.textures, this.materialInputs.sh), this.material.needsUpdate = !0);
  }
  webGpuBackend(t) {
    return t.backend;
  }
  /** Reads the adapter and device signals of the auto projection policy. */
  readAutomaticProjectionDevice(t) {
    var n, c;
    const e = this.webGpuBackend(t), i = (n = e.device) == null ? void 0 : n.adapterInfo, s = i !== void 0 && (i.isFallbackAdapter === !0 || [
      i.vendor,
      i.architecture,
      i.device,
      i.description
    ].some((l) => typeof l == "string" && l.length > 0)), r = [
      i == null ? void 0 : i.vendor,
      i == null ? void 0 : i.architecture,
      i == null ? void 0 : i.device,
      i == null ? void 0 : i.description
    ].join(" ").toLowerCase();
    return {
      isWebGpu: e.isWebGPUBackend === !0,
      gpuClass: s ? de(i) : void 0,
      // Only NVIDIA Ampere has the full measured static-SH corpus so far.
      // A generic discrete adapter is not evidence that this policy will win.
      isValidatedDeviceClass: /nvidia/.test(r) && /ampere|ga10[2-9]|rtx\s*30/.test(r),
      isAppleSiliconMac: this.isAppleSiliconMac(t),
      isMobile: ((c = vt()) == null ? void 0 : c.isMobile) === !0
    };
  }
  /** Resolves and locks the auto projection decision from reusable scene and device signals. */
  resolvedProjectionStrategy(t) {
    var s;
    if (this.projectionStrategyValue === "vertex") return "vertex";
    if (this.projectionStrategyValue.mode === "explicit") return "compute";
    if (this.automaticProjectionStrategy !== null) return this.automaticProjectionStrategy;
    this.automaticProjectionDevice ?? (this.automaticProjectionDevice = this.readAutomaticProjectionDevice(t));
    const e = this.resolvedContributionCulls(), i = this.projectionStrategyValue.resolveAutomatic({
      capacity: this.capacity,
      hasSh: this.materialInputs.sh !== null,
      hasBalancedContributionCulls: e.minPixelSize >= 2 && e.minContribution >= 3,
      isStatic: this.isStatic,
      ownsPool: this.ownsPool,
      isXr: ((s = t.xr) == null ? void 0 : s.isPresenting) === !0,
      isUnifiedSource: this.unifiedPickVisibility !== null,
      hasSourcePlacement: this.perSourceSort !== null,
      hasModifiers: this.modifierList.length > 0,
      usesCountingSort: this.sortStrategy === "counting",
      usesFoveation: this.foveationMode === "frontier" || this.foveationMode === "band" && (this.minSplatScreenRadius > 0 || this.maxSplatScreenRadius > 0),
      ...this.automaticProjectionDevice
    });
    return this.automaticProjectionReason = i.reason, i.strategy === "vertex" && ci.has(i.reason) ? "vertex" : (this.automaticProjectionStrategy = i.strategy, i.strategy);
  }
  /** Apple Silicon and auto-selected desktop compute paths use generated final color. */
  appleMacAutoSmallWorkload(t) {
    return this.shEvaluation !== "auto" || this.capacity >= Mt ? !1 : this.isAppleSiliconMac(t);
  }
  /** macOS without touch on an Apple/Metal WebGPU adapter. */
  isAppleSiliconMac(t) {
    var n, c;
    const e = (n = this.webGpuBackend(t).device) == null ? void 0 : n.adapterInfo, i = [e == null ? void 0 : e.vendor, e == null ? void 0 : e.architecture, e == null ? void 0 : e.device, e == null ? void 0 : e.description].join(" ").toLowerCase(), s = typeof navigator > "u" ? null : navigator, r = s ? ((c = s.userAgentData) == null ? void 0 : c.platform) ?? s.platform : "";
    return (r === "macOS" || /mac/i.test(r)) && ((s == null ? void 0 : s.maxTouchPoints) ?? 0) <= 1 && (i.includes("apple") || i.includes("metal"));
  }
  shEvaluationWantsCompute(t) {
    var c, l;
    if (this.shEvaluation === "compute") return !0;
    if (this.shEvaluation !== "auto") return !1;
    const e = (c = this.webGpuBackend(t).device) == null ? void 0 : c.adapterInfo, i = [
      e == null ? void 0 : e.vendor,
      e == null ? void 0 : e.architecture,
      e == null ? void 0 : e.device,
      e == null ? void 0 : e.description
    ].join(" ").toLowerCase(), s = typeof navigator > "u" ? null : navigator, r = s ? ((l = s.userAgentData) == null ? void 0 : l.platform) ?? s.platform : "";
    return (r === "macOS" || /mac/i.test(r)) && ((s == null ? void 0 : s.maxTouchPoints) ?? 0) <= 1 && (i.includes("apple") || i.includes("metal")) && this.capacity >= Mt || H(this.projectionStrategyValue) && this.automaticProjectionStrategy === "compute";
  }
  /**
   * Synchronous SH-cache capability gate shared by evaluation and projection.
   * Independent of `shEvaluation` so both call sites agree within a frame.
   */
  shComputeCacheIneligibleReason(t) {
    var c, l;
    const e = this.webGpuBackend(t), i = this.materialInputs.sh, s = (c = e.device) == null ? void 0 : c.limits, r = this.capacity * 4, n = Math.ceil(this.capacity / y.DATA_TEXTURE_WIDTH);
    return e.isWebGPUBackend !== !0 ? "webgl" : this.ownsPool ? !this.isStatic && this.shEvaluation !== "compute" ? "auto-dynamic-pool" : this.perSourceSort !== null ? "source-placement" : this.modifierList.length > 0 ? "modifiers" : this.unifiedPickVisibility !== null ? "unified-source" : (l = t.xr) != null && l.isPresenting ? "xr" : i === null ? "sh-disabled" : !s || n > (s.maxTextureDimension2D ?? Number.POSITIVE_INFINITY) ? "device-limits" : r > ai ? "workload-limit" : this.shCacheFailed ? "initialization-failed" : null : "shared-pool";
  }
  /** True when this frame's vertex stage will sample the SH cache for color. */
  shCacheWillSupplyColor(t) {
    return this.shEvaluationWantsCompute(t) && this.shComputeCacheIneligibleReason(t) === null;
  }
  ensureShCacheModule() {
    this.ShCacheCtor || this.shCacheLoading || (this.shCacheLoading = !0, import("./sh-compute-cache-XFdStdW5.js").then(({ ShComputeCache: t }) => {
      this.disposed || (this.ShCacheCtor = t);
    }).catch((t) => {
      this.shCacheFailed = !0, z(`SplatMesh: SH compute module failed; keeping vertex SH. ${String(t)}`);
    }));
  }
  /** Apple Silicon Macs use generated final color; every other auto cohort stays vertex. */
  prepareShEvaluation(t, e = !1, i = !1, s = !1) {
    if (!this.shEvaluationWantsCompute(t)) {
      this.shEvaluationState.reason = this.shEvaluation === "auto" ? this.appleMacAutoSmallWorkload(t) ? this.materialInputs.sh === null ? "sh-disabled" : "apple-mac-small-workload" : "unvalidated-auto-device" : "explicit-vertex";
      return;
    }
    const n = this.materialInputs.sh, c = this.shComputeCacheIneligibleReason(t);
    if (c !== null || n === null) {
      this.shEvaluationState.reason = c ?? "sh-disabled", this.clearShCache();
      return;
    }
    if (!this.ShCacheCtor) {
      this.shEvaluationState.reason = "loading-compute-module", this.ensureShCacheModule();
      return;
    }
    if (this.shCache && (this.shCacheSh !== n || this.shCacheRenderer !== t) && this.clearShCache(), !this.shCache)
      try {
        this.shCache = new this.ShCacheCtor({
          capacity: this.capacity,
          centersTexture: this.centersTexture,
          colorsTexture: this.materialInputs.textures.colorsTexture,
          covarianceBTexture: this.materialInputs.textures.covarianceBTexture,
          dataTextureWidth: y.DATA_TEXTURE_WIDTH,
          sh: n,
          localCameraPosition: this.localCameraPosition,
          localViewProjection: this.shViewProjection,
          frustumMargin: this.frustumMargin,
          // Compute projection has already compacted the current draw
          // survivors before SH preparation runs. Let camera/view cache
          // refreshes use that list and its GPU-written indirect count rather
          // than walking every pool slot; vertex projection keeps the full
          // cache path by omitting these borrowed projector buffers.
          ...this.computeProjectionActive && this.projectedPipeline ? {
            visibleIndices: this.projectedPipeline.buffers.visibleIndices,
            visibleCount: this.projectedPipeline.buffers.visibleCount,
            visibleDispatchArgs: this.projectedPipeline.buffers.dispatchArgs
          } : {}
        }), this.shCacheSh = n, this.shCacheRenderer = t, this.buildMaterial(this.materialInputs.textures, n), this.material.needsUpdate = !0;
      } catch (h) {
        this.shCacheFailed = !0, this.shEvaluationState.reason = "initialization-failed", this.clearShCache(), z(`SplatMesh: SH cache allocation failed; keeping vertex SH. ${String(h)}`);
        return;
      }
    const l = this.shCache.prepare(
      t,
      this.activeCount,
      this.localCameraPosition.value,
      this.contentRevision,
      this.graphRevision,
      performance.now(),
      e,
      i,
      s
    );
    this.shEvaluationState.reason = l === "cache-between-sorts" ? "camera-motion-cached" : this.computeProjectionActive ? H(this.projectionStrategyValue) ? "auto-projection-cache" : "compute-projection-cache" : this.shEvaluation === "auto" ? "apple-mac-auto" : "explicit-compute";
  }
  /** Builds/runs the opt-in mono projection cache and its dense-list sorter. */
  prepareProjectedSort(t, e, i, s = !1) {
    var d, f, g;
    if (this.resolvedProjectionStrategy(i) !== "compute")
      return this.projectionStrategyState.effective = "vertex", this.projectionStrategyState.reason = H(
        this.projectionStrategyValue
      ) ? this.automaticProjectionReason : "explicit-vertex", this.setComputeProjectionActive(!1), !1;
    const c = this.webGpuBackend(i).isWebGPUBackend === !0 ? (d = i.xr) != null && d.isPresenting ? "xr" : this.unifiedPickVisibility !== null ? "unified-source" : this.ownsPool ? this.perSourceSort !== null ? "source-placement" : this.modifierList.length > 0 ? "modifiers" : this.sortStrategy !== "counting" ? "sort-strategy" : this.foveationMode === "frontier" || this.foveationMode === "band" && (this.minSplatScreenRadius > 0 || this.maxSplatScreenRadius > 0) ? "foveation" : this.projectionPipelineFailed ? "initialization-failed" : null : "shared-pool" : "webgl";
    if (c)
      return this.projectionStrategyState.effective = "vertex", this.projectionStrategyState.reason = c, this.setComputeProjectionActive(!1), !1;
    const l = this.shCacheWillSupplyColor(i);
    if (l && !this.ShCacheCtor)
      return this.ensureShCacheModule(), this.projectionStrategyState.effective = "vertex", this.projectionStrategyState.reason = "loading-sh-cache-module", this.setComputeProjectionActive(!1), !1;
    const h = !l && this.materialInputs.sh !== null;
    if (this.projectedPipeline && this.projectedPipeline.packedColor !== h && this.resetProjectedPipeline(), !this.projectedPipeline)
      try {
        if (ti(i, this.capacity * 16, this.capacity), !st(this.projectionStrategyValue))
          throw new Error("SplatMesh: compute projection strategy is not configured.");
        this.projectedPipeline = this.projectionStrategyValue.createStandalone({
          renderer: i,
          capacity: this.capacity,
          sourceIndex: this.sourceIndexAttribute,
          centersTexture: this.materialInputs.textures.centersTexture,
          colorsTexture: this.materialInputs.textures.colorsTexture,
          covarianceATexture: this.materialInputs.textures.covarianceATexture,
          covarianceBTexture: this.materialInputs.textures.covarianceBTexture,
          dataTextureWidth: y.DATA_TEXTURE_WIDTH,
          focal: this.focal,
          viewport: this.viewport,
          maxStdDev: this.maxStdDev,
          minSplatSizePx: this.minSplatSizePx,
          antialias: this.antialias,
          projectedLowPassVariance: this.projectedFilterProfile === "lcc" ? 0.1 : 0.3,
          compensateProjectedLowPass: this.antialias || this.projectedFilterProfile === "lcc",
          dofFocusDistance: this.dofFocusDistance,
          dofAperture: this.dofAperture,
          maxAspect: this.maxSplatAspect,
          lodAlpha: this.lodAlpha,
          ...this.resolvedContributionCulls(),
          sortMetric: this.sortMetric,
          localCameraPosition: this.localCameraPosition,
          sh: h ? this.materialInputs.sh : null
        }), this.projectedSorter = new St({
          renderer: i,
          capacity: this.capacity,
          centersTexture: this.centersTexture,
          dataTextureWidth: y.DATA_TEXTURE_WIDTH,
          splatIndexAttribute: this.splatIndexAttribute,
          sourceIndexAttribute: this.sourceIndexAttribute,
          visibleIndexAttribute: this.projectedPipeline.buffers.visibleIndices,
          projectedParametersAttribute: this.projectedPipeline.buffers.parameters,
          visibleCountAttribute: this.projectedPipeline.buffers.visibleCount,
          indirectDispatchAttribute: this.projectedPipeline.buffers.dispatchArgs,
          sortMetric: this.sortMetric
        });
      } catch (m) {
        return (f = this.projectedSorter) == null || f.dispose(), this.projectedSorter = null, (g = this.projectedPipeline) == null || g.dispose(), this.projectedPipeline = null, this.projectionPipelineFailed = !0, this.projectionStrategyState.effective = "vertex", this.projectionStrategyState.reason = "initialization-failed", z(
          `SplatMesh: compute projection unavailable; keeping vertex projection. ${String(m)}`
        ), this.setComputeProjectionActive(!1), !1;
      }
    return this.setComputeProjectionActive(!0), this.currentModelView.multiplyMatrices(e.matrixWorldInverse, this.matrixWorld), this.needsProjectedSort(t, s) ? (this.refreshSortBounds(), this.projectedPipeline.prepare(
      this.currentModelView,
      t.projectionMatrix,
      this.activeCount
    ), this.flushHeldGpuActiveList(), this.activeCount > 0 && (this.projectedSorter.sort(
      this.currentModelView,
      this.activeCount,
      this.boundingSphereLocal,
      ot(t, this.sortMetric, this.viewport.value)
    ), this.markSortSubmission(this.activeCount)), this.recordProjectedSort(t), this.sortedActiveListVersion = this.activeListVersion, this.orderIsForeign = !1, this.publishHeldGpuDrawCount(), this.projectionStrategyState.effective = "compute", this.projectionStrategyState.reason = H(
      this.projectionStrategyValue
    ) ? this.automaticProjectionReason : "explicit-compute", this.onActiveListReady(this.activeListVersion), !0) : (this.projectionStrategyState.effective = "compute", this.projectionStrategyState.reason = H(
      this.projectionStrategyValue
    ) ? this.automaticProjectionReason : "explicit-compute", !1);
  }
  setComputeProjectionActive(t) {
    var e;
    this.computeProjectionActive !== t && (this.computeProjectionActive = t, t || this.invalidateProjectedSortCache(), this.picker.markNeedsUpdate(), this.geometry.setIndirect(
      t ? ((e = this.projectedPipeline) == null ? void 0 : e.buffers.drawArgs) ?? null : null
    ), this.materialInputs && (this.buildMaterial(this.materialInputs.textures, this.materialInputs.sh), this.material.needsUpdate = !0), this.invalidateSort());
  }
  resetProjectedPipeline() {
    var t, e;
    this.setComputeProjectionActive(!1), this.invalidateProjectedSortCache(), (t = this.projectedSorter) == null || t.dispose(), this.projectedSorter = null, (e = this.projectedPipeline) == null || e.dispose(), this.projectedPipeline = null, this.projectionPipelineFailed = !1;
  }
  /** Returns whether culling, projected attributes, or list order need rebuilding. */
  needsProjectedSort(t, e) {
    return e || !this.lastProjectedModelView.equals(this.currentModelView) || !this.lastProjectedProjection.equals(t.projectionMatrix) || this.projectedActiveListVersion !== this.activeListVersion || this.projectedContentRevision !== this.contentRevision || this.projectedActiveCount !== this.activeCount || this.projectedViewportX !== this.viewport.value.x || this.projectedViewportY !== this.viewport.value.y || this.projectedDofFocusDistance !== this.dofFocusDistance.value || this.projectedDofAperture !== this.dofAperture.value;
  }
  /** Captures every input consumed by the projected compute passes. */
  recordProjectedSort(t) {
    this.lastProjectedModelView.copy(this.currentModelView), this.lastProjectedProjection.copy(t.projectionMatrix), this.projectedActiveListVersion = this.activeListVersion, this.projectedContentRevision = this.contentRevision, this.projectedActiveCount = this.activeCount, this.projectedViewportX = this.viewport.value.x, this.projectedViewportY = this.viewport.value.y, this.projectedDofFocusDistance = this.dofFocusDistance.value, this.projectedDofAperture = this.dofAperture.value;
  }
  /** Makes the next compute-projection update rebuild all projected buffers. */
  invalidateProjectedSortCache() {
    this.projectedActiveListVersion = -1, this.projectedContentRevision = -1, this.projectedActiveCount = -1, this.projectedViewportX = Number.NaN, this.projectedViewportY = Number.NaN, this.projectedDofFocusDistance = Number.NaN, this.projectedDofAperture = Number.NaN;
  }
  requestSortIfNeeded(t, e) {
    if (this.deferSortRequestOnce && (this.deferSortRequestOnce = !1, this.activeListVersion === this.sortedActiveListVersion && !this.orderIsForeign))
      return !1;
    if (this.activeCount === 0)
      return this.flushHeldGpuActiveList(), this.publishHeldGpuDrawCount(), !1;
    this.currentModelView.multiplyMatrices(t.matrixWorldInverse, this.matrixWorld), this.writeSortState(t);
    const i = e.backend.isWebGPUBackend === !0, s = i ? performance.now() : 0;
    if (!this.orderIsForeign) {
      if (i) {
        if (!this.sortScheduler.shouldSubmit(
          this.currentSortState,
          this.lastSortedState,
          this.activeCount,
          s
        ) && !this.displacedSortDue(s))
          return !1;
      } else if (
        // WebGL2 has no cadence, but a content swap under a stationary camera
        // still invalidated the draw order (the swap reset it to unsorted
        // active order) - skipping here would leave the scene blend-order
        // broken until the camera next moved.
        !this.sortScheduler.hasPendingForce() && this.currentSortState.equals(this.lastSortedState)
      )
        return !1;
    }
    if (this.refreshSortBounds(), this.sorter ?? (this.sorter = this.createSorter(e)), !this.sorter) return !1;
    this.flushHeldGpuActiveList();
    const r = this.sortDisplacementRevision;
    return this.sorter.sort(
      this.currentModelView,
      this.activeCount,
      this.boundingSphereLocal,
      ot(t, this.sortMetric, this.viewport.value)
    ) ? (this.lastSortedState.copy(this.currentSortState), this.sortedDisplacementRevision = r, this.orderIsForeign = !1, this.sortScheduler.markAccepted(s), this.sorter.kind !== "worker" && this.markSortSubmission(this.activeCount), this.sorter.kind !== "worker" && (this.sortedActiveListVersion = this.activeListVersion, this.publishHeldGpuDrawCount(), this.onActiveListReady(this.activeListVersion)), !0) : (this.abandonHeldGpuActiveListUpload(), !1);
  }
  /**
   * Refreshes {@link boundingSphereLocal} - the sphere the sorter quantizes
   * depth over - when {@link boundsDirty}. The base mesh uses its local splat
   * bounds and {@link displacementBounds}; a unified {@link MergedSplatMesh}
   * overrides this to supply a world-space bound spanning all its sources
   * (whose transforms live in the shader). Overrides keep the declared reach
   * through {@link withDisplacementBounds} or {@link includeDisplacementBounds}.
   */
  refreshSortBounds() {
    this.boundsDirty && (this.withDisplacementBounds(this.localBounds).getBoundingSphere(this.boundingSphereLocal), this.boundsDirty = !1);
  }
  /** The data texture backing a channel defined with {@link defineChannel}. */
  channelTexture(t) {
    var e;
    return (e = this.channels.get(t)) == null ? void 0 : e.texture;
  }
  /** CPU backing storage of a float channel, for internal CPU-side consumers. */
  channelBacking(t) {
    const e = this.channels.get(t);
    if (!e || !(e.backing instanceof Float32Array))
      throw new Error(`SplatMesh: float channel "${t}" is missing.`);
    return e.backing;
  }
  /**
   * Forces the next {@link update} to re-sort even if the camera has not moved
   * - used by a unified pool when a source's transform changes, since the depth
   * order then changes without any camera motion.
   */
  invalidateSort() {
    this.sortScheduler.invalidate(), this.boundsDirty = !0;
  }
  /**
   * Whether {@link invalidateSortDisplacement} moved splats the current order
   * does not reflect and the cadence admits a sort now. Only a sorter that
   * applies {@link sortDisplacement} can fix the order, so an empty list (or a
   * placement pool, which ignores it) never asks.
   */
  displacedSortDue(t) {
    return this.sortDisplacementList.length > 0 && this.perSourceSort === null && this.sortDisplacementRevision !== this.sortedDisplacementRevision && this.sortScheduler.isCadenceDue(this.activeCount, t);
  }
  /**
   * Builds the sort-key center for {@link sortDisplacement}: the pool center
   * plus the offset the listed modifiers fold to, in mesh-local space. `null`
   * when there is nothing to apply, which keeps the sorter's original graph.
   */
  sortCenterAdapter() {
    const t = this.sortDisplacementList;
    if (t.length === 0 || this.perSourceSort !== null) return null;
    const { colorsTexture: e, covarianceATexture: i, covarianceBTexture: s } = this.materialInputs.textures, r = this.localCameraPosition, n = (c) => () => {
      throw new Error(
        `SplatMesh.sortDisplacement: a sort displacement modifier read "${c}", which the sort pass has no camera for. Use localCenter or cameraLocal.`
      );
    };
    return ({ center: c, poolIndex: l, texel: h }) => {
      const d = c.toVar(), f = le(t, r, {
        index: l.toVar(),
        localCenter: d,
        color: K(e, h),
        // Same least-variance axis as the gather pass, from the pool covariance.
        makeNormal: () => {
          const g = K(i, h), m = K(s, h), p = $t(
            rt(g.x.add(1e-8), g.y, g.z),
            rt(g.y, g.w.add(1e-8), m.x),
            rt(g.z, m.x, m.y.add(1e-8))
          ).inverse(), w = r.sub(d), v = p.mul(p.mul(w)).normalize();
          return v.mul(v.dot(w).sign());
        },
        makeChannel: (g) => {
          const m = this.channelTexture(g);
          if (!m)
            throw new Error(
              `SplatMesh.sortDisplacement: a modifier reads channel "${g}", which is not defined.`
            );
          return K(m, h).r;
        },
        makeWorldCenter: n("worldCenter"),
        makeViewCenter: n("viewCenter"),
        makeLocalToView: n("localToView"),
        makeCameraWorld: n("cameraWorld")
      });
      return f.offset === null ? d : d.add(f.offset);
    };
  }
  /**
   * Writes the camera/mesh state that can change the selected ordering key.
   * Radial distance is invariant under camera rotation, so its state contains
   * the mesh's world linear transform and camera-relative translation only.
   */
  writeSortState(t) {
    if (this.sortMetric === "depth") {
      this.currentSortState.copy(this.currentModelView);
      return;
    }
    he(this.matrixWorld, t.matrixWorld, this.currentSortState);
  }
  createSorter(t) {
    if (!(t.backend.isWebGPUBackend === !0) || this.sortStrategy === "worker")
      return new ye(
        {
          capacity: this.capacity,
          rowWidth: y.DATA_TEXTURE_WIDTH,
          centers: this.backing.centers,
          perSource: this.perSourceSort ? {
            sourceIds: this.perSourceSort.sourceIds,
            matrices: this.perSourceSort.matrices
          } : void 0,
          splatIndexAttribute: this.splatIndexAttribute,
          takeDirtyRows: () => [],
          getActiveSpans: () => this.currentWorkerSpans(),
          captureSnapshot: () => this.captureWorkerPublication(),
          hasPendingPublication: () => this.workerPublicationPending !== null,
          onOrderApplied: () => {
            this.drawListSorted = !0;
          },
          onOrderReady: (r, n) => this.queueWorkerPublication(r, n),
          onSortFailure: (r) => this.restoreWorkerPublication(r)
        },
        this.sortMetric
      );
    const i = this.sortCenterAdapter(), s = {
      renderer: t,
      capacity: this.poolRows * y.DATA_TEXTURE_WIDTH,
      centersTexture: this.centersTexture,
      dataTextureWidth: y.DATA_TEXTURE_WIDTH,
      splatIndexAttribute: this.splatIndexAttribute,
      sourceIndexAttribute: this.sourceIndexAttribute,
      ...this.perSourceSort ? { perSource: this.perSourceSort } : {},
      ...i ? { sortCenter: i } : {}
    };
    return typeof this.sortStrategy != "string" ? this.sortStrategy.create({ ...s, sortMetric: this.sortMetric }) : new St({ ...s, sortMetric: this.sortMetric });
  }
};
o(y, "DATA_TEXTURE_WIDTH", Jt);
let kt = y;
function Di(u) {
  return u.sortDisplacementRevision;
}
const X = new S.Box3(), Tt = new Uint32Array(0), It = new S.Vector2(), $ = new S.Box2(), I = new S.Vector3(), L = new S.Vector3(), et = new S.Vector3(), j = new S.Vector2(), J = new S.Vector3(), Et = new S.Matrix4(), Dt = new S.Matrix4(), hi = 180, Vt = 31, ui = 64;
function Lt(u) {
  if (u !== void 0 && (!Number.isFinite(u) || u <= 0))
    throw new RangeError("SplatMesh maxStdDev must be a finite number greater than 0.");
  return u;
}
function di(u) {
  if (u !== void 0 && (!Number.isFinite(u) || u < 0))
    throw new RangeError("SplatMesh minSplatSizePx must be a finite number >= 0.");
  return u;
}
function jt(u, a) {
  if (u !== void 0 && (!Number.isFinite(u) || u < 0))
    throw new RangeError(`SplatMesh ${a} must be a finite number >= 0.`);
  return u;
}
function ht(u) {
  if (u === void 0) return 0;
  if (!Number.isFinite(u) || u < 0)
    throw new RangeError("SplatMesh screen-radius cull must be a finite number ≥ 0.");
  return u;
}
const pi = 1;
function fi(u) {
  if (u === void 0) return pi;
  if (!Number.isFinite(u) || u <= 0)
    throw new RangeError("SplatMesh foveationTargetPx must be a finite number > 0.");
  return u;
}
const mi = 9e5;
function gi(u) {
  if (u === void 0) return mi;
  if (!Number.isFinite(u) || u <= 0)
    throw new RangeError("SplatMesh foveationDrawBudget must be a finite number > 0.");
  return u;
}
export {
  mi as D,
  kt as S,
  Ze as U,
  Je as W,
  pi as a,
  ti as b,
  we as c,
  Ke as d,
  Qe as e,
  Ue as f,
  Ge as g,
  Pt as h,
  st as i,
  Di as j,
  Se as k,
  Ti as r,
  Ei as s,
  Ii as w,
  ki as x,
  ve as y
};
//# sourceMappingURL=splat-mesh-CcZo5KNM.js.map
