/* Treasure Hunt: math with boxes. Every problem is a "spec" made by one of the builders below.
   A box can be filled by tapping a number in the row on top, dragging a number, or typing. */
(function () {
  'use strict';
  const PLACE = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'];
  const dig = (n, p) => { const s = String(n); return p < s.length ? +s[s.length - 1 - p] : null; };
  const len = (n) => String(n).length;
  const box = (id, opt) => ({ id, opt });
  const num = (n, cols, sign = '') => ({ sign, cells: Array.from({ length: cols }, (_, i) => { const d = dig(n, cols - 1 - i); return { t: d === null ? '' : d }; }) });
  const boxRow = (prefix, cols, o = {}) => ({ sign: o.sign || '', cls: o.cls, stage: o.stage || 0, only: o.only, cells: Array.from({ length: cols }, (_, i) => { const p = cols - 1 - i; return o.skip && o.skip(p) ? { t: '' } : box(prefix + p, o.opt); }) });

  // a math fact: the whole answer is typed the way you say it (6 then 3 for 63), with no regrouping
  function factSpec(rows, answer, texts) {
    const cols = Math.max(len(answer), ...rows.map((r) => len(r[0]))), exp = {}, ids = [];
    for (let p = 0; p < len(answer); p++) exp['a' + p] = String(dig(answer, p)); for (let p = len(answer) - 1; p >= 0; p--) ids.push('a' + p);
    return { rows: [...rows.map(([n, s]) => num(n, cols, s)), { line: 1 }, boxRow('a', cols, { cls: 'ans', skip: (p) => p >= len(answer) })], exp, steps: [{ ids, t: texts }], answer, ltr: 1, about: len(answer) > 1 ? 'Type your answer just the way you say it.' : '' };
  }
  const counting = (from, by, n) => Array.from({ length: n }, (_, i) => from + by * (i + 1)).join(', ');

  function addSpec(nums, o = {}) {
    if (nums.every((n) => n < 10) && !o.tight) {
      const s = nums.slice().sort((x, y) => y - x), t = s.reduce((x, y) => x + y, 0); let at = s[0]; const how = s.slice(1).map((n) => { const q = `${at} + ${n} = ${at + n}`; at += n; return q; }).join('. Then ');
      return factSpec(nums.map((n, i) => [n, i === nums.length - 1 ? '+' : '']), t, [`Start with the biggest number, ${s[0]}. ${s[1] ? `Now count up ${s[1]} more: ${counting(s[0], 1, Math.min(s[1], 3))}${s[1] > 3 ? '…' : '.'}` : ''}${s.length > 2 ? ' Then add the next number.' : ''}`, `${how}. Type ${t}.`]);
    }
    const sum = nums.reduce((a, b) => a + b, 0), most = Math.max(...nums.map(len)), cols = Math.max(len(sum), most + (o.tight ? 0 : 1));
    const exp = {}, steps = []; let carry = 0;
    for (let p = 0; p < cols; p++) exp['a' + p] = p < len(sum) ? String(dig(sum, p)) : '';
    for (let p = 0; p < most; p++) {
      const ds = nums.map((n) => dig(n, p)).filter((d) => d !== null), tot = ds.reduce((a, b) => a + b, 0) + carry, put = tot % 10, next = (tot / 10) | 0;
      const line = [...ds, ...(carry ? [carry] : [])].join(' + ');
      const ids = ['a' + p]; if (next && p + 1 < most) { ids.push('c' + (p + 1)); exp['c' + (p + 1)] = String(next); } else if (next) ids.push('a' + (p + 1));
      steps.push({ ids, t: [
        (p === 0 ? 'Always start on the right, with the ones. ' : `Now the ${PLACE[p]} column. `) + (line.includes('+') ? `Add ${line}. What do you get?` : `There is only ${line} in this column. Bring it down.`) + (carry ? ' Don’t forget the number you carried!' : ''),
        next ? `${line} = ${tot}. That is too big for one box! Write the ${put} under the line and carry the ${next} to the top of the ${PLACE[p + 1]} column. This is called regrouping, because 10 ${PLACE[p]} make 1 ${PLACE[p + 1].replace(/s$/, '')}.`
          : `${line}${line.includes('+') ? ' = ' + tot : ''}. Write ${put} in the ${PLACE[p]} box.`] });
      carry = next;
    }
    const rows = [boxRow('c', cols, { cls: 'carry', opt: 1, skip: (p) => p === 0 || p >= most })];
    nums.forEach((n, i) => rows.push(num(n, cols, i === nums.length - 1 ? '+' : '')));
    rows.push({ line: 1 }, boxRow('a', cols, { cls: 'ans' }));
    return { rows, exp, steps, answer: sum, labels: o.labels, about: 'The small boxes on top are for numbers you carry. You may not need every box.' };
  }

  function subSpec(a, b) {
    if (b < 10 && a - b < 10) return factSpec([[a, ''], [b, '−']], a - b, [`Start at ${a} and count back ${b}. ${counting(a, -1, Math.min(b, 3))}${b > 3 ? '…' : ''}`, `${a} − ${b} = ${a - b}. Type ${a - b}.`]);
    const cols = len(a), ans = a - b, work = Array.from({ length: cols }, (_, p) => dig(a, p)), exp = {}, steps = [];
    for (let p = 0; p < cols; p++) exp['a' + p] = p < len(ans) ? String(dig(ans, p)) : '';
    for (let p = 0; p < cols; p++) {
      const bd = dig(b, p) || 0, nm = PLACE[p];
      if (work[p] < bd) {
        let k = p + 1; while (work[k] === 0) k++;
        const before = work[p], far = k > p + 1;
        work[k]--; for (let m = p + 1; m < k; m++) work[m] = 9; work[p] += 10;
        const ids = []; for (let m = p; m <= k; m++) { exp['c' + m] = String(work[m]); ids.push('c' + m); }
        steps.push({ ids, scratch: 1, gate: 'a' + p, t: [
          `Look at the ${nm} column: ${before} − ${bd}. The top number is too small! We need to regroup, which some people call borrowing. Look at the next column to the left.`,
          (far ? `The ${PLACE[p + 1]} column has 0, so keep going left to the ${PLACE[k]}. Take 1 from the ${PLACE[k]}, so it becomes ${work[k]}. The zeros in between become 9.` : `Take 1 from the ${PLACE[k]}, so it becomes ${work[k]}.`) + ` Now the ${nm} column has 10 more: ${before} becomes ${work[p]}. Write the new numbers in the small boxes on top.`] });
      }
      const top = work[p], res = top - bd;
      if (exp['a' + p] === '') continue;
      steps.push({ ids: ['a' + p], t: [`${p === 0 ? 'Start with the ones. ' : ''}In the ${nm} column, what is ${top} − ${bd}?`, `${top} − ${bd} = ${res}. Write ${res} in the ${nm} box.`] });
    }
    return { rows: [boxRow('c', cols, { cls: 'carry', opt: 2 }), num(a, cols), num(b, cols, '−'), { line: 1 }, boxRow('a', cols, { cls: 'ans' })], exp, steps, answer: ans, strike: 1,
      about: 'The small boxes on top are for regrouping (borrowing). You may not need every box.' };
  }

  function mulSpec(a, b, o = {}) {
    if (a <= 12 && b < 10) return factSpec([[a, ''], [b, '×']], a * b, [`${a} × ${b} means ${b} groups of ${a}. Skip count: ${counting(0, a, Math.min(b, 3))}… Keep going until you have counted ${b} times!`, `Skip count by ${a}: ${counting(0, a, b)}. So ${a} × ${b} = ${a * b}. Type ${a * b}.`]);
    const total = a * b, cols = Math.max(len(a) + len(b), len(total)), exp = {}, steps = [], bl = len(b), rows = [];
    const partial = (pre, cpre, d, shift, stage) => {
      const prod = a * d * Math.pow(10, shift);
      for (let p = 0; p < cols; p++) exp[pre + p] = p < len(prod) ? String(dig(prod, p)) : '';
      if (d === 0) { steps.push({ stage, ids: Array.from({ length: len(prod) }, (_, p) => pre + p), t: ['Anything times 0 is 0.', 'Write 0.'] }); return prod; }
      if (shift) steps.push({ stage, ids: [pre + '0'], t: [`Now we multiply by the ${d} in ${b}. But that ${d} is really ${d}0, because it is in the tens place! What goes in the ones box to show that?`, 'Put a 0 in the ones box first. It holds the place, because we are multiplying by tens.'] });
      let carry = 0;
      for (let i = 0; i < len(a); i++) {
        const t = dig(a, i) * d + carry, last = i === len(a) - 1, next = (t / 10) | 0, p = i + shift, ids = [pre + p];
        if (next) { if (last) ids.push(pre + (p + 1)); else { exp[cpre + (i + 1)] = String(next); ids.push(cpre + (i + 1)); } }
        const q = `${d} × ${dig(a, i)}${carry ? ` + the ${carry} you carried` : ''}`;
        steps.push({ stage, ids, t: [`${i === 0 && !shift ? 'Start with the ones. ' : ''}What is ${q}?` + (dig(a, i) > 1 && d > 1 ? ` You can skip count by ${dig(a, i)}s, ${d} times.` : ''),
          `${d} × ${dig(a, i)} = ${dig(a, i) * d}${carry ? `, and ${dig(a, i) * d} + ${carry} = ${t}` : ''}. ` + (next && !last ? `Write the ${t % 10} below and carry the ${next}.` : `Write ${t} below.`)] });
        carry = next;
      }
      return prod;
    };
    if (bl === 1) {
      partial('a', 'c', b, 0, 0);
      rows.push(boxRow('c', cols, { cls: 'carry', opt: 1, skip: (p) => p === 0 || p >= len(a) }), num(a, cols), num(b, cols, '×'), { line: 1 }, boxRow('a', cols, { cls: 'ans' }));
    } else {
      const d0 = dig(b, 0), d1 = dig(b, 1), p0 = partial('p', 'c', d0, 0, 0), p1 = partial('q', 'k', d1, 1, 1), S = addSpec([p0, p1], { tight: 1 });
      for (let p = 0; p < cols; p++) { exp['a' + p] = p < len(total) ? String(dig(total, p)) : ''; if (S.exp['c' + p]) exp['s' + p] = S.exp['c' + p]; }
      S.steps.forEach((s, i) => steps.push({ stage: 2, ids: s.ids.map((x) => x.replace('c', 's')), t: [(i ? '' : `Last part! Add the two rows together. `) + s.t[0], s.t[1]] }));
      const most = Math.max(len(p0), len(p1)), sk = (p) => p === 0 || p >= len(a);
      rows.push(boxRow('c', cols, { cls: 'carry', opt: 1, only: 0, skip: sk }), boxRow('k', cols, { cls: 'carry', opt: 1, only: 1, skip: sk }), num(a, cols), num(b, cols, '×'), { line: 1 },
        boxRow('s', cols, { cls: 'carry', opt: 1, only: 2, skip: (p) => p === 0 || p >= most }), Object.assign(boxRow('p', cols, { cls: 'ans' }), { note: `${a} × ${d0}` }),
        Object.assign(boxRow('q', cols, { cls: 'ans', stage: 1, sign: '+' }), { note: `${a} × ${d1}0` }), { line: 1, stage: 2 }, boxRow('a', cols, { cls: 'ans', stage: 2 }));
      var stageText = [`Break ${b} into ${d1}0 and ${d0}. First, multiply ${a} × ${d0}.`, `Great! Now multiply ${a} × ${d1}0.`, 'You did both parts! Now add them together.'];
    }
    return { rows, exp, steps, answer: total, stages: bl === 1 ? 1 : 3, stageText, about: 'The small boxes on top are for numbers you carry.' };
  }

  // one plain answer with no columns, such as a percent
  function plainSpec(answer, texts, unit = '', n) {
    const cols = n || len(answer), exp = {}, ids = [];
    for (let p = 0; p < cols; p++) { exp['a' + p] = p < len(answer) ? String(dig(answer, p)) : ''; if (exp['a' + p] !== '') ids.push('a' + p); }
    const row = boxRow('a', cols, { cls: 'ans' }); row.unit = unit;
    return { rows: [row], exp, steps: [{ ids, t: texts }], answer, ltr: 1 };
  }
  function compareSpec(a, b) {
    const s = a > b ? '>' : a < b ? '<' : '=', word = { '>': 'is greater than', '<': 'is less than', '=': 'is equal to' }[s];
    const la = len(a), lb = len(b); let why;
    if (a === b) why = 'Every digit is the same, so the numbers are equal.';
    else if (la !== lb) why = `${Math.max(a, b)} has ${Math.max(la, lb)} digits and ${Math.min(a, b)} has only ${Math.min(la, lb)}. With whole numbers, more digits means a bigger number.`;
    else { let p = la - 1; while (dig(a, p) === dig(b, p)) p--; why = `${p < la - 1 ? `The ${PLACE[la - 1]} are the same, so look at the next place. ` : ''}Look at the ${PLACE[p]}: ${dig(a, p)} and ${dig(b, p)}. ${Math.max(dig(a, p), dig(b, p))} is more.`; }
    return { compare: [a, b], tiles: ['>', '=', '<'], exp: { s }, steps: [{ ids: ['s'], t: ['Pretend the sign is a hungry alligator. Its mouth always opens toward the BIGGER number! Which number is bigger?', `${why} So ${a} ${word} ${b}.`] }], answer: s, word, why };
  }

  function mount(el, spec, done) {
    const vals = {}, good = new Set(); let stage = 0, active = null, finished = false, hintAt = null, hintLv = 0;
    const tiles = spec.tiles || ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    const cellHTML = (c) => (c.id ? `<button class="bx${c.opt ? ' opt' : ''}" data-id="${c.id}" data-max="${c.opt === 2 ? 2 : 1}" aria-label="${c.opt ? 'small helper box' : 'answer box'}"></button>` : `<span class="dg">${c.t}</span>`);
    const body = spec.compare
      ? `<div class="cmp"><div class="cmp-n"><small>We have</small>$${spec.compare[0].toLocaleString('en-US')}</div><button class="bx big" data-id="s" data-max="1" aria-label="sign box"></button><div class="cmp-n"><small>It costs</small>$${spec.compare[1].toLocaleString('en-US')}</div></div>`
      : `<div class="cols">${spec.rows.map((r, i) => (r.line ? `<div class="ln" data-r="${i}"></div>` : `<div class="rw ${r.cls || ''}" data-r="${i}">${r.note ? `<span class="note">${r.note}</span>` : ''}<span class="sg">${r.sign || ''}</span>${r.cells.map(cellHTML).join('')}${r.unit ? `<span class="dg">${r.unit}</span>` : ''}</div>`)).join('')}</div>`;
    el.innerHTML = `<div class="tiles" role="group" aria-label="Tap or drag">${tiles.map((t) => `<button class="tile" data-t="${t}">${t === '<' ? '&lt;' : t === '>' ? '&gt;' : t}</button>`).join('')}<button class="tile er" data-t="del" aria-label="Erase">⌫</button></div>
      <div class="pad">${body}</div><div class="tip" aria-live="polite"><button class="mini-say" aria-label="Read this hint">🔊</button><p></p></div>
      <div class="btns"><button class="btn ghost" data-hint>💡 Hint</button><button class="btn go" data-check>✔ Check</button></div>`;
    const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];
    const B = (id) => $(`.bx[data-id="${id}"]`);
    const tip = (t, cls = '') => { $('.tip').className = 'tip on ' + cls; $('.tip p').textContent = t; if (window.GAME && window.GAME.auto()) SND.speak(t); };
    $('.mini-say').onclick = () => SND.speak($('.tip p').textContent);
    const rowOK = (i) => { const r = spec.rows[i]; return (r.stage || 0) <= stage && (r.only === undefined || r.only === stage); };
    const visible = () => $$('.bx').filter((b) => !b.closest('[hidden]'));
    function layout() { if (!spec.compare) $$('[data-r]').forEach((d) => { d.hidden = !rowOK(+d.dataset.r); }); }
    const stepOK = (s) => (s.scratch ? vals[s.gate] === spec.exp[s.gate] || s.ids.every((i) => vals[i] === spec.exp[i]) : s.ids.filter((i) => !B(i).classList.contains('opt')).every((i) => (vals[i] || '') === spec.exp[i]));
    const steps = () => spec.steps.filter((s) => (s.stage || 0) === stage);
    const need = () => visible().filter((b) => !b.classList.contains('opt') && spec.exp[b.dataset.id] !== '').map((b) => b.dataset.id);
    function focus(id) { active = id; $$('.bx').forEach((b) => b.classList.toggle('on', b.dataset.id === id)); }
    function put(id, v) {
      if (finished || good.has(id)) return;
      const b = B(id), max = +b.dataset.max, cur = vals[id] || '';
      vals[id] = max > 1 && cur.length < max ? cur + v : v;
      b.textContent = vals[id]; b.classList.remove('bad'); SND.click();
      if (spec.strike && id[0] === 'c') { const col = b.parentNode.children, i = [...col].indexOf(b), top = $$('.rw')[1].children[i]; top && top.classList.add('cut'); }
      if (need().every((k) => vals[k])) { check(true); return; }
      if (!b.classList.contains('opt')) { const order = spec.ltr ? need().slice() : need().slice().sort((x, y) => +x.slice(1) - +y.slice(1)); const at = order.indexOf(id); const nx = [...order.slice(at + 1), ...order].find((k) => !vals[k]); if (nx) focus(nx); } else focus(id);
    }
    function erase() { if (!active || good.has(active) || finished) return; vals[active] = ''; const b = B(active); b.textContent = ''; b.classList.remove('bad'); if (spec.strike && active[0] === 'c') { const i = [...b.parentNode.children].indexOf(b); $$('.rw')[1].children[i].classList.remove('cut'); } }
    function check(auto) {
      if (finished) return;
      const bs = visible().filter((b) => !b.classList.contains('opt')); let wrong = 0;
      bs.forEach((b) => { const id = b.dataset.id, v = vals[id] || '', x = spec.exp[id], lead = x === '' && (v === '' || v === '0'); b.classList.toggle('bad', !lead && v !== x); if (!lead && v !== x) wrong++; else if (v && x) { b.classList.add('good'); good.add(id); } });
      if (wrong) {
        SND.oops(); const s = steps().find((q) => !stepOK(q));
        if (bs.every((b) => !vals[b.dataset.id])) tip('Fill in the boxes first. Tap a box, then tap a number. Need help? Tap Hint!');
        else { hintAt = s; hintLv = 1; tip('So close! Let’s look again. ' + (s ? s.t[0] : 'Check the boxes with the red edges.'), 'warn'); if (s) focus(s.ids.find((i) => !s.scratch && vals[i] !== spec.exp[i]) || s.ids[0]); }
        return;
      }
      if (stage + 1 < (spec.stages || 1)) { stage++; SND.right(); layout(); tip(spec.stageText[stage], 'yes'); first(); return; }
      finished = true; SND.right(); focus(null); el.classList.add('done'); $('.btns').hidden = true; $('.tip').classList.remove('on'); done();
    }
    function hint() {
      const s = steps().find((q) => !stepOK(q)); if (!s) { check(); return; }
      if (s !== hintAt) { hintAt = s; hintLv = 0; }
      $$('.bx').forEach((b) => b.classList.toggle('look', s.ids.includes(b.dataset.id)));
      if (hintLv < 2) { tip(s.t[hintLv]); hintLv++; focus(s.ids.find((i) => (vals[i] || '') !== spec.exp[i]) || s.ids[0]); } else {
        tip('Let’s fill this part in together. ' + s.t[1]);
        s.ids.forEach((i) => { vals[i] = ''; const b = B(i); if (b.dataset.max === '2') { vals[i] = spec.exp[i]; b.textContent = spec.exp[i]; } else if (!good.has(i)) { vals[i] = spec.exp[i]; b.textContent = spec.exp[i]; b.classList.remove('bad'); } else vals[i] = spec.exp[i]; });
        hintAt = null; if (need().every((k) => vals[k])) setTimeout(() => check(true), 500); else first();
      }
    }
    function first() { const n = need(); const o = spec.ltr ? n : n.sort((x, y) => +x.slice(1) - +y.slice(1)); focus(o.find((k) => !vals[k]) || null); }
    $$('.bx').forEach((b) => { b.onclick = () => { if (!good.has(b.dataset.id)) focus(b.dataset.id); }; });
    $('[data-hint]').onclick = hint; $('[data-check]').onclick = () => check();
    // tap a number, or drag it into a box
    $$('.tile').forEach((t) => {
      const v = t.dataset.t;
      const use = () => { if (v === 'del') erase(); else if (active) put(active, v); else tip('Tap a box first. Then tap a number.'); };
      const tap = TAP(t, use, true);
      t.addEventListener('pointerdown', (e) => {
        let g = null; const r0 = t.getBoundingClientRect(), off = (m) => m.clientX < r0.left - 12 || m.clientX > r0.right + 12 || m.clientY < r0.top - 12 || m.clientY > r0.bottom + 12; // a drag starts once the finger leaves the number
        const mv = (m) => {
          if (!g && v !== 'del' && off(m)) { g = t.cloneNode(true); g.className = 'tile ghost-tile'; document.body.appendChild(g); }
          if (g) { g.style.left = m.clientX + 'px'; g.style.top = m.clientY + 'px'; const o = over(m); $$('.bx').forEach((b) => b.classList.toggle('drop', b === o)); }
        };
        const over = (m) => { const list = visible().map((b) => { const r = b.getBoundingClientRect(); return [b, Math.hypot(m.clientX - r.x - r.width / 2, m.clientY - r.y - r.height / 2), r.width]; }).sort((p, q) => p[1] - q[1])[0]; return list && list[1] < Math.max(40, list[2]) ? list[0] : null; };
        const end = (m) => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); $$('.bx').forEach((b) => b.classList.remove('drop')); if (g) { g.remove(); tap.used(); const o = m.type === 'pointerup' && over(m); if (o) { if (!good.has(o.dataset.id)) vals[o.dataset.id] = o.dataset.max === '2' ? vals[o.dataset.id] || '' : ''; focus(o.dataset.id); put(o.dataset.id, v); } } };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
      });
    });
    function keys(e) {
      if (!el.isConnected) { document.removeEventListener('keydown', keys); return; }
      if (finished || e.metaKey || e.ctrlKey || document.querySelector('#modal:not([hidden])')) return;
      const k = e.key === ',' ? '<' : e.key === '.' ? '>' : e.key;
      if (tiles.includes(k)) { e.preventDefault(); if (active) put(active, k); else { first(); if (active) put(active, k); } } else if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); erase(); } else if (/^Arrow/.test(k)) {
        const v = visible(), i = v.findIndex((b) => b.dataset.id === active); if (!v.length) return; e.preventDefault();
        if (k === 'ArrowLeft' || k === 'ArrowRight') focus(v[(i + (k === 'ArrowLeft' ? -1 : 1) + v.length) % v.length].dataset.id);
        else { const r = (v[i] || v[0]).getBoundingClientRect(), c = v.filter((b) => { const q = b.getBoundingClientRect(); return Math.abs(q.x + q.width / 2 - r.x - r.width / 2) < 20 && (k === 'ArrowUp' ? q.y < r.y - 5 : q.y > r.y + 5); }); const b = k === 'ArrowUp' ? c[c.length - 1] : c[0]; if (b) focus(b.dataset.id); }
      } else if (k === 'Enter' && !(e.target.closest && e.target.closest('button'))) check();
    }
    document.addEventListener('keydown', keys);
    layout(); if (spec.stageText) tip(spec.stageText[0]); first();
    return { exp: spec.exp, put, focus, check, hint };
  }
  window.MATH = { addSpec, subSpec, mulSpec, plainSpec, compareSpec, mount };
})();
