// Retire the previous app's offline shell. Leave browser databases intact.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(x=>x.startsWith('workbox-precache-')).map(x=>caches.delete(x)));
 await self.clients.claim();
 await self.registration.unregister();
 const pages=await self.clients.matchAll({type:'window'});
 await Promise.allSettled(pages.map(p=>p.navigate('/')));
})()));
