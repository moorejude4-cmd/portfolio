import { sampledChannels } from '../core/formats.js';
import { isSumOp, scalarBlock, scalarInvocations, scalarOps, scalarSide, scalarWeightChannel, scalarWorkgroups } from '../core/scalar.js';
import { lanes, payloadCombine } from './lanes.js';
import { asTextureLevel, bindingViewDimension, levelSizeOf, sourceShapeReason, sourceTextureReason, sourceView } from './source.js';
import { checkHooks, checkToolBindings, hookArity, retireBuffers, setToolBindGroup, toolBindGroupLayout, toolBindGroupReason, toolGroupLayouts, toolPipelineLayout } from './tool.js';
/** Bytes per result written to `ScalarRun.output`: `struct { value: vec4f, weight: f32 }`. */
export const scalarResultBytes = 32;
/** Bytes per output result for `channels` (4: 32, 8: `{ value: DsWide, weight: f32 }`, 48). */
export function scalarResultSize(channels) {
    return channels === 8 ? 48 : scalarResultBytes;
}
/** Bindings of the reduction's own `@group(0)`. */
export function scalarLayoutEntries({ load, finish, dimension = '2d', combineOnly = false }) {
    const visibility = GPUShaderStage.COMPUTE;
    const entries = [
        { binding: 0, visibility, buffer: { type: 'uniform' } },
        { binding: 1, visibility, buffer: { type: 'storage' } }
    ];
    if (load === undefined && !combineOnly)
        entries.push({ binding: 2, visibility, texture: { sampleType: 'unfilterable-float', viewDimension: dimension } });
    if (finish === undefined)
        entries.push({ binding: 3, visibility, buffer: { type: 'storage' } });
    return entries;
}
/** Bytes of the `DsParams` uniform at `@group(0) @binding(0)`: six u32 words, padded to 32. */
export const scalarParamsBytes = 32;
/**
 * The `DsParams` uniform of an image run, as `ScalarReduction` writes it, for
 * tools that dispatch {@link createScalarKernel}'s WGSL themselves:
 * `{ size: vec2u, firstLayer, groupsX, partialCount, count }` = width, height,
 * the first layer, ⌈width / 16·block⌉, the workgroups per layer and the texel
 * count (the divisor of 'average' channels), then two zero words.
 * Dispatch the partials with {@link scalarWorkgroups}`( width, height, block )`
 * and the layer count as z, the combine with `( 1, 1, layers )`.
 */
export function scalarParams({ width, height, firstLayer = 0, block = scalarBlock }) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1)
        throw new Error('downsampler: width and height must be positive integers.');
    if (!Number.isInteger(firstLayer) || firstLayer < 0)
        throw new Error('downsampler: firstLayer must be an integer >= 0.');
    if (![1, 2, 4, 8].includes(block))
        throw new Error('downsampler: block must be 1, 2, 4 or 8.');
    const [groupsX, groupsY] = scalarWorkgroups(width, height, block);
    const words = new Uint32Array(scalarParamsBytes / 4);
    words.set([width, height, firstLayer, groupsX, groupsX * groupsY, width * height]);
    return words;
}
/**
 * The `DsParams` uniform of a combine-only run (`ScalarRun.partials`):
 * `partialCount` = `count` partials per layer, `count` = `texels` (0 when the
 * run has none: a 'weight' channel and no 'average'), size and groupsX unused.
 */
export function scalarCombineParams({ count, texels = 0, firstLayer = 0 }) {
    if (!Number.isInteger(count) || count < 1)
        throw new Error('downsampler: count must be a positive integer.');
    if (!Number.isInteger(texels) || texels < 0 || texels > 0xffffffff)
        throw new Error('downsampler: texels must be an integer in [ 0, 2^32 ).');
    if (!Number.isInteger(firstLayer) || firstLayer < 0)
        throw new Error('downsampler: firstLayer must be an integer >= 0.');
    const words = new Uint32Array(scalarParamsBytes / 4);
    words.set([0, 0, firstLayer, 0, count, texels]);
    return words;
}
/**
 * WGSL for both dispatches, entry points `partials` (16 × 16 invocations, one
 * workgroup per tile of 16·block texels square, z = layer) and `combine` (256
 * invocations, one workgroup per layer). See SPEC.md §4 Scalar reductions and
 * the combination order in core/scalar.ts, which the CPU oracle reproduces.
 *
 * Generator identifiers start with `ds_`; tool code should avoid that prefix.
 */
