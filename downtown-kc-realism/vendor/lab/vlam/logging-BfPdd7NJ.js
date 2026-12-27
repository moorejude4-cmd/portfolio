const a = (o, n, ...l) => {
  o === "error" ? console.error(n, ...l) : console.warn(n, ...l);
};
let r = a;
function c(o) {
  r = o === void 0 ? a : o;
}
function e(o, ...n) {
  r == null || r("warn", `vlam: ${o}`, ...n);
}
function s(o, ...n) {
  r == null || r("error", `vlam: ${o}`, ...n);
}
export {
  s as l,
  c as s,
  e as w
};
//# sourceMappingURL=logging-BfPdd7NJ.js.map
