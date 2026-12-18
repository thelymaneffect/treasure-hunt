/* Treasure Hunt: turns hard words blue and underlined, writes [how to say it] next to them, and reads them when tapped. The list is in data/words.js. */
(function () {
  'use strict';
  const DIC = {}; Object.entries(window.SAY).forEach(([w, p]) => { DIC[w.toLowerCase()] = { w, show: p.replace('=', ''), own: p[0] === '=' }; });
  const keys = Object.keys(window.SAY).sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  // names keep their capital letters ("Nain"), and stones can be written either way ("Jasper", "jasper")
  const make = () => new RegExp(`(?<![\\p{L}’'])(${keys.map((k) => (/^[a-z]/.test(k) ? `[${k[0].toUpperCase()}${k[0]}]${k.slice(1)}` : k)).join('|')})(’s(?![\\p{L}])|s(?![\\p{L}])|(?![\\p{L}]))`, 'gu');
  const RE = make(), find = (w) => DIC[w.toLowerCase()];
  const voice = (d) => (d.own ? d.w : d.show.replace(/\(.*?\)/, '').toLowerCase().replace(/-/g, ' ').trim());
  // used by the read-aloud voice, so whole stories are read with the same sounds
  const forVoice = (t) => t.replace(RE, (m, w, s) => { const d = find(w); return d.own ? m : voice(d) + (s || ''); });
  const SKIP = 'button,svg,.hw,.pron,script,style,textarea,input,.credit,.credits,.no-hw,.sr';
  const bracket = (d) => { const p = document.createElement('span'); p.className = 'pron'; p.textContent = `[${d.show}]`; return p; };
  function mark(root) {
    const list = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) { const n = tw.currentNode; RE.lastIndex = 0; if (RE.test(n.data) && !n.parentElement.closest(SKIP)) list.push(n); }
    const seen = (k) => [...root.querySelectorAll('.pron')].some((p) => p.dataset.k === k && !p.closest('[hidden],.cap'));
    list.forEach((n) => {
      const f = document.createDocumentFragment(); let at = 0; RE.lastIndex = 0;
      for (const m of n.data.matchAll(RE)) {
        const d = find(m[1]), k = m[1].toLowerCase(); f.append(n.data.slice(at, m.index)); at = m.index + m[0].length;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'hw'; b.textContent = m[0]; b.dataset.k = k; b.setAttribute('aria-label', `${m[0]}. Tap to hear it.`); f.append(b);
        // write how to say it the first time the word is on the page
        if (!seen(k) && ![...f.querySelectorAll('.pron')].some((p) => p.dataset.k === k)) { const p = bracket(d); p.dataset.k = k; f.append('\u00a0', p); }
      }
      f.append(n.data.slice(at)); n.replaceWith(f);
    });
    // rhyme words are already buttons that read themselves, so they only need the bracket
    root.querySelectorAll('.word:not([data-hw])').forEach((b) => { b.dataset.hw = 1; RE.lastIndex = 0; const m = RE.exec(b.textContent); if (m) { const p = bracket(find(m[1])); p.dataset.k = m[1].toLowerCase(); b.after(' ', p); } });
  }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.hw'); if (!b) return; e.preventDefault(); e.stopPropagation(); const d = DIC[b.dataset.k]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 1300); SND.speak(d.own ? d.w : voice(d), .72); }, true);
  const watch = (el) => { mark(el); new MutationObserver(() => mark(el)).observe(el, { childList: true, subtree: true }); };
  window.WORDS = { forVoice, mark, start: () => ['app', 'card'].forEach((i) => watch(document.getElementById(i))) };
})();
