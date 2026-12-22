/* ==========================================================================
   Shikha (Mero Mutu) - the botanical catalogue
   100 requested varieties (+ Sunflower) - each with its own procedural model
   parameters, colours and the garden sections where it grows.
   zones: for herbs = relative planting weight, for shrubs / trees / arches =
          number of plants in that section.
   vz:    optional {zone: variantIndex} to force a colour variant in a section.
   ========================================================================== */
(function () {
  'use strict';
  const NS = (window.Shikha = window.Shikha || {});
  const SP = (NS.species = []);
  const add = (name, kind, type, h, hs, zones, cfg) => SP.push(Object.assign({ name, kind, type, h, hs, zones, sc: [0.82, 1.22] }, cfg));
  const LF = (k, len, o) => Object.assign({ k, len, nb: 0, ns: 0, c0: '#2d6a22', c1: '#68ad48' }, o);
  const DARK = { c0: '#1f5a2a', c1: '#3f8a44' }, GREY = { c0: '#5e8a62', c1: '#9bbd9a' }, FRESH = { c0: '#3f7d2b', c1: '#86c04f' };

  /* ---------------- Romantic / classic cut flowers ---------------- */
  add('Rose', 'herb', 'bloom', 1.0, 0.2, { rose: 9, pink: 3, white: 2, wild: 0.5 }, {
    vz: { white: 3, pink: 1 }, lf: LF('oval', 0.3, { ns: 6, wm: 0.6, tilt: 0.9, ...DARK }),
    b: { N: 22, tiltO: 0.85, g: 1.4, lenI: 0.7, cupI: 1.5, curlI: 1.3, rec: -1.0, widI: 0.8, rg: 0.22, ci: '#a30f2a', co: '#e5314f' },
    vars: [{}, { b: { ci: '#e0608a', co: '#ffb0c8' } }, { b: { ci: '#e0a812', co: '#ffe27a' } }, { b: { ci: '#efe9dc', co: '#ffffff', cb: '#cfe0a8' } }]
  });
  add('Peony', 'herb', 'bloom', 0.9, 0.3, { rose: 5, pink: 4 }, {
    vars: [{}, { b: { ci: '#f5d5e0', co: '#ffffff' } }, { b: { ci: '#c2185b', co: '#f06292' } }], lf: LF('oval', 0.35, { ns: 5, wm: 0.8, ...DARK }),
    b: { N: 38, tiltO: 1.1, widO: 1.3, lenO: 1.1, ruf: 0.3, rufF: 5, ci: '#e86a9a', co: '#ffc9dc', cupI: 1, curlI: 0.8, rec: -0.8 }
  });
  add('Ranunculus', 'herb', 'bloom', 0.7, 0.15, { rose: 4, tulip: 2 }, {
    vars: [{}, { b: { ci: '#e0508a', co: '#ffa0c8' } }, { b: { ci: '#f0b000', co: '#ffe060' } }, { b: { ci: '#f0e8e0', co: '#ffffff' } }], lf: LF('fern', 0.3, { nb: 5, tilt: 0.7, ...FRESH }),
    b: { N: 46, tiltO: 0.85, lenI: 0.4, widI: 0.6, widO: 0.85, cupI: 1, ci: '#ff6a1f', co: '#ffa552' }
  });
  add('Gardenia', 'herb', 'bloom', 0.8, 0.2, { rose: 2, white: 4 }, {
    lf: LF('oval', 0.35, { ns: 7, wm: 0.7, ...DARK }),
    b: { N: 14, tiltO: 1.3, ci: '#f3efdd', co: '#fffef6', cb: '#b9d18a', tw: 0.4, widO: 1.1 }
  });
  add('Camellia', 'herb', 'bloom', 0.9, 0.2, { rose: 2, pink: 2, orchid: 2 }, {
    lf: LF('oval', 0.35, { ns: 7, wm: 0.7, ...DARK }),
    b: { N: 22, tiltO: 1.2, ruf: 0.08, ci: '#d9234c', co: '#ff6f91', centre: { st: { n: 20, len: 0.45, r: 0.1, out: 0.1, c: '#fff0a0', ac: '#f5c400', as: 0.03, y: 0.05 } } }
  });
  add('Lisianthus', 'herb', 'bloom', 1.0, 0.17, { rose: 3, pink: 2 }, {
    lf: LF('lance', 0.25, { ns: 6, ...GREY }), b: { N: 12, tiltO: 0.85, cupO: 0.5, ruf: 0.15, ci: '#7f5fd0', co: '#c7b3f0', ce: '#ffffff' }
  });
  add('Carnation', 'herb', 'bloom', 0.9, 0.17, { rose: 3, pink: 3 }, {
    lf: LF('blade', 0.4, { nb: 6, tilt: 0.5, ...GREY }), b: { N: 34, ruf: 0.35, rufF: 8, notch: 0.3, widO: 0.7, tiltO: 0.8, ci: '#e0305a', co: '#ff94ac' }
  });
  add('Sweet William', 'herb', 'cluster', 0.7, 1, { rose: 3, pink: 2 }, {
    lf: LF('lance', 0.28, { ns: 6, ...FRESH }), cl: { shape: 'dome', R: 0.5, n: 24, f: 'star', fn: 5, s: 0.13, pal: ['#c2185b', '#f48fb1', '#ffffff', '#e91e63'], cc: '#fff' }
  });
  add('Stock Flower', 'herb', 'spike', 0.9, 1, { rose: 3, white: 1 }, {
    lf: LF('lance', 0.4, { nb: 6, tilt: 0.6, ...GREY }), sk: { n: 20, L: 0.55, f: 'star', fn: 4, s: 0.13, ft: 1.2, taper: 0.6, cb: '#b040b8', ct: '#f2b6f2', cc: '#fff2a0' }
  });
  add('Anemone', 'herb', 'bloom', 0.7, 0.16, { rose: 2, tulip: 2 }, {
    vars: [{}, { b: { ci: '#e8e0f8', co: '#ffffff', cb: '#c0b8d8' } }, { b: { ci: '#b0102a', co: '#e8405a' } }], lf: LF('fern', 0.3, { nb: 5, tilt: 0.7, ...FRESH }),
    b: { N: 8, tiltI: 1.25, tiltO: 1.35, lenI: 0.9, lenO: 1, widI: 0.9, widO: 1, cupI: 0.3, cupO: 0.3, curlI: 0, curlO: 0.1, rec: 0, r0: 0.15, rg: 0, rise: 0, ci: '#5b2c9f', co: '#a37ae6', cb: '#2a1250',
      centre: { dome: { r: 0.18, h: 0.12, c0: '#150a28', c1: '#2a1250', dots: 0.3 }, st: { n: 30, len: 0.2, r: 0.15, out: 0.3, c: '#3a2060', ac: '#1a0a30', as: 0.02, y: 0.08 } } }
  });

  /* ---------------- Spring bulbs ---------------- */
  add('Tulip', 'herb', 'bloom', 0.9, 0.2, { tulip: 16, wild: 1 }, {
    lf: LF('lance', 0.55, { nb: 3, tilt: 0.3, wm: 1.0, curl: -0.5, c0: '#3f7a4a', c1: '#8ac08a' }),
    b: { N: 6, tiltI: 0.05, tiltO: 0.22, lenI: 1, lenO: 1.05, widI: 0.85, widO: 0.9, cupI: 0.9, cupO: 0.9, curlI: 0.7, curlO: 0.55, rec: -0.7, r0: 0.28, rg: 0.06, rise: 0, p: 0.55, q: 0.85, ci: '#e0162f', co: '#ff4d5e', cb: '#b9d17a', jit: 0.08 },
    vars: [{}, { b: { ci: '#f2b705', co: '#ffe45c' } }, { b: { ci: '#e85d9a', co: '#ffb3d1' } }, { b: { ci: '#6a2c91', co: '#b06ad4' } }, { b: { ci: '#ff7a1a', co: '#ffb35c' } }, { b: { ci: '#f0e8f0', co: '#ffffff' } }]
  });
  add('Hyacinth', 'herb', 'spike', 0.6, 1, { tulip: 4 }, {
    vars: [{}, { sk: { cb: '#d04a9a', ct: '#f8a0d0' } }, { sk: { cb: '#f0f0ff', ct: '#ffffff' } }], lf: LF('blade', 0.5, { nb: 5, tilt: 0.4, wm: 1.6, ...FRESH }),
    sk: { n: 26, L: 0.4, f: 'star', fn: 6, s: 0.12, ft: 1.2, taper: 0.45, cb: '#3a3ab0', ct: '#8a8af0', cc: '#e8e8ff' }
  });
  add('Freesia', 'herb', 'spike', 0.9, 1, { tulip: 2 }, {
    st: { arch: 0.9, lean: 0.1 }, lf: LF('blade', 0.5, { nb: 4, tilt: 0.4, ...FRESH }), sk: { n: 8, L: 0.35, f: 'tube', fn: 6, s: 0.17, ft: 1.0, side: 0.8, taper: 0.6, cb: '#f2d200', ct: '#fff08a' }
  });
  add('Snowdrop', 'herb', 'bloom', 0.45, 0.13, { tulip: 2, white: 2 }, {
    st: { arch: 2.6, lean: 0.2, r0: 0.01, r1: 0.006 }, lf: LF('blade', 0.4, { nb: 3, tilt: 0.3, ...GREY }),
    b: { N: 6, tiltI: 0.3, tiltO: 0.6, lenI: 0.45, lenO: 1, widI: 0.4, widO: 0.6, cupI: 0.8, cupO: 0.5, curlI: 0.5, curlO: 0.3, rec: 0, r0: 0.03, rg: 0.08, rise: 0, ci: '#bfe0a0', co: '#ffffff' }
  });
  add('Bluebell', 'herb', 'spike', 0.7, 1, { tulip: 3, wild: 2 }, {
    st: { arch: 1.7, lean: 0.1 }, along: [0.55, 1], lf: LF('blade', 0.4, { nb: 4, tilt: 0.3, wm: 1.2, ...FRESH }),
    sk: { n: 9, L: 1, f: 'bell', s: 0.12, ft: 2.6, slim: 0.9, taper: 0.6, cb: '#3a3ab8', ct: '#7a7af0', t0: 0, axis: 0 }
  });
  add('Lily of the Valley', 'herb', 'spike', 0.5, 1, { tulip: 2, orchid: 2 }, {
    st: { arch: 1.7, lean: 0.1 }, along: [0.5, 1], lf: LF('oval', 0.45, { nb: 2, tilt: 0.3, wm: 1.4, ...FRESH }),
    sk: { n: 8, L: 1, f: 'bell', s: 0.085, ft: 2.8, taper: 0.6, cb: '#f2ffe8', ct: '#ffffff', t0: 0, axis: 0 }
  });
  add('Crown Imperial', 'herb', 'spike', 1.1, 1, { tulip: 2 }, {
    lf: LF('lance', 0.3, { ns: 8, wm: 0.9, ...FRESH }), sk: { n: 7, L: 0.05, f: 'bell', s: 0.22, ft: 2.7, ring: true, taper: 1, cb: '#e8600a', ct: '#ff9a2a', tuft: 1, axis: 0 }
  });

  /* ---------------- Sun lovers ---------------- */
  add('Sunflower', 'herb', 'disk', 2.0, 0.55, { sun: 10, wild: 0.6 }, {
    face: 0.55, st: { r0: 0.04, r1: 0.025, lean: 0.25 }, lf: LF('heart', 0.7, { ns: 5, wm: 0.9, ...FRESH }),
    d: { rows: 2, n: 24, len: 1, wid: 0.24, p: 0.5, q: 0.65, tilt: 1.4, curl: -0.3, cr: 0.4, ch: 0.12, centre: 'dome', k0: '#2a1708', k1: '#6a4018', dots: 0.5, c0: '#e8a000', c1: '#ffd21a', ce: '#ffe86a', cg: 0.9 }
  });
  add('Gerbera', 'herb', 'disk', 0.75, 0.3, { sun: 3, pink: 0.5 }, {
    lf: LF('lance', 0.5, { nb: 6, tilt: 0.7, ...FRESH }),
    d: { rows: 2, n: 22, len: 1, wid: 0.2, p: 0.5, q: 0.5, tilt: 1.45, cr: 0.2, ch: 0.07, centre: 'dome', k0: '#2a1a10', k1: '#5a3a18', c0: '#d23a10', c1: '#ff7a2a' },
    vars: [{}, { d: { c0: '#e0407a', c1: '#ff8fb8' } }, { d: { c0: '#e8a800', c1: '#ffd84a' } }, { d: { c0: '#c01020', c1: '#ff3a3a' } }]
  });
  add('Cosmos', 'herb', 'disk', 1.3, 0.17, { sun: 3, wild: 4, pink: 3 }, {
    lf: LF('fern', 0.3, { ns: 6, ...FRESH }), vars: [{}, { d: { c0: '#f4e8f0', c1: '#ffffff' } }, { d: { c0: '#e86010', c1: '#ffa040' } }],
    d: { rows: 1, n: 8, len: 1, wid: 0.62, p: 0.5, q: 0.35, tilt: 1.4, notch: 0.18, cup: 0.25, cr: 0.15, ch: 0.06, centre: 'dome', k0: '#e8b800', k1: '#c89000', c0: '#d0306a', c1: '#ff8ac0' }
  });
  add('Zinnia', 'herb', 'disk', 1.0, 0.2, { sun: 5, pink: 2 }, {
    lf: LF('oval', 0.3, { ns: 6, wm: 0.7, ...FRESH }), vars: [{}, { d: { c0: '#e8a800', c1: '#ffd84a' } }, { d: { c0: '#e0407a', c1: '#ff9ac0' } }, { d: { c0: '#e85a00', c1: '#ffa040' } }],
    d: { rows: 4, n: 10, len: 1, wid: 0.5, q: 0.35, tilt: 1.2, cup: 0.35, cr: 0.12, centre: 'dome', ch: 0.05, k0: '#c8a020', k1: '#a07800', c0: '#c4102a', c1: '#ff4a5a' }
  });
  add('Marigold', 'herb', 'bloom', 0.6, 0.18, { sun: 4, wild: 3 }, {
    lf: LF('fern', 0.25, { ns: 6, nb: 3, ...FRESH }), vars: [{}, { b: { ci: '#e8a000', co: '#ffd830' } }],
    b: { N: 64, ruf: 0.3, rufF: 6, tiltI: 0.1, tiltO: 1.25, lenI: 0.4, widO: 0.6, cupO: 0.5, ci: '#e07000', co: '#ffb800' }
  });
  add('Dahlia', 'herb', 'bloom', 1.1, 0.3, { sun: 2, pink: 3, rose: 1, tropic: 1 }, {
    lf: LF('oval', 0.35, { ns: 5, wm: 0.7, ...DARK }), vars: [{}, { b: { ci: '#e05a00', co: '#ffb020' } }, { b: { ci: '#6a1a80', co: '#c070e0' } }, { b: { ci: '#f0d8e0', co: '#ffffff' } }],
    b: { N: 56, p: 0.55, q: 0.75, widO: 0.5, lenI: 0.45, tiltI: 0.15, tiltO: 1.35, curlI: 0.8, curlO: 0.35, cupI: 0.8, ci: '#a81450', co: '#ff6fa8' }
  });
  add('Chrysanthemum', 'herb', 'bloom', 0.9, 0.22, { wild: 3 }, {
    lf: LF('fern', 0.3, { ns: 6, ...DARK }), vars: [{}, { b: { ci: '#d8c8f0', co: '#ffffff' } }, { b: { ci: '#a83a18', co: '#e88a40' } }, { b: { ci: '#e86a9a', co: '#ffc0d8' } }],
    b: { N: 70, widI: 0.2, widO: 0.25, lenI: 0.5, lenO: 1, q: 0.75, p: 0.5, tiltI: 0.1, tiltO: 1.1, curlI: 1, curlO: 0.5, rec: -0.4, jit: 0.3, ci: '#f2b800', co: '#fff09a' }
  });
  add('Aster', 'herb', 'disk', 1.0, 0.15, { wild: 4, lav: 2 }, {
    lf: LF('lance', 0.22, { ns: 7, ...FRESH }), vars: [{}, { d: { c0: '#d04a90', c1: '#f8a0d0' } }, { d: { c0: '#f4f0ff', c1: '#ffffff' } }],
    d: { rows: 2, n: 20, len: 1, wid: 0.22, p: 0.5, q: 0.8, tilt: 1.35, curl: -0.15, cr: 0.17, ch: 0.06, centre: 'dome', k0: '#f4c400', k1: '#c89800', c0: '#6a3ab0', c1: '#b38af0' }
  });
  add('Pansy', 'herb', 'bloom', 0.3, 0.15, { tulip: 3, pink: 1 }, {
    face: 0.5, lf: LF('oval', 0.2, { nb: 4, ns: 2, ...FRESH }), vars: [{}, { b: { ci: '#f2b800', co: '#ffe86a', blotch: { c: '#5a2a10' } } }, { b: { ci: '#3a4ad0', co: '#9aaaf8' } }],
    b: { N: 5, tiltI: 1.45, tiltO: 1.55, lenI: 0.9, lenO: 1, widI: 1, widO: 1.1, p: 0.4, q: 0.3, cupI: 0.1, cupO: 0.15, curlI: 0, curlO: 0, rec: 0, r0: 0.1, rg: 0, rise: 0, jit: 0.05, ci: '#7a2ab0', co: '#d79af2', blotch: { c: '#1a0a30', ext: 0.5, w: 0.7 } }
  });
  add('Petunia', 'herb', 'trumpet', 0.6, 0.28, { pink: 4, wild: 1 }, {
    lf: LF('oval', 0.25, { ns: 6, ...FRESH }), vars: [{}, { tr: { tc0: '#c02a6a', tc1: '#e86aa0', l0: '#e8509a', l1: '#ffa0d0' } }, { tr: { tc0: '#3a1a80', tc1: '#7a4ac0', l0: '#5a2aa0', l1: '#a070e0' } }],
    tr: { tl: 0.35, r0: 0.06, r1: 0.35, tp: 1.2, n: 5, ll: 0.5, lw: 1.1, p: 0.4, q: 0.3, lt: 1.25, cup: 0.35, ruf: 0.1, tc0: '#7a1a60', tc1: '#c050a0', l0: '#a02a90', l1: '#e070c8', ce: '#ffffff' }
  });

  /* ---------------- Orchids & the tropics ---------------- */
  add('Orchid', 'herb', 'orchid', 1.1, 0.3, { orchid: 10, tropic: 3 }, {
    st: { arch: 1.6, lean: 0.1, r0: 0.012, r1: 0.008 }, along: [0.5, 1], lf: LF('oval', 0.5, { nb: 4, tilt: 0.5, wm: 1.2, ...DARK }),
    or: { n: 6, s: 0.3, t0: 0, c0: '#f4c8dc', c1: '#d34a8c', lip: '#b0186a', sp: '#ffffff' },
    vars: [{}, { or: { c0: '#ffffff', c1: '#e8e0f0', lip: '#e8a000', sp: '#fff2c0' } }, { or: { c0: '#c898f0', c1: '#7a2ab0', lip: '#5a1a80' } }, { or: { c0: '#ffd0a0', c1: '#f08a30', lip: '#c03a10' } }]
  });
  add('Hibiscus', 'herb', 'trumpet', 1.3, 0.38, { tropic: 5, pink: 1 }, {
    lf: LF('oval', 0.4, { ns: 5, wm: 0.8, ...DARK }),
    tr: { tl: 0.22, r0: 0.06, r1: 0.14, n: 5, ll: 1, lw: 1.05, p: 0.45, q: 0.4, lt: 1.2, cup: 0.3, ruf: 0.12, tw: 0.3, tc0: '#a01020', l0: '#c01028', l1: '#ff3a50', eye: { c: '#6a0010', ext: 0.35, w: 0.7 }, col: { len: 1.1, c: '#ff4060', tip: '#c00020' } },
    vars: [{}, { tr: { l0: '#e8a800', l1: '#ffe05a', tc0: '#c01020', eye: { c: '#c01020' }, col: { c: '#ffb020', tip: '#c01020' } } }, { tr: { l0: '#e8509a', l1: '#ffb0d0', tc0: '#a01060', eye: { c: '#a01060' }, col: { c: '#ff80b0', tip: '#a01060' } } }]
  });
  add('Bird of Paradise', 'herb', 'bird', 1.9, 0.55, { tropic: 4 }, { lf: LF('oval', 1.2, { nb: 4, tilt: 0.3, wm: 1.3, ...DARK }), st: { r0: 0.04, r1: 0.025 } });
  add('Plumeria', 'herb', 'trumpet', 1.2, 0.28, { tropic: 3, pink: 2 }, {
    lf: LF('oval', 0.6, { ns: 5, wm: 0.9, ...DARK }), tr: { tl: 0.05, r0: 0.05, r1: 0.08, n: 5, ll: 1, lw: 0.55, p: 0.5, q: 0.45, lt: 1.25, tw: 0.7, cup: 0.1, l0: '#ffd23a', l1: '#fffaf0', ce: '#ff9aa8' },
    vars: [{}, { tr: { l1: '#ff8fb8', ce: '#ffffff' } }]
  });
  add('Passion Flower', 'herb', 'passion', 1.1, 0.35, { orchid: 2, tropic: 1 }, { lf: LF('lance', 0.4, { ns: 4, ...DARK }) });
  add('Anthurium', 'herb', 'anthurium', 0.9, 0.4, { tropic: 4 }, { face: 0.35, lf: LF('heart', 0.6, { nb: 4, tilt: 0.5, ...DARK }) });
  add('Heliconia', 'herb', 'heliconia', 1.5, 0.45, { tropic: 4 }, { lf: LF('oval', 1.1, { nb: 4, tilt: 0.35, wm: 1.1, ...DARK }), st: { r0: 0.03, r1: 0.02 } });
  add('Bromeliad', 'herb', 'bromeliad', 0.3, 0.5, { tropic: 4, orchid: 1 }, {});
  add('Protea', 'herb', 'protea', 1.2, 0.38, { tropic: 3 }, { lf: LF('lance', 0.35, { ns: 8, c0: '#3a6a50', c1: '#6a9a7a' }), st: { r0: 0.03, r1: 0.02 } });
  add('Torch Ginger', 'herb', 'torch', 2.0, 0.3, { tropic: 3 }, { lf: LF('lance', 1.3, { nb: 6, tilt: 0.5, wm: 1.0, ...DARK }), st: { r0: 0.035, r1: 0.025 } });
  add('Lily', 'herb', 'trumpet', 1.3, 0.38, { white: 4, rose: 1, tropic: 1 }, {
    vz: { white: 0 }, lf: LF('lance', 0.5, { ns: 8, ...FRESH }),
    tr: { tl: 0.1, r0: 0.05, r1: 0.1, n: 6, ll: 1.2, lw: 0.45, p: 0.5, q: 0.55, lt: 1.15, lr: -0.9, cup: 0.25, ruf: 0.1, tc0: '#e8e0c0', l0: '#f8f0e8', l1: '#ffffff', ce: '#ffd0e0',
      st: { n: 6, len: 1.2, r: 0.08, out: 0.35, c: '#f6f0d0', ac: '#e87a00', as: 0.05, y: 0.05 } },
    vars: [{}, { tr: { l0: '#e0508a', l1: '#ffc0d8', ce: '#ff80b0' } }, { tr: { l0: '#e8601a', l1: '#ffa040', ce: '#ffcf70' } }]
  });

  /* ---------------- Fields & cottage garden ---------------- */
  add('Lavender', 'herb', 'spike', 1.0, 1, { lav: 22, wild: 2 }, {
    lf: LF('blade', 0.6, { nb: 8, tilt: 0.45, ...GREY }),
    sk: { n: 30, L: 0.75, f: 'bud', s: 0.15, ft: 0.75, taper: 0.55, cb: '#5a3aa8', ct: '#a58ae0', axc: '#8aa070' }
  });
  add('Delphinium', 'herb', 'spike', 1.2, 1, { rose: 2, lav: 3 }, {
    lf: LF('fern', 0.5, { nb: 5, tilt: 0.6, ...FRESH }), sk: { n: 22, L: 1, f: 'star', fn: 5, s: 0.2, ft: 1.15, taper: 0.55, cb: '#2a3fc8', ct: '#7a9af0', cc: '#ffffff' }
  });
  add("Baby's Breath", 'herb', 'cluster', 0.8, 1, { rose: 3, white: 5 }, {
    lf: LF('blade', 0.3, { ns: 5, ...GREY }), cl: { shape: 'cloud', R: 0.8, n: 14, s: 0.07, pal: ['#ffffff', '#f8f4ff'] }
  });
  add('Foxglove', 'herb', 'spike', 1.4, 1, { rose: 2, orchid: 2, wild: 2 }, {
    lf: LF('oval', 0.5, { nb: 5, tilt: 0.7, wm: 0.9, ...FRESH }), sk: { n: 14, L: 0.9, f: 'bell', s: 0.2, ft: 2.2, side: 1.4, taper: 0.45, cb: '#b04aa0', ct: '#e8a0d8' }
  });
  add('Daisy', 'herb', 'disk', 0.55, 0.13, { wild: 6, white: 4, tulip: 1 }, {
    lf: LF('lance', 0.22, { nb: 5, tilt: 0.7, ...FRESH }),
    d: { rows: 2, n: 18, len: 1, wid: 0.26, p: 0.5, q: 0.7, tilt: 1.4, cr: 0.22, ch: 0.1, centre: 'dome', k0: '#f2c200', k1: '#d89c00', c0: '#fff6f0', c1: '#ffffff' }
  });
  add('Chamomile', 'herb', 'disk', 0.5, 0.1, { white: 4, wild: 4 }, {
    lf: LF('fern', 0.2, { nb: 4, ns: 3, ...FRESH }),
    d: { rows: 1, n: 14, len: 1, wid: 0.32, p: 0.5, q: 0.7, tilt: 1.7, curl: -0.4, cr: 0.3, ch: 0.25, centre: 'dome', k0: '#f4c800', k1: '#d8a800', c0: '#f4f4ee', c1: '#ffffff' }
  });
  add('Poppy', 'herb', 'bloom', 1.0, 0.26, { wild: 5, pink: 2 }, {
    lf: LF('fern', 0.4, { nb: 5, ns: 3, ...GREY }), vars: [{}, { b: { ci: '#ff9ab8', co: '#ffd0dc' } }],
    b: { N: 4, tiltI: 0.6, tiltO: 0.75, lenI: 1, lenO: 1, widI: 1.5, widO: 1.5, cupI: 0.6, cupO: 0.6, curlI: 0.3, curlO: 0.3, rec: -0.8, ruf: 0.35, rufF: 4, r0: 0.15, rg: 0, rise: 0, p: 0.45, q: 0.3, jit: 0.15,
      ci: '#e01818', co: '#ff4a2a', blotch: { c: '#1a0808', ext: 0.28, w: 0.8 },
      centre: { dome: { r: 0.16, h: 0.14, c0: '#7aa04a', c1: '#4a7a3a', dots: 0.2 }, st: { n: 30, len: 0.2, r: 0.25, out: 0.15, c: '#2a1a2a', ac: '#2a1a2a', as: 0.018, y: 0.05 } } }
  });
  add('Cornflower', 'herb', 'disk', 1.1, 0.16, { lav: 3, wild: 4 }, {
    lf: LF('blade', 0.35, { ns: 5, ...GREY }),
    d: { rows: 2, n: 14, len: 1, wid: 0.24, p: 0.4, q: 0.6, notch: 0.3, tilt: 1.2, cup: 0.3, ruf: 0.15, cr: 0.15, ch: 0.06, centre: 'dome', k0: '#2a2a80', k1: '#4a4ab0', c0: '#2a46d8', c1: '#6a8af8' }
  });
  add('Black-eyed Susan', 'herb', 'disk', 1.1, 0.2, { sun: 4, wild: 2 }, {
    lf: LF('lance', 0.3, { ns: 6, ...FRESH }),
    d: { rows: 2, n: 14, len: 1, wid: 0.3, tilt: 1.35, cr: 0.35, ch: 0.25, centre: 'dome', k0: '#1a0f08', k1: '#3a2410', c0: '#e89000', c1: '#ffc800' }
  });
  add('Echinacea', 'herb', 'disk', 1.2, 0.3, { sun: 3, lav: 1, pink: 2 }, {
    lf: LF('lance', 0.4, { nb: 5, tilt: 0.7, ...FRESH }),
    d: { rows: 1, n: 14, len: 1, wid: 0.3, p: 0.5, q: 0.5, tilt: 1.7, curl: -0.7, cr: 0.3, ch: 0.35, centre: 'cone', k0: '#7a2a10', k1: '#c25a10', c0: '#c2307a', c1: '#ee80b8' }
  });
  add('Yarrow', 'herb', 'cluster', 1.1, 1, { lav: 2, wild: 3 }, {
    lf: LF('fern', 0.3, { nb: 4, ns: 3, ...FRESH }), vars: [{}, { cl: { pal: ['#f4a0b8', '#ffc0d0', '#ffe0e8'] } }],
    cl: { shape: 'flat', R: 0.6, n: 70, f: 'star', fn: 5, s: 0.07, pal: ['#f4c92a', '#ffd84a', '#ffe27a'], cc: '#fff' }
  });
  add('Coreopsis', 'herb', 'disk', 1.0, 0.17, { sun: 3, wild: 3 }, {
    lf: LF('blade', 0.3, { ns: 6, ...FRESH }),
    d: { rows: 1, n: 8, len: 1, wid: 0.5, notch: 0.25, tilt: 1.35, cup: 0.15, cr: 0.2, ch: 0.08, centre: 'dome', k0: '#8a2a10', k1: '#c8a020', c0: '#e8a800', c1: '#ffd82a', blotch: { c: '#a02a10', ext: 0.3, w: 0.7 } }
  });
  add('Blanket Flower', 'herb', 'disk', 0.9, 0.2, { sun: 3 }, {
    lf: LF('lance', 0.3, { ns: 6, ...GREY }),
    d: { rows: 2, n: 12, len: 1, wid: 0.4, notch: 0.3, tilt: 1.35, cr: 0.25, ch: 0.15, centre: 'dome', k0: '#6a1a10', k1: '#a02a18', c0: '#c8102a', c1: '#ffc800', cg: 1.1 }
  });
  add('California Poppy', 'herb', 'bloom', 0.7, 0.16, { sun: 3, wild: 3 }, {
    lf: LF('fern', 0.4, { nb: 6, ns: 2, c0: '#4a8a82', c1: '#8ac0b4' }),
    b: { N: 4, tiltI: 0.5, tiltO: 0.6, lenI: 1, lenO: 1, widI: 1.3, widO: 1.3, cupI: 0.5, cupO: 0.5, curlI: 0.2, curlO: 0.2, rec: -0.4, ruf: 0.1, r0: 0.12, rg: 0, rise: 0, ci: '#ff8a00', co: '#ffc21a', centre: { st: { n: 14, len: 0.25, r: 0.1, out: 0.1, c: '#ffd23c', ac: '#e89000', as: 0.02, y: 0.05 } } }
  });
  add('Gazania', 'herb', 'disk', 0.45, 0.17, { sun: 2, wild: 2 }, {
    lf: LF('lance', 0.3, { nb: 6, tilt: 0.7, c0: '#5e8a62', c1: '#c0d8c0' }),
    d: { rows: 2, n: 14, len: 1, wid: 0.3, tilt: 1.4, cr: 0.2, ch: 0.06, centre: 'dome', k0: '#e8c000', k1: '#a08000', c0: '#e85a00', c1: '#ffb030', blotch: { c: '#3a1008', ext: 0.25, w: 0.5 } }
  });
  add('Scabiosa', 'herb', 'disk', 1.0, 0.17, { lav: 3, wild: 2 }, {
    lf: LF('fern', 0.3, { nb: 4, ns: 4, ...GREY }),
    d: { rows: 1, n: 12, len: 0.6, wid: 0.55, ruf: 0.3, tilt: 1.1, cup: 0.3, cr: 0.4, ch: 0.28, centre: 'dome', dots: 0.5, k0: '#e8e4f2', k1: '#c8c0e0', c0: '#9a8ad8', c1: '#cfc4f4',
      st: { n: 22, len: 0.14, r: 0.3, out: 0.05, c: '#ffffff', ac: '#4a3a70', as: 0.02, y: 0.2 } }
  });
  add('Edelweiss', 'herb', 'disk', 0.3, 0.13, { wild: 2, white: 3 }, {
    lf: LF('lance', 0.2, { nb: 5, tilt: 0.8, ...GREY }),
    d: { rows: 2, n: 8, len: 1, wid: 0.28, p: 0.5, q: 0.6, tilt: 1.35, cr: 0.2, ch: 0.1, centre: 'dome', k0: '#e8e0a0', k1: '#c8c080', c0: '#d8dccf', c1: '#f4f4ea' }
  });
  add('Himalayan Blue Poppy', 'herb', 'bloom', 1.0, 0.22, { wild: 3, orchid: 1 }, {
    lf: LF('lance', 0.4, { nb: 5, tilt: 0.7, ...GREY }),
    b: { N: 4, tiltI: 0.55, tiltO: 0.65, lenI: 1, lenO: 1, widI: 1.5, widO: 1.5, cupI: 0.7, cupO: 0.7, curlI: 0.3, curlO: 0.3, rec: -0.5, ruf: 0.2, r0: 0.15, rg: 0, rise: 0, ci: '#3f7ae8', co: '#8ab8ff',
      centre: { st: { n: 40, len: 0.22, r: 0.1, out: 0.1, c: '#f2d23c', ac: '#e8b800', as: 0.02, y: 0.05 } } }
  });
  add('Gentian', 'herb', 'trumpet', 0.5, 0.35, { wild: 2, orchid: 1 }, {
    lf: LF('oval', 0.18, { ns: 6, ...FRESH }),
    tr: { tl: 0.55, r0: 0.08, r1: 0.14, n: 5, ll: 0.28, lw: 0.38, lt: 0.5, lc: 0.1, tc0: '#1030a0', l0: '#1a3cc8', l1: '#4a6af0', ce: '#ffffff' }
  });
  add('Snapdragon', 'herb', 'spike', 1.0, 1, { wild: 4, rose: 1 }, {
    lf: LF('lance', 0.25, { ns: 6, ...FRESH }), vars: [{}, { sk: { cb: '#f2b800', ct: '#ffe070' } }, { sk: { cb: '#f0f0f0', ct: '#ffffff' } }, { sk: { cb: '#ff7a2a', ct: '#ffc080' } }],
    sk: { n: 14, L: 0.6, f: 'lip', s: 0.2, ft: 1.45, taper: 0.5, cb: '#ff4a8a', ct: '#ffa0c0', cc: '#ffe070' }
  });
  add('Celosia', 'herb', 'spike', 0.9, 1, { wild: 3 }, {
    lf: LF('lance', 0.3, { ns: 6, ...FRESH }), vars: [{}, { sk: { cb: '#e8a000', ct: '#ffe040' } }, { sk: { cb: '#c8207a', ct: '#ff80c0' } }],
    sk: { n: 40, L: 0.55, f: 'bud', s: 0.2, ft: 0.6, taper: 0.35, cb: '#c8102a', ct: '#ff9a1a', axis: 0 }
  });
  add('Nemesia', 'herb', 'spike', 0.5, 1, { wild: 3, pink: 2 }, {
    lf: LF('lance', 0.2, { ns: 5, ...FRESH }), vars: [{}, { sk: { cb: '#e870b0', ct: '#ffc0e0' } }, { sk: { cb: '#4a6af0', ct: '#a0b4ff' } }],
    sk: { n: 10, L: 0.35, f: 'lip', s: 0.12, ft: 1.3, taper: 0.6, side: 1.5, cb: '#ff7a2a', ct: '#ffc060', cc: '#fff0a0' }
  });
  add('Portulaca', 'herb', 'bloom', 0.22, 0.12, { wild: 3, pink: 3 }, {
    lf: LF('blade', 0.2, { nb: 4, ...FRESH }), vars: [{}, { b: { ci: '#f2b800', co: '#ffe060' } }, { b: { ci: '#ff7a1a', co: '#ffb060' } }, { b: { ci: '#c8208a', co: '#f070c0' } }],
    b: { N: 16, ruf: 0.3, rufF: 6, tiltI: 0.4, tiltO: 1.2, cupO: 0.4, ci: '#ff2a6a', co: '#ff8ab0' }
  });
  add('Verbena', 'herb', 'cluster', 0.6, 1, { lav: 3, wild: 3, pink: 2 }, {
    lf: LF('lance', 0.2, { ns: 5, ...FRESH }), cl: { shape: 'flat', R: 0.45, n: 46, f: 'tube', fn: 5, s: 0.1, pal: ['#7a3ab8', '#a06ae0', '#c8a0f0'] }
  });
  add('Phlox', 'herb', 'cluster', 0.9, 1, { lav: 2, pink: 3, wild: 2 }, {
    lf: LF('lance', 0.3, { ns: 8, ...FRESH }), vars: [{}, { cl: { pal: ['#7a3ab8', '#a06ae0', '#e0c8f8'] } }],
    cl: { shape: 'dome', R: 0.55, n: 30, f: 'star', fn: 5, s: 0.17, pal: ['#e8409a', '#ff80c0', '#fff0f8'] }
  });
  add('Salvia', 'herb', 'spike', 1.0, 1, { lav: 4, wild: 2 }, {
    lf: LF('oval', 0.25, { nb: 5, ns: 3, ...GREY }), vars: [{}, { sk: { cb: '#2a3ab8', ct: '#7a8af8' } }],
    sk: { n: 18, L: 0.7, f: 'tube', s: 0.15, ft: 1.0, taper: 0.5, cb: '#d01010', ct: '#ff4a30' }
  });
  add('Gomphrena', 'herb', 'cluster', 0.7, 1, { lav: 2, wild: 2 }, {
    lf: LF('lance', 0.2, { ns: 5, ...FRESH }), cl: { shape: 'ball', R: 0.28, n: 20, f: 'spiky', s: 0.18, pal: ['#c8208a', '#e850b0'] }
  });
  add('Globe Thistle', 'herb', 'cluster', 1.0, 1, { lav: 2 }, {
    lf: LF('fern', 0.4, { nb: 4, ns: 3, ...GREY }), cl: { shape: 'ball', R: 0.3, n: 44, f: 'spiky', s: 0.14, pal: ['#4a6ac8', '#6a8ae8'] }
  });
  add('Tuberose', 'herb', 'spike', 1.2, 1, { white: 5 }, {
    lf: LF('blade', 0.8, { nb: 7, tilt: 0.4, wm: 1.4, ...FRESH }), sk: { n: 12, L: 0.7, f: 'tube', fn: 5, s: 0.2, ft: 1.15, taper: 0.5, cb: '#fffaf0', ct: '#ffffff', cc: '#fff6c8' }
  });

  /* ---------------- Shady / unusual ---------------- */
  add('Bat Flower', 'herb', 'bat', 1.0, 0.35, { orchid: 2 }, { lf: LF('oval', 1.0, { nb: 3, tilt: 0.4, wm: 1.2, ...DARK }) });
  add('Nerine', 'herb', 'trumpet', 0.8, 0.32, { tulip: 1, orchid: 1 }, {
    lf: LF('blade', 0.5, { nb: 5, tilt: 0.4, ...FRESH }),
    tr: { tl: 0.02, r0: 0.03, r1: 0.03, n: 6, ll: 1.1, lw: 0.13, lt: 1.3, lr: -1.1, ruf: 0.35, rufF: 6, l0: '#ff3a96', l1: '#ffb0d8', st: { n: 6, len: 0.9, r: 0.03, out: 0.5, c: '#ff6aa8', ac: '#ffd0e0', as: 0.04, y: 0 } }
  });
  add('Night-blooming Cereus', 'herb', 'trumpet', 1.2, 0.36, { white: 3, orchid: 2 }, {
    lf: LF('blade', 0.8, { nb: 3, tilt: 0.4, c0: '#4a7a4a', c1: '#7aaa6a' }),
    tr: { tl: 0.9, r0: 0.05, r1: 0.12, n: 22, ll: 1.1, lw: 0.14, lt: 1.2, q: 0.6, tc0: '#9a6a50', tc1: '#f0e8e0', l0: '#ffffff', l1: '#fffaf0',
      in: { n: 11, ll: 0.8, lw: 0.3, lt: 0.8 }, st: { n: 40, len: 0.6, r: 0.1, out: 0.2, c: '#fffbe0', ac: '#f2d030', as: 0.02, y: 0.2 } }
  });
  add('Queen of the Night', 'herb', 'trumpet', 1.2, 0.4, { white: 2, tropic: 2 }, {
    lf: LF('blade', 0.8, { nb: 3, tilt: 0.4, c0: '#4a7a4a', c1: '#7aaa6a' },),
    tr: { tl: 0.7, r0: 0.05, r1: 0.1, n: 18, ll: 1.2, lw: 0.1, lt: 1.35, q: 0.7, tc0: '#7a2a2a', tc1: '#c07060', l0: '#b0403a', l1: '#e8a090',
      in: { n: 9, ll: 0.85, lw: 0.32, lt: 0.9, l0: '#ffffff', l1: '#fffcf4' }, st: { n: 30, len: 0.5, r: 0.1, out: 0.2, c: '#fffbe0', ac: '#f2d030', as: 0.02, y: 0.2 } }
  });
  add('Bleeding Heart', 'herb', 'spike', 0.9, 1, { orchid: 3, pink: 2 }, {
    st: { arch: 1.9, lean: 0.1 }, along: [0.5, 1], lf: LF('fern', 0.5, { nb: 5, tilt: 0.6, ...FRESH }),
    sk: { n: 8, L: 1, f: 'heart', s: 0.16, ft: 2.8, taper: 0.7, cb: '#e8407a', ct: '#ff90b8', t0: 0, axis: 0 }
  });
  add('Columbine', 'herb', 'bloom', 0.9, 0.2, { orchid: 2, tulip: 2 }, {
    st: { arch: 1.9, lean: 0.2 }, lf: LF('fern', 0.3, { nb: 5, tilt: 0.7, ...FRESH }),
    b: { N: 10, tiltI: 0.35, tiltO: 1.3, lenI: 0.8, lenO: 1, widI: 0.5, widO: 0.7, cupI: 0.5, cupO: 0.3, curlI: 0.3, curlO: 0, rec: -0.3, r0: 0.05, rg: 0.15, rise: 0.1, ci: '#5a3aa8', co: '#e8e0ff',
      centre: { st: { n: 18, len: 1, r: 0.05, out: 0.05, c: '#fff08a', ac: '#f2c800', as: 0.03, y: 0 } } }
  });
  add('Hellebore', 'herb', 'bloom', 0.55, 0.2, { tulip: 1, orchid: 2 }, {
    st: { arch: 2.0, lean: 0.2 }, lf: LF('lance', 0.5, { nb: 5, tilt: 0.6, wm: 1.0, ...DARK }),
    b: { N: 5, tiltI: 0.6, tiltO: 0.8, lenI: 1, lenO: 1, widI: 1.2, widO: 1.25, cupI: 0.7, cupO: 0.7, curlI: 0.4, curlO: 0.4, rec: -0.3, r0: 0.15, rg: 0, rise: 0, ci: '#c8d8a0', co: '#e8e4c8',
      centre: { st: { n: 28, len: 0.35, r: 0.1, out: 0.1, c: '#f2e08a', ac: '#d8b800', as: 0.02, y: 0 } } }
  });
  add('Canna Lily', 'herb', 'bloom', 1.6, 0.3, { tropic: 4 }, {
    lf: LF('oval', 1.1, { ns: 4, nb: 2, wm: 1.3, ...DARK }), vars: [{}, { b: { ci: '#e8b000', co: '#ffe060' } }],
    b: { N: 5, tiltI: 0.5, tiltO: 1, lenI: 0.8, lenO: 1, widI: 0.5, widO: 0.7, cupI: 0.3, cupO: 0.3, curlI: 0.2, curlO: 0.1, rec: -0.4, ruf: 0.08, r0: 0.05, rg: 0.1, rise: 0.1, ci: '#e8300a', co: '#ffa000' }
  });
  add('Gloriosa Lily', 'herb', 'trumpet', 1.4, 0.3, { tropic: 3, orchid: 1 }, {
    lf: LF('lance', 0.35, { ns: 6, ...FRESH }),
    tr: { tl: 0.02, r0: 0.03, r1: 0.04, n: 6, ll: 1.2, lw: 0.35, p: 0.5, q: 0.6, lt: 2.0, lr: -0.5, ruf: 0.35, rufF: 5, l0: '#f2c600', l1: '#d8101c', ce: '#ffd800', cg: 0.9,
      st: { n: 6, len: 0.9, r: 0.06, out: 0.3, c: '#d8101c', ac: '#6a3a20', as: 0.045, y: 0.05 } }
  });
  add('Aparajita', 'herb', 'spike', 0.9, 1, { orchid: 2, wild: 1 }, {
    st: { lean: 0.3 }, lf: LF('oval', 0.25, { ns: 6, ...FRESH }), sk: { n: 3, L: 0.3, f: 'pea', s: 0.4, ft: 1.2, taper: 0.9, cb: '#1a3ad8', ct: '#3a5af0', cc: '#ffffff' }
  });
  add('Sweet Pea', 'herb', 'spike', 1.1, 1, { rose: 2, pink: 2 }, {
    lf: LF('oval', 0.2, { ns: 5, ...FRESH }), vars: [{}, { sk: { cb: '#8a4ad0', ct: '#c8a0f0' } }, { sk: { cb: '#ffffff', ct: '#f8f0ff' } }, { sk: { cb: '#ff7a5a', ct: '#ffb09a' } }],
    sk: { n: 5, L: 0.25, f: 'pea', s: 0.26, ft: 1.3, taper: 0.9, side: 1.2, cb: '#e86aa0', ct: '#f4b4d0', cc: '#ffffff' }
  });
  add('Fuchsia', 'herb', 'bloom', 0.8, 0.2, { pink: 2, orchid: 3 }, {
    st: { arch: 2.4, lean: 0.2 }, lf: LF('oval', 0.3, { ns: 5, ...FRESH }),
    b: { N: 8, tiltI: 0.2, tiltO: 1.9, lenI: 0.7, lenO: 1, widI: 0.6, widO: 0.35, cupI: 0.6, cupO: 0.2, curlI: 0.3, curlO: 0, rec: -0.2, r0: 0.04, rg: 0.1, rise: 0.05, ci: '#7a1aa0', co: '#e8205a',
      centre: { st: { n: 8, len: 1.6, r: 0.03, out: 0.1, c: '#e8205a', ac: '#6a1a60', as: 0.03, y: -0.2 } } }
  });
  add('Kanakambaram', 'herb', 'spike', 0.6, 1, { tropic: 5 }, {
    lf: LF('oval', 0.3, { nb: 6, tilt: 0.6, wm: 0.8, ...DARK }), sk: { n: 12, L: 0.4, f: 'fan', s: 0.2, ft: 1.1, taper: 0.7, cb: '#ff7a1a', ct: '#ffb050' }
  });
  add('Bleeding Glory Bower', 'herb', 'cluster', 1.2, 1, { tropic: 2, pink: 1 }, {
    lf: LF('oval', 0.35, { ns: 6, ...DARK }), cl: { shape: 'dome', R: 0.5, n: 24, f: 'star', fn: 5, s: 0.2, pal: ['#ffffff', '#fdf8f8'], cc: '#fff', f2: { s: 0.1, c: '#d8102a' } }
  });

  /* ---------------- Shrubs ---------------- */
  const SH = (o) => Object.assign({ blobs: 5, r: 1.2, h: 1.3, leafN: 280, ls: 0.28, l0: '#2a5f26', l1: '#5fa042' }, o);
  add('Jasmine', 'shrub', 'shrub', 1.3, 1, { white: 6, rose: 2 }, { shrub: SH({ fl: { p: 0.55, s: 0.1, pal: ['#ffffff', '#fffaf0'], n: 5, inner: 0.5, cc: '#ffe8a0' } }) });
  add('Ixora', 'shrub', 'shrub', 1.3, 1, { tropic: 5 }, { shrub: SH({ l0: '#1f5a2a', l1: '#3f8a44', balls: 7, ball: { shape: 'ball', R: 0.3, n: 24, f: 'star', fn: 4, s: 0.11, pal: ['#e8200a', '#ff5a1a'] } }) });
  add('Oleander', 'shrub', 'shrub', 1.6, 1, { pink: 4, wild: 2 }, { shrub: SH({ h: 1.6, r: 1.3, l0: '#2a6a3a', l1: '#5aa060', fl: { p: 0.4, s: 0.16, pal: ['#ff7aa8', '#ffb0c8', '#ffffff'], n: 5, inner: 0.6, cc: '#ffe8a0' } }) });
  add('Hydrangea', 'shrub', 'shrub', 1.3, 1, { pink: 4, white: 2, rose: 3 }, {
    vz: { white: 2, pink: 1 }, shrub: SH({ l0: '#2a5f2a', l1: '#58a048', ls: 0.34, balls: 6, ball: { shape: 'ball', R: 0.3, n: 34, f: 'star', fn: 4, s: 0.13, pal: ['#4a6af0', '#7a9af8', '#a07ae8', '#6ab0f0'] } }),
    vars: [{}, { shrub: { ball: { pal: ['#e8509a', '#ff90c0', '#f8c0e0', '#ff70b0'] } } }, { shrub: { ball: { pal: ['#ffffff', '#f4f8ff', '#e8f0e0'] } } }]
  });
  add('Azalea', 'shrub', 'shrub', 1.1, 1, { orchid: 4, pink: 3 }, { shrub: SH({ h: 1.1, fl: { p: 0.7, s: 0.17, pal: ['#ff3a8a', '#ff6aa8', '#ff90c0'], n: 5, inner: 0.55, cc: '#ffe28a' } }) });
  add('Rhododendron', 'shrub', 'shrub', 1.5, 1, { orchid: 3, wild: 2 }, { shrub: SH({ h: 1.5, r: 1.4, l0: '#1f5a2a', l1: '#3f8a44', balls: 5, ball: { shape: 'ball', R: 0.35, n: 16, f: 'star', fn: 5, s: 0.2, pal: ['#c2307a', '#e870b0', '#ffc0dc'] } }) });
  add('Butterfly Bush', 'shrub', 'shrub', 1.6, 1, { lav: 4, wild: 3 }, { shrub: SH({ h: 1.5, r: 1.3, l0: '#5a8a5a', l1: '#8abc8a', spikes: 9, spike: { n: 20, L: 0.9, f: 'star', fn: 4, s: 0.09, ft: 1.2, taper: 0.5, cb: '#7a3ab8', ct: '#c8a0f0' } }) });
  add('Parijat', 'shrub', 'shrub', 1.4, 1, { white: 4, orchid: 2 }, { shrub: SH({ fl: { p: 0.5, s: 0.12, pal: ['#ffffff'], n: 6, inner: 0.5, cc: '#ff8a2a' } }) });
  add('Ashoka Flower', 'shrub', 'shrub', 1.6, 1, { tropic: 3, orchid: 1 }, { shrub: SH({ h: 1.6, r: 1.4, l0: '#1f5a2a', l1: '#3f8a44', balls: 6, ball: { shape: 'dome', R: 0.38, n: 20, f: 'star', fn: 4, s: 0.12, pal: ['#ff7a1a', '#ff4a10', '#ffa040'] } }) });

  /* ---------------- Trees ---------------- */
  add('Cherry Blossom', 'tree', 'tree', 4.5, 1, { pink: 6, wild: 3, white: 1 }, {
    tree: { th: 3.4, tr: 0.22, cr: 3.0, nb: 7, leafN: 380, ls: 0.3, l0: '#7a5a5a', l1: '#8aa06a', bark0: '#3d2a2a', bark1: '#5a4040', fl: { p: 0.95, s: 0.2, pal: ['#ffc0d4', '#ffd8e4', '#ff9ab8'], n: 5, inner: 0.5, cc: '#ff7a9a' } }
  });
  add('Magnolia', 'tree', 'tree', 4, 1, { white: 3, pink: 2, wild: 1 }, {
    tree: { th: 3, tr: 0.25, cr: 2.8, nb: 5, leafN: 700, ls: 0.45, l0: '#2f6030', l1: '#5a9a44', fl: { p: 0.22, s: 0.38, pal: ['#fdeef4', '#ffffff', '#f8d8e8'], n: 6, inner: 0.45, cc: '#ffe8a0' } }
  });
  add('Gulmohar', 'tree', 'tree', 5, 1, { tropic: 3, wild: 2 }, {
    tree: { th: 3.6, tr: 0.3, cr: 4.2, flat: true, nb: 6, leafN: 800, ls: 0.22, l0: '#3a7a2a', l1: '#7ab838', fl: { p: 0.55, s: 0.28, pal: ['#e8200a', '#ff4a1a', '#d81010'], n: 5, inner: 0.5, cc: '#ffe08a' } }
  });
  add('Kadamba', 'tree', 'tree', 6, 1, { tropic: 2, wild: 1 }, {
    tree: { th: 4.4, tr: 0.28, cr: 3.2, nb: 6, leafN: 700, ls: 0.45, l0: '#2a6a2a', l1: '#5aa044', fl: { k: 'puff', p: 0.6, s: 0.35, pal: ['#ff9a1a', '#ffb84a'] } }
  });
  add('Champa', 'tree', 'tree', 5, 1, { tropic: 2, wild: 1 }, {
    tree: { th: 3.8, tr: 0.24, cr: 2.8, nb: 5, leafN: 700, ls: 0.4, l0: '#1f5a2a', l1: '#4a8a40', fl: { p: 0.35, s: 0.3, pal: ['#ffb020', '#ffc84a', '#f2a010'], n: 8, inner: 0.35, cc: '#e08a00' } }
  });
  add('Palash', 'tree', 'tree', 5, 1, { tropic: 2, wild: 2 }, {
    tree: { th: 3.6, tr: 0.26, cr: 3.0, nb: 7, leafN: 420, ls: 0.3, bare: true, l0: '#3a5a2a', l1: '#7a9a3a', bark0: '#2a2220', bark1: '#4a3a30', fl: { p: 0.9, s: 0.3, pal: ['#ff4a10', '#ff7a1a', '#e8300a'], n: 5, inner: 0.3, cc: '#2a1a1a' } }
  });

  /* ---------------- Climbers on garden arches ---------------- */
  add('Wisteria', 'arch', 'arch', 3.2, 1, { rose: 1, white: 1, pink: 1 }, { arch: { w: 2.6, h: 3.2, l0: '#3a6a32', l1: '#7ab050', fl: { k: 'raceme', pal: ['#a58ae8', '#c8b8f4', '#8a6ad8'] } } });
  add('Bougainvillea', 'arch', 'arch', 3.2, 1, { tropic: 2, pink: 1 }, { arch: { w: 2.6, h: 3.2, l0: '#2f6a32', l1: '#6aa848', fl: { f: 'bract', s: 0.22, n: 140, pal: ['#e0187a', '#ff4aa0', '#c01070'] } } });
  add('Morning Glory', 'arch', 'arch', 3.2, 1, { wild: 2, white: 1 }, { arch: { w: 2.6, h: 3.2, l0: '#3a7a32', l1: '#7ab850', fl: { f: 'star', fn: 5, s: 0.26, n: 90, cc: '#ffffff', pal: ['#2a5ae8', '#6a8af8', '#e040a0'] } } });

  /* ---------------- Water ---------------- */
  add('Lotus', 'water', 'water', 1.4, 1, { pond: 1 }, { water: { type: 'lotus', ci: '#e8509a', co: '#ffd0e0' }, vars: [{}, { water: { ci: '#f0e8e0', co: '#ffffff' } }] });
  add('Water Lily', 'water', 'water', 0.3, 1, { pond: 1 }, { water: { type: 'lily', ci: '#f070b0', co: '#ffd0e4' }, vars: [{}, { water: { ci: '#f4f4e8', co: '#ffffff' } }, { water: { ci: '#f2c010', co: '#fff0a0' } }] });
})();
