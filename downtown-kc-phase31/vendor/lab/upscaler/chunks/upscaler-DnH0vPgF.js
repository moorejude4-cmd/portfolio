var ge = Object.defineProperty;
var _e = (a, e, t) => e in a ? ge(a, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : a[e] = t;
var s = (a, e, t) => _e(a, typeof e != "symbol" ? e + "" : e, t);
import { createScalarKernel as xe, scalarLayoutEntries as ve } from "../../downsampler/webgpu/index.js";
class be extends Error {
  /**
   * @param surface - The imperative API whose initialization is required
   * @param reason - Preparation is incomplete or the device was lost
   */
  constructor(t = "Upscaler", r = "preparing") {
    super(r === "device-lost" ? "@pmndrs/upscaler: GPU device lost; recreate the renderer and " + t + " before dispatch." : "@pmndrs/upscaler: " + (t === "MomentsPass" ? "await MomentsPass.init() after configure() before dispatch()." : "await init() (or prepare()) after configure() before dispatch.") + " Initialization is asynchronous; migrate the old immediate-dispatch pattern.");
    /** Stable diagnostic code for consumers that cannot use instanceof across bundles. */
    s(this, "code", "UPSCALER_NOT_READY");
    this.surface = t, this.reason = r, this.name = "UpscalerNotReadyError";
  }
}
const J = /* @__PURE__ */ new WeakSet();
function ye(a, e, t = "preparing") {
  const r = new be(e, t);
  return J.has(a) || (J.add(a), console.warn(r.message)), r;
}
function Q(a, e) {
  let t = 0, r = 1 / e, i = a;
  for (; i > 0; )
    t += i % e * r, i = Math.floor(i / e), r /= e;
  return t;
}
function Z(a) {
  const e = [];
  for (let t = 1; t <= a; t++)
    e.push([Q(t, 2) - 0.5, Q(t, 3) - 0.5]);
  return e;
}
function ee(a) {
  return Math.max(1, Math.round(8 * a * a));
}
class we {
  constructor(e) {
    s(this, "_sequence");
    s(this, "_index", 0);
    this._sequence = Z(ee(e));
  }
  /** Number of phases before the sequence repeats. */
  get phaseCount() {
    return this._sequence.length;
  }
  /**
   * Index of {@link current} in `generateJitterSequence(phaseCount)`,
   * `0 … phaseCount − 1`. {@link advance} moves it on before a frame reads
   * it, so the first frame after a {@link reset} uses phase 1.
   */
  get phaseIndex() {
    return this._index;
  }
  /** The current offset in pixels, `[-0.5, 0.5]²`. */
  get current() {
    return this._sequence[this._index % this._sequence.length];
  }
  /** The previous frame's offset in pixels. */
  get previous() {
    const e = (this._index + this._sequence.length - 1) % this._sequence.length;
    return this._sequence[e];
  }
  /** Advances to the next jitter phase. */
  advance() {
    this._index = (this._index + 1) % this._sequence.length;
  }
  /**
   * Steps back one phase, undoing an {@link advance} whose frame never
   * dispatched.
   */
  retreat() {
    this._index = (this._index + this._sequence.length - 1) % this._sequence.length;
  }
  /** Restarts the sequence (e.g. after a history reset). */
  reset() {
    this._index = 0;
  }
  /**
   * Rebuilds the sequence for a new upscale ratio.
   * @param upscaleRatio - displaySize / renderSize
   */
  setRatio(e) {
    this._sequence = Z(ee(e)), this._index = 0;
  }
}
const te = /* @__PURE__ */ new WeakMap(), Se = 4;
function Ee(a) {
  let e = te.get(a);
  if (e) return e;
  e = { modules: /* @__PURE__ */ new Map(), pipelines: /* @__PURE__ */ new Map(), queue: [], active: 0, lost: !1 }, te.set(a, e);
  const t = e;
  return a.lost.then(() => {
    t.lost = !0, t.modules.clear(), t.pipelines.clear();
    for (const r of t.queue.splice(0)) r();
  }), e;
}
function le(a, e, t, r) {
  const i = Ee(a);
  if (i.lost) return Promise.reject(new Error("@pmndrs/upscaler: GPU device lost."));
  const n = r.entryPoint ?? "main", o = r.layout ?? "auto", c = Object.fromEntries(Object.entries(r.constants ?? {}).sort(([p], [d]) => p.localeCompare(d))), u = JSON.stringify([t, n, r.layoutKey ?? "auto", Object.entries(c).map(
    ([p, d]) => [p, typeof d, Object.is(d, -0) ? "-0" : String(d)]
  )]), h = i.pipelines.get(u);
  if (h) return h;
  const l = new Promise((p, d) => {
    const m = () => {
      if (i.lost) {
        d(new Error("@pmndrs/upscaler: GPU device lost."));
        return;
      }
      i.active++, (async () => {
        var f;
        try {
          let x = i.modules.get(t);
          x || (x = a.createShaderModule({ label: `upscale-${e}`, code: t }), i.modules.set(t, x));
          const D = await a.createComputePipelineAsync({
            label: `upscale-${e}`,
            layout: o,
            compute: { module: x, entryPoint: n, constants: c }
          });
          if (i.lost) throw new Error("@pmndrs/upscaler: GPU device lost.");
          p(D);
        } catch (x) {
          d(x);
        } finally {
          i.active--, i.lost || (f = i.queue.shift()) == null || f();
        }
      })();
    };
    i.active < Se ? m() : i.queue.push(m);
  });
  return i.pipelines.set(u, l), l.catch(() => {
    i.pipelines.get(u) === l && i.pipelines.delete(u), i.modules.delete(t);
  }), l;
}
function Te(a, e, t, r) {
  return le(a, e, t, r);
}
const k = class k {
  constructor(e, t, r, i = {}) {
    s(this, "label");
    s(this, "pipeline");
    s(this, "metadata");
    s(this, "_device");
    this._device = e, this.label = t, this.metadata = Object.freeze({
      shaderKey: i.shaderKey ?? `baseline:${t}`,
      constants: Object.freeze({ ...i.constants }),
      assembledChunks: Object.freeze([...i.assembledChunks ?? []])
    }), this.pipeline = r;
  }
  static async create(e, t, r, i = {}) {
    const n = {
      ...i,
      constants: { ...i.constants },
      assembledChunks: [...i.assembledChunks ?? []]
    };
    return new k(e, t, await le(e, t, r, n), n);
  }
  /**
   * Creates a bind group for this pass's group 0.
   * @param entries - Resources in binding order (buffer/view/sampler)
   * @returns The bind group, valid until any bound resource is destroyed
   */
  createBindGroup(e) {
    return this._device.createBindGroup({
      label: `upscale-${this.label}`,
      layout: this.pipeline.getBindGroupLayout(0),
      entries: e.map((t, r) => ({ binding: r, resource: t }))
    });
  }
  /**
   * Encodes this pass covering `width`×`height` invocations.
   * @param encoder - Active compute pass encoder
   * @param bindGroup - Bind group created via {@link createBindGroup}
   * @param width - Grid width in pixels
   * @param height - Grid height in pixels
   */
  dispatch(e, t, r, i) {
    const n = k.WORKGROUP_SIZE;
    e.setPipeline(this.pipeline), e.setBindGroup(0, t), e.dispatchWorkgroups(Math.ceil(r / n), Math.ceil(i / n));
  }
};
s(k, "WORKGROUP_SIZE", 8);
let B = k;
const I = class I {
  /**
   * @param device - The device the buffer lives on
   * @param label - GPU debug label (also what tells the stage buffers apart)
   */
  constructor(e, t = "upscale-constants") {
    s(this, "buffer");
    s(this, "_data", new ArrayBuffer(I.SIZE));
    s(this, "_f32", new Float32Array(this._data));
    s(this, "_u32", new Uint32Array(this._data));
    s(this, "_device");
    this._device = e, this._u32[23] = 32, this.buffer = e.createBuffer({
      label: t,
      size: I.SIZE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });
  }
  //* Field Setters (f32 indices match WGSL byte offsets / 4)
  setRenderSize(e, t) {
    this._f32[0] = e, this._f32[1] = t, this._f32[4] = 1 / e, this._f32[5] = 1 / t;
  }
  setDisplaySize(e, t) {
    this._f32[2] = e, this._f32[3] = t, this._f32[6] = 1 / e, this._f32[7] = 1 / t;
  }
  setJitter(e, t, r, i) {
    this._f32[8] = e, this._f32[9] = t, this._f32[10] = r, this._f32[11] = i;
  }
  setMotionScale(e, t) {
    this._f32[12] = e, this._f32[13] = t;
  }
  setDepthNearFar(e, t) {
    this._f32[14] = e, this._f32[15] = t;
  }
  setSharpness(e) {
    this._f32[16] = e;
  }
  setMaxAccumulation(e) {
    this._f32[17] = e;
  }
  setExposure(e) {
    this._f32[18] = e;
  }
  setDeltaTime(e) {
    this._f32[19] = e;
  }
  setFlags(e) {
    this._u32[20] = e;
  }
  setFrameIndex(e) {
    this._u32[21] = e;
  }
  setDebugMode(e) {
    this._u32[22] = e;
  }
  /** Uploads the staged values to the GPU. Call once per frame before dispatch. */
  upload() {
    this._device.queue.writeBuffer(this.buffer, 0, this._data);
  }
  dispose() {
    this.buffer.destroy();
  }
};
/** Uniform block size. 96 bytes of payload, padded to a round 256. */
s(I, "SIZE", 256);
let A = I;
const re = 1, Le = 2, Ce = 4, Pe = 8, Re = 32, Ae = 64, ke = 128, Ie = 256, Me = 512, De = 1024, yt = 2048, Ge = 4096, v = (
  /* wgsl */
  `
struct FsrConstants {
    renderSize      : vec2f,  // offset  0 — jittered render resolution (px)
    displaySize     : vec2f,  // offset  8 — output resolution (px)
    renderSizeInv   : vec2f,  // offset 16
    displaySizeInv  : vec2f,  // offset 24
    jitter          : vec2f,  // offset 32 — current sub-pixel offset (render px, top-left origin)
    jitterPrev      : vec2f,  // offset 40
    motionScale     : vec2f,  // offset 48 — NDC velocity delta -> UV delta (0.5, -0.5)
    depthNearFar    : vec2f,  // offset 56 — camera near/far for linearization
    sharpness       : f32,    // offset 64 — RCAS attenuation 0..1 (1 = sharpest)
    maxAccumulation : f32,    // offset 68 — max history sample count
    exposure        : f32,    // offset 72 — pre-exposure before invertible tonemap
    deltaTime       : f32,    // offset 76 — seconds
    flags           : u32,    // offset 80 — FLAG_* bits
    frameIndex      : u32,    // offset 84
    debugMode       : u32,    // offset 88 — DebugView
    _pad            : u32,    // offset 92
}
@group(0) @binding(0) var<uniform> C : FsrConstants;

const FLAG_RESET : u32 = 1u;
const FLAG_REVERSED_DEPTH : u32 = 2u;
const FLAG_PERSPECTIVE : u32 = 4u;
const FLAG_INPUT_REINHARD : u32 = 8u;
const FLAG_INPUT_DISPLAY : u32 = 16u;
const FLAG_LOCKS : u32 = 32u;
const FLAG_AUTO_EXPOSURE : u32 = 64u;
const FLAG_SHADING_CHANGE : u32 = 128u;
const FLAG_REACTIVE : u32 = 256u;
const FLAG_RCAS_DENOISE : u32 = 512u;
const FLAG_EXTERNAL_EXPOSURE : u32 = 1024u;

fn hasFlag(bit : u32) -> bool { return (C.flags & bit) != 0u; }
`
), Oe = (
  /* wgsl */
  `
fn rn16(v : vec4f) -> vec4f {
    let c = clamp(v, vec4f(-65504.0), vec4f(65504.0));
    let u = bitcast<vec4u>(c);
    let a = u & vec4u(0x7fffffffu);
    let normal = bitcast<vec4f>((u & vec4u(0x80000000u)) | ((a + vec4u(0xfffu) + ((a >> vec4u(13u)) & vec4u(1u))) & vec4u(0xffffe000u)));
    let tiny = round(c * 16777216.0) * (1.0 / 16777216.0);
    return select(select(normal, tiny, a < vec4u(0x38800000u)), c, a >= vec4u(0x7f800000u));
}
`
), S = (
  /* wgsl */
  `
fn luma(c : vec3f) -> f32 {
    return dot(c, vec3f(0.2126, 0.7152, 0.0722));
}

fn rgbToYCoCg(c : vec3f) -> vec3f {
    return vec3f(
         0.25 * c.r + 0.5 * c.g + 0.25 * c.b,
         0.5  * c.r             - 0.5  * c.b,
        -0.25 * c.r + 0.5 * c.g - 0.25 * c.b,
    );
}

fn yCoCgToRgb(c : vec3f) -> vec3f {
    return vec3f(
        c.x + c.y - c.z,
        c.x       + c.z,
        c.x - c.y - c.z,
    );
}
`
), V = (
  /* wgsl */
  `
fn tonemapInvertible(c : vec3f) -> vec3f {
    return c / (1.0 + max(max(c.r, c.g), max(c.b, 0.0)));
}

fn tonemapInvert(c : vec3f) -> vec3f {
    let m = min(max(max(c.r, c.g), max(c.b, 0.0)), 0.999);
    return c / (1.0 - m);
}
`
), Ue = (
  /* wgsl */
  `
fn linearizeDepth(d : f32) -> f32 {
    let near = C.depthNearFar.x;
    let far = C.depthNearFar.y;
    if (!hasFlag(FLAG_PERSPECTIVE)) {
        let t = select(d, 1.0 - d, hasFlag(FLAG_REVERSED_DEPTH));
        return near + t * (far - near);
    }
    if (hasFlag(FLAG_REVERSED_DEPTH)) {
        return (far * near) / (near + d * (far - near));
    }
    return (far * near) / (far - d * (far - near));
}
`
);
function _(...a) {
  const e = /* @__PURE__ */ new Set(), t = [];
  for (const r of a) {
    const i = r.trim();
    i.length === 0 || e.has(i) || (e.add(i), t.push(i));
  }
  return t.join(`

`) + `
`;
}
const F = v.replace(
  "_pad            : u32,    // offset 92",
  "exposureTaps    : u32,    // offset 92 — fixed metering grid, uniform loop bound"
), M = (
  /* wgsl */
  `
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var linearSampler : sampler;
@group(0) @binding(3) var prevExposure : texture_2d<f32>;
@group(0) @binding(4) var exposureOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var externalExposure : texture_2d<f32>;
@group(0) @binding(6) var hostPreExposure : texture_2d<f32>;
@group(0) @binding(7) var resetSignal : texture_2d<f32>;

// 32×32 = 1024 bilinear taps across the whole frame — a coarse but stable
// average for exposure (each tap already averages 4 texels).
const EXPOSURE_TAPS : u32 = 32u;
// Middle-grey target: the exposure maps average scene luma to this.
const EXPOSURE_KEY : f32 = 0.18;
// Clamp so a pitch-black or fully blown-out frame can't drive exposure to
// infinity/zero and destabilize the accumulation it is meant to steady.
const EXPOSURE_MIN : f32 = 0.02;
// The brightening cap is also the dark-scene highlight ceiling. History is
// stored in f16 as x/(1+x), x the pre-exposed color, and tonemapInvert clamps
// at 0.999: nothing resolves above 999 / exposure, and below that a stored
// value moves in relative steps of ~(1 + x)/2048. A mostly-black frame drives the
// log-average to its floor, so the old cap (80) put every highlight above
// ~12.5 linear on the ceiling and averaged sub-pixel ones to the same value
// whatever their brightness (issue #49). 8 (three stops) lifts the ceiling to
// ~125 and stays above every bench scene's metered target (2.4–6.8), so
// ordinary scenes are unchanged. Highlights can't key the exposure instead:
// the 32×32 taps miss small and sub-pixel lights. See bench/docs/NEXT-STEPS.md.
const EXPOSURE_MAX : f32 = 8.0;
// Eye-adaptation rate (per second) toward the target exposure.
const ADAPT_SPEED : f32 = 2.5;
// Adaptation dead-band, in stops. The metering taps read the JITTERED input, so
// on a still scene the log-average wobbles with the jitter phase (edges and
// sub-pixel detail land on different texels each phase). Easing toward that
// moving target re-conditions the stored history every frame (plus f16 storage
// rounding of the exposure itself), which reads as low-level contour shimmer
// across smooth gradients. Holding the stored exposure exactly while the target
// stays within 1/16 stop (~4.4%) freezes a still scene's conditioning
// bit-for-bit; genuine lighting changes are far larger and adapt as before.
// Exposure is divided back out before display, so resting up to 1/16 stop off
// target changes nothing visible.
const ADAPT_DEADBAND_STOPS : f32 = 0.0625;
`
), N = (
  /* wgsl */
  `    // Meter host-invariantly (FSR2 divides pre-exposure out of every input
    // load): the app already metered what it baked in, so a host pre-exposure
    // step must not send auto-exposure re-adapting — that multi-frame
    // conditioning drift would desynchronize history from the current frame
    // and read as a full-screen shading change.
    let hostRaw = textureLoad(hostPreExposure, vec2i(0), 0).r;
    let host = select(1.0, hostRaw, hostRaw > 0.0);
    let avgLum = exp2(logSum / f32(EXPOSURE_TAPS * EXPOSURE_TAPS)) / host;

    let targetExposure = clamp(EXPOSURE_KEY / max(avgLum, 1.0e-4), EXPOSURE_MIN, EXPOSURE_MAX);

    // This frame's resolved reset: the CPU flag or the app's GPU signal.
    let reset = hasFlag(FLAG_RESET) || textureLoad(resetSignal, vec2i(0), 0).r > 0.5;

    // Ease toward the target for eye-adaptation; snap on reset so a stale value
    // doesn't slowly fade in after a camera cut / resize.
    let prev = textureLoad(prevExposure, vec2i(0), 0).r;
    var exposure = targetExposure;
    if (!reset && prev > 0.0) {
        exposure = prev;
        if (abs(log2(targetExposure / prev)) > ADAPT_DEADBAND_STOPS) {
            let rate = clamp(1.0 - exp2(-C.deltaTime * ADAPT_SPEED), 0.0, 1.0);
            exposure = prev + (targetExposure - prev) * rate;
        }
    }

    // Manual override: when auto-exposure is off, publish the fixed setting so
    // downstream passes read exposure from one place regardless of mode.
    exposure = select(C.exposure, exposure, hasFlag(FLAG_AUTO_EXPOSURE));

    // App-supplied exposure wins over both: a pipeline that already computes
    // exposure (its own metering pass) feeds it here, and every downstream
    // pass keeps reading this one 1×1 value. That includes the shading-change
    // detector, which scales both frames by this conditioning exposure (.r).
    // avgLum (.g) stays our own measurement, but no shader reads it.
    let ext = textureLoad(externalExposure, vec2i(0), 0).r;
    exposure = select(exposure, ext, hasFlag(FLAG_EXTERNAL_EXPOSURE));

    // Host pre-exposure rides along in .b: 0 (the dummy) means "not supplied"
    // and publishes as 1.0 so the accumulate-side ratio correction is inert.
    // .a is the resolved reset, read by shading change and accumulate.
    textureStore(exposureOut, vec2i(0), vec4f(exposure, avgLum, host, select(0.0, 1.0, reset)));
}
`
), Fe = _(
  F,
  S,
  M + /* wgsl */
  `
// Lanes per axis of the 8×8 workgroup that shares the metering grid.
const EXPOSURE_LANES : u32 = 8u;
// One partial log-sum per lane; the tree below folds them into slot 0.
var<workgroup> laneLogSums : array<f32, 64>;

// Provided exposure (issue #98): with auto-exposure off or an app-supplied
// exposure, the epilogue would override the metered value, so nothing is
// metered. Publishes the epilogue's .r, .b and .a exactly; .g, the metered
// average luma that no shader reads, is 0 for "not metered".
fn publishProvidedExposure() {
    let hostRaw = textureLoad(hostPreExposure, vec2i(0), 0).r;
    let host = select(1.0, hostRaw, hostRaw > 0.0);
    let reset = hasFlag(FLAG_RESET) || textureLoad(resetSignal, vec2i(0), 0).r > 0.5;
    let ext = textureLoad(externalExposure, vec2i(0), 0).r;
    let exposure = select(C.exposure, ext, hasFlag(FLAG_EXTERNAL_EXPOSURE));
    textureStore(exposureOut, vec2i(0), vec4f(exposure, 0.0, host, select(0.0, 1.0, reset)));
}

@compute @workgroup_size(8, 8)
fn main(
    @builtin(global_invocation_id) gid : vec3u,
    @builtin(local_invocation_index) lane : u32,
) {
    // The flags are uniform, so this return leaves the barriers below in
    // uniform control flow. UpscalerCore dispatches this form, not the
    // every-texel reduction, whenever the metering is unused.
    if (!hasFlag(FLAG_AUTO_EXPOSURE) || hasFlag(FLAG_EXTERNAL_EXPOSURE)) {
        if (lane == 0u) { publishProvidedExposure(); }
        return;
    }

    // Geometric mean of luminance (average in log space) resists a few bright
    // pixels dragging the whole exposure, matching FSR2's log-average.
    // The 64 lanes split the 32×32 grid: lane (x, y) takes rows y, y + 8, …
    // and in each row columns x, x + 8, x + 16, x + 24, so 16 taps a lane with
    // the serial form's UVs and per-tap math. Only the summation order differs
    // (16-tap lane sums, then a 64-way tree). The row loop keeps the uniform
    // bound that holds DXC's compile time down (docs/windows-followups.md); the
    // column loop is 4 constant steps. gid is the local id: one workgroup runs.
    var logSum = 0.0;
    for (var y = gid.y; y < C.exposureTaps; y = y + EXPOSURE_LANES) {
        for (var i = 0u; i < EXPOSURE_TAPS / EXPOSURE_LANES; i = i + 1u) {
            let x = gid.x + i * EXPOSURE_LANES;
            let uv = (vec2f(f32(x), f32(y)) + 0.5) / f32(EXPOSURE_TAPS);
            let c = textureSampleLevel(inputColor, linearSampler, uv, 0.0).rgb;
            logSum = logSum + log2(max(luma(c), 1.0e-4));
        }
    }
    laneLogSums[lane] = logSum;
    workgroupBarrier();
    for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
        if (lane < stride) {
            laneLogSums[lane] = laneLogSums[lane] + laneLogSums[lane + stride];
        }
        workgroupBarrier();
    }

    // Both returns come after the last barrier, which every lane must reach.
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }
    if (lane != 0u) { return; }
    logSum = laneLogSums[0];

` + N
);
_(
  F,
  S,
  M + /* wgsl */
  `
@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }
    // Single-thread reduction — the other 63 lanes of the lone workgroup idle.
    if (any(gid.xy != vec2u(0u))) { return; }

    // Geometric mean of luminance (average in log space) resists a few bright
    // pixels dragging the whole exposure, matching FSR2's log-average.
    var logSum = 0.0;
    for (var y = 0u; y < C.exposureTaps; y = y + 1u) {
        for (var x = 0u; x < EXPOSURE_TAPS; x = x + 1u) {
            let uv = (vec2f(f32(x), f32(y)) + 0.5) / f32(EXPOSURE_TAPS);
            let c = textureSampleLevel(inputColor, linearSampler, uv, 0.0).rgb;
            logSum = logSum + log2(max(luma(c), 1.0e-4));
        }
    }
` + N
);
const ce = M.replace(`@group(0) @binding(2) var linearSampler : sampler;
`, ""), ue = "exp2(logSum / f32(EXPOSURE_TAPS * EXPOSURE_TAPS))";
if (ce === M || !N.includes(ue))
  throw new Error("luminancePyramid.ts: every-texel metering no longer matches the production head or epilogue.");
const Ne = _(F, S, ce).replaceAll("@group(0)", "@group(1)"), ze = (
  /* wgsl */
  `
fn load(texel : vec2i, layer : u32) -> vec4f {
    let c = textureLoad(inputColor, texel, 0).rgb;
    return vec4f(log2(max(luma(c), 1.0e-4)), 0.0, 0.0, 0.0);
}
`
), He = _(F, S, M).replaceAll("@group(0)", "@group(1)"), Be = (
  /* wgsl */
  `
fn load(texel : vec2i, layer : u32) -> vec4f {
    let uv = (vec2f(texel) * 2.0 + 1.0) / vec2f(textureDimensions(inputColor));
    let c = textureSampleLevel(inputColor, linearSampler, uv, 0.0).rgb;
    return vec4f(log2(max(luma(c), 1.0e-4)), 0.0, 0.0, 0.0);
}
`
);
function Ve(a = !0) {
  let e = N.replace(ue, "exp2(logAverage)");
  return a || (e = e.replace("> ADAPT_DEADBAND_STOPS", "> 0.0")), `
fn finish(value : vec4f, weight : f32) {
    let logAverage = value.x;
` + e;
}
const b = 4, he = [
  { binding: 0, visibility: b, buffer: { type: "uniform" } },
  { binding: 3, visibility: b, texture: { sampleType: "unfilterable-float" } },
  { binding: 4, visibility: b, storageTexture: { access: "write-only", format: "rgba16float" } },
  { binding: 5, visibility: b, texture: { sampleType: "unfilterable-float" } },
  { binding: 6, visibility: b, texture: { sampleType: "unfilterable-float" } },
  // The GPU reset signal (issue #102): the shared epilogue folds it into .a.
  { binding: 7, visibility: b, texture: { sampleType: "unfilterable-float" } }
], We = [
  ...he,
  { binding: 1, visibility: b, texture: { sampleType: "unfilterable-float" } }
], je = [
  ...he,
  { binding: 1, visibility: b, texture: { sampleType: "float" } },
  { binding: 2, visibility: b, sampler: { type: "filtering" } }
], de = 4, ie = 16 * de, qe = 32, Xe = 16, se = ["validation", "internal", "out-of-memory"];
function pe(a) {
  return a === "quad" ? je : We;
}
function Ye(a, e = !0) {
  const t = a === "quad";
  return {
    reduction: ["average", "sum", "sum", "sum"],
    block: de,
    bindings: {
      wgsl: t ? He : Ne,
      entries: pe(a)
    },
    load: t ? Be : ze,
    finish: Ve(e)
  };
}
function Ke(a, e) {
  const t = Math.ceil(a / ie), r = Math.ceil(e / ie);
  return { groups: [t, r], params: [a, e, 0, t, t * r, a * e] };
}
async function ae(a, e) {
  for (const o of se) a.pushErrorScope(o);
  let t, r = null;
  try {
    t = e();
  } catch (o) {
    r = o;
  }
  const i = [];
  for (let o = 0; o < se.length; o++) i.push(await a.popErrorScope());
  if (r) throw r;
  const n = i.find(Boolean);
  if (n) throw new Error(`@pmndrs/upscaler: every-texel exposure: ${n.message}`);
  return t;
}
const oe = /* @__PURE__ */ new WeakMap();
class W {
  constructor(e, t, r, i, n) {
    s(this, "_size", null);
    s(this, "_sizing", null);
    this._device = e, this._form = t, this._layouts = r, this._partials = i, this._combine = n;
  }
  /**
   * Compiles both entry points with `createComputePipelineAsync`, never
   * synchronously. Rejects on any compile or layout error.
   * @param device - The upscaler's device (256 invocations per workgroup, the WebGPU default)
   * @param form - Each render texel ('texel') or each 2×2 quad's box average ('quad')
   * @param deadband - Keep the 1/16-stop adaptation dead-band (production)
   * @returns The compiled metering, without size resources (see {@link resize})
   */
  static async create(e, t, r = !0) {
    const i = Ye(t, r), n = xe(i);
    let o = oe.get(e);
    o || oe.set(e, o = /* @__PURE__ */ new Map());
    let c = o.get(t);
    c || (c = await ae(e, () => {
      const d = e.createBindGroupLayout({
        label: "upscale-exposure-every-texel-0",
        entries: ve(i)
      }), m = e.createBindGroupLayout({
        label: "upscale-exposure-every-texel-1",
        entries: pe(t)
      }), f = e.createPipelineLayout({
        label: "upscale-exposure-every-texel",
        bindGroupLayouts: [d, m]
      });
      return { group0: d, group1: m, pipeline: f };
    }), o.set(t, c));
    const u = c.pipeline, h = (d) => Te(
      e,
      `exposure-every-texel-${d}`,
      n,
      { entryPoint: d, layout: u, layoutKey: `exposure-every-texel-${t}` }
    ), [l, p] = await Promise.all([h("partials"), h("combine")]);
    return new W(e, t, c, l, p);
  }
  /** True once the current size's buffers exist and allocated cleanly. */
  get ready() {
    var e;
    return ((e = this._size) == null ? void 0 : e.ready) === !0;
  }
  /**
   * Allocates the uniform and partials buffers for a render size inside
   * error scopes; {@link ready} stays false until they pop clean. Repeat
   * calls for the same size return the same promise.
   * @param renderWidth - Render width in texels
   * @param renderHeight - Render height in texels
   * @returns Resolves when ready; rejects if allocation failed
   */
  resize(e, t) {
    var p;
    const r = this._form === "quad", i = r ? Math.ceil(e / 2) : e, n = r ? Math.ceil(t / 2) : t, o = `${i}x${n}`;
    if (((p = this._size) == null ? void 0 : p.key) === o && this._sizing) return this._sizing;
    this._releaseSize();
    const { groups: c, params: u } = Ke(i, n), h = { key: o, ready: !1, groups: c, params: null, partials: null, group0: null };
    this._size = h;
    const l = this._device;
    return this._sizing = ae(l, () => {
      h.params = l.createBuffer({
        label: "upscale-exposure-every-texel-params",
        size: qe,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
      }), l.queue.writeBuffer(h.params, 0, new Uint32Array([...u, 0, 0])), h.partials = l.createBuffer({
        label: "upscale-exposure-every-texel-partials",
        size: c[0] * c[1] * Xe,
        usage: GPUBufferUsage.STORAGE
      }), h.group0 = l.createBindGroup({
        label: "upscale-exposure-every-texel-0",
        layout: this._layouts.group0,
        entries: [
          { binding: 0, resource: { buffer: h.params } },
          { binding: 1, resource: { buffer: h.partials } }
        ]
      });
    }).then(() => {
      h.ready = !0;
    }), this._sizing;
  }
  /**
   * Records both dispatches into a compute pass. Only call while {@link ready}.
   * @param pass - The caller's open compute pass
   * @param frame - This frame's resources
   */
  encodePass(e, t) {
    const r = this._size, i = [
      { binding: 0, resource: { buffer: t.constants } },
      { binding: 1, resource: t.color },
      { binding: 3, resource: t.previous },
      { binding: 4, resource: t.next },
      { binding: 5, resource: t.external },
      { binding: 6, resource: t.host },
      { binding: 7, resource: t.reset }
    ];
    this._form === "quad" && i.push({ binding: 2, resource: t.sampler });
    const n = this._device.createBindGroup({
      label: "upscale-exposure-every-texel-1",
      layout: this._layouts.group1,
      entries: i
    });
    e.setBindGroup(0, r.group0), e.setBindGroup(1, n), e.setPipeline(this._partials), e.dispatchWorkgroups(r.groups[0], r.groups[1], 1), e.setPipeline(this._combine), e.dispatchWorkgroups(1, 1, 1);
  }
  /** Destroys the size buffers. */
  dispose() {
    this._releaseSize();
  }
  _releaseSize() {
    var e, t, r, i;
    (t = (e = this._size) == null ? void 0 : e.params) == null || t.destroy(), (i = (r = this._size) == null ? void 0 : r.partials) == null || i.destroy(), this._size = null, this._sizing = null;
  }
}
const w = class w {
  constructor(e) {
    /**
     * Settles once the allocation error scopes resolve — whether the timer
     * came up healthy or disabled itself. Never rejects.
     */
    s(this, "ready");
    s(this, "_device");
    s(this, "_slots", []);
    s(this, "_status");
    s(this, "_active", null);
    s(this, "_results", /* @__PURE__ */ new Map());
    // The frame whose samples are being collected: a split frame's two submits
    // land here one at a time and publish together once the last one reads back.
    s(this, "_building", null);
    s(this, "_samples", []);
    s(this, "_nextFrameTag", null);
    s(this, "_sequence", 0);
    s(this, "_latestCompletedSequence", -1);
    s(this, "_epoch", 0);
    s(this, "_authoritative", !1);
    s(this, "_authoritativeError", null);
    s(this, "_disposed", !1);
    if (this._device = e, !e.features.has("timestamp-query")) {
      this._status = "unsupported", this.ready = Promise.resolve();
      return;
    }
    this._status = "pending", e.pushErrorScope("out-of-memory"), e.pushErrorScope("validation");
    let t = null;
    try {
      const n = w.MAX_PASSES * 2;
      for (let o = 0; o < w.SLOT_COUNT; o++)
        this._slots.push({
          querySet: e.createQuerySet({
            label: `upscale-timer-${o}`,
            type: "timestamp",
            count: n
          }),
          resolveBuffer: e.createBuffer({
            label: `upscale-timer-resolve-${o}`,
            size: n * 8,
            usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC
          }),
          readBuffer: e.createBuffer({
            label: `upscale-timer-read-${o}`,
            size: n * 8,
            usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
          }),
          labels: [],
          frameTag: -1,
          frame: -1,
          sequence: -1,
          epoch: 0,
          state: "idle",
          pending: null
        });
    } catch (n) {
      t = n;
    }
    const r = e.popErrorScope(), i = e.popErrorScope();
    this.ready = Promise.all([r, i]).then(
      ([n, o]) => {
        const c = t ?? n ?? o;
        c ? this._fail("allocation failed", c) : this._status === "pending" && (this._status = "ready");
      },
      (n) => this._fail("allocation error scope rejected", n)
    );
  }
  /**
   * Whether this timer can (still) produce timings: `timestamp-query` is
   * supported and nothing has disabled it. Stays true while the allocation
   * is being confirmed — timings simply start once it is.
   */
  get enabled() {
    return this._status === "pending" || this._status === "ready";
  }
  /** Makes the next sample use an explicit deterministic frame tag. */
  setNextFrameTag(e) {
    this._nextFrameTag = e;
  }
  /** Enables benchmark-only hard failures for unavailable or dropped timing. */
  setAuthoritative(e) {
    if (this._authoritative = e, e && !this.enabled) throw this._unavailableError();
  }
  /**
   * Starts timing one submit without replacing the latest completed
   * interactive result.
   * @param frame - The caller's frame index. Submits that share it (a split
   * frame's early and late stage) are reported together in {@link timings};
   * defaults to a fresh index per submit
   */
  beginFrame(e) {
    if (this._active = null, this._throwAuthoritativeError(), !this.enabled) {
      if (this._authoritative) throw this._unavailableError();
      return;
    }
    if (this._status !== "ready") return;
    const t = this._slots.find((r) => r.state === "idle");
    if (!t) {
      if (this._authoritative)
        throw new Error("No fresh GPU timestamp readback slot is available.");
      return;
    }
    t.labels = [], t.frameTag = this._nextFrameTag ?? this._sequence, t.frame = e ?? this._sequence, t.sequence = this._sequence++, t.epoch = this._epoch, t.state = "encoding", this._nextFrameTag = null, this._active = t;
  }
  /**
   * Returns `timestampWrites` for a labeled compute pass.
   * @param label - Stable compute-pass label
   * @returns Timestamp writes for the active frame, when available
   */
  passDescriptor(e) {
    const t = this._active;
    if (!t) return;
    if (t.labels.length >= w.MAX_PASSES) {
      if (this._authoritative) throw new Error("GPU timer pass capacity exceeded.");
      return;
    }
    const r = t.labels.length;
    return t.labels.push(e), {
      querySet: t.querySet,
      beginningOfPassWriteIndex: r * 2,
      endOfPassWriteIndex: r * 2 + 1
    };
  }
  /** Encodes query resolution; call after all passes, before submit. */
  resolve(e) {
    const t = this._active;
    if (!t || t.labels.length === 0 || this._status !== "ready") return;
    const r = t.labels.length * 2;
    e.resolveQuerySet(t.querySet, 0, r, t.resolveBuffer, 0), e.copyBufferToBuffer(t.resolveBuffer, 0, t.readBuffer, 0, r * 8);
  }
  /**
   * Kicks off asynchronous readback into the fresh-sample queue.
   * @param completesFrame - `false` for the early submit of a split frame:
   * its timings are held until the frame's last submit reads back, so
   * {@link timings} never shows half a frame
   */
  readback(e = !0) {
    const t = this._active;
    if (this._active = null, !t) return;
    if (t.labels.length === 0) {
      if (t.state = "idle", this._authoritative) throw new Error("Authoritative GPU frame contained no timed passes.");
      return;
    }
    const r = [...t.labels], i = t.frameTag, n = t.frame, o = t.sequence, c = t.epoch, u = this._authoritative, h = r.length * 2 * 8;
    t.state = "pending", t.pending = t.readBuffer.mapAsync(GPUMapMode.READ, 0, h).then(() => {
      const l = new BigUint64Array(t.readBuffer.getMappedRange(0, h)), p = r.map((d, m) => ({
        label: d,
        milliseconds: Number(l[m * 2 + 1] - l[m * 2]) / 1e6
      }));
      t.readBuffer.unmap(), !(c !== this._epoch || this._disposed) && (this._samples.push({ frameTag: i, sequence: o, passes: p }), !(o <= this._latestCompletedSequence) && (this._latestCompletedSequence = o, this._collect(n, p, e)));
    }).catch((l) => {
      this._disposed || (u && c === this._epoch && (this._authoritativeError = l instanceof Error ? l : new Error(`Authoritative GPU timestamp readback failed: ${String(l)}`)), this._fail("readback failed", l));
    }).finally(() => {
      t.pending = null, t.state = "idle";
    });
  }
  /** Waits until another frame can be timestamped without dropping a sample. */
  async waitForAvailableSlot() {
    if (await this.ready, this._throwAuthoritativeError(), !this.enabled) {
      if (this._authoritative) throw this._unavailableError();
      return;
    }
    for (; !this._slots.some((e) => e.state === "idle"); ) {
      const e = this._slots.flatMap((t) => t.pending ? [t.pending] : []);
      if (e.length === 0) throw new Error("GPU timer slots are unavailable without readbacks.");
      await Promise.race(e), this._throwAuthoritativeError();
    }
  }
  /** Waits for the queue and all timestamp readbacks to settle. */
  async drain() {
    if (await this.ready, !this.enabled) {
      this._throwAuthoritativeError();
      return;
    }
    for (await this._device.queue.onSubmittedWorkDone(); this._slots.some((e) => e.pending); ) {
      const e = this._slots.flatMap((t) => t.pending ? [t.pending] : []);
      await Promise.all(e);
    }
    this._throwAuthoritativeError();
  }
  /** Returns and clears all fresh samples, ordered by submission sequence. */
  takeSamples() {
    const e = this._samples.sort((t, r) => t.sequence - r.sequence);
    return this._samples = [], e;
  }
  /** Clears labels/results and invalidates pending samples from an old graph. */
  reset() {
    this._epoch++, this._active = null, this._results = /* @__PURE__ */ new Map(), this._building = null, this._samples = [], this._nextFrameTag = null, this._latestCompletedSequence = -1, this._authoritativeError = null;
    for (const e of this._slots)
      e.state === "encoding" && (e.state = "idle"), e.labels = [];
  }
  /**
   * Latest complete resolved frame, retained for the interactive readout.
   * Holds exactly the passes that frame encoded: one that stops running
   * drops out with the next frame.
   */
  get timings() {
    return this._results;
  }
  _collect(e, t, r) {
    (!this._building || this._building.frame !== e) && (this._building = { frame: e, passes: /* @__PURE__ */ new Map() });
    for (const i of t) this._building.passes.set(i.label, i.milliseconds);
    r && (this._results = new Map(this._building.passes));
  }
  _throwAuthoritativeError() {
    if (!this._authoritative || !this._authoritativeError) return;
    const e = this._authoritativeError;
    throw this._authoritativeError = null, new Error("Authoritative GPU timestamp readback failed.", { cause: e });
  }
  _unavailableError() {
    return new Error(
      this._status === "failed" ? "Authoritative benchmark timing is unavailable: GPU timer resources failed." : "Authoritative benchmark timing requires timestamp-query support."
    );
  }
  /**
   * Disables the timer for the rest of its lifetime: warns once, attaches
   * no further timestamp work, and frees the (possibly invalid) resources.
   */
  _fail(e, t) {
    if (this._status === "failed" || this._disposed) return;
    this._status = "failed", this._active = null;
    const r = t && typeof t.message == "string" ? t.message.trim() : String(t);
    console.warn(
      `@pmndrs/upscaler: GPU timing disabled — timestamp ${e} (${r}). Rendering is unaffected; gpuTimings will no longer update.`
    ), this._authoritative && !this._authoritativeError && (this._authoritativeError = new Error(`GPU timer ${e}: ${r}`)), this._destroySlots();
  }
  _destroySlots() {
    for (const e of this._slots)
      e.querySet.destroy(), e.resolveBuffer.destroy(), e.readBuffer.destroy();
    this._slots.length = 0;
  }
  dispose() {
    this._disposed = !0, this._epoch++, this._active = null, this._destroySlots();
  }
};
s(w, "MAX_PASSES", 16), s(w, "SLOT_COUNT", 8);
let U = w;
var y = /* @__PURE__ */ ((a) => (a.NativeAA = "native-aa", a.Quality = "quality", a.Balanced = "balanced", a.Performance = "performance", a.UltraPerformance = "ultra-performance", a))(y || {}), L = /* @__PURE__ */ ((a) => (a[a.None = 0] = "None", a[a.MotionVectors = 1] = "MotionVectors", a[a.Disocclusion = 2] = "Disocclusion", a[a.Depth = 3] = "Depth", a[a.AccumulationAge = 4] = "AccumulationAge", a[a.Locks = 5] = "Locks", a[a.Exposure = 6] = "Exposure", a[a.ShadingChange = 7] = "ShadingChange", a[a.Reactivity = 8] = "Reactivity", a))(L || {});
const $e = {
  [y.NativeAA]: 1,
  [y.Quality]: 1.5,
  [y.Balanced]: 1.7,
  [y.Performance]: 2,
  [y.UltraPerformance]: 3
};
function Je(a, e, t) {
  return {
    width: Math.max(1, Math.floor(a / t)),
    height: Math.max(1, Math.floor(e / t))
  };
}
function wt(a, e, t) {
  const r = 1 / t;
  return {
    width: Math.max(1, Math.floor(a * r)),
    height: Math.max(1, Math.floor(e * r))
  };
}
function Qe(a) {
  return $e[a];
}
const Ze = _(
  v,
  S,
  V,
  Oe,
  /* wgsl */
  `
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(3) var masks : texture_2d<f32>;
@group(0) @binding(4) var historyIn : texture_2d<f32>;
@group(0) @binding(5) var linearSampler : sampler;
@group(0) @binding(6) var historyOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(7) var locksIn : texture_2d<f32>;
@group(0) @binding(8) var locksOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(9) var exposureTex : texture_2d<f32>;
@group(0) @binding(10) var reactiveMask : texture_2d<f32>;
@group(0) @binding(11) var exposurePrevTex : texture_2d<f32>;
@group(0) @binding(12) var shadingChangeTex : texture_2d<f32>;

const PI : f32 = 3.14159265358979;
// How hard a fully-reactive pixel snaps to the current frame in the blend.
const REACTIVE_STRENGTH : f32 = 0.9;
// Variance-clip gamma: how many standard deviations of the current
// neighborhood the history may stray before being clipped.
const CLIP_GAMMA : f32 = 1.0;

//* Luminance-stability lock tuning (FSR2/3's thin-feature protection).
// A "lock" marks a stable sub-pixel luminance outlier (a wire, a fence
// picket) and shields it from the variance clip that would otherwise drag its
// bright/dark history toward the darker/brighter neighborhood — the exact
// cause of thin features dimming and shimmering under motion.
const LOCK_DECAY : f32 = 0.08;         // lifetime lost per frame when no feature present
const LOCK_GROW : f32 = 0.5;           // lifetime gained per frame while a feature is present
const LOCK_CONTRAST_LO : f32 = 0.02;   // YCoCg-Y contrast to start treating a pixel as a thin feature
const LOCK_CONTRAST_HI : f32 = 0.12;
const LOCK_PEAK_LO : f32 = 0.6;        // how many neighborhood std-devs marks an outlier
const LOCK_PEAK_HI : f32 = 2.0;
const LOCK_CLAMP_RELAX : f32 = 12.0;   // how much a full lock widens the variance AABB
const LOCK_HISTORY_BOOST : f32 = 0.7;  // how much a full lock favors history in the blend

//* Still-scene convergence relax.
// The variance AABB is built from ONE jitter phase's 3×3 taps, so on
// high-frequency content (sub-texel grid lines, moiré regions) the CONVERGED
// supersampled mean falls outside some phases' boxes — and because the blend
// stores the clipped history back, the buffer is re-snapped to each phase's
// box forever: the still image never stops churning no matter how small alpha
// gets (measured on Q1: disabling the clip drops the same-phase frame diff
// from 0.18 to 0.005). Where rectification has nothing legitimate to catch —
// no motion, converged history, no disocclusion/shading-change/reactivity —
// widen the box so the converged mean survives; any of those signals returns
// the pixel to full rectification. This is the locks mechanism generalized
// (softly, ×9 vs the locks' ×13) from thin features to everywhere.
// Q1-measured (consecutive / same-phase diff): no relax 0.116/0.038 at ×4,
// 0.112/0.018 at ×8, rectification fully off 0.109/0.005.
const STILL_CLAMP_RELAX : f32 = 8.0;   // box widening at full stillness + convergence
const STILL_MOTION_LO : f32 = 0.05;    // render-texel motion where the relax starts fading
const STILL_MOTION_HI : f32 = 0.5;     // ...and where it is fully off

//* Shading-change aging (FSR2/3's "luminance instability").
// The detection itself lives in the dedicated signed-difference pyramid pass
// (shadingChange.ts) — a coarse-mip signal that fires on coherent regional luma
// changes and cancels alias flicker. Where it fires, history is aged so the
// surface re-converges to its new shading instead of ghosting the old.
const SHADING_AGE : f32 = 0.75;        // max fraction of accumulation dropped on a full change

// Lanczos2 kernel (the same window FSR2 uses for its upsample taps).
fn lanczos2(x : f32) -> f32 {
    let ax = abs(x);
    if (ax < 1.0e-4) { return 1.0; }
    if (ax >= 2.0) { return 0.0; }
    let px = PI * ax;
    return 2.0 * sin(px) * sin(px * 0.5) / (px * px);
}

// Catmull-Rom history sampling via 5 bilinear fetches (Jimenez SIGGRAPH'16).
// Bicubic keeps reprojected history crisp where bilinear would smear it.
fn sampleHistoryCatmullRom(uv : vec2f) -> vec4f {
    let samplePos = uv * C.displaySize;
    let texPos1 = floor(samplePos - 0.5) + 0.5;
    let f = samplePos - texPos1;

    let w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
    let w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
    let w2 = f * (0.5 + f * (2.0 - 1.5 * f));
    let w3 = f * f * (-0.5 + 0.5 * f);
    let w12 = w1 + w2;
    let offset12 = w2 / w12;

    let texPos0 = (texPos1 - 1.0) * C.displaySizeInv;
    let texPos3 = (texPos1 + 2.0) * C.displaySizeInv;
    let texPos12 = (texPos1 + offset12) * C.displaySizeInv;

    var result =
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos0.x, texPos12.y), 0.0) * (w0.x * w12.y) +
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos12.x, texPos0.y), 0.0) * (w12.x * w0.y) +
        textureSampleLevel(historyIn, linearSampler, texPos12, 0.0) * (w12.x * w12.y) +
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos3.x, texPos12.y), 0.0) * (w3.x * w12.y) +
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos12.x, texPos3.y), 0.0) * (w12.x * w3.y);
    // Corner taps are dropped, so renormalize by the weight actually used.
    let wSum = w0.x * w12.y + w12.x * w0.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
    result = result / wSum;

    //* De-ring (issue #118)
    // The negative lobes overshoot next to a bright texel. Near 1 in tonemap
    // space (an HDR highlight lifted by pre-exposure) a few percent over hits
    // tonemapInvert's 0.999 cap and decodes to ~1000 / exposure. The variance
    // clip does not catch it: on a skewed 3x3 (a few bright taps) mean + sigma
    // lies above the brightest tap, so the box itself reaches past 1. Bound the
    // colour by the 2x2 texels the sample sits between (the Catmull-Rom
    // interpolation interval). The five bilinear taps would bound it for free,
    // but they are blurrier than the texels and cost 0.1–0.3 dB in motion plus
    // +1.3 % warp error (bench/docs/NEXT-STEPS.md §21); these four loads hit
    // the cache lines the taps just read. The age (.a) keeps its unclamped
    // resample: it is never tonemapped, and its exact reprojection is measured.
    let texel = vec2i(texPos1 - 0.5);
    let texelMax = vec2i(C.displaySize) - 1;
    let t00 = textureLoad(historyIn, clamp(texel, vec2i(0), texelMax), 0).rgb;
    let t10 = textureLoad(historyIn, clamp(texel + vec2i(1, 0), vec2i(0), texelMax), 0).rgb;
    let t01 = textureLoad(historyIn, clamp(texel + vec2i(0, 1), vec2i(0), texelMax), 0).rgb;
    let t11 = textureLoad(historyIn, clamp(texel + vec2i(1, 1), vec2i(0), texelMax), 0).rgb;
    let texelLo = min(min(t00, t10), min(t01, t11));
    let texelHi = max(max(t00, t10), max(t01, t11));
    return vec4f(clamp(result.rgb, texelLo, texelHi), max(result.a, 0.0));
}

// Clips a color toward the AABB center (Playdead's variance clipping) —
// gentler than a hard clamp, no hue snapping at box corners.
// The epsilon sits on the extents too (Playdead's form): an axis with zero
// extent AND zero offset must not constrain the clip. Without it a perfectly
// achromatic 3×3 (Co/Cg variance exactly 0 — black backgrounds, empty canvas,
// greyscale content) gave t = 0/1e-6 = 0 on the chroma axes, snapping history
// to the box mean every frame however wide the luma box was: no accumulation
// at all there, just the current frame's 3×3 average (issue #51).
fn clipToAABB(center : vec3f, extents : vec3f, color : vec3f) -> vec3f {
    let dir = color - center;
    let scale = (extents + 1.0e-6) / max(abs(dir), vec3f(1.0e-6));
    let t = min(1.0, min(scale.x, min(scale.y, scale.z)));
    return center + dir * t;
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    let uv = (vec2f(gid.xy) + 0.5) * C.displaySizeInv;
    let renderCoord = clamp(vec2i(uv * C.renderSize), vec2i(0), vec2i(C.renderSize) - 1);
    let motion = textureLoad(dilatedMotion, renderCoord, 0).xy;
    let disocclusion = textureLoad(masks, renderCoord, 0).r;
    // Pre-exposure for this frame (auto or manual) — divided back out at output.
    // .b carries the app's host pre-exposure (1.0 when none is supplied).
    let frameInfo = textureLoad(exposureTex, vec2i(0), 0);
    let exposure = max(frameInfo.r, 1.0e-4);
    // Reactive mask: pixels the caller flags (particles, transparents) should
    // lean on the current frame instead of ghosting through history.
    var reactivity = 0.0;
    if (hasFlag(FLAG_REACTIVE)) {
        let rdim = vec2i(textureDimensions(reactiveMask));
        reactivity = clamp(textureLoad(reactiveMask, clamp(renderCoord, vec2i(0), rdim - 1), 0).r, 0.0, 1.0);
    }

    //* Current Frame Upsample (jitter-aware Lanczos2)
    // srcPos is the display pixel in render texel-index space, shifted by
    // the jitter so distances are measured to where samples actually landed.
    let srcPos = uv * C.renderSize - 0.5 - C.jitter;
    let baseTexel = vec2i(round(srcPos));
    let maxCoord = vec2i(C.renderSize) - 1;

    var colorSum = vec3f(0.0);
    var alphaSum = 0.0;
    var weightSum = 0.0;
    var m1 = vec3f(0.0); // YCoCg first moment
    var m2 = vec3f(0.0); // YCoCg second moment
    var boxMin = vec3f(1.0e5);
    var boxMax = vec3f(-1.0e5);
    var alphaMin = 1.0e5;
    var alphaMax = -1.0e5;

    for (var y = -1; y <= 1; y++) {
        for (var x = -1; x <= 1; x++) {
            let coord = clamp(baseTexel + vec2i(x, y), vec2i(0), maxCoord);
            let d = srcPos - vec2f(coord);
            let w = lanczos2(d.x) * lanczos2(d.y);
            let src = textureLoad(inputColor, coord, 0);
            let c = tonemapInvertible(src.rgb * exposure);
            colorSum += c * w;
            // Alpha takes the same weights but none of the conditioning — it is
            // already bounded, and tonemapping a coverage value is meaningless.
            alphaSum += src.a * w;
            weightSum += w;

            let ycc = rgbToYCoCg(c);
            m1 += ycc;
            m2 += ycc * ycc;
            boxMin = min(boxMin, ycc);
            boxMax = max(boxMax, ycc);
            alphaMin = min(alphaMin, src.a);
            alphaMax = max(alphaMax, src.a);
        }
    }

    // Lanczos lobes go negative — dering by clamping into the local box.
    var current = yCoCgToRgb(clamp(
        rgbToYCoCg(colorSum / max(weightSum, 1.0e-4)),
        boxMin, boxMax,
    ));
    let currentAlpha = clamp(alphaSum / max(weightSum, 1.0e-4), alphaMin, alphaMax);

    // Confidence in the current sample: 1 when a jittered sample landed on
    // this display pixel, lower when we're interpolating between samples.
    let sampleDist = length(srcPos - vec2f(baseTexel));
    let confidence = clamp(1.0 - sampleDist, 0.25, 1.0);

    //* History Reprojection
    let prevUV = uv - motion;
    let offscreen = any(prevUV < vec2f(0.0)) || any(prevUV > vec2f(1.0));

    // Reset: the CPU flag, or the exposure pass's resolved reset (.a), which
    // folds in the app's GPU reset signal (a cut detector) without a readback.
    if (hasFlag(FLAG_RESET) || frameInfo.a > 0.5 || offscreen) {
        textureStore(historyOut, gid.xy, rn16(vec4f(current, 1.0 / C.maxAccumulation)));
        textureStore(locksOut, gid.xy, rn16(vec4f(0.0, 0.0, 0.0, currentAlpha)));
        return;
    }

    var history = sampleHistoryCatmullRom(prevUV);

    //* History Exposure Delta (FSR3's DeltaPreExposure)
    // If the app changed the pre-exposure baked into its render since last
    // frame, the reprojected history is in the old brightness domain and would
    // read as a full-screen shading change — ratio-correct it in linear space.
    // Without a preExposureTexture input both texels publish 1.0 and this is
    // skipped, leaving the pass bit-identical.
    // A fixed or app-supplied CONDITIONING exposure is corrected the same way
    // (issue #99): history was encoded under last frame's value (.r), and an
    // app can step it in one frame, which decoded as a 15–160 % brightness pop
    // that took 50+ frames to fade. Auto-exposure is deliberately left
    // uncorrected: it tracks the scene's own brightness, so decoding old
    // history at the new exposure moves it toward the new lighting, and
    // correcting it measured 55 % more drift lag (bench/docs/NEXT-STEPS.md §23).
    let framePrev = textureLoad(exposurePrevTex, vec2i(0), 0);
    var historyRatio = 1.0;
    if (framePrev.b > 1.0e-4 && frameInfo.b > 1.0e-4) { historyRatio = frameInfo.b / framePrev.b; }
    if ((!hasFlag(FLAG_AUTO_EXPOSURE) || hasFlag(FLAG_EXTERNAL_EXPOSURE)) && framePrev.r > 1.0e-4) {
        historyRatio = historyRatio * (exposure / framePrev.r);
    }
    if (abs(historyRatio - 1.0) > 1.0e-3) {
        history = vec4f(tonemapInvertible(tonemapInvert(history.rgb) * historyRatio), history.a);
    }

    var sampleCount = history.a * C.maxAccumulation;

    //* Neighborhood Statistics (YCoCg)
    let mean = m1 / 9.0;
    let variance = max(m2 / 9.0 - mean * mean, vec3f(0.0));
    let curY = rgbToYCoCg(current).x;
    let contrast = boxMax.x - boxMin.x;

    //* Shading Change (from the signed-difference pyramid pass)
    // Half-render-resolution response in [0,1]; a zero dummy is bound when the
    // detector is disabled.
    var shadingChange = 0.0;
    if (hasFlag(FLAG_SHADING_CHANGE)) {
        let scDim = vec2i(textureDimensions(shadingChangeTex));
        let scCoord = clamp(renderCoord / 2, vec2i(0), scDim - 1);
        shadingChange = clamp(textureLoad(shadingChangeTex, scCoord, 0).r, 0.0, 1.0);
    }

    //* Luminance-Stability Lock
    // Detect a thin feature (a luminance outlier vs the neighborhood) that is
    // temporally stable, and grow a lock on it; the lock then shields the
    // feature from rectification below. Locks reproject through motion just
    // like the color history.
    //
    // The fetch is hoisted out of the branch because the alpha history shares
    // it (locks .a); with locks on — the default — that costs nothing new.
    let lockPrev = textureSampleLevel(locksIn, linearSampler, prevUV, 0.0);
    var lockLife = 0.0;
    var lockedLuma = curY;
    if (hasFlag(FLAG_LOCKS)) {
        // Thin feature = a luminance outlier vs its neighborhood with real
        // local contrast. Creation does NOT require frame-to-frame stability
        // (thin features alias under motion); instability is what breaks it.
        let peakiness = abs(curY - mean.x) / max(sqrt(variance.x), 1.0e-3);
        let featureStrength =
            smoothstep(LOCK_PEAK_LO, LOCK_PEAK_HI, peakiness) *
            smoothstep(LOCK_CONTRAST_LO, LOCK_CONTRAST_HI, contrast);

        lockedLuma = select(lockPrev.g, curY, lockPrev.r < 0.05);
        // Grow the lock while a feature is present, decay it otherwise.
        lockLife = lockPrev.r + select(-LOCK_DECAY, LOCK_GROW * featureStrength, featureStrength > 0.1);
        // Break on disocclusion or a shading change measured against the lock's
        // OWN tracked luma — not the neighborhood-mean detector, which on a thin
        // bright feature always disagrees with the (background-dominated) mean
        // and would break every lock. The mean-based detector only ages
        // non-locked history below.
        let lockShading = smoothstep(max(contrast, 1.0e-3), max(contrast, 1.0e-3) * 2.0, abs(curY - lockedLuma));
        lockLife = clamp(lockLife * (1.0 - disocclusion) * (1.0 - lockShading), 0.0, 1.0);
        // Reactive pixels (particles/transparents) are not stable thin features
        // to protect — don't let them form locks.
        lockLife = lockLife * (1.0 - reactivity);
    }

    //* History Rectification
    // Variance AABB of the current neighborhood in YCoCg; clip history into
    // it so shading changes cannot ghost. A lock widens the box so a protected
    // thin feature keeps its accumulated value instead of being pulled toward
    // the (darker/brighter) neighborhood mean.
    let motionTexels = length(motion * C.renderSize);
    let stillRelax = STILL_CLAMP_RELAX *
        (1.0 - smoothstep(STILL_MOTION_LO, STILL_MOTION_HI, motionTexels)) *
        clamp(sampleCount / C.maxAccumulation, 0.0, 1.0) *
        (1.0 - disocclusion) * (1.0 - shadingChange) * (1.0 - reactivity);
    let extents = sqrt(variance) * CLIP_GAMMA *
        (1.0 + lockLife * LOCK_CLAMP_RELAX + stillRelax);
    let historyYcc = rgbToYCoCg(history.rgb);
    let clippedYcc = clipToAABB(mean, extents, historyYcc);
    let rectifiedHistory = yCoCgToRgb(clippedYcc);

    // Disocclusion discards history outright. Deliberately NO aging by clip
    // magnitude (an earlier form aged by clipAmount): the neighborhood box is
    // built from the current jitter phase's taps, so at any contrasty edge the
    // CONVERGED history sits outside some phases' boxes and a clip-driven age
    // makes convergence unreachable — sample count saturates at a low
    // equilibrium and the still-scene output shimmers forever (consumer
    // report 3's rolling accumulation age). Stale shading is already handled
    // by the clip itself plus the shading-change detector's SHADING_AGE path;
    // this matches FSR2, which never ages history on rectification strength.
    sampleCount *= (1.0 - disocclusion);
    // A detected shading change ages history so the new shading converges fast;
    // a lock protects its thin feature from this (aliasing there is not a change).
    sampleCount *= (1.0 - SHADING_AGE * shadingChange * (1.0 - lockLife));
    // Reactive pixels keep almost no history so fast transparent motion doesn't
    // smear a trail behind it.
    sampleCount *= (1.0 - REACTIVE_STRENGTH * reactivity);

    //* Blend — locked features lean on the accumulated history so sub-pixel
    //* detail persists under motion instead of dimming.
    let newCount = min(sampleCount + 1.0, C.maxAccumulation);
    let baseAlpha = clamp(confidence / newCount, 1.0 / C.maxAccumulation, 1.0);
    var alpha = max(baseAlpha * (1.0 - LOCK_HISTORY_BOOST * lockLife), 1.0 / (C.maxAccumulation * 2.0));
    // Snap reactive pixels toward the current frame regardless of accumulation.
    alpha = mix(alpha, 1.0, REACTIVE_STRENGTH * reactivity);
    let result = mix(rectifiedHistory, current, alpha);

    //* Alpha Resolve
    // Alpha gets the color blend weight, so a coverage edge converges on the
    // same schedule as the color it belongs to. Its rectification is the local
    // 3x3 alpha range rather than a variance AABB: at a coverage edge the
    // jittered taps span the whole 0..1 range, so history passes untouched and
    // accumulates; on a flat region the range collapses and stale alpha cannot
    // ghost.
    // Still-scene relax, as for color: a feature thinner than a render texel
    // leaves some jitter phases with an all-0 (or all-1) 3x3, which would
    // re-snap the converged coverage every cycle. Where the color box is
    // widened because rectification has nothing legitimate to catch (still,
    // converged, no disocclusion / shading change / reactivity), the alpha
    // history passes unclamped; any of those signals restores the clamp.
    // The max() keeps this defined when the relax is tuned to 0 (stillRelax
    // is then 0 too, so the clamp stays hard); for any positive constant it
    // folds to the constant itself.
    let alphaRelax = stillRelax / max(STILL_CLAMP_RELAX, 1.0e-6);
    let rectifiedAlpha = mix(clamp(lockPrev.a, alphaMin, alphaMax), lockPrev.a, alphaRelax);
    let resultAlpha = clamp(mix(rectifiedAlpha, currentAlpha, alpha), 0.0, 1.0);

    textureStore(historyOut, gid.xy, rn16(vec4f(result, newCount / C.maxAccumulation)));
    // b = shading-change factor (for the debug view); a = resolved alpha.
    textureStore(locksOut, gid.xy, rn16(vec4f(lockLife, lockedLuma, shadingChange, resultAlpha)));
}
`
), et = _(
  v,
  V,
  /* wgsl */
  `
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var linearSampler : sampler;
@group(0) @binding(3) var exposureTex : texture_2d<f32>;
@group(0) @binding(4) var outputColor : texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var alphaSource : texture_2d<f32>;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    let uv = (vec2f(gid.xy) + 0.5) * C.displaySizeInv;
    var c = textureSampleLevel(inputColor, linearSampler, uv, 0.0).rgb;

    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        c = tonemapInvert(c) / exposure;
    }

    let a = textureSampleLevel(alphaSource, linearSampler, uv, 0.0).a;
    textureStore(outputColor, gid.xy, vec4f(c, a));
}
`
), tt = _(
  v,
  S,
  /* wgsl */
  `
@group(0) @binding(1) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(2) var masks : texture_2d<f32>;
@group(0) @binding(3) var dilatedDepth : texture_2d<f32>;
@group(0) @binding(4) var historyIn : texture_2d<f32>;
@group(0) @binding(5) var locksIn : texture_2d<f32>;
@group(0) @binding(6) var exposureTex : texture_2d<f32>;
@group(0) @binding(7) var inputColor : texture_2d<f32>;
@group(0) @binding(8) var reactiveMask : texture_2d<f32>;
@group(0) @binding(9) var outputColor : texture_storage_2d<rgba16float, write>;

// Simple HSV-ish direction coloring for motion vectors.
fn motionToColor(m : vec2f) -> vec3f {
    // sqrt response so slow sub-pixel motion is still visible without the
    // fast-motion end saturating instantly (linear scaling reads as "black").
    let mag = clamp(sqrt(length(m) * 8.0), 0.0, 1.0);
    let dir = normalize(select(m, vec2f(1.0, 0.0), length(m) < 1.0e-6));
    return vec3f(0.5 + 0.5 * dir.x * mag, 0.5 + 0.5 * dir.y * mag, mag);
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    let uv = (vec2f(gid.xy) + 0.5) * C.displaySizeInv;
    let renderCoord = clamp(vec2i(uv * C.renderSize), vec2i(0), vec2i(C.renderSize) - 1);

    var c = vec3f(0.0);
    switch (C.debugMode) {
        case 1u: { // Motion vectors
            c = motionToColor(textureLoad(dilatedMotion, renderCoord, 0).xy);
        }
        case 2u: { // Disocclusion mask
            c = vec3f(textureLoad(masks, renderCoord, 0).r);
        }
        case 3u: { // Linear depth, log-scaled into visible range
            let d = textureLoad(dilatedDepth, renderCoord, 0).r;
            c = vec3f(clamp(log2(1.0 + d) / 8.0, 0.0, 1.0));
        }
        case 4u: { // Accumulation age
            c = vec3f(textureLoad(historyIn, vec2i(gid.xy), 0).a);
        }
        case 5u: { // Luminance-stability locks (r = lifetime)
            c = vec3f(textureLoad(locksIn, vec2i(gid.xy), 0).r);
        }
        case 6u: { // Auto-exposed scene luminance — should read near mid-grey
            let exposure = textureLoad(exposureTex, vec2i(0), 0).r;
            let l = luma(textureLoad(inputColor, renderCoord, 0).rgb) * exposure;
            c = vec3f(clamp(l, 0.0, 1.0));
        }
        case 7u: { // Shading-change factor (packed into locks.b by accumulate)
            c = vec3f(textureLoad(locksIn, vec2i(gid.xy), 0).b);
        }
        case 8u: { // Reactive mask
            let rdim = vec2i(textureDimensions(reactiveMask));
            c = vec3f(textureLoad(reactiveMask, clamp(renderCoord, vec2i(0), rdim - 1), 0).r);
        }
        default: {}
    }

    textureStore(outputColor, gid.xy, vec4f(c, 1.0));
}
`
), rt = _(
  v,
  /* wgsl */
  `
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var outputColor : texture_storage_2d<rgba16float, write>;

// Loads a render-resolution texel in the caller's color domain, alpha included.
fn easuLoad(p : vec2i) -> vec4f {
    let clamped = clamp(p, vec2i(0), vec2i(C.renderSize) - 1);
    return textureLoad(inputColor, clamped, 0);
}

// EASU operates on a green-weighted luma: L = 0.5*R + G + 0.5*B.
fn easuLuma(c : vec4f) -> f32 {
    return 0.5 * c.r + c.g + 0.5 * c.b;
}

// Gradient analysis for one of the 4 nearest texels ('c' center of a +
// pattern: a above, b left, d right, e below). Accumulates the bilinearly
// weighted edge direction and edge strength (FsrEasuSetF).
fn easuSet(
    dir : ptr<function, vec2f>, len : ptr<function, f32>,
    w : f32,
    lA : f32, lB : f32, lC : f32, lD : f32, lE : f32,
) {
    //* Horizontal Gradient
    let dc = lD - lC;
    let cb = lC - lB;
    var lenX = max(abs(dc), abs(cb));
    lenX = 1.0 / max(lenX, 1.0e-5);
    let dirX = lD - lB;
    (*dir).x += dirX * w;
    lenX = clamp(abs(dirX) * lenX, 0.0, 1.0);
    lenX *= lenX;
    *len += lenX * w;

    //* Vertical Gradient
    let ec = lE - lC;
    let ca = lC - lA;
    var lenY = max(abs(ec), abs(ca));
    lenY = 1.0 / max(lenY, 1.0e-5);
    let dirY = lE - lA;
    (*dir).y += dirY * w;
    lenY = clamp(abs(dirY) * lenY, 0.0, 1.0);
    lenY *= lenY;
    *len += lenY * w;
}

// One kernel tap: rotate the offset into edge space, apply anisotropy, then
// evaluate the polynomial Lanczos2 approximation (FsrEasuTapF).
fn easuTap(
    aC : ptr<function, vec4f>, aW : ptr<function, f32>,
    off : vec2f, dir : vec2f, len : vec2f, lob : f32, clp : f32, c : vec4f,
) {
    var v = vec2f(
        off.x * dir.x + off.y * dir.y,
        off.x * (-dir.y) + off.y * dir.x,
    );
    v *= len;
    var d2 = dot(v, v);
    d2 = min(d2, clp);
    // (25/16 * (2/5 x² - 1)² - 9/16) * (lob x² - 1)²  — base * window
    var wB = (2.0 / 5.0) * d2 - 1.0;
    var wA = lob * d2 - 1.0;
    wB *= wB;
    wA *= wA;
    wB = (25.0 / 16.0) * wB - (25.0 / 16.0 - 1.0);
    let w = wB * wA;
    *aC += c * w;
    *aW += w;
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    //* Source Position
    // Map the output pixel into render-texture space and split into the
    // integer base + sub-texel offset used for kernel/gradient weights.
    var pp = (vec2f(gid.xy) + 0.5) * C.renderSize * C.displaySizeInv - 0.5;
    let fp = floor(pp);
    pp -= fp;
    let ip = vec2i(fp);

    //* 12-Tap Footprint
    //    b c
    //  e f g h
    //  i j k l
    //    n o
    let cB = easuLoad(ip + vec2i(0, -1));
    let cC = easuLoad(ip + vec2i(1, -1));
    let cE = easuLoad(ip + vec2i(-1, 0));
    let cF = easuLoad(ip + vec2i(0, 0));
    let cG = easuLoad(ip + vec2i(1, 0));
    let cH = easuLoad(ip + vec2i(2, 0));
    let cI = easuLoad(ip + vec2i(-1, 1));
    let cJ = easuLoad(ip + vec2i(0, 1));
    let cK = easuLoad(ip + vec2i(1, 1));
    let cL = easuLoad(ip + vec2i(2, 1));
    let cN = easuLoad(ip + vec2i(0, 2));
    let cO = easuLoad(ip + vec2i(1, 2));

    let lB = easuLuma(cB); let lC = easuLuma(cC);
    let lE = easuLuma(cE); let lF = easuLuma(cF);
    let lG = easuLuma(cG); let lH = easuLuma(cH);
    let lI = easuLuma(cI); let lJ = easuLuma(cJ);
    let lK = easuLuma(cK); let lL = easuLuma(cL);
    let lN = easuLuma(cN); let lO = easuLuma(cO);

    //* Edge Analysis
    // Bilinear blend of the gradient analysis at the 4 nearest texels
    // (f, g, j, k), weighted by the sub-texel position.
    var dir = vec2f(0.0);
    var len = 0.0;
    easuSet(&dir, &len, (1.0 - pp.x) * (1.0 - pp.y), lB, lE, lF, lG, lJ);
    easuSet(&dir, &len, pp.x * (1.0 - pp.y), lC, lF, lG, lH, lK);
    easuSet(&dir, &len, (1.0 - pp.x) * pp.y, lF, lI, lJ, lK, lN);
    easuSet(&dir, &len, pp.x * pp.y, lG, lJ, lK, lL, lO);

    //* Kernel Shaping
    // Normalize the direction; degenerate (flat) regions fall back to axis
    // aligned with zero edge strength.
    let dir2 = dir * dir;
    var dirR = dir2.x + dir2.y;
    let zro = dirR < (1.0 / 32768.0);
    dirR = inverseSqrt(max(dirR, 1.0e-12));
    dirR = select(dirR, 1.0, zro);
    dir.x = select(dir.x, 1.0, zro);
    dir *= dirR;
    // Edge strength from {0..2} to {0..1}, shaped with a square.
    len = len * 0.5;
    len *= len;
    // Stretch the kernel along the edge: 1.0 axis-aligned up to sqrt(2)
    // on diagonals, and contract it across the edge.
    let stretch = (dir.x * dir.x + dir.y * dir.y) / max(abs(dir.x), abs(dir.y));
    let len2 = vec2f(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len);
    // Negative lobe strength and window clipping point.
    let lob = 0.5 + ((1.0 / 4.0 - 0.04) - 0.5) * len;
    let clp = 1.0 / lob;

    //* Accumulation
    // Dering clamp uses the 4 nearest texels only.
    let min4 = min(min(cF, cG), min(cJ, cK));
    let max4 = max(max(cF, cG), max(cJ, cK));
    var aC = vec4f(0.0);
    var aW = 0.0;
    easuTap(&aC, &aW, vec2f(0.0, -1.0) - pp, dir, len2, lob, clp, cB);
    easuTap(&aC, &aW, vec2f(1.0, -1.0) - pp, dir, len2, lob, clp, cC);
    easuTap(&aC, &aW, vec2f(-1.0, 0.0) - pp, dir, len2, lob, clp, cE);
    easuTap(&aC, &aW, vec2f(0.0, 0.0) - pp, dir, len2, lob, clp, cF);
    easuTap(&aC, &aW, vec2f(1.0, 0.0) - pp, dir, len2, lob, clp, cG);
    easuTap(&aC, &aW, vec2f(2.0, 0.0) - pp, dir, len2, lob, clp, cH);
    easuTap(&aC, &aW, vec2f(-1.0, 1.0) - pp, dir, len2, lob, clp, cI);
    easuTap(&aC, &aW, vec2f(0.0, 1.0) - pp, dir, len2, lob, clp, cJ);
    easuTap(&aC, &aW, vec2f(1.0, 1.0) - pp, dir, len2, lob, clp, cK);
    easuTap(&aC, &aW, vec2f(2.0, 1.0) - pp, dir, len2, lob, clp, cL);
    easuTap(&aC, &aW, vec2f(0.0, 2.0) - pp, dir, len2, lob, clp, cN);
    easuTap(&aC, &aW, vec2f(1.0, 2.0) - pp, dir, len2, lob, clp, cO);

    let pix = min(max4, max(min4, aC / aW));
    textureStore(outputColor, gid.xy, pix);
}
`
), it = _(
  v,
  /* wgsl */
  `
@group(0) @binding(1) var opaqueColor : texture_2d<f32>;
@group(0) @binding(2) var finalColor : texture_2d<f32>;
@group(0) @binding(3) var reactiveOut : texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(4) var incomingReactive : texture_2d<f32>;

// Below this per-channel difference the pixel is treated as unchanged (opaque);
// above it, scaled up to a cap so a faint transparent still reacts meaningfully.
const REACTIVE_THRESHOLD : f32 = 0.04;
const REACTIVE_SCALE : f32 = 2.0;
const REACTIVE_MAX : f32 = 0.9;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let p = vec2i(gid.xy);
    let o = textureLoad(opaqueColor, p, 0).rgb;
    let f = textureLoad(finalColor, p, 0).rgb;
    let d = abs(f - o);
    let diff = max(d.r, max(d.g, d.b));
    let generated = clamp((diff - REACTIVE_THRESHOLD) * REACTIVE_SCALE, 0.0, REACTIVE_MAX);
    // Merge, don't overwrite: the strongest reactivity claim wins. The dummy
    // is 1×1 — clamp the load so any render-res incoming mask reads per-texel
    // while the dummy reads its lone zero everywhere.
    let incomingSize = vec2i(textureDimensions(incomingReactive));
    let incoming = textureLoad(incomingReactive, min(p, incomingSize - 1), 0).r;
    let reactive = max(generated, clamp(incoming, 0.0, 1.0));
    textureStore(reactiveOut, p, vec4f(reactive, 0.0, 0.0, 1.0));
}
`
);
function z(a, e = !1) {
  return _(
    v,
    V,
    /* wgsl */
    `
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var exposureTex : texture_2d<f32>;
@group(0) @binding(3) var outputColor : texture_storage_2d<rgba16float, write>;
@group(0) @binding(4) var alphaSource : texture_2d<f32>;

// Maximum sharpening lobe magnitude — set so a single tap cannot exceed the
// local contrast ring (0.25 - 1/16 in the reference).
const RCAS_LIMIT : f32 = 0.25 - (1.0 / 16.0);
${e ? (
      /* wgsl */
      `
// Loads a display-resolution texel as-is: conditioned tonemap-space history on
// the temporal path, the caller's linear domain on the spatial path (main
// conditions those taps itself).
fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    return textureLoad(inputColor, clamped, 0).rgb;
}`
    ) : (
      /* wgsl */
      `
// Loads a display-resolution texel in the caller's linear/HDR domain.
fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        return tonemapInvert(c) / exposure;
    }
    return c;
}`
    )}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }
    let sp = vec2i(gid.xy);

    //* Cross Neighborhood
    //   b
    // d e f
    //   h
${e ? (
      /* wgsl */
      `    let bIn = rcasLoad(sp + vec2i(0, -1));
    let dIn = rcasLoad(sp + vec2i(-1, 0));
    let eIn = rcasLoad(sp);
    let fIn = rcasLoad(sp + vec2i(1, 0));
    let hIn = rcasLoad(sp + vec2i(0, 1));
    // The limiter below assumes [0,1]. Accumulate history already arrives
    // conditioned; the spatial path's linear/HDR taps get the same invertible
    // tonemap here, so both paths sharpen in one bounded space. A uniform
    // branch, not select(), so the temporal path pays nothing for it.
    var b = bIn;
    var d = dIn;
    var e = eIn;
    var f = fIn;
    var h = hIn;
    if (!hasFlag(FLAG_INPUT_REINHARD)) {
        b = tonemapInvertible(bIn);
        d = tonemapInvertible(dIn);
        e = tonemapInvertible(eIn);
        f = tonemapInvertible(fIn);
        h = tonemapInvertible(hIn);
    }`
    ) : (
      /* wgsl */
      `    let b = rcasLoad(sp + vec2i(0, -1));
    let d = rcasLoad(sp + vec2i(-1, 0));
    let e = rcasLoad(sp);
    let f = rcasLoad(sp + vec2i(1, 0));
    let h = rcasLoad(sp + vec2i(0, 1));`
    )}
${a ? (
      /* wgsl */
      `
    // FSR's inexpensive luma is scaled by two; the scale cancels in ratios.
    let bL = 0.5 * b.r + b.g + 0.5 * b.b;
    let dL = 0.5 * d.r + d.g + 0.5 * d.b;
    let eL = 0.5 * e.r + e.g + 0.5 * e.b;
    let fL = 0.5 * f.r + f.g + 0.5 * f.b;
    let hL = 0.5 * h.r + h.g + 0.5 * h.b;
