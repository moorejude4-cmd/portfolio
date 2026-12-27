/**
 * Sources, one shape for every class (SPEC.md §5 Sources): `Downsampler`'s
 * `source`, `Reducer`'s and `ScalarReduction`'s take a `GPUTexture` (its level
 * 0) or a {@link TextureLevel}, and pass the same checks here.
 */
import { sampleKind } from '../core/formats.js';
/** `source` as `{ texture, mipLevel }`, the level filled in (0 for a bare texture). */
export function asTextureLevel(source) {
    return 'texture' in source ? { texture: source.texture, mipLevel: source.mipLevel ?? 0 } : { texture: source, mipLevel: 0 };
}
/** Why `source` is neither a GPUTexture nor `{ texture, mipLevel? }`, or null. */
export function sourceShapeReason(source, name = 'source') {
    if (source === null || typeof source !== 'object')
        return `${name} must be a GPUTexture or { texture, mipLevel }`;
    if ('texture' in source && (source.texture === null || typeof source.texture !== 'object'))
        return `${name}.texture must be a GPUTexture`;
    return null;
}
/**
 * Why level `mipLevel` of `texture` can't be read as a source, or null: a 2D,
 * single-sampled texture of the sample kind wanted (float-sampleable by default,
 * depth too, through its depth aspect) with TEXTURE_BINDING usage, a 2d or
 * 2d-array binding view dimension (compatibility mode), and the level inside the
 * texture. `name` starts the reason ('source').
 */
export function sourceTextureReason({ texture, mipLevel }, name = 'source', { kind = 'float', mismatch } = {}) {
    if (texture.dimension !== '2d')
        return `${name} dimension ${texture.dimension} is not supported`;
    const viewDimension = texture.textureBindingViewDimension;
    if (viewDimension !== undefined && viewDimension !== '2d' && viewDimension !== '2d-array')
        return `${name} textureBindingViewDimension ${viewDimension} is not supported`;
    if (texture.sampleCount !== 1)
        return `multisampled ${name}s are not supported (resolve first)`;
    if ((texture.usage & GPUTextureUsage.TEXTURE_BINDING) === 0)
        return `${name} needs TEXTURE_BINDING usage`;
    if (texture.format === 'stencil8' || sampleKind(texture.format) !== kind)
        return mismatch?.(texture.format) ?? `${name} format ${texture.format} is not ${kind === 'float' ? 'float-sampleable' : `a ${kind} integer format`}`;
    if (!Number.isInteger(mipLevel) || mipLevel < 0 || mipLevel >= texture.mipLevelCount)
        return `${name} mipLevel ${mipLevel} is outside the ${name} texture (${texture.mipLevelCount} level${texture.mipLevelCount === 1 ? '' : 's'})`;
    return null;
}
/** The size of level `mipLevel` of `texture`. */
export function levelSizeOf({ texture, mipLevel }) {
    return [Math.max(1, texture.width >> mipLevel), Math.max(1, texture.height >> mipLevel)];
}
/**
 * The view dimension `texture` is bound with: its `textureBindingViewDimension`
 * where defined (compatibility mode), else '2d-array' for several layers.
 */
export function bindingViewDimension(texture) {
    const viewDimension = texture.textureBindingViewDimension;
    return viewDimension ?? (texture.depthOrArrayLayers > 1 ? '2d-array' : '2d');
}
/** A one-level view of a source for `textureLoad`/sampling; depth-stencil formats through their depth aspect. */
export function sourceView({ texture, mipLevel }, dimension, label) {
    const aspect = texture.format.includes('stencil') ? 'depth-only' : 'all';
    return texture.createView({ label, dimension, baseMipLevel: mipLevel, mipLevelCount: 1, aspect });
}
