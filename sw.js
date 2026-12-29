const CACHE = 'training-log-v0.3.0';
const FILES = ['./','./index.html','./styles.css?v=0.3.0','./app.js?v=0.3.0','./manifest.webmanifest','./assets/monogram.svg','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install', event => {event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate', event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('training-log-v')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;}
 event.respondWith(caches.open(CACHE).then(c=>c.match(event.request)).then(cached=>cached||fetch(event.request)));
});
