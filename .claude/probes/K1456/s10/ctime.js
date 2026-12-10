(() => {
  // K1456 S10: pass C's own GPU time, injected as K1643 k1643.mjs's GFOPTS expression (evaluates to null, so gf's
  // options stay unset). Inside gf's timed draw, pass C's clear [0,0,0,0] ends gf's query and starts qC; pass A''s
  // clear [0,0,0,~0] ends qC and starts qA; gf's own endQuery then ends qA. gf's QUERY_RESULT for its query returns
  // qC's result, so k1643's gpuGf stat becomes pass C's own time (clear + draw). A segment that never reached A''s
  // clear (k1643's own "other" segments, or a frame without pass C) is not mapped and reads as gf's own query.
  const P = WebGL2RenderingContext.prototype, TE = 0x88bf;
  const oClr = P.clearBufferuiv, oBeg = P.beginQuery, oEnd = P.endQuery, oGet = P.getQueryParameter, oDel = P.deleteQuery;
  const H = (window.__ctime = { mapped: 0, read: 0, unmapped: 0 });
  const map = new WeakMap();
  let st = 0, cur = null, skip = 0;
  P.beginQuery = function (t, q) {
    if (t === TE) { if (skip) skip = 0; else if (st === 0) { st = 1; cur = { q, c: null, a: null }; } }
    return oBeg.call(this, t, q);
  };
  P.clearBufferuiv = function (b, i, v, o) {
    if (cur && b === this.COLOR && i === 0 && v && v[0] === 0 && v[1] === 0 && v[2] === 0) {
      if (st === 1 && v[3] === 0) { oEnd.call(this, TE); cur.c = this.createQuery(); oBeg.call(this, TE, cur.c); st = 2; }
      else if (st === 2 && v[3] === 0xffffffff) { oEnd.call(this, TE); cur.a = this.createQuery(); oBeg.call(this, TE, cur.a); st = 3; }
    }
    return o === undefined ? oClr.call(this, b, i, v) : oClr.call(this, b, i, v, o);
  };
  P.endQuery = function (t) {
    if (t === TE && st > 0) {
      const r = oEnd.call(this, t);
      if (st === 3) { map.set(cur.q, cur); H.mapped++; skip = 1; }
      else { H.unmapped++; if (cur.c) oDel.call(this, cur.c); }
      st = 0; cur = null;
      return r;
    }
    return oEnd.call(this, t);
  };
  P.getQueryParameter = function (q, p) {
    const m = map.get(q);
    if (m && p === this.QUERY_RESULT_AVAILABLE) return oGet.call(this, q, p) && oGet.call(this, m.c, p) && oGet.call(this, m.a, p);
    if (m && p === this.QUERY_RESULT) { H.read++; return oGet.call(this, m.c, p); }
    return oGet.call(this, q, p);
  };
  P.deleteQuery = function (q) {
    const m = map.get(q);
    if (m) { map.delete(q); oDel.call(this, m.c); oDel.call(this, m.a); }
    return oDel.call(this, q);
  };
  return null;
})()
