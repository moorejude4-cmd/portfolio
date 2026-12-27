/**
 * Reductions: how a footprint of source texels becomes one output texel.
 *
 * Under the 'exact' edge policy (mip chains, `Downsampler`):
 * - 'average' is a normalized-coordinate bilinear sample at the output texel
 *   center (an exact 2×2 box for even sizes), matching render-pass mipmaps.
 * - Every other reduction is a fold over the texels the output covers, with a
 *   binary `reduce` that must be associative, commutative and idempotent (a
 *   semilattice, like min, max or bitwise or). Idempotence makes duplicated reads
 *   (clamped unit dimensions) and overlapping odd footprints harmless.
 *
 * Under the tile edge policies ('zero-weight', 'clamp'; `Reducer`), output
 * texel x of level l reduces the 2^l × 2^l block of source texels it covers,
 * channel by channel (see `ChannelOp`). Sums stay unnormalized until a level is
 * emitted. See SPEC.md §14.1.
 */
/**
 * The payload folds in a list of channel ops: each 'argmin' or 'argmax' key
 * with the run of 'payload' channels right after it. Throws for a 'payload'
 * that doesn't follow a key or another payload.
 *
 * The fold is the lexicographic min (argmin) of (key, payload₁, payload₂, …),
 * or for argmax the max of the key and then the min of the payload: a total
 * order, so it is associative, commutative and idempotent, and the same at any
 * tree shape, edge policy or kernel width. Ties on the key go to the smaller
 * payload; a tool that wants ties broken by position puts a texel index in the
 * first payload channel. Keys and payloads must not be NaN (comparisons with
 * NaN are false, which makes the winner order-dependent); −0 and +0 compare
 * equal, so which of them is returned depends on the order.
 */
export function payloadGroups(ops) {
    const groups = [];
    ops.forEach((op, c) => {
        if (op === 'argmin' || op === 'argmax')
            groups.push({ key: c, kind: op, payload: [] });
        else if (op === 'payload') {
            const group = groups[groups.length - 1];
            const previous = group === undefined ? -1 : group.payload.length > 0 ? group.payload[group.payload.length - 1] : group.key;
            if (group === undefined || previous !== c - 1)
                throw new Error(`downsampler: a 'payload' channel (${c}) must follow an 'argmin' or 'argmax' key, or another payload of it; got ${JSON.stringify(ops)}.`);
            group.payload.push(c);
        }
    });
    return groups;
}
/**
 * Does vector `a` win over `b` in a payload fold (`at( vector, channel )` reads
 * a value)? The CPU form of the kernels' `ds_winsN`.
 */
export function payloadWins(group, at) {
    const ka = at('a', group.key), kb = at('b', group.key);
    if (ka !== kb)
        return group.kind === 'argmin' ? ka < kb : ka > kb;
    for (const c of group.payload) {
        const pa = at('a', c), pb = at('b', c);
        if (pa !== pb)
            return pa < pb;
    }
    return true;
}
const channelOps = ['sum', 'average', 'min', 'max', 'weight', 'weighted', 'argmin', 'argmax', 'payload'];
export function isBuiltinReduction(value) {
    return value === 'average' || value === 'min' || value === 'max' || value === 'minmax';
}
export function isChannelOps(value) {
    return Array.isArray(value);
}
/** Sums, channel ops and custom sums are defined only under the tile edge policies. */
export function needsTileEdges(reduction) {
    return reduction === 'sum' || isChannelOps(reduction) || (typeof reduction === 'object' && reduction !== null && reduction.kind === 'sum');
}
function checkKind(kind) {
    if (kind === undefined)
        return 'fold';
    if (kind !== 'fold' && kind !== 'sum' && kind !== 'ordered')
        throw new Error(`downsampler: custom reduction kind must be 'fold', 'sum' or 'ordered', got ${JSON.stringify(kind)}.`);
    return kind;
}
/** Is this a custom ordered fold (`kind: 'ordered'`)? */
export function isOrderedFold(reduction) {
    return typeof reduction === 'object' && reduction !== null && !Array.isArray(reduction) && reduction.kind === 'ordered';
}
/** Validates a channel count (4 or 8). */
export function checkChannels(channels) {
    if (channels !== 4 && channels !== 8)
        throw new Error(`downsampler: channels must be 4 (one vec4f per texel) or 8 (two, DsWide), got ${JSON.stringify(channels)}.`);
    return channels;
}
/**
 * Validates a tile reduction and expands builtins to channel ops. `channels`
 * (4 or 8) sizes builtins and custom reductions; channel ops set it by their
 * length, and must agree with it when it is given.
 */
