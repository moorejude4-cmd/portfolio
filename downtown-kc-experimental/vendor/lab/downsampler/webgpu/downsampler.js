import { bufferWritable, formats, isIntFormat, isSupportedFormat, sampleKind, srgbViewFormat } from '../core/formats.js';
import { outputBufferLayout, planBatches } from '../core/plan.js';
import { isOrderedFold, needsTileEdges, reductionKey } from '../core/reduction.js';
import { layersProblem, planRegions, rectProblem } from '../core/region.js';
import { isCompatibilityTexture } from './compat.js';
import { createKernel, kernelLayoutEntries, outputBufferBinding, outputLayoutBinding, outputLayoutBytes, regionBinding, regionBytes, srgbTable, srgbTableBinding, usesSrgbTable } from './kernel.js';
import { requiredLimits } from './limits.js';
import { createRenderKernel, renderFormats, renderLayoutEntries, usesTables } from './render.js';
import { asTextureLevel, bindingViewDimension, levelSizeOf, sourceShapeReason, sourceTextureReason, sourceView } from './source.js';
import { retireBuffers } from './tool.js';
import { kernelDefaults } from '../mipmap.js';
/** Default of {@link DownsamplerOptions.maxResampleRatio}: the largest source ÷ destination ratio per axis with `resample: 'area'` (at most 9 taps per axis). */
export const maxResampleRatio = 8;
/**
 * Default of {@link DownsamplerOptions.renderPathMinTexels}: 1920 × 1080. Where the render path
 * stops losing to the buffer path on an Apple M5 Pro (a tie at 1080p, 0.79–0.83× from 1440p);
 * NVIDIA and Intel gain at every size (DIVERGES.md #16).
 */
export const defaultRenderPathMinTexels = 1920 * 1080;
const resolveSource = (source) => ({ ...asTextureLevel(source), resample: 'texture' in source ? source.resample : undefined });
const mipSize = (size, level) => Math.max(1, size >> level);
/** Recent partial-update plans and internal topologies kept per texture. */
const regionPlanLimit = 16;
/** Uniform slot stride: the default minUniformBufferOffsetAlignment. */
const slotBytes = 256;
/**
 * Generates mip chains with compute shaders, up to six levels per dispatch:
 * averages (render-pass semantics by default), min/max/minmax and custom fold
 * pyramids (conservative at odd sizes, so a valid Hi-Z), in place or from a
 * separate source such as a depth buffer.
 *
 * ```ts
 * const downsampler = new Downsampler( device );
 * downsampler.encode( encoder, texture );
 * downsampler.encode( encoder, hiZ, { source: depth, reduction: 'minmax' } );
 * ```
 *
 * Dependent batches are separated by dispatch boundaries. There is deliberately
 * no single-dispatch (atomic last-workgroup) mode: WGSL barriers are
 * workgroup-scoped and atomics are relaxed, so that handoff is not guaranteed,
 * and the tested prototype was also slower. See SPEC.md.
 */
