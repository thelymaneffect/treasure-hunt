/* Lyman Learning: Treasure Hunt — airplane-mode support.
   Saves every file in js/offline-files.js so the game plays with no internet. A new version name
   (in tools/make-offline-list.cjs) makes installed copies download everything fresh. */
importScripts('js/offline-files.js');
const { version: VERSION, files: FILES } = self.LYMAN_OFFLINE;
async function saveAll() {
  const c = await caches.open(VERSION), todo = [];
  for (const f of FILES) if (!(await c.match(f))) todo.push(f);
  let failed = 0;
  const worker = async () => { while (todo.length) { const f = todo.shift(); try { await c.add(new Request(f, { cache: 'reload' })); } catch (e) { failed++; } } };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (failed) throw new Error(failed + ' files could not be saved yet');
}
self.addEventListener('install', (e) => { e.waitUntil(saveAll()); });
self.addEventListener('activate', (e) => {
  // Only clean up Treasure Hunt's own old copies. Other Lyman Learning games share this web address.
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('lyman-th-') && k !== VERSION) await caches.delete(k); })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION), hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); } catch (x) { return (req.mode === 'navigate' && await c.match('index.html')) || Response.error(); }
  })());
});
