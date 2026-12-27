const c = {
  float: 4,
  float32: 4,
  double: 8,
  float64: 8,
  int: 4,
  int32: 4,
  uint: 4,
  uint32: 4,
  short: 2,
  int16: 2,
  ushort: 2,
  uint16: 2,
  char: 1,
  int8: 1,
  uchar: 1,
  uint8: 1
};
function P(t) {
  const s = new Uint8Array(t, 0, Math.min(t.byteLength, 65536)), o = new TextDecoder("ascii").decode(s), p = /end_header\r?\n/.exec(o);
  if (!/^ply\r?\n/.test(o))
    throw new Error('Not a PLY file (missing "ply" magic).');
  if (!p)
    throw new Error(
      'Unsupported PLY file: no "end_header" within the first 64 KiB - the header exceeds the supported window, or the file is truncated.'
    );
  if (!o.includes("format binary_little_endian 1.0"))
    throw new Error("Unsupported PLY format; expected binary_little_endian 1.0.");
  const i = [];
  for (const e of o.slice(0, p.index).split(`
`)) {
    const n = e.trim().split(/\s+/);
    if (n[0] === "element") {
      const r = n[1], f = Number(n[2]);
      if (r === void 0) throw new Error(`Malformed PLY element: "${e.trim()}"`);
      if (!Number.isSafeInteger(f) || f < 0)
        throw new Error(`Invalid PLY ${r} count: ${n[2]}.`);
      i.push({
        name: r,
        count: f,
        properties: /* @__PURE__ */ new Map(),
        propertyNames: [],
        listProperties: /* @__PURE__ */ new Map(),
        stride: 0,
        hasListProperty: !1
      });
    } else if (n[0] === "property") {
      const r = i[i.length - 1];
      if (!r) throw new Error(`PLY property declared before any element: "${e.trim()}"`);
      if (n[1] === "list") {
        const m = n[2] ?? "", w = n[3] ?? "", l = n[4];
        if (c[m] === void 0 || c[w] === void 0 || l === void 0)
          throw new Error(`Unsupported PLY property: "${e.trim()}"`);
        if (r.properties.has(l) || r.listProperties.has(l))
          throw new Error(`Duplicate PLY property "${l}" in element "${r.name}".`);
        r.listProperties.set(l, { countType: m, itemType: w }), r.hasListProperty = !0;
        continue;
      }
      const f = n[1] ?? "", y = c[f], d = n[2];
      if (y === void 0 || d === void 0)
        throw new Error(`Unsupported PLY property: "${e.trim()}"`);
      if (r.properties.has(d) || r.listProperties.has(d))
        throw new Error(`Duplicate PLY property "${d}" in element "${r.name}".`);
      r.properties.set(d, { type: f, offset: r.stride }), r.propertyNames.push(d), r.stride += y;
    }
  }
  let a = p.index + p[0].length, u = !0;
  const h = [];
  for (const e of i)
    h.push({
      name: e.name,
      count: e.count,
      properties: e.properties,
      propertyNames: e.propertyNames,
      listProperties: e.listProperties,
      stride: e.stride,
      offset: u ? a : -1,
      hasListProperty: e.hasListProperty
    }), e.hasListProperty ? u = !1 : a += e.count * e.stride;
  return {
    elements: h,
    element: (e) => h.find((n) => n.name === e)
  };
}
function $(t, s) {
  if (t.offset < 0)
    throw new Error(
      `Unsupported PLY layout: element "${t.name}" follows a list property, so its position cannot be determined.`
    );
  const o = t.offset + t.count * t.stride;
  if (o > s)
    throw new Error(
      `Truncated PLY file: element "${t.name}" needs ${o} bytes but the file is ${s}.`
    );
}
function L(t) {
  const s = c[t];
  if (s === void 0) throw new Error(`Unsupported PLY property type: "${t}".`);
  return s;
}
function E(t, s) {
  const o = t.properties.get(s);
  if (!o)
    throw new Error(`PLY element "${t.name}" is missing property "${s}".`);
  return o.offset;
}
function Y(t, s, o, p) {
  for (const i of s) {
    const a = t.properties.get(i);
    if (!a)
      throw new Error(`${p}: missing property "${i}".`);
    if (!o.includes(a.type))
      throw new Error(
        `Unsupported PLY property type for "${i}": expected ${o.join(" or ")}, got ${a.type}.`
      );
  }
}
export {
  Y as a,
  $ as b,
  P as c,
  L as d,
  E as p
};
//# sourceMappingURL=ply-header-B9WllbPg.js.map
