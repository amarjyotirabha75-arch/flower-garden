/* ==========================================================================
   Shikha (Mero Mutu) - procedural flower engine
   Builds one merged, vertex-coloured BufferGeometry per flower variety
   (stem + leaves + bloom), ready for InstancedMesh rendering.
   Exposes:  Shikha.build(THREE, species, variantIndex, seed) -> BufferGeometry
             Shikha.utils (rng, noise helpers) used by script.js
   ========================================================================== */
(function () {
  'use strict';
  const NS = (window.Shikha = window.Shikha || {});
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  NS.utils = { rng, clamp, lerp, sstep };

  let T = null, LOD = 0;
  const cc = {};
  const C = (h) => {
    if (Array.isArray(h)) return h;
    let c = cc[h];
    if (!c) { const k = new T.Color(h); c = cc[h] = [k.r, k.g, k.b]; }
    return c;
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mul = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
  const WHITE = [1, 1, 1];
  const qFromY = (n) => new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(n[0], n[1], n[2]).normalize());

  /* ------------------------------------------------------------------ builder */
  function Builder() {
    const pos = [], col = [], idx = [], ov = new Map();
    let M = new T.Matrix4();
    const st = [];
    const v = new T.Vector3();
    const B = {
      push(o) {
        st.push(M.clone());
        const q = o.q || new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'));
        const s = o.s == null ? [1, 1, 1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s];
        const p = o.p || [0, 0, 0];
        M.multiply(new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), q, new T.Vector3(s[0], s[1], s[2])));
      },
      pop() { M = st.pop(); },
      vert(x, y, z, c, n) {
        v.set(x, y, z).applyMatrix4(M);
        pos.push(v.x, v.y, v.z);
        col.push(c[0], c[1], c[2]);
        const i = pos.length / 3 - 1;
        if (n) ov.set(i, new T.Vector3(n[0], n[1], n[2]).transformDirection(M));
        return i;
      },
      tri(a, b, c) { idx.push(a, b, c); },
      surf(nu, nv, fn) {
        const base = pos.length / 3;
        for (let i = 0; i <= nu; i++)
          for (let j = 0; j <= nv; j++) { const r = fn(i / nu, j / nv); B.vert(r[0], r[1], r[2], [r[3], r[4], r[5]]); }
        for (let i = 0; i < nu; i++)
          for (let j = 0; j < nv; j++) {
            const a = base + i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1;
            idx.push(a, c, b, b, c, d);
          }
      },
      geo(H) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        const nr = g.attributes.normal;
        ov.forEach((n, i) => nr.setXYZ(i, n.x, n.y, n.z));
        const n = pos.length / 3, bend = new Float32Array(n);
        for (let i = 0; i < n; i++) { const t = clamp(pos[i * 3 + 1] / H, 0, 1); bend[i] = t * t; }
        g.setAttribute('aBend', new T.BufferAttribute(bend, 1));
        g.computeBoundingSphere();
        return g;
      },
    };
    return B;
  }

  /* ---------------------------------------------------------------- primitives */
  // Curved, tapered, optionally twisted/ruffled petal surface (the workhorse).
  function petal(B, P) {
    let nu = P.nu || 5, nv = P.nv || 2;
    if (LOD) { nu = Math.max(2, Math.ceil(nu * 0.6)); nv = Math.max(1, Math.ceil(nv * 0.5)); }
    const len = P.len, wid = P.wid, p = P.p == null ? 0.55 : P.p, q = P.q == null ? 0.45 : P.q;
    const pm = Math.pow(p / (p + q), p) * Math.pow(q / (p + q), q);
    const curl = P.curl || 0, rec = P.rec || 0, cup = P.cup || 0, ruf = P.ruf || 0, rufF = P.rufF || 3;
    const tw = P.twist || 0, notch = P.notch || 0, tilt = P.tilt || 0, yaw = P.yaw || 0, r0 = P.r0 || 0, y0 = P.y0 || 0;
    const ca = Math.cos(tilt), sa = Math.sin(tilt), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const c0 = P.c0, c1 = P.c1, ce = P.ce, br = P.br || 1, ph = P.ph || 0, cg = P.cg || 1;
    const CL = [[0, 0, 0]];
    let y = 0, z = 0;
    for (let i = 1; i <= nu; i++) {
      const um = (i - 0.5) / nu, th = curl * um + rec * um * um * um;
      y += (len / nu) * Math.cos(th); z += (len / nu) * Math.sin(th);
      CL.push([y, z, curl * (i / nu) + rec * Math.pow(i / nu, 3)]);
    }
    B.surf(nu, nv, (u, b) => {
      const cl = CL[Math.round(u * nu)], v = b * 2 - 1, av = Math.abs(v), th = cl[2];
      let prof = Math.pow(u, p) * Math.pow(1 - u, q) / pm;
      if (P.tipW) prof = Math.max(prof, P.tipW * u);
      if (P.baseW) prof = Math.max(prof, P.baseW * (1 - u) * (1 - u));
      const w = prof * wid * 0.5 * v;
      const n = cup * wid * 0.5 * v * v * prof + ruf * len * Math.sin(u * rufF * PI + ph + v * 2) * av * av * sstep(0.15, 0.8, u);
      const tp = tw * u, ct = Math.cos(tp), stw = Math.sin(tp);
      const xo = w * ct - n * stw, no = w * stw + n * ct;
      let ly = cl[0] - no * Math.sin(th), lz = cl[1] + no * Math.cos(th);
      if (notch) ly -= notch * len * sstep(0.72, 1, u) * (1 - Math.pow(av, 1.5));
      const U = ly * ca + lz * sa, O = ly * sa - lz * ca + r0;
      const wx = O * cy - xo * sy, wz = O * sy + xo * cy, wy = U + y0;
      let c = mix(c0, c1, Math.pow(u, cg));
      if (ce) c = mix(c, ce, Math.pow(av, 3) * (P.edgeAmt == null ? 0.7 : P.edgeAmt) * sstep(0.3, 1, u));
      if (P.blotch) {
        const bl = (1 - sstep(0, P.blotch.ext, u)) * (P.blotch.w ? 1 - sstep(0, P.blotch.w, av) : 1);
        c = mix(c, P.blotch.c, bl * (P.blotch.a == null ? 1 : P.blotch.a));
      }
      const sh = br * (0.7 + 0.3 * sstep(0, 0.3, u));
      return [wx, wy, wz, c[0] * sh, c[1] * sh, c[2] * sh];
    });
  }

  function thread(B, pts, w, wd, c0, c1) {
    const n = pts.length - 1;
    B.surf(n, 1, (a, b) => {
      const p = pts[Math.round(a * n)], s = (b - 0.5) * w * (1 - a * 0.4), c = mix(c0, c1, a);
      return [p[0] + wd[0] * s, p[1] + wd[1] * s, p[2] + wd[2] * s, c[0], c[1], c[2]];
    });
  }
  function blob(B, o) {
    const r = o.r, seg = o.seg || 6, rg = o.rings || 3, c0 = C(o.c0), c1 = C(o.c1 || o.c0);
    B.surf(rg, seg, (a, b) => {
      const ph = a * PI, th = b * TAU, s = Math.sin(ph), c = mix(c0, c1, a);
      return [o.p[0] + r[0] * s * Math.cos(th), o.p[1] - r[1] * Math.cos(ph), o.p[2] + r[2] * s * Math.sin(th), c[0], c[1], c[2]];
    });
  }
  function speck(B, p, s, c) {
    const a = B.vert(p[0] + s, p[1], p[2], c), b = B.vert(p[0] - s, p[1], p[2], c), d = B.vert(p[0], p[1] + s * 1.4, p[2], c),
      e = B.vert(p[0], p[1] - s * 0.6, p[2], c), f = B.vert(p[0], p[1], p[2] + s, c), g = B.vert(p[0], p[1], p[2] - s, c);
    [[a, f, d], [f, b, d], [b, g, d], [g, a, d], [f, a, e], [b, f, e], [g, b, e], [a, g, e]].forEach((t) => B.tri(t[0], t[1], t[2]));
  }
  function star(B, o) {
    const n = o.n || 5, s = o.s, inn = o.inner || 0.5, c0 = C(o.c0), c1 = C(o.c1 || o.c0), ccn = C(o.cc || o.c0), lift = o.lift || 0, cup = o.cup == null ? 0.2 : o.cup;
    const ctr = B.vert(0, lift * s, 0, ccn), ring = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU, tip = i % 2 === 0, r = tip ? s : s * inn;
      ring.push(B.vert(Math.cos(a) * r, (tip ? cup : 0) * s, Math.sin(a) * r, tip ? c1 : c0));
    }
    for (let i = 0; i < n * 2; i++) B.tri(ctr, ring[i], ring[(i + 1) % (n * 2)]);
  }
  function tube(B, pts, r, c0, c1, sides) {
    sides = sides || 5;
    const n = pts.length - 1, F = [];
    for (let i = 0; i <= n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)];
      let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l = Math.hypot(t[0], t[1], t[2]) || 1; t = [t[0] / l, t[1] / l, t[2] / l];
      const u = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let nx = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      const nl = Math.hypot(nx[0], nx[1], nx[2]) || 1; nx = [nx[0] / nl, nx[1] / nl, nx[2] / nl];
      const bn = [t[1] * nx[2] - t[2] * nx[1], t[2] * nx[0] - t[0] * nx[2], t[0] * nx[1] - t[1] * nx[0]];
      F.push([nx, bn]);
    }
    B.surf(n, sides, (a, b) => {
      const i = Math.round(a * n), p = pts[i], nx = F[i][0], bn = F[i][1], rr = lerp(r[0], r[1], a), th = b * TAU;
      const cs = Math.cos(th) * rr, sn = Math.sin(th) * rr, c = mix(c0, c1, a);
      return [p[0] + nx[0] * cs + bn[0] * sn, p[1] + nx[1] * cs + bn[1] * sn, p[2] + nx[2] * cs + bn[2] * sn, c[0], c[1], c[2]];
    });
  }
  function dome(B, o) {
    const c0 = C(o.c0), c1 = C(o.c1), dots = o.dots == null ? 0.35 : o.dots;
    B.surf(5, 14, (a, b) => {
      const ph = (a * PI) / 2, th = b * TAU, rho = Math.sin(ph);
      const pat = 0.5 + 0.5 * Math.sin(rho * 26 + th * 3) * Math.sin(rho * 26 - th * 5);
      const c = mix(c0, c1, rho * rho), k = 1 - dots * pat;
      return [Math.cos(th) * o.r * rho, Math.cos(ph) * o.h, Math.sin(th) * o.r * rho, c[0] * k, c[1] * k, c[2] * k];
    });
  }
  function cone(B, o) {
    const c0 = C(o.c0), c1 = C(o.c1);
    B.surf(6, 12, (a, b) => {
      const th = b * TAU, bump = 1 + 0.12 * Math.sin(th * 9 + a * 18), c = mix(c0, c1, a), k = 0.8 + 0.2 * Math.sin(th * 9 + a * 18);
      return [Math.cos(th) * o.r * a * bump, o.h * (1 - Math.pow(a, 1.5)), Math.sin(th) * o.r * a * bump, c[0] * k, c[1] * k, c[2] * k];
    });
  }
  function stamens(B, o, R) {
    const c = C(o.c), ac = C(o.ac || o.c), nn = LOD ? Math.ceil(o.n * 0.5) : o.n;
    for (let i = 0; i < nn; i++) {
      const a = (i / nn) * TAU + R() * 0.5, l = o.len * (0.75 + R() * 0.5), r0 = o.r * (0.3 + R() * 0.5);
      const dx = Math.cos(a), dz = Math.sin(a), out = o.out == null ? 0.3 : o.out, pts = [];
      for (let k = 0; k <= 2; k++) { const t = k / 2; pts.push([dx * (r0 + out * l * t * t), (o.y || 0) + l * t, dz * (r0 + out * l * t * t)]); }
      thread(B, pts, o.w || 0.03, [-dz, 0, dx], c, mix(c, ac, 0.5));
      speck(B, pts[2], o.as || 0.03, ac);
    }
  }
  function column(B, k, tl, R) {
    const pts = [[0, tl * 0.5, 0], [k.len * 0.15, tl + k.len * 0.5, 0], [k.len * 0.35, tl + k.len, 0]];
    tube(B, pts, [0.035, 0.02], C(k.c), C(k.c), 4);
    const top = pts[2];
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; speck(B, [top[0] + Math.cos(a) * 0.06, top[1] - 0.04 + R() * 0.05, top[2] + Math.sin(a) * 0.06], 0.035, C(k.tip)); }
    for (let i = 0; i < 12; i++) { const a = R() * TAU; speck(B, [top[0] + Math.cos(a) * 0.09, top[1] - 0.18 - R() * 0.15, top[2] + Math.sin(a) * 0.09], 0.02, C(k.pol || '#ffd23c')); }
  }

  /* -------------------------------------------------------------- florets */
  function floret(B, k, o, R) {
    const c0 = C(o.c0), c1 = C(o.c1 || o.c0), s = o.s, ccn = o.cc;
    switch (k) {
      case 'bell':
        B.surf(3, 6, (a, b) => {
          const th = b * TAU, i = Math.round(a * 3), r = s * [0.25, 0.6, 0.8, 1][i] * (o.slim || 1), y = s * [0, 0.5, 0.9, 1.15][i], c = mix(c0, c1, a);
          return [Math.cos(th) * r, y, Math.sin(th) * r, c[0], c[1], c[2]];
        });
        break;
      case 'star': star(B, { n: o.n || 5, s, inner: 0.5, c0, c1, cc: ccn || c0, lift: 0.15, cup: 0.25 }); break;
      case 'tube':
        B.surf(2, 5, (a, b) => { const th = b * TAU, c = mix(c0, c1, a * 0.5); return [Math.cos(th) * s * 0.16, a * s * 1.1, Math.sin(th) * s * 0.16, c[0], c[1], c[2]]; });
        B.push({ p: [0, s * 1.1, 0] }); star(B, { n: o.n || 5, s: s * 0.75, inner: 0.45, c0, c1, cc: ccn || c0, lift: -0.1, cup: 0.15 }); B.pop();
        break;
      case 'bud': speck(B, [0, s * 0.45, 0], s * 0.32, c0); break;
      case 'lip':
        petal(B, { nu: 3, nv: 2, len: s, wid: s * 0.8, p: 0.45, q: 0.4, cup: 0.9, curl: 0.3, tilt: 0.25, yaw: 0, r0: 0.01, c0, c1, br: 1 });
        petal(B, { nu: 3, nv: 2, len: s * 0.9, wid: s * 0.85, p: 0.45, q: 0.4, cup: 0.5, curl: -0.2, tilt: 1.75, yaw: 0, r0: 0.01, c0: mix(c0, WHITE, 0.3), c1: ccn || c1, br: 1 });
        break;
      case 'pea':
        petal(B, { nu: 3, nv: 2, len: s, wid: s * 0.95, p: 0.4, q: 0.35, cup: 0.3, curl: -0.4, tilt: 0.1, yaw: 0, r0: 0.01, c0, c1, br: 1.05 });
        petal(B, { nu: 2, nv: 2, len: s * 0.7, wid: s * 0.45, tilt: 1.2, yaw: 0.9, r0: 0.01, c0: mix(c0, WHITE, 0.15), c1: c0 });
        petal(B, { nu: 2, nv: 2, len: s * 0.7, wid: s * 0.45, tilt: 1.2, yaw: -0.9, r0: 0.01, c0: mix(c0, WHITE, 0.15), c1: c0 });
        break;
      case 'heart':
        blob(B, { p: [s * 0.32, 0, 0], r: [s * 0.4, s * 0.5, s * 0.4], seg: 5, rings: 3, c0, c1 });
        blob(B, { p: [-s * 0.32, 0, 0], r: [s * 0.4, s * 0.5, s * 0.4], seg: 5, rings: 3, c0, c1 });
        blob(B, { p: [0, -s * 0.55, 0], r: [s * 0.18, s * 0.3, s * 0.18], seg: 4, rings: 2, c0: WHITE, c1: WHITE });
        break;
      case 'spiky': tube(B, [[0, 0, 0], [0, s, 0]], [s * 0.14, 0.001], c0, c1, 3); break;
      case 'card': {
        const a = B.vert(0, 0, 0, c0), l = B.vert(-s * 0.35, s * 0.4, 0, c0), t = B.vert(0, s, 0, c1), r = B.vert(s * 0.35, s * 0.4, 0, c0);
        B.tri(a, l, t); B.tri(a, t, r);
        break;
      }
      case 'fan':
        for (let i = 0; i < 4; i++) petal(B, { nu: 2, nv: 2, len: s, wid: s * 0.75, p: 0.4, q: 0.35, tilt: 1.15, yaw: -0.9 + i * 0.6, r0: 0.01, c0, c1, br: 0.95 + R() * 0.1 });
        break;
      case 'bract':
        for (let i = 0; i < 3; i++) petal(B, { nu: 3, nv: 2, len: s, wid: s * 1.0, p: 0.4, q: 0.3, cup: 0.2, tilt: 0.75, yaw: (i / 3) * TAU + R() * 0.3, r0: 0.01, c0, c1, br: 0.92 + R() * 0.16 });
        speck(B, [0, s * 0.35, 0], s * 0.1, C('#fff6d0'));
        break;
      default: star(B, { n: 5, s, c0, c1 });
    }
  }

  /* --------------------------------------------------------------- foliage */
  function foliageLeaf(B, p, n, sz, c, R) {
    let ux = R() - 0.5, uy = R() - 0.5, uz = R() - 0.5;
    const d = ux * n[0] + uy * n[1] + uz * n[2];
    ux -= d * n[0]; uy -= d * n[1]; uz -= d * n[2];
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const wx = n[1] * uz - n[2] * uy, wy = n[2] * ux - n[0] * uz, wz = n[0] * uy - n[1] * ux;
    const dk = mul(c, 0.62), tip = mix(c, WHITE, 0.07);
    const a = B.vert(p[0] - ux * sz * 0.35, p[1] - uy * sz * 0.35, p[2] - uz * sz * 0.35, dk, n);
    const l = B.vert(p[0] - wx * sz * 0.3 + ux * sz * 0.1, p[1] - wy * sz * 0.3 + uy * sz * 0.1, p[2] - wz * sz * 0.3 + uz * sz * 0.1, c, n);
    const t = B.vert(p[0] + ux * sz * 0.65, p[1] + uy * sz * 0.65, p[2] + uz * sz * 0.65, tip, n);
    const r = B.vert(p[0] + wx * sz * 0.3 + ux * sz * 0.1, p[1] + wy * sz * 0.3 + uy * sz * 0.1, p[2] + wz * sz * 0.3 + uz * sz * 0.1, c, n);
    B.tri(a, l, t); B.tri(a, t, r);
  }
  // Soft ellipsoidal mass of leaf cards, optionally studded with blossoms.
  function foliage(B, R, o) {
    const c0 = C(o.c0), c1 = C(o.c1), pal = o.fl ? o.fl.pal.map(C) : null, nn = LOD ? Math.ceil(o.n * 0.5) : o.n, lf = LOD ? 1.4 : 1;
    for (let i = 0; i < nn; i++) {
      let x = R() * 2 - 1, y = R() * 2 - 1, z = R() * 2 - 1;
      const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      const rf = 0.55 + 0.45 * Math.pow(R(), 0.5);
      const p = [o.c[0] + x * o.r[0] * rf, o.c[1] + y * o.r[1] * rf, o.c[2] + z * o.r[2] * rf];
      let nx = x, ny = y * 0.9 + 0.35, nz = z; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const shade = 0.45 + 0.55 * (y * 0.5 + 0.5) * rf + (R() - 0.5) * 0.18;
      const c = mix(c0, c1, clamp(shade, 0, 1)), sz = o.size * lf * (0.8 + R() * 0.5);
      if (!o.bare) foliageLeaf(B, p, [nx, ny, nz], sz, c, R);
      if (o.fl && R() < o.fl.p * (LOD ? 0.55 : 1)) {
        const pc = pal[Math.floor(R() * pal.length)], s = o.fl.s * (0.8 + R() * 0.45);
        B.push({ p: [p[0] + nx * sz * 0.25, p[1] + ny * sz * 0.25, p[2] + nz * sz * 0.25], q: qFromY([nx, ny, nz]) });
        if (o.fl.k === 'puff') speck(B, [0, 0, 0], s * 0.7, pc);
        else star(B, { n: o.fl.n || 5, s, inner: o.fl.inner || 0.55, c0: pc, c1: mix(pc, WHITE, 0.2), cc: o.fl.cc || '#ffe28a', lift: 0.12, cup: 0.25 });
        B.pop();
      }
    }
  }

  /* ----------------------------------------------------------- stems/leaves */
  function stemPath(H, lean, arch, n, R) {
    const pts = [[0, 0, 0]], ang = [0]; let x = 0, y = 0, z = 0;
    const zd = (R() - 0.5) * 0.3;
    for (let i = 1; i <= n; i++) {
      const tm = (i - 0.5) / n, th = lean * tm + arch * tm * tm * tm;
      x += (Math.sin(th) * H) / n; y += (Math.cos(th) * H) / n; z += (zd * H) / n;
      pts.push([x, y, z]); ang.push(lean * (i / n) + arch * Math.pow(i / n, 3));
    }
    return { pts, ang, top: pts[n], aTop: ang[n], n, at: (t) => pts[Math.round(clamp(t, 0, 1) * n)], aa: (t) => ang[Math.round(clamp(t, 0, 1) * n)] };
  }
  const LK = {
    blade: { p: 0.3, q: 0.6, curl: -0.6, w: 0.09 },
    lance: { p: 0.5, q: 0.5, curl: -0.4, w: 0.22 },
    oval: { p: 0.45, q: 0.4, curl: -0.3, w: 0.5 },
    heart: { p: 0.3, q: 0.28, curl: -0.35, w: 0.85 },
    fern: { p: 0.4, q: 0.5, curl: -0.5, w: 0.32, ruf: 0.14, rufF: 7 },
  };
  function leaves(B, S, st, R) {
    const L = S.lf; if (!L) return;
    const k = LK[L.k || 'lance'], c0 = C(L.c0 || '#2d6a22'), c1 = C(L.c1 || '#68ad48');
    const mk = (o) => petal(B, Object.assign({ nu: 4, nv: 2, p: k.p, q: k.q, curl: L.curl == null ? k.curl : L.curl, ruf: k.ruf, rufF: k.rufF, c0, c1, ce: c1, br: 0.88 + R() * 0.24, ph: R() * 6 }, o));
    for (let i = 0; i < (LOD ? Math.ceil((L.nb || 0) * 0.6) : (L.nb || 0)); i++) mk({ len: L.len * (0.7 + R() * 0.5), wid: L.len * k.w * (L.wm || 1), tilt: (L.tilt || 0.6) + (R() - 0.5) * 0.4, yaw: i * 2.4 + R() * 0.4, r0: 0.012, y0: 0.01 });
    const ns = LOD ? Math.ceil((L.ns || 0) / 2) : (L.ns || 0);
    for (let i = 0; i < ns; i++) {
      const t = lerp(0.12, 0.78, i / Math.max(1, ns - 1)), pt = st.at(t);
      B.push({ p: pt });
      mk({ len: L.len * (1 - t * 0.5) * (0.8 + R() * 0.4), wid: L.len * k.w * (L.wm || 1) * (1 - t * 0.4), tilt: 1.05 + (R() - 0.5) * 0.4, yaw: i * 2.4, r0: 0.01 });
      B.pop();
    }
  }

  /* ----------------------------------------------------------------- heads */
  const HEAD = {};
  const BD = { N: 20, tiltI: 0.08, tiltO: 0.9, lenI: 0.6, lenO: 1, widI: 0.6, widO: 0.95, cupI: 1.0, cupO: 0.35, curlI: 0.9, curlO: 0.15, rec: -0.7, ruf: 0, rufF: 3, r0: 0.04, rg: 0.28, rise: 0.2, p: 0.5, q: 0.4, g: 1, jit: 0.14, nu: 4, nv: 2, ci: '#e11d48', co: '#fb7185' };

  HEAD.bloom = function (B, S, R) {
    const b = Object.assign({}, BD, S.b), cI = C(b.ci), cO = C(b.co), cB = b.cb ? C(b.cb) : null;
    const step = LOD && b.N > 10 ? 2 : 1, wk = step > 1 ? 1.4 : 1;
    for (let i = 0; i < b.N; i += step) {
      const f = b.N > 1 ? i / (b.N - 1) : 1, g = Math.pow(f, b.g);
      const tip = mix(cI, cO, g), base = cB ? mix(cB, tip, 0.15) : mul(tip, 0.55);
      petal(B, {
        nu: b.nu, nv: b.nv, len: lerp(b.lenI, b.lenO, g) * (0.92 + R() * 0.16), wid: lerp(b.widI, b.widO, g) * wk * (0.92 + R() * 0.16),
        p: b.p, q: b.q, cup: lerp(b.cupI, b.cupO, g), curl: lerp(b.curlI, b.curlO, g), rec: b.rec * g * g, ruf: b.ruf * (0.3 + 0.7 * g), rufF: b.rufF,
        twist: b.tw, notch: b.notch, tipW: b.tipW, tilt: lerp(b.tiltI, b.tiltO, g) + (R() - 0.5) * b.jit, yaw: i * 2.39996 + R() * 0.25,
        r0: b.r0 + b.rg * g, y0: b.rise * (1 - g), c0: base, c1: tip, ce: b.ce ? C(b.ce) : null, cg: b.cg,
        blotch: b.blotch && { c: C(b.blotch.c), ext: b.blotch.ext, w: b.blotch.w, a: b.blotch.a }, br: 0.9 + R() * 0.2, ph: R() * 6,
      });
    }
    const c = b.centre;
    if (c) { if (c.dome) dome(B, c.dome); if (c.st) stamens(B, Object.assign({}, c.st), R); }
  };

  HEAD.disk = function (B, S, R) {
    const d = Object.assign({ rows: 2, n: 14, p: 0.5, q: 0.6, cup: 0.15, curl: -0.2 }, S.d), c0 = C(d.c0), c1 = C(d.c1), ce = d.ce ? C(d.ce) : null;
    for (let r = 0; r < d.rows; r++) {
      const f = d.rows > 1 ? r / (d.rows - 1) : 1, n = Math.ceil((d.n + r * 2) / (LOD ? 2 : 1)), wk = LOD ? 1.5 : 1;
      for (let i = 0; i < n; i++) {
        petal(B, {
          nu: 3, nv: 2, len: lerp(d.len * 0.85, d.len, f) * (0.92 + R() * 0.16), wid: d.wid * wk * (0.9 + R() * 0.2), p: d.p, q: d.q, cup: d.cup, curl: d.curl,
          ruf: d.ruf, rufF: d.rufF, notch: d.notch, tipW: d.tipW, tilt: d.tilt + (1 - f) * 0.15 + (R() - 0.5) * 0.12, yaw: ((i + (r % 2) * 0.5) / n) * TAU + R() * 0.08,
          r0: d.cr * 0.85, y0: -0.02 + (1 - f) * 0.03, c0, c1, ce, cg: d.cg, blotch: d.blotch && { c: C(d.blotch.c), ext: d.blotch.ext, w: d.blotch.w }, br: 0.88 + R() * 0.24, ph: R() * 6,
        });
      }
    }
    if (d.centre === 'dome') dome(B, { r: d.cr, h: d.ch, c0: d.k0, c1: d.k1, dots: d.dots });
    else if (d.centre === 'cone') cone(B, { r: d.cr, h: d.ch, c0: d.k0, c1: d.k1 });
    if (d.st) stamens(B, Object.assign({}, d.st), R);
  };

  HEAD.trumpet = function (B, S, R) {
    const t = Object.assign({ sides: 7, tl: 0.4, r0: 0.06, r1: 0.18, n: 5 }, S.tr), tc0 = C(t.tc0 || t.l0), tc1 = C(t.tc1 || t.tc0 || t.l0);
    const tl = t.tl, r1 = t.r1;
    if (tl > 0.01) B.surf(3, t.sides, (a, b) => { const th = b * TAU, rr = lerp(t.r0, r1, Math.pow(a, t.tp || 1.6)), c = mix(tc0, tc1, a); return [Math.cos(th) * rr, a * tl, Math.sin(th) * rr, c[0], c[1], c[2]]; });
    const ring = (o, off) => {
      const l0 = C(o.l0), l1 = C(o.l1), ce = o.ce ? C(o.ce) : null;
      for (let i = 0; i < o.n; i++) {
        petal(B, {
          nu: o.nu || 4, nv: o.nv || 3, len: o.ll * (0.94 + R() * 0.12), wid: o.lw, p: o.p || 0.5, q: o.q || 0.45, cup: o.cup || 0.2, curl: o.lc || 0, rec: o.lr || 0, ruf: o.ruf || 0, rufF: o.rufF || 4,
          twist: o.tw || 0, notch: o.notch || 0, tilt: o.lt + (R() - 0.5) * 0.1, yaw: (i / o.n) * TAU + (o.yaw0 || 0) + off + (R() - 0.5) * 0.1, r0: r1 * 0.9, y0: tl, c0: l0, c1: l1, ce,
          blotch: o.eye && { c: C(o.eye.c), ext: o.eye.ext, w: o.eye.w, a: 0.95 }, br: 0.9 + R() * 0.2, ph: R() * 6, cg: o.cg,
        });
      }
    };
    ring(t, 0);
    if (t.in) ring(Object.assign({}, t, t.in), PI / t.n);
    if (t.st) stamens(B, Object.assign({ y: tl * 0.6 }, t.st), R);
    if (t.col) column(B, t.col, tl, R);
  };

  HEAD.spike = function (B, S, R, path) {
    const k = Object.assign({ n: 16, L: 0.6, s: 0.12, ft: 1.1, taper: 0.5, cb: '#8a5cd0', ct: '#cdb6f5', f: 'star' }, S.sk), cb = C(k.cb), ct = C(k.ct);
    if (!path) path = (t) => ({ p: [0, t * k.L, 0], a: 0 });
    if (k.axis !== 0) { const ax = []; for (let i = 0; i <= 6; i++) ax.push(path(i / 6).p); tube(B, ax, [0.012, 0.005], C(k.axc || '#5d9a3a'), C('#7cbd52'), 4); }
    const nF = LOD && k.n > 6 ? Math.ceil(k.n * 0.5) : k.n, sk = nF < k.n ? 1.35 : 1;
    for (let i = 0; i < nF; i++) {
      const f = nF > 1 ? i / (nF - 1) : 0, pa = path(lerp(k.t0 || 0.02, 1, f));
      const phi = k.ring ? (i / nF) * TAU : k.side ? (R() - 0.5) * k.side : i * 2.39996;
      const sz = k.s * sk * lerp(1, k.taper, f) * (0.85 + R() * 0.3), cA = mix(cb, ct, f);
      B.push({ p: pa.p, rz: -pa.a });
      B.push({ ry: phi, rz: -(k.ft + (R() - 0.5) * 0.2), p: [k.ax || 0.015, 0, 0] });
      floret(B, k.f, { s: sz, c0: cA, c1: k.ce ? mix(cA, C(k.ce), 0.6) : mix(cA, WHITE, 0.2), cc: k.cc ? C(k.cc) : null, n: k.fn }, R);
      B.pop(); B.pop();
    }
    if (k.tuft) for (let i = 0; i < 8; i++) petal(B, { nu: 3, nv: 2, len: 0.7 * k.tuft, wid: 0.13 * k.tuft, p: 0.3, q: 0.6, tilt: 0.5 + R() * 0.3, yaw: i * 0.8 + R() * 0.3, r0: 0.01, y0: 0.04, c0: C('#3b7a2a'), c1: C('#6bb04a'), curl: -0.4 });
  };

  HEAD.cluster = function (B, S, R) {
    const k = Object.assign({ shape: 'ball', R: 0.5, n: 40, f: 'star', s: 0.1 }, S.cl), pal = k.pal.map(C), kn = LOD ? Math.ceil(k.n * 0.5) : k.n, ks = LOD ? 1.3 : 1;
    if (k.shape === 'cloud') {
      const g = C('#6fa04a');
      for (let i = 0; i < kn; i++) {
        const a = R() * TAU, up = 0.35 + R() * 0.65, rad = k.R * (0.4 + R() * 0.8), end = [Math.cos(a) * rad * up, 0.1 + up * k.R * 1.1, Math.sin(a) * rad * up];
        thread(B, [[0, 0, 0], [end[0] * 0.5, end[1] * 0.55, end[2] * 0.5], end], 0.012, [-Math.sin(a), 0, Math.cos(a)], g, g);
        floret(B, 'star', { s: k.s * (0.7 + R() * 0.6), c0: pal[Math.floor(R() * pal.length)], c1: WHITE, cc: '#fff6c0', n: 5 }, R);
        B.push({ p: end }); floret(B, 'star', { s: k.s * (0.7 + R() * 0.6), c0: pal[Math.floor(R() * pal.length)], c1: WHITE, cc: '#fff6c0', n: 5 }, R); B.pop();
      }
      return;
    }
    for (let i = 0; i < kn; i++) {
      const u = R(), th = R() * TAU; let p, nrm;
      if (k.shape === 'ball') { const y = u * 2 - 1, r = Math.sqrt(1 - y * y); nrm = [r * Math.cos(th), y, r * Math.sin(th)]; p = nrm.map((x) => x * k.R); }
      else if (k.shape === 'dome') { const y = Math.pow(u, 0.6), r = Math.sqrt(1 - y * y); nrm = [r * Math.cos(th), y, r * Math.sin(th)]; p = [nrm[0] * k.R, nrm[1] * k.R * 0.55, nrm[2] * k.R]; nrm = [nrm[0] * 0.7, 1, nrm[2] * 0.7]; }
      else { const r = Math.sqrt(u) * k.R; p = [Math.cos(th) * r, (1 - r / k.R) * 0.12 * k.R, Math.sin(th) * r]; nrm = [Math.cos(th) * 0.3, 1, Math.sin(th) * 0.3]; }
      const q = clamp(0.5 + 0.5 * Math.sin(p[0] * 4 + p[1] * 3 + p[2] * 2) + (R() - 0.5) * 0.7, 0, 0.999), pc = pal[Math.floor(q * pal.length)];
      B.push({ p, q: qFromY(nrm), ry: R() * TAU });
      floret(B, k.f, { s: k.s * ks * (0.8 + R() * 0.4), c0: pc, c1: mix(pc, WHITE, 0.25), cc: k.cc ? C(k.cc) : null, n: k.fn }, R);
      B.pop();
      if (k.f2) { B.push({ p: [p[0] + nrm[0] * 0.01, p[1] + nrm[1] * 0.01 + 0.03, p[2] + nrm[2] * 0.01], q: qFromY(nrm) }); floret(B, 'star', { s: k.f2.s, c0: C(k.f2.c), c1: C(k.f2.c), n: 5 }, R); B.pop(); }
    }
  };

  function orchidFlower(B, o, R) {
    const c0 = C(o.c0), c1 = C(o.c1 || o.c0), lip = C(o.lip || o.c1), sp = C(o.sp || '#ffffff');
    B.push({ rx: PI / 2 });
    const sep = (yaw, len, wid, tilt) => petal(B, { nu: 4, nv: 3, len, wid, p: 0.5, q: 0.5, cup: 0.25, tilt, yaw, r0: 0.04, c0: mix(c0, WHITE, 0.2), c1: c0, ce: c1, br: 1 });
    sep(-PI / 2, 0.95, 0.5, 1.45); sep(PI * 0.17, 0.9, 0.45, 1.5); sep(PI * 0.83, 0.9, 0.45, 1.5);
    petal(B, { nu: 4, nv: 4, len: 0.95, wid: 1.0, p: 0.42, q: 0.38, cup: 0.2, tilt: 1.4, yaw: 0, r0: 0.05, c0: mix(c0, WHITE, 0.3), c1: c0, ce: c1, br: 1.05 });
    petal(B, { nu: 4, nv: 4, len: 0.95, wid: 1.0, p: 0.42, q: 0.38, cup: 0.2, tilt: 1.4, yaw: PI, r0: 0.05, c0: mix(c0, WHITE, 0.3), c1: c0, ce: c1, br: 1.05 });
    petal(B, { nu: 3, nv: 3, len: 0.5, wid: 0.45, p: 0.4, q: 0.4, cup: 0.8, tilt: 1.2, yaw: PI / 2, r0: 0.05, c0: lip, c1: mix(lip, sp, 0.3), blotch: { c: sp, ext: 0.3, w: 0.5, a: 0.8 } });
    petal(B, { nu: 2, nv: 2, len: 0.32, wid: 0.2, tilt: 0.85, yaw: PI / 2 - 0.55, r0: 0.04, c0: lip, c1: lip });
    petal(B, { nu: 2, nv: 2, len: 0.32, wid: 0.2, tilt: 0.85, yaw: PI / 2 + 0.55, r0: 0.04, c0: lip, c1: lip });
    blob(B, { p: [0, 0.07, 0], r: [0.08, 0.1, 0.08], seg: 5, rings: 3, c0: sp, c1: C('#f2e48a') });
    B.pop();
  }
  HEAD.orchid = function (B, S, R, path) {
    const k = Object.assign({ n: 6, s: 0.3, t0: 0.5 }, S.or);
    for (let i = 0; i < k.n; i++) {
      const f = i / (k.n - 1), pa = path(lerp(k.t0, 0.98, f)), sc = k.s * lerp(1, 0.45, f * f);
      B.push({ p: pa.p, rz: -pa.a }); B.push({ ry: (i % 2) * PI + (R() - 0.5) * 0.3, rz: -0.25, p: [0.03, 0, 0], s: sc });
      orchidFlower(B, k, R); B.pop(); B.pop();
    }
  };

  /* ---- tropicals ---- */
  HEAD.bird = function (B, S, R) {
    const o = C('#ff7a00'), o2 = C('#ffb000');
    petal(B, { nu: 5, nv: 4, len: 1.3, wid: 0.5, p: 0.4, q: 0.55, cup: 1.7, curl: 0.35, tilt: 1.25, yaw: 0, r0: 0.05, c0: C('#2f6a34'), c1: C('#9a3b4a'), ce: C('#b04050'), br: 1 });
    for (let i = 0; i < 3; i++) petal(B, { nu: 4, nv: 3, len: 1.3, wid: 0.24, p: 0.5, q: 0.7, cup: 0.3, curl: 0.1, tilt: 0.25 + i * 0.12, yaw: -0.12 + i * 0.12, r0: 0.35, y0: 0.18, c0: o, c1: o2, br: 1 });
    for (let i = 0; i < 2; i++) petal(B, { nu: 4, nv: 3, len: 0.85, wid: 0.16, p: 0.4, q: 0.6, tilt: 0.55 + i * 0.1, yaw: -0.06 + i * 0.1, r0: 0.3, y0: 0.2, c0: C('#1c2f9a'), c1: C('#4a6af0'), br: 1 });
  };
  HEAD.anthurium = function (B, S, R) {
    petal(B, { nu: 5, nv: 6, len: 1.1, wid: 1.25, p: 0.28, q: 0.24, cup: 0.15, curl: 0.15, tilt: 0.75, yaw: 0, r0: 0.04, c0: C('#a0081c'), c1: C('#e8142f'), ce: C('#ff4a5a'), br: 1.05 });
    tube(B, [[0.05, 0.02, 0], [0.22, 0.4, 0], [0.38, 0.75, 0], [0.52, 1.0, 0]], [0.075, 0.035], C('#f4ead0'), C('#e8c24a'), 6);
  };
  HEAD.heliconia = function (B, S, R) {
    for (let i = 0; i < 8; i++) {
      const f = i / 7, s = lerp(1, 0.55, f);
      B.push({ p: [0, i * 0.2, 0], ry: i * PI });
      petal(B, { nu: 4, nv: 3, len: 0.7 * s, wid: 0.42 * s, p: 0.4, q: 0.5, cup: 1.1, curl: 0.55, tilt: 1.0, yaw: 0, r0: 0.04, c0: C('#c81a18'), c1: C('#ff3a22'), ce: C('#ffd23a'), edgeAmt: 0.9, br: 1 });
      B.pop();
    }
  };
  HEAD.bromeliad = function (B, S, R) {
    for (let i = 0; i < 16; i++) {
      const f = i / 15;
      petal(B, { nu: 5, nv: 2, len: lerp(1.6, 0.9, f), wid: 0.28, p: 0.3, q: 0.6, curl: -0.6, tilt: lerp(1.1, 0.35, f) + (R() - 0.5) * 0.2, yaw: i * 2.4, r0: 0.04, c0: C('#9a1f3a'), c1: C('#4a8a3a'), cg: 0.7, br: 0.9 + R() * 0.2 });
    }
    for (let i = 0; i < 9; i++) {
      const f = i / 8;
      petal(B, { nu: 3, nv: 2, len: 0.7 * lerp(1, 0.5, f), wid: 0.22, p: 0.4, q: 0.6, cup: 0.5, tilt: lerp(0.8, 0.15, f), yaw: i * 2.4, r0: 0.03, y0: f * 0.55, c0: C('#d41e5c'), c1: C('#ff5a9a') });
    }
    for (let i = 0; i < 6; i++) speck(B, [Math.cos(i * 2) * 0.06, 0.65 + i * 0.03, Math.sin(i * 2) * 0.06], 0.05, C('#7a3acf'));
  };
  HEAD.protea = function (B, S, R) {
    const N = 40;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      petal(B, { nu: 4, nv: 2, len: lerp(0.55, 1.0, f), wid: lerp(0.28, 0.42, f), p: 0.45, q: 0.7, cup: 0.4, curl: 0.15, rec: -0.5 * f, tilt: lerp(0.05, 1.15, f) + (R() - 0.5) * 0.1, yaw: i * 2.39996, r0: 0.1 + f * 0.25, y0: (1 - f) * 0.15,
        c0: C('#f4d6c2'), c1: mix(C('#b02a5a'), C('#f2708f'), f), ce: C('#ffe8dc'), br: 0.9 + R() * 0.2 });
    }
    cone(B, { r: 0.42, h: 0.5, c0: '#fff0e0', c1: '#d86a8a' });
  };
  HEAD.torch = function (B, S, R) {
    const N = 46;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      petal(B, { nu: 4, nv: 2, len: lerp(0.95, 0.45, f), wid: lerp(0.6, 0.3, f), p: 0.5, q: 0.45, cup: 0.5, rec: -0.4, tilt: lerp(1.0, 0.3, f) + (R() - 0.5) * 0.1, yaw: i * 2.39996, r0: lerp(0.35, 0.08, f), y0: f * 1.0,
        c0: C('#c8102e'), c1: mix(C('#e8203a'), C('#ff8fa0'), f), ce: C('#ffe0a0'), edgeAmt: 0.8, br: 0.9 + R() * 0.2 });
    }
    for (let i = 0; i < 12; i++) speck(B, [Math.cos(i) * 0.05, 1.05 + R() * 0.05, Math.sin(i) * 0.05], 0.04, C('#ffe27a'));
  };
  HEAD.passion = function (B, S, R) {
    for (let i = 0; i < 10; i++) petal(B, { nu: 4, nv: 2, len: 1.0, wid: 0.3, p: 0.5, q: 0.55, cup: 0.2, tilt: 1.35 + (i % 2) * 0.1, yaw: (i / 10) * TAU, r0: 0.08, c0: C('#dfe4ff'), c1: C('#b7c4ff'), br: 1.0 });
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * TAU + R() * 0.1, dx = Math.cos(a), dz = Math.sin(a), ln = 0.45 + R() * 0.15;
      const pts = [[dx * 0.12, 0.03, dz * 0.12], [dx * (0.12 + ln * 0.5), 0.1, dz * (0.12 + ln * 0.5)], [dx * (0.12 + ln), 0.1 + R() * 0.05, dz * (0.12 + ln)]];
      thread(B, pts, 0.03, [-dz, 0, dx], i % 2 ? C('#4a2a9a') : C('#7a4acf'), C('#f2eaff'));
    }
    tube(B, [[0, 0, 0], [0, 0.3, 0]], [0.035, 0.03], C('#8ab04a'), C('#8ab04a'), 5);
    stamens(B, { n: 5, len: 0.12, r: 0.12, out: 0.1, c: '#9ab050', ac: '#e8c800', as: 0.07, y: 0.28 }, R);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; speck(B, [Math.cos(a) * 0.12, 0.45, Math.sin(a) * 0.12], 0.05, C('#4a8a3a')); }
  };
  HEAD.bat = function (B, S, R) {
    const d0 = C('#1f0a24'), d1 = C('#4a1a54');
    for (let s = 0; s < 2; s++) petal(B, { nu: 5, nv: 4, len: 1.3, wid: 1.0, p: 0.5, q: 0.4, cup: 0.3, curl: 0.2, tilt: 1.0, yaw: s * PI, r0: 0.05, c0: d0, c1: d1, br: 1.0 });
    for (let s = 0; s < 2; s++) petal(B, { nu: 4, nv: 3, len: 0.75, wid: 0.5, p: 0.5, q: 0.45, cup: 0.5, tilt: 0.3, yaw: PI / 2 + s * PI, r0: 0.05, c0: C('#3a1642'), c1: C('#6a2f74') });
    for (let i = 0; i < 14; i++) {
      const dx = (R() - 0.5) * 0.4, dz = (R() - 0.5) * 0.4, ln = 0.9 + R() * 0.8;
      thread(B, [[0, 0.02, 0], [dx * 0.5, -ln * 0.5, dz * 0.5], [dx, -ln, dz]], 0.02, [1, 0, 0], C('#3a1a40'), C('#5a2a60'));
    }
    blob(B, { p: [0, 0.08, 0], r: [0.1, 0.12, 0.1], seg: 5, rings: 3, c0: '#2a0f30', c1: '#5a2a60' });
  };

  /* ------------------------------------------------------------- build herb */
  function buildHerb(S, seed) {
    const R = rng(seed), B = Builder(), H = S.h, st0 = S.st || {};
    const lean = st0.lean == null ? (R() - 0.5) * 0.3 : st0.lean, arch = st0.arch || 0;
    const sp = stemPath(H, lean, arch, LOD ? 3 : 6, R);
    tube(B, sp.pts, [st0.r0 || 0.016, st0.r1 || 0.009], C(S.sc0 || '#3f7a2c'), C(S.sc1 || '#6aa845'), LOD ? 3 : 5);
    leaves(B, S, sp, R);
    B.push({ p: sp.top, rz: -sp.aTop });
    const face = S.face == null ? ({ disk: 0.7, trumpet: 0.3 }[S.type] || 0) : S.face;
    if (face) B.push({ rz: -face });
    B.push({ s: S.hs || 0.2 });
    if (S.type === 'spike' || S.type === 'orchid') {
      const al = S.along;
      if (al) {
        // head scale is baked in: build florets directly along the stem path
        B.pop(); B.pop(); if (face) B.pop();
        B.push({ p: [0, 0, 0] });
        const path = (t) => { const tt = lerp(al[0], al[1], t); return { p: sp.at(tt), a: sp.aa(tt) }; };
        HEAD[S.type](B, S, R, path); B.pop();
        return B.geo(H);
      }
    }
    HEAD[S.type](B, S, R, S.type === 'orchid' ? (t) => ({ p: [0, t * 1, 0], a: 0 }) : null);
    return B.geo(H);
  }

  /* ------------------------------------------------------------------ trees */
  function buildTree(o, seed) {
    const R = rng(seed), B = Builder(), th = o.th, tr = o.tr, cr = o.cr;
    const bark0 = C(o.bark0 || '#4f382a'), bark1 = C(o.bark1 || '#7a5c42');
    const lean = (R() - 0.5) * 0.25, tp = [];
    for (let i = 0; i <= 5; i++) { const t = i / 5; tp.push([lean * t * t * th * 0.3, t * th, 0]); }
    tube(B, tp, [tr, tr * 0.45], bark0, bark1, 6);
    const top = tp[5], nb = o.nb || 5, blobs = [];
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * TAU + R(), t = 0.55 + R() * 0.35, hp = tp[Math.round(t * 5)], ln = cr * (0.55 + R() * 0.4);
      const end = [hp[0] + Math.cos(a) * ln, hp[1] + ln * (0.35 + R() * 0.45), hp[2] + Math.sin(a) * ln];
      const mid = [(hp[0] + end[0]) / 2, (hp[1] + end[1]) / 2 - ln * 0.08, (hp[2] + end[2]) / 2];
      tube(B, [hp, mid, end], [tr * 0.38, tr * 0.12], bark0, bark1, 4);
      blobs.push(end);
    }
    blobs.push([top[0], top[1] + cr * 0.3, top[2]]);
    const per = Math.floor(o.leafN / blobs.length);
    blobs.forEach((b) => foliage(B, R, { c: b, r: [cr * 0.62, cr * (o.flat ? 0.38 : 0.52), cr * 0.62], n: per, size: o.ls || 0.5, c0: o.l0, c1: o.l1, fl: o.fl, bare: o.bare }));
    return B.geo(th + cr);
  }
  function buildShrub(o, seed) {
    const R = rng(seed), B = Builder();
    for (let i = 0; i < o.blobs; i++) {
      const c = [(R() - 0.5) * o.r * 1.1, o.h * (0.4 + R() * 0.35), (R() - 0.5) * o.r * 1.1];
      foliage(B, R, { c, r: [o.r * 0.55, o.h * 0.5, o.r * 0.55], n: Math.floor(o.leafN / o.blobs), size: o.ls || 0.3, c0: o.l0, c1: o.l1, fl: o.fl });
    }
    for (let i = 0; i < (LOD ? Math.ceil((o.balls || 0) * 0.6) : (o.balls || 0)); i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * o.r * 0.75, p = [Math.cos(a) * rr, o.h * (0.55 + 0.4 * (1 - rr / o.r)), Math.sin(a) * rr];
      B.push({ p, ry: R() * TAU });
      HEAD.cluster(B, { cl: Object.assign({}, o.ball) }, R);
      B.pop();
    }
    for (let i = 0; i < (o.spikes || 0); i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * o.r * 0.7;
      B.push({ p: [Math.cos(a) * rr, o.h * (0.7 + R() * 0.25), Math.sin(a) * rr], ry: R() * TAU, rz: -0.5 - R() * 0.4 });
      HEAD.spike(B, { sk: o.spike }, R); B.pop();
    }
    return B.geo(o.h + 0.5);
  }
  function buildArch(o, seed) {
    const R = rng(seed), B = Builder(), w = o.w || 2.6, h = o.h || 3.2;
    const P = (t) => {
      if (t < 0.28) return [-w / 2, h * 0.68 * (t / 0.28), 0];
      if (t < 0.72) { const a = PI * (1 - (t - 0.28) / 0.44); return [Math.cos(a) * w / 2, h * 0.68 + Math.sin(a) * h * 0.32, 0]; }
      return [w / 2, h * 0.68 * (1 - (t - 0.72) / 0.28), 0];
    };
    const pts = []; for (let i = 0; i <= 24; i++) pts.push(P(i / 24));
    tube(B, pts, [0.07, 0.07], C(o.wood || '#e9e2d0'), C(o.wood || '#e9e2d0'), 6);
    const c0 = o.l0, c1 = o.l1, pal = o.fl.pal;
    for (let i = 0; i < (LOD ? 24 : 46); i++) {
      const t = i / (LOD ? 23 : 45), p = P(t);
      foliage(B, R, { c: [p[0], p[1], 0], r: [0.34, 0.34, 0.48], n: 16, size: 0.26, c0, c1 });
    }
    const fl = o.fl;
    if (fl.k === 'raceme') {
      for (let i = 0; i < (LOD ? 32 : 64); i++) {
        const t = lerp(0.24, 0.76, R()), p = P(t), z = (R() - 0.5) * 0.9, ln = 0.5 + R() * 0.9, hp = [p[0] * 1 + (R() - 0.5) * 0.2, p[1] - 0.05, z];
        const nf = 14, cA = C(pal[Math.floor(R() * pal.length)]);
        for (let j = 0; j < nf; j++) {
          const f = j / (nf - 1), sz = lerp(0.16, 0.07, f), a = j * 2.4;
          const c = mix(cA, C(pal[pal.length - 1]), f * 0.6);
          B.push({ p: [hp[0] + Math.cos(a) * 0.05, hp[1] - f * ln, hp[2] + Math.sin(a) * 0.05], ry: a, rz: PI - 0.4 });
          floret(B, 'card', { s: sz, c0: mul(c, 0.8), c1: mix(c, WHITE, 0.3) }, R); B.pop();
        }
        tube(B, [hp, [hp[0], hp[1] - ln * 0.5, hp[2]], [hp[0], hp[1] - ln, hp[2]]], [0.01, 0.004], C('#5a8a3a'), C('#5a8a3a'), 3);
      }
    } else {
      for (let i = 0; i < (LOD ? Math.ceil(fl.n * 0.5) : fl.n); i++) {
        const t = R(), p = P(t), a = R() * TAU, d = 0.18 + R() * 0.3;
        const pos = [p[0] + Math.cos(a) * d * 0.7, p[1] + Math.sin(a) * d * 0.5, Math.sin(a * 2) * 0.45 + (R() - 0.5) * 0.6];
        const pc = C(pal[Math.floor(R() * pal.length)]);
        B.push({ p: pos, q: qFromY([Math.cos(a) * 0.6, 0.5, 0.6 + R() * 0.4]), ry: R() * TAU });
        floret(B, fl.f, { s: fl.s * (LOD ? 1.3 : 1) * (0.8 + R() * 0.4), c0: pc, c1: mix(pc, WHITE, 0.25), cc: fl.cc ? C(fl.cc) : null, n: fl.fn }, R);
        B.pop();
      }
    }
    return B.geo(h + 1);
  }
  function buildWater(o, seed) {
    const R = rng(seed), B = Builder();
    const pad = (cx, cz, r, c0, c1, y) => {
      const n = 22, ctr = B.vert(cx, y, cz, c0), ring = [];
      const gap = 0.35;
      for (let i = 0; i <= n; i++) { const a = gap + (i / n) * (TAU - gap * 1.1); ring.push(B.vert(cx + Math.cos(a) * r, y + 0.02, cz + Math.sin(a) * r, mix(c0, c1, 0.7 + R() * 0.3))); }
      for (let i = 0; i < n; i++) B.tri(ctr, ring[i], ring[i + 1]);
    };
    if (o.type === 'lily') {
      pad(0, 0, 0.55, C('#2f6a34'), C('#4f8f46'), 0.01);
      pad(0.7, 0.4, 0.38, C('#2f6a34'), C('#4f8f46'), 0.01);
      B.push({ p: [-0.1, 0.03, 0.05], s: 0.32 });
      HEAD.bloom(B, { b: { N: 22, tiltI: 0.5, tiltO: 1.35, lenI: 0.6, lenO: 1, widI: 0.3, widO: 0.4, p: 0.5, q: 0.75, cupI: 0.4, cupO: 0.2, curlI: 0.3, curlO: 0, rec: -0.3, rg: 0.2, rise: 0.1, ci: o.ci, co: o.co, cb: '#f4f0d0', centre: { st: { n: 18, len: 0.4, r: 0.1, out: 0.15, c: '#ffd23c', ac: '#e8a800', as: 0.03, y: 0.05 } } } }, R);
      B.pop();
      return B.geo(1);
    }
    // lotus: tall leaf on a stem, flower on a stem, seed pod
    const lstem = [[0.9, 0, 0], [0.92, 0.6, 0.02], [0.95, 1.2, 0.05]];
    tube(B, lstem, [0.03, 0.02], C('#4a7a3a'), C('#6a9a4a'), 5);
    B.surf(3, 22, (a, b) => { const th = b * TAU, r = a * 0.8, y = 1.2 + Math.pow(a, 2.5) * 0.35 - 0.05 + (a === 0 ? -0.04 : 0), c = mix(C('#2f6a3a'), C('#5a9a52'), Math.pow(a, 0.8) * (0.8 + 0.2 * Math.sin(th * 9))); return [0.95 + Math.cos(th) * r, y, 0.05 + Math.sin(th) * r, c[0], c[1], c[2]]; });
    const fstem = [[0, 0, 0], [-0.04, 0.55, 0], [-0.05, 1.15, 0.02]];
    tube(B, fstem, [0.035, 0.025], C('#5a8a4a'), C('#86ad60'), 5);
    B.push({ p: [-0.05, 1.15, 0.02], s: 0.45 });
    HEAD.bloom(B, { b: { N: 26, tiltI: 0.08, tiltO: 1.2, lenI: 0.5, lenO: 1, widI: 0.4, widO: 0.55, p: 0.5, q: 0.7, cupI: 0.9, cupO: 0.4, curlI: 0.7, curlO: 0.15, rec: -0.5, rg: 0.28, rise: 0.12, ci: o.ci, co: o.co, cb: '#f3efc8', centre: { dome: { r: 0.18, h: 0.1, c0: '#e8d23a', c1: '#c8b020', dots: 0.2 } } } }, R);
    B.pop();
    const sp = [[0.45, 0, -0.5], [0.46, 0.5, -0.52], [0.47, 1.0, -0.52]];
    tube(B, sp, [0.025, 0.02], C('#5a8a4a'), C('#86ad60'), 4);
    B.surf(2, 10, (a, b) => { const th = b * TAU, r = (1 - a) * 0.13 + a * 0.1; return [0.47 + Math.cos(th) * r, 1.0 + a * 0.08, -0.52 + Math.sin(th) * r, 0.5, 0.6, 0.2]; });
    return B.geo(1.4);
  }

  /* ---------------------------------------------------------------- dispatch */
  function merge(a, b) {
    const o = Object.assign({}, a);
    Object.keys(b).forEach((k) => { o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? merge(a[k], b[k]) : b[k]; });
    return o;
  }
  NS.build = function (THREE, sp, vi, seed, lod) {
    T = THREE; LOD = lod ? 1 : 0;
    const S = vi != null && sp.vars ? merge(sp, sp.vars[vi]) : sp;
    switch (S.kind) {
      case 'tree': return buildTree(S.tree, seed);
      case 'shrub': return buildShrub(S.shrub, seed);
      case 'arch': return buildArch(S.arch, seed);
      case 'water': return buildWater(S.water, seed);
      default: return buildHerb(S, seed);
    }
  };
  // generic, non-species geometry used for scenery
  NS.buildScenery = function (THREE, kind, seed, lod) {
    T = THREE; LOD = lod ? 1 : 0;
    const R = rng(seed);
    if (kind === 'bush') return buildShrub({ blobs: 5, r: 1.3, h: 1.3, leafN: 320, ls: 0.34, l0: '#2a5f26', l1: '#5fa042' }, seed);
    if (kind === 'oak') return buildTree({ th: 5.5, tr: 0.32, cr: 4.2, nb: 6, leafN: 1500, ls: 0.62, l0: '#2b5e28', l1: '#6fae44' }, seed);
    if (kind === 'birch') return buildTree({ th: 7, tr: 0.2, cr: 2.6, nb: 5, leafN: 1000, ls: 0.5, l0: '#4b8a30', l1: '#9acd54', bark0: '#cfc8b8', bark1: '#eee8da' }, seed);
    if (kind === 'conifer') {
      const B = Builder();
      tube(B, [[0, 0, 0], [0, 1.2, 0]], [0.18, 0.14], C('#4a3326'), C('#5a4030'), 5);
      for (let i = 0; i < 7; i++) {
        const f = i / 6, y = 1.2 + f * 6.2, r = lerp(2.0, 0.5, f);
        B.surf(2, 10, (a, b) => { const th = b * TAU, rr = r * (1 - a) * (1 + 0.12 * Math.sin(th * 5 + i)), c = mix(C('#1e4a2a'), C('#3f7a3c'), a * 0.6 + f * 0.4); return [Math.cos(th) * rr, y + a * 1.9 - (a === 0 ? 0.2 : 0), Math.sin(th) * rr, c[0] * (0.7 + 0.3 * (1 - a)), c[1] * (0.7 + 0.3 * (1 - a)), c[2]]; });
      }
      return B.geo(9);
    }
    if (kind === 'pad') return buildWater({ type: 'lily', ci: '#ffffff', co: '#ffffff' }, seed);
    return null;
  };
  NS.petalGeo = function (THREE) {
    T = THREE; LOD = 0;
    const B = Builder();
    petal(B, { nu: 3, nv: 2, len: 0.2, wid: 0.12, p: 0.5, q: 0.4, cup: 0.6, curl: 0.5, c0: [1, 1, 1], c1: [1, 1, 1] });
    return B.geo(1);
  };
  NS.carpetGeo = function (THREE) {
    T = THREE; LOD = 0;
    const B = Builder(), R = rng(7);
    tube(B, [[0, 0, 0], [0.02, 0.18, 0]], [0.008, 0.005], C('#4a8a35'), C('#6aa845'), 3);
    petal(B, { nu: 2, nv: 2, len: 0.14, wid: 0.06, tilt: 0.9, yaw: 0, r0: 0.01, c0: C('#3d7a2c'), c1: C('#5a9a3e') });
    petal(B, { nu: 2, nv: 2, len: 0.12, wid: 0.06, tilt: 0.9, yaw: 3.3, r0: 0.01, y0: 0.05, c0: C('#3d7a2c'), c1: C('#5a9a3e') });
    B.push({ p: [0.02, 0.18, 0], rz: -0.5 });
    star(B, { n: 6, s: 0.09, inner: 0.55, c0: WHITE, c1: WHITE, cc: C('#f4c430'), lift: 0.15, cup: 0.15 });
    B.pop();
    return B.geo(0.25);
  };
  NS.grassGeo = function (THREE) {
    T = THREE; LOD = 0;
    const g = new T.BufferGeometry(), pos = [], col = [], idx = [], seg = 3, c0 = C('#437f2b'), c1 = C('#a6d45a');
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, w = 0.5 * (1 - Math.pow(t, 1.6)) * 0.07, y = t, z = t * t * 0.35;
      const c = mix(c0, c1, Math.pow(t, 0.8));
      pos.push(-w, y, z, w, y, z); col.push(c[0], c[1], c[2], c[0], c[1], c[2]);
    }
    for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.9, 0.35);
    const bend = new Float32Array(pos.length / 3); for (let i = 0; i < bend.length; i++) bend[i] = Math.pow(pos[i * 3 + 1], 2);
    g.setAttribute('aBend', new T.BufferAttribute(bend, 1));
    g.computeBoundingSphere();
    return g;
  };
})();
