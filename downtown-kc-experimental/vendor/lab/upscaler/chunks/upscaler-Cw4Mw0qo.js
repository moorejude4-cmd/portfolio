var c = Object.defineProperty;
var h = (i, e, t) => e in i ? c(i, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : i[e] = t;
var r = (i, e, t) => h(i, typeof e != "symbol" ? e + "" : e, t);
import { i as l, W as u, j as _, c as d, C as m, k as p, F as g, n as f } from "./upscaler-DnH0vPgF.js";
const v = l(
  _,
  u,
  /* wgsl */
  `
@group(0) @binding(1) var sourceTexture : texture_2d<f32>;
@group(0) @binding(2) var momentsOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(3) var coarseOut : texture_storage_2d<rgba16float, write>;

// Declared here, not in the shared constants chunk: only this standalone pass
// reads it, and touching WGSL_CONSTANTS re-fingerprints every shader.
const FLAG_MOMENTS_YCOCG : u32 = 2048u;

// Per-thread (scalar, scalar²), shared for the workgroup-local reduction.
var<workgroup> tileMoments : array<vec2f, 64>;

fn scalarOf(c : vec3f) -> f32 {
    return select(luma(c), (c.r + 2.0 * c.g + c.b) * 0.25, hasFlag(FLAG_MOMENTS_YCOCG));
}

@compute @workgroup_size(8, 8)
fn main(
    @builtin(global_invocation_id) gid : vec3u,
    @builtin(local_invocation_id) lid : vec3u,
    @builtin(local_invocation_index) lidx : u32,
) {
    let maxCoord = vec2i(C.renderSize) - 1;
    let coord = clamp(vec2i(gid.xy), vec2i(0), maxCoord);
    let s = scalarOf(textureLoad(sourceTexture, coord, 0).rgb);
    let m = vec2f(s, s * s);
    // Out-of-range stores are no-ops, so writing before the guard is safe.
    textureStore(momentsOut, vec2i(gid.xy), vec4f(m, 0.0, 0.0));
    tileMoments[lidx] = m;
    workgroupBarrier();

    // Grid guards sit AFTER the barrier: every invocation must reach it
    // (uniform control flow).
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }

    //* Coarse Level — 4×4 block means, one writer thread per block.
    if ((lid.x % 4u) != 0u || (lid.y % 4u) != 0u) { return; }
    var sum = vec2f(0.0);
    for (var y = 0u; y < 4u; y++) {
        for (var x = 0u; x < 4u; x++) {
            sum += tileMoments[(lid.y + y) * 8u + lid.x + x];
        }
    }
    let coarseCoord = vec2i(gid.xy) / 4;
    if (any(coarseCoord >= vec2i(textureDimensions(coarseOut)))) { return; }
    textureStore(coarseOut, coarseCoord, vec4f(sum / 16.0, 0.0, 0.0));
}
`
);
class M {
  constructor(e) {
    r(this, "_device");
    r(this, "_allocate");
    r(this, "_constants", null);
    r(this, "_pass", null);
    r(this, "_preparing", null);
    r(this, "_generation", 0);
    r(this, "_lost", !1);
    r(this, "_space", "linear");
    r(this, "_width", 0);
    r(this, "_height", 0);
    r(this, "_moments", null);
    r(this, "_coarse", null);
    this._device = e.device, this._allocate = e.allocateTexture ?? d(e.device);
  }
  /** Compile asynchronously. Configure first, then await before dispatch. */
  prepare() {
    if (this._lost) {
      const s = Promise.reject(new Error("@pmndrs/upscaler: MomentsPass GPU device lost."));
      return s.catch(() => {
      }), s;
    }
    if (this._pass && !this._lost) return Promise.resolve();
    if (this._preparing) return this._preparing;
    this._ensureConstants();
    const e = this._device, t = this._generation;
    return this._preparing = m.create(e, "moments", v).then((s) => {
      if (t !== this._generation || this._lost) throw new Error("MomentsPass preparation cancelled.");
      this._pass = s;
    }).catch((s) => {
      throw t === this._generation && (this._preparing = null, console.error("@pmndrs/upscaler: MomentsPass shader preparation failed.", s)), s;
    }), e.lost.then(() => {
      t === this._generation && (this._lost = !0);
    }), this._preparing.catch(() => {
    }), this._preparing;
  }
  /** Mandatory pipeline readiness. */
  get isReady() {
    return this._pass !== null && !this._lost;
  }
  _ensureConstants() {
    return this._constants ?? (this._constants = new p(this._device)), this._constants;
  }
  /**
   * (Re)configures size and scalar space and allocates the output
   * textures. The space is a runtime flag, so one pipeline serves both.
   * @param config - Source size and scalar space
   */
  configure(e) {
    const t = this._ensureConstants();
    this._space = e.space ?? "linear", this._width = Math.max(1, Math.floor(e.width)), this._height = Math.max(1, Math.floor(e.height)), t.setRenderSize(this._width, this._height), t.setFlags(this._space === "ycocg" ? g : 0), t.upload(), this._destroyOutputs();
    const s = (o, a, n) => this._allocate({ label: `upscale-${o}`, width: a, height: n, format: "rgba16float" });
    this._moments = s("moments", this._width, this._height), this._coarse = s(
      "moments-coarse",
      Math.max(1, Math.ceil(this._width / 4)),
      Math.max(1, Math.ceil(this._height / 4))
    );
  }
  /** Per-pixel moments at source size (rgba16float; rg = E[x], E[x²]). */
  get moments() {
    if (!this._moments) throw new Error("@pmndrs/upscaler: MomentsPass.configure() first.");
    return this._moments.handle;
  }
  /** 4×4 block-mean moments at ceil(source/4) (rgba16float; rg). */
  get coarseMoments() {
    if (!this._coarse) throw new Error("@pmndrs/upscaler: MomentsPass.configure() first.");
    return this._coarse.handle;
  }
  /**
   * Encodes and submits the pass for this frame's source.
   * @param inputs - The texture to compute moments over (loaded per-texel,
   *   never filtered — any float format works)
   */
  dispatch(e) {
    if (!this.isReady) throw f(this, "MomentsPass", this._lost ? "device-lost" : "preparing");
    if (!this._pass || !this._moments || !this._coarse)
      throw new Error("@pmndrs/upscaler: MomentsPass.configure() must run before dispatch().");
    const t = this._pass.createBindGroup([
      { buffer: this._constants.buffer },
      e.source.createView(),
      this._moments.gpu.createView({ baseMipLevel: 0, mipLevelCount: 1 }),
      this._coarse.gpu.createView({ baseMipLevel: 0, mipLevelCount: 1 })
    ]), s = this._device.createCommandEncoder({ label: "upscale-moments" }), o = s.beginComputePass({ label: "upscale-moments" });
    this._pass.dispatch(o, t, this._width, this._height), o.end(), this._device.queue.submit([s.finish()]);
  }
  _destroyOutputs() {
    var e, t;
    (e = this._moments) == null || e.destroy(), this._moments = null, (t = this._coarse) == null || t.destroy(), this._coarse = null;
  }
  /** Releases the output textures and GPU resources (never the device). */
  dispose() {
    var e;
    this._generation++, this._preparing = null, this._lost = !1, this._destroyOutputs(), (e = this._constants) == null || e.dispose(), this._constants = null, this._pass = null;
  }
}
export {
  M
};
