import { Matrix4, Vector3, MathUtils } from './vendor/three.module.js';
export const latitude = 39.09778, longitude = -94.58222;
// NAD83 / UTM 15N. The original Blender grid uses east as X and south as Z.
const east = 363177.9693332832 - 363278.0153612606;
const south = 4328923.488673481 - 4328818.989251618;
const scale = 1 / 0.9998305077;
export const gridToLocal = new Matrix4().makeRotationY(MathUtils.degToRad(.9979749486))
  .multiply(new Matrix4().makeScale(scale, 1, scale))
  .multiply(new Matrix4().makeTranslation(-east, 0, -south));
export function alignCity(group, triangles) {
  group.applyMatrix4(gridToLocal);
  const seen = new WeakSet();
  for (const {points} of triangles) for (const point of points) {
    if (seen.has(point)) continue;
    point.applyMatrix4(gridToLocal);
    seen.add(point);
  }
  return new Vector3(-191.5, 0, 246.06).applyMatrix4(gridToLocal);
}
