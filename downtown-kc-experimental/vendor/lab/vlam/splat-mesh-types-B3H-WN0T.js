import { i, d as n } from "./splat-budget-CjV45Kv_.js";
const r = Symbol("vlam.splatMeshSourceLabel");
function a(e, o = "band") {
  return e ?? o;
}
function l(e) {
  return e === "page-table";
}
const s = 3;
function c(e, o = n()) {
  return e ?? (i(o) ? "smooth" : "quality");
}
function u(e) {
  const o = e.performanceProfile === "smooth" || e.performanceProfile === "balanced";
  return {
    minPixelSize: e.minPixelSize ?? (o ? 2 : 0),
    minContribution: e.minContribution ?? (o ? 3 : 0)
  };
}
export {
  s as M,
  u as a,
  a as b,
  l as i,
  c as r,
  r as s
};
//# sourceMappingURL=splat-mesh-types-B3H-WN0T.js.map