export function resolveReduction(reduction, channels) {
    if (isChannelOps(reduction)) {
        if ((reduction.length !== 4 && reduction.length !== 8) || !reduction.every(op => channelOps.includes(op)))
            throw new Error(`downsampler: per-channel reductions are four of ${channelOps.join(', ')} (or eight, for 8-channel accumulators); got ${JSON.stringify(reduction)}.`);
        if (channels !== undefined && channels !== reduction.length)
            throw new Error(`downsampler: ${reduction.length} channel ops, but channels is ${channels}.`);
        const weights = reduction.filter(op => op === 'weight').length;
        if (weights > 1)
            throw new Error('downsampler: at most one channel can be the \'weight\'.');
        if (weights === 0 && reduction.includes('weighted'))
            throw new Error('downsampler: \'weighted\' channels need a \'weight\' channel.');
        payloadGroups(reduction);
        return { ops: reduction, channels: reduction.length };
    }
    const count = checkChannels(channels ?? 4);
    if (reduction === 'minmax')
        return { ops: Array.from({ length: count }, (_, c) => c % 2 === 0 ? 'min' : 'max'), channels: count };
    if (isBuiltinReduction(reduction) || reduction === 'sum')
        return { ops: Array(count).fill(reduction), channels: count };
    if (typeof reduction !== 'object' || reduction === null)
        throw new Error(`downsampler: unknown reduction ${JSON.stringify(reduction)}.`);
    if ('wgsl' in reduction)
        reductionKey(reduction);
    else if (typeof reduction.reference !== 'function')
        throw new Error('downsampler: a reference custom reduction needs a `reference` function.');
    const kind = checkKind(reduction.kind);
    if (kind === 'ordered')
        throw new Error(`downsampler: an ordered fold (kind 'ordered') is a Downsampler reduction with oddSizes 'floor'; tile reductions (a Reducer, scalar reductions) pair texels in no fixed order.`);
    return { custom: kind, channels: count };
}
/** Validates a reduction and returns a stable cache key for it. */
export function reductionKey(reduction) {
    if (isBuiltinReduction(reduction) || reduction === 'sum')
        return reduction;
    if (isChannelOps(reduction)) {
        resolveReduction(reduction);
        return `ops:${reduction.join(',')}`;
    }
    if (typeof reduction !== 'object' || reduction === null || typeof reduction.wgsl !== 'string')
        throw new Error(`downsampler: unknown reduction ${JSON.stringify(reduction)}.`);
    if (!/\bfn\s+reduce\s*\(/.test(reduction.wgsl))
        throw new Error('downsampler: a custom reduction must define `fn reduce(a: vec4f, b: vec4f) -> vec4f` (`DsWide` with 8 channels).');
    const kind = checkKind(reduction.kind);
    return kind === 'fold' ? `custom:${reduction.wgsl}` : `custom-${kind}:${reduction.wgsl}`;
}
/** The builtin fold for one channel: minmax takes the min of even channels and the max of odd ones. */
export function foldChannel(reduction, a, b, channel) {
    if (reduction === 'min' || (reduction === 'minmax' && channel % 2 === 0))
        return Math.min(a, b);
    return Math.max(a, b);
}
/**
 * Source texels of output texel `x` along one axis under floor footprints
 * (`oddSizes: 'floor'`), inclusive: `2x` and `2x + 1`, clamped to the source.
 * The last row or column of an odd size belongs to no output texel.
 */
export function floorFootprint(x, size) {
    return [Math.min(2 * x, size - 1), Math.min(2 * x + 1, size - 1)];
}
/**
 * Source texels covered by output texel `x` along one axis, inclusive: `2x` and
 * `2x + 1`, plus `2x + 2` when the source size is odd (the output then spans
 * 2 + 1/n source texels), clamped to the source. This is the conservative rule
 * min/max (Hi-Z) needs.
 */
export function footprint(x, size) {
    const first = Math.min(2 * x, size - 1);
    return [first, Math.min(2 * x + 1 + (size & 1), size - 1)];
}
