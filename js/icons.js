/* Skyscraper.io — tier building icons (SVG). One silhouette per rarity tier, read low → tall.
   SkyIcons.building(key, { size, animate }) returns markup. With animate: the ground line draws,
   a mini crane appears, floors stack up one by one, the crown/spire drops in, then the crane leaves.
   Colour comes from `currentColor`, so the parent sets the tier colour. */
(function () {
  "use strict";

  // Each design: stacked segments (width, floor count, floor height) from the ground at y = 60,
  // then crown shapes drawn after the last floor. viewBox is 64 × 64, centred on x = 32.
  const DESIGNS = {
    lowrise: {
      segs: [{ w: 40, n: 3, h: 7 }],
      crown: top => `<rect x="10" y="${top - 2.4}" width="44" height="2.4" rx=".6"/>` +
        `<rect x="40" y="${top - 6}" width="7" height="3.6" rx=".6"/>`,
      door: true
    },
    vanity: {
      // a modest tower wearing a spire as tall as itself: height for show, not for use
      segs: [{ w: 20, n: 5, h: 6 }],
      crown: top => `<path d="M24 ${top} L40 ${top} L33.2 ${top - 20} L30.8 ${top - 20} Z"/>` +
        `<rect x="31.3" y="${top - 27}" width="1.4" height="8"/>`
    },
    highrise: {
      segs: [{ w: 18, n: 9, h: 5 }],
      crown: top => `<rect x="27" y="${top - 3.5}" width="10" height="3.5" rx=".5"/>` +
        `<rect x="31.4" y="${top - 9}" width="1.2" height="6"/>`
    },
    skyscraper: {
      segs: [{ w: 26, n: 5, h: 5 }, { w: 18, n: 4, h: 5 }],
      crown: top => `<path d="M25 ${top} L39 ${top} L35.5 ${top - 5} L28.5 ${top - 5} Z"/>` +
        `<rect x="31.4" y="${top - 12}" width="1.2" height="7.5"/>`
    },
    supertall: {
      segs: [{ w: 26, n: 4, h: 4.5 }, { w: 20, n: 4, h: 4.5 }, { w: 13, n: 3, h: 4.5 }],
      crown: top => `<path d="M27.5 ${top} L36.5 ${top} L32.6 ${top - 8} L31.4 ${top - 8} Z"/>` +
        `<rect x="31.5" y="${top - 13}" width="1" height="6"/>`
    },
    megatall: {
      // stepped needle in the spirit of the Burj: every setback narrower than the last
      segs: [{ w: 30, n: 3, h: 4 }, { w: 23, n: 3, h: 4 }, { w: 17, n: 3, h: 4 }, { w: 11, n: 2, h: 4 }, { w: 7, n: 2, h: 4 }],
      crown: top => `<path d="M29.6 ${top} L34.4 ${top} L32.5 ${top - 6} L31.5 ${top - 6} Z"/>` +
        `<rect x="31.6" y="${top - 8}" width=".8" height="3"/>`
    },
    miss: {
      // an empty lot: footing outline and a dashed pad
      segs: [],
      crown: () => `<rect x="18" y="55" width="28" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.2 1.8"/>`
    }
  };

  function building(key, opts = {}) {
    const d = DESIGNS[key] || DESIGNS.miss;
    const size = opts.size || 24, anim = !!opts.animate;
    const floors = d.segs.reduce((a, s) => a + s.n, 0);
    const step = floors ? Math.max(42, Math.min(110, 620 / floors)) : 0;
    const t0 = 160;
    let y = 60, i = 0, body = "", maxW = 0;
    for (const s of d.segs) {
      maxW = Math.max(maxW, s.w);
      for (let k = 0; k < s.n; k++, i++) {
        y -= s.h;
        const x = 32 - s.w / 2;
        const delay = anim ? ` style="--d:${Math.round(t0 + i * step)}ms"` : "";
        // a floor = slab + a darker glazing band
        body += `<g class="f"${delay}><rect x="${x}" y="${y + 0.5}" width="${s.w}" height="${s.h - 1}" rx=".5"/>` +
          `<rect x="${x + 1.6}" y="${y + 1.6}" width="${s.w - 3.2}" height="${Math.max(1, s.h * 0.34)}" fill="#001a4d" opacity=".32"/></g>`;
      }
    }
    if (d.door) body += `<rect class="f" x="29" y="${60 - 5.5}" width="6" height="5" fill="#001a4d" opacity=".45"${anim ? ` style="--d:${t0}ms"` : ""}/>`;
    const crownAt = t0 + floors * step + 40;
    const crown = `<g class="c"${anim ? ` style="--d:${Math.round(crownAt)}ms"` : ""}>${d.crown(y)}</g>`;
    // mini tower crane beside the building (animated version only)
    let crane = "";
    if (anim && floors) {
      const mx = Math.min(60, 32 + maxW / 2 + 5), jy = Math.max(4, y - 10);
      crane = `<g class="cr" style="--out:${Math.round(crownAt + 380)}ms" fill="none" stroke="currentColor" stroke-width=".9" stroke-linecap="round">` +
        `<path d="M${mx} 60 V${jy} M${mx - 1.2} 60 V${jy}"/>` +
        `<path d="M${mx + 4} ${jy} H${32 - 4} M${mx} ${jy - 3} L${32 - 4} ${jy} M${mx} ${jy - 3} L${mx + 4} ${jy}"/>` +
        `<path class="hk" d="M${32 + 2} ${jy} V${jy + 6}"/></g>`;
    }
    const ground = `<path class="g" d="M4 60.6 H60" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity=".55" pathLength="1"/>`;
    return `<svg class="bicon${anim ? " anim" : ""} b-${key || "miss"}" viewBox="0 0 64 64" width="${size}" height="${size}" fill="currentColor" aria-hidden="true">` +
      ground + crane + body + crown + `</svg>`;
  }

  // total build time of the animated icon, so the reveal can time what follows it
  function buildMs(key) {
    const d = DESIGNS[key] || DESIGNS.miss;
    const floors = d.segs.reduce((a, s) => a + s.n, 0);
    const step = floors ? Math.max(42, Math.min(110, 620 / floors)) : 0;
    return 160 + floors * step + 40 + 420;
  }

  window.SkyIcons = { building, buildMs };
})();
