/* Treasure Hunt: screens, money, and the order things happen in. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { rnd, pick, shuffle } = HUNT, M = MATH;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'lymanTH_save';
  const fresh = { type: 'history', math: 'compare', size: 'easy', auto: false, sound: true, wallets: {}, done: {}, crystals: {}, bank: {}, trip: null, plays: 0, started: false };
  let S = fresh; try { S = Object.assign({}, fresh, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* no saved game */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } };
  const ALL = [...HUNTS, ...CRYSTAL_HUNTS], byId = (id) => ALL.find((h) => h.id === id);
  const START = { easy: 40, big: 700, real: 8000, boss: 900 };
  const MATHS = {
    compare: { sym: '&gt; = &lt;', n: 'Compare', d: 'Do we have enough money to go?' },
    add: { sym: '+ −', n: 'Add and Subtract', d: 'Add up the trip costs. Add up the treasure.' },
    mult: { sym: '×', n: 'Multiply', d: 'Add up the trip, then multiply to see what we earned.' },
    boss: { sym: '%', n: 'Business Boss', d: 'Hire workers, pay them, and find your profit margin.' }
  };
  const size = () => (S.math === 'boss' ? 'boss' : S.size), wkey = () => S.math + '-' + size();
  const money = () => { const k = wkey(); if (S.wallets[k] === undefined) S.wallets[k] = START[size()]; return S.wallets[k]; };
  const D = (n) => '$' + Number(n).toLocaleString('en-US');
  const drawMoney = () => { $('#bMoney b').textContent = D(money()); };
  const setMoney = (n) => { S.wallets[wkey()] = Math.max(0, Math.round(n)); save(); drawMoney(); };
  // if the game was closed in the middle of a trip, the trip money comes back
  function refund() { if (S.trip) { S.wallets[S.trip.k] = (S.wallets[S.trip.k] || 0) + S.trip.cost; S.trip = null; save(); } }
  refund(); SND.enable(S.sound);

  /* ---------- screen + speaker ---------- */
  let sayNow = '', backFn = null, screenId = 0;
  const textOf = (el) => { const c = el.cloneNode(true); c.querySelectorAll('.hw').forEach((x) => x.replaceWith(x.textContent)); c.querySelectorAll('.pron,.say,svg,.tiles,[hidden],.credit,.cap a').forEach((x) => x.remove()); c.querySelectorAll('p,li,h1,h2,h3,button,div,small,td,b').forEach((x) => x.append('. ')); return c.textContent.replace(/(\s*\.\s*){2,}/g, '. ').replace(/([!?:,])\s*\./g, '$1'); };
  function say(t) { sayNow = t; if (S.auto) SND.speak(t); }
  function screen(html, o = {}) {
    SND.stop(); screenId++; closeModal(true);
    const a = $('#app'); a.className = o.full ? 'full' : ''; a.innerHTML = html; a.scrollTop = 0;
    $('#bTitle').textContent = o.title || 'Treasure Hunt'; backFn = o.back === undefined ? leaveTrip : o.back; $('#bBack').hidden = !backFn; document.body.classList.toggle('start', !backFn); drawMoney();
    sayNow = ''; if (o.say !== '') say(o.say || textOf(a));
    return a;
  }
  $('#bSay').onclick = () => { if (SND.speaking()) { SND.stop(); return; } const m = $('#modal'); SND.speak(!m.hidden ? (m.dataset.say || textOf($('#card'))) : sayNow || textOf($('#app'))); };
  SND.onState((on) => { if (!on) { $$('.say.on').forEach((b) => b.classList.remove('on')); sayOn = null; } $('#bSay').classList.toggle('on', on); $('#bSay').innerHTML = on ? '⏹ <span>Stop</span>' : '🔊 <span>Read to me</span>'; $('#bSay').setAttribute('aria-label', on ? 'Stop reading' : 'Read this page to me'); });
  // our logo goes to the Lyman Learning home page. In the middle of a trip it checks first
  $('#bHome').onclick = (e) => {
    const url = e.currentTarget.href;
    if (!navigator.onLine) { e.preventDefault(); modal('<h2>No internet right now</h2><p>The Lyman Learning home page needs the internet, but you can keep playing here!</p><div class="btns"><button class="btn go" data-x>Keep playing</button></div>'); return; }
    if (!S.trip) return;
    e.preventDefault();
    modal('<h2>Leave the game?</h2><p>This goes to the Lyman Learning home page. Our hunt will end, but don’t worry, you get your trip money back.</p><div class="btns"><button class="btn go" data-x>Keep hunting</button><button class="btn ghost" id="goSite">Go to the home page</button></div>');
    $('#goSite').onclick = () => { refund(); location.href = url; };
  };
  $('#bBack').onclick = () => { SND.click(); backFn && backFn(); };
  function leaveTrip() {
    modal(`<h2>Go back to the map?</h2><p>We will head home early. ${S.trip ? 'Don’t worry, you get your trip money back.' : ''}</p><div class="btns"><button class="btn go" data-x>Keep hunting</button><button class="btn ghost" id="goHome">Go to the map</button></div>`);
    $('#goHome').onclick = () => { refund(); closeModal(true); mapScreen(); };
  }
  /* ---------- pop-up ---------- */
  let onClose = null;
  function modal(html, cb, sayText) {
    $('#card').innerHTML = `<div class="btns" style="justify-content:flex-end;margin:-6px -6px 0 0"><button class="mini-say" id="mSay" aria-label="Read this to me">🔊</button></div>` + html;
    $('#modal').hidden = false; $('#modal').dataset.say = sayText || ''; onClose = cb || null; $('#card').scrollTop = 0;
    $('#mSay').onclick = () => SND.speak(sayText || textOf($('#card')));
    $$('[data-x]', $('#card')).forEach((b) => b.onclick = () => closeModal()); if (S.auto) SND.speak(sayText || textOf($('#card')));
    const f = $('#card .btn'); f && f.focus({ preventScroll: true });
  }
  function closeModal(quiet) { if ($('#modal').hidden) return; $('#modal').hidden = true; SND.stop(); const f = onClose; onClose = null; if (f && !quiet) f(); }
  $('#modal').onclick = (e) => { if (e.target.id === 'modal') closeModal(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  /* ---------- photos ---------- */
  const photo = (k) => (window.PHOTOS || {})[k];
  const credit = (p) => `<span class="credit">Photo: ${esc(p.by)} (${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.lic)}</a>` : esc(p.lic)})</span>`;
  const figure = (k, h, yr) => { const p = photo(k); return p ? `<div class="pic"><img src="${p.f}" alt="${esc(p.cap)}">${yr ? `<span class="yr">${yr}</span>` : ''}<div class="cap">📷 ${esc(p.cap)} ${credit(p)}</div></div>` : `<div class="pic"><svg viewBox="0 0 1000 520" preserveAspectRatio="xMidYMin slice">${ART.scene(h.bg, 1000, 620, h.id)}</svg>${yr ? `<span class="yr">${yr}</span>` : ''}</div>`; };
  const hardness = (n) => `<div class="hard">Hardness: ${Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.round(n) ? 'f' : ''}"></i>`).join('')} ${n} out of 10</div>`;
  function crystalCard(k, title, cb) {
    const m = MINERALS[k], p = photo('m-' + k), was = S.crystals[k]; S.crystals[k] = 1; save();
    modal(`<div class="min-top">${ART.icon('m.' + k)}<div><p class="sub" style="margin:0">${title}</p><h2>${m.n}</h2>${was ? '' : '<b>✨ New in your Treasure Log!</b>'}</div></div>
      ${p ? `<img class="m-photo" src="${p.f}" alt="Real photo of ${esc(m.n)}"><p class="credit">📷 A real one! ${esc(p.cap)} ${credit(p)}</p>` : ''}
      <div class="facts"><div><b>What is it?</b>${m.w}</div><div><b>🔎 How to spot it</b>${m.i}${hardness(m.h)}</div><div><b>🛠️ What it’s used for</b>${m.u}</div></div>
      <div class="btns"><button class="btn go" data-x>Got it!</button></div>`, cb, `${title} ${m.n}. What is it? ${m.w} How to spot it: ${m.i} What it’s used for: ${m.u}`);
  }
  // a speaker that reads one part of the page. Tap it again to stop
  const sayBtn = (label, text, cls = '') => `<button class="say ${cls}" data-say="${esc(text)}" aria-label="${esc(label)}">🔊${cls === 'tiny' ? '' : ` <span>${label}</span>`}</button>`;
  let sayOn = null;
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.say'); if (!b) return; e.stopPropagation(); e.preventDefault(); if (sayOn === b && SND.speaking()) { SND.stop(); return; } SND.speak(b.dataset.say); sayOn = b; b.classList.add('on'); }, true);
  window.GAME = { sayBtn, plays: (id) => S.done[id] || 0, screen, say, auto: () => S.auto, crystalCard, known: (k) => !!S.crystals[k], hardness };

  /* ================= TITLE ================= */
  function title() {
    refund();
    const t = (id, x, y, s, r = 0) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})">${ART.wrap(id)}</g>`;
    const opt = (g, v, pic, n, d) => `<button class="opt-b${S[g] === v ? ' on' : ''}" data-g="${g}" data-v="${v}" aria-pressed="${S[g] === v}">${pic}<b>${n}</b><span>${d}</span></button>`;
    screen(`<div class="hero"><svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice">${ART.scene('beach', 1200, 420, 'title')}${t('barrel', 330, 330, 1)}${t('chest', 600, 318, 1.7)}${t('parrot', 712, 252, .72)}${t('coin', 505, 378, .6, -10)}${t('coin', 545, 392, .55, 14)}${t('emerald', 690, 385, .55, 10)}${t('m.amethyst', 830, 350, 1)}${t('map', 430, 372, .8, -8)}${t('crab', 925, 385, .6)}${t('scarab', 250, 385, .6, 20)}${t('spyglass', 770, 396, .6)}</svg>
      <div class="hero-in"><h1>Treasure Hunt</h1></div></div>
      <div class="wrap">
      <p class="center" style="font-size:20px;font-weight:700;max-width:640px;margin:0 auto">Travel the world, solve I Spy rhymes, and find real treasures from history. Use math to pay for the trip!</p>
      <div class="btns"><button class="btn go" data-go style="font-size:24px;padding:14px 40px">${S.started ? '▶ Keep hunting' : '▶ Start hunting'}</button><button class="btn gold" id="book">📖 Treasure Log</button></div>
      <h2 class="pick">1. What do you want to find?</h2>
      <div class="opts">${opt('type', 'history', ART.icon('chest'), 'Historical Treasure', 'Pirates, shipwrecks, lost cities, and gold rushes. ' + HUNTS.length + ' hunts.')}${opt('type', 'crystals', ART.icon('m.amethyst'), 'Crystals', 'Find gems where they really grow, and learn to tell them apart. ' + CRYSTAL_HUNTS.length + ' hunts.')}</div>
      <h2 class="pick">2. Pick your math</h2>
      <div class="opts">${Object.entries(MATHS).map(([k, m]) => opt('math', k, `<span class="sym">${m.sym}</span>`, m.n, m.d)).join('')}</div>
      <div class="two" id="sizeRow" ${S.math === 'boss' ? 'hidden' : ''}><b>Numbers in the math</b><div class="seg"><button data-size="easy" class="${S.size === 'easy' ? 'on' : ''}">1–2 digit numbers</button><button data-size="big" class="${S.size === 'big' ? 'on' : ''}">3-digit numbers</button><button data-size="real" class="${S.size === 'real' ? 'on' : ''}">Realistic costs (3+ digits)</button></div></div>
      <p class="sub" style="margin:10px 0 0">Each kind of math has its own piggy bank, so you can switch any time and never lose your money.</p>
      <h2 class="pick">3. Reading and sound</h2>
      <div class="two"><b>Read every page out loud?</b><div class="seg"><button data-auto="1" class="${S.auto ? 'on' : ''}">Yes, read to me</button><button data-auto="0" class="${S.auto ? '' : 'on'}">Only when I tap 🔊</button></div></div>
      <div class="two"><b>Sound effects</b><div class="seg"><button data-snd="1" class="${S.sound ? 'on' : ''}">On</button><button data-snd="0" class="${S.sound ? '' : 'on'}">Off</button></div></div>
      <div class="btns" style="margin-top:26px"><button class="btn go" data-go style="font-size:22px">${S.started ? '▶ Keep hunting' : '▶ Start hunting'}</button></div>
      <div class="foot"><p>These games are free, with no ads. Your support helps us make more!</p><button class="linkb" id="sup">💛 Support us</button><button class="linkb" id="req">💡 Request a game</button><button class="linkb" id="cred">📷 Photo credits</button><button class="linkb" id="reset">Start over</button><p id="off"></p>Created by <a href="${esc(LYMAN_CONFIG.companyUrl)}" target="_blank" rel="noopener">The Lyman Effect, LLC</a></div></div>`,
    { back: null, title: ' ', say: `Welcome to Treasure Hunt! First, pick what you want to find: historical treasure, or crystals. Next, pick your math: compare, add and subtract, multiply, or business boss. Then tap the green Start button.` });
    const keep = (f) => { const y = $('#app').scrollTop; SND.click(); f(); save(); const auto = S.auto; S.auto = false; title(); S.auto = auto; $('#app').scrollTop = y; };
    $$('[data-g]').forEach((b) => b.onclick = () => keep(() => { S[b.dataset.g] = b.dataset.v; }));
    $$('[data-size]').forEach((b) => b.onclick = () => keep(() => { S.size = b.dataset.size; }));
    $$('[data-auto]').forEach((b) => b.onclick = () => { keep(() => { S.auto = b.dataset.auto === '1'; }); if (S.auto) SND.speak('Okay! I will read every page to you.'); });
    $$('[data-snd]').forEach((b) => b.onclick = () => keep(() => { S.sound = b.dataset.snd === '1'; SND.enable(S.sound); }));
    $$('[data-go]').forEach((b) => b.onclick = () => { SND.click(); S.started = true; save(); mapScreen(); });
    $('#book').onclick = () => book(title); $('#sup').onclick = support; $('#req').onclick = request; $('#cred').onclick = credits;
    $('#reset').onclick = () => { modal('<h2>Start over?</h2><p>This erases your money, finished hunts, and crystals. You cannot undo it.</p><div class="btns"><button class="btn go" data-x>Keep my game</button><button class="btn ghost" id="wipe">Erase it all</button></div>'); $('#wipe').onclick = () => { S = JSON.parse(JSON.stringify(fresh)); save(); closeModal(true); title(); }; };
    offline();
  }

  /* ================= COSTS ================= */
  const HOME = [-74, 40.7];
  const hash = (s) => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
  const dist = (h) => d3.geoDistance(HOME, h.ll);
  const cost = (h) => { const n = hash(h.id + (S.done[h.id] || 0)), d = dist(h); return size() === 'easy' ? 9 + Math.round(d * 11) + n % 7 : size() === 'real' ? 850 + Math.round(d * 1900) + n % 400 : 330 + Math.round(d * 90) + n % 67; };
  const tier = (h) => { const d = dist(h); return d < .6 ? 1 : d < 1.6 ? 2 : 3; };
  const tag = (h) => { if (S.math === 'compare') return D(cost(h)); if (S.math === 'boss') return ['', '$', '$$', '$$$'][tier(h)]; const c = cost(h); return 'about ' + D(size() === 'easy' ? Math.max(10, Math.round(c / 10) * 10) : size() === 'real' ? Math.round(c / 500) * 500 || 500 : Math.round(c / 50) * 50); };
  const face = (h) => (h.native ? 'm.' + h.native[0] : (h.verse.match(/\{([\w.]+)/) || [])[1]);

  /* ================= MAP ================= */
  let world = null;
  function mapScreen() {
    refund(); const list = S.type === 'crystals' ? CRYSTAL_HUNTS : HUNTS;
    const intro = S.type === 'crystals' ? 'Where should we look for crystals?' : 'Where should we hunt for treasure?';
    screen(`<div class="mapbox"><svg id="wm" role="img" aria-label="World map with places to hunt"></svg><div class="mzoom"><button id="zi" aria-label="Zoom in">+</button><button id="zo" aria-label="Zoom out">−</button></div></div>
      <div class="wrap" style="padding-top:14px"><h2>${intro}</h2><p class="sub">Tap a picture on the map, or pick from the list. ${S.math === 'boss' ? 'More $ signs means a bigger, more expensive trip.' : 'The tag shows what it costs to get there.'}</p>
      <div class="two" style="margin:0 0 14px"><div class="seg"><button data-type="history" class="${S.type === 'history' ? 'on' : ''}">🏴‍☠️ History</button><button data-type="crystals" class="${S.type === 'crystals' ? 'on' : ''}">💎 Crystals</button></div><button class="btn ghost" id="job">🏛️ Earn money</button><button class="btn ghost" id="bk">📖 Treasure Log</button></div>
      <div class="places">${list.map((h) => `<div class="place-w"><button class="place${S.done[h.id] ? ' done' : ''}" data-h="${h.id}">${ART.icon(face(h))}<div><b>${h.name}${S.done[h.id] ? ' ✓' : ''}</b><small>${h.place}${h.year ? ', ' + h.year : ''}${h.lost ? '<br>❓ Still missing today' : ''}</small></div><span class="tag">${tag(h)}</span></button>${sayBtn('Read this name', `${h.name}. ${h.place}.`, 'tiny')}</div>`).join('')}</div></div>`,
    { back: title, title: MATHS[S.math].n, say: `${intro} Tap a picture on the map, or scroll down and pick from the list. We have ${D(money())}. If you need more money, tap Earn money.` });
    $$('[data-h]').forEach((b) => b.onclick = () => { SND.click(); place(byId(b.dataset.h)); });
    $$('[data-type]').forEach((b) => b.onclick = () => { S.type = b.dataset.type; save(); SND.click(); mapScreen(); });
    $('#job').onclick = job; $('#bk').onclick = () => book(mapScreen);
    drawMap(list); saveUp();
  }
  // keeps the math at the size that was picked: when our money gets too big for it, some goes into savings
  function saveUp() {
    const R = { easy: [65, 45, 10], big: [780, 650, 50], real: [60000, 20000, 1000], boss: [60000, 20000, 1000] }[size()], w = money(); if (w <= R[0]) return;
    const put = Math.floor((w - R[1]) / R[2]) * R[2], k = wkey(); S.bank[k] = (S.bank[k] || 0) + put; setMoney(w - put);
    modal(`<h2>🏦 Time to save!</h2><p>We have lots of money now. Smart explorers save some, so we put <b>${D(put)}</b> in our savings bank.</p><p>We still have <b>${D(money())}</b> for trips. Our savings: <b>${D(S.bank[k])}</b>!</p><div class="btns"><button class="btn go" data-x>Great!</button></div>`);
  }
  function drawMap(list) {
    world = world || topojson.feature(GEO_WORLD, GEO_WORLD.objects.countries).features.filter((f) => f.id !== 'AQ');
    const svg = d3.select('#wm'), box = $('.mapbox'), W = box.clientWidth, H = box.clientHeight; svg.attr('viewBox', `0 0 ${W} ${H}`);
    const proj = d3.geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], { type: 'FeatureCollection', features: world }), path = d3.geoPath(proj), g = svg.append('g');
    const has = new Set(list.map((h) => h.cc)), R = W < 600 ? 13 : 18;
    g.selectAll('path').data(world).join('path').attr('d', path).attr('class', (f) => 'land' + (has.has(f.id) ? ' has' : '')).attr('vector-effect', 'non-scaling-stroke')
      .on('click', (e, f) => { const hs = list.filter((h) => h.cc === f.id); if (hs.length === 1) place(hs[0]); else if (hs.length) choose(f, hs); });
    const nodes = list.map((h) => { const [x, y] = proj(h.ll); return { h, x, y, ax: x, ay: y }; });
    const sim = d3.forceSimulation(nodes).force('x', d3.forceX((d) => d.ax).strength(.3)).force('y', d3.forceY((d) => d.ay).strength(.3)).force('c', d3.forceCollide(R + 2).iterations(3)).stop(); for (let i = 0; i < 160; i++) sim.tick();
    nodes.forEach((d) => { d.x = Math.max(R + 2, Math.min(W - R - 2, d.x)); d.y = Math.max(R + 2, Math.min(H - R - 14, d.y)); });
    const lines = g.append('g').selectAll('line').data(nodes).join('line').attr('stroke', '#0e4a5a').attr('stroke-width', 1.5).attr('vector-effect', 'non-scaling-stroke');
    const pin = g.append('g').selectAll('g').data(nodes).join('g').attr('class', (d) => 'mpin' + (S.done[d.h.id] ? ' done' : '')).attr('tabindex', 0).attr('role', 'button').attr('aria-label', (d) => `${d.h.name}, ${d.h.place}`)
      .html((d) => `<circle class="disc" r="${R}"/><g transform="scale(${R / 62})">${ART.wrap(face(d.h))}</g><text y="${R + 13}"></text>`).on('click', (e, d) => { e.stopPropagation(); place(d.h); }).on('keydown', (e, d) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place(d.h); } });
    let last = 0;
    const put = (k) => { const at = (d) => [d.ax + (d.x - d.ax) / (k * Math.sqrt(k)), d.ay + (d.y - d.ay) / (k * Math.sqrt(k))]; pin.attr('transform', (d) => `translate(${at(d)}) scale(${1 / k})`); lines.attr('x1', (d) => d.ax).attr('y1', (d) => d.ay).attr('x2', (d) => at(d)[0]).attr('y2', (d) => at(d)[1]); const lv = k > 2.2 ? 1 : 0; if (lv !== last) { last = lv; pin.select('text').text((d) => (lv ? tag(d.h) : '')); } };
    put(1);
    const zoom = d3.zoom().scaleExtent([1, 9]).translateExtent([[0, 0], [W, H]]).on('zoom', (e) => { g.attr('transform', e.transform); put(e.transform.k); });
    svg.call(zoom); $('#zi').onclick = () => svg.transition().duration(250).call(zoom.scaleBy, 1.8); $('#zo').onclick = () => svg.transition().duration(250).call(zoom.scaleBy, 1 / 1.8);
  }
  function choose(f, hs) {
    modal(`<h2>${esc((WORLD_META[f.id] || {}).name || f.properties.n)}</h2><p>There is more than one hunt here. Pick one!</p><div class="places">${hs.map((h) => `<button class="place" data-c="${h.id}">${ART.icon(face(h))}<div><b>${h.name}</b><small>${h.place}</small></div><span class="tag">${tag(h)}</span></button>`).join('')}</div>`);
    $$('[data-c]').forEach((b) => b.onclick = () => { closeModal(true); place(byId(b.dataset.c)); });
  }
  const flag = (h) => (h.cc ? `<img src="flags/${h.cc.toLowerCase()}.svg" alt="">` : '🗺️');
  const cont = (h) => { const m = WORLD_META[h.cc]; return m ? (m.region === 'Americas' ? (/South/.test(m.sub) ? 'South America' : 'North America') : m.region) : 'Asia'; };
  const where = (h) => `<div class="where">${flag(h)}<span>${h.place}. Continent: ${h.id.startsWith('c-urals') ? 'Europe and Asia' : h.cc === 'TR' ? 'Asia' : cont(h)}</span></div>`;

  /* ================= BEFORE THE TRIP ================= */
  function place(h) {
    const c = cost(h), w = money();
    if (S.math === 'compare') return compareTrip(h, c, w);
    if (S.math === 'boss') return bossPlan(h);
    addTrip(h, c, w);
  }
  const head = (h) => `<h2>${h.name}</h2>${where(h)}`;
  function problem(inner, spec, o, done) { // a page with one math problem
    const a = screen(`<div class="card"><div>${inner}</div><div id="mp"></div><div id="after"></div></div>`, o);
    const p = M.mount($('#mp'), spec, () => { const n = done($('#after')); if (n !== false) { const e = $('#after'); e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (S.auto) SND.speak(textOf(e)); } });
    window.__pad = p; return a;
  }
  const next = (el, html, label, fn) => { el.innerHTML = `<div class="tip on yes"><p>${html}</p></div><div class="btns"><button class="btn go" id="nx">${label}</button></div>`; const b = $('#nx', el); b.onclick = () => { SND.click(); fn(); }; b.focus({ preventScroll: true }); };
  function poor(h, need, w) {
    SND.oops();
    modal(`<h2>There isn’t enough money to go there.</h2><p>The trip costs <b>${D(need)}</b> and we have <b>${D(w)}</b>. We need <b>${D(need - w)}</b> more.</p><p>That’s okay! We can pick a closer place, or earn some money first.</p><div class="btns"><button class="btn go" id="pm">Back to the map</button><button class="btn gold" id="pj">🏛️ Earn money</button></div>`, mapScreen);
    $('#pm').onclick = () => { closeModal(true); mapScreen(); }; $('#pj').onclick = () => { closeModal(true); job(); };
  }
  function yesNo(el, h, c, w, lead, go) {
    el.innerHTML = `<div class="tip on yes"><p>${lead}</p></div><p class="yesno">Can we go?</p><div class="btns"><button class="btn go" id="y">👍 Yes, let’s go!</button><button class="btn ghost" id="n">✋ No, we can’t</button></div><div id="yn"></div>`;
    $('#y').onclick = () => (w >= c ? go() : poor(h, c, w));
    $('#n').onclick = () => { if (w < c) { SND.right(); poorOK(h, c, w); } else { SND.oops(); $('#yn').innerHTML = `<div class="tip on warn"><p>Look again! We have ${D(w)}, and we only need ${D(c)}. ${w === c ? 'That is exactly enough!' : 'That is enough, with some left over.'}</p></div>`; } };
  }
  function poorOK(h, c, w) { modal(`<h2>You’re right!</h2><p>There isn’t enough money to go there. We have <b>${D(w)}</b> and the trip costs <b>${D(c)}</b>. We need <b>${D(c - w)}</b> more. Checking first was smart!</p><div class="btns"><button class="btn go" id="pm">Back to the map</button><button class="btn gold" id="pj">🏛️ Earn money</button></div>`, mapScreen); $('#pm').onclick = () => { closeModal(true); mapScreen(); }; $('#pj').onclick = () => { closeModal(true); job(); }; }
  function depart(h, c, after) { S.trip = { k: wkey(), cost: c }; setMoney(money() - c); arrive(h, after); }

  function compareTrip(h, c, w) {
    const spec = M.compareSpec(w, c);
    problem(`${head(h)}<p class="story">We have <b>${D(w)}</b>. It costs <b>${D(c)}</b> to get there. Which sign goes in the box?</p>`, spec, { back: mapScreen, title: h.name, say: `${h.name}. We have ${D(w)}. It costs ${D(c)} to get there. Which sign goes in the box? Greater than, equal to, or less than?` },
      (el) => yesNo(el, h, c, w, `Yes! ${D(w)} ${spec.word} ${D(c)}. ${spec.why}`, () => depart(h, c, () => earnCompare(h, c))));
  }
  function bills(h, c) {
    const sea = ['wreck', 'deck', 'beach'].includes(h.bg), n = hash(h.id + 'b' + S.plays), big = size() !== 'easy';
    const base = size() === 'big' ? 100 : 0, rest = c - base * 3, a = base + Math.max(1, Math.round(rest * (.36 + (n % 9) / 100))), b = base + Math.max(1, Math.round(rest * (.3 + (n % 7) / 100)));
    const L = [[sea ? '⛽ Boat fuel' : '⛽ Fuel', a], [sea ? '🧑‍✈️ Boat crew' : '🧭 Guide', b], [big ? '🥪 Food and gear' : '🥪 Food', c - a - b]]; return c < 18 ? [[L[0][0], a + b], L[2]] : L;
  }
  const billList = (b) => `<ul class="bill">${b.map(([n, v]) => `<li>${n}<b>${D(v)}</b></li>`).join('')}</ul>`;
  function addTrip(h, c, w) {
    const b = bills(h, c), spec = M.addSpec(b.map((x) => x[1]));
    problem(`${head(h)}<p class="story">We have <b>${D(w)}</b>. Here is what we must pay to get there and hunt. How much is it <b>all together?</b></p>${billList(b)}<p class="about">${spec.about}</p>`, spec,
      { back: mapScreen, title: h.name, say: `${h.name}. We have ${D(w)}. Here is what we must pay. ${b.map((x) => `${x[0]}, ${D(x[1])}`).join('. ')}. How much is it all together? Add the numbers.` },
      (el) => yesNo(el, h, c, w, `That’s right! The trip costs ${D(c)}. We have ${D(w)}.`, () => {
        const s2 = M.subSpec(w, c);
        problem(`<h2>Pay for the trip</h2><p class="story">We had <b>${D(w)}</b> and we are spending <b>${D(c)}</b>. How much money is <b>left?</b></p><p class="about">${s2.about}</p>`, s2, { back: mapScreen, title: h.name, say: `We had ${D(w)} and we are spending ${D(c)}. How much money is left? Subtract.` },
          (e2) => next(e2, `Great math! We have ${D(w - c)} left. All aboard!`, 'Let’s go! →', () => depart(h, c, () => (S.math === 'mult' ? earnMult(h, c) : earnAdd(h, c)))));
      }));
  }

  /* ================= THE HUNT ================= */
  function arrive(h, after) {
    const run = (i) => (i < h.stages.length ? HUNT[h.stages[i]](h, () => run(i + 1)) : treasure(h, after));
    screen(`<div class="card wide">${figure(h.id, h, h.year)}<h2>${h.name}</h2>${where(h)}<div class="say-row">${sayBtn('Read the story to me', h.intro)}</div><p class="story">${h.intro}</p><div class="btns"><button class="btn go" id="go">Start the hunt! →</button></div></div>`, { title: h.name, say: `${h.name}. ${h.place}. ${h.intro}` });
    $('#go').onclick = () => { SND.click(); run(0); };
  }
  function treasure(h, after) {
    const names = h.loot || h.native.slice(0, 3).map((k) => MINERALS[k].n);
    screen(`<div class="card center"><h2>We found it!</h2><div style="display:flex;justify-content:center">${ART.icon('chest').replace('class="ico', 'style="width:190px;height:190px" class="ico')}</div><p class="story">Look at everything we found: ${names.map((n) => n.toLowerCase()).join(', ')}, and more!</p><p class="win-note">${h.id === 'temple' ? 'These treasures stay in the temple. We are paid for our counting work.' : h.lost ? 'In our game, we give our finds to a museum so everyone can see them. The museum pays us a reward.' : 'We give our finds to a museum so everyone can see and learn from them. The museum pays us a reward.'}</p><div class="btns"><button class="btn go" id="go">Count our reward →</button></div></div>`, { title: h.name });
    $('#go').onclick = after;
  }
  const finish = (h, total) => { S.trip = null; S.plays++; S.done[h.id] = (S.done[h.id] || 0) + 1; setMoney(money() + total); real(h); };
  const reward = (h, c) => { return c + (size() === 'easy' ? 9 + rnd(14) : size() === 'real' ? 400 + rnd(1200) : 60 + rnd(80)); };
  const lootN = (h) => h.loot || h.native.slice(0, 3).map((k) => MINERALS[k].n.toLowerCase());
  function earnCompare(h, c) {
    const r = reward(h, c), spec = M.compareSpec(r, c); spec.labels = 1;
    problem(`<h2>Was it worth it?</h2><p class="story">The museum pays us <b>${D(r)}</b>. The trip cost <b>${D(c)}</b>. Which sign goes in the box?</p>`, spec, { title: h.name, say: `The museum pays us ${D(r)}. The trip cost ${D(c)}. Which sign goes in the box?` },
      (el) => next(el, `Yes! ${D(r)} ${spec.word} ${D(c)}, so we made ${D(r - c)} more than we spent. Now we have ${D(money() + r)}!`, 'What really happened? →', () => finish(h, r)));
    const l = $$('.cmp-n small'); l[0].textContent = 'We earned'; l[1].textContent = 'We spent';
  }
  function addTotal(h, r, lead) { // add the reward to our money
    const w = money(), s = M.addSpec([w, r]);
    problem(`<h2>Add it to our money</h2><p class="story">${lead}We have <b>${D(w)}</b> at home, and we earned <b>${D(r)}</b>. How much do we have <b>now?</b></p><p class="about">${s.about}</p>`, s, { title: h.name, say: `We have ${D(w)} at home, and we earned ${D(r)}. How much do we have now? Add.` },
      (el) => next(el, `Hooray! Now we have ${D(w + r)}.`, 'What really happened? →', () => finish(h, r)));
  }
  function earnAdd(h, c) {
    const r = reward(h, c), L = lootN(h), a = Math.round(r * (.4 + Math.random() * .12)), b = Math.round(r * (.26 + Math.random() * .1)), v = [a, b, r - a - b], s = M.addSpec(v), list = v.map((x, i) => [L[i], x]);
    problem(`<h2>Add up the reward</h2><p class="story">Here is what the museum pays us. How much did we earn <b>all together?</b></p>${billList(list)}<p class="about">${s.about}</p>`, s, { title: h.name, say: `Here is what the museum pays us. ${list.map((x) => `${x[0]}, ${D(x[1])}`).join('. ')}. How much did we earn all together?` },
      (el) => next(el, `Yes! We earned ${D(r)}.`, 'Next →', () => addTotal(h, r, '')));
  }
  const areaModel = (a, b) => (a > 9 && b > 9 ? `<p class="about">Picture it as two easier parts:</p><div class="about-model" aria-label="${b} is ${b - b % 10} plus ${b % 10}"><div style="width:${40 + (b - b % 10)}%">${a} × ${b - b % 10}</div>${b % 10 ? `<div style="width:${14 + b % 10 * 2}%">${a} × ${b % 10}</div>` : ''}</div>` : '');
  function earnMult(h, c) {
    const T = reward(h, c), L = lootN(h); let n, p;
    if (size() === 'easy') { n = Math.max(3 + rnd(6), Math.ceil(T / 12)); n = Math.min(9, n); p = Math.min(12, Math.max(2, Math.ceil(T / n))); } else if (size() === 'real') { n = 21 + rnd(28); p = Math.ceil(T / n); } else { n = 12 + rnd(17); p = Math.max(11, Math.ceil(T / n)); }
    const r = n * p, s = M.mulSpec(p, n);
    problem(`<h2>Multiply to find our reward</h2><p class="story">We found <b>${n}</b> ${L[0]}. The museum pays <b>${D(p)}</b> for each one. How much is that <b>all together?</b></p>${areaModel(p, n)}<p class="about">${s.about}</p>`, s, { title: h.name, say: `We found ${n} ${L[0]}. The museum pays ${D(p)} for each one. What is ${p} times ${n}?` },
      (el) => next(el, `Yes! ${p} × ${n} = ${r}. We earned ${D(r)}.`, 'Next →', () => addTotal(h, r, '')));
  }

  /* ================= THE REAL STORY ================= */
  function real(h) {
    const sents = h.real.match(/[^.!?]+[.!?]+["”]?\s*/g) || [h.real], third = Math.ceil(sents.length / 3), paras = [0, 1, 2].map((i) => sents.slice(i * third, (i + 1) * third).join('')).filter(Boolean);
    const lead = 'We won the pretend game! But real treasure hunting was not like that. Here is what really happened.';
    screen(`<div class="card wide"><h2>📜 The Real Story</h2>${photo(h.id + '-2') ? figure(h.id + '-2', h) : figure(h.id, h)}<p class="win-note">${lead}</p>${h.lost ? '<p class="lost">❓ In real life, this treasure still hasn’t been found.</p>' : ''}<div class="say-row">${sayBtn('Read the whole history lesson', `${lead} ${h.lost ? 'In real life, this treasure still hasn’t been found.' : ''} ${h.real}`)}</div><div class="story">${paras.map((p) => `<div class="para">${sayBtn('Read this part', p, 'tiny')}<p>${p}</p></div>`).join('')}</div>
      ${h.native || h.cr ? `<h3>Crystals that belong here</h3><div class="chips">${(h.native || [h.cr]).map((k) => `<button class="chip" data-m="${k}">${ART.icon('m.' + k)}${MINERALS[k].n}</button>`).join('')}</div>` : ''}
      <div class="btns"><button class="btn go" id="go">Back to the map →</button></div></div>`, { back: mapScreen, title: h.name, say: `The real story. ${lead} ${h.lost ? 'In real life, this treasure still hasn’t been found.' : ''} ${h.real}` });
    $('#go').onclick = mapScreen; $$('[data-m]').forEach((b) => b.onclick = () => crystalCard(b.dataset.m, h.place));
  }

  /* ================= BUSINESS BOSS ================= */
  const CREW = [2, 4, 6, 7, 8, 8]; // how much more 1, 2, 3… workers can find; each extra worker helps less and less
  const LESSONS = [
    ['Revenue is not profit', 'Revenue is all the money that comes in. Profit is what is left after you pay for everything. A business can have big revenue and still lose money!'],
    ['What a profit margin tells you', 'If your margin is 30%, you keep 30 cents of every dollar you earn. Many grocery stores keep only 2 or 3 cents! They make money by selling a LOT.'],
    ['Breaking even', 'When revenue and costs are exactly the same, you break even. You didn’t lose money, but you didn’t make any. Smart owners figure out that number before they start.'],
    ['Fixed and variable costs', 'Boat fuel costs the same no matter how many workers come. That is a fixed cost. Pay goes up with each worker. That is a variable cost.'],
    ['Diminishing returns', 'The first few workers help a lot. After that, each new worker adds less, because they get in each other’s way. More is not always better!'],
    ['Supply and demand', 'When something is rare, and many people want it, the price goes up. When Mansa Musa gave away tons of gold, gold got cheaper in Egypt!'],
    ['Put some profit back', 'Using profit to grow your business is called reinvesting. Saving some for bad days is called an emergency fund. Good owners do both.'],
    ['Risk and reward', 'Treasure hunting is very risky. Most real treasure hunters lose money. Before you risk money, ask: can I afford to lose this?'],
    ['Sell shovels', 'In the California Gold Rush, many shopkeepers got richer than miners. Samuel Brannan bought up the gold pans and sold them for far more than he paid. Sometimes helping the treasure hunters is the better business.'],
    ['Pay people fairly', 'Workers who are paid fairly and kept safe do better work and stay longer. In history, many treasure fortunes came from people who were not paid fairly, or at all. A good boss does better.']
  ];
  function bossPlan(h, msg) {
    const u = tier(h), n = hash(h.id + S.plays), days = [2, 4, 5][n % 3], wage = Math.round(100 * u / days) + (n % 7) - 3, fuel = 40 * u + n % 11, price = 25 * u;
    const plan = (w) => { const pay = wage * days * w, count = 4 * CREW[w - 1], R = count * price, unit = R / 100; let sup = 35 * u + (n >> 4) % 13; while ((pay + fuel + sup) % unit) sup++; return { w, pay, count, R, sup, total: pay + fuel + sup }; };
    const all = [1, 2, 3, 4, 5, 6].map(plan), w = money(); let pickd = 3;
    const draw = () => {
      screen(`<div class="card wide">${head(h)}<p class="story">You’re the boss! We have <b>${D(w)}</b>. Choose how many workers to hire. Each worker gets <b>${D(wage)} a day</b> for <b>${days} days</b>.</p>${msg ? `<div class="tip on warn"><p>${msg}</p></div>` : ''}
        <table class="tbl"><tr><th>Workers</th><th>${cap(lootN(h)[0])} they can find</th><th></th></tr>${all.map((p) => `<tr class="${p.w === pickd ? 'on' : ''}"><td>${p.w}</td><td>${p.count}</td><td><button data-w="${p.w}">${p.w === pickd ? '✓ Chosen' : 'Choose'}</button></td></tr>`).join('')}</table>
        <p>Each piece sells to the museum for <b>${D(price)}</b>. <b>Think like a boss:</b> will one more worker find enough extra treasure to pay for their own wages?</p>
        <div class="btns"><button class="btn go" id="go">Hire ${pickd} ${pickd === 1 ? 'worker' : 'workers'} →</button></div></div>`, { back: mapScreen, title: h.name });
      $$('[data-w]').forEach((b) => b.onclick = () => { SND.click(); pickd = +b.dataset.w; const a = S.auto, y = $('#app').scrollTop; S.auto = false; draw(); S.auto = a; $('#app').scrollTop = y; });
      $('#go').onclick = () => payroll(h, all[pickd - 1], { wage, days, fuel, price, all, w });
    };
    draw();
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function payroll(h, p, B) {
    const each = B.wage * B.days, s = M.mulSpec(B.wage, B.days);
    problem(`<h2>Step 1: Pay for one worker</h2><p class="story">One worker earns <b>${D(B.wage)}</b> a day for <b>${B.days}</b> days. How much is that?</p><p class="about">${s.about}</p>`, s, { back: mapScreen, title: h.name }, (el) => next(el, `Yes! One worker costs ${D(each)}.`, 'Next →', () => {
      if (p.w === 1) return budget(h, p, B);
      const s2 = M.mulSpec(each, p.w);
      problem(`<h2>Step 2: Pay for the whole crew</h2><p class="story">One worker costs <b>${D(each)}</b>. We are hiring <b>${p.w}</b> workers. How much is that? This is called the <b>payroll</b>.</p><p class="about">${s2.about}</p>`, s2, { back: mapScreen, title: h.name }, (e2) => next(e2, `Our payroll is ${D(p.pay)}.`, 'Next →', () => budget(h, p, B)));
    }));
  }
  function budget(h, p, B) {
    const L = [['👷 Payroll', p.pay], ['⛽ Fuel', B.fuel], ['🧰 Supplies', p.sup]], s = M.addSpec(L.map((x) => x[1]));
    problem(`<h2>Step 3: Make a budget</h2><p class="story">A <b>budget</b> is a plan for your money. Add up all the costs.</p>${billList(L)}<p class="about">${s.about}</p>`, s, { back: mapScreen, title: h.name },
      (el) => yesNo2(el, h, p, B));
  }
  function yesNo2(el, h, p, B) {
    el.innerHTML = `<div class="tip on yes"><p>The whole trip costs ${D(p.total)}. We have ${D(B.w)}.</p></div><p class="yesno">Can we afford it?</p><div class="btns"><button class="btn go" id="y">👍 Yes, let’s go!</button><button class="btn ghost" id="n">✋ No, change the plan</button></div>`;
    $('#y').onclick = () => { if (B.w >= p.total) depart(h, p.total, () => bossEarn(h, p, B)); else { SND.oops(); bossPlan(h, `There isn’t enough money for that plan. It costs ${D(p.total)} and we have ${D(B.w)}. Try fewer workers, or pick a closer place.`); } };
    $('#n').onclick = () => bossPlan(h, B.w >= p.total ? `We could afford that plan, but it’s fine to change your mind!` : `Smart! That plan cost ${D(p.total)}, and we have ${D(B.w)}. Try fewer workers, or pick a closer place.`);
  }
  function bossEarn(h, p, B) {
    const s = M.mulSpec(B.price, p.count), L = lootN(h);
    problem(`<h2>Step 4: Find the revenue</h2><p class="story"><b>Revenue</b> is all the money that comes in. The crew found <b>${p.count}</b> ${L[0]}, and the museum pays <b>${D(B.price)}</b> for each one.</p>${areaModel(B.price, p.count)}<p class="about">${s.about}</p>`, s, { title: h.name }, (el) => next(el, `Our revenue is ${D(p.R)}!`, 'Next →', () => profit(h, p, B)));
  }
  function profit(h, p, B) {
    const gain = p.R - p.total, lose = gain < 0;
    if (!gain) return margin(h, p, B, 0);
    const s = lose ? M.subSpec(p.total, p.R) : M.subSpec(p.R, p.total);
    problem(`<h2>Step 5: Find the ${lose ? 'loss' : 'profit'}</h2><p class="story">${lose ? `Uh-oh. Our costs were <b>${D(p.total)}</b>, but our revenue was only <b>${D(p.R)}</b>. How much did we lose?` : `<b>Profit</b> is what’s left after paying all the costs. Our revenue was <b>${D(p.R)}</b>, and our costs were <b>${D(p.total)}</b>.`}</p><p class="about">${s.about}</p>`, s, { title: h.name }, (el) => next(el, lose ? `We lost ${D(-gain)}. Even good businesses have trips like this. The important thing is to learn why.` : `Our profit is ${D(gain)}!`, 'Next →', () => margin(h, p, B, gain)));
  }
  function notebook(p, B) {
    const best = B.all.reduce((a, b) => (b.R - b.total > a.R - a.total ? b : a)), g = (x) => x.R - x.total;
    return p.w === best.w || g(p) === g(best) ? `<div class="lesson"><b>📓 Boss’s notebook:</b> You hired ${p.w}. That was the best choice! No other crew size would have made more profit.</div>` : `<div class="lesson"><b>📓 Boss’s notebook:</b> You hired ${p.w}. Hiring ${best.w} would have made ${D(g(best))} profit. ${best.w < p.w ? 'The extra workers cost more than the extra treasure they found.' : 'A bigger crew would have found enough extra treasure to pay for itself.'}</div>`;
  }
  function margin(h, p, B, gain) {
    const L = LESSONS[S.plays % LESSONS.length], lesson = `<div class="lesson"><b>💼 Business lesson: ${L[0]}.</b> ${L[1]}</div>`;
    const end = (el, t) => { el.innerHTML = `<div class="tip on yes"><p>${t}</p></div>${notebook(p, B)}${lesson}<div class="btns"><button class="btn go" id="nx">What really happened? →</button></div>`; $('#nx').onclick = () => finish(h, p.R); };
    if (gain <= 0) { screen(`<div class="card"><h2>${gain ? 'A loss, and a lesson' : 'We broke even!'}</h2><div id="after"></div></div>`, { title: h.name }); end($('#after'), gain ? `When costs are bigger than revenue, the profit margin is below zero. ${D(p.R)} goes back in our bank.` : 'Our revenue and costs were exactly the same. We didn’t lose money, but we didn’t make any.'); return; }
    const one = p.R / 100, pc = gain / one, s = M.plainSpec(pc, [`A percent means “out of 100.” First find 1% of the revenue: ${D(p.R)} ÷ 100 = ${D(one)}. How many ${D(one)}s fit into the profit, ${D(gain)}?`, `${gain} ÷ ${one} = ${pc}. Check it: ${pc} × ${one} = ${gain}. So the profit margin is ${pc}%.`], '%', 2);
    problem(`<h2>Step 6: Find the profit margin</h2><p class="story">The <b>profit margin</b> tells how much of each dollar we get to keep.</p><p class="story center"><b>profit ÷ revenue × 100</b><br>${D(gain)} ÷ ${D(p.R)} × 100 = ?</p>`, s, { title: h.name },
      (el) => { end(el, `Yes! Our profit margin is ${pc}%. We keep ${pc} cents of every dollar. ${D(p.R)} goes in our bank.`); el.insertAdjacentHTML('afterbegin', `<div class="bars" aria-label="Out of every dollar, ${pc} cents is profit"><div style="width:${100 - pc}%;background:#a5482c">${100 - pc}¢ pays for costs</div><div style="width:${pc}%;background:#2a8c50">${pc}¢${pc > 24 ? ' is profit' : ''}</div></div>`); });
  }

  /* ================= EARN MONEY (so nobody ever gets stuck) ================= */
  function job() {
    const big = size() !== 'easy', N = size() === 'real' ? [600 + rnd(900), 450 + rnd(700), 300 + rnd(500)] : size() === 'big' ? [120 + rnd(120), 110 + rnd(90), 100 + rnd(60)] : big ? [60 + rnd(120), 40 + rnd(90), 20 + rnd(60)] : [5 + rnd(11), 3 + rnd(9)], k = S.math === 'boss' ? 2 : 1, v = N.map((x) => x * k), s = M.addSpec(v), t = v.reduce((a, b) => a + b, 0);
    const who = ['☀️ Morning tickets', '🌤️ Afternoon tickets', '🌙 Evening tickets'], L = v.map((x, i) => [who[i], x]);
    problem(`<h2>🏛️ Help at the museum</h2><p class="story">The museum needs help today! Add up the ticket money, and you get to keep it as your pay.</p>${billList(L)}<p class="about">${s.about}</p>`, s, { back: mapScreen, title: 'Earn money', say: `The museum needs help today! Add up the ticket money, and you get to keep it as your pay. ${L.map((x) => `${x[0]}, ${D(x[1])}`).join('. ')}.` },
      (el) => { setMoney(money() + t); el.innerHTML = `<div class="tip on yes"><p>Great work! You earned ${D(t)}. Now we have ${D(money())}.</p></div><div class="btns"><button class="btn ghost" id="more">Work again</button><button class="btn go" id="nx">Back to the map →</button></div>`; $('#more').onclick = job; $('#nx').onclick = mapScreen; });
  }

  /* ================= TREASURE LOG ================= */
  function book(back) {
    const ms = Object.keys(MINERALS), d = ALL.filter((h) => S.done[h.id]).length, c = ms.filter((k) => S.crystals[k]).length;
    screen(`<div class="wrap"><h2>📖 Treasure Log</h2><p class="sub">You’ve finished ${d} of ${ALL.length} hunts and found ${c} of ${ms.length} crystals. Tap anything you’ve found to read about it again.</p>${Object.values(S.bank).some(Boolean) ? `<p class="win-note">🏦 Our savings: <b>${D(Object.values(S.bank).reduce((x, y) => x + y, 0))}</b></p>` : ''}
      <h3 class="pick">Hunts</h3><div class="book">${ALL.map((h) => `<button class="bk${S.done[h.id] ? '' : ' no'}" data-h="${h.id}" ${S.done[h.id] ? '' : 'disabled'}>${ART.icon(face(h))}${S.done[h.id] ? h.name : h.place}</button>`).join('')}</div>
      <h3 class="pick">Crystals</h3><div class="book">${ms.map((k) => `<button class="bk${S.crystals[k] ? '' : ' no'}" data-k="${k}" ${S.crystals[k] ? '' : 'disabled'}>${ART.icon('m.' + k)}${S.crystals[k] ? MINERALS[k].n : '???'}</button>`).join('')}</div></div>`, { back, title: 'Treasure Log', say: `Treasure Log. You’ve finished ${d} hunts and found ${c} crystals. Tap anything you’ve found to read about it again.` });
    $$('[data-h]').forEach((b) => b.onclick = () => { real(byId(b.dataset.h)); backFn = () => book(back); $('#go').textContent = 'Back to the log →'; $('#go').onclick = () => book(back); });
    $$('[data-k]').forEach((b) => b.onclick = () => crystalCard(b.dataset.k, 'From your collection'));
  }

  /* ================= SUPPORT, REQUESTS, CREDITS ================= */
  const cfg = window.LYMAN_CONFIG || {};
  function support() { modal(`<h2>💛 Support Lyman Learning</h2>${(cfg.supportMessage || '').split(/\n\n+/).map((t) => `<p>${esc(t)}</p>`).join('')}<p>${esc(cfg.supportSignoff || '').replace(/\n/g, '<br>')}</p><div class="btns">${cfg.paypalUrl ? `<a class="btn gold" href="${esc(cfg.paypalUrl)}" target="_blank" rel="noopener">Give with PayPal</a>` : ''}${cfg.squareUrl ? `<a class="btn gold" href="${esc(cfg.squareUrl)}" target="_blank" rel="noopener">Give with Square</a>` : ''}<button class="btn ghost" data-x>Close</button></div>`); }
  function request() {
    modal('<h2>💡 Request a game</h2><form id="rf"><label for="ri">What game would you like us to make?</label><textarea id="ri" rows="4" maxlength="2000" required></textarea><label for="re">Your email (optional, only if you’d like us to write back)</label><input id="re" type="email" maxlength="200" autocomplete="email"><p id="rm" role="status"></p><div class="btns"><button class="btn ghost" type="button" data-x>Cancel</button><button class="btn go" type="submit">Send my idea</button></div></form>');
    $('#rf').onsubmit = async (e) => {
      e.preventDefault(); const idea = $('#ri').value.trim(), email = $('#re').value.trim(); if (!idea) return;
      if (!navigator.onLine) { $('#rm').textContent = 'You are offline right now. Please try again when you are connected.'; return; }
      $('#rm').textContent = 'Sending…';
      try { const b = { access_key: cfg.web3formsKey, subject: 'New game request (Treasure Hunt)', from_name: 'Lyman Learning game request', idea }; if (email) b.email = email; const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(b) }); if (!r.ok) throw 0; $('#rf').innerHTML = '<p>🎉 Thank you! We got your idea.</p>'; } catch (x) { $('#rm').textContent = 'Hmm, that did not send. Please try again in a minute.'; }
    };
  }
  function credits() { modal(`<h2>📷 Photo credits</h2><p>Thank you to the photographers who share their pictures on Wikimedia Commons. Some photos were made smaller to fit the game.</p><ul class="credits">${Object.values(window.PHOTOS || {}).map((p) => `<li>${esc(p.cap)} ${esc(p.by)} (${esc(p.lic)}) <a href="${esc(p.url)}" target="_blank" rel="noopener">source</a></li>`).join('')}</ul><p>Map: Natural Earth (public domain). Flags: flag-icons (MIT). Drawings and stories: Lyman Learning.</p><div class="btns"><button class="btn go" data-x>Close</button></div>`, null, 'Photo credits. Thank you to the photographers who share their pictures on Wikimedia Commons.'); }

  /* ================= OFFLINE ================= */
  async function offline() {
    const O = self.LYMAN_OFFLINE, el = $('#off'); if (!O || !el || !('caches' in window) || !('serviceWorker' in navigator) || location.protocol === 'file:') return;
    try { const n = (await (await caches.open(O.version)).keys()).length; el.textContent = n >= O.files.length ? '✈️ Ready for airplane mode' : `⏳ Saving for airplane mode… ${Math.floor(n / O.files.length * 100)}%`; if (n < O.files.length) setTimeout(() => { if (el.isConnected) offline(); }, 1500); } catch (e) { /* not available */ }
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));

  document.body.insertAdjacentHTML('afterbegin', ART.defs()); WORDS.start();
  window.__th = { S, place, byId, real, arrive, mapScreen, title, setMoney, ALL };
  title();
})();