`
    ) : ""}

    //* Sharpening Lobe
    // Min/max ring per channel bounds how strong the negative lobe may be
    // before the output would exceed local contrast.
    let mn4 = min(min(b, d), min(f, h));
    let mx4 = max(max(b, d), max(f, h));
${a ? (
      /* wgsl */
      `
    let lowerLimiterMultiplier = clamp(
        eL / min(min(bL, dL), min(fL, hL)),
        0.0,
        1.0
    );
`
    ) : ""}
    let hitMin = mn4 / (4.0 * mx4)${a ? " * lowerLimiterMultiplier" : ""};
    let hitMax = (vec3f(1.0) - mx4) / (4.0 * mn4 - 4.0);
    let lobeRGB = max(-hitMin, hitMax);
    // C.sharpness 1 -> 0 attenuation stops (sharpest), 0 -> 2 stops.
    let peak = exp2(-2.0 * (1.0 - C.sharpness));
    var lobe = max(-RCAS_LIMIT, min(max(lobeRGB.r, max(lobeRGB.g, lobeRGB.b)), 0.0)) * peak;

    //* Denoise (FSR1's FSR_RCAS_DENOISE)
    // A lone luma outlier vs its cross-neighborhood, normalized by the local
    // range, reads as noise; attenuate the lobe there (up to 50%) so RCAS
    // doesn't amplify grain from noisy inputs (e.g. reduced-res SSR/GI).
    if (hasFlag(FLAG_RCAS_DENOISE)) {
${a ? (
      /* wgsl */
      `
        let mn = min(min(min(bL, dL), eL), min(fL, hL));
        let mx = max(max(max(bL, dL), eL), max(fL, hL));
        var nz = 0.25 * (bL + dL + fL + hL) - eL;
        nz = clamp(abs(nz) / max(mx - mn, 1.0e-4), 0.0, 1.0);
        lobe *= 1.0 - 0.5 * nz;
