// PALARUAN — L461. Owner: "app, sa lahat mabagal magload" → C.
// Isinasave ang app (index.html) at ang supabase/chart.js sa telepono. Bukas agad mula sa telepono;
// sabay kinukuha ang bago sa likod, kaya sa susunod na bukas ay bago na. Ang "I-update ngayon" (?v=)
// ay laging diretso sa server. Ang Supabase (datos) ay HINDI dinadaanan dito — laging live.
// Ang branch app (b/) ay hindi rin ginagalaw.
const C = 'palaruan-app-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url), scope = new URL(self.registration.scope);
  const isMain = r.mode === 'navigate' && u.origin === scope.origin &&
    (u.pathname === scope.pathname || u.pathname === scope.pathname + 'index.html');
  const isLib = u.hostname === 'cdn.jsdelivr.net' &&
    (u.pathname.includes('@supabase/supabase-js') || u.pathname.includes('chart.js'));
  if (!isMain && !isLib) return;
  const key = isMain ? scope.pathname : r.url;
  if (isMain && u.searchParams.has('v')) {            // "I-update ngayon": server muna
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(key, cp)); }
      return res;
    }).catch(() => caches.match(key).then(h => h || Response.error())));
    return;
  }
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(key);
    const net = fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') c.put(key, res.clone());
      return res;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
