function f(r, e, n = 0) {
  return n < 0 || n + 30 > r.byteLength || u(r, n) !== 67324752 || c(r, n + 8) !== e.method ? null : 30 + c(r, n + 26) + c(r, n + 28);
}
function m(r) {
  const e = Math.max(0, r.byteLength - 22 - 65535);
  for (let n = r.byteLength - 22; n >= e; n--) {
    if (u(r, n) !== 101010256) continue;
    const t = c(r, n + 4), i = c(r, n + 6), o = c(r, n + 8), a = c(r, n + 10), l = u(r, n + 12), d = u(r, n + 16), s = c(r, n + 20);
    if (n + 22 + s === r.byteLength)
      return t !== 0 || i !== 0 || o !== a || a === 65535 || l === 4294967295 || d === 4294967295 ? null : { entryCount: a, centralDirectoryOffset: d, centralDirectorySize: l };
  }
  return null;
}
function I(r, e) {
  const n = [];
  let t = 0;
  for (let i = 0; i < e; i++) {
    if (t + 46 > r.byteLength || u(r, t) !== 33639248)
      return null;
    const o = c(r, t + 10), a = u(r, t + 20), l = c(r, t + 28), d = c(r, t + 30), s = c(r, t + 32), h = u(r, t + 42), p = 46 + l + d + s;
    if (t + p > r.byteLength || a === 4294967295 || h === 4294967295)
      return null;
    n.push({
      name: new TextDecoder().decode(r.subarray(t + 46, t + 46 + l)),
      method: o,
      compressedSize: a,
      localOffset: h
    }), t += p;
  }
  return t === r.byteLength ? n : null;
}
function L(r, e, n = 0) {
  const t = f(r, e, n);
  if (t === null) return null;
  const i = c(r, n + 26);
  return n + t > r.byteLength || new TextDecoder().decode(r.subarray(n + 30, n + 30 + i)) !== e.name ? null : { dataOffset: n + t };
}
async function w(r, e, n) {
  if (e === 0) return r;
  if (e === 8) {
    const t = new Blob([r]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(t).arrayBuffer());
  }
  throw new Error(`Unsupported ZIP compression method ${e} for "${n}".`);
}
function E(r) {
  const e = new Uint8Array(r), n = m(e);
  if (n === null) throw new Error("Unsupported or corrupt ZIP archive end-of-directory record.");
  if (n.centralDirectoryOffset + n.centralDirectorySize > e.byteLength)
    throw new Error("Corrupt ZIP central directory.");
  const t = e.subarray(
    n.centralDirectoryOffset,
    n.centralDirectoryOffset + n.centralDirectorySize
  ), i = I(t, n.entryCount);
  if (i === null) throw new Error("Corrupt or unsupported ZIP central directory.");
  return new Map(
    i.map((o) => [
      o.name,
      async () => {
        const a = L(e, o, o.localOffset);
        if (a === null)
          throw new Error(`Corrupt ZIP entry "${o.name}": local header mismatch.`);
        if (a.dataOffset + o.compressedSize > e.byteLength)
          throw new Error(`Corrupt ZIP entry "${o.name}": data extends past the archive.`);
        return w(
          e.subarray(a.dataOffset, a.dataOffset + o.compressedSize),
          o.method,
          o.name
        );
      }
    ])
  );
}
function c(r, e) {
  return r[e] | r[e + 1] << 8;
}
function u(r, e) {
  return (r[e] | r[e + 1] << 8 | r[e + 2] << 16 | r[e + 3] << 24) >>> 0;
}
export {
  w as d,
  m as f,
  I as p,
  E as r,
  L as v,
  f as z
};
//# sourceMappingURL=zip-eVCfjMKR.js.map