`
    ) : (
      /* wgsl */
      `
        let mn = min(min(b.g, d.g), min(f.g, h.g));
        let mx = max(max(b.g, d.g), max(f.g, h.g));
        var nz = 0.25 * (b.g + d.g + f.g + h.g) - e.g;
        nz = clamp(abs(nz) / max(mx - mn, 1.0e-4), 0.0, 1.0);
        lobe *= 1.0 - 0.5 * nz;
`
    )}
    }

    //* Resolve
    let rcpL = 1.0 / (4.0 * lobe + 1.0);
${e ? (
      /* wgsl */
      `
    var pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;
    // Both paths cap the inverted result at the same lobe applied in linear
    // space against the darkest ring tap:
    //   center + 4 * |lobe| * rcpL * (center - ring min).
    // The limiter keeps the result inside the conditioned range, but that
    // range ends at linear infinity: near 1 a conditioned step of 0.008
    // doubles the value. Uncapped, an isolated peak became a ~1000x firefly
    // (issue #32) and a converged 64 plateau corner read 127 at sharpness 1,
    // against 64-67 for linear RCAS (issue #50). With a non-negative ring min
    // the cap is at most center / (1 - 4 * RCAS_LIMIT * peak), linear RCAS's
    // own maximum gain, so it is never looser than the #32 gain cap it
    // replaces. A uniform ring makes it exactly linear RCAS's result for the
    // same lobe, and any brighter ring tap loosens it, so it binds on HDR
    // edges and isolated peaks and leaves ordinary edges bit-exact.
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the accumulate conditioning once on the sharpened result: invert
        // the tonemap, then divide out the baked-in pre-exposure. The ring
        // minimum is inverted once: the inversion is monotone, so the
        // per-channel min of the conditioned taps is at or below every
        // inverted ring tap.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        let eLin = tonemapInvert(e);
        let mnLin = tonemapInvert(max(mn4, vec3f(0.0)));
        let ceiling = eLin - 4.0 * lobe * rcpL * max(eLin - mnLin, vec3f(0.0));
        pix = min(tonemapInvert(max(pix, vec3f(0.0))) / exposure, ceiling / exposure);
    } else {
        // Spatial: invert the tap conditioning once, anchored on the exact
        // linear center: an unsharpened pixel passes through bit-exact, and
        // values beyond tonemapInvert's clamp (linear ~1000) are not flattened
        // to it. This input has no pre-exposure bounding it, so isolated peaks
        // overshoot the conditioned range easily (a lone 0.5 on near-black
        // became 1303 at sharpness 1 in GPU probes). The linear taps are at
        // hand, so the cap needs no inversion.
        let mnIn = max(min(min(bIn, dIn), min(fIn, hIn)), vec3f(0.0));
        let ceiling = max(eIn, vec3f(0.0)) - 4.0 * lobe * rcpL * max(eIn - mnIn, vec3f(0.0));
        pix = clamp(
            eIn + tonemapInvert(max(pix, vec3f(0.0))) - tonemapInvert(e),
            vec3f(0.0),
            ceiling
        );
    }`
    ) : (
      /* wgsl */
      `
    let pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;`
    )}

    textureStore(outputColor, gid.xy, vec4f(pix, textureLoad(alphaSource, sp, 0).a));
}
`
  );
}
function fe(a) {
  const e = z(!0);
  return a === "hoisted" ? e.replace(
    `fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        return tonemapInvert(c) / exposure;
    }
    return c;
}`,
    `fn rcasLoad(p : vec2i, rcpExposure : f32) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        return tonemapInvert(c) * rcpExposure;
    }
    return c;
}`
  ).replace(
    "    let sp = vec2i(gid.xy);",
    `    let sp = vec2i(gid.xy);
    // Undo the pre-exposure the accumulate pass baked in — once, not per tap.
    var rcpExposure = 1.0;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        rcpExposure = 1.0 / max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
    }`
  ).replace(
    /rcasLoad\(sp( \+ vec2i\(-?\d, -?\d\))?\)/g,
    (t) => t.replace(/\)$/, ", rcpExposure)")
  ) : e.replace(
    `fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        return tonemapInvert(c) / exposure;
    }
    return c;
}`,
    `fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    return textureLoad(inputColor, clamped, 0).rgb;
}`
  ).replace(
    `    let pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;

    textureStore(outputColor, gid.xy, vec4f(pix, textureLoad(alphaSource, sp, 0).a));`,
    `    var pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the conditioning once on the sharpened result instead of per tap.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        pix = tonemapInvert(max(pix, vec3f(0.0))) / exposure;
    }

    textureStore(outputColor, gid.xy, vec4f(pix, textureLoad(alphaSource, sp, 0).a));`
  );
}
z(!1);
z(!0);
const st = z(!0, !0);
fe("hoisted");
fe("tonemap-space");
const me = (
  /* wgsl */
  `
@group(0) @binding(1) var sceneDepth : texture_depth_2d;
@group(0) @binding(2) var sceneVelocity : texture_2d<f32>;
@group(0) @binding(3) var dilatedDepth : texture_storage_2d<r32float, write>;
@group(0) @binding(4) var dilatedMotion : texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var<storage, read_write> reconstructedDepth : array<atomic<u32>>;

// Bilinear taps lighter than this neither scatter nor vote (matches the
// reference; the depth clip uses the same floor so the footprints agree).
const DEPTH_TAP_WEIGHT_FLOOR : f32 = 6.1e-4;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let center = vec2i(gid.xy);
    let maxCoord = vec2i(C.renderSize) - 1;

    //* Nearest Depth Search (dilate)
    // With a reversed depth buffer larger values are nearer; otherwise smaller.
    let reversed = hasFlag(FLAG_REVERSED_DEPTH);
    var bestDepth = textureLoad(sceneDepth, center, 0);
    var farthestDepth = bestDepth;
    var bestCoord = center;
    for (var y = -1; y <= 1; y++) {
        for (var x = -1; x <= 1; x++) {
            if (x == 0 && y == 0) { continue; }
            let p = clamp(center + vec2i(x, y), vec2i(0), maxCoord);
            let d = textureLoad(sceneDepth, p, 0);
            // Parenthesize the comparisons: WGSL otherwise parses the
            // '<' ... '>' as a template argument list and fails to compile.
            let nearer = select((d < bestDepth), (d > bestDepth), reversed);
            if (nearer) {
                bestDepth = d;
                bestCoord = p;
            }
            let farther = select((d > farthestDepth), (d < farthestDepth), reversed);
            if (farther) { farthestDepth = d; }
        }
    }

    let curDepth = linearizeDepth(bestDepth);
    // The neighborhood's own depth relief in view units — how much the local
    // surface slopes across one texel ring. Neighbors on a slope scatter into
    // overlapping footprints, so a tap can legitimately read a depth up to
    // this much nearer without being a different surface.
    let localRelief = max(linearizeDepth(farthestDepth) - curDepth, 0.0);
    let uvDelta = textureLoad(sceneVelocity, bestCoord, 0).xy * C.motionScale;
    textureStore(dilatedDepth, gid.xy, vec4f(curDepth, 0.0, 0.0, 0.0));
    textureStore(dilatedMotion, gid.xy, vec4f(uvDelta, localRelief, 0.0));

    //* Scatter — reconstructed previous depth
    // Motion-only previous position: the depth clip gathers the same
    // footprint, so any common offset (the jitter delta) cancels.
    let prevUV = (vec2f(gid.xy) + 0.5) * C.renderSizeInv - uvDelta;
    let samplePosition = prevUV * C.renderSize - 0.5;
    let base = vec2i(floor(samplePosition));
    let fraction = fract(samplePosition);
    let weights = vec4f(
        (1.0 - fraction.x) * (1.0 - fraction.y),
        fraction.x * (1.0 - fraction.y),
        (1.0 - fraction.x) * fraction.y,
        fraction.x * fraction.y
    );
    let offsets = array<vec2i, 4>(vec2i(0, 0), vec2i(1, 0), vec2i(0, 1), vec2i(1, 1));
    let encoded = bitcast<u32>(max(curDepth, 0.0));
    let width = i32(C.renderSize.x);
    for (var index = 0; index < 4; index++) {
        if (weights[index] <= DEPTH_TAP_WEIGHT_FLOOR) { continue; }
        let p = base + offsets[index];
        if (any(p < vec2i(0)) || any(p > maxCoord)) { continue; }
        atomicMin(&reconstructedDepth[u32(p.y * width + p.x)], encoded);
    }
}
`
), at = _(
  v,
  Ue,
  me
);
function T(a, e, t, r = 1) {
  const i = a.split(e).length - 1;
  if (i !== r)
    throw new Error(
      `@pmndrs/upscaler: linear-depth reconstruct expected ${r} × ${JSON.stringify(e)}, found ${i}.`
    );
  return a.split(e).join(t);
}
const ot = (
  /* wgsl */
  `
fn loadViewDepth(p : vec2i) -> f32 {
    let bits = bitcast<u32>(textureLoad(sceneDepth, p, 0).r) & 0x7fffffffu;
    return select(C.depthNearFar.y, bitcast<f32>(bits), (bits != 0u) && (bits < 0x7f800000u));
}
`
);
function nt() {
  let a = T(
    me,
    "@group(0) @binding(1) var sceneDepth : texture_depth_2d;",
    "@group(0) @binding(1) var sceneDepth : texture_2d<f32>;"
  );
  return a = T(a, "textureLoad(sceneDepth, center, 0)", "loadViewDepth(center)"), a = T(a, "textureLoad(sceneDepth, p, 0)", "loadViewDepth(p)"), a = T(
    a,
    `    // With a reversed depth buffer larger values are nearer; otherwise smaller.
    let reversed = hasFlag(FLAG_REVERSED_DEPTH);`,
    `    // Linear view distance: smaller is always nearer (FLAG_REVERSED_DEPTH
    // describes hardware depth and is ignored here).
    let reversed = false;`
  ), a = T(a, "linearizeDepth(bestDepth)", "bestDepth"), a = T(a, "linearizeDepth(farthestDepth)", "farthestDepth"), a;
}
const lt = _(
  v,
  ot,
  nt()
), ct = _(
  v,
  /* wgsl */
  `
@group(0) @binding(1) var dilatedDepth : texture_2d<f32>;
@group(0) @binding(2) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(3) var<storage, read> reconstructedDepth : array<u32>;
@group(0) @binding(4) var maskOutput : texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(5) var<storage, read_write> nextReconstructedDepth : array<u32>;
@group(0) @binding(6) var resetSignal : texture_2d<f32>;

// AMD's separation tolerance (ffx_fsr2_depth_clip.h): the minimum view-depth
// gap that reads as a different surface scales with viewport resolution and
// scene depth, absorbing depth-buffer quantization without a scene-tuned guess.
const DEPTH_SEPARATION_CONSTANT : f32 = 1.37e-5;
const DEPTH_TAP_WEIGHT_FLOOR : f32 = 6.1e-4;
// +inf bits: an empty slot reads as farther than any surface.
const EMPTY_DEPTH : u32 = 0x7f800000u;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let center = vec2i(gid.xy);
    let maxCoord = vec2i(C.renderSize) - 1;
    let width = i32(C.renderSize.x);
    // Ping-pong clear: one texel per slot, so every slot of the buffer the
    // next frame scatters into is emptied without a clear dispatch.
    nextReconstructedDepth[u32(center.y * width + center.x)] = EMPTY_DEPTH;
    // Reset: no history survives this frame, so none of it is the same surface.
    // Applied at the store rather than as an early return, so the signal's
    // fetch overlaps the pass's own loads instead of gating them.
    let reset = hasFlag(FLAG_RESET) || textureLoad(resetSignal, vec2i(0), 0).r > 0.5;

    let curDepth = textureLoad(dilatedDepth, center, 0).r;
    let motion = textureLoad(dilatedMotion, center, 0);
    let uvDelta = motion.xy;
    let localRelief = motion.z;

    let uv = (vec2f(gid.xy) + 0.5) * C.renderSizeInv;
    let prevUV = uv - uvDelta;
    if (any(prevUV < vec2f(0.0)) || any(prevUV > vec2f(1.0))) {
        textureStore(maskOutput, gid.xy, vec4f(1.0, 0.0, 0.0, 1.0));
        return;
    }
    let samplePosition = prevUV * C.renderSize - 0.5;
    let base = vec2i(floor(samplePosition));
    let fraction = fract(samplePosition);
    let offsets = array<vec2i, 4>(vec2i(0, 0), vec2i(1, 0), vec2i(0, 1), vec2i(1, 1));
    let weights = vec4f(
        (1.0 - fraction.x) * (1.0 - fraction.y),
        fraction.x * (1.0 - fraction.y),
        (1.0 - fraction.x) * fraction.y,
        fraction.x * fraction.y
    );
    let halfViewportWidth = length(C.renderSize * 0.5);
    var surfaceConfidence = 0.0;
    var sawValidTap = false;
    for (var index = 0; index < 4; index++) {
        let weight = weights[index];
        if (weight <= DEPTH_TAP_WEIGHT_FLOOR) { continue; }
        let p = clamp(base + offsets[index], vec2i(0), maxCoord);
        // This pixel scattered into its own footprint, so a tap reads its own
        // depth unless something nearer reprojects there too (empty slots
        // only occur at the clamped border and read as +inf).
        let tapDepth = bitcast<f32>(reconstructedDepth[u32(p.y * width + p.x)]);
        let difference = curDepth - tapDepth;
        // A tap at or behind the current surface: nothing in front — full
        // confidence. Taps in front witness an occluder that moved off this
        // point, with confidence falling as the separation exceeds tolerance.
        var tapConfidence = 1.0;
        if (difference > 0.0) {
            // Tolerance: the viewport/depth-scaled quantization term
            // (reference formulation), widened by the neighborhood's own
            // relief so a slope's per-texel depth change is not separation.
            let required = max(
                DEPTH_SEPARATION_CONSTANT * halfViewportWidth * max(curDepth, tapDepth),
                localRelief,
            );
            tapConfidence = clamp(required / max(difference, 1.0e-7), 0.0, 1.0);
        }
        // MAX vote, not a weighted mean: if ANY footprint tap recognizes the
        // current surface it is the same surface; a genuine disocclusion has
        // every tap covered by the occluder that moved away.
        surfaceConfidence = max(surfaceConfidence, tapConfidence);
        sawValidTap = true;
    }
    let disocclusion = select(0.0, clamp(1.0 - surfaceConfidence, 0.0, 1.0), sawValidTap);
    textureStore(maskOutput, gid.xy, vec4f(select(disocclusion, 1.0, reset), 0.0, 0.0, 1.0));
}
`
), ut = _(
  v,
  S,
  /* wgsl */
  `
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var lumaHistoryIn : texture_2d<f32>;
@group(0) @binding(3) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(4) var exposureTex : texture_2d<f32>;
@group(0) @binding(5) var exposurePrevTex : texture_2d<f32>;
@group(0) @binding(6) var lumaHistoryOut : texture_storage_2d<r32float, write>;
@group(0) @binding(7) var shadingChangeOut : texture_storage_2d<r32float, write>;
@group(0) @binding(8) var masks : texture_2d<f32>;
@group(0) @binding(9) var blockMemoryIn : texture_2d<u32>;
@group(0) @binding(10) var blockMemoryOut : texture_storage_2d<rgba32uint, write>;

// Per-thread block state: x = current-luma sum, y = reprojected previous-luma
// sum, z = current-luma² sum, w = previous-luma² sum (each frame's own
// within-block spread, for the block's coefficient of variation).
// Luma is averaged BEFORE taking any ratio: per-texel relative differences are
// asymmetric (the darker side of any jitter/alias residue always yields the
// larger ratio), so their signed mean carries a coherent bias on
// high-frequency content — measured as a 0.07–0.10 still-scene floor.
var<workgroup> tileSums : array<vec4f, 64>;
// 1 where any texel of the thread's 2×2 moved, was disoccluded or reset: the
// block's memory describes other content and restarts.
var<workgroup> tileMoving : array<f32, 64>;
// This frame's reset: the CPU flag or the exposure pass's resolved reset (.a,
// which folds in the app's GPU reset signal), or this pass's own priming.
// Set once at the top of main.
var<private> frameReset : bool;

// The detector's first frame after turning on mid-history (a late compile or
// a runtime toggle — UpscalerCore never restarts history for either): its
// luma history and block memory are stale, so it runs as on a reset — every
// texel compares neutrally (response 0) and every block restarts its memory
// from the current mean — while the rest of the frame keeps its history.
// Local to this pass (like moments.ts's bit): WGSL_CONSTANTS stays unchanged.
const FLAG_SHADING_PRIME : u32 = 4096u;

// Per-scale base noise floors for the relative difference of block means.
// Only the 4×4 and 8×8 scales contribute to the response — this is the
// "coarse mip" of the roadmap item: 2×2 means of a thin feature still swing
// under sub-pixel jitter no matter the floor (measured as per-block speckle on
// grid intersections and silhouettes), while a genuinely changing small
// feature still moves its containing 4×4 mean.
const SHADING_FLOOR_MID : f32 = 0.08;    // 4×4 render-texel means
const SHADING_FLOOR_COARSE : f32 = 0.04; // 8×8
// Adaptive part: jitter/alias flicker of a block mean scales with the block's
// own luma contrast, so the floor grows with its coefficient of variation.
// Flat regions (cv ≈ 0) stay maximally sensitive; a checkerboard block
// (cv ≈ 1) is inherently ambiguous and defers to the variance-clip path. A
// block whose luma sits in a few texels over black (sub-texel wires, issue
// #22) reads cv ≈ √(N/m − 1) for m lit texels of N — its whole mean can come
// and go with the jitter phase, and this term keeps it from firing.
const SHADING_FLOOR_CV : f32 = 0.35;

//* Block memory (NEXT-STEPS §14, measured on Q18).
// 8 means: 4 left a quarter of the Q18 false positives (0.52 % of the frame vs
// 0.12 %), because 4 consecutive jitter phases rarely span a block's full
// alias swing.
const SHADING_MEMORY_SLOTS : u32 = 8u;
// The range is trusted only when this frame's jump from the previous mean is
// at most this × the largest jump between stored means. Alias flicker repeats
// jumps of its own size; a ramp's are small, so a step right after one (Q9
// f180) is not hidden inside the ramp's range (without the gate it lost two
// thirds of its response). At 1.0 a sixth of the false positives come back on
// Q18 (0.75 % vs 0.12 %) — the newest of 8 jumps is the largest one time in 8.
const SHADING_MEMORY_JUMP_GAIN : f32 = 1.5;
// Render-px motion above which a block's stored means describe other content.
const SHADING_MEMORY_STILL_PX : f32 = 0.05;

// Sums this texel's current luma, the previous frame's luma reprojected to the
// same world position (jitter-delta compensated; the compared value is clamped
// into the bilinear footprint's tap range — see below), and both squared.
// Reset/offscreen texels contribute neutrally
// (prev = cur), and disoccluded texels are neutralized toward it — their
// previous luma belongs to another surface, and disocclusion already discards
// that history downstream.
fn lumaPair(
    coord : vec2i,
    currentLuma : f32,
    hostRatio : f32,
    conditioning : f32,
    motion : vec2f,
    disocclusion : f32,
) -> vec4f {
    let currentSq = currentLuma * currentLuma;
    let neutral = vec4f(currentLuma, currentLuma, currentSq, currentSq);
    if (frameReset) { return neutral; }
    let uv = (vec2f(coord) + 0.5) * C.renderSizeInv;
    // Off-screen tested on the motion-only reprojection, as in reconstruct.ts:
    // the jitter shift alone must not push border texels out of detection.
    let motionUv = uv - motion;
    if (any(motionUv < vec2f(0.0)) || any(motionUv > vec2f(1.0))) {
        return neutral;
    }
    // Texel i samples the scene at i + jitter, so the previous frame's
    // equivalent position shifts by the jitter delta.
    let previousUv = motionUv + (C.jitter - C.jitterPrev) * C.renderSizeInv;
    let pos = previousUv * C.renderSize - 0.5;
    let base = floor(pos);
    let maxCoord = vec2i(C.renderSize) - 1;
    let p00 = clamp(vec2i(base), vec2i(0), maxCoord);
    let p11 = clamp(vec2i(base) + 1, vec2i(0), maxCoord);
    let l00 = textureLoad(lumaHistoryIn, p00, 0).r;
    let l10 = textureLoad(lumaHistoryIn, vec2i(p11.x, p00.y), 0).r;
    let l01 = textureLoad(lumaHistoryIn, vec2i(p00.x, p11.y), 0).r;
    let l11 = textureLoad(lumaHistoryIn, p11, 0).r;
    // Last frame never sampled this exact position — only the four texels
    // around it, under a different jitter. An aliased edge between them can
    // land on either side, so no interpolation recovers the true value; the
    // honest prior is the whole tap range. Comparing against the closest value
    // in it reads 0 wherever jitter alone explains the difference, while a
    // genuine change (current outside its neighbours' range) still registers.
    // Interpolating instead left a measured ~0.7% still-scene firing floor on
    // edges and ~2% under SSGI's rotating pattern (example 09); this reads 0%
    // and 0.06%, with light-step detection unchanged.
    let scale = hostRatio * conditioning;
    let tapMin = min(min(l00, l10), min(l01, l11)) * scale;
    let tapMax = max(max(l00, l10), max(l01, l11)) * scale;
    let previousLuma = mix(clamp(currentLuma, tapMin, tapMax), currentLuma, disocclusion);
    // The spread term keeps the interpolated value: it measures last frame's
    // own within-block contrast (issue #22's two-sided floor), which the
    // closest-value prior would collapse toward the current frame.
    let fraction = pos - base;
    let reprojected = mix(mix(l00, l10, fraction.x), mix(l01, l11, fraction.x), fraction.y) * scale;
    let previousSq = mix(reprojected * reprojected, currentSq, disocclusion);
    return vec4f(currentLuma, previousLuma, currentSq, previousSq);
}

// Relative distance of two non-negative values (1 − min/max); 0 for two blacks.
fn relativeDistance(a : f32, b : f32) -> f32 {
    let maximum = max(a, b);
    if (maximum <= 1.0e-8) { return 0.0; }
    return 1.0 - min(a, b) / maximum;
}

// Slot i of a block's memory: 8 f16 means, two per word, slot 0 the newest.
fn memorySlot(words : vec4u, index : u32) -> f32 {
    let pair = unpack2x16float(words[index / 2u]);
    return select(pair.x, pair.y, (index & 1u) == 1u);
}

// How far the block's current mean is from what its memory explains: the
// distance to the stored means' [min, max], or 1 (memory does not apply, the
// previous-frame comparison alone decides) when this frame's jump exceeds
// SHADING_MEMORY_JUMP_GAIN × the largest jump the memory holds. An all-zero
// memory (allocation, or the detector re-enabled) suppresses nothing on its
// first frame, since every jump from 0 is 1 and it holds none; memoryUpdate
// then restarts it rather than keeping its zeros.
fn memoryDistance(words : vec4u, current : f32) -> f32 {
    var lo = 3.0e38;
    var hi = -3.0e38;
    var flicker = 0.0;
    var newer = memorySlot(words, 0u);
    for (var i = 0u; i < SHADING_MEMORY_SLOTS; i++) {
        let value = memorySlot(words, i);
        lo = min(lo, value);
        hi = max(hi, value);
        flicker = max(flicker, relativeDistance(newer, value));
        newer = value;
    }
    if (relativeDistance(current, memorySlot(words, 0u)) > SHADING_MEMORY_JUMP_GAIN * flicker) {
        return 1.0;
    }
    return relativeDistance(current, clamp(current, lo, hi));
}

fn halfBits(value : f32) -> u32 {
    return pack2x16float(vec2f(min(value, 65000.0), 0.0)) & 0xffffu;
}

// Pushes the current mean into slot 0 — a 16-bit funnel shift across the four
// words drops the oldest — or restarts the memory from it. An all-zero memory
// is empty and restarts too: pushed instead, its zeros would stay in the range
// for 8 frames with a stored jump of 1 (m vs 0), so the jump gate never trips
// and any darkening inside [0, m] reads as no change (measured: Q18's light
// step fully hidden 2–4 frames after re-enabling the detector, NEXT-STEPS §14).
// For a genuinely black block a restart to zeros is the same memory.
fn memoryUpdate(words : vec4u, current : f32, restart : bool) -> vec4u {
    let bits = halfBits(current);
    if (restart || all(words == vec4u(0u))) {
        let both = bits | (bits << 16u);
        return vec4u(both, both, both, both);
    }
    return vec4u(
        (words.x << 16u) | bits,
        (words.y << 16u) | (words.x >> 16u),
        (words.z << 16u) | (words.y >> 16u),
        (words.w << 16u) | (words.z >> 16u),
    );
}

// Relative difference of two block means, gated by the scale's base floor
// plus the block's own contrast-scaled flicker allowance. The contrast is the
// within-frame spread of BOTH frames over their joint mean. Measuring it on
// the current frame alone made the gate one-sided: a thin bright feature that
// this jitter phase missed leaves a block with no spread (cv = 0, base floor
// only) against a previous frame that hit it, so the block fired at full
// strength exactly when its content vanished (issue #22, NEXT-STEPS §9 — the
// same artefact was most of the still-scene block speckle on Q1/Q12 and the
// motion false positives on Q4). The between-frame shift is deliberately left
// out of the spread, so a genuine change on a flat surface does not raise its
// own floor. The memory distance can only lower the difference.
fn scaleResponse(sums : vec4f, count : f32, floorBase : f32, memory : f32) -> f32 {
    let maximum = max(sums.x, sums.y);
    if (maximum <= 1.0e-5) { return 0.0; }
    let means = sums.xy / count;
    let variances = max(sums.zw / count - means * means, vec2f(0.0));
    let cv = sqrt(0.5 * (variances.x + variances.y)) / max(0.5 * (means.x + means.y), 1.0e-4);
    let floorValue = floorBase + SHADING_FLOOR_CV * cv;
    let relative = min(1.0 - min(sums.x, sums.y) / maximum, memory);
    return smoothstep(floorValue, floorValue * 3.0, relative);
}

@compute @workgroup_size(8, 8)
fn main(
    @builtin(global_invocation_id) gid : vec3u,
    @builtin(local_invocation_id) lid : vec3u,
    @builtin(local_invocation_index) lidx : u32,
) {
    // Hoisted once per invocation — the source-style candidate reloaded these
    // 1×1 texels inside every reduction tap, which dominated its cost.
    let frameInfo = textureLoad(exposureTex, vec2i(0), 0);
    frameReset = hasFlag(FLAG_RESET) || hasFlag(FLAG_SHADING_PRIME) || frameInfo.a > 0.5;
    let hostPrev = textureLoad(exposurePrevTex, vec2i(0), 0).b;
    let hostRatio = select(1.0, frameInfo.b / hostPrev, hostPrev > 1.0e-4 && frameInfo.b > 1.0e-4);
    let conditioning = max(frameInfo.r, 1.0e-4);
    // Block memory is kept free of both exposures, so it survives their changes.
    let memoryScale = 1.0 / (conditioning * select(1.0, frameInfo.b, frameInfo.b > 1.0e-4));

    //* Fine Sums + Luma History (2×2 render block per thread)
    let origin = vec2i(gid.xy) * 2;
    let maxCoord = vec2i(C.renderSize) - 1;
    var sums0 = vec4f(0.0);
    var moving = select(0.0, 1.0, frameReset);
    for (var y = 0; y < 2; y++) {
        for (var x = 0; x < 2; x++) {
            let coord = clamp(origin + vec2i(x, y), vec2i(0), maxCoord);
            // History stays in the caller's host domain; host + conditioning
            // are applied to both sides of the comparison only.
            let hostLuma = luma(textureLoad(inputColor, coord, 0).rgb);
            textureStore(lumaHistoryOut, origin + vec2i(x, y), vec4f(hostLuma, 0.0, 0.0, 0.0));
            let motion = textureLoad(dilatedMotion, coord, 0).xy;
            let disocclusion = clamp(textureLoad(masks, coord, 0).r, 0.0, 1.0);
            let still = length(motion * C.renderSize) < SHADING_MEMORY_STILL_PX && disocclusion < 0.5;
            moving = max(moving, select(1.0, 0.0, still));
            sums0 += lumaPair(coord, hostLuma * conditioning, hostRatio, conditioning, motion, disocclusion);
        }
    }
    tileSums[lidx] = sums0;
    tileMoving[lidx] = moving;
    workgroupBarrier();

    // Grid guards sit AFTER the barrier: every invocation must reach it
    // (uniform control flow), and out-of-range texture writes above are no-ops.
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let outputSize = vec2u(textureDimensions(shadingChangeOut));
    if (any(gid.xy >= outputSize)) { return; }

    //* Coarse Sums (workgroup-local: 4×4 render per mid, 8×8 per coarse)
    let base1 = (lid.xy / 2u) * 2u;
    var sums1 = vec4f(0.0);
    var moving1 = 0.0;
    for (var y = 0u; y < 2u; y++) {
        for (var x = 0u; x < 2u; x++) {
            let index = (base1.y + y) * 8u + base1.x + x;
            sums1 += tileSums[index];
            moving1 = max(moving1, tileMoving[index]);
        }
    }

    let base2 = (lid.xy / 4u) * 4u;
    var sums2 = vec4f(0.0);
    var moving2 = 0.0;
    for (var y = 0u; y < 4u; y++) {
        for (var x = 0u; x < 4u; x++) {
            let index = (base2.y + y) * 8u + base2.x + x;
            sums2 += tileSums[index];
            moving2 = max(moving2, tileMoving[index]);
        }
    }

    //* Block Memory — every thread reads its blocks; one thread per block
    //* (the block's top-left) advances them. Ping-ponged, so no read races a write.
    let midRows = i32(ceil(C.renderSize.y / 4.0));
    let midCoord = vec2i(gid.xy / 2u);
    let coarseCoord = vec2i(gid.xy / 4u) + vec2i(0, midRows);
    let midWords = textureLoad(blockMemoryIn, midCoord, 0);
    let coarseWords = textureLoad(blockMemoryIn, coarseCoord, 0);
    let midMean = sums1.x / 16.0 * memoryScale;
    let coarseMean = sums2.x / 64.0 * memoryScale;
    let midMemory = select(memoryDistance(midWords, midMean), 1.0, moving1 > 0.5);
    let coarseMemory = select(memoryDistance(coarseWords, coarseMean), 1.0, moving2 > 0.5);
    if (all((lid.xy & vec2u(1u)) == vec2u(0u))) {
        textureStore(blockMemoryOut, midCoord, memoryUpdate(midWords, midMean, moving1 > 0.5));
    }
    if (all((lid.xy & vec2u(3u)) == vec2u(0u))) {
        textureStore(blockMemoryOut, coarseCoord, memoryUpdate(coarseWords, coarseMean, moving2 > 0.5));
    }

    //* Resolve — strongest floor-gated mean-ratio across the coarse scales.
    let response = max(
        scaleResponse(sums1, 16.0, SHADING_FLOOR_MID, midMemory),
        scaleResponse(sums2, 64.0, SHADING_FLOOR_COARSE, coarseMemory),
    );
    textureStore(shadingChangeOut, vec2i(gid.xy), vec4f(response, 0.0, 0.0, 1.0));
}
`
);
function ht(a) {
  return (e) => {
    const t = a.createTexture({
      label: e.label,
      size: { width: e.width, height: e.height },
      format: e.format,
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.COPY_SRC
    });
    return { gpu: t, handle: t, destroy: () => t.destroy() };
  };
}
const dt = /* @__PURE__ */ new Map();
function pt(a) {
  if (a.perspective !== void 0) return a.perspective;
  if (a.projection) return a.projection[15] === 0;
  throw new Error("@pmndrs/upscaler: FrameCamera needs `perspective` or a `projection` matrix.");
}
const ft = /* @__PURE__ */ new Set([
  "r16float",
  "r32float",
  "rg16float",
  "rg32float",
  "rgba16float",
  "rgba32float"
]);
function mt(a, e) {
  const t = a.startsWith("depth");
  return e === "linear" ? ft.has(a) ? null : `@pmndrs/upscaler: depthMode 'linear' expects a float color texture holding view distance in .r (r32float recommended), got '${a}'` + (t ? " — a hardware depth texture needs depthMode 'hardware'." : ".") : a !== "r32float" && a !== "r16float" ? null : `@pmndrs/upscaler: the depth input is '${a}', not a depth texture — linear view depth needs depthMode: 'linear' (device depth in a float texture is not supported).`;
}
const gt = 1 << 19;
function _t(a, e) {
  return a * e <= gt;
}
function ne(a) {
  const e = a.limits;
  return e.maxComputeInvocationsPerWorkgroup >= 256 && e.maxComputeWorkgroupSizeX >= 256 && e.maxBindGroups >= 2;
}
function xt(a, e) {
  return { primeShading: e.shading && !a.shading };
}
class St {
  constructor(e) {
    //* Public State
    /** Runtime tuning knobs — mutate freely between frames. */
    s(this, "settings");
    //* Internals
    s(this, "_device");
    s(this, "_allocate");
    s(this, "_motionScale");
    s(this, "_rcasShader");
    s(this, "_spatialRcasShader");
    s(this, "_shadingChangeShader");
    s(this, "_depthClipShader");
    s(this, "_exposureShader");
    s(this, "_exposureMetering");
    s(this, "_accumulateShader");
    s(this, "_crossFrameReconstruct");
    // One constants buffer per frame stage. `queue.writeBuffer` lands before
    // anything encoded this frame executes, so a single shared buffer would
    // hand the guides stage the upscale stage's constants whenever both sit
    // in one command encoder (docs/engine-contract.md → Submission).
    s(this, "_constantsEarly");
    s(this, "_constantsLate");
    // Null while GPU timing is off: nothing is allocated, nothing attached.
    s(this, "_timer", null);
    s(this, "_gpuTiming");
    s(this, "_linearSampler");
    s(this, "_blitPass");
    s(this, "_easuPass");
    s(this, "_rcasPass");
    s(this, "_spatialRcasPass");
    s(this, "_reconstructPass");
    s(this, "_reconstructLinearPass");
    s(this, "_depthClipPass");
    // Bench-only `camera` identity state (unused in production).
    s(this, "_reprojectBuffer", null);
    s(this, "_reprojectData");
    s(this, "_accumulatePass");
    s(this, "_exposurePass");
    // Every-texel metering (renders ≤ EVERY_TEXEL_MAX_TEXELS, NEXT-STEPS §17).
    // Optional like the shading detector: compiled async only once the size
    // gate wants it, never part of isReady, and frames meter with the taps
    // until it is ready. Any failure falls back to the taps for good.
    s(this, "_everyTexelExposure", null);
    s(this, "_everyTexelRequest", null);
    s(this, "_everyTexelPreparation", null);
    s(this, "_everyTexelFailed", !1);
    // This frame's metering, frozen at dispatch start (split frames agree).
    s(this, "_everyTexelActive", !1);
    s(this, "_generateReactivePass");
    s(this, "_shadingChangePass");
    s(this, "_debugPass");
    s(this, "_path", "temporal");
    s(this, "_depthMode", "hardware");
    s(this, "_displayWidth", 0);
    s(this, "_displayHeight", 0);
    s(this, "_renderWidth", 0);
    s(this, "_renderHeight", 0);
    s(this, "_ratio", 1);
    s(this, "_jitter");
    s(this, "_jitterEnabled", !0);
    // Stable objects behind the public jitter getters (no per-read allocation).
    s(this, "_jitterOut", { x: 0, y: 0 });
    s(this, "_jitterPreviousOut", { x: 0, y: 0 });
    // True from a beginFrame() that advanced the sequence until that frame's
    // first dispatch. A frame that begins and never dispatches (an on-demand
    // app redrawing only overlays composited after the upscaler, issue #92)
    // is un-advanced by the next beginFrame(), so `jitterPrevious` stays the
    // phase the history was rendered with and the cycle has no gaps.
    s(this, "_frameUndispatched", !1);
    s(this, "_frameIndex", 0);
    s(this, "_pendingReset", !0);
    s(this, "_warnedMsaa", !1);
    s(this, "_historyIndex", 0);
    s(this, "_depthIndex", 0);
    s(this, "_initialized", !1);
    s(this, "_generation", 0);
    s(this, "_deviceLost", !1);
    s(this, "_passes", /* @__PURE__ */ new Map());
    s(this, "_requests", /* @__PURE__ */ new Map());
    s(this, "_failures", /* @__PURE__ */ new Map());
    s(this, "_effectiveSettings");
    // The detector's luma history and block memory are current: the last
    // encoded late stage ran it. Set at encode time, not when a frame is staged,
    // so a call that throws before encoding can't skip the next frame's prime.
    s(this, "_shadingEncoded", !1);
    s(this, "_debugActive", !1);
    // GPU-side working set (owned raw textures + the engine-visible output)
    s(this, "_output", null);
    s(this, "_outputGPU", null);
    s(this, "_history", null);
    // Luminance-stability lock state (r = lock lifetime, g = locked luma,
    // b = shading-change age, a = resolved alpha), ping-ponged with history.
    s(this, "_locks", null);
    s(this, "_dilatedDepth", null);
    // Reconstructed previous depth (u32 = f32 bits), ping-ponged: one is
    // scattered into while the depth clip empties the other for next frame.
    s(this, "_reconstructedDepth", null);
    s(this, "_scatterIndex", 0);
    // This frame's GPU reset signal (DispatchInputs.resetTexture), set by the
    // guides stage so a split frame's late stage sees it too.
    s(this, "_frameResetSignal", null);
    s(this, "_dilatedMotion", null);
    s(this, "_masks", null);
    s(this, "_easuOutput", null);
    // Auto-exposure state: 1×1 exposure value (r = exposure, g = avg luma,
    // b = host pre-exposure), ping-ponged so eye-adaptation can ease from last
    // frame's value.
    s(this, "_exposure", null);
    // 1×1 zero texture bound in place of a reactive mask when the caller
    // doesn't supply one (WebGPU zero-inits it, so reactivity reads 0).
    s(this, "_reactiveDummy", null);
    // Render-res target the auto-generated reactive mask is written into when
    // the caller passes an opaque-only color to diff against the final color.
    s(this, "_reactiveGenerated", null);
    // Production shading-change detector state.
    s(this, "_shadingLumaHistory", null);
    s(this, "_shadingSignal", null);
    // Per-block memory of past means (shadingChange.ts), ping-ponged with
    // history. Stale once a temporal frame ran without the detector: it is
    // zeroed before the detector next runs. The shader reads an all-zero
    // memory as empty: it suppresses nothing and restarts from the current mean.
    s(this, "_shadingBlockMemory", null);
    s(this, "_shadingMemoryStale", !1);
    // This frame is the detector's first after turning on: it seeds its luma
    // history + block memory and publishes no response (FLAG_SHADING_PRIME).
    s(this, "_shadingPrime", !1);
    s(this, "_holdOptionalPass");
    //* Published Guides (contract: docs/temporal-guides.md)
    // The production working set is allocated through the texture allocator
    // so the guides bundle is consumable by the engine (TSL texture() nodes,
    // raw bind groups); the raw fields above keep holding the GPU handles the
    // encode paths bind.
    s(this, "_guideTex", {
      dilatedMotion: null,
      dilatedDepth: null,
      masks: null,
      reactiveGenerated: null,
      shadingSignal: null,
      exposure: null,
      locks: null,
      history: null
    });
    s(this, "_guides", null);
    // Ping-pong halves most recently written, so the guides getters resolve
    // "current" vs "previous" correctly both mid-frame (between the split
    // dispatches) and after the frame-end index flips.
    s(this, "_latestDepthWrite", 0);
    s(this, "_latestHistoryWrite", 0);
    // A split frame is in flight: dispatchGuides() ran, dispatchUpscale()
    // hasn't. Guards against double-encoding the guides stage.
    s(this, "_guidesPending", !1);
    this._device = e.device, this._allocate = e.allocateTexture ?? ht(e.device), this._motionScale = e.motionScale ?? [0.5, -0.5], this.settings = e.settings ?? {
      sharpness: 0.8,
      rcasDenoise: !1,
      maxAccumulation: 24,
      exposure: 1,
      autoExposure: !0,
      lockThinFeatures: !0,
      detectShadingChanges: !0,
      debugView: L.None
    }, this._effectiveSettings = { ...this.settings }, this._gpuTiming = e.gpuTiming ?? !1, this._rcasShader = e._rcasShader ?? st, this._spatialRcasShader = e._spatialRcasShader ?? null, this._shadingChangeShader = e._shadingChangeShader ?? null, this._depthClipShader = e._depthClipShader ?? null, this._exposureShader = e._exposureShader ?? null, this._exposureMetering = e._exposureMetering ?? null, this._accumulateShader = e._accumulateShader ?? null, this._crossFrameReconstruct = e._crossFrameReconstruct ?? null, this._reprojectData = e._reprojectData ?? null, this._holdOptionalPass = e._holdOptionalPass ?? null;
  }
  /** Baseline device capability only; does not compile or allocate anything. */
  static isSupported(e) {
    const t = e.limits;
    return t.maxBindGroups >= 1 && t.maxBindingsPerBindGroup >= 13 && t.maxSampledTexturesPerShaderStage >= 9 && t.maxStorageTexturesPerShaderStage >= 3 && t.maxStorageBuffersPerShaderStage >= 2 && t.maxUniformBuffersPerShaderStage >= 1 && t.maxSamplersPerShaderStage >= 1 && t.maxUniformBufferBindingSize >= A.SIZE && t.maxComputeWorkgroupSizeX >= 8 && t.maxComputeWorkgroupSizeY >= 8 && t.maxComputeInvocationsPerWorkgroup >= 64 && t.maxComputeWorkgroupStorageSize >= 1280;
  }
  /**
   * Compiles the configured path's pipelines (and the enabled optional
   * ones); also retries failed requests. Await before the first dispatch.
   * Configuring queues this too, but only an explicit call retries.
   */
  prepare() {
    this._ensureResources();
    const e = this._deviceLost ? Promise.reject(new Error("@pmndrs/upscaler: GPU device lost.")) : this._queuePreparation(!0);
    return e.catch(() => {
    }), e;
  }
  /** Mandatory passes are ready; newly requested optional passes may still be preparing. */
  get isReady() {
    return this._initialized && !this._deviceLost && this._mandatoryPasses().every((e) => this._passes.has(e));
  }
  /** The debug view actually used by the most recent frame (None while preparing). */
  get activeDebugView() {
    return this._effectiveSettings.debugView;
  }
  _ensureResources() {
    var r;
    if (this._initialized) return;
    const e = this._device;
    this._deviceLost = !1;
    const t = this._generation;
    e.lost.then(() => {
      t === this._generation && (this._deviceLost = !0);
    }), this._constantsEarly = new A(e, "upscale-constants-early"), this._constantsLate = new A(e, "upscale-constants-late"), this._gpuTiming && (this._timer = new U(e)), this._linearSampler = e.createSampler({
      label: "upscale-linear-clamp",
      magFilter: "linear",
      minFilter: "linear",
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge"
    }), (r = this._crossFrameReconstruct) != null && r.cameraCompensated && (this._reprojectBuffer = e.createBuffer({
      label: "upscale-reproject",
      size: 32,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    })), this._jitter = new we(this._ratio), this._initialized = !0;
  }
  _mandatoryPasses() {
    if (this._path === "bilinear") return ["blit"];
    if (this._path === "spatial") return ["easu", "spatialRcas", "blit"];
    const e = this._depthMode === "linear" ? "reconstructLinear" : "reconstruct", t = this._crossFrameReconstruct ? [e] : [e, "depthClip"];
    return this._path === "guides" ? t : [...t, "accumulate", "exposure", "generateReactive", "rcas", "blit"];
  }
  // Whether this configuration meters every texel: the temporal path on a
  // device with 256-invocation workgroups, not failed before, and the render
  // within the size gate (or a bench `_exposureMetering` forcing it).
  _everyTexelWanted() {
    return this._path !== "temporal" || this._everyTexelFailed || this._exposureMetering === "taps" || !ne(this._device) ? !1 : this._exposureMetering !== null || _t(this._renderWidth, this._renderHeight);
  }
  // Compiles (once) and sizes the every-texel metering when wanted. Never
  // rejects: a failure warns once and leaves the taps for this instance.
  _prepareEveryTexel() {
    var c;
    if (this._exposureMetering !== null && this._exposureMetering !== "taps" && !ne(this._device) && this._everyTexelFail(new Error("the device lacks 256-invocation workgroups")), !this._everyTexelWanted()) return Promise.resolve();
    const t = this._generation;
    if (!this._everyTexelRequest) {
      const u = this._exposureMetering ?? "every-texel";
      this._everyTexelRequest = W.create(
        this._device,
        u.startsWith("every-quad") ? "quad" : "texel",
        !u.endsWith("-no-deadband")
      ).then((h) => t !== this._generation ? null : this._everyTexelExposure = h);
    }
    const r = this._renderWidth, i = this._renderHeight, n = `${r}x${i}`;
    if (((c = this._everyTexelPreparation) == null ? void 0 : c.key) === n) return this._everyTexelPreparation.promise;
    const o = this._everyTexelRequest.then((u) => u == null ? void 0 : u.resize(r, i)).catch((u) => {
      t === this._generation && this._everyTexelFail(u);
    });
    return this._everyTexelPreparation = { key: n, promise: o }, o;
  }
  _everyTexelFail(e) {
    var t;
    this._everyTexelFailed || (this._everyTexelFailed = !0, (t = this._everyTexelExposure) == null || t.dispose(), this._everyTexelExposure = null, console.warn("@pmndrs/upscaler: every-texel exposure metering is unavailable; metering with the 1024 taps for this instance.", e));
  }
  _requestPass(e, t) {
    var h;
    if (this._passes.has(e)) return Promise.resolve();
    if (this._failures.has(e)) {
      if (!t) return Promise.reject(this._failures.get(e));
      this._failures.delete(e), this._requests.delete(e);
    }
    const r = this._requests.get(e);
    if (r) return r;
    const i = {
      blit: ["blit", et],
      easu: ["easu", rt],
      rcas: ["rcas", this._rcasShader],
      spatialRcas: ["rcas", this._spatialRcasShader ?? this._rcasShader],
      reconstruct: ["reconstruct", ((h = this._crossFrameReconstruct) == null ? void 0 : h.shader) ?? at],
      reconstructLinear: ["reconstruct-linear", lt],
      depthClip: ["depth-clip", this._depthClipShader ?? ct],
      accumulate: ["accumulate", this._accumulateShader ?? Ze],
      exposure: ["exposure", this._exposureShader ?? Fe],
      generateReactive: ["gen-reactive", it],
      shadingChange: ["shading-change", this._shadingChangeShader ?? ut],
      debug: ["debug", tt]
    }, [n, o] = i[e], c = this._generation, u = B.create(this._device, n, o).then((l) => {
      if (c !== this._generation || this._deviceLost)
        throw new Error("@pmndrs/upscaler: preparation cancelled by disposal or device loss.");
      switch (this._passes.set(e, l), e) {
        case "blit":
          this._blitPass = l;
          break;
        case "easu":
          this._easuPass = l;
          break;
        case "rcas":
          this._rcasPass = l;
          break;
        case "spatialRcas":
          this._spatialRcasPass = l;
          break;
        case "reconstruct":
          this._reconstructPass = l;
          break;
        case "reconstructLinear":
          this._reconstructLinearPass = l;
          break;
        case "depthClip":
          this._depthClipPass = l;
          break;
        case "accumulate":
          this._accumulatePass = l;
          break;
        case "exposure":
          this._exposurePass = l;
          break;
        case "generateReactive":
          this._generateReactivePass = l;
          break;
        case "shadingChange":
          this._shadingChangePass = l;
          break;
        case "debug":
          this._debugPass = l;
          break;
      }
    }).catch((l) => {
      throw c === this._generation && !this._failures.has(e) && (this._failures.set(e, l), console.error("@pmndrs/upscaler: failed to prepare " + n, l)), l;
    });
    return this._requests.set(e, u), u;
  }
  _queuePreparation(e) {
    const t = this._mandatoryPasses();
    return this._path === "temporal" && (this.settings.detectShadingChanges && t.push("shadingChange"), this.settings.debugView !== L.None && t.push("debug")), Promise.all([
      ...t.filter((r) => !this._passes.has(r)).map((r) => this._requestPass(r, e)),
      this._prepareEveryTexel()
    ]).then(() => {
    });
  }
  _startDispatch() {
    var o;
    if (!this.isReady)
      throw ye(this, "Upscaler", this._deviceLost ? "device-lost" : "preparing");
    this._queuePreparation(!1).catch(() => {
    });
    const e = (c) => {
      var u;
      return ((u = this._holdOptionalPass) == null ? void 0 : u.call(this, c)) === !0;
    }, t = this._path === "temporal" && this.settings.detectShadingChanges && this._passes.has("shadingChange") && !e("shadingChange"), r = this._path === "temporal" && this.settings.debugView !== L.None && this._passes.has("debug") && !e("debug"), i = this._everyTexelWanted() && ((o = this._everyTexelExposure) == null ? void 0 : o.ready) === !0 && !e("everyTexel"), n = xt(
      { shading: this._shadingEncoded, debug: this._debugActive, everyTexel: this._everyTexelActive },
      { shading: t }
    );
    this._shadingPrime = n.primeShading, this._debugActive = r, this._everyTexelActive = i, this._effectiveSettings = {
      ...this.settings,
      detectShadingChanges: t,
      debugView: r ? this.settings.debugView : L.None
    };
  }
  /**
   * (Re)configures resolutions and the active pipeline. Allocates the
   * working texture set — call on startup, resize, or mode change.
   * @param config - Display size, quality mode/ratio, and pipeline path
   */
  configure(e) {
    var r;
    this._ensureResources(), (r = this._timer) == null || r.reset(), this._path = e.path ?? "temporal";
    const t = e.depthMode ?? "hardware";
    if (t !== "hardware" && t !== "linear")
      throw new Error(`@pmndrs/upscaler: unknown depthMode '${String(t)}' (expected 'hardware' or 'linear').`);
    if (t === "linear" && this._crossFrameReconstruct)
      throw new Error("@pmndrs/upscaler: the bench cross-frame reconstruct identities read hardware depth only.");
    if (this._depthMode = t, this._jitterEnabled = e.jitter ?? !0, this._displayWidth = Math.max(1, Math.floor(e.displayWidth)), this._displayHeight = Math.max(1, Math.floor(e.displayHeight)), e.renderWidth && e.renderHeight)
      this._renderWidth = Math.max(1, Math.floor(e.renderWidth)), this._renderHeight = Math.max(1, Math.floor(e.renderHeight)), this._ratio = this._displayWidth / this._renderWidth;
    else {
      this._ratio = e.customUpscaleRatio ?? Qe(e.qualityMode ?? y.Quality);
      const i = Je(this._displayWidth, this._displayHeight, this._ratio);
      this._renderWidth = i.width, this._renderHeight = i.height;
    }
    this._jitter.setRatio(this._ratio), this._allocateTextures(), this.resetHistory(), this._queuePreparation(!1).catch(() => {
    });
  }
  //* Accessors
  /** Render (input) resolution in pixels. */
  get renderWidth() {
    return this._renderWidth;
  }
  get renderHeight() {
    return this._renderHeight;
  }
  /** Display (output) resolution in pixels. */
  get displayWidth() {
    return this._displayWidth;
  }
  get displayHeight() {
    return this._displayHeight;
  }
  /** Current upscale ratio (display / render). */
  get upscaleRatio() {
    return this._ratio;
  }
  /** Number of jitter phases at the current ratio. */
  get jitterPhaseCount() {
    return this._jitter.phaseCount;
  }
  /**
   * This frame's sub-pixel jitter, in render pixels (`[-0.5, 0.5]` per axis).
   * x right, y down: the sample for render texel `(i, j)` sits at
   * `(i + 0.5 + x, j + 0.5 + y)` in the unjittered image's pixels, so a UV
   * offset is `(x / renderWidth, y / renderHeight)` and an NDC offset is
   * `(2x / renderWidth, −2y / renderHeight)`. It is the offset the input
   * must be rendered with and the value the shaders reconcile history
   * against. `(0, 0)` when jitter is disabled or the path isn't `temporal`.
   * Valid from `beginFrame()` until the next one. The object is reused across
   * reads; copy it to keep a value.
   */
  get jitter() {
    return this._readJitter(this._jitterOut, !1);
  }
  /**
   * The previous frame's jitter, same convention as {@link jitter}: the
   * offset reprojection compensates against. On the first frame after a
   * reset history is discarded, so nothing uses it there. A frame that
   * began but never dispatched doesn't count: the next `beginFrame()`
   * reuses its phase.
   */
  get jitterPrevious() {
    return this._readJitter(this._jitterPreviousOut, !0);
  }
  /**
   * Index of this frame's {@link jitter} in
   * `generateJitterSequence(jitterPhaseCount)`, `0 … jitterPhaseCount − 1`.
   * `beginFrame()` advances before applying, so the first frame after
   * `configure()` or `resetHistory()` is phase 1, and phase 0 ends the cycle.
   * `0` when jitter is disabled or the path isn't `temporal`.
   */
  get jitterPhase() {
    return this._jittering ? this._jitter.phaseIndex : 0;
  }
  get _jittering() {
    return this._initialized && this._path === "temporal" && this._jitterEnabled;
  }
  _readJitter(e, t) {
    if (!this._jittering)
      return e.x = 0, e.y = 0, e;
    const [r, i] = t ? this._jitter.previous : this._jitter.current;
    return e.x = r, e.y = i, e;
  }
  /**
   * The upscaled result as the allocator's handle — sample it on a
   * fullscreen quad or feed it into later post-processing. Values remain in
   * the caller's linear/HDR domain; presentation is the caller's
   * responsibility. Re-read after `configure()`: it reallocates.
   */
  get output() {
    if (!this._output)
      throw this._path === "guides" ? new Error(
        "@pmndrs/upscaler: the 'guides' path produces no upscaled output — consume the guides bundle instead (upscaler.guides)."
      ) : new Error("@pmndrs/upscaler: configure() must run before outputTexture is used.");
    return this._output.handle;
  }
  /**
   * The published temporal-guides bundle (dilated motion/depth,
   * disocclusion, and the late data products) as allocator handles.
   * Available on the `temporal` and `guides` paths after `configure()`.
   * See {@link TemporalGuides} for each product's contract, and
   * docs/temporal-guides.md for the frame stages and consumer rules.
   */
  get guides() {
    if (!this._guides)
      throw new Error(
        "@pmndrs/upscaler: guides are only available on the temporal or guides paths, after configure()."
      );
    return this._guides;
  }
  /**
   * True while a split frame is in flight — {@link dispatchGuides} has run
   * this frame and {@link dispatchUpscale} hasn't yet. Lets a driver decide
   * between finishing the split frame and the monolithic {@link dispatch}.
   */
  get guidesPending() {
    return this._guidesPending;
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
    return ((e = this._timer) == null ? void 0 : e.timings) ?? dt;
  }
  /**
   * Whether per-pass GPU timing is collected. Off by default: nothing in the
   * pipeline reads the timings, they exist for profiling. Each timed frame
   * attaches timestamp writes to every pass, resolves the queries and maps a
   * readback buffer; a timer holds 8 query sets and 16 buffers. Turning it
   * off frees all of that and empties {@link gpuTimings}; turning it on
   * allocates on the spot (or at `prepare()`), and timings start a frame or so
   * later.
   */
  get gpuTiming() {
    return this._gpuTiming;
  }
  set gpuTiming(e) {
    var t;
    e !== this._gpuTiming && (this._gpuTiming = e, this._initialized && (e ? this._timer = new U(this._device) : ((t = this._timer) == null || t.dispose(), this._timer = null)));
  }
  /** Drops all temporal history on the next dispatch (camera cut etc.). */
  resetHistory() {
    this._pendingReset = !0, this._jitter.reset(), this._frameUndispatched = !1;
  }
  //* Frame Lifecycle
  /**
   * Starts a frame: advances the jitter sequence. Offset this frame's
   * projection by the returned jitter (see {@link jitter} for the
   * convention), and keep motion vectors jitter-free. No-op on non-temporal
   * paths, or when jitter is disabled (see the `jitter` config flag — the
   * temporal path still reprojects and accumulates, it just doesn't add the
   * sub-pixel offset).
   *
   * A frame counts once it dispatches ({@link dispatch}, {@link encode},
   * {@link dispatchGuides} or {@link encodeGuides}). If the previous
   * `beginFrame()` never reached one — a held frame that redraws only what
   * is composited after the upscaler — this call reuses that frame's phase
   * instead of advancing past it, so held frames leave {@link jitterPhase},
   * {@link jitterPrevious} and the frame-end bookkeeping as if they had
   * never begun (docs/engine-contract.md#held-frames).
   * @returns This frame's jitter (the {@link jitter} object), or `null` when
   * there is nothing to apply
   */
  beginFrame() {
    return this._jittering ? (this._frameUndispatched && this._jitter.retreat(), this._jitter.advance(), this._frameUndispatched = !0, this.jitter) : null;
  }
  /**
   * Encodes and submits the upscaling passes for this frame. Call after
   * the scene has been rendered into the input textures.
   * @param inputs - Scene color (+ depth/velocity for the temporal path) and frame info
   * @param camera - This frame's camera facts (near/far, projection type, depth convention)
   */
  dispatch(e, t) {
    var i, n, o;
    this._stageFrame(e, t);
    const r = this._device.createCommandEncoder({ label: "upscale" });
    (i = this._timer) == null || i.beginFrame(this._frameIndex), this._encodeFrame(r, e), (n = this._timer) == null || n.resolve(r), this._device.queue.submit([r.finish()]), (o = this._timer) == null || o.readback(), this._endFrame();
  }
  /**
   * {@link dispatch} into the caller's encoder, for hosts that batch their
   * own work into one submit. Never submits. Submit before the next
   * frame's `encode*()`/`dispatch*()` call: the constants are written on
   * the queue at encode time. Not GPU-timed.
   * @param encoder - The host's command encoder, outside any pass
   * @param inputs - As {@link dispatch}
   * @param camera - As {@link dispatch}
   */
  encode(e, t, r) {
    this._stageFrame(t, r), this._encodeFrame(e, t), this._endFrame();
  }
  _stageFrame(e, t) {
    if (this._startDispatch(), this._path === "guides")
      throw new Error(
        "@pmndrs/upscaler: the 'guides' path has no upscale — drive it with dispatchGuides()."
      );
    if (this._guidesPending)
      throw new Error(
        "@pmndrs/upscaler: a split frame is in flight — finish it with dispatchUpscale() instead of dispatch()."
      );
    if (!this._output || !this._outputGPU)
      throw new Error("@pmndrs/upscaler: configure() must run before dispatch().");
    this._frameUndispatched = !1, this._path === "temporal" && this._writeConstants(this._constantsEarly, e, t), this._writeConstants(this._constantsLate, e, t);
  }
  _encodeFrame(e, t) {
    const r = t.color;
    switch (this._checkMsaa(r, "color"), this._path) {
      case "bilinear":
        this._encodeBlit(
          e,
          r.createView(),
          this._exposure[0].createView(),
          r.createView()
        );
        break;
      case "spatial":
        this._encodeSpatial(e, r);
        break;
      case "temporal":
        this._encodeTemporal(e, r, t);
        break;
    }
  }
  _endFrame() {
    this._frameIndex++, this._pendingReset = !1, this._frameResetSignal = null, this._path === "temporal" && (this._historyIndex = 1 - this._historyIndex, this._depthIndex = 1 - this._depthIndex);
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
   * @param camera - This frame's camera facts
   */
  dispatchGuides(e, t) {
    var i, n, o;
    this._stageGuides(e, t);
    const r = this._device.createCommandEncoder({ label: "upscale-guides" });
    (i = this._timer) == null || i.beginFrame(this._frameIndex), this._encodeGuides(r, e), (n = this._timer) == null || n.resolve(r), this._device.queue.submit([r.finish()]), (o = this._timer) == null || o.readback(this._path === "guides"), this._endGuides();
  }
  /**
   * {@link dispatchGuides} into the caller's encoder. Never submits. The
   * same encoder may take {@link encodeUpscale} before its one submit: each
   * stage reads its own constants buffer. Not GPU-timed.
   * @param encoder - The host's command encoder, outside any pass
   * @param inputs - As {@link dispatchGuides}
   * @param camera - As {@link dispatchGuides}
   */
  encodeGuides(e, t, r) {
    this._stageGuides(t, r), this._encodeGuides(e, t), this._endGuides();
  }
  _stageGuides(e, t) {
    if (this._startDispatch(), this._path !== "temporal" && this._path !== "guides")
      throw new Error(
        `@pmndrs/upscaler: dispatchGuides() requires the temporal or guides path (got '${this._path}').`
      );
    if (!this._dilatedMotion)
      throw new Error("@pmndrs/upscaler: configure() must run before dispatchGuides().");
    if (this._guidesPending)
      throw new Error(
        "@pmndrs/upscaler: dispatchGuides() already ran this frame — finish with dispatchUpscale()."
      );
    this._frameUndispatched = !1, this._writeConstants(this._constantsEarly, e, t);
  }
  _endGuides() {
    this._path === "guides" ? (this._frameIndex++, this._pendingReset = !1, this._frameResetSignal = null, this._depthIndex = 1 - this._depthIndex) : this._guidesPending = !0;
  }
  /**
   * Finishes a split frame: encodes and submits everything after the
   * geometry stage (reactive, exposure, shading change, accumulate, and
   * the RCAS/output pass). Requires {@link dispatchGuides} earlier in the
   * same frame; equivalent to {@link dispatch} apart from the split.
   * @param inputs - Scene color (+ optional reactive/exposure inputs)
   * @param camera - The camera facts passed to {@link dispatchGuides}
   */
  dispatchUpscale(e, t) {
    var i, n, o;
    this._stageUpscale(e, t);
    const r = this._device.createCommandEncoder({ label: "upscale-late" });
    (i = this._timer) == null || i.beginFrame(this._frameIndex), this._checkMsaa(e.color, "color"), this._encodeLate(r, e.color, e), (n = this._timer) == null || n.resolve(r), this._device.queue.submit([r.finish()]), (o = this._timer) == null || o.readback(), this._endUpscale();
  }
  /**
   * {@link dispatchUpscale} into the caller's encoder. Never submits.
   * Not GPU-timed.
   * @param encoder - The host's command encoder, outside any pass
   * @param inputs - As {@link dispatchUpscale}
   * @param camera - As {@link dispatchUpscale}
   */
  encodeUpscale(e, t, r) {
    this._stageUpscale(t, r), this._checkMsaa(t.color, "color"), this._encodeLate(e, t.color, t), this._endUpscale();
  }
  _stageUpscale(e, t) {
    if (!this.isReady) throw new Error("@pmndrs/upscaler: await init() (or prepare()) before dispatchUpscale().");
    if (this._path !== "temporal")
      throw new Error(
        `@pmndrs/upscaler: dispatchUpscale() requires the temporal path (got '${this._path}').`
      );
    if (!this._guidesPending)
      throw new Error(
        "@pmndrs/upscaler: call dispatchGuides() first (or use the all-in-one dispatch())."
      );
    if (!this._output || !this._outputGPU)
      throw new Error("@pmndrs/upscaler: configure() must run before dispatchUpscale().");
    this._writeConstants(this._constantsLate, e, t);
  }
  _endUpscale() {
    this._guidesPending = !1, this._frameIndex++, this._pendingReset = !1, this._frameResetSignal = null, this._historyIndex = 1 - this._historyIndex, this._depthIndex = 1 - this._depthIndex;
  }
  /** Releases every GPU resource the core allocated (never the device). */
  dispose() {
    var e, t, r, i, n;
    this._generation++, this._passes.clear(), this._requests.clear(), this._failures.clear(), this._shadingEncoded = !1, this._debugActive = !1, this._destroyTextures(), (e = this._constantsEarly) == null || e.dispose(), (t = this._constantsLate) == null || t.dispose(), (r = this._reprojectBuffer) == null || r.destroy(), (i = this._everyTexelExposure) == null || i.dispose(), this._everyTexelExposure = null, this._everyTexelRequest = null, this._everyTexelPreparation = null, this._everyTexelActive = !1, (n = this._timer) == null || n.dispose(), this._timer = null, this._initialized = !1;
  }
  //* Pass Encoding
  // `alpha` names the texture whose .a carries the caller's alpha. It is the
  // color input itself everywhere except the temporal path, where the input's
  // .a is the accumulation age and the resolved alpha lives in the locks
  // buffer (see accumulate.ts).
  _encodeBlit(e, t, r, i) {
    var c;
    const n = this._blitPass.createBindGroup([
      { buffer: this._constantsLate.buffer },
      t,
      this._linearSampler,
      r,
      this._outputView(),
      i
    ]), o = e.beginComputePass({
      label: "upscale-blit",
      timestampWrites: (c = this._timer) == null ? void 0 : c.passDescriptor("blit")
    });
    this._blitPass.dispatch(o, n, this._displayWidth, this._displayHeight), o.end();
  }
  _encodeSpatial(e, t) {
    var o;
    const r = this._easuPass.createBindGroup([
      { buffer: this._constantsLate.buffer },
      t.createView(),
      this._easuOutput.createView()
    ]), i = e.beginComputePass({
      label: "upscale-easu",
      timestampWrites: (o = this._timer) == null ? void 0 : o.passDescriptor("easu")
    });
    this._easuPass.dispatch(i, r, this._displayWidth, this._displayHeight), i.end();
    const n = this._exposure[0].createView();
    this._effectiveSettings.sharpness > 0 ? this._encodeRcas(
      e,
      this._easuOutput.createView(),
      n,
      this._easuOutput.createView()
    ) : this._encodeBlit(
      e,
      this._easuOutput.createView(),
      n,
      this._easuOutput.createView()
    );
  }
  _encodeTemporal(e, t, r) {
    if (!r.depth || !r.velocity)
      throw new Error("@pmndrs/upscaler: the temporal path requires depth and velocity inputs.");
    this._encodeGuides(e, {
      depth: r.depth,
      velocity: r.velocity,
      resetTexture: r.resetTexture
    }), this._encodeLate(e, t, r);
  }
  // Early stage — reconstruct (dilate + previous-depth scatter) then depth
  // clip. Produces the signal-agnostic geometry guides: dilated depth/motion,
  // disocclusion.
  _encodeGuides(e, t) {
    var G, P;
    const r = t.depth, i = t.velocity;
    this._checkMsaa(r, "depth"), this._checkMsaa(i, "velocity");
    const n = mt(r.format, this._depthMode);
    if (n) throw new Error(n);
    const o = r.createView(
      r.format.includes("stencil") ? { aspect: "depth-only" } : void 0
    ), c = this._dilatedDepth[this._depthIndex], u = this._dilatedDepth[1 - this._depthIndex];
    this._latestDepthWrite = this._depthIndex, this._frameResetSignal = t.resetTexture ?? null;
    const h = this._renderWidth, l = this._renderHeight;
    if (this._crossFrameReconstruct) {
      this._encodeCrossFrameReconstruct(e, o, i, u, c);
      return;
    }
    this._scatterIndex = 1 - this._scatterIndex;
    const p = this._reconstructedDepth[this._scatterIndex], d = this._reconstructedDepth[1 - this._scatterIndex], m = this._depthMode === "linear" ? this._reconstructLinearPass : this._reconstructPass, f = m.createBindGroup([
      { buffer: this._constantsEarly.buffer },
      o,
      i.createView(),
      c.createView(),
      this._dilatedMotion.createView(),
      { buffer: p }
    ]), x = e.beginComputePass({
      label: "upscale-reconstruct",
      timestampWrites: (G = this._timer) == null ? void 0 : G.passDescriptor("reconstruct")
    });
    m.dispatch(x, f, h, l), x.end();
    const D = this._depthClipPass.createBindGroup([
      { buffer: this._constantsEarly.buffer },
      c.createView(),
      this._dilatedMotion.createView(),
      { buffer: p },
      this._masks.createView(),
      { buffer: d },
      (this._frameResetSignal ?? this._reactiveDummy).createView()
    ]), C = e.beginComputePass({
      label: "upscale-depth-clip",
      timestampWrites: (P = this._timer) == null ? void 0 : P.passDescriptor("depthClip")
    });
    this._depthClipPass.dispatch(C, D, h, l), C.end();
  }
  // Bench-only single-pass reconstruct identities (`cross-frame`, `camera`):
  // dilate + depth clip fused, against last frame's dilated depth.
  _encodeCrossFrameReconstruct(e, t, r, i, n) {
    var h;
    const o = [
      { buffer: this._constantsEarly.buffer },
      t,
      r.createView(),
      i.createView(),
      n.createView(),
      this._dilatedMotion.createView(),
      this._masks.createView()
    ];
    this._reprojectBuffer && (this._writeReproject(), o.push({ buffer: this._reprojectBuffer }));
    const c = this._reconstructPass.createBindGroup(o), u = e.beginComputePass({
      label: "upscale-reconstruct",
      timestampWrites: (h = this._timer) == null ? void 0 : h.passDescriptor("reconstruct")
    });
    this._reconstructPass.dispatch(u, c, this._renderWidth, this._renderHeight), u.end();
  }
  // Stages the `camera` variant's side uniform (computed by the adapter,
  // which owns the camera matrices). Runs once per frame: the guides stage
  // is encoded exactly once.
  _writeReproject() {
    this._device.queue.writeBuffer(this._reprojectBuffer, 0, this._reprojectData());
  }
  // Late stage — everything that needs the final beauty color: reactive,
  // exposure, shading change, accumulate, and the output pass.
  _encodeLate(e, t, r) {
    var j, q, X, Y, K, $;
    const i = this._dilatedDepth[this._depthIndex], n = this._history[this._historyIndex];
    this._latestHistoryWrite = 1 - this._historyIndex;
    const o = this._history[1 - this._historyIndex], c = this._locks[this._historyIndex], u = this._locks[1 - this._historyIndex], h = this._exposure[this._historyIndex], l = this._exposure[1 - this._historyIndex];
    let p;
    if (r.reactiveOpaqueColor) {
      let g = this._reactiveDummy.createView();
      if (r.reactive) {
        const R = r.reactive;
        if (R === this._reactiveGenerated)
          throw new Error(
            "@pmndrs/upscaler: `reactive` must not be the generated mask itself (guides.reactive) while `reactiveOpaqueColor` is set — the generator writes that texture. Pass one of the two, not both."
          );
        g = R.createView();
      }
      const E = r.reactiveOpaqueColor, H = this._generateReactivePass.createBindGroup([
        { buffer: this._constantsLate.buffer },
        E.createView(),
        t.createView(),
        this._reactiveGenerated.createView(),
        g
      ]), O = e.beginComputePass({
        label: "upscale-gen-reactive",
        timestampWrites: (j = this._timer) == null ? void 0 : j.passDescriptor("genReactive")
      });
      this._generateReactivePass.dispatch(
        O,
        H,
        this._renderWidth,
        this._renderHeight
      ), O.end(), p = this._reactiveGenerated.createView();
    } else r.reactive ? p = r.reactive.createView() : p = this._reactiveDummy.createView();
    const d = r.exposureTexture ? r.exposureTexture.createView() : this._reactiveDummy.createView(), m = r.preExposureTexture ? r.preExposureTexture.createView() : this._reactiveDummy.createView(), f = (r.resetTexture ?? this._frameResetSignal ?? this._reactiveDummy).createView(), x = e.beginComputePass({
      label: "upscale-exposure",
      timestampWrites: (q = this._timer) == null ? void 0 : q.passDescriptor("exposure")
    });
    if (this._effectiveSettings.autoExposure && !r.exposureTexture && this._everyTexelActive && ((X = this._everyTexelExposure) != null && X.ready))
      this._everyTexelExposure.encodePass(x, {
        constants: this._constantsLate.buffer,
        color: t.createView(),
        sampler: this._linearSampler,
        previous: h.createView(),
        next: l.createView(),
        external: d,
        host: m,
        reset: f
      });
    else {
      const g = this._exposurePass.createBindGroup([
        { buffer: this._constantsLate.buffer },
        t.createView(),
        this._linearSampler,
        h.createView(),
        l.createView(),
        d,
        m,
        f
      ]);
      this._exposurePass.dispatch(x, g, 8, 8);
    }
    x.end();
    let C = this._reactiveDummy.createView();
    if (!this._effectiveSettings.detectShadingChanges)
      this._shadingMemoryStale = !0, this._shadingEncoded = !1;
    else {
      const g = this._shadingBlockMemory[this._historyIndex];
      this._shadingMemoryStale && (this._shadingMemoryStale = !1, this._device.queue.writeTexture(
        { texture: g },
        new Uint8Array(g.width * g.height * 16),
        { bytesPerRow: g.width * 16 },
        { width: g.width, height: g.height }
      ));
      const E = this._shadingLumaHistory[this._historyIndex], H = this._shadingLumaHistory[1 - this._historyIndex], O = this._shadingChangePass.createBindGroup([
        { buffer: this._constantsLate.buffer },
        t.createView(),
        E.createView(),
        this._dilatedMotion.createView(),
        l.createView(),
        h.createView(),
        H.createView(),
        this._shadingSignal.createView(),
        this._masks.createView(),
        g.createView(),
        this._shadingBlockMemory[1 - this._historyIndex].createView()
      ]), R = e.beginComputePass({
        label: "upscale-shading-change",
        timestampWrites: (Y = this._timer) == null ? void 0 : Y.passDescriptor("shadingChange")
      });
      this._shadingChangePass.dispatch(
        R,
        O,
        Math.max(1, Math.ceil(this._renderWidth / 2)),
        Math.max(1, Math.ceil(this._renderHeight / 2))
      ), R.end(), C = this._shadingSignal.createView(), this._shadingEncoded = !0;
    }
    const G = this._accumulatePass.createBindGroup([
      { buffer: this._constantsLate.buffer },
      t.createView(),
      this._dilatedMotion.createView(),
      this._masks.createView(),
      n.createView(),
      this._linearSampler,
      o.createView(),
      c.createView(),
      u.createView(),
      l.createView(),
      p,
      h.createView(),
      C
    ]), P = e.beginComputePass({
      label: "upscale-accumulate",
      timestampWrites: (K = this._timer) == null ? void 0 : K.passDescriptor("accumulate")
    });
    if (this._accumulatePass.dispatch(
      P,
      G,
      this._displayWidth,
      this._displayHeight
    ), P.end(), this._effectiveSettings.debugView !== L.None) {
      const g = this._debugPass.createBindGroup([
        { buffer: this._constantsLate.buffer },
        this._dilatedMotion.createView(),
        this._masks.createView(),
        i.createView(),
        o.createView(),
        u.createView(),
        l.createView(),
        t.createView(),
        p,
        this._outputView()
      ]), E = e.beginComputePass({
        label: "upscale-debug",
        timestampWrites: ($ = this._timer) == null ? void 0 : $.passDescriptor("output")
      });
      this._debugPass.dispatch(
        E,
        g,
        this._displayWidth,
        this._displayHeight
      ), E.end();
    } else this._effectiveSettings.sharpness > 0 ? this._encodeRcas(
      e,
      o.createView(),
      l.createView(),
      u.createView()
    ) : this._encodeBlit(
      e,
      o.createView(),
      l.createView(),
      u.createView()
    );
  }
  // See _encodeBlit for what `alpha` is bound to on each path.
  _encodeRcas(e, t, r, i) {
    var u;
    const n = this._path === "spatial" ? this._spatialRcasPass : this._rcasPass, o = n.createBindGroup([
      { buffer: this._constantsLate.buffer },
      t,
      r,
      this._outputView(),
      i
    ]), c = e.beginComputePass({
      label: "upscale-rcas",
      timestampWrites: (u = this._timer) == null ? void 0 : u.passDescriptor("rcas")
    });
    n.dispatch(c, o, this._displayWidth, this._displayHeight), c.end();
  }
  // FSR is itself the anti-aliaser (the temporal path is a TAA-class
  // resolver — that's what Native AA mode is), so it wants an aliased,
  // single-sample, jittered render. A multisampled input can't even bind to
  // the compute passes as a texture_2d, and would waste the MSAA cost. Warn
  // once (cheap: one property read) rather than let bind-group creation fail
  // with an opaque validation error.
  _checkMsaa(e, t) {
    this._warnedMsaa || e.sampleCount <= 1 || (this._warnedMsaa = !0, console.warn(
      `@pmndrs/upscaler: the ${t} input is multisampled (sampleCount=${e.sampleCount}). FSR does its own anti-aliasing — feed it an aliased, single-sample, jittered render with MSAA disabled. Multisampled inputs are not supported.`
    ));
  }
  // Storage bindings must view exactly one mip level — pin it explicitly
  // rather than trusting the texture to be single-mip.
  _outputView() {
    return this._outputGPU.createView({ baseMipLevel: 0, mipLevelCount: 1 });
  }
  //* Constants Staging
  _baseFlags(e) {
    let t = 0;
    return this._pendingReset && (t |= re), e.reversedDepth && (t |= Le), t;
  }
  // Stages and uploads one stage's constants. Accepts either dispatch shape —
  // the guides stage has no color, and every field this reads is shared
  // between the two input types.
  _writeConstants(e, t, r) {
    e.setRenderSize(this._renderWidth, this._renderHeight), e.setDisplaySize(this._displayWidth, this._displayHeight);
    const i = this.jitter, n = this.jitterPrevious;
    e.setJitter(i.x, i.y, n.x, n.y), e.setMotionScale(this._motionScale[0], this._motionScale[1]), e.setDepthNearFar(r.near, r.far), e.setSharpness(Math.min(1, Math.max(0, this._effectiveSettings.sharpness))), e.setMaxAccumulation(Math.max(1, this._effectiveSettings.maxAccumulation)), e.setExposure(this._effectiveSettings.exposure), e.setDeltaTime(t.deltaTime ?? 1 / 60), e.setFrameIndex(this._frameIndex), e.setDebugMode(this._effectiveSettings.debugView);
    let o = this._baseFlags(r);
    t.reset && (this._pendingReset = !0, o |= re), pt(r) && (o |= Ce), this._path === "temporal" && (o |= Pe), this._effectiveSettings.lockThinFeatures && (o |= Re), this._effectiveSettings.autoExposure && (o |= Ae), this._shadingPrime ? o |= Ge : this._effectiveSettings.detectShadingChanges && (o |= ke), (t.reactive || t.reactiveOpaqueColor) && (o |= Ie), t.exposureTexture && (o |= De), this._effectiveSettings.rcasDenoise && (o |= Me), e.setFlags(o), e.upload();
  }
  //* Texture Allocation
  _createTexture(e, t, r, i, n = 0) {
    return this._device.createTexture({
      label: `upscale-${e}`,
      size: { width: t, height: r },
      format: i,
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING | n
    });
  }
  // Allocates a published texture through the engine's allocator: the
  // handle is what consumers sample, the raw GPUTexture is what our passes
  // bind — one allocation.
  _createSharedTexture(e, t, r, i) {
    return this._allocate({ label: `upscale-${e}`, width: t, height: r, format: i });
  }
  _allocateTextures() {
    this._destroyTextures();
    const e = this._renderWidth, t = this._renderHeight, r = this._displayWidth, i = this._displayHeight, n = this._path === "guides";
    if (!n) {
      this._output = this._createSharedTexture("output", r, i, "rgba16float"), this._outputGPU = this._output.gpu;
      const o = this._createSharedTexture("exposure-0", 1, 1, "rgba16float"), c = this._createSharedTexture("exposure-1", 1, 1, "rgba16float");
      this._guideTex.exposure = [o, c], this._exposure = [o.gpu, c.gpu];
    }
    if (this._reactiveDummy = this._device.createTexture({
      label: "upscale-reactive-dummy",
      size: { width: 1, height: 1 },
      format: "r8unorm",
      usage: GPUTextureUsage.TEXTURE_BINDING
    }), this._path === "spatial" && (this._easuOutput = this._createTexture("easu-output", r, i, "rgba16float")), this._path === "temporal" || n) {
      const o = this._createSharedTexture("dilated-depth-0", e, t, "r32float"), c = this._createSharedTexture("dilated-depth-1", e, t, "r32float");
      this._guideTex.dilatedDepth = [o, c], this._dilatedDepth = [o.gpu, c.gpu];
      const u = this._createSharedTexture("dilated-motion", e, t, "rgba16float");
      this._guideTex.dilatedMotion = u, this._dilatedMotion = u.gpu;
      const h = this._createSharedTexture(
        "masks",
        e,
        t,
        "rgba8unorm"
      );
      if (this._guideTex.masks = h, this._masks = h.gpu, !this._crossFrameReconstruct) {
        const l = (p) => {
          const d = this._device.createBuffer({
            label: `upscale-reconstructed-depth-${p}`,
            size: e * t * 4,
            usage: GPUBufferUsage.STORAGE,
            mappedAtCreation: !0
          });
          return new Uint32Array(d.getMappedRange()).fill(2139095040), d.unmap(), d;
        };
        this._reconstructedDepth = [l(0), l(1)];
      }
      this._latestDepthWrite = this._depthIndex;
    }
    if (this._path === "temporal") {
      const o = this._createSharedTexture("history-0", r, i, "rgba16float"), c = this._createSharedTexture("history-1", r, i, "rgba16float");
      this._guideTex.history = [o, c], this._history = [o.gpu, c.gpu];
      const u = this._createSharedTexture("locks-0", r, i, "rgba16float"), h = this._createSharedTexture("locks-1", r, i, "rgba16float");
      this._guideTex.locks = [u, h], this._locks = [u.gpu, h.gpu];
      const l = this._createSharedTexture("reactive-gen", e, t, "rgba8unorm");
      this._guideTex.reactiveGenerated = l, this._reactiveGenerated = l.gpu, this._latestHistoryWrite = this._historyIndex, this._shadingLumaHistory = [
        this._createTexture("shading-luma-0", e, t, "r32float"),
        this._createTexture("shading-luma-1", e, t, "r32float")
      ];
      const p = this._createSharedTexture(
        "shading-signal",
        Math.max(1, Math.ceil(e / 2)),
        Math.max(1, Math.ceil(t / 2)),
        "r32float"
      );
      this._guideTex.shadingSignal = p, this._shadingSignal = p.gpu;
      const d = Math.max(1, Math.ceil(e / 4)), m = Math.max(1, Math.ceil(t / 4) + Math.ceil(t / 8));
      this._shadingBlockMemory = [
        // COPY_DST: zeroed by queue.writeTexture when it goes stale.
        this._createTexture("shading-memory-0", d, m, "rgba32uint", GPUTextureUsage.COPY_DST),
        this._createTexture("shading-memory-1", d, m, "rgba32uint", GPUTextureUsage.COPY_DST)
      ], this._shadingMemoryStale = !1;
    }
    this._guides = this._path === "temporal" || n ? this._buildGuides() : null;
  }
  // The bundle resolves through getters so ping-ponged products always point
  // at the most recently written half — consumers re-read per frame.
  _buildGuides() {
    const e = this;
    return {
      get dilatedMotion() {
        return e._guideTex.dilatedMotion.handle;
      },
      get dilatedDepth() {
        return e._guideTex.dilatedDepth[e._latestDepthWrite].handle;
      },
      get previousDepth() {
        return e._guideTex.dilatedDepth[1 - e._latestDepthWrite].handle;
      },
      get disocclusion() {
        return e._guideTex.masks.handle;
      },
      get reactive() {
        var t;
        return ((t = e._guideTex.reactiveGenerated) == null ? void 0 : t.handle) ?? null;
      },
      get shadingChange() {
        var t;
        return ((t = e._guideTex.shadingSignal) == null ? void 0 : t.handle) ?? null;
      },
      get exposure() {
        var t;
        return ((t = e._guideTex.exposure) == null ? void 0 : t[e._latestHistoryWrite].handle) ?? null;
      },
      get lockStatus() {
        var t;
        return ((t = e._guideTex.locks) == null ? void 0 : t[e._latestHistoryWrite].handle) ?? null;
      },
      get history() {
        var t;
        return ((t = e._guideTex.history) == null ? void 0 : t[e._latestHistoryWrite].handle) ?? null;
      }
    };
  }
  _destroyTextures() {
    var t, r, i, n, o, c, u, h, l, p, d, m;
    (t = this._output) == null || t.destroy(), this._output = null, this._outputGPU = null, (r = this._easuOutput) == null || r.destroy(), this._easuOutput = null;
    const e = this._guideTex;
    (i = e.dilatedMotion) == null || i.destroy(), (n = e.masks) == null || n.destroy(), (o = e.reactiveGenerated) == null || o.destroy(), (c = e.shadingSignal) == null || c.destroy(), (u = e.dilatedDepth) == null || u.forEach((f) => f.destroy()), (h = e.exposure) == null || h.forEach((f) => f.destroy()), (l = e.locks) == null || l.forEach((f) => f.destroy()), (p = e.history) == null || p.forEach((f) => f.destroy()), this._guideTex = {
      dilatedMotion: null,
      dilatedDepth: null,
      masks: null,
      reactiveGenerated: null,
      shadingSignal: null,
      exposure: null,
      locks: null,
      history: null
    }, this._guides = null, this._guidesPending = !1, this._history = null, this._locks = null, this._dilatedDepth = null, (d = this._reconstructedDepth) == null || d.forEach((f) => f.destroy()), this._reconstructedDepth = null, this._dilatedMotion = null, this._masks = null, this._exposure = null, this._reactiveGenerated = null, this._shadingSignal = null, (m = this._reactiveDummy) == null || m.destroy(), this._reactiveDummy = null, this._shadingLumaHistory && (this._shadingLumaHistory.forEach((f) => f.destroy()), this._shadingLumaHistory = null), this._shadingBlockMemory && (this._shadingBlockMemory.forEach((f) => f.destroy()), this._shadingBlockMemory = null);
  }
}
export {
  B as C,
  L as D,
  yt as F,
  we as J,
  $e as Q,
  St as U,
  S as W,
  y as a,
  be as b,
  ht as c,
  ee as d,
  Qe as e,
  Je as f,
  Z as g,
  Q as h,
  _ as i,
  v as j,
  A as k,
  wt as l,
  ye as n
};
