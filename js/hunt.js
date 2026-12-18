/* Treasure Hunt: the hunting activities. Each one is fn(hunt, done).
   spy = I Spy picture, dig = dig by map squares, trail = follow directions, pan = gold panning,
   geode = crack rocks open, lab = name that crystal. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rnd = (n) => (Math.random() * n) | 0, pick = (a) => a[rnd(a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const G = () => window.GAME, name = (k) => ART.get(k).n, theThing = (k) => (/^[aeiou]/i.test(name(k)) ? 'an ' : 'a ') + lower(name(k));
  const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  function parseVerse(v) {
    const items = [], html = v.split(' / ').map((ln) => ln.replace(/\{([\w.]+)(?:\*(\d))?\|([^}]+)\}/g, (_, k, n, w) => { items.push({ k, n: +(n || 1), got: 0, w }); return `<button class="word" data-w="${items.length - 1}">${w}${n ? `<i>0/${n}</i>` : ''}</button>`; })).join('<br>');
    const after = v.split(/\{[^}]+\}/).slice(1); items.forEach((t, i) => { t.after = after[i].split(/[,/.]/)[0]; });
    return { items, html, say: v.split(' / ').map((l) => l.replace(/\{[^|]+\|([^}]+)\}/g, '$1')).join(', ') };
  }
  // gold things hide in gold places, and "a frog who is red as can be" hides in a red one
  const GEMS = { amber: 'orange', emerald: 'green', ruby: 'red', pearl: 'white', diamond: 'white' };
  const wantOf = (k, words) => (ART.isM(k) ? '' : GEMS[k] || (/silver/.test(k + words) ? 'silver' : /coin|nugget|^bar$/.test(k) || /gold/.test(words) ? 'gold' : (words.match(/\b(red|blue|green|purple|white|orange|pink)\b/) || [''])[0]));
  const bottom = (say, inner) => `<div class="panel"><div class="helpers"><div class="btns"><button class="btn ghost" data-hint>💡 Hint</button><span class="count" id="count"></span></div><div class="tip on" aria-live="polite"><button class="mini-say" aria-label="Read this">🔊</button><p>${say || 'Stuck? Tap Hint any time.'}</p></div></div><div class="verse">${inner}</div></div>`;
  function tipper(root) {
    $('.mini-say', root).onclick = () => SND.speak($('.tip p', root).textContent);
    return (t, cls = '', quiet) => { const e = $('.tip', root); e.className = 'tip on ' + cls; $('p', e).textContent = t; e.scrollTop = 0; if (G().auto() && !quiet) SND.speak(t); };
  }

  /* ================= I SPY ================= */
  function spy(h, done) {
    const box = window.CHESTS[h.id] && (h.box !== undefined ? h.box : !((G().plays ? G().plays(h.id) : 0) % 2)) ? window.CHESTS[h.id] : null; // the 1st, 3rd, 5th… visit is a stuffed chest
    const V = parseVerse(box ? box.verse : h.verse), dim = h.light && !box, root = G().screen(`<div class="hunt"><div class="stage" id="stage"></div>${bottom(box ? (box.kind === 'rocks' ? 'Most of these are plain rocks. Find the ones in our rhyme!' : 'Most of this is junk. Find the treasure stuck in between!') : 'These things are hidden in the picture. Look closely!', `<div class="rhyme-row">${G().sayBtn('Read the riddle', V.say)}<p class="rhyme">${V.html}</p></div>`)}</div>`, { say: V.say, full: 1, title: h.name });
    const tip = tipper(root), stage = $('#stage'), crystal = !!h.native, total = V.items.reduce((a, t) => a + t.n, 0);
    const mustNot = new Set(V.items.flatMap((t) => [t.k, t.k.replace('m.', '')])); let left = total, hintKey = null, hintLv = 0, lit = true, over = false;
    const pool = shuffle(POOLS[crystal ? BG_POOL[h.bg] : h.pool].filter((k) => !mustNot.has(k)));
    const items = [];
    V.items.forEach((t, ti) => { for (let i = 0; i < t.n; i++) items.push({ k: t.k, ti, want: wantOf(t.k, t.w + t.after) }); });
    if (h.cr) items.push({ k: 'm.' + h.cr, bonus: 1 });
    if (crystal && !box) h.native.filter((m) => !mustNot.has('m.' + m)).slice(0, 2).forEach((m) => items.push({ k: 'm.' + m }));
    const w = stage.clientWidth, hh = stage.clientHeight, k = Math.min(hh / 1000, w / 800), W = w / k, H = hh / k, gy = H * ART.GROUND[h.bg];
    if (!box) for (let i = 0; i < 9 && i < pool.length; i++) items.push({ k: pool[i] }); // a few extra hidden things that are not in the rhyme
    const hid = box ? PILE.build(box.kind, W, H, items, k) : HIDE.build(h.bg, W, H, gy, items, k, { corner: dim });
    stage.innerHTML = `<svg class="scene" viewBox="0 0 ${W} ${H}" role="img" aria-label="A picture full of hidden things">${hid.svg}</svg><svg class="scene top" viewBox="0 0 ${W} ${H}" aria-hidden="true"><g id="fx"></g></svg>` + // found things go on a second sheet, so slow tablets never redraw the big picture
     
      (dim ? '<div class="dark" id="dark"></div><button class="light-btn" id="lightBtn">💡 Lights on</button>' : '');
    const svg = $('svg', stage), fx = $('#fx');
    const count = () => { $('#count').textContent = `Found ${total - left} of ${total}`; };
    count();
    if (dim) {
      const dk = $('#dark'), mv = (x, y) => { dk.style.transform = `translate(${x - w * 1.5}px,${y - hh * 1.5}px)`; };
      dk.style.width = w * 3 + 'px'; dk.style.height = hh * 3 + 'px'; mv(w / 2, hh * .6);
      stage.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); mv(e.clientX - r.x, e.clientY - r.y); });
      stage.addEventListener('pointerdown', (e) => { const r = stage.getBoundingClientRect(); mv(e.clientX - r.x, e.clientY - r.y); });
      stage.moveLight = mv;
      $('#lightBtn').onclick = (e) => { e.stopPropagation(); lit = !lit; dk.hidden = !lit; $('#lightBtn').textContent = lit ? '💡 Lights on' : '🔦 Flashlight'; SND.click(); };
      tip('It’s dark in here! Slide your light around to find what’s hidden in the picture.', '', 1);
    }
    TAP(stage, (e, cx, cy) => {
      if (over || e.target.closest('button')) return;
      const box = stage.getBoundingClientRect(), x = (cx - box.left - (box.width - W * k) / 2) / k, y = (cy - box.top - (box.height - H * k) / 2) / k;
      const near = (f, m) => items.filter((it) => !it.gone && f(it)).map((it) => [it, Math.hypot(it.x - x, it.y - y) / (48 * it.s)]).filter((q) => q[1] < m).sort((a, b) => a[1] - b[1])[0];
      const t = near((it) => it.ti !== undefined || it.bonus, 1.15), any = near(() => true, 1.1);
      if (t) found(t[0]);
      else if (any) { SND.tap(); any[0].gone = 1; show(any[0]); tip(`You found ${theThing(any[0].k)}! Sharp eyes, but it isn’t in our rhyme.`, '', 1); puff(x, y, '#fff'); } else if (hid.what) { SND.tap(); const p = hid.what(x, y); tip(p ? `That’s ${lower(p)}. It isn’t in our rhyme.` : 'Nothing there. Keep looking!', '', 1); puff(x, y, '#fff'); } else { SND.tap(); const p = hid.at(x, y), t = p && V.items.find((q) => q.got < q.n && ({ leaf: /leaves/, coin: /gold|treasure/, map: /^$/ }[q.k] || new RegExp(q.k)).test(p));
        if (t) tip(`That’s ${p}! The one in our rhyme is much smaller, and it’s hiding.`, '', 1); else if (p) tip(`Nothing right there. Look closely at the shapes in ${p}.`, '', 1); puff(x, y, '#fff'); }
    });
    const show = (it) => { const g = $(`.it[data-i="${items.indexOf(it)}"]`, svg); const c = g.cloneNode(true); c.removeAttribute('data-i'); c.classList.add('seen'); $('.cam', c).removeAttribute('filter'); fx.before(c); }; // pops into full color, on top
    function puff(x, y, col) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 40); c.setAttribute('class', 'ring'); c.setAttribute('stroke', col); fx.appendChild(c); setTimeout(() => c.remove(), 900); }
    function found(it) {
      it.gone = 1; show(it); $$('.glow', fx).forEach((g) => g.remove()); puff(it.x, it.y, '#ffd84a'); SND.find();
      const m = ART.isM(it.k) ? it.k.slice(2) : null;
      if (it.bonus) { G().crystalCard(m, 'Bonus crystal! This one is native to this land.'); return; }
      const t = V.items[it.ti], b = $(`.word[data-w="${it.ti}"]`); t.got++; left--; count();
      if (t.n > 1) $('i', b).textContent = `${t.got}/${t.n}`;
      if (t.got === t.n) b.classList.add('got');
      if (hintKey === t) { hintKey = null; hintLv = 0; }
      tip(left ? `You found ${theThing(it.k)}! It was hiding in ${it.where}.` : 'You found everything!', 'yes', 1);
      const fin = () => { if (!left && !over) { over = true; SND.win(); setTimeout(done, 900); } };
      if (m && t.got === 1) G().crystalCard(m, 'You found a crystal!', fin); else fin();
    }
    $$('.word').forEach((b) => b.onclick = () => { const t = V.items[+b.dataset.w]; SND.speak(t.w); if (!b.classList.contains('got')) { hintKey = t; hintLv = 0; $$('.word').forEach((q) => q.classList.toggle('pick', q === b)); } });
    $('[data-hint]').onclick = () => {
      if (over) return;
      let t = hintKey && hintKey.got < hintKey.n ? hintKey : V.items.find((q) => q.got < q.n); if (!t) return;
      if (t !== hintKey) { hintKey = t; hintLv = 0; }
      $$('.word').forEach((q) => q.classList.toggle('pick', V.items[+q.dataset.w] === t));
      const it = items.find((q) => q.ti === V.items.indexOf(t) && !q.gone), ph = (it.y - gy) / (H - gy);
      const where = `${ph < .36 ? 'far away, near the top' : ph < .68 ? 'around the middle' : 'close to us, near the bottom'}, ${it.x < W / 3 ? 'on the left side' : it.x < W * 2 / 3 ? 'in the center' : 'on the right side'}`;
      if (hintLv === 0) tip('Here is your clue: ' + ART.get(t.k).h);
      else if (hintLv === 1) tip(`We’re looking for ${theThing(t.k)}. It’s hiding in ${it.where}, ${where}.`);
      else { tip(`Look for the golden circle. There’s ${theThing(t.k)} inside!`); $$('.glow', fx).forEach((g) => g.remove()); const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', it.x); c.setAttribute('cy', it.y); c.setAttribute('r', 58 * it.s + 8); c.setAttribute('class', 'glow'); fx.appendChild(c); stage.moveLight && stage.moveLight(it.x * k, it.y * k); }
      if (hintLv >= 1) $('.tip p').insertAdjacentHTML('afterbegin', ART.icon(t.k, 'in-tip'));
      hintLv = Math.min(2, hintLv + 1);
    };
    window.__spy = { items, tap: (it) => found(it), k };
  }

  /* ================= DIG ================= */
  const ROWS = 'ABCDEF';
  function dig(h, done) {
    const cols = 6, rows = 5, keys = h.dig, cells = Array.from({ length: cols * rows }, () => ({}));
    const spots = shuffle([...cells.keys()]); keys.forEach((k, i) => { cells[spots[i]].k = k; });
    const junk = shuffle(['bone', 'button', 'boot', 'spoon', 'snail'].filter((k) => !keys.includes(k))).slice(0, 3); junk.forEach((k, i) => { cells[spots[keys.length + i]].j = k; });
    const say = `Time to dig! ${keys.length} treasures are buried here. Tap a square to dig. If it is empty, a number will tell you how many steps away the closest treasure is. Steps go up, down, left or right.`;
    const root = G().screen(`<div class="hunt"><div class="stage dig-stage"><svg class="scene" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice">${ART.scene(h.bg, 1000, 700, h.id)}</svg>
      <div class="grid" style="--c:${cols}"><span></span>${Array.from({ length: cols }, (_, i) => `<b>${i + 1}</b>`).join('')}${Array.from({ length: rows }, (_, r) => `<b>${ROWS[r]}</b>` + Array.from({ length: cols }, (_, c) => `<button class="sq" data-i="${r * cols + c}" aria-label="Square ${ROWS[r]}${c + 1}"></button>`).join('')).join('')}</div></div>${bottom('', `<p>⛏️ <b>Dig!</b> ${keys.length} treasures are buried here. An empty square shows <b>how many steps away</b> the closest treasure is.</p>`)}</div>`, { say, full: 1, title: h.name });
    const tip = tipper(root); let got = 0, lv = 0; const count = () => { $('#count').textContent = `Found ${got} of ${keys.length}`; }; count();
    const hidden = () => cells.map((c, i) => i).filter((i) => cells[i].k && !cells[i].open), at = (i) => [(i / cols) | 0, i % cols];
    const steps = (a, b) => { const [r, c] = at(a), [q, d] = at(b); return Math.abs(r - q) + Math.abs(c - d); };
    $$('.sq').forEach((b) => b.onclick = () => {
      const i = +b.dataset.i, c = cells[i]; if (c.open) return; c.open = 1; SND.dig(); b.classList.add('open');
      if (c.k) {
        got++; lv = 0; b.innerHTML = ART.icon(c.k); b.classList.add('win'); SND.find(); count(); tip(`You dug up ${theThing(c.k)}!`, 'yes', 1);
        $$('.sq i').forEach((x) => { const q = +x.parentNode.dataset.i, hs = hidden(); x.textContent = hs.length ? Math.min(...hs.map((z) => steps(q, z))) : ''; });
        const fin = () => { if (got === keys.length) { SND.win(); setTimeout(done, 1000); } };
        if (ART.isM(c.k) && !G().known(c.k.slice(2))) G().crystalCard(c.k.slice(2), 'You dug up a crystal!', fin); else fin();
      } else {
        const d = Math.min(...hidden().map((z) => steps(i, z)));
        if (c.j) { b.innerHTML = ART.icon(c.j); b.title = name(c.j); tip(`Ha! Just ${theThing(c.j)}. The closest treasure is ${d} ${d === 1 ? 'step' : 'steps'} away.`, '', 1); } else { b.innerHTML = `<i class="d${Math.min(d, 5)}">${d}</i>`; tip(d === 1 ? 'So close! It’s right next to this square.' : `The closest treasure is ${d} steps away.`, '', 1); }
      }
    });
    $('[data-hint]').onclick = () => { const z = hidden()[0]; if (z === undefined) return; const [r, c] = at(z);
      if (lv === 0) tip('Use the numbers! Count that many steps from the square, going up, down, left or right. The treasure is at the end of one of those paths.');
      else if (lv === 1) tip(`Psst! One treasure is somewhere in row ${ROWS[r]}.`); else { tip(`Go to row ${ROWS[r]}, then across to column ${c + 1}. That’s square ${ROWS[r]}${c + 1}!`); $(`.sq[data-i="${z}"]`).classList.add('peek'); } lv++; };
    window.__dig = cells;
  }

  /* ================= TRAIL ================= */
  const LAND = { beach: ['parrot', 'barrel', 'turtle', 'shell', 'crab', 'anchor'], desert: ['cactus', 'bone', 'lizard', 'pot', 'camel', 'snake', 'lamp'], snow: ['owl', 'bone', 'horn', 'shield', 'fish', 'goat', 'horse'], jungle: ['frog', 'flower', 'snake', 'monkey', 'pot', 'spider', 'butterfly'], mountain: ['llama', 'flower', 'goat', 'bell', 'owl', 'drum', 'butterfly'], deck: ['barrel', 'wheel', 'rope', 'crate', 'cannon', 'cat', 'bell'], cave: ['bat', 'candle', 'bone', 'spider', 'pot', 'lantern', 'mouse'] };
  function trail(h, done) {
    const cols = 7, rows = 5, xy = (i) => [i % cols, (i / cols) | 0];
    const keys = shuffle((LAND[h.bg] || LAND.desert)).slice(0, 6), spots = []; // landmarks sit on different squares
    shuffle([...Array(cols * rows).keys()]).forEach((i) => { if (spots.length < 6 && !spots.some((s) => Math.abs(xy(s)[0] - xy(i)[0]) + Math.abs(xy(s)[1] - xy(i)[1]) < 2)) spots.push(i); });
    const land = {}; spots.forEach((s, i) => { land[s] = keys[i]; });
    const free = () => shuffle([...Array(cols * rows).keys()].filter((i) => !(i in land)));
    const legs = []; let cur = spots[0];
    const walk = () => { const [x, y] = xy(cur); const to = free().filter((i) => !legs.some((l) => l.to === i)).find((i) => { const [a, b] = xy(i), d = Math.abs(a - x) + Math.abs(b - y); return d >= 2 && d <= 5; }); const [a, b] = xy(to), w = [];
      if (b !== y) w.push(`${Math.abs(b - y)} ${Math.abs(b - y) === 1 ? 'square' : 'squares'} ${b < y ? 'north' : 'south'}`); if (a !== x) w.push(`${Math.abs(a - x)} ${Math.abs(a - x) === 1 ? 'square' : 'squares'} ${a < x ? 'west' : 'east'}`);
      legs.push({ from: cur, to, t: `Walk ${w.join(' and ')}.`, h: ['Look at the compass on the map. North is up, south is down, east is right, and west is left.', `Start on the footprints. Count one square at a time: ${w.join(', then ')}.`] }); cur = to; };
    const riddle = (i) => { legs.push({ from: cur, to: spots[i], t: `Go to the place in this riddle: “${ART.OBJ[land[spots[i]]].h}”`, h: ['Read the riddle again. Which picture on the map could say that?', `It’s ${theThing(land[spots[i]])}! Can you see it on the map?`] }); cur = spots[i]; };
    walk(); riddle(1); walk(); riddle(2); walk();
    const root = G().screen(`<div class="hunt"><div class="stage trail-stage"><div class="parch"><div class="tgrid" style="--c:${cols}">${Array.from({ length: cols * rows }, (_, i) => `<button class="tq" data-i="${i}" aria-label="${land[i] ? name(land[i]) : 'empty square'}, column ${xy(i)[0] + 1}, row ${xy(i)[1] + 1}">${land[i] ? ART.icon(land[i]) : ''}</button>`).join('')}</div></div>
      <svg class="rose" viewBox="-50 -50 100 100" aria-label="Compass: north is up"><circle r="34" fill="#fff7df" stroke="#7c4a26" stroke-width="3"/><path d="M0,-28 L6,0 L0,28 L-6,0 Z" fill="#7c4a26"/><path d="M0,-28 L6,0 H-6 Z" fill="#d8392c"/><path d="M-28,0 L0,-5 L28,0 L0,5 Z" fill="#b88a55"/><text y="-38">N</text><text x="42" y="5">E</text><text y="48">S</text><text x="-42" y="5">W</text></svg></div>${bottom('', '<p id="leg"></p>')}</div>`, { say: '', full: 1, title: h.name });
    const tip = tipper(root); let n = 0, lv = 0;
    const me = document.createElement('span'); me.className = 'feet'; me.textContent = '👣';
    function show() { const L = legs[n]; $(`.tq[data-i="${L.from}"]`).appendChild(me); const t = (n === 0 ? `Start at the ${lower(name(land[L.from]))}, where the footprints are. ` : '') + L.t; $('#leg').innerHTML = `<b>Clue ${n + 1} of ${legs.length}:</b> ${t}`; $('#count').textContent = `Clue ${n + 1} of ${legs.length}`; G().say(`Clue ${n + 1}. ${t}`); }
    show(); window.__trail = legs;
    $$('.tq').forEach((b) => b.onclick = () => {
      const i = +b.dataset.i, L = legs[n]; if (!L) return;
      if (i !== L.to) { SND.tap(); b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 500); tip('Not there! Start from the footprints 👣 and try that clue again.', 'warn', 1); return; }
      $$('.tq').forEach((q) => q.classList.remove('peek')); b.classList.add('been'); SND.find(); n++; lv = 0;
      if (n === legs.length) { b.innerHTML = '<span class="xmark">✖</span>'; tip('X marks the spot! You followed every clue.', 'yes'); SND.win(); setTimeout(done, 1500); } else { tip(`Yes! On to clue ${n + 1}.`, 'yes', 1); show(); }
    });
    $('[data-hint]').onclick = () => { const L = legs[n]; if (!L) return; if (lv < 2) tip(L.h[lv]); else { tip('It’s the square with the golden glow!'); $(`.tq[data-i="${L.to}"]`).classList.add('peek'); } lv++; };
  }

  /* ================= GOLD PANNING ================= */
  function pan(h, done) {
    const say = 'Scoop up some river sand! Swirl the pan by dragging in circles, or tap the Swirl button. The water washes the light sand away, and heavy gold stays behind. Then tap only the real gold. Watch out for fool’s gold! Real gold is smooth and lumpy. Fool’s gold is shiny cubes with sharp corners.';
    const bits = shuffle([...Array(5).fill('nugget'), ...Array(4).fill('m.pyrite'), ...Array(5).fill('peb')]);
    const pos = bits.map((k, i) => { const a = i * 2.4, r = 48 + 34 * Math.sqrt(i) ; return { k, x: Math.cos(a) * r, y: Math.sin(a) * r * .8, r: rnd(360), s: k === 'nugget' ? .42 + Math.random() * .16 : .46 }; });
    const root = G().screen(`<div class="hunt"><div class="stage pan-stage"><svg class="scene" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice">${ART.scene(h.bg, 1000, 700, h.id)}</svg>
      <svg class="pan" viewBox="-250 -220 500 440"><ellipse rx="240" ry="205" fill="#2c333f"/><ellipse rx="225" ry="190" fill="#7d8490"/><ellipse rx="205" ry="170" fill="#5d9fb0"/><g id="bits">${pos.map((b, i) => (b.k === 'peb' ? `<ellipse class="bit" data-i="${i}" cx="${b.x}" cy="${b.y}" rx="17" ry="12" fill="${['#8d8a84', '#a3937c', '#6e7480'][i % 3]}" stroke="#2b1a0e"/>` : `<g class="bit" data-i="${i}"><circle cx="${b.x}" cy="${b.y}" r="26" fill="transparent"/><g transform="translate(${b.x},${b.y}) rotate(${b.k === 'nugget' ? b.r : 0}) scale(${b.s})">${ART.wrap(b.k)}</g></g>`)).join('')}</g><g id="sand">${Array.from({ length: 150 }, (_, i) => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()); return `<ellipse cx="${(Math.cos(a) * r * 190).toFixed(0)}" cy="${(Math.sin(a) * r * 155).toFixed(0)}" rx="${24 + rnd(16)}" ry="${16 + rnd(12)}" fill="${['#b3925a', '#9c7c48', '#c7a970', '#8a6c3e'][i % 4]}"/>`; }).join('')}</g><ellipse rx="205" ry="170" fill="none" stroke="#cfe9ee" stroke-width="3" opacity=".6"/></svg></div>${bottom('', '<p>🥘 <b>Swirl the pan</b> to wash the sand away. Then tap <b>only the real gold</b>. Real gold is smooth and lumpy. Fool’s gold is shiny cubes!</p>').replace('data-hint>', 'data-swirl>🌊 Swirl</button><button class="btn ghost" data-hint>')}</div>`, { say, full: 1, title: h.name });
    const tip = tipper(root), sand = $$('#sand ellipse'); let gone = 0, got = 0, turn = 0, last = null; const svg = $('.pan');
    const count = () => { $('#count').textContent = `Gold: ${got} of 5`; }; count();
    function swirl(n) { if (gone >= sand.length) return; for (let i = 0; i < n && gone < sand.length; i++) sand[gone++].classList.add('off'); turn += n * 2; svg.style.transform = `rotate(${Math.sin(turn / 9) * 5}deg)`; if (gone >= sand.length) { svg.style.transform = ''; tip('The sand is gone! Now tap the real gold.', 'yes'); } }
    svg.addEventListener('pointerdown', (e) => { last = [e.clientX, e.clientY]; }); window.addEventListener('pointerup', () => { last = null; });
    svg.addEventListener('pointermove', (e) => { if (!last) return; const d = Math.hypot(e.clientX - last[0], e.clientY - last[1]); if (d > 24) { last = [e.clientX, e.clientY]; swirl(3); } });
    $('[data-swirl]').onclick = () => { SND.tap(); swirl(38); };
    $$('.bit').forEach((b) => b.addEventListener('click', () => {
      if (gone < sand.length * .6) { tip('Keep swirling! There’s still lots of sand.', '', 1); return; }
      const t = pos[+b.dataset.i]; if (t.got) return;
      if (t.k === 'nugget') { t.got = 1; got++; b.classList.add('got'); SND.find(); count(); tip('Real gold! It’s heavy, smooth, and stays yellow.', 'yes', 1); if (got === 5) { SND.win(); setTimeout(done, 1000); } } else if (t.k === 'peb') { SND.tap(); tip('That’s just a pebble.', '', 1); } else { SND.oops(); tip('Fooled you! That’s pyrite, or fool’s gold. See the sharp, square corners?', 'warn', 1); b.classList.add('fool'); }
    }));
    let lv = 0; $('[data-hint]').onclick = () => { if (gone < sand.length) tip('Drag in circles on the pan, or tap Swirl. Gold is heavy, so it stays at the bottom while the sand washes out.'); else if (lv++ < 1) tip('Skip anything with square corners. Look for soft, round, lumpy yellow shapes.'); else { const i = pos.findIndex((q) => q.k === 'nugget' && !q.got); if (i >= 0) { $(`.bit[data-i="${i}"]`).classList.add('peek'); tip('That one is glowing. It’s gold!'); } } };
  }

  /* ================= GEODES ================= */
  function geode(h, done) {
    const ks = shuffle(h.native).slice(0, 3), say = 'These bumpy rocks look boring. But they might be geodes! Put on your safety goggles, then tap each rock three times with your hammer to crack it open.';
    const rock = '<path d="M-42,8 Q-46,-24 -18,-36 Q12,-46 34,-26 Q48,-6 38,20 Q22,42 -10,40 Q-38,34 -42,8 Z" fill="url(#g-stone)"/>';
    const root = G().screen(`<div class="hunt"><div class="stage dig-stage"><svg class="scene" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice">${ART.scene(h.bg, 1000, 700, h.id)}</svg><div class="geodes">${ks.map((k, i) => `<button class="geo" data-i="${i}" aria-label="Rock ${i + 1}"><svg viewBox="-55 -55 110 110" stroke="#2b1a0e" stroke-width="2">${rock}<g class="cracks" fill="none" stroke-width="3"><path d="M-6,-40 L2,-18 L-10,-4"/><path d="M-10,-4 L8,12 L0,40"/></g></svg></button>`).join('')}</div></div>${bottom('', '<p>🔨 <b>Crack the geodes!</b> Tap each rock three times to see what’s hiding inside.</p>')}</div>`, { say, full: 1, title: h.name });
    const tip = tipper(root); let open = 0; const n = [0, 0, 0]; $('#count').textContent = 'Opened 0 of 3';
    $$('.geo').forEach((b) => b.onclick = () => { const i = +b.dataset.i; if (n[i] > 2) return; n[i]++; SND.dig(); b.dataset.n = n[i]; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
      if (n[i] === 3) { open++; $('svg', b).innerHTML = `${rock}<path d="M-32,6 Q-34,-18 -14,-27 Q10,-34 26,-18 Q36,-4 28,15 Q16,32 -8,30 Q-28,26 -32,6 Z" fill="#fff7e6"/><g transform="scale(.56)">${ART.wrap('m.' + ks[i])}</g>`; SND.find(); $('#count').textContent = `Opened ${open} of 3`; G().crystalCard(ks[i], 'Look what was inside!', () => { if (open === 3) { SND.win(); setTimeout(done, 700); } }); } else tip(['Tap! A little crack.', 'Tap, tap! It’s almost open.'][n[i] - 1], '', 1); });
    $('[data-hint]').onclick = () => tip('Geologists tap gently, over and over. Pick one rock and keep tapping until it opens!');
  }

  /* ================= CRYSTAL LAB ================= */
  function lab(h, done) {
    const qs = shuffle(h.native).slice(0, 3), all = Object.keys(MINERALS); let q = 0;
    const hide = (k) => { let t = MINERALS[k].i; const n = MINERALS[k].n.replace(/ \(.*/, ''); [n, n.split(' ').pop(), n.split(' ')[0]].forEach((w) => { if (w.length > 3) t = t.replace(new RegExp('\\b' + w + '\\b', 'gi'), 'this one'); }); return t.charAt(0).toUpperCase() + t.slice(1); };
    (function ask() {
      const k = qs[q], opts = shuffle([k, ...shuffle([...h.native.filter((x) => x !== k), ...shuffle(all.filter((x) => !h.native.includes(x) && MINERALS[x].s !== MINERALS[k].s)).slice(0, 2)]).slice(0, 3)]), M = MINERALS[k], clue = hide(k);
      const say = `Crystal lab, question ${q + 1} of 3. Which one is it? ${clue} Its hardness is ${M.h} out of 10.`;
      const root = G().screen(`<div class="card wide"><h2>🔬 Crystal Lab</h2><p class="sub">Clue ${q + 1} of 3. Scientists tell crystals apart by looking closely. <b>Which one is it?</b></p><div class="clue"><p>“${clue}”</p>${G().hardness(M.h)}</div><div class="lab">${opts.map((o) => `<button data-k="${o}">${ART.icon('m.' + o)}<b>${MINERALS[o].n}</b></button>`).join('')}</div><div class="tip" aria-live="polite"><button class="mini-say" aria-label="Read this">🔊</button><p></p></div><div class="btns"><button class="btn ghost" data-hint>💡 Hint</button></div></div>`, { say, title: h.name });
      const tip = tipper(root); let lv = 0;
      $$('.lab button').forEach((b) => b.onclick = () => { if (b.dataset.k === k) { SND.right(); b.classList.add('yes'); $$('.lab button').forEach((x) => { x.disabled = 1; }); tip(`Yes! It’s ${lower(M.n)}. ${M.w}`, 'yes'); $('.btns').innerHTML = `<button class="btn go" id="nx">${q < 2 ? 'Next clue' : 'All done!'} →</button>`; $('#nx').onclick = () => { q++; q < 3 ? ask() : done(); }; } else { SND.oops(); b.classList.add('no'); tip(`That’s ${lower(MINERALS[b.dataset.k].n)}. ${MINERALS[b.dataset.k].i}`, 'warn'); } });
      $('[data-hint]').onclick = () => { if (lv++ === 0) tip(`Its color is a big clue. ${M.w.split('. ')[0]}.`.replace(new RegExp(M.n.split(' ')[0], 'gi'), 'This one')); else { const wrong = $$('.lab button').find((b) => b.dataset.k !== k && !b.classList.contains('no')); if (wrong) { wrong.classList.add('no'); tip(`It is not ${lower(MINERALS[wrong.dataset.k].n)}. Try one of the others!`); } } };
    })();
  }
  window.HUNT = { spy, dig, trail, pan, geode, lab, shuffle, rnd, pick };
})();
