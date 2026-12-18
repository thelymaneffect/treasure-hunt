/* Treasure Hunt: one dependable "tap" for every tablet, phone and computer.
   Some tablets (like Amazon Fire) cancel or skip some of the signals a finger sends, so this listens for all three:
   pointer, touch and click. Whichever comes first counts, and the echoes of that same tap are ignored. */
(function () {
  'use strict';
  const WOBBLE = 30; // a child's finger can slide this far and it is still a tap
  window.TAP = function (el, fn, inside) {
    let from = null, last = null;
    const start = (x, y) => { from = [x, y]; };
    const go = (kind, e, x, y) => {
      const now = Date.now(); if (last && last.kind !== kind && now - last.at < 600) return;
      if (kind !== 'click') {
        if (!from || Math.hypot(x - from[0], y - from[1]) > WOBBLE) return;
        if (inside) { const r = el.getBoundingClientRect(); if (x < r.left - 12 || x > r.right + 12 || y < r.top - 12 || y > r.bottom + 12) return; }
      }
      last = { kind, at: now }; fn(e, x, y);
    };
    el.addEventListener('pointerdown', (e) => start(e.clientX, e.clientY));
    el.addEventListener('pointerup', (e) => go('pointer', e, e.clientX, e.clientY));
    el.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; start(t.clientX, t.clientY); }, { passive: true });
    el.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; go('touch', e, t.clientX, t.clientY); });
    el.addEventListener('click', (e) => go('click', e, e.clientX, e.clientY));
    return { used: () => { last = { kind: 'drag', at: Date.now() }; } }; // a drag just ended here, so ignore its echoes
  };
})();
