const CACHE = 'shreetoons-master-v1';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key =>
          key.startsWith('shreetoons-') &&
          key !== CACHE
        ).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const scope = self.registration.scope;

  if (event.request.method !== 'GET' ||
      !url.href.startsWith(scope)) return;

  const allowed = [
    ...ASSETS,
    './library.json',
    './icon-192.png',
    './icon-512.png'
  ].map(path => new URL(path, scope).pathname);

  if (event.request.mode !== 'navigate' &&
      !allowed.includes(url.pathname)) return;

  event.respondWith(
    fetch(event.request).then(async response => {
      if (response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(
          event.request, response.clone()
        );
      }
      return response;
    }).catch(async () =>
      await caches.match(event.request) ||
      (event.request.mode === 'navigate'
        ? await caches.match('./index.html')
        : null) ||
      new Response('Offline', {status: 503})
    )
  );
});

self.addEventListener('message', event => {
  if (event.data?.type !== 'CACHE_ORIGINALS')
    return;

  event.waitUntil(
    caches.open(CACHE).then(async cache => {
      await cache.addAll(ASSETS);
      try {
        await cache.add('./library.json');
      } catch {}
    }).then(() =>
      event.ports[0]?.postMessage({ok: true})
    ).catch(() =>
      event.ports[0]?.postMessage({ok: false})
    )
  );
});
