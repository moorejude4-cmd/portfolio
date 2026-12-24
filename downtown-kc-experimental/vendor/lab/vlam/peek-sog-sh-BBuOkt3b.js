import { w as E } from "./logging-BfPdd7NJ.js";
import { t as p, i as v } from "./loading-BWyTXgYw.js";
import { z as A, v as B, d as N, f as O, p as k } from "./zip-eVCfjMKR.js";
const m = 65557, h = 1048576;
function b(r) {
  if (typeof r != "object" || r === null) return 0;
  const n = r.shN;
  if (typeof n != "object" || n === null) return 0;
  const e = n.bands;
  return e === 1 || e === 2 || e === 3 ? e : e === 4 ? 3 : 0;
}
function z(r, n, e) {
  var u, f;
  if (typeof n != "object" || n === null) return null;
  if (r === "streamed-sog") {
    const l = n.filenames;
    if (!Array.isArray(l) || typeof l[0] != "string") return null;
    const y = l[0].endsWith("meta.json") ? l[0] : `${l[0]}/meta.json`, d = e.resolve(y);
    return d === null ? null : { kind: "json", url: d, path: y };
  }
  const t = n.root, a = t == null ? void 0 : t.splatFiles;
  if (!Array.isArray(a) || a.length === 0) return null;
  const s = (f = (u = t == null ? void 0 : t.data) == null ? void 0 : u.env) == null ? void 0 : f.name;
  let o = 0;
  if (typeof s == "number") {
    const l = a.findIndex((y, d) => d !== s);
    l >= 0 && (o = l);
  }
  const c = a[o];
  if (typeof c != "string") return null;
  const i = e.resolve(c);
  return i === null ? null : { kind: "zip", url: i, path: c };
}
async function _(r, n, e, t, a, s = {}) {
  return t !== void 0 ? t : a ? P(r, n, e, s) : 0;
}
async function P(r, n, e, t = {}) {
  var s;
  const a = z(r, n, e);
  if (a === null) return 0;
  try {
    if ((s = t.signal) == null || s.throwIfAborted(), a.kind === "json")
      return b(await $(a.url, t.request, t.signal));
    const o = await e.size(a.path), c = (u, f) => H(a.url, u, f, t.request, t.signal);
    if (o !== null && o > 0) return await g(c, o);
    const i = await L(
      a.url,
      m,
      t.request,
      t.signal
    );
    return i === null ? 0 : await g(c, i.size, i);
  } catch (o) {
    if (v(o)) throw o;
    return E("could not peek streamed SOG SH bands; leaving SH off.", o), 0;
  }
}
async function g(r, n, e) {
  return b(await x(r, n, e));
}
async function x(r, n, e) {
  if (!Number.isSafeInteger(n) || n <= 0) return null;
  const t = Math.min(n, m), a = n - t, s = (e == null ? void 0 : e.bytes) ?? await r(a, t), o = (e == null ? void 0 : e.start) ?? a, c = await I(s, o, n, r);
  if (c === null) return null;
  const i = await r(c.localOffset, 30), u = A(i, c);
  if (u === null || u > h) return null;
  const f = await r(c.localOffset, u), l = B(f, c);
  if (l === null) return null;
  const y = c.localOffset + l.dataOffset;
  if (c.compressedSize > h) return null;
  const d = await r(y, c.compressedSize), S = await N(d, c.method, c.name);
  try {
    return JSON.parse(new TextDecoder().decode(S));
  } catch {
    return null;
  }
}
async function I(r, n, e, t) {
  var f;
  const a = O(r);
  if (a === null) return null;
  const { centralDirectoryOffset: s, centralDirectorySize: o, entryCount: c } = a;
  if (o > h || s + o > e) return null;
  const i = s >= n && s + o <= n + r.byteLength ? r.subarray(s - n, s + o - n) : await t(s, o);
  if (i.byteLength !== o) return null;
  const u = (f = k(i, c)) == null ? void 0 : f.find(
    ({ name: l }) => l === "meta.json"
  );
  return u === void 0 || u.method !== 0 && u.method !== 8 ? null : u;
}
async function $(r, n, e) {
  const t = await fetch(r, p(n, e));
  if (!t.ok)
    throw await w(t), new Error(`HTTP ${t.status}`);
  const a = Number(t.headers.get("content-length"));
  if (Number.isSafeInteger(a) && a > h)
    throw await w(t), new Error("meta.json is larger than the SH peek budget.");
  return t.json();
}
async function H(r, n, e, t, a) {
  if (e <= 0) return new Uint8Array(0);
  if (e > h) throw new Error("ZIP peek range exceeds the SH peek budget.");
  const s = await fetch(r, {
    ...p(t, a),
    headers: { ...(t == null ? void 0 : t.headers) ?? {}, Range: `bytes=${n}-${n + e - 1}` }
  });
  if (s.status !== 206)
    throw await w(s), new Error(`Range ignored (HTTP ${s.status})`);
  const o = new Uint8Array(await s.arrayBuffer());
  if (o.byteLength !== e)
    throw new Error(`expected ${e} bytes, got ${o.byteLength}`);
  return o;
}
async function L(r, n, e, t) {
  const a = await fetch(r, {
    ...p(e, t),
    headers: { ...(e == null ? void 0 : e.headers) ?? {}, Range: `bytes=-${n}` }
  });
  if (a.status !== 206)
    return await w(a), null;
  const s = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(a.headers.get("content-range") ?? ""), o = new Uint8Array(await a.arrayBuffer());
  if (s === null) return null;
  const c = Number(s[1]), i = Number(s[3]);
  return !Number.isSafeInteger(c) || !Number.isSafeInteger(i) || i <= 0 ? null : { start: c, bytes: o, size: i };
}
async function w(r) {
  var n;
  try {
    await ((n = r.body) == null ? void 0 : n.cancel());
  } catch {
  }
}
export {
  m as MAX_ZIP_COMMENT_PLUS_EOCD,
  P as detectPaletteShBands,
  H as fetchRangeBytes,
  L as fetchSuffixBytes,
  z as paletteShPeekTarget,
  x as peekSogMeta,
  _ as resolvePaletteShBands,
  b as sogShBandsFromMeta,
  g as sogShBandsFromZip
};
//# sourceMappingURL=peek-sog-sh-BBuOkt3b.js.map
