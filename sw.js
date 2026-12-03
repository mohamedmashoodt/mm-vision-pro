const CACHE_NAME = 'mm-vision-v4';
const SHARE_CACHE_NAME = 'mm-vision-share-v1';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './assets/sample-product.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/shortcut-generate.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== SHARE_CACHE_NAME) {
            return caches.delete(cacheName);
          }
          return undefined;
        })
      )
    )
  );
  self.clients.claim();
});

async function handleShareTarget(request) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('media').filter((item) => item instanceof File && item.size > 0);
    const cache = await caches.open(SHARE_CACHE_NAME);
    const keys = await cache.keys();
    await Promise.all(keys.map((key) => cache.delete(key)));

    const manifest = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const entryUrl = `./__shared_media__/${i}`;
      await cache.put(
        entryUrl,
        new Response(file, {
          headers: {
            'Content-Type': file.type || 'application/octet-stream'
          }
        })
      );
      manifest.push({
        url: entryUrl,
        name: file.name || `shared-${i}`,
        type: file.type || 'application/octet-stream'
      });
    }

    await cache.put(
      './__shared_media__/index.json',
      new Response(JSON.stringify(manifest), {
        headers: { 'Content-Type': 'application/json' }
      })
    );
  } catch {
    // Ignore malformed share payloads and still redirect to the app.
  }

  return Response.redirect('./index.html?shared=1', 303);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Intercept PWA Web Share Target POST requests
  if (
    request.method === 'POST' &&
    url.origin === self.location.origin &&
    url.searchParams.get('share-target') === '1'
  ) {
    event.respondWith(handleShareTarget(request));
    return;
  }

  // Only handle same-origin GET requests; never intercept Gemini/Groq API calls
  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  const isAppShell =
    request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.json');

  if (isAppShell) {
    // Network-first so deployed updates take effect immediately while preserving offline fallback
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            const cacheKey = request.mode === 'navigate' ? './index.html' : request;
            caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached = await caches.match(request, { ignoreSearch: true });
          return cached || caches.match('./index.html');
        })
    );
    return;
  }

  // Cache-first for static icons/images
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkResponse;
      });
    })
  );
});
