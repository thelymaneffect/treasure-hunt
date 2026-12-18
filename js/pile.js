/* Treasure Hunt: "what's in the chest?" pictures. One big open container is packed with ordinary things, and the treasure is wedged in between,
   partly covered up. Lots of the junk is painted in the treasure's own colors (gold buttons, red books) so color alone won't give it away. */
(function () {
  'use strict';
  const rnd = (n) => Math.random() * n, int = (n) => (Math.random() * n) | 0, pick = (a) => a[int(a.length)], J = (n) => rnd(n * 2) - n;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const JUNK = {
    chest: 'button button boot spoon bottle book rope bone fish candle teapot bucket hat shell leaf feather mouse comb bell clock dice fan barrel pot vase lantern snail flower drum map scroll frog crab starfish hook gear wheel compass crate cowboy spider drum'.split(' '),
    crate: 'shovel pan boot boot rope bucket lantern spoon cowboy button button candle bottle bone leaf mouse bell gear crate book teapot barrel pouch lizard feather buckle comb clock map pot snail key cactus dice'.split(' ')
  };
  // junk that looks so much like a treasure that it wouldn't be fair
  const TWIN = { coin: 'silver', silver: 'coin', ring: '', dagger: 'sword', sword: 'dagger', bar: 'nugget', pearl: 'shell' };
  const HUE = { coin: 'gold', bar: 'gold', nugget: 'hay gold', ring: 'gold red', crown: 'gold', necklace: 'gold clay', goblet: 'gold', mask: 'gold blue', silver: 'stone white', sword: 'stone slate gold', dagger: 'stone gold red', diamond: 'ice white', pearl: 'white reef', ruby: 'red', emerald: 'green deep' };
  const DULL = [['#cfc8bb', '#9a9285', '#454037'], ['#c9ae8c', '#957450', '#46301b'], ['#b9b9bd', '#83848b', '#3a3b42'], ['#d9c8a6', '#ad9468', '#594526'], ['#a88f84', '#74594f', '#33231d']];
  const P = (d, f) => `<path d="${d}" fill="${f}"/>`, L = (d, w = 2) => `<path d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round"/>`;
  let gid = 0;
  const rock = (c) => { // a plain rock: lumpy, with its own speckles, stripes or cracks
    const n = 7 + int(3), r = 30 + rnd(12), sq = .7 + rnd(.3), p = Array.from({ length: n }, (_, i) => { const t = i / n * 6.283 + J(.2), q = r * (.86 + rnd(.26)); return [Math.cos(t) * q, Math.sin(t) * q * sq]; });
    const m = (a, b) => `${((a[0] + b[0]) / 2).toFixed(0)},${((a[1] + b[1]) / 2).toFixed(0)}`, f = (a) => a.map((v) => v.toFixed(0)).join(','), round = int(2);
    const d = round ? 'M' + m(p[n - 1], p[0]) + p.map((a, i) => ` Q${f(a)} ${m(a, p[(i + 1) % n])}`).join('') + ' Z' : 'M' + p.map(f).join(' L') + ' Z';
    const tex = pick([
      () => Array.from({ length: 9 }, () => `<circle cx="${J(22).toFixed(0)}" cy="${J(15).toFixed(0)}" r="${(1.5 + rnd(2.6)).toFixed(1)}" fill="${pick([c[0], c[2]])}" stroke="none"/>`).join(''),
      () => L('M-24,-6 Q-4,-16 24,-5 M-25,3 Q-2,-6 25,5 M-20,12 Q0,4 20,13', 2.2), () => L('M-18,-12 L-4,-2 L2,16 M-4,-2 L18,-10', 2), () => P('M-16,-14 L4,-18 L12,-4 L-6,2 Z', HIDE.mix(c[1], c[0], .6)) + L('M12,-4 L20,10 M-6,2 L-12,16', 1.8),
      () => Array.from({ length: 5 }, () => `<path d="M${J(20).toFixed(0)},${J(13).toFixed(0)} l4,-5 l5,4 l-3,6 Z" fill="${c[0]}"/>`).join('')])();
    return P(d, `url(#${c.id})`) + tex + `<path d="M${(-r * .5).toFixed(0)},${(-r * sq * .55).toFixed(0)} q${(r * .3).toFixed(0)},-8 ${(r * .7).toFixed(0)},-4" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>`;
  };

  /* items: [{k}]. Gives each one x, y, s, r and where. */
  function build(kind, W, H, items, px) {
    const PAL = HIDE.PAL, rocks = kind === 'rocks', big = Math.max(1, Math.min(1.45, 76 / (100 * px))), x0 = W * .035, x1 = W * .965, y0 = H * .13, y1 = H * .9;
    const keys = [...new Set(items.map((i) => i.k))], ban = new Set(keys.flatMap((k) => [k, TWIN[k]])), pool = rocks ? [] : JUNK[kind].filter((k) => !ban.has(k));
    let defs = ''; const tints = {};
    const tint = (n) => { if (!tints[n]) { tints[n] = 'j' + (++gid); defs += HIDE.tint(tints[n], PAL[n], .12); } return tints[n]; };
    const hues = keys.flatMap((k) => (HUE[k] || '').split(' ').filter(Boolean)), other = ['wood', 'bark', 'blue', 'deep', 'purple', 'clay', 'stone', 'drift'];
    const stones = !rocks ? [] : [...DULL.map((c) => c.slice()), ...keys.filter(ART.isM).map((k) => { const c = window.MINERALS[k.slice(2)].c, mid = c[1] || c[0]; return [HIDE.mix(c[0], '#b9aea0', .42), HIDE.mix(mid, '#8a8278', .42), HIDE.dark(mid, .34)]; })];
    stones.forEach((c) => { c.id = 'k' + (++gid); defs += `<linearGradient id="${c.id}" x1=".1" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`; });
    /* 1. pack the container */
    const g = 61 * big, pile = []; let row = 0;
    for (let y = y0; y < y1 + g * .5; y += g * .84, row++) for (let x = x0 + (row % 2 ? g / 2 : 0); x < x1 + g * .3; x += g) {
      const o = { x: x + J(g * .2), y: y + J(g * .2), s: big * (.8 + rnd(.36)), r: rnd(360), z: y + J(170) };
      if (rocks && int(16)) { const c = int(5) < 3 ? pick(stones.slice(0, 5)) : pick(stones); o.name = 'a plain rock'; o.draw = `<g stroke="${c[2]}" stroke-width="1.9" stroke-linejoin="round">${rock(c)}</g>`; }
      else { const k = rocks ? pick(['shell', 'bone', 'leaf', 'snail', 'button', 'feather']) : pick(pool), t = Math.random(), h = rocks ? pick(['stone', 'drift', 'bark']) : t < .5 ? pick(hues) : t < .72 ? pick(other) : ''; o.k = k; o.draw = h ? `<g filter="url(#${tint(h)})">${ART.wrap(k)}</g>` : ART.wrap(k); }
      pile.push(o);
    }
    /* 2. wedge the treasure in: spread out, and between about a third and half covered */
    const put = [], mx = Math.max(60 * big, W * .07);
    items.forEach((it) => {
      let best = null, bd = -1; for (let n = 0; n < 90; n++) { const x = mx + rnd(W - mx * 2), y = y0 + 62 * big + rnd(y1 - y0 - 112 * big), d = put.reduce((m, q) => Math.min(m, Math.hypot(q.x - x, q.y - y)), 420) + rnd(90); if (d > bd && !(kind === 'chest' && Math.abs(x - W / 2) < 110 && y > H * .78)) { bd = d; best = { x, y }; } }
      Object.assign(it, best, { s: big * (.84 + rnd(.12)), r: J(75), z: best.y + J(60), where: kind === 'chest' ? 'the chest' : kind === 'crate' ? 'the crate' : 'the box of rocks' }); put.push(it);
      it.draw = `<g class="it" data-i="${items.indexOf(it)}" transform="translate(${it.x.toFixed(1)},${it.y.toFixed(1)}) rotate(${it.r.toFixed(0)}) scale(${it.s.toFixed(2)})"><g class="cam">${ART.wrap(it.k)}</g></g>`;
    });
    const ring = []; for (const [k, n] of [[.15, 3], [.5, 8], [.85, 13]]) for (let i = 0; i < n; i++) ring.push([Math.cos(i / n * 6.283) * k, Math.sin(i / n * 6.283) * k]);
    put.forEach((it) => {
      const over = () => [...pile, ...put].filter((o) => o !== it && o.z > it.z && Math.hypot(o.x - it.x, o.y - it.y) < 100 * big), seen = (list) => ring.filter(([a, b]) => !list.some((o) => Math.hypot(o.x - it.x - a * 36 * it.s, o.y - it.y - b * 36 * it.s) < 42 * o.s)).length / ring.length;
      over().forEach((o) => { if (pile.includes(o) && Math.hypot(o.x - it.x, o.y - it.y) < 42 * big) o.z = it.z - 1 - rnd(5); }); // nothing sits on a treasure's middle
      let n = 0; while (seen(over()) < .6 && n++ < 24) { // too covered: slide the closest thing underneath
        const o = over().filter((q) => pile.includes(q)).sort((a, b) => Math.hypot(a.x - it.x, a.y - it.y) - Math.hypot(b.x - it.x, b.y - it.y))[0]; if (!o) break; o.z = it.z - 1 - rnd(5);
      }
      if (seen(over()) > .9) { const o = pile.filter((q) => { const d = Math.hypot(q.x - it.x, q.y - it.y); return d > 46 * big && d < 66 * big; })[0]; if (o) o.z = it.z + 1; }
    });
    /* 3. draw it */
    const all = [...pile, ...put].sort((a, b) => a.z - b.z), n0 = (v) => v.toFixed(0);
    const C = rocks ? ['#d9b98a', '#b08c58', '#5b4122'] : kind === 'crate' ? ['#d2a06a', '#a3713f', '#4d2d12'] : ['#a8693a', '#7a4522', '#33190a'], id = 'c' + (++gid);
    defs += `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C[0]}"/><stop offset="1" stop-color="${C[1]}"/></linearGradient><linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b0f08" stop-opacity=".62"/><stop offset=".22" stop-color="#1b0f08" stop-opacity="0"/><stop offset=".86" stop-color="#1b0f08" stop-opacity="0"/><stop offset="1" stop-color="#1b0f08" stop-opacity=".5"/></linearGradient>`;
    const grain = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => { const yy = y + h * (i + 1) / (n + 1); return L(`M${n0(x)},${n0(yy)} H${n0(x + w)}`, 3) + Array.from({ length: Math.ceil(w / 260) }, () => { const a = x + rnd(w - 90); return L(`M${n0(a)},${n0(yy - 12)} q30,-7 80,2`, 1.8); }).join(''); }).join('');
    const board = (x, y, w, h, n) => `<rect x="${n0(x)}" y="${n0(y)}" width="${n0(w)}" height="${n0(h)}" fill="url(#${id})"/>${grain(x, y, w, h, n)}`;
    const strap = (x, y, w, h) => `<rect x="${n0(x)}" y="${n0(y)}" width="${n0(w)}" height="${n0(h)}" fill="url(#g-brass)"/>` + [.2, .8].map((v) => `<circle cx="${n0(x + w / 2)}" cy="${n0(y + h * v)}" r="7" fill="url(#g-gold)"/>`).join('');
    let back = `<rect x="-5" y="-5" width="${W + 10}" height="${H + 10}" fill="#24150d"/>`, top = `<g stroke="${C[2]}" stroke-width="3" pointer-events="none">` + board(0, 0, W, H * .15, kind === 'chest' ? 2 : 1), front = `<g stroke="${C[2]}" stroke-width="3" pointer-events="none"><rect x="0" y="${n0(H * .15)}" width="${W}" height="${n0(H * .76)}" fill="url(#${id}i)" stroke="none"/>` + board(-4, H * .1, W * .03 + 4, H * .85, 0) + board(W * .97, H * .1, W * .03 + 4, H * .85, 0) + board(-4, H * .9, W + 8, H * .1 + 4, 1);
    if (kind === 'chest') { [.16, .8].forEach((f) => { top += strap(W * f, -4, 62, H * .15 + 4); front += strap(W * f, H * .9, 62, H * .1 + 4); }); front += `<path d="M${n0(W / 2 - 62)},${n0(H * .865)} h124 v${n0(H * .07)} q0,46 -62,52 q-62,-6 -62,-52 Z" fill="url(#g-gold)"/><circle cx="${n0(W / 2)}" cy="${n0(H * .925)}" r="13" fill="#2b1a0e"/><path d="M${n0(W / 2)},${n0(H * .93)} v26" stroke="#2b1a0e" stroke-width="11"/>`; }
    top += '</g>'; front += '</g>';
    const body = all.map((o) => `<ellipse cx="${n0(o.x + 5)}" cy="${n0(o.y + 8)}" rx="${n0(37 * o.s)}" ry="${n0(33 * o.s)}" fill="#1b0f08" opacity=".3"/>` + (o.name || !o.draw.includes('class="it"') ? `<g transform="translate(${n0(o.x)},${n0(o.y)}) rotate(${n0(o.r)}) scale(${o.s.toFixed(2)})">${o.draw}</g>` : o.draw)).join('');
    const what = (x, y) => { const o = all.slice().reverse().find((q) => pile.includes(q) && Math.hypot(q.x - x, q.y - y) < 34 * q.s); return o ? (o.name || (/^[aeiou]/i.test(ART.get(o.k).n) ? 'an ' : 'a ') + ART.get(o.k).n) : ''; };
    return { svg: `<defs>${defs}</defs>${back}${body}${front}${top}`, at: () => '', what };
  }
  window.PILE = { build };
})();
