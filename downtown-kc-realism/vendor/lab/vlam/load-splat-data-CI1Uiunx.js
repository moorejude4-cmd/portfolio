import { C as n } from "./chunk-loader-CFAzvNWt.js";
async function e(a, l = {}) {
  const o = new n();
  try {
    return await o.load(a instanceof URL ? a.href : a, l);
  } finally {
    o.dispose();
  }
}
async function r(a, l = {}) {
  const o = new n();
  try {
    return await o.loadFile(a, l);
  } finally {
    o.dispose();
  }
}
export {
  r as a,
  e as l
};
//# sourceMappingURL=load-splat-data-CI1Uiunx.js.map