export class Downsampler {
    device;
    /** Levels per dispatch on the storage path (and on every path with output 'buffer'). */
    levelsPerDispatch;
    /** Levels per dispatch on the buffer path: `levelsPerDispatch` if given, else 6 (4 below 256 invocations per workgroup). */
    bufferLevelsPerDispatch;
    /** The `output` option: 'auto', 'storage', 'buffer' or 'render'. {@link Downsampler.outputPath} resolves it per texture. */
    output;
    /** How 'average' reads filterable sources (resolved `averageAccess` option, default 'sample'). */
    averageAccess;
    /** The `compatibility` option. {@link Downsampler.usesCompatibility} resolves it per texture. */
    compatibility;
    /** Whether 'exact' chains finish in a tail kernel (resolved `tail` option). */
    tail;
    /** Whether 'exact' and 'box' chains carry odd steps in halo batches (resolved `halo` option; false where workgroups have fewer than 256 invocations). */
    halo;
    haloMaxExtra;
    haloMaxOutput;
    /** How float16 levels are rounded (resolved `f16Rounding` option). */
    f16Rounding;
    /** How the render path rounds sRGB levels (resolved `srgbRounding` option). */
    srgbRounding;
    /** Under 'auto', the smallest sRGB chain (texels per layer of its first level) that takes the render path (resolved `renderPathMinTexels` option). */
    renderPathMinTexels;
    /** Smallest first-output tile of 'exact' batches (resolved `exactTile` option: 8, 16 or 32). */
    exactTile;
    /** Largest source ÷ destination ratio per axis with `resample: 'area'` (resolved `maxResampleRatio` option, default 8). */
    maxResampleRatio;
    /** Largest tail tile: 32, or 8 below 256 invocations per workgroup (tail tiles of 16 and 32 take 16 × 16 invocations). */
    tailMaxTile;
    scratch = new WeakMap();
    pipelines = new Map();
    renderPipelines = new Map();
    pipelinePromises = new Map();
    renderPipelinePromises = new Map();
    /** Sync creation can return an invalid object and report its error later. */
    pipelineStates = new WeakMap();
    layouts = new Map();
    plans = new WeakMap();
    /** Partial-update plans per texture, least recently used first. */
    regionPlans = new WeakMap();
    /** Private encode plans must not evict public prepare() batches. */
    encodeRegionPlans = new WeakMap();
    /** Internal storage encode topology, least recently used first (bounded per texture). */
    regionTemplates = new WeakMap();
    /** Buffer path, partial updates: one scratch buffer per texture, shared by its region plans. */
    regionScratch = new WeakMap();
    sampler;
    /**
     * Limits to request when creating a device: the standalone
     * {@link requiredLimits} (exported from `@pmndrs/downsampler/webgpu`), which also
     * covers 5- and 6-level `Reducer`s and `ScalarReduction`.
     */
    static requiredLimits(adapter) {
        return requiredLimits(adapter);
    }
    constructor(device, options = {}) {
        const output = options.output ?? 'auto';
        if (output !== 'auto' && output !== 'storage' && output !== 'buffer' && output !== 'render')
            throw new Error('downsampler: output must be "auto", "storage", "buffer" or "render".');
        // The device's defaults (`kernelDefaults`, shared with `@pmndrs/downsampler/mipmap`). 5 and 6 levels
        // take 16 × 16 invocations; compatibility mode defaults to 128. Software adapters
        // (SwiftShader) keep 8×8 'exact' tiles: they take 30 s or more to compile a 32×32-tile pipeline.
        const defaults = kernelDefaults(device.limits, device.adapterInfo);
        const invocations = defaults.bufferLevelsPerDispatch;
        const limit = output === 'buffer' ? invocations : defaults.levelsPerDispatch;
        const levels = options.levelsPerDispatch ?? limit;
        if (!Number.isInteger(levels) || levels < 1 || levels > limit)
            throw new Error(`downsampler: levelsPerDispatch must be an integer from 1 to ${limit} on this device${output === 'buffer' || limit === invocations ? '' : ` (up to ${invocations} with output 'buffer')`}.`);
        this.device = device;
        this.levelsPerDispatch = levels;
        this.bufferLevelsPerDispatch = options.levelsPerDispatch ?? invocations;
        this.output = output;
        if (options.averageAccess !== undefined && options.averageAccess !== 'sample' && options.averageAccess !== 'load')
            throw new Error('downsampler: averageAccess must be "sample" or "load".');
        this.averageAccess = options.averageAccess ?? 'sample';
        const compatibility = options.compatibility ?? 'auto';
        if (compatibility !== 'auto' && typeof compatibility !== 'boolean')
            throw new Error('downsampler: compatibility must be true, false or "auto".');
        this.compatibility = compatibility;
        this.tail = options.tail ?? defaults.tail;
        // Halo tiles are at least 16 × 16 invocations, as the larger tail tiles.
        this.halo = (options.halo ?? false) && defaults.tailMaxTile === 32;
        const haloMaxExtra = options.haloMaxExtra ?? 0.25;
        if (typeof haloMaxExtra !== 'number' || !(haloMaxExtra >= 0))
            throw new Error('downsampler: haloMaxExtra must be a number ≥ 0.');
        this.haloMaxExtra = haloMaxExtra;
        const haloMaxOutput = options.haloMaxOutput ?? 16384;
        if (typeof haloMaxOutput !== 'number' || !(haloMaxOutput >= 0))
            throw new Error('downsampler: haloMaxOutput must be a number ≥ 0.');
        this.haloMaxOutput = haloMaxOutput;
        const f16Rounding = options.f16Rounding ?? 'nearest';
        if (f16Rounding !== 'nearest' && f16Rounding !== 'device')
            throw new Error('downsampler: f16Rounding must be "nearest" or "device".');
        this.f16Rounding = f16Rounding;
        const srgbRounding = options.srgbRounding ?? 'exact';
        if (srgbRounding !== 'exact' && srgbRounding !== 'device')
            throw new Error('downsampler: srgbRounding must be "exact" or "device".');
        this.srgbRounding = srgbRounding;
        const renderPathMinTexels = options.renderPathMinTexels ?? defaultRenderPathMinTexels;
        if (typeof renderPathMinTexels !== 'number' || !(renderPathMinTexels >= 0))
            throw new Error('downsampler: renderPathMinTexels must be a number from 0 (the render path at any size) to Infinity (never under output "auto").');
        this.renderPathMinTexels = renderPathMinTexels;
        const exactTile = options.exactTile ?? defaults.exactTile;
        if (exactTile !== 8 && (exactTile !== 16 && exactTile !== 32 || invocations < 6))
            throw new Error('downsampler: exactTile must be 8, or 16 or 32 on devices with 256 invocations per workgroup.');
        this.exactTile = exactTile;
        const ratio = options.maxResampleRatio ?? maxResampleRatio;
        if (typeof ratio !== 'number' || !Number.isFinite(ratio) || ratio < 1)
            throw new Error('downsampler: maxResampleRatio must be a finite number ≥ 1.');
        this.maxResampleRatio = ratio;
        this.tailMaxTile = defaults.tailMaxTile;
        this.sampler = device.createSampler({ label: 'downsampler', minFilter: 'linear', magFilter: 'linear' });
    }
    /**
     * Why the texture cannot be a destination, or null. Options account for destination
     * eligibility through an sRGB alias; mip ranges, reductions and sources are validated
     * when preparing/encoding the chain. Without options, describes its own format.
     */
    unsupportedReason(texture, options = {}) {
        if (!isSupportedFormat(texture.format))
            return `format ${texture.format} is not supported`;
        if (texture.dimension !== '2d')
            return `dimension ${texture.dimension} is not supported`;
        if (texture.sampleCount !== 1)
            return 'multisampled textures are not supported';
        if ((texture.usage & GPUTextureUsage.TEXTURE_BINDING) === 0)
            return 'texture needs TEXTURE_BINDING usage';
        const viewDimension = texture.textureBindingViewDimension;
        if (viewDimension !== undefined && viewDimension !== '2d' && viewDimension !== '2d-array')
            return `textureBindingViewDimension ${viewDimension} is not supported`;
        if (this.outputPath(texture) !== null)
            return null;
        // An option-blind query describes the linear texture. Its sRGB alias may
        // still render under auto even when the texture has no storage usage.
        const alias = this.output === 'auto' && options.colorSpace === 'srgb' ? srgbViewFormat(texture.format) : undefined;
        if (alias !== undefined && !this.usesCompatibility(texture) && this.renderReason(texture, alias) === null)
            return null;
        // Why no path applies.
        const format = texture.format;
        const info = formats[format];
        const formatReason = this.storageFormatReason(texture);
        const storageReason = formatReason ?? 'texture needs STORAGE_BINDING usage';
        const bufferReason = !bufferWritable(format) ? `format ${format} has ${info.bytesPerTexel}-byte texels, and the buffer output path writes 4-byte words` : 'texture needs COPY_DST usage for the buffer output path';
        if (this.output === 'storage')
            return storageReason;
        if (this.output === 'buffer')
            return bufferReason;
        if (this.output === 'render')
            return this.renderReason(texture, format);
        // sRGB: the render path, else the buffer path.
        if (info.quantization === 'srgb8' && formatReason !== null && bufferWritable(format))
            return `${storageReason}, so it takes the render path (${this.renderReason(texture, format)}) or the buffer output path (${bufferReason})`;
        // 'auto' takes the buffer path only for formats the device can't store.
        if (formatReason === null)
            return bufferWritable(format) ? `${storageReason} (or COPY_DST usage with output 'buffer')` : storageReason;
        return bufferWritable(format) ? `${storageReason}, so it takes the buffer output path, and the ${bufferReason.replace('texture needs ', 'texture needs ')}` : storageReason;
    }
    /**
     * How the whole texture's default chain is written, using its own format:
     * 'storage', 'buffer', 'render', or null if no output path can write it.
     * Under 'auto', native sRGB formats render from renderPathMinTexels texels,
     * or at any size when only render usage is available; otherwise they use a buffer.
     * Encode options such as colorSpace, baseMipLevel and rect may select another path.
     * This query does not resolve those options; use unsupportedReason(texture, options)
     * for destination eligibility and scratchSize(texture, options) for scratch allocation.
     */
    outputPath(texture) {
        if (!isSupportedFormat(texture.format))
            return null;
        if (this.output === 'render')
            return this.renderReason(texture, texture.format) === null ? 'render' : null;
        if (this.output === 'storage')
            return this.storageFormatReason(texture) === null && (texture.usage & GPUTextureUsage.STORAGE_BINDING) !== 0 ? 'storage' : null;
        if (this.output === 'buffer')
            return bufferWritable(texture.format) && (texture.usage & GPUTextureUsage.COPY_DST) !== 0 ? 'buffer' : null;
        return this.autoPath(texture, undefined, null, texture.width * texture.height);
    }
    /** The path 'auto' takes without the render path: storage where the device can store the format, else the buffer path; null where the texture lacks the usage. */
    computePath(texture) {
        if (this.storageFormatReason(texture) === null)
            return (texture.usage & GPUTextureUsage.STORAGE_BINDING) !== 0 ? 'storage' : null;
        return bufferWritable(texture.format) && (texture.usage & GPUTextureUsage.COPY_DST) !== 0 ? 'buffer' : null;
    }
    /**
     * Under 'auto', the path of a chain whose first level has `texels` per layer: the render path for
     * sRGB (the format's, or `srgb` for `colorSpace: 'srgb'`) when the chain is covered (`chain` null),
     * the texture can render, and the chain is at least `renderPathMinTexels` or no compute path can
     * write it; else {@link Downsampler.computePath} (null: no path).
     */
    autoPath(texture, srgb, chain, texels) {
        const compute = this.computePath(texture);
        const renderFormat = srgb ?? (formats[texture.format].quantization === 'srgb8' ? texture.format : undefined);
        if (renderFormat !== undefined && chain === null && this.renderReason(texture, renderFormat) === null && (compute === null || texels >= this.renderPathMinTexels))
            return 'render';
        return compute;
    }
    /** Texels per layer of a chain's first source level: the rect of a partial update, else the base level. */
    static chainTexels(texture, options) {
        if (options.rect !== undefined)
            return options.rect.width * options.rect.height;
        const level = options.baseMipLevel ?? 0;
        return mipSize(texture.width, level) * mipSize(texture.height, level);
    }
    /**
     * Why `texture` can't take the render path as `format` (its own, or the sRGB view format of
     * `colorSpace: 'srgb'`), or null.
     */
    renderReason(texture, format) {
        if (!renderFormats.has(format))
            return `format ${format} isn't on the render path`;
        if ((texture.usage & GPUTextureUsage.RENDER_ATTACHMENT) === 0)
            return 'texture needs RENDER_ATTACHMENT usage for the render path';
        if (usesTables(format, this.srgbRounding)) {
            // The sRGB tables are a storage buffer in the fragment stage (compatibility mode allows none by default).
            const limits = this.device.limits;
            if ((limits.maxStorageBuffersInFragmentStage ?? limits.maxStorageBuffersPerShaderStage) < 1)
                return 'the render path reads the sRGB tables from a storage buffer in the fragment stage, and this device allows none (maxStorageBuffersInFragmentStage)';
        }
        return null;
    }
    /** Why the render path doesn't cover a chain with these options, or null. */
    static renderChainReason(oddSizes, reduction, source) {
        if (oddSizes === 'spd')
            return "oddSizes 'spd'";
        if (reduction !== 'average')
            return "reductions other than 'average'";
        if (source !== undefined)
            return 'a separate source';
        return null;
    }
    /**
     * The path of one chain: the render path where `output` asks for it or 'auto' picks it (sRGB
     * that can render, a chain it covers, and `texels` per layer at its first level of at least
     * `renderPathMinTexels`), else {@link Downsampler.outputPath}.
     */
    chainPath(texture, srgb, oddSizes, reduction, source, texels) {
        const path = this.outputPath(texture);
        const chain = Downsampler.renderChainReason(oddSizes, reduction, source);
        if (this.output === 'render') {
            if (chain !== null)
                throw new Error(`downsampler: the render path doesn't cover ${chain}; it reduces 'average' chains in place with oddSizes 'exact' or 'box'. Use output 'auto', 'storage' or 'buffer'.`);
            const reason = srgb === undefined ? null : this.renderReason(texture, srgb);
            if (reason !== null)
                throw new Error(`downsampler: ${reason}.`);
            return 'render';
        }
        if (this.output !== 'auto')
            return path;
        const auto = this.autoPath(texture, srgb, chain, texels);
        if (auto !== null)
            return auto;
        // Only the render path can write the texture, and it doesn't cover the chain.
        throw new Error(`downsampler: ${texture.format} chains with ${chain} take the buffer output path (the render path covers 'average' in place with oddSizes 'exact' or 'box'), which needs COPY_DST usage.`);
    }
    /** Why this device can't write `texture`'s format as a storage texture (here: compatibility mode counts), or null. */
    storageFormatReason(texture) {
        const format = texture.format;
        const info = formats[format];
        if (info.storage === false)
            return `format ${format} can't be a storage texture`;
        if (info.feature !== undefined && !this.device.features.has(info.feature))
            return `format ${format} needs the "${info.feature}" device feature`;
        if (info.coreStorage && this.usesCompatibility(texture))
            return `format ${format} has no storage in compatibility mode (it needs "core-features-and-limits")`;
        return null;
    }
    /** Whether `texture` is an eligible destination with these options; full chain validation occurs on encode. */
    supports(texture, options = {}) {
        return this.unsupportedReason(texture, options) === null;
    }
    /**
     * Why `source` (a texture, or `{ texture, mipLevel, resample }`) cannot feed
     * `destination` from level `baseMipLevel`, or null if it can.
     */
    sourceUnsupportedReason(destination, source, baseMipLevel = 0) {
        const shape = sourceShapeReason(source);
        if (shape !== null)
            return shape;
        const resolved = resolveSource(source);
        const { texture, resample } = resolved;
        if (texture === destination)
            return 'source is the destination: use baseMipLevel to reduce in place';
        if (resample !== undefined && resample !== 'area')
            return `source resample ${JSON.stringify(resample)} is unknown (only 'area')`;
        // Float destinations read float-sampleable sources; integer ones an integer source of the same signedness.
        const kind = isSupportedFormat(destination.format) ? sampleKind(destination.format) : 'float';
        const reason = sourceTextureReason(resolved, 'source', kind === 'float' ? {} : { kind, mismatch: format => `destination ${destination.format} is an integer format, so its source must be a ${kind} integer format too, not ${format}` });
        if (reason !== null)
            return reason;
        if (texture.depthOrArrayLayers !== destination.depthOrArrayLayers)
            return `source has ${texture.depthOrArrayLayers} layers, destination ${destination.depthOrArrayLayers}`;
        const [sw, sh] = levelSizeOf(resolved);
        const dw = mipSize(destination.width, baseMipLevel), dh = mipSize(destination.height, baseMipLevel);
        if (resample === 'area') {
            const ratio = this.maxResampleRatio;
            if (sw > ratio * dw || sh > ratio * dh)
                return `destination level ${baseMipLevel} (${dw}×${dh}) is more than ${ratio}× smaller than the source level (${sw}×${sh}) along an axis; reduce into a larger level, start from a smaller source level, or raise maxResampleRatio`;
            return null;
        }
        const same = dw === sw && dh === sh, half = dw === Math.max(1, sw >> 1) && dh === Math.max(1, sh >> 1);
        if (!same && !half)
            return `destination level ${baseMipLevel} (${dw}×${dh}) must be the source level's size (${sw}×${sh}) or half of it; for another size (e.g. a power-of-two Hi-Z) pass source.resample 'area'`;
        return null;
    }
    /**
     * Bytes an {@link EncodeOptions.scratch} buffer needs for `texture` with these options
     * (`baseMipLevel`, `mipLevelCount`, `source`): every written level and layer in the
     * buffer path's layout, which holds any batch of the chain (about a third of the base
     * level in place, 256-byte rows). 0 when `texture` takes the storage path.
     */
    scratchSize(texture, options = {}) {
        const chain = Downsampler.renderChainReason(options.oddSizes ?? 'exact', options.reduction ?? 'average', options.source === undefined ? undefined : resolveSource(options.source));
        const srgb = this.output === 'auto' && options.colorSpace === 'srgb' && isSupportedFormat(texture.format) ? this.srgbAlias(texture, options.colorSpace, options.oddSizes ?? 'exact') : undefined;
        const path = this.output === 'auto' && isSupportedFormat(texture.format) ? this.autoPath(texture, srgb, chain, Downsampler.chainTexels(texture, options)) : this.outputPath(texture);
        if (path === 'storage' || path === 'render' && chain === null)
            return 0;
        const baseMipLevel = options.baseMipLevel ?? 0;
        const end = options.mipLevelCount === undefined ? texture.mipLevelCount : baseMipLevel + options.mipLevelCount;
        const first = options.source === undefined ? baseMipLevel + 1 : baseMipLevel;
        const levels = Array.from({ length: Math.max(0, end - first) }, (_, i) => [mipSize(texture.width, first + i), mipSize(texture.height, first + i)]);
        return levels.length === 0 ? 0 : outputBufferLayout(levels, texture.depthOrArrayLayers, formats[texture.format].bytesPerTexel).size;
    }
    /** Record the mip chain into an encoder. Throws for unsupported textures. */
    encode(encoder, texture, options = {}) {
        const plan = this.plan(texture, options, true);
        for (const level of plan.render ?? []) {
            for (const { layer, view } of level.targets) {
                // Whole levels are cleared (every texel is drawn); a partial update keeps the rest.
                const pass = encoder.beginRenderPass({ label: 'downsampler', colorAttachments: [{ view, loadOp: level.scissor === null ? 'clear' : 'load', clearValue: [0, 0, 0, 0], storeOp: 'store' }] });
                pass.setPipeline(level.pipeline);
                pass.setBindGroup(0, level.bindGroup);
                if (level.scissor !== null)
                    pass.setScissorRect(level.scissor.x, level.scissor.y, level.scissor.width, level.scissor.height);
                pass.draw(3, 1, 0, layer);
                pass.end();
            }
        }
        for (const batch of plan.batches) {
            const pass = encoder.beginComputePass({ label: 'downsampler' });
            pass.setPipeline(batch.pipeline);
            if (batch.dynamicOffsets === undefined)
                pass.setBindGroup(0, batch.bindGroup);
            else
                pass.setBindGroup(0, batch.bindGroup, batch.dynamicOffsets);
            pass.dispatchWorkgroups(batch.groupsX, batch.groupsY, batch.layers[1]);
            pass.end();
            // Buffer path: each level into its texture, before the next batch reads it.
            for (const copy of batch.copies ?? []) {
                encoder.copyBufferToTexture({ buffer: batch.buffer, offset: copy.offset, bytesPerRow: copy.bytesPerRow, rowsPerImage: copy.rowsPerImage }, { texture, mipLevel: copy.mipLevel, origin: { x: copy.x, y: copy.y, z: copy.layers[0] } }, [copy.width, copy.height, copy.layers[1]]);
            }
        }
    }
    /**
     * Record the mip chain into a compute pass the caller owns, one dispatch per
     * batch. Dispatches in a compute pass are separate usage scopes, so each batch
     * reads what the previous one wrote. Use it to share one pass (and one pair of
     * timestamp writes) with other dispatches. Throws for unsupported textures,
     * on the buffer output path, whose copies can't be recorded in a pass, and on
     * the render path.
     */
    encodePass(pass, texture, options = {}) {
        const plan = this.plan(texture, options, true);
        if (plan.render !== undefined)
            throw new Error(`downsampler: this ${texture.format} chain takes the render path; use encode().`);
        const batches = plan.batches;
        if (batches.some(batch => batch.output === 'buffer'))
            throw new Error(`downsampler: ${texture.format} levels are written through a buffer and copied into the texture between dispatches, which a compute pass can't record; use encode().`);
        for (const batch of batches) {
            pass.setPipeline(batch.pipeline);
            if (batch.dynamicOffsets === undefined)
                pass.setBindGroup(0, batch.bindGroup);
            else
                pass.setBindGroup(0, batch.bindGroup, batch.dynamicOffsets);
            pass.dispatchWorkgroups(batch.groupsX, batch.groupsY, batch.layers[1]);
        }
    }
    /** Encode and submit in one call. */
    generate(texture, options = {}) {
        const encoder = this.device.createCommandEncoder({ label: 'downsampler' });
        this.encode(encoder, texture, options);
        this.device.queue.submit([encoder.finish()]);
    }
    /**
     * What `encode` records for a chain, for tools that dispatch it themselves
     * (and to inspect the plan, or compile its pipelines ahead of time): one
     * {@link PreparedBatch} per dispatch, in order, with its pipeline, group-0
     * bind group and workgroup counts, and on the buffer path the copies that
     * follow it. Validates like `encode` and throws with the reason. Cached per
     * destination and option set (see {@link Downsampler.release}); with a
     * separate source only the most recent source texture's plan is kept per
     * option set, so recreating a depth buffer on resize does not grow the cache.
     * Partial updates (`rect`, `layers`) keep the 16 most recent regions per
     * texture; batches that write nothing are left out, so an empty rect gives none.
     * Plans dropped from a cache (an evicted region, a replaced source texture) have
     * their buffers destroyed once the queue has finished the work submitted so
     * far: submit what you record before awaiting anything.
     */
    prepare(texture, options = {}) {
        const plan = this.plan(texture, options);
        if (plan.render !== undefined)
            throw new Error(`downsampler: this ${texture.format} chain takes the render path (render passes, not dispatches), which prepare() and encodePass() can't express; use encode(), or output 'storage' or 'buffer'.`);
        return plan.batches;
    }
    /**
     * Compile the pipelines used by encode/generate for this real texture and option set.
     * Await before interactive use. No commands, bindings, scratch or region uniforms are
     * allocated. Concurrent requests share compilation; a rejected pipeline can be retried.
     * Encoding stays synchronous and can fall back to synchronous creation if not awaited.
     */
    async warmup(texture, options = {}) {
        const pending = [];
        try {
            this.plan(texture, options, true, pending);
        }
        catch (error) {
            // Discovery may fail after earlier compiles have started. Observe every one
            // before propagating the discovery error (no orphaned rejections).
            await Promise.allSettled(pending);
            throw error;
        }
        await Promise.all(pending);
        this.refreshWarmedPlans(texture);
    }
    /** Drop bindings made with an unverified sync pipeline after async replacement.
     * Leave resources to GC: a caller may still hold prepared batches or an unsubmitted
     * command buffer. Render bind groups must be rebuilt too, since getBindGroupLayout
     * on an invalid synchronous render pipeline returns an invalid layout.
     */
    refreshWarmedPlans(texture) {
        const stale = (plan) => plan.batches.some(batch => this.pipelineStates.get(batch.pipeline) === 'superseded') || (plan.render?.some(level => this.pipelineStates.get(level.pipeline) === 'superseded') ?? false);
        for (const plans of [this.plans, this.regionPlans, this.encodeRegionPlans]) {
            const cache = plans.get(texture);
            if (cache === undefined)
                continue;
            for (const [key, plan] of cache)
                if (stale(plan))
                    cache.delete(key);
        }
        const templates = this.regionTemplates.get(texture);
        if (templates === undefined)
            return;
        for (const [key, template] of templates)
            if (stale(template.plan))
                templates.delete(key);
    }
    /** The cached plan of a chain: `prepare()`'s batches, or the render path's levels. */
    plan(texture, options, encoding = false, warming) {
        const reason = this.unsupportedReason(texture, options);
        if (reason !== null)
            throw new Error(`downsampler: ${reason}.`);
        const baseMipLevel = options.baseMipLevel ?? 0;
        const mipLevelCount = options.mipLevelCount ?? texture.mipLevelCount - baseMipLevel;
        if (baseMipLevel < 0 || mipLevelCount < 1 || baseMipLevel + mipLevelCount > texture.mipLevelCount)
            throw new Error('downsampler: mip range is outside the texture.');
        if (options.source !== undefined) {
            const sourceReason = this.sourceUnsupportedReason(texture, options.source, baseMipLevel);
            if (sourceReason !== null)
                throw new Error(`downsampler: ${sourceReason}.`);
        }
        const source = options.source === undefined ? undefined : resolveSource(options.source);
        const oddSizes = options.oddSizes ?? 'exact';
        if (oddSizes !== 'exact' && oddSizes !== 'spd' && oddSizes !== 'box' && oddSizes !== 'floor')
            throw new Error(`downsampler: odd size policy ${JSON.stringify(oddSizes)} is not implemented ('exact', 'box', 'spd' or 'floor').`);
        const reduction = options.reduction ?? 'average';
        if (oddSizes === 'floor' && reduction === 'average')
            throw new Error(`downsampler: oddSizes 'floor' is for folds (min, max, minmax, custom and ordered folds). For 'average' with SPD's footprints use oddSizes 'spd'.`);
        if (oddSizes === 'floor' && source?.resample === 'area')
            throw new Error(`downsampler: oddSizes 'floor' takes 2:1 steps; a resampled source (resample 'area') has no floor footprint. Resample with oddSizes 'exact' first, or use a same-size or half-size source.`);
        if (oddSizes !== 'floor' && isOrderedFold(reduction))
            throw new Error(`downsampler: an ordered fold (kind 'ordered') needs oddSizes 'floor', got ${JSON.stringify(oddSizes)}: only floor footprints fold the 2×2 children in raster order at every step.`);
        if (needsTileEdges(reduction))
            throw new Error('downsampler: sums, per-channel reductions and custom sums have no \'exact\' mip-chain meaning; use a Reducer (edges \'zero-weight\' or \'clamp\').');
        if (oddSizes === 'spd' && isIntFormat(texture.format))
            throw new Error(`downsampler: oddSizes 'spd' isn't available for integer formats (${texture.format}): its batches carry unrounded float sums between levels, which can't hold 32-bit integers exactly. Use oddSizes 'exact' (the default) or 'box', which reduce integers exactly.`);
        if (oddSizes === 'spd' && reduction !== 'average')
            throw new Error('downsampler: oddSizes \'spd\' is for \'average\' only. It drops the last odd row or column, so min/max/minmax and custom folds would not be a conservative Hi-Z; use oddSizes \'exact\' (the default), or a Reducer with edges \'zero-weight\' (⌈n/2⌉ sizes, every texel counted).');
        const srgb = this.srgbAlias(texture, options.colorSpace, oddSizes);
        const sourceMipLevel = source?.mipLevel ?? 0;
        const path = this.chainPath(texture, srgb, oddSizes, reduction, source, Downsampler.chainTexels(texture, options));
        const parameters = { source, baseMipLevel, mipLevelCount, oddSizes, reduction, sourceMipLevel, scratch: options.scratch, srgb, path };
        const key = `${baseMipLevel}:${mipLevelCount}:${oddSizes}:${reductionKey(reduction)}:${source === undefined ? 'self' : `source:${sourceMipLevel}${source.resample === 'area' ? ':area' : ''}`}${srgb === undefined ? '' : ':srgb'}`;
        if (options.rect === undefined && options.layers === undefined) {
            if (warming !== undefined)
                return this.warmPipelines(texture, parameters, null, false, warming);
            let cache = this.plans.get(texture);
            if (cache === undefined)
                this.plans.set(texture, cache = new Map());
            const cached = cache.get(key);
            if (cached !== undefined && cached.source === source?.texture && cached.scratch === options.scratch)
                return cached;
            const plan = this.build(texture, parameters, null);
            cache.set(key, plan);
            // Keep the old plan alive until its replacement has been constructed successfully.
            if (cached !== undefined)
                retireBuffers(this.device, cached.buffers);
            return plan;
        }
        // A partial update: the dirty rect of the first source level, and a layer range.
        const layerCount = texture.depthOrArrayLayers;
        const layersReason = options.layers === undefined ? null : layersProblem(options.layers, layerCount);
        if (layersReason !== null)
            throw new Error(`downsampler: ${layersReason}.`);
        const layers = options.layers === undefined ? [0, layerCount] : [options.layers[0], options.layers[1]];
        const [rw, rh] = source === undefined ? [mipSize(texture.width, baseMipLevel), mipSize(texture.height, baseMipLevel)] : levelSizeOf(source);
        const rectReason = options.rect === undefined ? null : rectProblem(options.rect, rw, rh);
        if (rectReason !== null)
            throw new Error(`downsampler: ${rectReason}${source === undefined ? ` (level ${baseMipLevel})` : ' (the source level)'}.`);
        const { x, y, width, height } = options.rect ?? { x: 0, y: 0, width: rw, height: rh };
        // An empty rect: nothing depends on it, so nothing is recorded (and nothing cached).
        if (width === 0 || height === 0)
            return { source: undefined, scratch: undefined, batches: [], buffers: [], ...(path === 'render' ? { render: [] } : {}) };
        const rect = { x, y, width, height };
        // Only storage without compatibility copies uses the private dynamic binding contract.
        const dynamic = encoding && path === 'storage' && !this.usesCompatibility(texture);
        if (warming !== undefined)
            return this.warmPipelines(texture, parameters, { rect, layers }, dynamic, warming);
        const regionKey = `${key}|${layers.join()}|${x},${y},${width},${height}`;
        const regionCache = dynamic ? this.encodeRegionPlans : this.regionPlans;
        let cache = regionCache.get(texture);
        if (cache === undefined)
            regionCache.set(texture, cache = new Map());
        const cached = cache.get(regionKey);
        if (cached !== undefined && cached.source === source?.texture && (dynamic || cached.scratch === options.scratch)) {
            cache.delete(regionKey);
            cache.set(regionKey, cached);
            return cached;
        }
        const plan = dynamic ? this.encodeRegion(texture, key, parameters, rect, layers, rw, rh) : this.build(texture, parameters, { rect, layers });
        cache.delete(regionKey);
        cache.set(regionKey, plan);
        if (!dynamic && cached !== undefined)
            retireBuffers(this.device, cached.buffers);
        // Evicted static plans may still be recorded in an encoder not yet submitted: their
        // region uniforms are destroyed once the queue has finished the work submitted so far.
        while (cache.size > regionPlanLimit) {
            const oldest = cache.keys().next().value;
            if (!dynamic)
                retireBuffers(this.device, cache.get(oldest).buffers);
            cache.delete(oldest);
        }
        return plan;
    }
    /**
     * Reuse the topology and texture bindings while a rect moves. Slots are append-only:
     * queue.writeBuffer must never change data already referenced by any encoder, even
     * one the caller has not submitted. Old chunks are left to GC, which preserves
     * WebGPU references in command buffers; queue completion alone cannot retire them.
     */
    encodeRegion(texture, key, parameters, rect, layers, width, height) {
        let cache = this.regionTemplates.get(texture);
        if (cache === undefined)
            this.regionTemplates.set(texture, cache = new Map());
        let template = cache.get(key);
        if (template === undefined || template.plan.source !== parameters.source?.texture) {
            const bindings = [];
            const plan = this.buildCompute(texture, { ...parameters, scratch: undefined }, { rect: { x: 0, y: 0, width, height }, layers: [0, texture.depthOrArrayLayers] }, [], bindings);
            template = { plan, bindings, capacity: 8 };
        }
        cache.delete(key);
        cache.set(key, template);
        while (cache.size > regionPlanLimit)
            cache.delete(cache.keys().next().value);
        const planned = template.plan.batches;
        const source = parameters.source;
        const sourceSize = source === undefined ? [] : levelSizeOf(source);
        const regions = planRegions(planned, rect, texture.width, texture.height, sourceSize[0], sourceSize[1]);
        if (!regions.some(region => region.groupsX * region.groupsY > 0))
            return { source: source?.texture, scratch: undefined, batches: [], buffers: [] };
        let chunk = template.chunk;
        if (chunk === undefined || chunk.used === chunk.capacity) {
            const capacity = template.capacity;
            const buffer = this.device.createBuffer({ label: 'downsampler encode regions', size: capacity * planned.length * slotBytes, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
            try {
                const groups = template.bindings.map(({ layout, entries }) => this.device.createBindGroup({ label: 'downsampler encode regions', layout, entries: [...entries, { binding: regionBinding, resource: { buffer, size: regionBytes } }] }));
                template.chunk = chunk = { buffer, groups, used: 0, capacity };
                template.capacity = Math.min(256, capacity * 4);
            }
            catch (error) {
                buffer.destroy();
                throw error;
            }
        }
        // Reserve before writing: a failed upload can be retried without reusing a slot.
        const offset = chunk.used++ * planned.length * slotBytes;
        const words = new Uint32Array(planned.length * slotBytes / 4);
        const batches = [];
        planned.forEach((batch, i) => {
            const update = regions[i];
            if (update.groupsX * update.groupsY === 0)
                return;
            const start = i * slotBytes / 4;
            words.set([update.groupX, update.groupY, layers[0], 0], start);
            update.levels.forEach((r, level) => words.set(r === null ? [0, 0, 0, 0] : [r.x, r.y, r.x + r.width, r.y + r.height], start + 4 + level * 4));
            batches.push({ ...batch, bindGroup: chunk.groups[i], layers, groupX: update.groupX, groupY: update.groupY, groupsX: update.groupsX, groupsY: update.groupsY, regions: update.levels, dynamicOffsets: [offset + i * slotBytes] });
        });
        this.device.queue.writeBuffer(chunk.buffer, offset, words);
        return { source: source?.texture, scratch: undefined, batches, buffers: [] };
    }
    /**
     * `colorSpace` checked against `texture`: the sRGB format an rgba8unorm or bgra8unorm texture is
     * reduced as with 'srgb', else undefined.
     */
    srgbAlias(texture, colorSpace, oddSizes) {
        if (colorSpace === undefined)
            return undefined;
        if (colorSpace !== 'srgb' && colorSpace !== 'linear')
            throw new Error(`downsampler: colorSpace must be 'srgb' or 'linear', not ${JSON.stringify(colorSpace)}.`);
        const format = texture.format;
        if (formats[format].quantization === 'srgb8') {
            if (colorSpace === 'linear')
                throw new Error(`downsampler: ${format} is an sRGB format, so its color is always sRGB; colorSpace 'linear' would contradict it.`);
            return undefined;
        }
        if (colorSpace === 'linear')
            return undefined;
        const srgb = srgbViewFormat(format);
        if (srgb === undefined)
            throw new Error(`downsampler: colorSpace 'srgb' is for rgba8unorm and bgra8unorm textures created with their sRGB format in viewFormats, not ${format}.`);
        if (oddSizes === 'spd')
            throw new Error("downsampler: oddSizes 'spd' isn't available with colorSpace 'srgb'; use 'exact' (the default) or 'box', or an sRGB-format texture.");
        if (this.outputPath(texture) === 'storage' && this.usesCompatibility(texture))
            throw new Error("downsampler: colorSpace 'srgb' can't take the compatibility path, whose scratch textures have no sRGB views (and compatibility mode has no viewFormats).");
        return srgb;
    }
    /** Prepares the batches of one plan; `region` makes it a partial update. */
    build(texture, parameters, region) {
        const buffers = [];
        const previousRegionScratch = region === null ? undefined : this.regionScratch.get(texture);
        try {
            return this.buildCompute(texture, parameters, region, buffers);
        }
        catch (error) {
            for (const buffer of buffers)
                buffer.destroy();
            if (region !== null) {
                const allocatedScratch = this.regionScratch.get(texture);
                if (allocatedScratch !== undefined && allocatedScratch !== previousRegionScratch) {
                    allocatedScratch.destroy();
                    if (previousRegionScratch === undefined)
                        this.regionScratch.delete(texture);
                    else
                        this.regionScratch.set(texture, previousRegionScratch);
                }
            }
            throw error;
        }
    }
    /** Shared resource-free topology and exact pipeline keys for warmup and execution. */
    computeTopology(texture, parameters, region, dynamic) {
        const { source, baseMipLevel, mipLevelCount, oddSizes, reduction, sourceMipLevel, srgb } = parameters;
        const format = srgb ?? texture.format;
        const dimension = bindingViewDimension(texture);
        const output = parameters.path;
        const levelsPerDispatch = output === 'buffer' && this.output === 'auto' ? this.bufferLevelsPerDispatch : this.levelsPerDispatch;
        const sourceWidth = source === undefined ? undefined : mipSize(source.texture.width, sourceMipLevel), sourceHeight = source === undefined ? undefined : mipSize(source.texture.height, sourceMipLevel);
        const copySource = source !== undefined && sourceWidth === mipSize(texture.width, baseMipLevel) && sourceHeight === mipSize(texture.height, baseMipLevel);
        const { tailMaxTile } = this;
        // Under 'spd', a resampled source is its own 1-level batch, like a copy.
        const resample = source?.resample === 'area';
        const planned = planBatches(texture.width, texture.height, { baseMipLevel, mipLevelCount, levelsPerDispatch, oddSizes, fromSource: source !== undefined, copySource: copySource || resample, tail: oddSizes !== 'spd' && this.tail, tailMaxTile, exactMinTile: this.exactTile, ...this.haloPlan(format, oddSizes) });
        const regions = region === null ? null : planRegions(planned, region.rect, texture.width, texture.height, sourceWidth, sourceHeight);
        const sourceSize = (batch) => batch.sourceMipLevel === null ? [sourceWidth, sourceHeight] : [mipSize(texture.width, batch.sourceMipLevel), mipSize(texture.height, batch.sourceMipLevel)];
        const odd = (size) => size > 1 && size % 2 === 1;
        const included = planned.map((batch, index) => {
            const external = batch.sourceMipLevel === null;
            const sourceFormat = external ? source.texture.format : format;
            // A same-size converting copy loads: a sampler at texel centers isn't exact on every
            // GPU (Intel truncates the coordinate a hair below the center and blends in 1/256 of a
            // neighbor; results/windows/correctness.md).
            // Area-weighted batches load: a resampled source (any reduction), and under 'box' the
            // averages that read an odd level, or reduce odd levels in a tail. The others are
            // the 'exact' kernels: an even step is the same 2×2 box, and folds are the same.
            const [sw, sh] = sourceSize(batch);
            const boxFirst = batch.kernel !== 'clamp' && oddSizes === 'box' && reduction === 'average' && (batch.kernel === 'tail' || odd(sw) || odd(sh));
            // A halo batch under 'box' takes area weights at its odd steps, whatever its first output's source.
            const box = boxFirst || (batch.halo !== undefined && oddSizes === 'box' && reduction === 'average');
            const area = boxFirst || (batch.kernel !== 'clamp' && external && resample);
            const access = area || (external && copySource && batch.firstMipLevel === baseMipLevel) ? 'load' : this.access(reduction, sourceFormat);
            const kernel = { format, dimension, count: batch.count, access, reduction, sourceFormat, output, kind: batch.kernel, tile: batch.tile, area, box, region: region !== null, dynamic, ...(batch.halo ? { halo: batch.halo } : {}), ...(oddSizes === 'floor' && batch.kernel !== 'clamp' ? { floor: true } : {}) };
            return { batch, index, kernel };
        }).filter(({ index }) => regions === null || regions[index].groupsX * regions[index].groupsY > 0);
        return { planned, regions, included };
    }
    warmPipelines(texture, parameters, region, dynamic, pending) {
        if (parameters.path === 'render') {
            const { baseMipLevel, mipLevelCount, oddSizes } = parameters;
            const planned = planBatches(texture.width, texture.height, { baseMipLevel, mipLevelCount, levelsPerDispatch: 1, oddSizes });
            const regions = region === null ? null : planRegions(planned, region.rect, texture.width, texture.height);
            planned.forEach((batch, index) => {
                if (regions === null || regions[index].levels[0] !== null)
                    pending.push(this.renderPipelineAsync(this.renderOptions(texture, parameters, batch.firstMipLevel)));
            });
        }
        else {
            // Dynamic encode constructs its invariant template for the whole source, including
            // pipelines for batches a particular dirty rectangle may leave untouched.
            const [width, height] = parameters.source === undefined ? [mipSize(texture.width, parameters.baseMipLevel), mipSize(texture.height, parameters.baseMipLevel)] : levelSizeOf(parameters.source);
            const discoveryRegion = dynamic ? { rect: { x: 0, y: 0, width, height }, layers: [0, texture.depthOrArrayLayers] } : region;
            const { included } = this.computeTopology(texture, parameters, discoveryRegion, dynamic);
            for (const { kernel } of included)
                pending.push(this.pipelineAsync(kernel));
            if (included.length > 0 && parameters.path === 'storage' && this.usesCompatibility(texture))
                pending.push(this.pipelineAsync(this.compatKernel(texture, region !== null)));
        }
        return { source: undefined, scratch: undefined, batches: [], buffers: [] };
    }
    buildCompute(texture, parameters, region, buffers, dynamicBindings) {
        if (parameters.path === 'render')
            return this.buildRender(texture, parameters, region);
        const { source, baseMipLevel, scratch: scratchBuffer, srgb } = parameters;
        // colorSpace 'srgb': reduced as the sRGB format, read through sRGB views (named usage: the
        // texture's STORAGE_BINDING isn't valid for an sRGB view), written through its own.
        const format = srgb ?? texture.format;
        const dimension = bindingViewDimension(texture);
        const view = (level) => texture.createView({ label: `downsampler mip ${level}`, dimension, baseMipLevel: level, mipLevelCount: 1 });
        const read = srgb === undefined ? view : (level) => texture.createView({ label: `downsampler mip ${level} (sRGB)`, format: srgb, usage: GPUTextureUsage.TEXTURE_BINDING, dimension, baseMipLevel: level, mipLevelCount: 1 });
        const output = parameters.path;
        const { planned, regions, included } = this.computeTopology(texture, parameters, region, dynamicBindings !== undefined);
        const layerCount = texture.depthOrArrayLayers;
        const layers = region?.layers ?? [0, layerCount];
        // Buffer path: one scratch buffer, sized for the largest batch, serves every
        // batch in turn (each batch's copies are recorded before the next dispatch).
        // Its layout holds every layer and whole levels, so partial updates write it
        // at the same offsets and copy their regions out.
        const bytesPerTexel = formats[format].bytesPerTexel;
        const layouts = output === 'buffer' ? planned.map(batch => outputBufferLayout(Array.from({ length: batch.count }, (_, i) => [mipSize(texture.width, batch.firstMipLevel + i), mipSize(texture.height, batch.firstMipLevel + i)]), layerCount, bytesPerTexel)) : [];
        let scratch;
        if (output === 'buffer' && included.length > 0) {
            const size = Math.max(...included.map(({ index }) => layouts[index].size));
            const limit = Math.min(this.device.limits.maxStorageBufferBindingSize, this.device.limits.maxBufferSize);
            if (size > limit)
                throw new Error(`downsampler: the buffer output path needs a ${size}-byte buffer for this texture, above this device's maxStorageBufferBindingSize / maxBufferSize (${limit}); request higher limits.`);
            // A caller's scratch buffer (EncodeOptions.scratch): checked, never destroyed here.
            if (scratchBuffer !== undefined) {
                const usage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC;
                if ((scratchBuffer.usage & usage) !== usage)
                    throw new Error('downsampler: the scratch buffer needs STORAGE and COPY_SRC usage.');
                if (scratchBuffer.size < size)
                    throw new Error(`downsampler: the scratch buffer has ${scratchBuffer.size} bytes; this chain needs ${size} (scratchSize( texture, options ) gives a size that fits).`);
                scratch = scratchBuffer;
            }
            else if (region === null)
                buffers.push(scratch = this.device.createBuffer({ label: `downsampler output ${format}`, size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }));
            else
                scratch = this.sharedScratch(texture, size);
        }
        // Compatibility mode, storage path: batches write scratch textures and read written
        // levels from them (SPEC §4). The buffer path needs neither: it reads one level per
        // dispatch and writes through copies. A partial update writes only part of each
        // scratch level, so it reads the destination, which the copies have brought up to date.
        const compat = output === 'storage' && this.usesCompatibility(texture);
        const firstWritten = source === undefined ? baseMipLevel + 1 : baseMipLevel;
        const target = compat ? (level) => this.scratchView(texture, level, dimension) : view;
        const input = (level) => compat && region === null && level >= firstWritten ? this.scratchView(texture, level, dimension) : read(level);
        // Partial updates: one uniform buffer, a 256-byte slot per region uniform (and per
        // layout uniform on the buffer path), written once: plans are cached per region.
        const slots = [];
        const slot = (words) => {
            const data = new Uint32Array(slotBytes / 4);
            data.set(words);
            slots.push(data);
            return (slots.length - 1) * slotBytes;
        };
        const regionWords = (groupX, groupY, levels) => {
            const words = [groupX, groupY, layers[0], 0];
            for (const level of levels)
                words.push(...(level === null ? [0, 0, 0, 0] : [level.x, level.y, level.x + level.width, level.y + level.height]));
            return words;
        };
        // Bind group entries that point into the uniform buffer, filled in once it exists.
        const pending = [];
        const uniformEntry = (binding, offset, size) => {
            const entry = { binding, resource: { buffer: undefined, offset, size } };
            pending.push({ entry, offset, size });
            return entry;
        };
        // Bind groups are created after the uniform buffer.
        const deferred = [];
        let batches = included.map(({ batch, index, kernel }) => {
            const external = batch.sourceMipLevel === null;
            const { access } = kernel;
            const layout = this.layout(kernel);
            const pipeline = this.pipeline(kernel);
            const entries = access === 'sample' ? [{ binding: 0, resource: this.sampler }] : [];
            entries.push({ binding: 1, resource: external ? sourceView(source, dimension, 'downsampler source') : input(batch.sourceMipLevel) });
            if (usesSrgbTable(this.kernelOptions(kernel)))
                entries.push({ binding: srgbTableBinding, resource: { buffer: srgbTable(this.device) } });
            const update = regions?.[index];
            const prepared = { ...batch, pipeline, bindGroup: undefined, output, layers };
            if (update !== undefined) {
                Object.assign(prepared, { groupX: update.groupX, groupY: update.groupY, groupsX: update.groupsX, groupsY: update.groupsY, regions: update.levels });
                if (dynamicBindings === undefined)
                    entries.push(uniformEntry(regionBinding, slot(regionWords(update.groupX, update.groupY, update.levels)), regionBytes));
            }
            if (output === 'storage') {
                for (let i = 0; i < batch.count; i++)
                    entries.push({ binding: i + 2, resource: target(batch.firstMipLevel + i) });
            }
            else {
                // The layout uniform: first-output size, then per level its offset and row stride in words and its rows.
                const levels = layouts[index].levels;
                const words = new Uint32Array(outputLayoutBytes / 4);
                words.set([batch.outputWidth, batch.outputHeight]);
                levels.forEach((level, i) => { words[4 + i] = level.offset / 4; words[12 + i] = level.bytesPerRow / 4; words[20 + i] = level.rowsPerImage; });
                if (update === undefined) {
                    const uniform = this.device.createBuffer({ label: 'downsampler output layout', size: outputLayoutBytes, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
                    buffers.push(uniform);
                    this.device.queue.writeBuffer(uniform, 0, words);
                    entries.push({ binding: outputLayoutBinding, resource: { buffer: uniform } });
                }
                else
                    entries.push(uniformEntry(outputLayoutBinding, slot(words), outputLayoutBytes));
                entries.push({ binding: outputBufferBinding, resource: { buffer: scratch } });
                // Whole levels, or each level's region of the layers in range.
                prepared.buffer = scratch;
                prepared.copies = levels.flatMap(({ offset, bytesPerRow, rowsPerImage, width, height }, i) => {
                    const mipLevel = batch.firstMipLevel + i;
                    if (update === undefined)
                        return [{ mipLevel, offset, bytesPerRow, rowsPerImage, x: 0, y: 0, width, height, layers: [0, layerCount] }];
                    const r = update.levels[i];
                    if (r === null)
                        return [];
                    return [{ mipLevel, offset: offset + (layers[0] * rowsPerImage + r.y) * bytesPerRow + r.x * bytesPerTexel, bytesPerRow, rowsPerImage, x: r.x, y: r.y, width: r.width, height: r.height, layers }];
                });
            }
            if (dynamicBindings !== undefined)
                dynamicBindings.push({ layout, entries });
            else
                deferred.push(() => { prepared.bindGroup = this.device.createBindGroup({ label: 'downsampler', layout, entries }); });
            return prepared;
        });
        if (compat)
            batches = batches.flatMap(batch => [batch, ...this.compatCopies(texture, batch, dimension, view, region === null ? null : { slot, regionWords, uniformEntry, deferred })]);
        if (slots.length > 0) {
            const uniform = this.device.createBuffer({ label: 'downsampler region', size: slots.length * slotBytes, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
            buffers.push(uniform);
            const data = new Uint32Array(slots.length * slotBytes / 4);
            slots.forEach((words, i) => data.set(words, i * slotBytes / 4));
            this.device.queue.writeBuffer(uniform, 0, data);
            for (const { entry, offset, size } of pending)
                entry.resource = { buffer: uniform, offset, size };
        }
        for (const create of deferred)
            create();
        return { source: source?.texture, scratch: scratchBuffer, batches, buffers };
    }
    /**
     * A render-path plan: per level, the pipeline for its step ('box' odd steps load with area
     * weights; others the 'exact' rule with this Downsampler's access), a bind group reading the
     * level above, and an attachment view per layer. A partial update takes each level's region
     * from the same rule as one-level batches, as the scissor.
     */
    buildRender(texture, { baseMipLevel, mipLevelCount, oddSizes, srgb }, region) {
        const format = srgb ?? texture.format;
        const dimension = bindingViewDimension(texture);
        const viewFormat = srgb === undefined ? {} : { format: srgb };
        const layers = region?.layers ?? [0, texture.depthOrArrayLayers];
        const planned = planBatches(texture.width, texture.height, { baseMipLevel, mipLevelCount, levelsPerDispatch: 1, oddSizes });
        const regions = region === null ? null : planRegions(planned, region.rect, texture.width, texture.height);
        const render = [];
        planned.forEach(({ firstMipLevel: level }, index) => {
            const scissor = regions === null ? null : regions[index].levels[0];
            if (regions !== null && scissor === null)
                return;
            const options = this.renderOptions(texture, { oddSizes, srgb }, level);
            const pipeline = this.renderPipeline(options);
            const entries = options.access === 'sample' ? [{ binding: 0, resource: this.sampler }] : [];
            // An sRGB view of colorSpace 'srgb' names its usage: the texture's STORAGE_BINDING isn't valid for it.
            entries.push({ binding: 1, resource: texture.createView({ label: `downsampler mip ${level - 1}`, dimension, baseMipLevel: level - 1, mipLevelCount: 1, ...viewFormat, ...(srgb === undefined ? {} : { usage: GPUTextureUsage.TEXTURE_BINDING }) }) });
            if (usesTables(format, this.srgbRounding))
                entries.push({ binding: srgbTableBinding, resource: { buffer: srgbTable(this.device) } });
            const bindGroup = this.device.createBindGroup({ label: 'downsampler render', layout: pipeline.getBindGroupLayout(0), entries });
            const targets = Array.from({ length: layers[1] }, (_, i) => layers[0] + i).map(layer => ({
                layer,
                view: texture.createView({ label: `downsampler mip ${level} layer ${layer}`, dimension: '2d', baseMipLevel: level, mipLevelCount: 1, baseArrayLayer: layer, arrayLayerCount: 1, ...viewFormat, ...(srgb === undefined ? {} : { usage: GPUTextureUsage.RENDER_ATTACHMENT }) })
            }));
            render.push({ pipeline, bindGroup, targets, scissor });
        });
        return { source: undefined, scratch: undefined, batches: [], buffers: [], render };
    }
    renderOptions(texture, { oddSizes, srgb }, level) {
        const format = srgb ?? texture.format;
        const odd = (size) => size > 1 && size % 2 === 1;
        const area = oddSizes === 'box' && (odd(mipSize(texture.width, level - 1)) || odd(mipSize(texture.height, level - 1)));
        return { format, dimension: bindingViewDimension(texture), access: area ? 'load' : this.access('average', format), area, f16Rounding: this.f16Rounding, srgbRounding: this.srgbRounding };
    }
    renderPipelineId(options) {
        const { format, dimension, access, area = false, f16Rounding = 'nearest', srgbRounding = 'exact' } = options;
        return `${format}:${dimension}:${access}${area ? ':box' : ''}:${f16Rounding}:${srgbRounding}`;
    }
    renderDescriptor(options) {
        const label = `downsampler render ${this.renderPipelineId(options)}`;
        const module = this.device.createShaderModule({ label, code: createRenderKernel(options) });
        const layout = this.device.createPipelineLayout({ label, bindGroupLayouts: [this.device.createBindGroupLayout({ label, entries: renderLayoutEntries(options) })] });
        return { label, layout, vertex: { module, entryPoint: 'ds_vertex' }, fragment: { module, entryPoint: 'ds_fragment', targets: [{ format: options.format }] }, primitive: { topology: 'triangle-list' } };
    }
    renderPipeline(options) {
        const id = this.renderPipelineId(options);
        let pipeline = this.renderPipelines.get(id);
        if (pipeline === undefined)
            this.renderPipelines.set(id, pipeline = this.device.createRenderPipeline(this.renderDescriptor(options)));
        return pipeline;
    }
    async renderPipelineAsync(options) {
        const id = this.renderPipelineId(options);
        const cached = this.renderPipelines.get(id);
        if (cached !== undefined && this.pipelineStates.get(cached) === 'validated')
            return cached;
        let pending = this.renderPipelinePromises.get(id);
        if (pending === undefined) {
            pending = this.device.createRenderPipelineAsync(this.renderDescriptor(options)).then(pipeline => {
                const previous = this.renderPipelines.get(id);
                if (previous !== undefined && previous !== pipeline)
                    this.pipelineStates.set(previous, 'superseded');
                this.renderPipelines.set(id, pipeline);
                this.pipelineStates.set(pipeline, 'validated');
                return pipeline;
            }).finally(() => { this.renderPipelinePromises.delete(id); });
            this.renderPipelinePromises.set(id, pending);
        }
        return pending;
    }
    /**
     * Drop cached bind groups for a destination texture (pipelines stay cached per
     * device), and destroy its buffer-path and static partial-update buffers: call it
     * after submitting work that uses them. Internal encode-region chunks are dropped
     * for GC, so their immutable slots remain valid in outstanding command buffers.
     */
    release(texture) {
        for (const plans of [this.plans, this.regionPlans, this.encodeRegionPlans]) {
            for (const plan of plans.get(texture)?.values() ?? [])
                for (const buffer of plan.buffers)
                    buffer.destroy();
            plans.delete(texture);
        }
        this.regionTemplates.delete(texture);
        this.regionScratch.get(texture)?.destroy();
        this.regionScratch.delete(texture);
        for (const scratch of this.scratch.get(texture)?.values() ?? [])
            scratch.destroy();
        this.scratch.delete(texture);
    }
    /** Whether `texture` takes the compatibility-mode path (see {@link DownsamplerOptions.compatibility}); on the buffer path it changes nothing. */
    usesCompatibility(texture) {
        return this.compatibility === 'auto' ? isCompatibilityTexture(this.device, texture) : this.compatibility;
    }
    /**
     * The buffer path's scratch buffer for partial updates of `texture`, at least `size`
     * bytes. Region plans share it (commands run in order); a larger one replaces it, and
     * the old one is left to plans that still hold it.
     */
    sharedScratch(texture, size) {
        let scratch = this.regionScratch.get(texture);
        if (scratch === undefined || scratch.size < size)
            this.regionScratch.set(texture, scratch = this.device.createBuffer({ label: `downsampler output ${texture.format} (partial updates)`, size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }));
        return scratch;
    }
    /**
     * Compatibility mode allows one view (mip range and aspect) of a texture per
     * dispatch. So a batch writes each level to a scratch texture of that
     * level's size, and one dispatch per level copies it into the destination:
     * the 1-level fold kernel on a same-size source, which reads one texel per
     * output (an exact copy; an average could turn an Inf neighbor into NaN).
     * A partial update copies only each level's region of the layers in range.
     */
    compatKernel(texture, region) {
        const format = texture.format;
        return { format, dimension: bindingViewDimension(texture), count: 1, access: 'load', reduction: 'max', sourceFormat: format, output: 'storage', kind: 'exact', tile: 8, area: false, box: false, region };
    }
    compatCopies(texture, batch, dimension, view, partial) {
        const kernel = this.compatKernel(texture, partial !== null);
        const layout = this.layout(kernel);
        const pipeline = this.pipeline(kernel);
        const tile = 8;
        return Array.from({ length: batch.count }, (_, i) => i).flatMap((i) => {
            const level = batch.firstMipLevel + i;
            const outputWidth = mipSize(texture.width, level), outputHeight = mipSize(texture.height, level);
            const entries = [{ binding: 1, resource: this.scratchView(texture, level, dimension) }, { binding: 2, resource: view(level) }];
            if (usesSrgbTable(this.kernelOptions(kernel)))
                entries.push({ binding: srgbTableBinding, resource: { buffer: srgbTable(this.device) } });
            const copy = {
                kernel: 'exact', sourceMipLevel: level, firstMipLevel: level, count: 1, outputWidth, outputHeight, tile, groupsX: Math.ceil(outputWidth / tile), groupsY: Math.ceil(outputHeight / tile), copy: true, output: 'storage',
                layers: batch.layers, pipeline, bindGroup: undefined
            };
            if (partial === null) {
                copy.bindGroup = this.device.createBindGroup({ label: 'downsampler compat copy', layout, entries });
                return [copy];
            }
            const r = batch.regions[i];
            if (r === null)
                return [];
            const groupX = Math.floor(r.x / tile), groupY = Math.floor(r.y / tile);
            Object.assign(copy, { groupX, groupY, groupsX: Math.ceil((r.x + r.width) / tile) - groupX, groupsY: Math.ceil((r.y + r.height) / tile) - groupY, regions: [r] });
            entries.push(partial.uniformEntry(regionBinding, partial.slot(partial.regionWords(groupX, groupY, [r])), regionBytes));
            partial.deferred.push(() => { copy.bindGroup = this.device.createBindGroup({ label: 'downsampler compat copy', layout, entries }); });
            return [copy];
        });
    }
    /** A view of the scratch texture for `level` of `texture` (compatibility mode), created on first use. */
    scratchView(texture, level, dimension) {
        let levels = this.scratch.get(texture);
        if (levels === undefined)
            this.scratch.set(texture, levels = new Map());
        let scratch = levels.get(level);
        if (scratch === undefined)
            levels.set(level, scratch = this.device.createTexture({
                label: `downsampler compat scratch, level ${level}`, format: texture.format,
                size: [mipSize(texture.width, level), mipSize(texture.height, level), texture.depthOrArrayLayers],
                usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING, textureBindingViewDimension: dimension
            }));
        return scratch.createView({ label: `downsampler compat scratch, level ${level}`, dimension });
    }
    /** How a batch reads a texture of `format`: folds and unfilterable formats load. */
    access(reduction, format) {
        if (reduction !== 'average')
            return 'load';
        const float32 = format.endsWith('32float') && this.device.features.has('float32-filterable');
        const known = isSupportedFormat(format) ? formats[format].filterable : !format.startsWith('depth') && !format.endsWith('32float') && !/16[us]norm$/.test(format);
        const filterable = known || float32;
        return filterable ? this.averageAccess : 'load';
    }
    /**
     * Kernel options for a batch. 'clamp' batches (`oddSizes: 'spd'`) are the
     * Reducer's 'clamp' tile kernel emitting every level.
     */
    /** Halo planning for a texture of `format` (none for integer formats, whose kernel has no halo, or 'spd'). */
    haloPlan(format, oddSizes) {
        if (!this.halo || oddSizes === 'spd' || oddSizes === 'floor' || !isSupportedFormat(format) || isIntFormat(format))
            return {};
        return { halo: true, haloMaxTexels: Math.floor(this.device.limits.maxComputeWorkgroupStorageSize / 16), haloMaxExtra: this.haloMaxExtra, haloMaxOutput: this.haloMaxOutput };
    }
    kernelOptions({ format, dimension, count, access, reduction, sourceFormat, output, kind, tile, area, box, region, halo, floor }) {
        const { f16Rounding } = this;
        const partial = { ...(region ? { region: true } : {}), ...(floor ? { floor: true } : {}) };
        if (halo !== undefined)
            return { format, dimension, count, reduction, access, sourceFormat, output, f16Rounding, tile, halo, box, area, ...partial };
        if (kind !== 'clamp')
            return { format, dimension, count, reduction, access, sourceFormat, output, f16Rounding, tile, ...(kind === 'tail' ? { tail: true } : {}), ...(box ? { box: true } : area ? { area: true } : {}), ...partial };
        return { format, dimension, edges: 'clamp', count, reduction, access, sourceFormat, output, f16Rounding, ...partial };
    }
    layout(key) {
        const { format, dimension, count, access, output, kind, region, dynamic } = key;
        // Exact and tail kernels share layouts; 'clamp' ones differ (no sampler under 'load').
        // An sRGB source or destination adds the table binding.
        const srgb = usesSrgbTable(this.kernelOptions(key));
        const id = `${format}:${dimension}:${count}:${access}:${output}${kind === 'clamp' ? ':clamp' : ''}${region ? ':region' : ''}${dynamic ? ':dynamic' : ''}${srgb ? ':srgb' : ''}`;
        let layout = this.layouts.get(id);
        if (layout === undefined)
            this.layouts.set(id, layout = this.device.createBindGroupLayout({ label: `downsampler ${id}`, entries: kernelLayoutEntries(this.kernelOptions(key)).map(entry => dynamic && entry.binding === regionBinding ? { ...entry, buffer: { ...entry.buffer, hasDynamicOffset: true } } : entry) }));
        return layout;
    }
    pipelineId(key) {
        const { format, dimension, count, access, reduction, sourceFormat, output, kind, tile, area, box, region, halo, dynamic, floor } = key;
        return `${kind}${kind === 'clamp' ? '' : tile}${box ? ':box' : area ? ':area' : ''}${floor ? ':floor' : ''}:${format}:${dimension}:${count}:${access}:${sourceFormat}:${reductionKey(reduction)}:${output}${region ? ':region' : ''}${dynamic ? ':dynamic' : ''}${halo ? `:halo${area ? 'a' : ''}${halo.x.join('.')}/${halo.y.join('.')}` : ''}`;
    }
    pipelineDescriptor(key) {
        const { format, dimension, count, access, reduction, sourceFormat, output, kind, area, box, region } = key;
        const label = `downsampler ${kind}${box ? ' box' : area ? ' area' : ''}:${format}:${dimension}:${count}:${access}:${sourceFormat}:${typeof reduction === 'string' ? reduction : 'custom'}:${output}${region ? ':region' : ''}`;
        const module = this.device.createShaderModule({ label, code: createKernel(this.kernelOptions(key)) });
        const layout = this.device.createPipelineLayout({ label, bindGroupLayouts: [this.layout(key)] });
        return { label, layout, compute: { module, entryPoint: 'main' } };
    }
    pipeline(key) {
        const id = this.pipelineId(key);
        let pipeline = this.pipelines.get(id);
        if (pipeline === undefined)
            this.pipelines.set(id, pipeline = this.device.createComputePipeline(this.pipelineDescriptor(key)));
        return pipeline;
    }
    async pipelineAsync(key) {
        const id = this.pipelineId(key);
        const cached = this.pipelines.get(id);
        if (cached !== undefined && this.pipelineStates.get(cached) === 'validated')
            return cached;
        let pending = this.pipelinePromises.get(id);
        if (pending === undefined) {
            pending = this.device.createComputePipelineAsync(this.pipelineDescriptor(key)).then(pipeline => {
                const previous = this.pipelines.get(id);
                if (previous !== undefined && previous !== pipeline)
                    this.pipelineStates.set(previous, 'superseded');
                this.pipelines.set(id, pipeline);
                this.pipelineStates.set(pipeline, 'validated');
                return pipeline;
            }).finally(() => { this.pipelinePromises.delete(id); });
            this.pipelinePromises.set(id, pending);
        }
        return pending;
    }
}
