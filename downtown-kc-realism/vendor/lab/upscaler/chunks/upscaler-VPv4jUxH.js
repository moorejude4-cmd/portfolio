var ae = Object.defineProperty;
var ne = (o, e, t) => e in o ? ae(o, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : o[e] = t;
var s = (o, e, t) => ne(o, typeof e != "symbol" ? e + "" : e, t);
import { D as y, U as b, d as ue, n as I, e as D, a as W, l as z } from "./upscaler-DnH0vPgF.js";
import { M as he } from "./upscaler-Cw4Mw0qo.js";
import * as c from "../../../three.webgpu.js";
import { StorageTexture as le, RTTNode as ce, Node as G, NodeUpdateType as J, TSL as pe } from "../../../three.webgpu.js";
import { velocity as de, mrt as w, output as M, uniform as N, mix as L, texture as q, convertToTexture as _e, nodeObject as g, passTexture as Q, pass as fe } from "../../../three.tsl.js";
import { NoColorSpace as ge, RGBAFormat as U, HalfFloatType as P, UnsignedByteType as me, RedFormat as X, FloatType as d, NearestFilter as _, Matrix4 as T, Vector2 as p, DataTexture as ve } from "../../../three.module.js";
function Y(o) {
  const e = o.backend, t = e == null ? void 0 : e.device;
  if (!t)
    throw new Error(
      "@pmndrs/upscaler: renderer has no GPUDevice. Await renderer.init() and ensure the WebGPU backend is active (not the WebGL fallback)."
    );
  return t;
}
function h(o, e) {
  var i;
  const r = (i = o.backend.get(e)) == null ? void 0 : i.texture;
  if (!r)
    throw new Error(
      `@pmndrs/upscaler: no GPUTexture behind "${e.name || e.uuid}". Render to it once or call renderer.initTexture(texture) before dispatching.`
    );
  return r;
}
function $(o) {
  return (e) => {
    const t = new le(e.width, e.height);
    switch (t.name = e.label, t.colorSpace = ge, t.generateMipmaps = !1, e.format) {
      case "r32float":
        t.format = X, t.type = d, t.minFilter = _, t.magFilter = _;
        break;
      case "rgba8unorm":
        t.format = U, t.type = me;
        break;
      case "rgba16float":
        t.format = U, t.type = P;
        break;
    }
    return o.initTexture(t), { gpu: h(o, t), handle: t, destroy: () => t.dispose() };
  };
}
function xe(o, e, t, r, i) {
  const a = o.view, n = { camera: o, view: a ? { ...a } : null };
  if (a != null && a.enabled)
    a.offsetX += e * a.width / r, a.offsetY += t * a.height / i;
  else {
    const u = a ?? {
      enabled: !0,
      fullWidth: 1,
      fullHeight: 1,
      offsetX: 0,
      offsetY: 0,
      width: 1,
      height: 1
    };
    u.enabled = !0, u.fullWidth = r, u.fullHeight = i, u.offsetX = e, u.offsetY = t, u.width = r, u.height = i, o.view = u;
  }
  return o.updateProjectionMatrix(), n;
}
function Te(o) {
  const { camera: e, view: t } = o;
  t === null ? e.view = null : e.view ? Object.assign(e.view, t) : e.view = { ...t }, e.updateProjectionMatrix();
}
const ye = /* @__PURE__ */ new Map(), F = Object.freeze({ x: 0, y: 0 });
class f {
  constructor(e) {
    //* Public State
    /** Runtime tuning knobs — mutate freely between frames. */
    s(this, "settings", {
      sharpness: 0.8,
      rcasDenoise: !1,
      maxAccumulation: 24,
      exposure: 1,
      autoExposure: !0,
      lockThinFeatures: !0,
      detectShadingChanges: !0,
      debugView: y.None
    });
    /**
     * Jitter-free projection matrix for the current frame. Pass to the
     * scene velocity node (`velocity.setProjectionMatrix(...)`) — the
     * instance is stable, its contents update in `beginFrame`.
     */
    s(this, "unjitteredProjectionMatrix", new T());
    //* Internals
    s(this, "_renderer");
    s(this, "_internal");
    // Created on first use (configure/init), not in the constructor: the
    // renderer may not have its device yet. Dropped on dispose, so a later
    // configure starts over on the renderer's current device.
    s(this, "_core", null);
    s(this, "_gpuTiming");
    // The camera's view state from before this frame's jitter, held while the
    // jitter is applied (beginFrame → endFrame). Restoring from it, rather
    // than clearing, keeps an app-set view offset (tiled/multi-screen) intact.
    s(this, "_viewSnapshot", null);
    // Reused per dispatch: the core reads it synchronously.
    s(this, "_frame", { near: 0.1, far: 1e3, perspective: !0, reversedDepth: !1 });
    // Bench-only `camera` identity state (unused in production).
    s(this, "_reprojectData", new Float32Array(8));
    s(this, "_prevViewMatrix", new T());
    s(this, "_relativeView", new T());
    s(this, "_hasPrevView", !1);
    s(this, "_frameCamera", null);
    const { renderer: t, gpuTiming: r, ...i } = e;
    this._renderer = t, this._gpuTiming = r ?? !1, this._internal = i;
  }
  /** Baseline device capability only; does not compile or allocate anything. */
  static isSupported(e) {
    return b.isSupported(e);
  }
  /** Prepare the configured path. Call after renderer.init(); await before raw dispatch. */
  init() {
    return this.prepare();
  }
  /** Explicitly warms the current path and optional settings; also retries failed requests. */
  prepare() {
    return this._ensureCore().prepare();
  }
  /** Mandatory passes are ready; newly requested optional passes may still be preparing. */
  get isReady() {
    var e;
    return ((e = this._core) == null ? void 0 : e.isReady) ?? !1;
  }
  /** The debug view actually used by the most recent frame (None while preparing). */
  get activeDebugView() {
    var e;
    return ((e = this._core) == null ? void 0 : e.activeDebugView) ?? y.None;
  }
  _ensureCore() {
    var r;
    if (this._core) return this._core;
    const e = this._renderer, t = {
      ...this._internal,
      device: Y(e),
      allocateTexture: $(e),
      gpuTiming: this._gpuTiming,
      settings: this.settings,
      _reprojectData: (r = this._internal._crossFrameReconstruct) != null && r.cameraCompensated ? () => this._writeReproject() : void 0
    };
    return this._core = new b(t), this._core;
  }
  /**
   * (Re)configures resolutions and the active pipeline. Allocates the
   * working texture set — call on startup, resize, or mode change.
   * @param config - Display size, quality mode/ratio, and pipeline path
   */
  configure(e) {
    this._ensureCore().configure(e);
  }
  //* Accessors
  /** Render (input) resolution in pixels. */
  get renderWidth() {
    var e;
    return ((e = this._core) == null ? void 0 : e.renderWidth) ?? 0;
  }
  get renderHeight() {
    var e;
    return ((e = this._core) == null ? void 0 : e.renderHeight) ?? 0;
  }
  /** Display (output) resolution in pixels. */
  get displayWidth() {
    var e;
    return ((e = this._core) == null ? void 0 : e.displayWidth) ?? 0;
  }
  get displayHeight() {
    var e;
    return ((e = this._core) == null ? void 0 : e.displayHeight) ?? 0;
  }
  /** Current upscale ratio (display / render). */
  get upscaleRatio() {
    var e;
    return ((e = this._core) == null ? void 0 : e.upscaleRatio) ?? 1;
  }
  /** Number of jitter phases at the current ratio. */
  get jitterPhaseCount() {
    var e;
    return ((e = this._core) == null ? void 0 : e.jitterPhaseCount) ?? ue(1);
  }
  /**
   * This frame's sub-pixel jitter, in render pixels (`[-0.5, 0.5]` per axis).
   * x right, y down: the sample for render texel `(i, j)` sits at
   * `(i + 0.5 + x, j + 0.5 + y)` in the unjittered image's pixels, so a UV
   * offset is `(x / renderWidth, y / renderHeight)` and an NDC offset is
   * `(2x / renderWidth, −2y / renderHeight)`. It is exactly the offset
   * {@link beginFrame} applies to the camera's view (before scaling into an
   * app-set view offset's units) and the value the shaders reconcile history
   * against. `(0, 0)` when jitter is disabled or the path isn't `temporal`.
   * Valid from `beginFrame()` until the next one. The object is reused across
   * reads; copy it to keep a value.
   */
  get jitter() {
    var e;
    return ((e = this._core) == null ? void 0 : e.jitter) ?? F;
  }
  /**
   * The previous frame's jitter, same convention as {@link jitter}: the
   * offset reprojection compensates against. On the first frame after a
   * reset history is discarded, so nothing uses it there.
   */
  get jitterPrevious() {
    var e;
    return ((e = this._core) == null ? void 0 : e.jitterPrevious) ?? F;
  }
  /**
   * Index of this frame's {@link jitter} in
   * `generateJitterSequence(jitterPhaseCount)`, `0 … jitterPhaseCount − 1`.
   * `beginFrame()` advances before applying, so the first frame after
   * `configure()` or `resetHistory()` is phase 1, and phase 0 ends the cycle.
   * `0` when jitter is disabled or the path isn't `temporal`.
   */
  get jitterPhase() {
    var e;
    return ((e = this._core) == null ? void 0 : e.jitterPhase) ?? 0;
  }
  /**
   * The upscaled result as a three texture — sample it on a fullscreen
   * quad or feed it into later post-processing. Values remain in the
   * caller's linear/HDR domain; presentation is the caller's responsibility.
   */
  get outputTexture() {
    if (!this._core) throw new Error("@pmndrs/upscaler: configure() must run before outputTexture is used.");
    return this._core.output;
  }
  /**
   * The published temporal-guides bundle (dilated motion/depth,
   * disocclusion, and the late data products) as ordinary three textures.
   * Available on the `temporal` and `guides` paths after `configure()`.
   * See {@link TemporalGuides} for each product's contract, and
   * docs/temporal-guides.md for the frame stages and consumer rules.
   */
  get guides() {
    if (!this._core)
      throw new Error(
        "@pmndrs/upscaler: guides are only available on the temporal or guides paths, after configure()."
      );
    return this._core.guides;
  }
  /**
   * True while a split frame is in flight — {@link dispatchGuides} has run
   * this frame and {@link dispatchUpscale} hasn't yet. Lets a driver decide
   * between finishing the split frame and the monolithic {@link dispatch}.
   */
  get guidesPending() {
    var e;
    return ((e = this._core) == null ? void 0 : e.guidesPending) ?? !1;
  }
  /**
   * Per-pass GPU times (ms) of the latest timed frame, keyed by pass label.
   * Holds only the passes that frame ran, so summing it gives the frame's
   * upscale cost. Empty while {@link gpuTiming} is off, without
   * `timestamp-query` support, and for the first frame or so after timing
   * starts.
   */
  get gpuTimings() {
    var e;
    return ((e = this._core) == null ? void 0 : e.gpuTimings) ?? ye;
  }
  /**
   * Whether per-pass GPU timing is collected. Off by default: nothing in the
   * pipeline reads the timings, they exist for profiling. Each timed frame
   * attaches timestamp writes to every pass, resolves the queries and maps a
   * readback buffer; a timer holds 8 query sets and 16 buffers. Turning it
   * off frees all of that and empties {@link gpuTimings}; turning it on
   * allocates on the spot (or at `init()`), and timings start a frame or so
   * later.
   */
  get gpuTiming() {
    return this._gpuTiming;
  }
  set gpuTiming(e) {
    this._gpuTiming = e, this._core && (this._core.gpuTiming = e);
  }
  // The bench's timer bridge (bench/src/benchmark/BenchmarkResolver.ts)
  // reaches the core's GpuTimer through here.
  get _timer() {
    return this._core ? this._core._timer : null;
  }
  /** Drops all temporal history on the next dispatch (camera cut etc.). */
  resetHistory() {
    var e;
    (e = this._core) == null || e.resetHistory();
  }
  //* Frame Lifecycle
  /**
   * Starts a frame: advances the jitter sequence and applies it to the
   * camera as a sub-pixel view offset (same mechanism as three's TRAA).
   * The jitter composes with any view offset the app already set on the
   * camera (tiled or multi-screen rendering); {@link endFrame} restores
   * that offset exactly. No-op on non-temporal paths, or when jitter is
   * disabled (see the `jitter` config flag — the temporal path still
   * reprojects and accumulates, it just doesn't add the sub-pixel offset).
   * A frame that begins but never dispatches (a held, overlay-only redraw)
   * doesn't consume a phase: the next `beginFrame()` reuses it, so
   * `jitterPrevious` stays the phase the history was rendered with.
   * @param camera - The scene camera (perspective or orthographic)
   */
  beginFrame(e) {
    this._restoreView(), e.updateProjectionMatrix(), this.unjitteredProjectionMatrix.copy(e.projectionMatrix);
    const t = this._core, r = t == null ? void 0 : t.beginFrame();
    !t || !r || (this._viewSnapshot = xe(
      e,
      r.x,
      r.y,
      t.renderWidth,
      t.renderHeight
    ));
  }
  /**
   * Ends a frame: removes the jitter, putting the camera's view offset back
   * exactly as it was before {@link beginFrame} (none stays none; an
   * app-set offset keeps its values). No-op when no jitter was applied.
   * @param _camera - The camera passed to {@link beginFrame} (the restore
   * targets the camera recorded there)
   */
  endFrame(e) {
    this._restoreView();
  }
  _restoreView() {
    this._viewSnapshot && (Te(this._viewSnapshot), this._viewSnapshot = null);
  }
  /**
   * Encodes and submits the upscaling passes for this frame. Call after
   * the scene has been rendered into the input textures.
   * @param inputs - Scene color (+ depth/velocity for the temporal path) and frame info
   * @param camera - The scene camera (near/far and projection type)
   */
  dispatch(e, t) {
    this._readyCore().dispatch(this._resolveInputs(e), this._frameInfo(t));
  }
  /**
   * Encodes and submits only the early geometry stage — the reconstruct
   * pass producing the {@link TemporalGuides} products `dilatedMotion`,
   * `dilatedDepth`, and `disocclusion` — so effects that run before the
   * final beauty color exists can consume them.
   *
   * On the `temporal` path this starts a split frame: render/composite the
   * final color afterwards, then finish with {@link dispatchUpscale}. On
   * the `guides` path this is the whole frame. Queue ordering makes the
   * outputs visible to any work submitted afterwards — no explicit sync.
   * @param inputs - Depth + velocity (+ optional reset/deltaTime)
   * @param camera - The scene camera (near/far and projection type)
   */
  dispatchGuides(e, t) {
    const r = this._readyCore(), i = {
      depth: h(this._renderer, e.depth),
      velocity: h(this._renderer, e.velocity),
      reset: e.reset,
      resetTexture: e.resetTexture && h(this._renderer, e.resetTexture),
      deltaTime: e.deltaTime
    };
    r.dispatchGuides(i, this._frameInfo(t));
  }
  /**
   * Finishes a split frame: encodes and submits everything after the
   * geometry stage (reactive, exposure, shading change, accumulate, and
   * the RCAS/output pass). Requires {@link dispatchGuides} earlier in the
   * same frame; equivalent to {@link dispatch} apart from the split.
   * @param inputs - Scene color (+ optional reactive/exposure inputs)
   * @param camera - The camera passed to {@link dispatchGuides}
   */
  dispatchUpscale(e, t) {
    if (!this._core) throw new Error("@pmndrs/upscaler: await init() before dispatchUpscale().");
    this._core.dispatchUpscale(this._resolveInputs(e), this._frameInfo(t));
  }
  /** Releases all GPU resources. */
  dispose() {
    var e;
    (e = this._core) == null || e.dispose(), this._core = null;
  }
  //* Three Bridge
  // Dispatch before configure()/init() is the not-ready case, reported like
  // the core's own (warn once, then throw).
  _readyCore() {
    if (!this._core) throw I(this, "Upscaler", "preparing");
    return this._core;
  }
  _resolveInputs(e) {
    const t = this._renderer;
    return {
      color: h(t, e.color),
      depth: e.depth && h(t, e.depth),
      velocity: e.velocity && h(t, e.velocity),
      reactive: e.reactive && h(t, e.reactive),
      reactiveOpaqueColor: e.reactiveOpaqueColor && h(t, e.reactiveOpaqueColor),
      exposureTexture: e.exposureTexture && h(t, e.exposureTexture),
      preExposureTexture: e.preExposureTexture && h(t, e.preExposureTexture),
      reset: e.reset,
      resetTexture: e.resetTexture && h(t, e.resetTexture),
      deltaTime: e.deltaTime
    };
  }
  _frameInfo(e) {
    this._frameCamera = e;
    const t = this._frame;
    return t.near = e.near, t.far = e.far, t.perspective = e.isPerspectiveCamera === !0, t.reversedDepth = this._renderer.reversedDepthBuffer === !0, t;
  }
  // The bench `camera` variant's side uniform: the z row of
  // prevView * currentCameraWorld (current view space → previous view depth)
  // and the unjittered projection's unprojection terms. The core calls it
  // once per frame (from the guides stage), so the previous view rolls
  // forward here.
  _writeReproject() {
    const e = this._frameCamera;
    e.updateMatrixWorld();
    const t = e.matrixWorldInverse;
    this._hasPrevView || this._prevViewMatrix.copy(t);
    const r = this._relativeView.multiplyMatrices(this._prevViewMatrix, e.matrixWorld).elements, i = this.unjitteredProjectionMatrix.elements, a = e.isPerspectiveCamera === !0, n = this._reprojectData;
    return n[0] = -r[2], n[1] = -r[6], n[2] = -r[10], n[3] = -r[14], n[4] = 1 / i[0], n[5] = 1 / i[5], n[6] = a ? i[8] : -i[12], n[7] = a ? i[9] : -i[13], this._prevViewMatrix.copy(t), this._hasPrevView = !0, n;
  }
}
class Ae {
  /**
   * @param options.renderer - An initialized `WebGPURenderer`
   */
  constructor(e) {
    s(this, "_renderer");
    // Created on first use: the renderer may not have its device yet.
    s(this, "_core", null);
    this._renderer = e.renderer;
  }
  _ensureCore() {
    return this._core ?? (this._core = new he({
      device: Y(this._renderer),
      allocateTexture: $(this._renderer)
    })), this._core;
  }
  /** Compile asynchronously. Configure first, then await before dispatch. */
  init() {
    return this._ensureCore().prepare();
  }
  /** Mandatory pipeline readiness. */
  get isReady() {
    var e;
    return ((e = this._core) == null ? void 0 : e.isReady) ?? !1;
  }
  /**
   * (Re)configures size and scalar space and allocates the output
   * textures. The space is a runtime flag, so one pipeline serves both.
   * @param config - Source size and scalar space
   */
  configure(e) {
    this._ensureCore().configure(e);
  }
  /** Per-pixel moments at source size (rgba16float; rg = E[x], E[x²]). */
  get moments() {
    if (!this._core) throw new Error("@pmndrs/upscaler: MomentsPass.configure() first.");
    return this._core.moments;
  }
  /** 4×4 block-mean moments at ceil(source/4) (rgba16float; rg). */
  get coarseMoments() {
    if (!this._core) throw new Error("@pmndrs/upscaler: MomentsPass.configure() first.");
    return this._core.coarseMoments;
  }
  /**
   * Encodes and submits the pass for this frame's source.
   * @param inputs - The texture to compute moments over (loaded per-texel,
   *   never filtered — any float format works)
   */
  dispatch(e) {
    if (!this._core) throw I(this, "MomentsPass", "preparing");
    this._core.dispatch({ source: h(this._renderer, e.source) });
  }
  /** Releases the output textures and GPU resources. */
  dispose() {
    var e;
    (e = this._core) == null || e.dispose(), this._core = null;
  }
}
function j(o) {
  var r;
  const e = o ?? de;
  if (e.isNode === !0) {
    const i = e;
    return {
      node: i,
      setProjection: (a) => {
        typeof i.setProjectionMatrix == "function" && i.setProjectionMatrix(a);
      },
      beginFrame: () => {
      }
    };
  }
  const t = e;
  if (((r = t.velocity) == null ? void 0 : r.isNode) !== !0)
    throw new TypeError(
      "@pmndrs/upscaler: velocityNode must be a three node or an object with a `velocity` node (e.g. MotionVectors.for(renderer) from @pmndrs/motion-vectors/three)."
    );
  return {
    node: t.velocity,
    setProjection: (i) => {
      t.projectionMatrix = i;
    },
    beginFrame: () => {
      var i;
      return (i = t.beginFrame) == null ? void 0 : i.call(t);
    }
  };
}
class Ee {
  /**
   * @param renderer - An initialized `WebGPURenderer`
   * @param options - Velocity source, projection sharing and GPU timing (see {@link UpscalePassOptions})
   * @throws {TypeError} When `options.velocityNode` is neither a node nor a producer
   */
  constructor(e, t = {}) {
    s(this, "upscaler");
    s(this, "_renderer");
    s(this, "_velocity");
    s(this, "_mrtFull");
    s(this, "_mrtColorOnly", w({ output: M }));
    s(this, "_quad");
    s(this, "_quadMaterial");
    s(this, "_rt", null);
    s(this, "_readyUniform", N(0));
    s(this, "_path", "temporal");
    s(this, "_reactive", null);
    s(this, "_reactiveOpaque", null);
    s(this, "_resetSignal", null);
    this._renderer = e, this._velocity = j(t.velocityNode), this._mrtFull = w({ output: M, velocity: this._velocity.node }), this.upscaler = new f({ renderer: e, gpuTiming: t.gpuTiming }), t.shareVelocityMatrix !== !1 && this._velocity.setProjection(this.upscaler.unjitteredProjectionMatrix), this._quadMaterial = new c.NodeMaterial(), this._quadMaterial.depthTest = !1, this._quadMaterial.depthWrite = !1, this._quadMaterial.fog = !1, this._quadMaterial.transparent = !0, this._quadMaterial.blending = c.NoBlending, this._quad = new c.QuadMesh(this._quadMaterial);
  }
  /** Prepare after configuring; await before drawing. */
  init() {
    return this.upscaler.init();
  }
  /** The render target the scene is drawn into (color [+ velocity], depth). */
  get renderTarget() {
    return this._rt;
  }
  /** The upscaled linear/HDR result — sample or post-process before presentation. */
  get outputTexture() {
    return this.upscaler.outputTexture;
  }
  /**
   * (Re)builds the pipeline + render target for a size/path/quality and
   * resets history. Call on resize and on quality or path changes.
   * @param config - Display size, path and quality/ratio
   */
  configure(e) {
    var u;
    if (e.path === "guides")
      throw new Error(
        "@pmndrs/upscaler: UpscalePass presents an upscaled image — the 'guides' path produces none. Drive Upscaler directly (configure + dispatchGuides)."
      );
    this._path = e.path ?? "temporal";
    const t = e.ratio ?? D(e.quality ?? W.Quality);
    this.upscaler.configure({
      displayWidth: e.displayWidth,
      displayHeight: e.displayHeight,
      customUpscaleRatio: t,
      path: this._path
    });
    const r = this.upscaler.renderWidth, i = this.upscaler.renderHeight, a = this._path === "temporal";
    (u = this._rt) == null || u.dispose();
    const n = new c.DepthTexture(r, i);
    n.type = c.FloatType, this._rt = new c.RenderTarget(r, i, {
      // Attachment count MUST match the MRT output count used in draw().
      count: a ? 2 : 1,
      type: c.HalfFloatType,
      depthTexture: n
    }), this._rt.textures[0].name = "output", a && (this._rt.textures[1].name = "velocity"), this._quadMaterial.colorNode = L(q(this._rt.textures[0]), q(this.upscaler.outputTexture), this._readyUniform), this._quadMaterial.needsUpdate = !0;
  }
  /**
   * Renders the scene into the low-res target and runs the FSR passes. The
   * upscaled result lands in {@link outputTexture}; call {@link present} (or
   * sample the texture yourself) to display it.
   * @param scene - Scene to render
   * @param camera - Scene camera
   * @param deltaTime - Seconds since the previous frame
   */
  draw(e, t, r) {
    var n, u;
    const i = this._rt;
    if (!i) return;
    const a = this._path === "temporal";
    this._readyUniform.value = this.upscaler.isReady ? 1 : 0, this.upscaler.isReady && this.upscaler.beginFrame(t), a && this._velocity.beginFrame(), this._renderer.setMRT(a ? this._mrtFull : this._mrtColorOnly), this._renderer.setRenderTarget(i), this._renderer.render(e, t), this._renderer.setRenderTarget(null), this._renderer.setMRT(null), this.upscaler.isReady && a && ((n = this._resetSignal) == null || n.update(i, t)), this.upscaler.isReady && this.upscaler.endFrame(t), this.upscaler.isReady && this.upscaler.dispatch(
      {
        color: i.textures[0],
        depth: i.depthTexture ?? void 0,
        velocity: a ? i.textures[1] : void 0,
        reactive: this._reactive ?? void 0,
        reactiveOpaqueColor: this._reactiveOpaque ?? void 0,
        resetTexture: a ? (u = this._resetSignal) == null ? void 0 : u.texture : void 0,
        deltaTime: r
      },
      t
    );
  }
  /**
   * Presents {@link outputTexture} using the renderer's output transform.
   * While a debug view is active (temporal path) the renderer's tone mapping
   * is skipped and only its output color space applies, so a debug value `v`
   * reaches the canvas as `v` encoded for that color space — not tone mapped.
   */
  present() {
    if (this._path !== "temporal" || this.upscaler.activeDebugView === y.None) {
      this._quad.render(this._renderer);
      return;
    }
    const e = this._renderer.toneMapping;
    this._renderer.toneMapping = c.NoToneMapping;
    try {
      this._quad.render(this._renderer);
    } finally {
      this._renderer.toneMapping = e;
    }
  }
  /**
   * Convenience: {@link draw} then {@link present}.
   * @param scene - Scene to render
   * @param camera - Scene camera
   * @param deltaTime - Seconds since the previous frame
   */
  renderScene(e, t, r) {
    this.draw(e, t, r), this.present();
  }
  /**
   * Merges runtime settings into `upscaler.settings`.
   * @param settings - Any subset of {@link RuntimeSettings}
   */
  applySettings(e) {
    Object.assign(this.upscaler.settings, e);
  }
  /**
   * Sets the render-resolution reactive mask fed to the next {@link draw}
   * (red channel = reactivity). Pass `null` to clear it.
   * @param texture - A render-res mask texture, or null
   */
  setReactiveMask(e) {
    this._reactive = e;
  }
  /**
   * Sets a render-res opaque-only color for the next {@link draw}; the
   * upscaler auto-generates the reactive mask from its difference with the
   * final render. An explicit mask set alongside it is max-merged into the
   * generated one, not ignored. Pass `null` to clear.
   * @param texture - A render-res opaque-only color texture, or null
   */
  setReactiveOpaqueColor(e) {
    this._reactiveOpaque = e;
  }
  /**
   * Sets a GPU reset signal for every following {@link draw} on the temporal
   * path: each frame the `update` callback encodes a verdict (a cut
   * detector) between the scene render and the upscale, and history drops on
   * any frame whose `texture` reads red > 0.5 — same frame, no readback.
   * The texture and its producer are one unit: `null` clears both, so a
   * last verdict of 1 can't keep resetting (and aliasing) every frame after
   * its producer is gone. See docs/inputs-and-contracts.md.
   * @param signal - The verdict texture and its per-frame producer, or null
   */
  setResetSignal(e) {
    this._resetSignal = e;
  }
  /**
   * Releases the render target, the present material and the upscaler's GPU
   * resources. The quad's geometry is three's module-level shared quad, owned
   * by every `QuadMesh`, so it is deliberately left alone.
   */
  dispose() {
    var e;
    (e = this._rt) == null || e.dispose(), this._rt = null, this._quadMaterial.dispose(), this.upscaler.dispose();
  }
}
function we(o) {
  const e = o.OnBeforeRenderPipeline, t = o.OnAfterRenderPipeline;
  return typeof e != "function" || typeof t != "function" ? null : {
    onBefore: e,
    onAfter: t
  };
}
function Me(o, e, t, r) {
  const i = o == null ? void 0 : o.renderPipeline;
  if (!i) return "none";
  if (r) {
    const n = o.renderPipelineState;
    if (n) {
      if (n.viewOffsetOwner === e) return "installed";
      if (n.viewOffsetOwner) return "conflict";
      n.viewOffsetOwner = e;
    }
    return r.onBefore(t.before), r.onAfter(t.after), "events";
  }
  const a = i.context;
  return a ? a.onBeforeRenderPipeline === t.before ? "installed" : a.onBeforeRenderPipeline || a.onAfterRenderPipeline ? "conflict" : (a.onBeforeRenderPipeline = t.before, a.onAfterRenderPipeline = t.after, "legacy") : "none";
}
function A(o) {
  var r, i;
  const e = o == null ? void 0 : o.passNode;
  if (e && typeof e.getResolutionScale == "function")
    return { kind: "pass", scale: e.getResolutionScale() };
  const t = (i = (o == null ? void 0 : o.value) ?? ((r = o == null ? void 0 : o.renderTarget) == null ? void 0 : r.texture)) == null ? void 0 : i.image;
  return t && t.width > 0 && t.height > 0 ? { kind: "texture", width: t.width, height: t.height } : null;
}
function E(o, e, t) {
  return (e == null ? void 0 : e.kind) === "texture" ? { width: e.width, height: e.height } : (e == null ? void 0 : e.kind) === "pass" ? {
    width: Math.max(1, Math.floor(o.width * e.scale)),
    height: Math.max(1, Math.floor(o.height * e.scale))
  } : z(o.width, o.height, t);
}
const Ne = /* @__PURE__ */ new p();
class K extends ce {
  /**
   * @param node - The node to materialise
   * @param reference - The upscaler's depth (or velocity) node, or `null`
   * @param ratio - Upscale ratio, used when `reference` carries no size
   * @param type - Texture type of the target (half or full float)
   */
  constructor(t, r, i) {
    const a = E({ width: 1, height: 1 }, A(r), i);
    super(t, a.width, a.height, { type: P, depthBuffer: !1 });
    s(this, "isRenderResolutionInputNode", !0);
    s(this, "_reference");
    s(this, "_ratio");
    this._reference = r, this._ratio = i;
  }
  /**
   * Sets the target's texture type from the renderer, where three's
   * `PassNode.setup()` sets its own: the renderer's output buffer type
   * overrides any type passed to `pass()`.
   * @param renderer - The renderer building this node
   * @returns The texture type applied
   */
  syncType(t) {
    const r = Pe(t.getOutputBufferType());
    return this.renderTarget.texture.type = r, r;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setup(t) {
    return this.syncType(t.renderer), super.setup(t);
  }
  /**
   * Sizes the target for this frame.
   * @param renderer - The renderer about to draw it
   * @returns The size applied
   */
  syncSize(t) {
    var n;
    const r = (n = t.getOutputRenderTarget) == null ? void 0 : n.call(t), i = (r == null ? void 0 : r.isXRRenderTarget) === !0 ? { width: r.width, height: r.height } : t.getDrawingBufferSize(Ne), a = E(i, A(this._reference), this._ratio);
    return (a.width !== this.width || a.height !== this.height) && (this.width = a.width, this.height = a.height, this.renderTarget.setSize(a.width, a.height)), a;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updateBefore(t) {
    return this.syncSize(t.renderer), super.updateBefore(t);
  }
}
function Pe(o) {
  return o === d ? d : P;
}
function Z(o, e, t) {
  return o.isSampleNode || o.isTextureNode || o.isPassNode ? _e(o) : new K(g(o), e, t);
}
const H = we(pe);
let V = !1, k = !1, B = !1;
const m = (o) => o.ratio ?? D(o.quality ?? W.Quality);
class ee extends G {
  constructor(t, r, i, a, n = {}) {
    super("vec4");
    s(this, "isFSR3Node", !0);
    s(this, "_color");
    s(this, "_depth");
    s(this, "_velocity");
    // Who writes the velocity input: gets the unjittered projection (and a
    // per-frame beginFrame, for a producer) while this node jitters.
    s(this, "_velocitySource");
    // Optional reactive inputs — an explicit mask, and/or an opaque-color
    // buffer we auto-diff into one (with both, the explicit mask max-merges
    // into the generated one). Both render in-graph like the other inputs
    // (see setup).
    s(this, "_reactive");
    s(this, "_reactiveOpaqueColor");
    s(this, "_exposureTexture");
    s(this, "_resetTexture");
    // Linked guides node (split-frame sharing) — see UpscalerNodeOptions.guides.
    s(this, "_guidesNode");
    s(this, "_camera");
    s(this, "_options");
    // Temporal nodes default to jittered: a composable node's inputs render
    // in-graph under our jitter hook, so the offset lands and reconstruction
    // is free. Opt out for externally-rendered / noisy inputs (see
    // UpscalerNodeOptions.jitter).
    s(this, "_jitter");
    // Whether this node actually owns the jitter in the current pipeline build:
    // `_jitter` minus the cases where another node (TRAA/TAAU) claimed the
    // camera view offset first, or no pipeline hook could be installed.
    // Drives the upscaler's jitter config.
    s(this, "_jitterActive");
    // One-shot guard so a jittering temporal node that never receives depth +
    // velocity fails loudly instead of silently emitting nothing.
    s(this, "_warnedMissingInputs", !1);
    // True between a beginFrame and its endFrame. Guards the pipeline hooks so
    // a duplicated registration can't advance jitter twice per frame, and the
    // first frame after a pipeline rebuild (three runs the before-callbacks
    // before building the material that registers them) can't end a frame it
    // never began.
    s(this, "_frameOpen", !1);
    s(this, "_output", new p());
    s(this, "_input", new p());
    // `_`-prefixed on purpose: three walks a node's own public properties as
    // graph children, and this uniform belongs to whoever reads it.
    s(this, "_jitterUniform", N(new p()));
    s(this, "_upscaler", null);
    s(this, "_configured", !1);
    s(this, "_textureNode", null);
    s(this, "_lastTime", 0);
    s(this, "_readyUniform", N(0));
    // Stable instances: the hook installer recognises its own registration by
    // identity on a re-setup, so these must not be re-created per call.
    s(this, "_pipelineHooks", {
      before: () => {
        var r;
        if (this._frameOpen || !this._configured || !((r = this._upscaler) != null && r.isReady)) {
          this._jitterUniform.value.set(0, 0);
          return;
        }
        this._frameOpen = !0, this._upscaler.beginFrame(this._camera), this._velocitySource.beginFrame();
        const t = this._upscaler.jitter;
        this._jitterUniform.value.set(t.x, t.y);
      },
      after: () => {
        this._frameOpen && (this._frameOpen = !1, this._upscaler.endFrame(this._camera));
      }
    });
    this.updateBeforeType = J.FRAME, this._color = t, this._depth = r, this._velocity = i, this._velocitySource = j(n.velocityNode), this._reactive = n.reactive ?? null, this._reactiveOpaqueColor = n.reactiveOpaqueColor ?? null, this._exposureTexture = n.exposureTexture ?? null, this._resetTexture = n.resetTexture ?? null, this._guidesNode = n.guides ?? null, this._camera = a, this._options = n, this._jitter = n.jitter ?? !0, this._jitterActive = this._jitter;
  }
  /** The underlying upscaler — inspect `.settings`, `.gpuTimings`, etc. */
  get upscaler() {
    return this._upscaler;
  }
  /**
   * This frame's jitter as a TSL `vec2` uniform, in render pixels, with
   * {@link Upscaler.jitter}'s convention (x right, y down; UV offset =
   * `jitterNode / renderSize`). Refreshed when the render pipeline frame
   * begins, before any in-graph input renders, so effects in the same graph
   * read this frame's value without a CPU round trip. `(0, 0)` while the node
   * runs unjittered (`jitter: false`, another node owns the view offset, or
   * the spatial path). The node instance is stable.
   */
  get jitterNode() {
    return this._jitterUniform;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setup(t) {
    const r = t.renderer;
    this._upscaler || (this._guidesNode ? (this._upscaler = this._guidesNode._acquireUpscaler(r), this._options.gpuTiming !== void 0 && (this._upscaler.gpuTiming = this._options.gpuTiming)) : this._upscaler = new f({ renderer: r, gpuTiming: this._options.gpuTiming }), this._jitter && this._velocitySource.setProjection(this._upscaler.unjitteredProjectionMatrix));
    const i = t.getNodeProperties(this);
    if (this._guidesNode && (i.guidesNode = this._guidesNode), i.colorNode = this._color, this._depth && (i.depthNode = this._depth), this._velocity && (i.velocityNode = this._velocity), this._reactive && (i.reactiveNode = this._reactive), this._reactiveOpaqueColor && (i.reactiveOpaqueColorNode = this._reactiveOpaqueColor), this._exposureTexture && (i.exposureNode = this._exposureTexture), this._resetTexture && (i.resetNode = this._resetTexture), this._jitter && this._installJitterHooks(t.context), !this._configured) {
      r.getDrawingBufferSize(this._output);
      const a = m(this._options), n = z(this._output.x, this._output.y, a);
      this._input.set(n.width, n.height), this._configureUpscaler();
    }
    return this._textureNode || (this._textureNode = Q(this, this._upscaler.outputTexture)), L(this._color, this._textureNode, this._readyUniform);
  }
  _installJitterHooks(t) {
    const r = Me(t, this, this._pipelineHooks, H);
    this._setJitterActive(r !== "conflict" && r !== "none"), !H && !V && (V = !0, console.warn(
      "@pmndrs/upscaler: this three.js version predates the r186 render-pipeline events (OnBeforeRenderPipeline/OnAfterRenderPipeline). Support for three r184/r185 is deprecated and will be removed — please upgrade to three r186+."
    )), r === "none" && !B ? (B = !0, console.warn(
      "@pmndrs/upscaler: upscale() was built outside a RenderPipeline output graph (or inside another node's private material), so it cannot jitter the camera — running without jitter (no reconstruction beyond render resolution). Make it part of RenderPipeline.outputNode, or pass { jitter: false } to silence this."
    )) : r === "conflict" && !k && (k = !0, console.warn(
      "@pmndrs/upscaler: another node in this RenderPipeline (e.g. traa()/taau()) already jitters the camera, so upscale() will NOT apply its own jitter (no reconstruction beyond render resolution). Stacking a temporal AA with the upscaler is unsupported — double jitter/double history smears — and the upscaler already anti-aliases: remove the other temporal AA node."
    ));
  }
  /**
   * Degrades to (or recovers from) a non-jittered temporal upscale when the
   * pipeline's view offset belongs to another node (or no hook could be
   * installed). Without this the
   * upscaler would feed its own never-applied jitter into reconstruction and
   * pin the velocity node to a projection snapshot that never refreshes.
   */
  _setJitterActive(t) {
    t !== this._jitterActive && (this._jitterActive = t, this._velocitySource.setProjection(t ? this._upscaler.unjitteredProjectionMatrix : null), t || this._jitterUniform.value.set(0, 0), this._configured && this._configureUpscaler());
  }
  _configureUpscaler() {
    this._upscaler.configure({
      displayWidth: Math.max(1, Math.round(this._output.x)),
      displayHeight: Math.max(1, Math.round(this._output.y)),
      renderWidth: Math.max(1, Math.floor(this._input.x)),
      renderHeight: Math.max(1, Math.floor(this._input.y)),
      path: this._options.path,
      jitter: this._jitterActive,
      depthMode: this._options.depthMode
    }), this._configured = !0, this._textureNode && (this._textureNode.value = this._upscaler.outputTexture);
  }
  /** Resolves the three `Texture` behind a pass/texture node. */
  _texture(t) {
    var r, i, a;
    return (t == null ? void 0 : t.value) ?? ((r = t == null ? void 0 : t.renderTarget) == null ? void 0 : r.texture) ?? ((a = (i = t == null ? void 0 : t.passNode) == null ? void 0 : i.renderTarget) == null ? void 0 : a.texture) ?? null;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updateBefore(t) {
    var O, C;
    const r = t.renderer;
    if (this._readyUniform.value = (O = this._upscaler) != null && O.isReady ? 1 : 0, !((C = this._upscaler) != null && C.isReady)) return;
    const i = this._texture(this._color);
    if (!i) return;
    const a = (this._options.path ?? "temporal") === "temporal", n = this._depth ? this._texture(this._depth) : null, u = this._velocity ? this._texture(this._velocity) : null;
    if (a && (!n || !u)) {
      this._warnedMissingInputs || (this._warnedMissingInputs = !0, console.warn(
        "@pmndrs/upscaler: upscale() temporal path needs depth + velocity texture nodes; none resolved, so the node emits nothing. Pass them, or use upscaleSpatial(color) for a color-only spatial upscale."
      ));
      return;
    }
    let l;
    try {
      l = h(r, i);
    } catch {
      return;
    }
    r.getDrawingBufferSize(this._output);
    const v = Math.round(this._output.x) !== this._upscaler.displayWidth || Math.round(this._output.y) !== this._upscaler.displayHeight, x = l.width !== this._upscaler.renderWidth || l.height !== this._upscaler.renderHeight;
    (v || x) && (this._input.set(l.width, l.height), this._configureUpscaler());
    const R = typeof performance < "u" ? performance.now() : 0, te = this._lastTime ? Math.min((R - this._lastTime) / 1e3, 0.1) : 1 / 60;
    this._lastTime = R;
    const re = this._reactive ? this._texture(this._reactive) : null, ie = this._reactiveOpaqueColor ? this._texture(this._reactiveOpaqueColor) : null, se = this._exposureTexture ? this._texture(this._exposureTexture) : null, oe = this._resetTexture ? this._texture(this._resetTexture) : null, S = {
      color: i,
      depth: n ?? void 0,
      velocity: u ?? void 0,
      reactive: re ?? void 0,
      reactiveOpaqueColor: ie ?? void 0,
      exposureTexture: se ?? void 0,
      resetTexture: oe ?? void 0,
      deltaTime: te
    };
    this._guidesNode && this._upscaler.guidesPending ? this._upscaler.dispatchUpscale(S, this._camera) : this._upscaler.dispatch(S, this._camera);
  }
  dispose() {
    var t;
    (t = this._upscaler) == null || t.dispose();
    for (const r of [this._color, this._reactive, this._reactiveOpaqueColor])
      r instanceof K && r.dispose();
    super.dispose();
  }
}
const je = (o, e, t, r, i = {}) => {
  const a = e ?? t, n = m(i), u = (l) => l ? Z(l, a, n) : void 0;
  return g(
    new ee(u(o), e, t, r, {
      ...i,
      reactive: u(i.reactive),
      reactiveOpaqueColor: u(i.reactiveOpaqueColor)
    })
  );
}, Re = { isCamera: !0, near: 0.1, far: 2e3, isPerspectiveCamera: !1 }, He = (o, e = {}) => g(
  new ee(Z(o, null, m(e)), null, null, Re, {
    ...e,
    path: "spatial",
    jitter: !1
  })
), Ve = (o, e, t = {}) => {
  const r = m(t), i = fe(o, e);
  return i.setMRT(w({ output: M, velocity: j(t.velocityNode).node })), i.setResolutionScale(1 / r), je(i.getTextureNode("output"), i.getTextureNode("depth"), i.getTextureNode("velocity"), e, {
    // upscaleScene owns the render (the pass renders in-graph under this node),
    // so the jitter always lands — opt into it for free reconstruction
    // unless the caller explicitly overrode it.
    jitter: !0,
    ...t
  });
};
class Se extends G {
  constructor(t, r, i, a = {}) {
    super("vec4");
    s(this, "isTemporalGuidesNode", !0);
    s(this, "_depth");
    s(this, "_velocity");
    s(this, "_camera");
    s(this, "_gpuTiming");
    s(this, "_resetTexture");
    s(this, "_depthMode");
    s(this, "_upscaler", null);
    // Linked = an UpscalerNode adopted our upscaler and owns configuration
    // (temporal path); standalone = we own it on the guides-only path.
    s(this, "_linked", !1);
    s(this, "_guideNodes", /* @__PURE__ */ new Map());
    s(this, "_warnedNull", /* @__PURE__ */ new Set());
    s(this, "_placeholder", null);
    s(this, "_size", new p());
    s(this, "_lastTime", 0);
    this.updateBeforeType = J.FRAME, this._depth = t, this._velocity = r, this._camera = i, this._gpuTiming = a.gpuTiming, this._resetTexture = a.resetTexture ?? null, this._depthMode = a.depthMode;
  }
  /** The underlying upscaler — inspect `.guides`, `.gpuTimings`, etc. */
  get upscaler() {
    return this._upscaler;
  }
  /**
   * A stable texture node sampling the named guide product. Ping-ponged
   * products (`dilatedDepth`, `previousDepth`, `lockStatus`, `history`, …)
   * are re-pointed to the freshly-written half every frame, so this node
   * can be captured once at graph-construction time.
   * @param name - A {@link TemporalGuides} product name
   * @returns A texture node registered against this node (so consuming it
   *   pulls the guides dispatch into the graph, in dependency order)
   */
  getTextureNode(t) {
    let r = this._guideNodes.get(t);
    return r === void 0 && (r = Q(this, this._guideTexture(t) ?? this._placeholderTexture()), this._guideNodes.set(t, r)), r;
  }
  /**
   * Shares this node's {@link Upscaler} with an owning upscale node — the
   * linked-mode handshake behind `upscale(..., { guides })`. The owner takes
   * over configuration (temporal path, display size, jitter); this node
   * keeps dispatching the early stage.
   * @internal
   */
  _acquireUpscaler(t) {
    return this._upscaler || (this._upscaler = new f({ renderer: t, gpuTiming: this._gpuTiming })), this._linked = !0, this._upscaler;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setup(t) {
    const r = t.renderer;
    this._upscaler || (this._upscaler = new f({ renderer: r, gpuTiming: this._gpuTiming }), r.getDrawingBufferSize(this._size), this._configureStandalone(this._size.x, this._size.y));
    const i = t.getNodeProperties(this);
    return i.depthNode = this._depth, i.velocityNode = this._velocity, this._resetTexture && (i.resetNode = this._resetTexture), this._refreshGuideNodes(), this.getTextureNode("disocclusion");
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updateBefore(t) {
    const r = t.renderer, i = this._upscaler;
    if (!(i != null && i.isReady)) return;
    const a = this._texture(this._depth), n = this._texture(this._velocity);
    if (!a || !n) return;
    let u;
    try {
      u = h(r, a);
    } catch {
      return;
    }
    if (this._linked) {
      try {
        i.guides;
      } catch {
        return;
      }
      if (i.guidesPending) return;
    } else (u.width !== i.renderWidth || u.height !== i.renderHeight) && this._configureStandalone(u.width, u.height);
    const l = typeof performance < "u" ? performance.now() : 0, v = this._lastTime ? Math.min((l - this._lastTime) / 1e3, 0.1) : 1 / 60;
    this._lastTime = l;
    const x = this._resetTexture ? this._texture(this._resetTexture) : null;
    i.dispatchGuides(
      { depth: a, velocity: n, resetTexture: x ?? void 0, deltaTime: v },
      this._camera
    ), this._refreshGuideNodes();
  }
  dispose() {
    var t, r;
    this._linked || (t = this._upscaler) == null || t.dispose(), (r = this._placeholder) == null || r.dispose(), super.dispose();
  }
  _configureStandalone(t, r) {
    this._upscaler.configure({
      displayWidth: Math.max(1, Math.round(t)),
      displayHeight: Math.max(1, Math.round(r)),
      renderWidth: Math.max(1, Math.round(t)),
      renderHeight: Math.max(1, Math.round(r)),
      path: "guides",
      depthMode: this._depthMode
    });
  }
  /** Resolves the three `Texture` behind a pass/texture node. */
  _texture(t) {
    var r, i, a;
    return (t == null ? void 0 : t.value) ?? ((r = t == null ? void 0 : t.renderTarget) == null ? void 0 : r.texture) ?? ((a = (i = t == null ? void 0 : t.passNode) == null ? void 0 : i.renderTarget) == null ? void 0 : a.texture) ?? null;
  }
  _guideTexture(t) {
    if (!this._upscaler) return null;
    try {
      return this._upscaler.guides[t];
    } catch {
      return null;
    }
  }
  // 1×1 black stand-in so guide texture nodes can exist before configure().
  // Nearest-filtered so a transient bind never violates the r32float
  // non-filterable rule the real products are pinned for.
  _placeholderTexture() {
    return this._placeholder || (this._placeholder = new ve(new Float32Array([0]), 1, 1, X, d), this._placeholder.minFilter = _, this._placeholder.magFilter = _, this._placeholder.needsUpdate = !0), this._placeholder;
  }
  _refreshGuideNodes() {
    for (const [t, r] of this._guideNodes) {
      const i = this._guideTexture(t);
      i ? r.value = i : !this._linked && !this._warnedNull.has(t) && this._guideTexture("dilatedMotion") && (this._warnedNull.add(t), console.warn(
        `@pmndrs/upscaler: guide product '${t}' is null on the guides-only path — late products need the full temporal pipeline. Link the node via upscale(color, depth, velocity, camera, { guides }).`
      ));
    }
  }
}
const ke = (o, e, t, r = {}) => g(new Se(o, e, t, r));
export {
  Ae as M,
  Se as T,
  Ee as U,
  f as a,
  ee as b,
  Ve as c,
  He as d,
  ke as t,
  je as u
};
