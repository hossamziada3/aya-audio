var C='aya-v26';
var SHELL=['./','index.html','style.css?v=26','app.js?v=26','extras.js?v=26','salah.js?v=26','manifest.json','icons/icon-192.png','icons/icon-512.png','data/meta.json','data/asma-explain.json','data/azkar.json','data/quran.json','data/stories.json','data/tafsir-map.json','data/gharib.json'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
 var u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(new Promise(function(res){
  var done=false;
  function fromCache(){caches.match(e.request).then(function(m){if(done)return;if(m){done=true;res(m)}})}
  var t=setTimeout(fromCache,5000); /* النت بطيء: استخدم النسخة المحفوظة لو موجودة */
  fetch(e.request).then(function(r){clearTimeout(t);var cp=r.clone();caches.open(C).then(function(c){c.put(e.request,cp)});if(!done){done=true;res(r)}}).catch(function(){clearTimeout(t);caches.match(e.request).then(function(m){if(done)return;done=true;res(m||caches.match('index.html'))})});
 }));
});
self.addEventListener('notificationclick',function(e){e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(function(l){if(l.length)return l[0].focus();return clients.openWindow('./#prayer')}))});
