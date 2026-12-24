var ye = Object.defineProperty;
var Te = (s, e, t) => e in s ? ye(s, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : s[e] = t;
var d = (s, e, t) => Te(s, typeof e != "symbol" ? e + "" : e, t);
import { bool as ke, mat3 as wt, vec3 as C, float as x, modelWorldMatrix as Kt, vec4 as $, modelViewMatrix as Rt, getCurrentStack as Lt, textureLoad as _, uniform as H, If as Q, mix as lt, vec2 as St, uintBitsToFloat as Ae, uint as v, floatBitsToUint as Pe, int as L, varying as it, positionGeometry as xt, setCurrentStack as Ht, stack as Ce, Fn as X, cameraProjectionMatrix as Re, Discard as At, materialAlphaTest as Me, screenUV as Be, storage as j, instanceIndex as V, attribute as Ve, ivec2 as Nt, colorSpaceToWorking as Ee, atomicStore as It, atomicLoad as Pt, atomicAdd as Qt, Loop as zt } from "../../three.tsl.js";
import * as b from "../../three.webgpu.js";
import { w as Ue } from "./logging-BfPdd7NJ.js";
function De(s, e, t, n) {
  const o = new b.DataTexture(s, e, t, b.RGBAFormat, n);
  return o.needsUpdate = !0, o;
}
function Ms(s, e, t, n, o) {
  e.set(n, t * 4);
}
function Bs(s, e) {
  return e;
}
function re(s) {
  return s.toVar();
}
class Ie {
  constructor() {
    d(this, "unscoped", /* @__PURE__ */ new Map());
    d(this, "scoped", /* @__PURE__ */ new WeakMap());
  }
  get(e, t) {
    const n = Lt();
    let o = n === null ? this.unscoped : this.scoped.get(n);
    o || (o = /* @__PURE__ */ new Map(), this.scoped.set(n, o));
    let a = o.get(e);
    return a || (a = n === null ? t() : re(t()), o.set(e, a)), a;
  }
}
function ze(s, e, t) {
  if (s.length === 0)
    return {
      color: t.color,
      offset: null,
      scaleSquared: null,
      rotation: null,
      visible: null,
      isotropicCovarianceMix: null,
      isotropicVarianceScale: null,
      isotropicScreenRadiusPx: null
    };
  const n = e, o = {
    color: t.color,
    offset: C(0, 0, 0),
    scale: x(1),
    rotation: wt(C(1, 0, 0), C(0, 1, 0), C(0, 0, 1)),
    visible: ke(!0)
  }, a = { offset: !1, scale: !1, rotation: !1, visible: !1 };
  let r = null, i = null, u = null;
  const l = new Ie(), c = {
    index: t.index,
    localCenter: t.localCenter,
    sourceCenter: t.sourceCenter ?? t.localCenter,
    sourceToLocal: t.sourceToLocal ?? o.rotation,
    cameraLocal: n,
    baseColor: t.color,
    get worldCenter() {
      return l.get(
        "worldCenter",
        () => t.makeWorldCenter ? t.makeWorldCenter() : Kt.mul($(t.localCenter, 1)).xyz
      );
    },
    get viewCenter() {
      return l.get(
        "viewCenter",
        () => t.makeViewCenter ? t.makeViewCenter() : Rt.mul($(t.localCenter, 1)).xyz
      );
    },
    get localToView() {
      return l.get(
        "localToView",
        () => t.makeLocalToView ? t.makeLocalToView() : Rt.toMat3()
      );
    },
    get cameraWorld() {
      return l.get(
        "cameraWorld",
        () => t.makeCameraWorld ? t.makeCameraWorld() : Kt.mul($(n, 1)).xyz
      );
    },
    get normal() {
      return l.get("normal", t.makeNormal);
    },
    channel(m) {
      return l.get(`channel:${m}`, () => t.makeChannel(m));
    },
    get color() {
      return o.color;
    },
    get offset() {
      return o.offset;
    },
    get scale() {
      return o.scale;
    },
    get rotation() {
      return o.rotation;
    },
    get visible() {
      return o.visible;
    }
  }, h = (m, p) => p && Lt() !== null ? re(m) : m;
  for (const [m, p] of s.entries()) {
    const y = m < s.length - 1, f = p(c);
    f.color && (o.color = h(f.color, y)), f.offset && (o.offset = h(f.offset, y), a.offset = !0), f.scale && (o.scale = h(f.scale, y), a.scale = !0), f.rotation && (o.rotation = h(f.rotation, y), a.rotation = !0), f.visible && (o.visible = h(f.visible, y), a.visible = !0), f.isotropicCovarianceMix !== void 0 && (r = f.isotropicCovarianceMix), f.isotropicVarianceScale !== void 0 && (i = f.isotropicVarianceScale), f.isotropicScreenRadiusPx !== void 0 && (u = f.isotropicScreenRadiusPx);
  }
  return {
    color: o.color === t.color ? o.color : h(o.color, !0),
    offset: a.offset ? o.offset : null,
    scaleSquared: a.scale ? o.scale.mul(o.scale) : null,
    rotation: a.rotation ? o.rotation : null,
    visible: a.visible ? o.visible : null,
    isotropicCovarianceMix: r,
    isotropicVarianceScale: i,
    isotropicScreenRadiusPx: u
  };
}
function ae(s, e) {
  return _(s, e).xyz;
}
function Fe(s, e, t, n) {
  return {
    center: _(s, t).toVar().xyz,
    color: _(n ?? e, t)
  };
}
function Vs(s, e, t) {
  return {
    center: ae(s, t),
    color: _(e, t)
  };
}
function Oe(s) {
  const e = s.image.data;
  if (e instanceof Float32Array || e instanceof Uint8Array || e instanceof Uint16Array || e instanceof Uint32Array)
    return e;
  throw new Error("SplatMesh: unsupported DataTexture CPU image type.");
}
function _e(s) {
  return s instanceof Float32Array ? new Float32Array(0) : s instanceof Uint16Array ? new Uint16Array(0) : s instanceof Uint32Array ? new Uint32Array(0) : new Uint8Array(0);
}
function ie(s, e) {
  const t = s.backend;
  if (!t || t.isWebGPUBackend !== !0 || typeof t.has != "function" || typeof t.get != "function") return !1;
  for (const n of e) s.initTexture(n);
  return e.every(
    (n) => {
      var o, a, r;
      return ((o = t.has) == null ? void 0 : o.call(t, n)) === !0 && ((r = (a = t.get) == null ? void 0 : a.call(t, n)) == null ? void 0 : r.texture) !== void 0;
    }
  );
}
function qe(s) {
  const e = /* @__PURE__ */ new Set();
  for (const n of s) {
    const o = Oe(n);
    o.byteLength > 0 && e.add(o), n.image.data = _e(o);
  }
  let t = 0;
  for (const n of e) t += n.byteLength;
  return t;
}
const Ft = 64, qt = {
  rgba32float: 16,
  rgba32uint: 16,
  rgba16float: 8,
  rgba8unorm: 4,
  "rgba8unorm-srgb": 4
}, Yt = /* @__PURE__ */ new WeakMap();
function je(s, e) {
  const t = Yt.get(s);
  if (t && t.size >= e) return t.buffer;
  t == null || t.buffer.destroy();
  const n = s.createBuffer({
    label: "vlam-pool-relocation-scratch",
    size: e,
    // GpuBufferLikeUsage.COPY_SRC | COPY_DST, spelled out so Node tests need no WebGPU globals.
    usage: 12
  });
  return Yt.set(s, { buffer: n, size: e }), n;
}
function Le(s, e) {
  var o;
  const t = s == null ? void 0 : s.backend;
  if ((t == null ? void 0 : t.isWebGPUBackend) !== !0 || !t.device || !t.get || !ie(s, e)) return null;
  const n = [];
  for (const a of e) {
    const r = (o = t.get(a)) == null ? void 0 : o.texture;
    if (!r || qt[r.format] === void 0) return null;
    n.push(r);
  }
  return { device: t.device, textures: n };
}
function Ne(s, e, t, n) {
  if (n.length === 0 || e.length === 0) return;
  let o = 0;
  for (const i of e)
    o = Math.max(o, t * (qt[i.format] ?? 0));
  const a = je(s, Ft * o), r = s.createCommandEncoder({ label: "vlam-pool-relocation" });
  for (const { fromRow: i, toRow: u, rowCount: l } of n)
    for (let c = 0; c < l; c += Ft) {
      const h = Math.min(Ft, l - c);
      for (const m of e) {
        const p = t * qt[m.format], y = { buffer: a, bytesPerRow: p, rowsPerImage: h }, f = { width: t, height: h };
        r.copyTextureToBuffer(
          { texture: m, origin: { x: 0, y: i + c } },
          y,
          f
        ), r.copyBufferToTexture(y, { texture: m, origin: { x: 0, y: u + c } }, f);
      }
    }
  s.queue.submit([r.finish()]);
}
const Bt = 2048;
function We(s, e, t) {
  let n = -1;
  for (let o = 0; o < s.length; o++) {
    const a = s[o];
    if (!(a.count < e) && ((n === -1 || a.count < s[n].count) && (n = o), a.count === e))
      break;
  }
  if (n !== -1) {
    const o = s[n], a = o.start;
    return o.start += e, o.count -= e, o.count === 0 && s.splice(n, 1), a;
  }
  throw new Error(
    `SplatMesh capacity exceeded: no contiguous space for ${e} rows (${Bt} splats each) in a ${t}-row pool.`
  );
}
function $e(s, e, t) {
  if (t === 0) return s;
  s.push({ start: e, count: t }), s.sort((o, a) => o.start - a.start);
  const n = [];
  for (const o of s) {
    const a = n[n.length - 1];
    if (a && a.start + a.count > o.start)
      throw new Error(
        `SplatMesh pool released rows [${e}, ${e + t}) overlap an already-free span.`
      );
    a && a.start + a.count === o.start ? a.count += o.count : n.push(o);
  }
  return n;
}
class Es {
  constructor(e) {
    d(this, "width", Bt);
    d(this, "rows");
    d(this, "floatTextures");
    d(this, "packedShBands");
    d(this, "backing");
    d(this, "centersTexture");
    d(this, "colorsTexture");
    d(this, "covarianceATexture");
    d(this, "covarianceBTexture");
    d(this, "shPackedTextures");
    /** Free row spans, sorted by start row. Mutated in place by the allocator. */
    d(this, "freeRowSpans");
    d(this, "tenants", /* @__PURE__ */ new Set());
    /**
     * Pool index → its owner's packed active-list slot, valid only while that
     * pool index is active.
     *
     * Pool-owned rather than per-mesh because it is keyed by *pool* index: a
     * per-mesh copy would have to span the whole pool, so N meshes sharing one
     * pool would each pay 4 B per pool splat (a 4 M-splat pool shared by 13
     * meshes = ~200 MB of reverse maps). One array is safe because a row belongs
     * to exactly one tenant at a time, so no two tenants ever write the same
     * entry - the slot numbers in it are simply read back by whoever owns
     * the row.
     */
    d(this, "activeSlotByPoolIndexValue");
    d(this, "poolIndexTemplate", null);
    d(this, "cpuMirrorsReleasedValue", !1);
    d(this, "lateShAllowed");
    if (!(e.capacity > 0)) throw new Error("SplatPool capacity must be positive.");
    this.rows = Math.ceil(e.capacity / this.width), Xe(this.rows, e.maxTextureSize ?? 0, this.width);
    const t = this.width * this.rows;
    this.floatTextures = e.floatTextures === "float16" ? "float16" : "float32", this.packedShBands = e.packedShBands ?? 0, this.lateShAllowed = e.allowLatePackedSh === !0 && this.packedShBands === 0;
    const n = this.floatTextures === "float16" ? b.HalfFloatType : b.FloatType;
    this.backing = {
      centers: new Float32Array(t * 4),
      colors: new Uint8Array(t * 4),
      covarianceA: new Float32Array(t * 4),
      covarianceB: new Float32Array(t * 4),
      // One RGBA32UI texel per splat per texture; sharing the pool's row
      // geometry lets the whole partial-upload/compaction path reuse the
      // existing row arithmetic unchanged.
      shPacked: Array.from(
        { length: e.packedShTextureCount ?? 0 },
        () => new Uint32Array(t * 4)
      )
    };
    const o = this.floatTextures === "float16" ? new Uint16Array(t * 4) : this.backing.centers, a = this.floatTextures === "float16" ? new Uint16Array(t * 4) : this.backing.covarianceA;
    this.centersTexture = De(o, this.width, this.rows, n), this.colorsTexture = Ot(
      this.backing.colors,
      this.width,
      this.rows,
      b.UnsignedByteType
    ), this.covarianceATexture = Ot(a, this.width, this.rows, n), this.covarianceBTexture = Ot(
      this.backing.covarianceB,
      this.width,
      this.rows,
      b.FloatType
    ), this.shPackedTextures = this.backing.shPacked.map(
      (r) => Jt(r, this.width, this.rows)
    ), this.freeRowSpans = [{ start: 0, count: this.rows }], this.activeSlotByPoolIndexValue = new Uint32Array(t), this.activeSlotByPoolIndexValue.fill(4294967295);
  }
  /** @internal Late packed SH (`allowLatePackedSh`); `true` when the pool holds `bands`. */
  allocatePackedSh(e, t) {
    if (this.packedShBands !== 0) return this.packedShBands === e;
    if (!this.lateShAllowed || this.cpuMirrorsReleasedValue) return !1;
    this.lateShAllowed = !1;
    const n = this.width * this.rows * 4;
    this.backing.shPacked = Array.from({ length: t }, () => new Uint32Array(n));
    const o = this;
    return o.shPackedTextures = this.backing.shPacked.map(
      (a) => Jt(a, this.width, this.rows)
    ), o.packedShBands = e, !0;
  }
  /** Pool index → packed active-list slot. */
  get activeSlotByPoolIndex() {
    return this.activeSlotByPoolIndexValue;
  }
  /**
   * A reusable `0, 1, 2, …` ramp over the pool, used to fill runs of pool
   * indices and active-list slots without a per-element loop. Pool-owned so
   * tenants sharing a pool share the one copy.
   */
  indexTemplate() {
    if (this.cpuMirrorsReleasedValue)
      throw new Error("SplatPool: CPU indexing mirrors were released for rendering-only storage.");
    if (this.poolIndexTemplate) return this.poolIndexTemplate;
    const e = new Uint32Array(this.capacity);
    for (let t = 0; t < e.length; t++) e[t] = t;
    return this.poolIndexTemplate = e, e;
  }
  /** Splats the pool holds, always a whole number of rows. */
  get capacity() {
    return this.rows * this.width;
  }
  /** Whether `texture` belongs to this pool (and so outlives any one tenant). */
  isPoolTexture(e) {
    return e === this.centersTexture || e === this.colorsTexture || e === this.covarianceATexture || e === this.covarianceBTexture || this.shPackedTextures.includes(e);
  }
  /** The four core textures, in the order the upload path indexes them. */
  get coreTextures() {
    return [
      this.centersTexture,
      this.colorsTexture,
      this.covarianceATexture,
      this.covarianceBTexture
    ];
  }
  /** Rows still free, whether or not they are contiguous. */
  get freeRows() {
    let e = 0;
    for (const t of this.freeRowSpans) e += t.count;
    return e;
  }
  /** Takes `rowCount` contiguous rows; throws when none are left (compact cue). */
  allocateRows(e) {
    return We(this.freeRowSpans, e, this.rows);
  }
  /** Returns rows to the free list, coalescing neighbours. */
  releaseRows(e, t) {
    this.freeRowSpans = $e(this.freeRowSpans, e, t);
  }
  /** Resets the free list to one span covering the whole pool. */
  resetFreeRows(e = 0) {
    this.freeRowSpans = e < this.rows ? [{ start: e, count: this.rows - e }] : [];
  }
  /**
   * Adds a mesh that draws from this pool. Registration exists for
   * {@link compact}: packing the pool moves rows that belong to *every*
   * tenant, so each has to be told where its ranges went.
   */
  register(e) {
    this.tenants.add(e);
  }
  /**
   * Drops a tenant. Release its ranges first: an unregistered tenant is
   * invisible to {@link compact}, which would then treat rows it still holds
   * as free and hand them to someone else. `compact` throws rather than let
   * that happen silently.
   */
  unregister(e) {
    this.tenants.delete(e);
  }
  /**
   * Asks the other tenants to shed rows they hold beyond their share until
   * `rows` rows are free. Returns the free rows afterwards.
   */
  reclaimRows(e, t) {
    for (const n of this.tenants) {
      const o = t - this.freeRows;
      if (o <= 0) break;
      n === e || !n.shedPoolRows || n.shedPoolRows(o);
    }
    return this.freeRows;
  }
  /** Number of meshes drawing from this pool. */
  get tenantCount() {
    return this.tenants.size;
  }
  /** @internal Whether rendering-only storage released every pool-owned CPU mirror. */
  get cpuMirrorsReleased() {
    return this.cpuMirrorsReleasedValue;
  }
  /**
   * Drops texture images, authoritative backing, and indexing arrays after
   * WebGPU has uploaded every pool texture.
   *
   * @internal Rendering-only static meshes are the sole caller.
   */
  releaseCpuMirrors(e) {
    var o;
    if (this.cpuMirrorsReleasedValue) return 0;
    const t = [...this.coreTextures, ...this.shPackedTextures];
    if (!ie(e, t)) return 0;
    let n = qe(t);
    return this.floatTextures === "float16" && (n += this.backing.centers.byteLength + this.backing.covarianceA.byteLength), n += this.activeSlotByPoolIndexValue.byteLength, n += ((o = this.poolIndexTemplate) == null ? void 0 : o.byteLength) ?? 0, this.backing.centers = new Float32Array(0), this.backing.colors = new Uint8Array(0), this.backing.covarianceA = new Float32Array(0), this.backing.covarianceB = new Float32Array(0), this.backing.shPacked = this.backing.shPacked.map(() => new Uint32Array(0)), this.activeSlotByPoolIndexValue = new Uint32Array(0), this.poolIndexTemplate = null, this.cpuMirrorsReleasedValue = !0, n;
  }
  /**
   * @internal Reallocates the pool at `rows` rows, keeping the first `rows`
   * rows of data and freeing the rest - the backing arrays and the GPU
   * textures both shrink. The textures keep their identity (materials,
   * pickers and unified gathers hold them), get a smaller image, and are
   * disposed so every renderer re-creates them at the new size on next use.
   *
   * Only for a pool with at most one tenant whose data already sits below
   * `rows`, and with CPU backing still present; the tenant rebuilds its draw
   * state afterwards. Float16 images are allocated but left for the tenant to
   * encode from the float32 backing.
   */
  shrinkRows(e) {
    if (!Number.isInteger(e) || e < 1 || e > this.rows)
      throw new RangeError("SplatPool.shrinkRows: rows must be an integer in [1, current rows].");
    if (this.tenants.size > 1) throw new Error("SplatPool.shrinkRows: the pool is shared.");
    if (this.cpuMirrorsReleasedValue)
      throw new Error("SplatPool.shrinkRows: CPU backing was released.");
    if (e === this.rows) return;
    const t = this.width * e, n = (r) => r.slice(0, t * 4);
    this.backing.centers = n(this.backing.centers), this.backing.colors = n(this.backing.colors), this.backing.covarianceA = n(this.backing.covarianceA), this.backing.covarianceB = n(this.backing.covarianceB), this.backing.shPacked = this.backing.shPacked.map(n);
    const o = this.floatTextures === "float16", a = [
      [this.centersTexture, o ? new Uint16Array(t * 4) : this.backing.centers],
      [this.colorsTexture, this.backing.colors],
      [this.covarianceATexture, o ? new Uint16Array(t * 4) : this.backing.covarianceA],
      [this.covarianceBTexture, this.backing.covarianceB],
      ...this.shPackedTextures.map((r, i) => [
        r,
        this.backing.shPacked[i]
      ])
    ];
    for (const [r, i] of a) Ge(r, i, this.width, e);
    this.rows = e, this.freeRowSpans = this.freeRowSpans.filter((r) => r.start < e).map((r) => ({ start: r.start, count: Math.min(r.count, e - r.start) })), this.activeSlotByPoolIndexValue = new Uint32Array(t).fill(4294967295), this.poolIndexTemplate = null;
  }
  /**
   * Packs every tenant's ranges toward row 0, removing the gaps that add /
   * remove churn leaves behind and restoring a single contiguous free span.
   * Callers reach this when {@link allocateRows} throws despite enough total
   * free rows - row-alignment fragmentation.
   *
   * The CPU backing arrays are authoritative, so nothing is re-fetched; moved
   * rows are re-uploaded on the tenant's next update.
   *
   * Note this is a whole-pool stall: with several tenants, one mesh's
   * fragmentation relocates the others' rows too, and every tenant rebuilds
   * its draw state. (Spark sidesteps the equivalent by allocating fixed-size,
   * interchangeable pages that never need packing; vlam's ranges are variable
   * runs, so it packs instead.)
   */
  compact(e) {
    var u;
    const t = this.width, n = [];
    let o = 0;
    for (const l of this.tenants)
      for (const c of l.poolRanges())
        n.push({ tenant: l, range: c }), o += c.rowCount;
    if (o + this.freeRows !== this.rows)
      throw new Error(
        `SplatPool compaction found ${this.rows - o - this.freeRows} unaccounted row(s): ${o} held by ${this.tenants.size} tenant(s), ${this.freeRows} free, ${this.rows} total. Release a tenant's ranges before unregistering it.`
      );
    n.sort((l, c) => l.range.startRow - c.range.startRow);
    const a = Le(e, [...this.coreTextures, ...this.shPackedTextures]), r = /* @__PURE__ */ new Set();
    if (a) {
      const l = [];
      let c = 0;
      for (const { tenant: h, range: m } of n)
        m.startRow !== c && ((u = h.poolRowsResidentOnGpu) == null ? void 0 : u.call(h, m.startRow, m.rowCount)) === !0 && (l.push({ fromRow: m.startRow, toRow: c, rowCount: m.rowCount }), r.add(m)), c += m.rowCount;
      Ne(a.device, a.textures, t, l);
    }
    let i = 0;
    for (const { tenant: l, range: c } of n) {
      if (c.startRow !== i) {
        const h = c.startRow * t * 4, m = i * t * 4, p = c.rowCount * t * 4;
        this.backing.centers.copyWithin(m, h, h + p), this.backing.colors.copyWithin(m, h, h + p), this.backing.covarianceA.copyWithin(m, h, h + p), this.backing.covarianceB.copyWithin(m, h, h + p);
        for (const y of this.backing.shPacked) y.copyWithin(m, h, h + p);
        l.relocatePoolRange(c, i, r.has(c));
      }
      i += c.rowCount;
    }
    this.resetFreeRows(i), this.activeSlotByPoolIndex.fill(4294967295);
    for (const l of this.tenants) l.onPoolCompacted();
  }
  dispose() {
    for (const e of this.coreTextures) e.dispose();
    for (const e of this.shPackedTextures) e.dispose();
    this.tenants.clear();
  }
}
function Ge(s, e, t, n) {
  s.image = { data: e, width: t, height: n }, s.dispose(), s.needsUpdate = !0;
}
function Ot(s, e, t, n) {
  const o = new b.DataTexture(s, e, t, b.RGBAFormat, n);
  return o.needsUpdate = !0, o;
}
function Jt(s, e, t) {
  const n = new b.DataTexture(
    s,
    e,
    t,
    b.RGBAIntegerFormat,
    b.UnsignedIntType
  );
  return n.magFilter = b.NearestFilter, n.minFilter = b.NearestFilter, n.generateMipmaps = !1, n.needsUpdate = !0, n;
}
function Us(s) {
  var o, a;
  const e = s.backend, t = (a = (o = e == null ? void 0 : e.device) == null ? void 0 : o.limits) == null ? void 0 : a.maxTextureDimension2D;
  if (typeof t == "number" && t > 0) return t;
  const n = e == null ? void 0 : e.gl;
  if (n) {
    const r = n.getParameter(n.MAX_TEXTURE_SIZE);
    if (typeof r == "number" && r > 0) return r;
  }
  return 0;
}
function Xe(s, e, t = Bt) {
  if (!(!(e > 0) || s <= e))
    throw new Error(
      `SplatPool: this scene needs a ${t}×${s} data texture, but this device caps texture dimensions at ${e} (about ${(e * t).toLocaleString("en-US")} pool splats). Lower the splat budget, or raise maxTextureDimension2D in the renderer's requiredLimits if the adapter advertises more.`
    );
}
function Ds(s, e, t) {
  let n = e, o = e + t;
  const a = [];
  for (const r of s.updateRanges) {
    const i = r.start + r.count;
    if (i < n || r.start > o) {
      a.push(r);
      continue;
    }
    n = Math.min(n, r.start), o = Math.max(o, i);
  }
  a.push({ start: n, count: o - n }), a.sort((r, i) => r.start - i.start), s.clearUpdateRanges();
  for (const r of a) s.addUpdateRange(r.start, r.count);
}
function Is(s) {
  return s;
}
function zs() {
  return H(new b.Vector3());
}
function Fs() {
  return H(!1);
}
const te = 24, ce = te * te;
function Ze(s, e) {
  const t = Math.max(0, s);
  if (t <= 0) return 0;
  const n = Math.max(1e-4, e);
  return 2 * Math.atan(0.5 * t / n);
}
function Os(s) {
  const e = Math.max(1e-4, s.depth), t = Math.max(1e-4, s.focusDistance), n = Ze(s.aperture, t);
  if (n <= 0 || !(s.focalPx > 0)) return 0;
  const o = Math.abs(e - t) / e, a = s.focalPx * Math.tan(0.5 * n), r = o * a, i = r * r, u = s.maxVariance ?? ce;
  return Math.min(i, u);
}
function _s(s, e) {
  return Math.sqrt(Math.max(0, s) / Math.max(1e-9, e));
}
function qs(s, e = { focusDistance: 10, aperture: 0 }) {
  const t = typeof s.focusDistance == "number" && Number.isFinite(s.focusDistance) ? Math.max(1e-4, s.focusDistance) : e.focusDistance, n = typeof s.aperture == "number" && Number.isFinite(s.aperture) ? Math.max(0, s.aperture) : e.aperture;
  return { focusDistance: t, aperture: n };
}
function Ke(s, e, t, n) {
  const o = x(1).div(e.z), a = o.mul(o), r = C(t.x.mul(o), 0, t.x.negate().mul(e.x).mul(a)), i = C(0, t.y.mul(o), t.y.negate().mul(e.y).mul(a)), u = n.mul(r), l = n.mul(i);
  return {
    a: u.dot(s.mul(u)),
    d: l.dot(s.mul(l)),
    b: u.dot(s.mul(l))
  };
}
function He(s, e, t) {
  const { lowPassVariance: n, compensate: o, isotropicMix: a } = e, r = s.a.add(n).toVar(), i = s.d.add(n).toVar(), u = s.b, l = r.mul(i).sub(u.mul(u)).max(1e-9).toVar(), c = s.a.mul(s.d).sub(s.b.mul(s.b)).max(0), h = s.a.add(n).mul(s.d.add(n)).sub(s.b.mul(s.b)).max(1e-9), m = (p) => a === null ? p : lt(p, x(1), a);
  return typeof o == "boolean" ? o && t.assign(m(c.div(l).sqrt())) : (t.assign(x(1)), Q(o.greaterThan(0), () => {
    const p = c.div(l).sqrt();
    t.assign(
      m(lt(x(1), p, o))
    );
  })), Q(e.aperture.greaterThan(0), () => {
    const p = e.viewZ.negate().max(1e-4), y = e.focusDistance.max(1e-4), f = e.aperture.mul(0.5).div(y).atan(), M = p.sub(y).abs().div(p), E = e.focalX.mul(f.tan()), N = M.mul(E), U = N.mul(N).min(x(ce));
    r.assign(s.a.add(n).add(U)), i.assign(s.d.add(n).add(U)), l.assign(r.mul(i).sub(u.mul(u)).max(1e-9));
    const F = typeof o == "boolean" ? (o ? s.a.mul(s.d).sub(s.b.mul(s.b)).max(0) : h).div(l).sqrt() : lt(h.div(l).sqrt(), c.div(l).sqrt(), o);
    t.assign(m(F));
  }), { a: r, b: u, d: i };
}
function Qe(s, e, t) {
  const n = s.add(t).mul(0.5), o = St(s.sub(t).mul(0.5), e).length();
  return {
    lambda1: n.add(o),
    lambda2: n.sub(o).max(0)
  };
}
function Ye(s, e, t) {
  return St(e, t.sub(s)).add(St(1e-6, 0)).normalize();
}
function Je(s, e, t, n, o, a) {
  return {
    major: s.mul(e.sqrt().mul(n).min(o).max(a)),
    minor: St(s.y, s.x.negate()).mul(
      t.sqrt().mul(n).min(o).max(a)
    )
  };
}
function ts(s, e) {
  const t = s.mul(4).sub(3).min(5);
  return s.greaterThan(1).select(e.add(t.sub(1).mul(0.7)), e);
}
function ee(s, e, t) {
  return s.mul(e).exp().mul(t);
}
function se(s, e, t, n = null, o = null) {
  const a = s.mul(o ?? e.mul(e).mul(-0.5)).exp(), r = t.mul(4).sub(3).min(5), i = n ?? r.mul(r).sub(1).mul(1 / Math.E).exp(), u = a.oneMinus().pow(i).oneMinus();
  return t.greaterThan(1).select(u, a.mul(t));
}
function es(s, e, t, n) {
  const o = s.w.mul(1.2), a = s.xy.div(s.w), r = St(
    t.x.abs().add(n.x.abs()),
    t.y.abs().add(n.y.abs())
  ).mul(2).div(e);
  return s.z.greaterThan(o.negate()).and(s.z.lessThan(s.w)).and(a.x.abs().lessThanEqual(x(1).add(r.x))).and(a.y.abs().lessThanEqual(x(1).add(r.y)));
}
const ss = 0.35 * 0.35;
function ns(s, e, t, n) {
  const o = C(1, 0, 0), a = C(0, 1, 0), r = C(0, 0, 1), i = s.mul(o), u = s.mul(a), l = s.mul(r), c = i.x, h = u.y, m = l.z, p = i.cross(u), y = u.cross(l), f = l.cross(i), M = p.length(), E = y.length(), N = f.length(), U = M.greaterThanEqual(E).and(M.greaterThanEqual(N)), F = E.greaterThan(M).and(E.greaterThanEqual(N)), O = U.select(p, F.select(y, f)), Y = O.div(O.length().max(1e-12)), J = Y.dot(s.mul(Y)), k = c.min(h).min(m).min(J).max(1e-12).mul(n), A = wt(C(k, 0, 0), C(0, k, 0), C(0, 0, k));
  return s.mul(x(1).sub(t)).add(A.mul(t));
}
function os(s, e, t) {
  const n = s.min(e);
  return {
    lambda1: lt(s, n, t),
    lambda2: lt(e, n, t)
  };
}
function rs(s, e, t, n, o) {
  const a = n.div(o).pow(2), r = s.min(e).min(a), i = lt(s, r, t), u = lt(e, r, t), l = n.greaterThan(0);
  return {
    lambda1: l.select(i, s),
    lambda2: l.select(u, e)
  };
}
function js(s) {
  const e = s.r.mul(255).add(0.5).floor().clamp(0, 255).toUint(), t = s.g.mul(255).add(0.5).floor().clamp(0, 255).toUint(), n = s.b.mul(255).add(0.5).floor().clamp(0, 255).toUint(), o = s.a.mul(255).add(0.5).floor().clamp(0, 255).toUint();
  return Ae(
    e.bitOr(t.shiftLeft(v(8))).bitOr(n.shiftLeft(v(16))).bitOr(o.shiftLeft(v(24)))
  );
}
function as(s) {
  const e = Pe(s);
  return $(
    e.bitAnd(v(255)).toFloat().div(255),
    e.shiftRight(v(8)).bitAnd(v(255)).toFloat().div(255),
    e.shiftRight(v(16)).bitAnd(v(255)).toFloat().div(255),
    e.shiftRight(v(24)).bitAnd(v(255)).toFloat().div(255)
  );
}
function ne(s, e, t, n, o, a) {
  const r = a ? a.aperture.greaterThan(0) : null, i = a && r ? r.select(s.min(1).mul(a.opacityCompensation), s) : s;
  if (n <= 0 && o <= 0)
    return r ? r.not().or(i.greaterThanEqual(1 / 255)) : x(1).greaterThan(0);
  const u = e.length(), l = t.length();
  let c = i.greaterThanEqual(1 / 255);
  return n > 0 && (c = c.and(u.max(l).mul(2).greaterThanEqual(n))), o > 0 && (c = c.and(
    i.mul(u).mul(l).greaterThanEqual(o)
  )), c;
}
const Mt = 512;
function Ls(s, e, t = 0) {
  const n = 4 * Math.max(Mt, t);
  return e.set(
    1.2 + n / Math.max(1, s.x),
    1.2 + n / Math.max(1, s.y)
  );
}
function is(s, e) {
  return s.z.greaterThan(s.w.mul(1.2).negate()).and(s.z.lessThan(s.w)).and(s.x.abs().lessThanEqual(s.w.mul(e.x))).and(s.y.abs().lessThanEqual(s.w.mul(e.y)));
}
const cs = 1e30;
function le(s, e, t) {
  const n = e.mul(L(4)), o = s.element(n), a = s.element(n.add(L(1))), r = s.element(n.add(L(2))), i = s.element(n.add(L(3))), u = o.xyz.mul(t.x).add(a.xyz.mul(t.y)).add(r.xyz.mul(t.z)).add(i.xyz), l = wt(o.xyz, a.xyz, r.xyz);
  return { worldCenter: u, linear: l };
}
function ls(s) {
  return [0, 3, 8, 15][s] ?? 0;
}
function us(s, e, t) {
  if (s.mode === "palette") {
    const a = _(e.covarianceBTexture, t).z.toInt(), r = a.mod(L(64)).mul(L(ls(s.bands))), i = a.div(L(64));
    return (u) => _(s.paletteTexture, Nt(r.add(L(u)), i)).xyz;
  }
  const n = s.textures.map(
    (a) => _(a, t).toVar()
  ), o = s.range.max.sub(s.range.min);
  return (a) => {
    const r = n[a >> 2], i = [r.x, r.y, r.z, r.w][a & 3], u = C(
      i.bitAnd(v(2047)).toFloat().div(2047),
      i.shiftRight(v(11)).bitAnd(v(1023)).toFloat().div(1023),
      i.shiftRight(v(21)).bitAnd(v(2047)).toFloat().div(2047)
    );
    return s.range.min.add(o.mul(u));
  };
}
const _t = 0.4886025119029199, bt = [
  1.0925484305920792,
  -1.0925484305920792,
  0.31539156525252005,
  -1.0925484305920792,
  0.5462742152960396
], ct = [
  -0.5900435899266435,
  2.890611442640554,
  -0.4570457994644658,
  0.3731763325901154,
  -0.4570457994644658,
  1.445305721320277,
  -0.5900435899266435
];
function ds(s, e, t, n) {
  const o = n.x, a = n.y, r = n.z, i = us(s, e, t), u = i(0).mul(a.mul(-_t)).add(i(1).mul(r.mul(_t))).add(i(2).mul(o.mul(-_t)));
  if (s.bands === 1) return u;
  const l = o.mul(o), c = a.mul(a), h = r.mul(r), m = u.add(i(3).mul(o.mul(a).mul(bt[0]))).add(i(4).mul(a.mul(r).mul(bt[1]))).add(i(5).mul(h.mul(2).sub(l).sub(c).mul(bt[2]))).add(i(6).mul(o.mul(r).mul(bt[3]))).add(i(7).mul(l.sub(c).mul(bt[4])));
  return s.bands === 2 ? m : m.add(i(8).mul(a.mul(l.mul(3).sub(c)).mul(ct[0]))).add(i(9).mul(o.mul(a).mul(r).mul(ct[1]))).add(i(10).mul(a.mul(h.mul(4).sub(l).sub(c)).mul(ct[2]))).add(i(11).mul(r.mul(h.mul(2).sub(l.mul(3)).sub(c.mul(3))).mul(ct[3]))).add(i(12).mul(o.mul(h.mul(4).sub(l).sub(c)).mul(ct[4]))).add(i(13).mul(r.mul(l.sub(c)).mul(ct[5]))).add(i(14).mul(o.mul(l.sub(c.mul(3))).mul(ct[6])));
}
function hs(s) {
  return s.hasCachedColor ? "cached" : s.packedProjectedColor ? "packed" : s.hasSh ? "vertex-sh" : "base";
}
function Ns(s, e, t) {
  var ut;
  const { textures: n, sh: o, uniforms: a, settings: r, pick: i } = t, u = L(Bt), l = x(Mt), c = -0.5 * r.maxStdDev * r.maxStdDev, h = e === "display" ? t.shFinalColor : void 0, m = hs({
    hasCachedColor: h != null,
    packedProjectedColor: ((ut = t.projected) == null ? void 0 : ut.packedColor) === !0,
    hasSh: o !== null
  }), p = it($(0), "vSplatColor"), y = it(xt.xy), f = e === "pick" ? it(x(0), "pickViewDepth") : null, M = it(x(1), "vOpacityCompensation"), E = a.revealMultiplier ?? x(1), N = t.lodAlphaScale ?? x(2), U = r.lodAlpha ? it(x(r.maxStdDev), "vAdjustedStdDev") : null, F = r.lodAlpha ? it(x(1), "vAlpha2") : null, O = r.lodAlpha && (t.modifiers.length > 0 || m === "cached") ? it(x(1), "vVisualOpacity") : null, Y = () => {
    const k = (t.pickSource ? j(t.pickSource.indices, "uint", t.pickSource.capacity).element(V).toInt() : Ve("splatIndex", "float").toInt()).toVar(), A = Nt(k.mod(u), k.div(u)).toVar(), S = Fe(
      n.centersTexture,
      n.colorsTexture,
      A,
      h
    ), w = S.color.toVar(), T = S.center, P = t.sourcePlacement, D = P ? le(
      P.columns,
      P.sourceId ?? _(P.sourceIdTexture, A).r.toInt(),
      T
    ) : null, R = D ? {
      worldCenter: D.worldCenter.toVar(),
      linear: D.linear.toVar()
    } : null, Z = R ? R.worldCenter : T, g = t.projected ? j(t.projected.clipCenters, "vec4", t.projected.capacity) : null, Vt = t.projected ? j(t.projected.axes, "vec4", t.projected.capacity) : null, K = t.projected ? j(t.projected.parameters, "vec4", t.projected.capacity) : null, ht = m === "vertex-sh" && o !== null ? (() => {
      const B = R ? R.linear.inverse().mul(Z.sub(a.localCameraPosition)).normalize() : Z.sub(a.localCameraPosition).normalize();
      return ds(o, n, A, B);
    })() : null, mt = m === "cached" ? w : m === "packed" && K ? as(K.element(k).z).toVar() : ht === null ? w : $(w.rgb.add(ht).clamp(0, 1), w.a).toVar(), Et = () => {
      const B = _(n.covarianceATexture, A), G = _(n.covarianceBTexture, A), tt = wt(
        C(B.x.add(1e-8), B.y, B.z),
        C(B.y, B.w.add(1e-8), G.x),
        C(B.z, G.x, G.y.add(1e-8))
      ), ft = (R ? R.linear.mul(tt).mul(R.linear.transpose()) : tt).inverse(), pt = a.localCameraPosition.sub(Z), gt = ft.mul(ft.mul(pt)).normalize();
      return gt.mul(gt.dot(pt).sign());
    }, z = (B) => {
      const G = t.channels.get(B);
      if (!G)
        throw new Error(
          `SplatMesh: a modifier reads channel "${B}", which is not defined. Call defineChannel("${B}") before assigning the modifier.`
        );
      return _(G.texture, A).r;
    }, W = ze(t.modifiers, a.localCameraPosition, {
      index: k,
      localCenter: Z,
      sourceCenter: T,
      sourceToLocal: R == null ? void 0 : R.linear,
      color: mt,
      makeNormal: Et,
      makeChannel: z
    });
    return p.assign(
      r.srgbOutput ? W.color : Ee(W.color, b.SRGBColorSpace)
    ), {
      splatIndex: k,
      splatTexel: A,
      localCenter: Z,
      placed: R,
      colorAfterSh: mt,
      projectedClip: g,
      projectedAxes: Vt,
      projectedParameters: K,
      stack: W
    };
  }, J = Lt();
  Ht(Ce());
  try {
    Y();
  } finally {
    Ht(J);
  }
  if (s.vertexNode = X(() => {
    const k = x(1).toVar(), {
      splatIndex: A,
      splatTexel: S,
      localCenter: w,
      placed: T,
      colorAfterSh: P,
      projectedClip: D,
      projectedAxes: R,
      projectedParameters: Z,
      stack: g
    } = Y(), Vt = g.offset === null ? w : w.add(g.offset), K = Rt.mul($(Vt, 1)).toVar(), ot = Re.mul(K).toVar(), ht = $(0, 0, 2, 1).toVar();
    if (D && R && Z) {
      const z = D.element(A), W = R.element(A), B = Z.element(A);
      M.assign(B.x), U && F && (U.assign(B.y), F.assign(P.a.mul(N)), O == null || O.assign(x(1)));
      const G = W.xy.mul(xt.x).add(W.zw.mul(xt.y)), tt = z.xy.div(z.w);
      return $(
        tt.add(G.mul(2).div(a.viewport)),
        z.z.div(z.w),
        1
      );
    }
    const mt = is(ot, a.frustumMargin), Et = g.visible === null ? mt : mt.and(g.visible);
    return Q(Et, () => {
      f && f.assign(K.z.negate());
      const z = _(n.covarianceATexture, S), W = _(n.covarianceBTexture, S), B = wt(
        C(z.x, z.y, z.z),
        C(z.y, z.w, W.x),
        C(z.z, W.x, W.y)
      ), G = T ? T.linear.mul(B).mul(T.linear.transpose()) : B;
      let tt = g.rotation === null ? G : g.rotation.mul(G).mul(g.rotation.transpose());
      if (g.isotropicCovarianceMix !== null) {
        const I = g.isotropicVarianceScale ?? x(ss);
        tt = ns(
          tt,
          C(0, 0, 1),
          g.isotropicCovarianceMix,
          I
        );
      }
      const vt = Ke(
        tt,
        K,
        a.focal,
        Rt.toMat3().transpose()
      ), ft = vt.a, pt = vt.d, gt = vt.b, de = g.scaleSquared === null ? ft : ft.mul(g.scaleSquared), he = g.scaleSquared === null ? pt : pt.mul(g.scaleSquared), me = g.scaleSquared === null ? gt : gt.mul(g.scaleSquared), { a: $t, b: Gt, d: fe } = He(
        { a: de, b: me, d: he },
        {
          lowPassVariance: r.projectedFilterProfile === "lcc" ? 0.1 : 0.3,
          compensate: r.antialias || r.projectedFilterProfile === "lcc",
          isotropicMix: g.isotropicCovarianceMix,
          viewZ: K.z,
          focalX: a.focal.x,
          focusDistance: a.dofFocusDistance,
          aperture: a.dofAperture
        },
        k
      );
      let { lambda1: et, lambda2: dt } = Qe($t, Gt, fe);
      if (g.isotropicCovarianceMix !== null) {
        const I = os(
          et,
          dt,
          g.isotropicCovarianceMix
        );
        if (et = I.lambda1, dt = I.lambda2, g.isotropicScreenRadiusPx !== null) {
          const q = rs(
            et,
            dt,
            g.isotropicCovarianceMix,
            g.isotropicScreenRadiusPx,
            x(r.maxStdDev)
          );
          et = q.lambda1, dt = q.lambda2;
        }
      }
      const pe = Ye($t, Gt, et);
      let Ut = x(r.maxStdDev);
      if (r.lodAlpha && U && F) {
        const I = P.a, q = I.mul(N);
        Ut = ts(q, x(r.maxStdDev)), U.assign(Ut), F.assign(q), O == null || O.assign(
          I.greaterThan(0).select(g.color.a.div(I.max(1e-8)), x(1))
        );
      }
      const ge = r.maxAspect && r.maxAspect > 0 ? et.min(dt.mul(r.maxAspect * r.maxAspect)) : et, xe = x(r.minSplatSizePx ?? 0), { major: yt, minor: Tt } = Je(
        pe,
        ge,
        dt,
        Ut,
        l,
        xe
      ), be = es(
        ot,
        a.viewport,
        yt,
        Tt
      ), we = ne(
        r.lodAlpha ? g.color.a.mul(N) : g.color.a,
        yt,
        Tt,
        0,
        0,
        { aperture: a.dofAperture, opacityCompensation: k }
      ), Dt = () => {
        Q(be.and(we), () => {
          const I = yt.mul(xt.x).add(Tt.mul(xt.y)), q = ot.xy.div(ot.w);
          ht.assign(
            $(
              q.add(I.mul(2).div(a.viewport)),
              ot.z.div(ot.w),
              1
            )
          );
        });
      };
      let rt;
      if (r.foveationMode === "page-table")
        rt = null;
      else if (r.foveationMode === "frontier") {
        const I = K.z.negate(), at = z.x.add(z.w).add(W.y).max(0).mul(1 / 3).sqrt().mul(2), st = W.w, kt = st.lessThan(0), Xt = st.abs(), Se = Xt.equal(0).select(x(cs), Xt), Zt = a.pixelScaleLimit.mul(I), ve = kt.select(x(0), at);
        rt = Se.greaterThan(Zt).and(ve.lessThanEqual(Zt));
      } else {
        const I = r.maxScreenRadiusPx ?? 0, q = r.minScreenRadiusPx ?? 0, at = et.sqrt().mul(r.maxStdDev);
        let st = null;
        if (I > 0 && (st = at.lessThanEqual(a.screenBandMax)), q > 0) {
          const kt = at.greaterThan(a.screenBandMin);
          st = st ? st.and(kt) : kt;
        }
        rt = st;
      }
      if (r.performanceProfile === "smooth" || r.performanceProfile === "balanced" || r.minPixelSize || r.minContribution) {
        const I = g.color.a, q = ne(
          I,
          yt,
          Tt,
          r.minPixelSize ?? (r.performanceProfile === "smooth" || r.performanceProfile === "balanced" ? 2 : 0),
          r.minContribution ?? (r.performanceProfile === "smooth" || r.performanceProfile === "balanced" ? 3 : 0)
        ), at = g.isotropicCovarianceMix === null ? q : q.or(g.isotropicCovarianceMix.greaterThan(0));
        Q(rt ? at.and(rt) : at, Dt);
      } else rt ? Q(rt, Dt) : Dt();
    }), M.assign(k), ht;
  })(), e === "display")
    s.fragmentNode = X(() => {
      var T;
      const k = y.dot(y);
      At(k.greaterThan(1));
      let A;
      r.lodAlpha && U && F ? A = se(k, U, F).mul(
        O ?? x(1)
      ) : A = ee(k, c, p.a);
      const S = A.mul(M).mul(E);
      r.lodAlpha && At(S.lessThan(Me));
      const w = (((T = t.displayColorModifier) == null ? void 0 : T.call(t, p.rgb, Be, a.viewport)) ?? p.rgb).toVar();
      return $(w.mul(S), S);
    })(), s.transparent = !0, s.depthTest = !0, s.depthWrite = !1, s.side = b.DoubleSide, s.blending = b.CustomBlending, s.blendSrc = b.OneFactor, s.blendDst = b.OneMinusSrcAlphaFactor, s.blendSrcAlpha = b.OneFactor, s.blendDstAlpha = b.OneMinusSrcAlphaFactor, s.forceSinglePass = !0, s.toneMapped = !1;
  else {
    if (!i)
      throw new Error("applySplatMaterialGraph in 'pick' mode requires pick uniforms.");
    s.fragmentNode = X(() => {
      const k = y.dot(y);
      At(k.greaterThan(1));
      let A;
      r.lodAlpha && U && F ? A = se(k, U, F).mul(
        O ?? x(1)
      ) : A = ee(k, c, p.a);
      const S = A.mul(M).mul(E);
      At(S.lessThan(i.alphaThreshold));
      const T = f.sub(i.near).div(i.far.sub(i.near)).clamp(0, 1).mul(16777215), P = T.div(65536).floor(), D = T.mod(65536).div(256).floor(), R = T.mod(256).floor();
      return $(P.div(255), D.div(255), R.div(255), 1);
    })(), s.transparent = !1, s.depthTest = !0, s.depthWrite = !0, s.side = b.DoubleSide, s.blending = b.NoBlending, s.toneMapped = !1;
  }
}
const Ct = 1.2, ms = new b.Vector3();
function fs(s, e) {
  const t = s.elements;
  return e * Math.hypot(t[2], t[6], t[10]);
}
function ps(s, e) {
  const t = s.elements, n = t[0], o = t[1], a = t[2], r = t[4], i = t[5], u = t[6], l = t[8], c = t[9], h = t[10], m = n * n + o * o + a * a, p = r * r + i * i + u * u, y = l * l + c * c + h * h, f = n * r + o * i + a * u, M = n * l + o * c + a * h, E = r * l + i * c + u * h;
  return e * Math.sqrt(
    Math.max(
      m + Math.abs(f) + Math.abs(M),
      p + Math.abs(f) + Math.abs(E),
      y + Math.abs(M) + Math.abs(E)
    )
  );
}
function gs(s, e, t, n = new b.Vector3()) {
  n.copy(e.center).applyMatrix4(s);
  const o = t === "radial" ? ps(s, e.radius) : fs(s, e.radius);
  return t === "radial" ? { min: -(n.length() + o), max: -Math.max(0, n.length() - o) } : { min: n.z - o, max: n.z + o };
}
function Ws(s, e, t) {
  const n = s.far;
  if (typeof n != "number" || !Number.isFinite(n) || n <= 0) return null;
  if (e === "depth") return { min: -n, max: 0 };
  const o = s.projectionMatrixInverse;
  let a = 0;
  const r = t && t.x > 0 ? Ct + 4 * Mt / t.x : Ct, i = t && t.y > 0 ? Ct + 4 * Mt / t.y : Ct;
  for (const u of [-r, r])
    for (const l of [-i, i])
      a = Math.max(
        a,
        ms.set(u, l, 1).applyMatrix4(o).length()
      );
  return Number.isFinite(a) && a > 0 ? { min: -a, max: 0 } : null;
}
function xs(s, e) {
  if (!e) return s;
  const t = Math.max(s.min, e.min), n = Math.min(s.max, e.max);
  return t <= n ? { min: t, max: n } : s;
}
function $s(s, e, t) {
  t.copy(s);
  const n = t.elements, o = e.elements;
  return n[12] -= o[12], n[13] -= o[13], n[14] -= o[14], t;
}
function bs(s, e) {
  const t = s.backend;
  return !t || t.isWebGPUBackend !== !0 || typeof t.has != "function" || typeof t.get != "function" || !t.has(e) ? !1 : t.get(e).buffer !== void 0;
}
function ws(s) {
  const e = s.array, t = e.byteLength;
  if (t === 0) return 0;
  const n = e.constructor;
  return s.array = new n(0), t;
}
class Ss {
  constructor(e) {
    d(this, "pending");
    /** Released attributes and the `version` they carried when released. */
    d(this, "released", /* @__PURE__ */ new Map());
    d(this, "releasedBytesValue", 0);
    d(this, "warnedDrift", !1);
    this.pending = [...e];
  }
  /** Nothing left to release. */
  get settled() {
    return this.pending.length === 0;
  }
  /** Bytes still mirrored on the JS heap. */
  get pendingBytes() {
    let e = 0;
    for (const t of this.pending) e += t.array.byteLength;
    return e;
  }
  /** Bytes freed so far. Diagnostic. */
  get releasedBytes() {
    return this.releasedBytesValue;
  }
  /**
   * Releases every pending mirror three has uploaded, and checks the ones
   * already released for version drift. Idempotent and cheap once settled.
   *
   * @returns Bytes freed by this call.
   */
  release(e) {
    if (this.checkDrift(), this.pending.length === 0) return 0;
    let t = 0;
    for (let n = this.pending.length - 1; n >= 0; n--) {
      const o = this.pending[n];
      bs(e, o) && (t += ws(o), this.released.set(o, o.version), this.pending.splice(n, 1));
    }
    return this.releasedBytesValue += t, t;
  }
  /**
   * A released attribute whose `version` moved means someone added a CPU write
   * to a buffer this class promised was GPU-only. Three would then upload the
   * zero-length array - a legal no-op - and the data would simply never reach
   * the GPU. Warn once, so that failure is visible rather than a silent wrong
   * render.
   */
  checkDrift() {
    if (!(this.warnedDrift || this.released.size === 0)) {
      for (const [e, t] of this.released)
        if (e.version !== t) {
          this.warnedDrift = !0, Ue(
            `StorageMirrorReleaser: storage attribute "${e.name || "unnamed"}" was written from the CPU after its mirror was released; that write will not reach the GPU. Remove it from the releaser's attribute list.`
          );
          return;
        }
    }
  }
}
const Wt = 1 << 22, vs = 65536, jt = 256;
function ys(s) {
  if (!Number.isFinite(s) || s < 0)
    throw new RangeError("Compute sorter capacity must be a non-negative finite number.");
  const e = Math.floor(s), t = ue(e), n = Wt / jt, o = n / jt;
  return (t + n + o + e) * Uint32Array.BYTES_PER_ELEMENT;
}
function Gs(s) {
  return ys(s) * 2;
}
function ue(s) {
  const t = 2 ** Math.ceil(Math.log2(Math.max(1, s)));
  return Math.min(
    Math.max(t, vs),
    Wt
  );
}
function Ts(s, e, t, n) {
  if (e && (t || n))
    throw new Error(`${s}: sortCenter applies to texture-read centers without placement only.`);
}
function ks(s, e, t, n) {
  return s ? s({ center: e, poolIndex: t, texel: n }) : e;
}
const nt = class nt {
  constructor(e) {
    d(this, "kind", "counting");
    /** Clear, histogram, scan and scatter stages in one accepted sort. */
    d(this, "passCount", 8);
    d(this, "renderer");
    /** Histogram slots reserved for this pool; never changes as residency changes. */
    d(this, "histogramBucketCount");
    d(this, "clearPass");
    d(this, "histogramPass");
    d(this, "scanBlocksPass");
    d(this, "scanBlockSumsPass");
    d(this, "scanSuperBlockSumsPass");
    d(this, "addBlockSumOffsetsPass");
    d(this, "addOffsetsPass");
    d(this, "scatterPass");
    /** All stages in dependency order, submitted as one WebGPU compute pass. */
    d(this, "sortPasses");
    d(this, "indirectDispatchAttribute");
    /** Sorter-owned working buffers, released on {@link dispose}. */
    d(this, "workingAttributes");
    /** Frees the JS mirrors three keeps behind the GPU-only working buffers. */
    d(this, "mirrors");
    /** Set by {@link dispose}; makes a second dispose a no-op. */
    d(this, "disposed", !1);
    /** Accepted sort submissions; benchmark diagnostics only. */
    d(this, "submissionCount", 0);
    /** Rows of the model-view matrix used by the selected sort metric. */
    d(this, "viewRow0", H(new b.Vector4()));
    d(this, "viewRow1", H(new b.Vector4()));
    d(this, "viewRow2", H(new b.Vector4()));
    d(this, "depthMin", H(0));
    d(this, "depthScale", H(0));
    /** Active splat count; a float compares exactly for counts < 2²⁴. */
    d(this, "activeCount", H(0));
    /** Highest bucket index this sort uses; see {@link effectiveBucketCount}. */
    d(this, "bucketMax", H(0));
    /** Bucket count used by the most recent {@link sort}. Diagnostic. */
    d(this, "lastBucketCount", 0);
    d(this, "viewCenter", new b.Vector3());
    d(this, "sortMetric");
    const { renderer: t, capacity: n, centersTexture: o, dataTextureWidth: a, centersBuffer: r, perSource: i } = e, u = e.sortCenter ?? null, { BUCKET_COUNT: l, BLOCK_SIZE: c } = nt;
    if (!o && !r)
      throw new Error("ComputeSorter: provide centersTexture or centersBuffer.");
    if (o && a === void 0)
      throw new Error("ComputeSorter: dataTextureWidth is required with centersTexture.");
    if (r && i)
      throw new Error("ComputeSorter: work-buffer centers are already in world space.");
    Ts("ComputeSorter", u, r, i), this.renderer = t, this.indirectDispatchAttribute = e.indirectDispatchAttribute ?? null, this.sortMetric = e.sortMetric ?? "depth", this.histogramBucketCount = nt.bucketCountFor(n);
    const h = new b.StorageBufferAttribute(
      new Uint32Array(this.histogramBucketCount),
      1
    ), m = new b.StorageBufferAttribute(
      new Uint32Array(l / c),
      1
    ), p = new b.StorageBufferAttribute(
      new Uint32Array(l / c / c),
      1
    ), y = new b.StorageBufferAttribute(new Uint32Array(n), 1);
    this.workingAttributes = [
      h,
      m,
      p,
      y
    ], this.mirrors = new Ss(this.workingAttributes);
    const f = j(h, "uint", this.histogramBucketCount).toAtomic(), M = j(m, "uint", l / c), E = j(
      p,
      "uint",
      l / c / c
    ), N = j(y, "uint", n), U = j(
      e.visibleIndexAttribute ?? e.sourceIndexAttribute,
      "uint",
      n
    ), F = j(e.splatIndexAttribute, "float", n), O = r ? j(r, "vec4", n) : null, Y = e.projectedParametersAttribute ? j(e.projectedParametersAttribute, "vec4", n) : null, J = e.visibleCountAttribute ? j(e.visibleCountAttribute, "uint", 1).toAtomic() : null;
    this.clearPass = X(() => {
      It(f.element(V), v(0));
    })().compute(this.histogramBucketCount, [c]);
    const ut = (S) => this.indirectDispatchAttribute ? S.computeKernel([c]) : S.compute(n, [c]), k = X(() => {
      const S = J ? Pt(J.element(0)).toFloat() : this.activeCount;
      Q(x(V).lessThan(S), () => {
        const w = L(U.element(V)), T = o ? Nt(
          w.mod(L(a)),
          w.div(L(a))
        ) : null, P = O ? O.element(w).xyz : ks(
          u,
          ae(o, T),
          w,
          T
        ), D = i ? le(
          i.columns,
          L(_(i.sourceIdTexture, T).r),
          P
        ).worldCenter : P, R = this.viewRow2.xyz.dot(D).add(this.viewRow2.w), g = (Y ? Y.element(w).w : this.sortMetric === "radial" ? this.viewRow0.xyz.dot(D).add(this.viewRow0.w).pow2().add(this.viewRow1.xyz.dot(D).add(this.viewRow1.w).pow2()).add(R.pow2()).sqrt().negate() : R).sub(this.depthMin).mul(this.depthScale).clamp(0, this.bucketMax).toUint();
        N.element(V).assign(g), Qt(f.element(g), v(1));
      });
    })();
    this.histogramPass = ut(k), this.scanBlocksPass = X(() => {
      const S = V.mul(v(c)).toVar(), w = v(0).toVar();
      zt(c, ({ i: T }) => {
        const P = f.element(S.add(v(T))), D = Pt(P).toVar();
        It(P, w), w.addAssign(D);
      }), M.element(V).assign(w);
    })().compute(this.histogramBucketCount / c, [64]), this.scanBlockSumsPass = X(() => {
      const S = V.mul(v(c)).toVar(), w = v(0).toVar();
      zt(c, ({ i: T }) => {
        const P = M.element(S.add(v(T))), D = P.toVar();
        P.assign(w), w.addAssign(D);
      }), E.element(V).assign(w);
    })().compute(l / c / c, [64]), this.scanSuperBlockSumsPass = X(() => {
      Q(V.equal(v(0)), () => {
        const S = v(0).toVar();
        zt(l / c / c, ({ i: w }) => {
          const T = E.element(w).toVar();
          E.element(w).assign(S), S.addAssign(T);
        });
      });
    })().compute(1, [64]), this.addBlockSumOffsetsPass = X(() => {
      M.element(V).addAssign(E.element(V.div(v(c))));
    })().compute(l / c, [c]), this.addOffsetsPass = X(() => {
      const S = f.element(V), w = M.element(V.shiftRight(v(Math.log2(c))));
      It(S, Pt(S).add(w));
    })().compute(this.histogramBucketCount, [c]);
    const A = X(() => {
      const S = J ? Pt(J.element(0)).toFloat() : this.activeCount;
      Q(x(V).lessThan(S), () => {
        const w = U.element(V), T = N.element(V), P = Qt(f.element(T), v(1));
        F.element(P).assign(x(w));
      });
    })();
    this.scatterPass = ut(A), this.sortPasses = [
      this.clearPass,
      this.histogramPass,
      this.scanBlocksPass,
      this.scanBlockSumsPass,
      this.scanSuperBlockSumsPass,
      this.addBlockSumOffsetsPass,
      this.addOffsetsPass,
      this.scatterPass
    ];
  }
  /**
   * Keep the allocated depth resolution for every sort. A coarse cover can span
   * the whole scene with few splats, and compute projection's visible list is
   * small exactly when the camera is close; shrinking the bucket count with
   * either count makes overlapping near splats share buckets, and the unstable
   * scatter then reshuffles them on every sort. Scaling buckets to the visible
   * count made a 4M SOG shimmer up close on a Pixel 8a (2026-10-13); with the
   * full 2^22 histogram it measured 54-60 fps there, within run-to-run noise.
   */
  effectiveBucketCount() {
    return this.histogramBucketCount;
  }
  /** Rounds a pool or live-splat count to the supported power-of-two range. */
  static bucketCountFor(e) {
    return ue(e);
  }
  sort(e, t, n, o) {
    if (t === 0) return !0;
    this.submissionCount++;
    const a = e.elements;
    this.viewRow0.value.set(a[0], a[4], a[8], a[12]), this.viewRow1.value.set(a[1], a[5], a[9], a[13]), this.viewRow2.value.set(a[2], a[6], a[10], a[14]), this.activeCount.value = t;
    const r = this.effectiveBucketCount();
    this.lastBucketCount = r;
    const i = xs(
      gs(e, n, this.sortMetric, this.viewCenter),
      o
    );
    this.depthMin.value = i.min, this.depthScale.value = (r - 1) / (i.max - i.min || 1), this.bucketMax.value = r - 1;
    const u = r / nt.BLOCK_SIZE;
    return this.indirectDispatchAttribute || (this.histogramPass.count = t, this.scatterPass.count = t), this.clearPass.count = r, this.scanBlocksPass.count = u, this.scanBlockSumsPass.count = u / nt.BLOCK_SIZE, this.addBlockSumOffsetsPass.count = u, this.addOffsetsPass.count = r, this.indirectDispatchAttribute ? (this.renderer.compute(this.clearPass), this.renderer.compute(this.histogramPass, this.indirectDispatchAttribute), this.renderer.compute([
      this.scanBlocksPass,
      this.scanBlockSumsPass,
      this.scanSuperBlockSumsPass,
      this.addBlockSumOffsetsPass,
      this.addOffsetsPass
    ]), this.renderer.compute(this.scatterPass, this.indirectDispatchAttribute)) : this.renderer.compute(this.sortPasses), this.mirrors.settled || this.mirrors.release(this.renderer), !0;
  }
  dispose() {
    if (!this.disposed) {
      this.disposed = !0;
      for (const e of this.sortPasses) e.dispose();
      As(this.renderer, this.workingAttributes);
    }
  }
};
d(nt, "BUCKET_COUNT", Wt), d(nt, "BLOCK_SIZE", jt);
let oe = nt;
function As(s, e) {
  const t = s._attributes;
  if (t)
    for (const n of e) t.delete(n);
}
export {
  ie as $,
  Es as A,
  Ze as B,
  Xe as C,
  qs as D,
  Os as E,
  _s as F,
  Us as G,
  Is as H,
  Ls as I,
  $s as J,
  Ws as K,
  Ns as L,
  Mt as M,
  Vs as N,
  ze as O,
  ss as P,
  ns as Q,
  se as R,
  Ss as S,
  oe as T,
  ls as U,
  Ot as V,
  zs as W,
  We as X,
  Ms as Y,
  $e as Z,
  Ge as _,
  Qe as a,
  qe as a0,
  Bs as a1,
  Ds as a2,
  Fs as b,
  os as c,
  rs as d,
  ds as e,
  He as f,
  ts as g,
  Ye as h,
  is as i,
  Je as j,
  es as k,
  ne as l,
  As as m,
  js as n,
  Gs as o,
  Ke as p,
  ys as q,
  ae as r,
  Ts as s,
  ks as t,
  le as u,
  xs as v,
  gs as w,
  te as x,
  ce as y,
  Bt as z
};
//# sourceMappingURL=compute-sorter-BFpkgxQh.js.map
