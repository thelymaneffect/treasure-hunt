/* Treasure Hunt: the read-aloud voice and the sound effects. No files needed; works offline. */
(function () {
  'use strict';
  const NOVELTY = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley/i;
  const can = 'speechSynthesis' in window;
  let id = 0, onState = () => {};
  function voice() {
    const all = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
    const score = (v) => (/Premium|Enhanced|Neural|Natural/i.test(v.name) ? 6 : 0) + (/Siri/i.test(v.name) ? 3 : 0) + (v.localService ? 4 : 0) + (/en[-_]US/i.test(v.lang) ? 3 : 0) - (NOVELTY.test(v.name) ? 50 : 0);
    return all.sort((a, b) => score(b) - score(a))[0] || null;
  }
  // turn what is on the screen into words that sound right
  const clean = (t) => (window.WORDS ? WORDS.forVoice : String)(String(t).replace(/<[^>]+>/g, ' ').replace(/\s*\[[^\]]*\]/g, '')).replace(/&amp;/g, 'and').replace(/&lt;/g, ' less than ').replace(/&gt;/g, ' greater than ').replace(/[“”]/g, '"')
    .replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/−/g, ' minus ').replace(/\s\+\s/g, ' plus ').replace(/\s=\s/g, ' equals ').replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();
  function stop() { id++; if (can) speechSynthesis.cancel(); onState(false); }
  function speak(text, rate) {
    if (!can) return;
    stop(); const my = ++id, v = voice();
    const parts = (Array.isArray(text) ? text : [text]).flatMap((t) => clean(t).match(/[^.!?]+[.!?]*["”]?/g) || []).map((s) => s.trim()).filter((s) => /\w/.test(s));
    if (!parts.length) return;
    onState(true);
    parts.forEach((s, i) => {
      const u = new SpeechSynthesisUtterance(s); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
      u.rate = rate || 0.93; u.pitch = /!$/.test(s) ? 1.12 : /\?$/.test(s) ? 1.07 : 1;
      if (i === parts.length - 1) u.onend = u.onerror = () => { if (my === id) onState(false); };
      speechSynthesis.speak(u);
    });
  }
  if (can) speechSynthesis.getVoices();
  let ac = null, on = true;
  const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) { ac = null; } return ac; };
  ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => { if (on) audio(); }, { capture: true }));
  function tone(f, dur, type = 'triangle', vol = 0.1, delay = 0) {
    setTimeout(() => {
      if (!on || !ac || ac.state !== 'running') return;
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .05);
    }, delay * 1000);
  }
  const notes = (arr, gap, dur, type, vol) => arr.forEach((f, i) => tone(f, dur, type, vol, i * gap));
  window.SND = {
    speak, stop, speaking: () => can && (speechSynthesis.speaking || speechSynthesis.pending), onState: (f) => { onState = f; }, enable: (v) => { on = v; },
    click: () => tone(620, .07, 'triangle', .07), tap: () => tone(300, .08, 'sine', .07), dig: () => tone(120, .12, 'triangle', .14),
    find: () => notes([660, 880, 1175], .07, .22, 'triangle', .1), right: () => notes([523, 659, 784], .09, .25, 'triangle', .1),
    oops: () => notes([260, 220], .12, .2, 'sine', .08), win: () => notes([523, 659, 784, 1047, 784, 1047], .12, .35, 'triangle', .11)
  };
})();