export function createScalarKernel(options = {}) {
    const { load, finish, bindings, dimension = '2d', splat = false, block = scalarBlock } = options;
    const ops = scalarOps(options.reduction, options.channels);
    if (![1, 2, 4, 8].includes(block))
        throw new Error('downsampler: block must be 1, 2, 4 or 8.');
    checkHooks({ load, finish });
    checkToolBindings(bindings);
    const weightChannel = scalarWeightChannel(ops);
    const tile = scalarSide * block;
    const array = dimension === '2d-array';
    // The value type (vec4f, or DsWide for 8 channels). An 8-channel reduction
    // without a load hook has no source to read: it only combines partials.
    const lane = lanes(ops.length);
    const { type: T, channel: ch, build, halves, join, declarations } = lane;
    const combineOnly = ops.length === 8 && load === undefined;
    const sumsOf = (from) => `vec4<bool>(${ops.slice(from, from + 4).map(op => isSumOp(op)).join(', ')})`;
    let code = `${declarations}struct DsParams {
	size: vec2u,
	firstLayer: u32,
	groupsX: u32,
	partialCount: u32,
	count: u32,
}
struct DsResult {
	value: ${T},
	weight: f32,
}
@group(0) @binding(0) var<uniform> ds_params: DsParams;
@group(0) @binding(1) var<storage, read_write> ds_partials: array<${T}>;
var<workgroup> ds_slots: array<${T}, ${scalarInvocations}>;
`;
    if (load === undefined && !combineOnly) {
        code += `@group(0) @binding(2) var ds_source: texture_2d${array ? '_array' : ''}<f32>;
fn load(texel: vec2i, layer: u32) -> vec4f {
	return textureLoad(ds_source, texel${array ? ', i32(layer)' : ''}, 0)${splat ? '.xxxx' : ''};
}
`;
    }
    if (finish === undefined)
        code += '@group(0) @binding(3) var<storage, read_write> ds_output: array<DsResult>;\n';
    if (bindings !== undefined)
        code += `\n${bindings.wgsl}\n`;
    if (load !== undefined)
        code += `\n${load}\n`;
    if (finish !== undefined)
        code += `\n${finish}\n`;
    const combine = ops.map((op, c) => op === 'min' ? `min(${ch('a', c)}, ${ch('b', c)})` : op === 'max' ? `max(${ch('a', c)}, ${ch('b', c)})` : `${ch('a', c)} + ${ch('b', c)}`);
    const sums = sumsOf(0);
    const term = ops.map((op, c) => op === 'weighted' ? `${ch('v', c)} * ${ch('v', weightChannel)}` : ch('v', c));
    // Zero the sum-like channels of a value where `condition` holds (per vec4f half).
    const zeroSums = (value, condition) => join(value.map((half, i) => `select(${half}, vec4f(0), ${sumsOf(4 * i)} & vec4<bool>(${condition}))`));
    // Payload folds (argmin/argmax with payload channels) need a comparison first.
    code += `\n${payloadCombine(ops, lane, c => combine[c]) ?? `fn ds_combine(a: ${T}, b: ${T}) -> ${T} {
	return ${build(combine)};
}
`}`;
    if (!combineOnly)
        code += ops.length === 4 ? `
// Sum-like channels of off-image texels contribute 0; min and max see the
// clamped (in-image) texel, a harmless duplicate.
fn ds_term(texel: vec2u, layer: u32) -> vec4f {
	let inside = all(texel < ds_params.size);
	let v = load(vec2i(min(texel, ds_params.size - vec2u(1))), layer);
	return select(vec4f(${term.join(', ')}), vec4f(0), ${sums} & vec4<bool>(!inside));
}
` : `
// Sum-like channels of off-image texels contribute 0; min and max see the
// clamped (in-image) texel, a harmless duplicate.
fn ds_term(texel: vec2u, layer: u32) -> DsWide {
	let inside = all(texel < ds_params.size);
	let v = load(vec2i(min(texel, ds_params.size - vec2u(1))), layer);
	return ${zeroSums([`vec4f(${term.slice(0, 4).join(', ')})`, `vec4f(${term.slice(4).join(', ')})`], '!inside')};
}
`;
    code += `
// Stride-halving tree over the workgroup's 256 slots; the total ends in slot 0.
fn ds_tree(index: u32) {
	for (var stride = ${scalarInvocations / 2}u; stride > 0u; stride >>= 1u) {
		workgroupBarrier();
		if (index < stride) { ds_slots[index] = ds_combine(ds_slots[index], ds_slots[index + stride]); }
	}
	workgroupBarrier();
}
`;
    if (!combineOnly)
        code += `
@compute @workgroup_size(${scalarSide}, ${scalarSide})
fn partials(@builtin(local_invocation_id) local: vec3u, @builtin(local_invocation_index) index: u32, @builtin(workgroup_id) group: vec3u) {
	let origin = group.xy * ${tile}u + local.xy;
	let layer = ds_params.firstLayer + group.z;
`;
    // Adjacent invocations read adjacent texels; each reads block × block of them, 16 apart.
    let names = [];
    if (!combineOnly)
        for (let jy = 0; jy < block; jy++)
            for (let jx = 0; jx < block; jx++) {
                const name = `v${jy * block + jx}`;
                code += `	let ${name} = ds_term(origin + vec2u(${jx * scalarSide}u, ${jy * scalarSide}u), layer);\n`;
                names.push(name);
            }
    for (let level = 0; !combineOnly && names.length > 1; level++) {
        const half = names.length / 2;
        const next = names.slice(0, half).map((_, i) => `t${level}_${i}`);
        for (let i = 0; i < half; i++)
            code += `	let ${next[i]} = ds_combine(${names[i]}, ${names[i + half]});\n`;
        names = next;
    }
    const layerArgument = finish !== undefined && hookArity(finish, 'finish') >= 3 ? ', ds_params.firstLayer + group.z' : '';
    const normalise = ops.map((op, c) => op === 'average' ? `${ch('total', c)} / f32(ds_params.count)` : op === 'weighted' ? `select(${ch('total', c)} / weight, 0.0, weight == 0.0)` : ch('total', c));
    if (!combineOnly)
        code += `	ds_slots[index] = ${names[0]};
	ds_tree(index);
	if (index == 0u) { ds_partials[group.z * ds_params.partialCount + group.y * ds_params.groupsX + group.x] = ds_slots[0]; }
}
`;
    code += `
@compute @workgroup_size(${scalarInvocations})
fn combine(@builtin(local_invocation_index) index: u32, @builtin(workgroup_id) group: vec3u) {
	let n = ds_params.partialCount;
	let base = group.z * n;
${ops.length === 4 ? `	var value = select(ds_partials[base + min(index, n - 1u)], vec4f(0), ${sums} & vec4<bool>(index >= n));` : `	let first = ds_partials[base + min(index, n - 1u)];
	var value = ${zeroSums(halves('first'), 'index >= n')};`}
	for (var i = index + ${scalarInvocations}u; i < n; i += ${scalarInvocations}u) { value = ds_combine(value, ds_partials[base + i]); }
	ds_slots[index] = value;
	ds_tree(index);
	if (index == 0u) {
		let total = ds_slots[0];
		let weight = ${weightChannel >= 0 ? ch('total', weightChannel) : 'f32(ds_params.count)'};
		let result = ${build(normalise)};
		${finish !== undefined ? `finish(result, weight${layerArgument});` : 'ds_output[group.z] = DsResult(result, weight);'}
	}
}
`;
    return code;
}
// Per device: compiled variants (by WGSL and both groups' layout entries, so
// equal reductions share them across instances), compiles in flight, and the
// tools' group-1 layouts (by entries, so every instance with equal bindings
// hands out the very layout its pipelines use).
const kernels = new WeakMap();
const compiling = new WeakMap();
const toolLayouts = new WeakMap();
function deviceMap(maps, device) {
    let map = maps.get(device);
    if (map === undefined)
        maps.set(device, map = new Map());
    return map;
}
/**
 * Reduce an image to one value per layer in two dispatches: per-workgroup
 * partials into a storage buffer, then one workgroup per layer combines them
 * and calls `finish` (or writes the result to a buffer). Every texel is counted
 * once at any size. Pipelines are compiled per source view dimension and
 * splat, and shared per device between equal reductions; `await warmup( run )`
 * compiles them with `createComputePipelineAsync`, so recording never compiles
 * synchronously. Bind groups and the partials buffer are cached per source
 * (or output buffer) and run shape.
 *
 * Exposure, as in FSR 3:
 * ```ts
 * const exposure = new ScalarReduction( device, {
 * 	bindings: { wgsl: '@group(1) @binding(0) var colour: texture_2d<f32>; …', entries },
 * 	load: 'fn load( texel: vec2i, layer: u32 ) -> vec4f { … log( max( luma, 6.1e-5 ) ) … }',
 * 	finish: 'fn finish( value: vec4f, weight: f32 ) { … smoothing, store … }',
 * } );
 * exposure.encodePass( pass, { width, height, bindGroup } );
 * ```
 *
 * A run with `partials` records the combine pass alone, over accumulations a
 * tool wrote (e.g. a Reducer's deepest level through its store hook): one
 * dispatch, so "Reducer levels + scalar of the same source" is two dispatches
 * with one source read.
 */
