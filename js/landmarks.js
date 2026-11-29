/* Skyscraper.io — wireframe structural models of the real-world height milestones.
   Each model is built in metres (x, y in plan, z up, origin at the base centre) from published
   overall dimensions, simplified to the massing and the features that make it recognisable.
   Landmarks.model(name) → { lines: [[x,y,z,x,y,z]…], fills: [[[x,y,z]…]…], h, r } or null. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const D = Math.PI / 180;

  function Builder() { this.lines = []; this.fills = []; }
  Builder.prototype.seg = function (a, b) { this.lines.push([a[0], a[1], a[2], b[0], b[1], b[2]]); };
  Builder.prototype.ring = function (pts, z, fill) {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      this.lines.push([a[0], a[1], z, b[0], b[1], z]);
    }
    if (fill) this.fills.push(pts.map(p => [p[0], p[1], z]));
  };
  // levels: [{ z, pts }] all with the same vertex count; rings at every level, edges between them
  Builder.prototype.loft = function (levels, opts = {}) {
    const every = opts.edges || 1;
    levels.forEach((lv, k) => this.ring(lv.pts, lv.z, opts.fill && (k === 0 || k === levels.length - 1 || lv.fill)));
    for (let k = 0; k < levels.length - 1; k++) {
      const A = levels[k], B = levels[k + 1];
      for (let i = 0; i < A.pts.length; i += every) this.lines.push([A.pts[i][0], A.pts[i][1], A.z, B.pts[i][0], B.pts[i][1], B.z]);
    }
  };
  Builder.prototype.box = function (hx, hy, z0, z1, step, ox = 0, oy = 0) {
    const pts = rect(hx, hy, ox, oy);
    const lv = [];
    for (let z = z0; z < z1 - 0.01; z += step || (z1 - z0)) lv.push({ z, pts });
    lv.push({ z: z1, pts });
    this.loft(lv, { fill: true });
  };
  Builder.prototype.mast = function (z0, z1, r0, r1, x = 0, y = 0) {
    const n = 4, lv = [];
    for (const [z, r] of [[z0, r0], [z1, r1]]) lv.push({ z, pts: poly(n, r, 45 * D, x, y) });
    if (r1 < 0.3) { for (const p of lv[0].pts) this.seg([p[0], p[1], z0], [x, y, z1]); this.ring(lv[0].pts, z0); }
    else this.loft(lv);
  };
  Builder.prototype.done = function (h) {
    let r = 0;
    for (const l of this.lines) r = Math.max(r, Math.hypot(l[0], l[1]), Math.hypot(l[3], l[4]));
    return { lines: this.lines, fills: this.fills, h, r };
  };

  const rect = (hx, hy, ox = 0, oy = 0) => [[ox - hx, oy - hy], [ox + hx, oy - hy], [ox + hx, oy + hy], [ox - hx, oy + hy]];
  function poly(n, r, rot = 0, ox = 0, oy = 0) {
    const p = [];
    for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; p.push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]); }
    return p;
  }
  function star(n, ro, ri, rot = 0, ox = 0, oy = 0) {
    const p = [];
    for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? ri : ro; p.push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]); }
    return p;
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  function interp(table, z) { // piecewise-linear [[z, v]…]
    for (let i = 0; i < table.length - 1; i++) {
      const [z0, v0] = table[i], [z1, v1] = table[i + 1];
      if (z <= z1) return lerp(v0, v1, (z - z0) / (z1 - z0));
    }
    return table[table.length - 1][1];
  }

  const MODELS = {
    // 56 m, 15.5 m drum, eight storeys of arcades, leaning about 4°
    "Leaning Tower of Pisa"() {
      const b = new Builder(), n = 16;
      const levels = [0, 11, 18.5, 25.5, 32.5, 39.5, 46.5, 50];
      for (let k = 0; k < levels.length - 1; k++) {
        b.loft([{ z: levels[k], pts: poly(n, 7.7) }, { z: levels[k + 1], pts: poly(n, 7.7) }], { fill: k === 0 });
        if (k > 0) b.ring(poly(n, 8.6), levels[k], true); // gallery floors overhang the drum
      }
      b.loft([{ z: 50, pts: poly(n, 5.2) }, { z: 56, pts: poly(n, 5.2) }], { fill: true });
      // the lean: shear every point by z·tan(4°)
      const t = Math.tan(4 * D);
      b.lines.forEach(l => { l[0] += l[2] * t; l[3] += l[5] * t; });
      b.fills.forEach(f => f.forEach(p => { p[0] += p[2] * t; }));
      return b.done(56);
    },
    // 93 m: star-shaped Fort Wood, granite pedestal, copper statue with raised torch
    "Statue of Liberty (with pedestal)"() {
      const b = new Builder();
      b.loft([{ z: 0, pts: star(11, 46, 34, -90 * D) }, { z: 7, pts: star(11, 46, 34, -90 * D) }], { fill: true });
      b.loft([{ z: 7, pts: rect(19, 19) }, { z: 27, pts: rect(13.5, 13.5) }], { fill: true });
      b.loft([{ z: 27, pts: rect(9.5, 9.5) }, { z: 40, pts: rect(8.5, 8.5) }, { z: 44, pts: rect(9.6, 9.6) }, { z: 47, pts: rect(8, 8) }], { fill: true });
      const robe = [[47, 6.2], [55, 5.6], [63, 5.2], [70, 4.6], [75, 4.2], [77.5, 2.6], [79, 1.9], [83, 2.1], [84.5, 1.2]];
      b.loft(robe.map(([z, r]) => ({ z, pts: poly(12, r) })), { edges: 2 });
      for (let i = 0; i < 7; i++) { const a = (-150 + i * 50) * D; b.seg([Math.cos(a) * 2, Math.sin(a) * 2 - 0.5, 83.5], [Math.cos(a) * 5.2, Math.sin(a) * 5.2 - 0.5, 86]); }
      // raised right arm and torch; tablet in the left arm
      b.loft([{ z: 75, pts: poly(4, 1.1, 0, -3.6, 0) }, { z: 88, pts: poly(4, 0.9, 0, -5.2, 0.6) }]);
      b.loft([{ z: 88, pts: poly(8, 1.6, 0, -5.2, 0.6) }, { z: 90.5, pts: poly(8, 2.2, 0, -5.2, 0.6) }], { fill: true });
      b.seg([-5.2, 0.6, 90.5], [-5.2, 0.6, 93]);
      b.box(1.2, 2.4, 66, 73, 0, 4.4, 1.2);
      return b.done(93);
    },
    // 96 m: square shaft, clock stage with four dials, belfry and spire
    "Elizabeth Tower (Big Ben)"() {
      const b = new Builder();
      b.box(6, 6, 0, 55, 5);
      b.box(6.8, 6.8, 55, 68, 13);
      for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const pts = [];
        for (let i = 0; i < 20; i++) {
          const a = i / 20 * TAU, u = Math.cos(a) * 3.6, z = 61.5 + Math.sin(a) * 3.6;
          pts.push(nx ? [nx * 6.9, u, z] : [u, ny * 6.9, z]);
        }
        for (let i = 0; i < pts.length; i++) b.seg(pts[i], pts[(i + 1) % pts.length]);
      }
      b.box(6, 6, 68, 76, 8);
      b.loft([{ z: 76, pts: rect(6, 6) }, { z: 90, pts: rect(1.4, 1.4) }]);
      b.seg([0, 0, 90], [0, 0, 96]);
      for (const [x, y] of rect(6, 6)) b.seg([x, y, 76], [x, y, 83]);
      return b.done(96);
    },
    "Standard high-rise skyline"() {
      const b = new Builder();
      b.box(18, 14, 0, 116, 4);
      b.box(6, 5, 116, 120, 4);
      return b.done(120);
    },
    // 146.6 m as built, 230 m base
    "Great Pyramid of Giza (original)"() {
      const b = new Builder(), lv = [];
      for (let z = 0; z <= 140; z += 14) lv.push({ z, pts: rect(115 * (1 - z / 146.6), 115 * (1 - z / 146.6)) });
      b.loft(lv, { fill: false });
      b.fills.push(rect(115, 115).map(p => [p[0], p[1], 0]));
      for (const [x, y] of rect(115 * (1 - 140 / 146.6), 115 * (1 - 140 / 146.6))) b.seg([x, y, 140], [0, 0, 146.6]);
      return b.done(146);
    },
    // 169 m obelisk: 16.8 m base, 10.5 m at 152 m, pyramidion
    "Washington Monument"() {
      const b = new Builder(), lv = [];
      for (let z = 0; z <= 152; z += 15.2) lv.push({ z, pts: rect(lerp(8.4, 5.25, z / 152), lerp(8.4, 5.25, z / 152)) });
      b.loft(lv, { fill: true });
      for (const [x, y] of rect(5.25, 5.25)) b.seg([x, y, 152], [0, 0, 169]);
      b.ring(poly(24, 26), 0);
      return b.done(169);
    },
    // 319 m: setback base, shaft, terraced sunburst crown, needle spire
    "Chrysler Building"() {
      const b = new Builder();
      b.box(31, 29, 0, 62, 15.5);
      b.box(25, 23, 62, 90, 14);
      b.box(17, 17, 90, 236, 12);
      for (let k = 0; k < 7; k++) {
        const hw = 15 - k * 1.8, z = 236 + k * 6.5;
        b.box(hw, hw, z, z + 6.5, 6.5);
        // a sunburst arch on each face
        for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          let prev = null;
          for (let i = 0; i <= 10; i++) {
            const a = Math.PI - i / 10 * Math.PI, u = Math.cos(a) * hw * 0.8, zz = z + 1 + Math.sin(a) * 5;
            const p = nx ? [nx * hw, u, zz] : [u, ny * hw, zz];
            if (prev) b.seg(prev, p); prev = p;
          }
        }
      }
      b.mast(281.5, 319, 2.6, 0.1);
      return b.done(319);
    },
    // 330 m: wrought-iron lattice, four legs, platforms at 57, 115 and 276 m
    "Eiffel Tower"() {
      const b = new Builder();
      const W = [[0, 62.5], [57, 33], [115, 20], [200, 10.5], [276, 5.6], [300, 3.6], [312, 2.6]];
      const legW = z => lerp(24, 11, Math.min(1, z / 57));
      const zs = [0, 19, 38, 57, 76, 96, 115, 140, 170, 200, 238, 276, 300, 312];
      const lv = zs.map(z => ({ z, pts: rect(interp(W, z), interp(W, z)) }));
      b.loft(lv);
      // lattice: X bracing on every face between levels
      for (let k = 0; k < lv.length - 1; k++) {
        const A = lv[k].pts, B = lv[k + 1].pts;
        for (let i = 0; i < 4; i++) {
          const a0 = A[i], a1 = A[(i + 1) % 4], b0 = B[i], b1 = B[(i + 1) % 4];
          b.seg([a0[0], a0[1], lv[k].z], [b1[0], b1[1], lv[k + 1].z]);
          b.seg([a1[0], a1[1], lv[k].z], [b0[0], b0[1], lv[k + 1].z]);
        }
      }
      // inner edges of the four legs and the great arches between them
      const inner = [0, 19, 38, 57].map(z => ({ z, pts: rect(interp(W, z) - legW(z), interp(W, z) - legW(z)) }));
      b.loft(inner);
      for (let f = 0; f < 4; f++) {
        let prev = null;
        for (let i = 0; i <= 16; i++) {
          const t = i / 16, u = lerp(-1, 1, t), zz = 39 * Math.sqrt(Math.max(0, 1 - u * u));
          const hw = interp(W, zz) - legW(zz);
          const pt = [[u * hw, -hw], [hw, u * hw], [-u * hw, hw], [-hw, -u * hw]][f];
          const p = [pt[0], pt[1], zz];
          if (prev) b.seg(prev, p); prev = p;
        }
      }
      for (const [z, o] of [[57, 3.5], [115, 2.5], [276, 1.4]]) b.ring(rect(interp(W, z) + o, interp(W, z) + o), z, true);
      b.mast(312, 330, 1.2, 0.1);
      return b.done(330);
    },
    // 381 m roof (443 m to the mast tip): limestone setbacks and the mooring mast
    "Empire State Building (roof)"() {
      const b = new Builder();
      b.box(64, 28, 0, 25, 12.5);
      b.box(48, 24, 25, 85, 12);
      b.box(30, 20, 85, 265, 12);
      b.box(24, 16, 265, 300, 12);
      b.box(16, 11, 300, 320, 10);
      b.box(9, 9, 320, 381, 12);
      b.loft([{ z: 381, pts: poly(8, 4.2, 22.5 * D) }, { z: 404, pts: poly(8, 3.2, 22.5 * D) }], { fill: true });
      b.mast(404, 443, 1.4, 0.1);
      return b.done(443);
    },
    // 452 m: twin towers on an eight-pointed-star plan, tiered, joined by the skybridge
    "Petronas Towers"() {
      const b = new Builder();
      const tiers = [[0, 1], [170, 1], [175, 0.92], [255, 0.92], [260, 0.84], [330, 0.84], [335, 0.72], [362, 0.72], [366, 0.58], [380, 0.58], [384, 0.44], [395, 0.44]];
      for (const ox of [-29, 29]) {
        const lv = tiers.map(([z, k]) => ({ z, pts: star(8, 23 * k, 19 * k, 0, ox, 0) }));
        // intermediate rings on the long shafts
        const all = [];
        for (let i = 0; i < lv.length; i++) {
          all.push(lv[i]);
          if (i < lv.length - 1 && lv[i + 1].z - lv[i].z > 40) for (let z = lv[i].z + 34; z < lv[i + 1].z - 5; z += 34) all.push({ z, pts: lv[i].pts });
        }
        b.loft(all, { fill: true, edges: 2 });
        b.mast(395, 452, 3, 0.1, ox, 0);
      }
      b.box(10, 2.6, 170, 175.5, 5.5);
      for (const s of [-1, 1]) { b.seg([s * 10, 0, 170], [s * 20, 0, 140]); b.seg([s * 3, 0, 170], [s * 20, 0, 140]); }
      return b.done(452);
    },
    // 508 m: tapered podium, eight flared eight-storey modules, roof at 448 m, spire
    "Taipei 101"() {
      const b = new Builder();
      b.loft([{ z: 0, pts: rect(40, 40) }, { z: 45, pts: rect(34, 34) }, { z: 90, pts: rect(27, 27) }], { fill: true });
      for (let k = 0; k < 8; k++) {
        const z0 = 90 + k * 34, z1 = z0 + 34;
        b.loft([{ z: z0, pts: rect(24, 24) }, { z: z0 + 17, pts: rect(27, 27) }, { z: z1, pts: rect(30, 30) }], { fill: true });
      }
      b.loft([{ z: 362, pts: rect(20, 20) }, { z: 392, pts: rect(15, 15) }], { fill: true });
      b.loft([{ z: 392, pts: rect(10, 10) }, { z: 420, pts: rect(8, 8) }, { z: 448, pts: rect(5, 5) }], { fill: true });
      b.mast(448, 508, 1.6, 0.1);
      return b.done(508);
    },
    // 541 m: 61 m cube base, square-antiprism shaft rising to a 45° rotated parapet, spire
    "One World Trade Center"() {
      const b = new Builder();
      b.box(30.5, 30.5, 0, 57, 14.25);
      const bot = [], top = [];
      const a = 30.5, t = 32.3;
      // 8 vertices: base corners and edge midpoints → top edge midpoints and rotated corners
      const corners = [[a, a], [-a, a], [-a, -a], [a, -a]];
      const mids = [[0, a], [-a, 0], [0, -a], [a, 0]];
      const tc = [[t / 2, t / 2], [-t / 2, t / 2], [-t / 2, -t / 2], [t / 2, -t / 2]];
      const tm = [[0, t], [-t, 0], [0, -t], [t, 0]];
      for (let i = 0; i < 4; i++) { bot.push(corners[i], mids[i]); top.push(tc[i], tm[i]); }
      const lv = [];
      for (let k = 0; k <= 9; k++) { const s = k / 9; lv.push({ z: lerp(57, 417, s), pts: bot.map((p, i) => [lerp(p[0], top[i][0], s), lerp(p[1], top[i][1], s)]) }); }
      b.loft(lv, { fill: true });
      for (let i = 0; i < 8; i++) { // the facets' diagonals
        const p = bot[i], q = top[(i + 1) % 8];
        b.seg([p[0], p[1], 57], [q[0], q[1], 417]);
      }
      b.ring(poly(16, 9), 417, true);
      b.mast(417, 541, 2.2, 0.1);
      return b.done(541);
    },
    // 632 m: rounded-triangle plan twisting ~120° and tapering
    "Shanghai Tower"() {
      const b = new Builder();
      const shape = (R, rot) => { const p = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; const r = R * (1 + 0.16 * Math.cos(3 * a)); p.push([Math.cos(a + rot) * r, Math.sin(a + rot) * r]); } return p; };
      const lv = [];
      for (let z = 0; z <= 580; z += 29) lv.push({ z, pts: shape(lerp(42, 27, Math.pow(z / 580, 0.9)), z / 580 * 120 * D) });
      b.loft(lv, { fill: false, edges: 6 });
      b.fills.push(lv[0].pts.map(p => [p[0], p[1], 0]));
      for (let k = 0; k < 9; k++) b.fills.push(lv[k * 2 + 2].pts.map(p => [p[0], p[1], lv[k * 2 + 2].z]));
      b.loft([{ z: 580, pts: shape(27, 120 * D) }, { z: 606, pts: shape(22, 125 * D) }, { z: 632, pts: shape(15, 130 * D) }], { edges: 6 });
      return b.done(632);
    },
    // 679 m: faceted, crystalline shaft and a long spire
    "Merdeka 118"() {
      const b = new Builder();
      const lv = [];
      for (let k = 0; k <= 13; k++) {
        const z = k * 40, R = lerp(38, 21, Math.pow(z / 520, 1.4));
        lv.push({ z, pts: star(6, R, R * (k % 2 ? 0.88 : 0.97), (k % 2 ? 30 : 0) * D) });
      }
      b.loft(lv, { fill: true });
      b.loft([{ z: 520, pts: star(6, 18, 15) }, { z: 560, pts: star(6, 9, 7) }]);
      b.mast(560, 679, 3, 0.1);
      return b.done(679);
    },
    // 828 m: Y-shaped buttressed core, setbacks spiralling up the three wings, spire
    "Burj Khalifa"() {
      const b = new Builder();
      const angs = [90 * D, 210 * D, 330 * D], hwg = 13;
      const len = [62, 62, 62];
      let z = 0, k = 0;
      const wingBox = (a, L, z0, z1) => {
        const r0 = hwg * 0.58, c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c;
        const pts = [[c * r0 + nx * hwg, s * r0 + ny * hwg], [c * L + nx * hwg, s * L + ny * hwg], [c * L - nx * hwg, s * L - ny * hwg], [c * r0 - nx * hwg, s * r0 - ny * hwg]];
        b.loft([{ z: z0, pts }, { z: z1, pts }], { fill: true });
      };
      while (z < 600) {
        const z1 = z + 40;
        angs.forEach((a, i) => { if (len[i] > hwg * 0.6 + 2) wingBox(a, len[i], z, z1); });
        len[k % 3] -= 9; k++; z = z1;
      }
      b.loft([{ z: 0, pts: poly(6, 15, 30 * D) }, { z: 600, pts: poly(6, 15, 30 * D) }, { z: 640, pts: poly(6, 11, 30 * D) }]);
      b.loft([{ z: 640, pts: poly(6, 9, 30 * D) }, { z: 700, pts: poly(6, 5, 30 * D) }]);
      b.mast(700, 828, 3.6, 0.1);
      return b.done(828);
    },
    // 1,000 m target: three tapering wings with sloped faces ending at staggered heights
    "Jeddah Tower target (1 km)"() {
      const b = new Builder();
      const ends = [690, 800, 910], hwg = 14;
      [90, 210, 330].forEach((deg, i) => {
        const a = deg * D, c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c, r0 = hwg * 0.58;
        const lv = [];
        for (let z = 0; z <= ends[i] + 0.1; z += ends[i] / 12) {
          const L = r0 + (58 - r0) * (1 - z / ends[i]);
          lv.push({ z, pts: [[c * r0 + nx * hwg, s * r0 + ny * hwg], [c * L + nx * hwg, s * L + ny * hwg], [c * L - nx * hwg, s * L - ny * hwg], [c * r0 - nx * hwg, s * r0 - ny * hwg]] });
        }
        b.loft(lv, { fill: true });
      });
      b.loft([{ z: 0, pts: poly(6, 15, 30 * D) }, { z: 910, pts: poly(6, 12, 30 * D) }, { z: 940, pts: poly(6, 6, 30 * D) }]);
      b.mast(940, 1000, 2.5, 0.1);
      return b.done(1000);
    }
  };

  const cache = {};
  window.Landmarks = {
    has: name => !!MODELS[name],
    model(name) {
      if (!MODELS[name]) return null;
      return cache[name] || (cache[name] = MODELS[name]());
    }
  };
})();