export class ScalarReduction {
    device;
    /** The options the reduction was created with. */
    options;
    /** Per-channel ops, resolved from `reduction` (4 or 8). */
    ops;
    /** Texels per invocation along each axis (the tile is 16 · block). */
    block;
    /** Bytes per partial: one vec4f, or a DsWide (32) with 8 channels. */
    partialBytes;
    /** Bytes per output result: 32, or 48 with 8 channels ({@link scalarResultSize}). */
    resultBytes;
    toolLayout;
    variants = new Map();
    combineOnly;
    groupLayouts;
    plans = new WeakMap();
    /** Every plan owner, held weakly (so caching never keeps a texture alive), for `release()` without a resource. */
    owners = [];
    constructor(device, options = {}) {
        // Renamed before 1.0: catch the old key instead of silently averaging.
        if ('reduce' in options)
            throw new Error('downsampler: ScalarReduction takes `reduction`, not `reduce`.');
        this.device = device;
        this.options = { ...options };
        this.ops = scalarOps(options.reduction, options.channels);
        this.block = options.block ?? scalarBlock;
        const { maxComputeInvocationsPerWorkgroup: invocations, maxComputeWorkgroupSizeX: sizeX } = device.limits;
        if (invocations < scalarInvocations || sizeX < scalarInvocations)
            throw new Error(`downsampler: a ScalarReduction needs workgroups of ${scalarInvocations} invocations (${scalarInvocations} wide); this device allows ${invocations} (maxComputeInvocationsPerWorkgroup) and ${sizeX} wide (maxComputeWorkgroupSizeX). Compatibility-mode devices default to 128: request more (requiredLimits( adapter ) from downsampler/webgpu).`);
        this.partialBytes = this.ops.length * 4;
        this.resultBytes = scalarResultSize(this.ops.length);
        createScalarKernel(options); // validates
        if (options.bindings !== undefined) {
            const layouts = deviceMap(toolLayouts, device);
            const key = JSON.stringify(options.bindings.entries);
            let layout = layouts.get(key);
            if (layout === undefined)
                layouts.set(key, layout = toolBindGroupLayout(device, 'downsampler scalar tool', options.bindings));
            this.toolLayout = layout;
        }
    }
    /** Workgroups of the partials dispatch for an image: [ x, y, layers ]. */
    workgroups(width, height, layers = 1) {
        return [...scalarWorkgroups(width, height, this.block), layers];
    }
    /** Bytes the partials buffer needs: one vec4f (DsWide) per workgroup and layer. */
    partialsBytes(width, height, layers = 1) {
        const [x, y] = scalarWorkgroups(width, height, this.block);
        return x * y * layers * this.partialBytes;
    }
    /**
     * WGSL, `@group(0)` layout and pipelines for a source shape, for tools that
     * dispatch themselves. Compiles with the synchronous `createComputePipeline`
     * unless this variant is already compiled: by {@link ScalarReduction.kernelAsync}
     * or {@link ScalarReduction.warmup}, here or in an equal reduction on the device.
     */
    kernel(shape = {}) {
        const resolved = this.variant(shape);
        let variant = this.variants.get(resolved.key);
        if (variant === undefined)
            this.variants.set(resolved.key, variant = this.asKernel(resolved, this.compiled(this.kernelRecipe(resolved))));
        return variant;
    }
    /**
     * {@link ScalarReduction.kernel}, compiled with `createComputePipelineAsync`.
     * Once it resolves, `kernel`, `encode`, `encodePass` and `prepare` for this
     * source shape compile nothing. Concurrent calls, and equal reductions on the
     * same device, share one compile; a variant already compiled (even
     * synchronously) is returned as is; a rejected compile isn't cached.
     */
    async kernelAsync(shape = {}) {
        const resolved = this.variant(shape);
        const cached = this.variants.get(resolved.key);
        if (cached !== undefined)
            return cached;
        const compiled = await this.compiledAsync(this.kernelRecipe(resolved));
        let variant = this.variants.get(resolved.key);
        if (variant === undefined)
            this.variants.set(resolved.key, variant = this.asKernel(resolved, compiled));
        return variant;
    }
    /**
     * The combine pass alone (entry point `combine` of the same WGSL), with a
     * group 0 that has no source texture, for combine-only runs and tools that
     * dispatch them themselves. Compiles synchronously unless
     * {@link ScalarReduction.combineKernelAsync} (or `warmup`) already did.
     */
    combineKernel() {
        if (this.combineOnly !== undefined)
            return this.combineOnly;
        const { layout, combine, wgsl } = this.compiled(this.combineRecipe());
        return this.combineOnly = { layout, combine, wgsl };
    }
    /** {@link ScalarReduction.combineKernel}, compiled with `createComputePipelineAsync` (as {@link ScalarReduction.kernelAsync}). */
    async combineKernelAsync() {
        if (this.combineOnly !== undefined)
            return this.combineOnly;
        const { layout, combine, wgsl } = await this.compiledAsync(this.combineRecipe());
        return this.combineOnly ??= { layout, combine, wgsl };
    }
    /**
     * Compile, with `createComputePipelineAsync`, the pipelines `encode( run )`
     * uses: the combine pass for a combine-only run (or a reduction that only
     * combines), else both passes for the run's source shape (view dimension,
     * and splat for single-channel formats; a load hook has one shape). Only
     * `source` and `partials` are read, so `warmup()` covers a load hook or a
     * multi-channel '2d' source. Creates no buffers or bind groups. Once it
     * resolves, `encode`, `encodePass`, `prepare` and `kernel` for that shape
     * never compile synchronously (SPEC.md §4 Scalar reductions, Compiling).
     */
    async warmup(run = {}) {
        if (run.partials !== undefined || this.combinesOnly)
            await this.combineKernelAsync();
        else
            await this.kernelAsync(this.shapeOf(this.sourceTexture(run)));
    }
    /** The source shape a run's texture takes: its binding view dimension, and splat for single-channel formats. */
    shapeOf(texture) {
        return { dimension: texture === undefined ? '2d' : bindingViewDimension(texture), splat: texture !== undefined && sampledChannels(texture.format) === 1 };
    }
    /** A source shape with its defaults (a load hook has one: '2d', no splat). */
    variant({ dimension = '2d', splat = false }) {
        if (this.combinesOnly)
            throw new Error('downsampler: an 8-channel reduction without a load hook only combines partials; use combineKernel().');
        if (this.options.load !== undefined)
            dimension = '2d', splat = false;
        return { key: `${dimension}:${splat}`, dimension, splat };
    }
    kernelRecipe({ key, dimension, splat }) {
        const wgsl = createScalarKernel({ ...this.options, dimension, splat });
        const entries = scalarLayoutEntries({ ...this.options, dimension });
        return { label: `downsampler scalar ${this.ops.join(',')} ${key}`, wgsl, entries, entryPoints: ['partials', 'combine'] };
    }
    combineRecipe() {
        // The combine entry point never reads the source, so any variant's WGSL serves.
        const wgsl = createScalarKernel(this.options);
        const entries = scalarLayoutEntries({ ...this.options, combineOnly: true });
        return { label: `downsampler scalar ${this.ops.join(',')} combine-only`, wgsl, entries, entryPoints: ['combine'] };
    }
    asKernel({ dimension, splat }, { layout, wgsl, partials, combine }) {
        return { dimension, splat, layout, wgsl, partials: partials, combine };
    }
    /** Per-device cache key: the WGSL and both groups' layout entries decide a pipeline. */
    deviceKey(recipe) {
        return JSON.stringify([recipe.entryPoints, recipe.wgsl, recipe.entries, this.options.bindings?.entries ?? null]);
    }
    /** Group 0, the pipeline layout and the pipeline descriptors of a recipe (creating these compiles nothing). */
    descriptors(recipe) {
        const { label, wgsl, entries, entryPoints } = recipe;
        const single = entryPoints.length === 1;
        const layout = this.device.createBindGroupLayout({ label, entries });
        // Created in the order 0.1.0 created them (combine-only: the module first).
        const module = single ? this.device.createShaderModule({ label, code: wgsl }) : undefined;
        const pipelineLayout = toolPipelineLayout(this.device, label, layout, this.toolLayout);
        const shared = module ?? this.device.createShaderModule({ label, code: wgsl });
        // A single entry point keeps the recipe's label (the combine-only pipeline's name).
        const pipelines = entryPoints.map(entryPoint => ({ label: single ? label : `${label} ${entryPoint}`, layout: pipelineLayout, compute: { module: shared, entryPoint } }));
        return { layout, pipelines };
    }
    assemble(recipe, layout, pipelines) {
        return recipe.entryPoints.length > 1 ? { layout, wgsl: recipe.wgsl, partials: pipelines[0], combine: pipelines[1] } : { layout, wgsl: recipe.wgsl, combine: pipelines[0] };
    }
    /** The compiled recipe from the device cache, or compiled now with `createComputePipeline`. */
    compiled(recipe) {
        const cache = deviceMap(kernels, this.device);
        const key = this.deviceKey(recipe);
        let compiled = cache.get(key);
        if (compiled === undefined) {
            const { layout, pipelines } = this.descriptors(recipe);
            cache.set(key, compiled = this.assemble(recipe, layout, pipelines.map(descriptor => this.device.createComputePipeline(descriptor))));
        }
        return compiled;
    }
    /** The compiled recipe from the device cache, or compiled with `createComputePipelineAsync`, one compile per key in flight. */
    compiledAsync(recipe) {
        const key = this.deviceKey(recipe);
        const cached = deviceMap(kernels, this.device).get(key);
        if (cached !== undefined)
            return Promise.resolve(cached);
        const inFlight = deviceMap(compiling, this.device);
        let pending = inFlight.get(key);
        if (pending === undefined) {
            const { layout, pipelines } = this.descriptors(recipe);
            pending = Promise.all(pipelines.map(descriptor => this.device.createComputePipelineAsync(descriptor))).then(compiled => {
                // A synchronous compile that finished first stays: plans may already hold its pipelines.
                const cache = deviceMap(kernels, this.device);
                const existing = cache.get(key);
                if (existing !== undefined)
                    return existing;
                const result = this.assemble(recipe, layout, compiled);
                cache.set(key, result);
                return result;
            }).finally(() => { inFlight.delete(key); });
            inFlight.set(key, pending);
        }
        return pending;
    }
    /**
     * `[ group 0, group 1 ]`, as `Reducer.bindGroupLayouts`: create the tool's bind group for
     * the hooks from index 1 (present with `bindings`; every variant's pipeline uses this very
     * layout). Group 0 is the reduction's own: here the layout of a '2d' source (or of a load
     * hook, or combine-only), equal to `kernel().layout`; other source shapes have their own
     * (`kernel( { dimension } ).layout`). Creating it compiles nothing.
     */
    get bindGroupLayouts() {
        if (this.groupLayouts === undefined) {
            const group0 = this.device.createBindGroupLayout({ label: `downsampler scalar ${this.ops.join(',')} group 0`, entries: scalarLayoutEntries({ ...this.options, dimension: '2d', combineOnly: this.combinesOnly }) });
            this.groupLayouts = toolGroupLayouts(group0, this.toolLayout);
        }
        return this.groupLayouts;
    }
    /** An 8-channel reduction without a load hook: it has no source, so it takes combine-only runs only. */
    get combinesOnly() {
        return this.ops.length === 8 && this.options.load === undefined;
    }
    /** Why a run can't be recorded, or null. */
    unsupportedReason(run) {
        const { load, finish, bindings } = this.options;
        // Renamed before 1.0 (one source shape for every class): catch the old keys instead of ignoring them.
        for (const key of ['texture', 'mipLevel', 'size'])
            if (run[key] !== undefined)
                return `a ScalarRun takes \`source\` (a texture or { texture, mipLevel }) and \`width\`/\`height\`, not \`${key}\``;
        const combineOnly = run.partials !== undefined;
        if (!combineOnly && this.combinesOnly)
            return 'an 8-channel reduction without a load hook only combines partials (a run needs `partials`)';
        if (combineOnly) {
            const reason = this.partialsReason(run);
            if (reason !== null)
                return reason;
        }
        else if (run.texels !== undefined)
            return '`texels` belongs to a combine-only run (with `partials`)';
        else if (load === undefined) {
            if (run.source === undefined)
                return 'a run needs a source texture (or the reduction a load hook, or the run partials)';
            const reason = sourceShapeReason(run.source) ?? sourceTextureReason(asTextureLevel(run.source));
            if (reason !== null)
                return reason;
            const [sw, sh] = levelSizeOf(asTextureLevel(run.source));
            if ((run.width !== undefined && run.width !== sw) || (run.height !== undefined && run.height !== sh))
                return `width and height (${run.width}×${run.height}) must match the source level (${sw}×${sh}), or be left out`;
        }
        else {
            if (run.source !== undefined)
                return 'a reduction with a load hook reads its own bindings, not a source texture';
            if (run.width === undefined || run.height === undefined)
                return 'a reduction with a load hook needs the run\'s width and height';
        }
        const [first, count] = this.layers(run);
        if (!Number.isInteger(first) || !Number.isInteger(count) || first < 0 || count < 1)
            return 'layers must be [ first >= 0, count >= 1 ]';
        const limit = this.device.limits.maxComputeWorkgroupsPerDimension;
        if (!combineOnly) {
            const [width, height] = this.size(run);
            if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1)
                return 'width and height must be positive integers';
            const texture = this.sourceTexture(run);
            if (texture !== undefined && first + count > texture.depthOrArrayLayers)
                return 'layers are outside the source texture';
            const [x, y] = scalarWorkgroups(width, height, this.block);
            if (x > limit || y > limit)
                return 'too many workgroups for this device';
        }
        else if (run.partials.count * count * this.partialBytes > (run.partials.buffer.size - (run.partials.offset ?? 0)))
            return 'the partials buffer is too small for its count and layers';
        if (count > limit)
            return 'too many workgroups for this device';
        const toolReason = toolBindGroupReason(bindings !== undefined, run.bindGroup, 'this reduction', { strict: false });
        if (toolReason !== null)
            return toolReason;
        if (finish === undefined) {
            if (run.output === undefined)
                return 'without a finish hook, a run needs an output buffer';
            const offset = run.output.offset ?? 0;
            const alignment = this.device.limits.minStorageBufferOffsetAlignment;
            if (!Number.isInteger(offset) || offset < 0 || offset % alignment !== 0)
                return `output offset must be a multiple of ${alignment} (minStorageBufferOffsetAlignment)`;
            if ((run.output.buffer.usage & GPUBufferUsage.STORAGE) === 0)
                return 'output buffer needs STORAGE usage';
            if (offset + count * this.resultBytes > run.output.buffer.size)
                return 'output buffer is too small';
        }
        return null;
    }
    /** Record the dispatches (both, or the combine alone for a run with `partials`), each in its own compute pass. */
    encode(encoder, run) {
        const prepared = this.prepare(run);
        for (const step of this.steps(prepared)) {
            const pass = encoder.beginComputePass({ label: `downsampler scalar ${step}` });
            this.dispatch(pass, prepared, step);
            pass.end();
        }
    }
    /**
     * Record the dispatches into a compute pass the caller owns. Dispatches are
     * separate usage scopes, so the combine reads what the partials (or the
     * tool's dispatch before it) wrote. Leaves the pass's pipeline and bind
     * groups changed.
     */
    encodePass(pass, run) {
        const prepared = this.prepare(run);
        for (const step of this.steps(prepared))
            this.dispatch(pass, prepared, step);
    }
    /**
     * What `encodePass` records for a run, for tools that dispatch it
     * themselves: both pipelines (`partials` is null for a combine-only run), the
     * group-0 bind group, the run's group 1 and both workgroup counts. Validates
     * like `encode` and throws with {@link ScalarReduction.unsupportedReason}.
     * Cached per resource and run shape (see {@link ScalarReduction.release}).
     */
    prepare(run) {
        const reason = this.unsupportedReason(run);
        if (reason !== null)
            throw new Error(`downsampler: ${reason}.`);
        const plan = this.plan(run);
        return {
            partials: plan.partialsPipeline, combine: plan.combine, bindGroup: plan.bindGroup, toolBindGroup: run.bindGroup,
            workgroups: plan.workgroups, combineWorkgroups: [1, 1, plan.workgroups[2]]
        };
    }
    /**
     * Drop the cached plans of a source texture, partials buffer or output
     * buffer (without one: every plan), and destroy the uniform and partials
     * buffers the reduction created for them, never `resource` itself nor any
     * other buffer of yours. Call it after submitting the last work that uses
     * them. Plans are also kept for at most 4 run shapes per resource; older ones
     * are dropped and their buffers destroyed once the queue has finished the
     * work submitted so far.
     */
    release(resource) {
        const owners = resource !== undefined ? [resource] : this.owners.map(owner => owner.deref()).filter(owner => owner !== undefined);
        for (const owner of owners) {
            for (const plan of this.plans.get(owner) ?? [])
                for (const buffer of plan.owned)
                    buffer.destroy();
            this.plans.delete(owner);
        }
        if (resource === undefined)
            this.owners = [];
    }
    steps(prepared) {
        return prepared.partials === null ? ['combine'] : ['partials', 'combine'];
    }
    dispatch(pass, prepared, step) {
        pass.setPipeline(prepared[step]);
        pass.setBindGroup(0, prepared.bindGroup);
        setToolBindGroup(pass, prepared.toolBindGroup);
        const [x, y, z] = step === 'partials' ? prepared.workgroups : prepared.combineWorkgroups;
        pass.dispatchWorkgroups(x, y, z);
    }
    /** Checks the combine-only part of a run. */
    partialsReason(run) {
        const { buffer, offset = 0, count } = run.partials;
        if (run.source !== undefined || run.width !== undefined || run.height !== undefined)
            return 'a combine-only run (with `partials`) takes no source, width or height';
        if (!Number.isInteger(count) || count < 1)
            return 'partials.count must be a positive integer';
        if ((buffer.usage & GPUBufferUsage.STORAGE) === 0)
            return 'the partials buffer needs STORAGE usage';
        const alignment = this.device.limits.minStorageBufferOffsetAlignment;
        if (!Number.isInteger(offset) || offset < 0 || offset % alignment !== 0)
            return `partials.offset must be a multiple of ${alignment} (minStorageBufferOffsetAlignment)`;
        const texels = run.texels;
        const needsTexels = this.ops.includes('average') || scalarWeightChannel(this.ops) < 0;
        if (texels === undefined ? needsTexels : !Number.isInteger(texels) || texels < 1 || texels > 0xffffffff)
            return needsTexels ? 'a combine-only run without a \'weight\' channel, or with \'average\' channels, needs `texels` (the texel count behind the partials)' : 'texels must be a positive integer';
        return null;
    }
    size(run) {
        return run.source === undefined ? [run.width ?? 0, run.height ?? 0] : levelSizeOf(asTextureLevel(run.source));
    }
    sourceTexture(run) {
        return run.source === undefined ? undefined : asTextureLevel(run.source).texture;
    }
    layers(run) {
        return run.layers !== undefined ? [run.layers[0], run.layers[1]] : [0, this.sourceTexture(run)?.depthOrArrayLayers ?? 1];
    }
    /** Bind groups and uniforms cached per owner (texture, partials or output buffer), a few shapes each. */
    cachedPlan(owner, find, make) {
        let plans = this.plans.get(owner);
        if (plans === undefined) {
            this.plans.set(owner, plans = []);
            if (this.owners.length >= 64)
                this.owners = this.owners.filter(ref => ref.deref() !== undefined && this.plans.has(ref.deref()));
            this.owners.push(new WeakRef(owner));
        }
        const cached = plans.find(find);
        if (cached !== undefined)
            return cached;
        const plan = make();
        // A few shapes per owner (e.g. a resize); the oldest is dropped.
        plans.push(plan);
        if (plans.length > 4)
            retireBuffers(this.device, plans.shift().owned);
        return plan;
    }
    outputEntry(run, layers) {
        const { output } = run;
        return output !== undefined && this.options.finish === undefined ? [{ binding: 3, resource: { buffer: output.buffer, offset: output.offset ?? 0, size: layers * this.resultBytes } }] : [];
    }
    params(values) {
        const params = this.device.createBuffer({ label: 'downsampler scalar params', size: scalarParamsBytes, usage: GPUBufferUsage.UNIFORM, mappedAtCreation: true });
        new Uint32Array(params.getMappedRange()).set(values);
        params.unmap();
        return params;
    }
    plan(run) {
        const { output } = run;
        const source = run.source === undefined ? undefined : asTextureLevel(run.source);
        const texture = source?.texture;
        const [first, count] = this.layers(run);
        const offset = output?.offset ?? 0;
        if (run.partials !== undefined) {
            const { buffer, offset: partialsOffset = 0, count: partialCount } = run.partials;
            const texels = run.texels ?? 0;
            const key = `partials:${partialCount}:${partialsOffset}:${texels}:${first}:${count}:${offset}`;
            return this.cachedPlan(buffer, plan => plan.key === key && plan.output === output?.buffer, () => {
                const kernel = this.combineKernel();
                const params = this.params(scalarCombineParams({ count: partialCount, texels, firstLayer: first }));
                const entries = [{ binding: 0, resource: { buffer: params } }, { binding: 1, resource: { buffer, offset: partialsOffset, size: partialCount * count * this.partialBytes } }, ...this.outputEntry(run, count)];
                return {
                    key, texture: undefined, output: output?.buffer, partials: buffer, params, owned: [params], partialsPipeline: null, combine: kernel.combine,
                    bindGroup: this.device.createBindGroup({ label: 'downsampler scalar combine-only', layout: kernel.layout, entries }),
                    workgroups: [0, 0, count]
                };
            });
        }
        const [width, height] = this.size(run);
        const mipLevel = source?.mipLevel ?? 0;
        const key = `${width}:${height}:${first}:${count}:${mipLevel}:${offset}`;
        return this.cachedPlan(texture ?? output?.buffer ?? this, plan => plan.key === key && plan.texture === texture && plan.output === output?.buffer, () => {
            const shape = this.shapeOf(texture);
            const variant = this.kernel(shape);
            const [groupsX, groupsY] = scalarWorkgroups(width, height, this.block);
            const params = this.params(scalarParams({ width, height, firstLayer: first, block: this.block }));
            const partials = this.device.createBuffer({ label: 'downsampler scalar partials', size: this.partialsBytes(width, height, count), usage: GPUBufferUsage.STORAGE });
            const entries = [{ binding: 0, resource: { buffer: params } }, { binding: 1, resource: { buffer: partials } }];
            if (source !== undefined)
                entries.push({ binding: 2, resource: sourceView(source, shape.dimension, 'downsampler scalar source') });
            entries.push(...this.outputEntry(run, count));
            return {
                key, texture, output: output?.buffer, partials, params, owned: [params, partials], partialsPipeline: variant.partials, combine: variant.combine,
                bindGroup: this.device.createBindGroup({ label: 'downsampler scalar', layout: variant.layout, entries }),
                workgroups: [groupsX, groupsY, count]
            };
        });
    }
}
