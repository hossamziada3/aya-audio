(function(){
'use strict';
var A=window.App,$=A.$,ar=A.ar,store=A.store,toast=A.toast;
var ICON={
 mushaf:'<path d="M12 6c-2-1.6-4.6-2-8-2v14c3.4 0 6 .4 8 2 2-1.6 4.6-2 8-2V4c-3.4 0-6 .4-8 2z"/><path d="M12 6v14"/>',
 stories:'<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><path d="M10 9h5M10 13h5M10 17h3"/>',
 notes:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
 prayer:'<path d="M3 20h18"/><path d="M5 20v-7a7 7 0 0 1 14 0v7"/><path d="M12 3v3"/><path d="M9 20v-4a3 3 0 0 1 6 0v4"/>',
 tasbeeh:'<circle cx="12" cy="5" r="1.8"/><circle cx="17.5" cy="8" r="1.8"/><circle cx="18" cy="14.5" r="1.8"/><circle cx="12" cy="19" r="1.8"/><circle cx="6" cy="14.5" r="1.8"/><circle cx="6.5" cy="8" r="1.8"/><path d="M12 21v2"/>',
 names:'<path d="m12 2 2.4 4.6L19.5 5l-.9 5.1L23 12l-4.4 1.9.9 5.1-5.1-1.6L12 22l-2.4-4.6L4.5 19l.9-5.1L1 12l4.4-1.9L4.5 5l5.1 1.6z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
 moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
 hands:'<path d="M12 21c-4 0-7-2.5-7-6.5 0-2 1-3.500 2-5l3-4.500c.5-.8 2-.5 2 .5v6"/><path d="M12 21c4 0 7-2.500 7-6.500 0-2-1-3.500-2-5l-3-4.500c-.5-.8-2-.5-2 .5v6"/>',
 qibla:'<circle cx="12" cy="12" r="9"/><path d="m15.500 8.500-2 5-5 2 2-5z"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.400 15a1.700 1.700 0 0 0 .3 1.800l.1.100a2 2 0 1 1-2.800 2.800l-.1-.1a1.700 1.700 0 0 0-1.800-.3 1.700 1.700 0 0 0-1 1.500V21a2 2 0 1 1-4 0v-.1a1.700 1.700 0 0 0-1.100-1.500 1.700 1.700 0 0 0-1.800.3l-.1.1a2 2 0 1 1-2.800-2.800l.1-.1a1.700 1.700 0 0 0 .3-1.800 1.700 1.700 0 0 0-1.500-1H3a2 2 0 1 1 0-4h.1a1.700 1.700 0 0 0 1.500-1.100 1.700 1.700 0 0 0-.3-1.800l-.1-.1a2 2 0 1 1 2.800-2.800l.1.100a1.700 1.700 0 0 0 1.800.3H9a1.700 1.700 0 0 0 1-1.500V3a2 2 0 1 1 4 0v.1a1.700 1.700 0 0 0 1 1.500 1.700 1.700 0 0 0 1.800-.3l.1-.1a2 2 0 1 1 2.800 2.800l-.1.100a1.700 1.700 0 0 0-.3 1.800V9a1.700 1.700 0 0 0 1.500 1H21a2 2 0 1 1 0 4h-.1a1.700 1.700 0 0 0-1.500 1z"/>'
};
var TILES=[['mushaf','المصحف','mushaf'],['stories','قصص الأنبياء','stories'],['notes','النوتة','notes'],['prayer','مواقيت الصلاة','prayer'],['tasbeeh','السبحة','tasbeeh'],
 ['names','أسماء الله الحسنى','names'],['azkar/27','أذكار الصباح والمساء','sun'],['azkar/25','أذكار بعد الصلاة','hands'],
 ['azkar/28','أذكار النوم','moon'],['qibla','القبلة','qibla'],['settings','الإعدادات','gear']];
var tl=$('tiles');
TILES.forEach(function(t){
 var a=document.createElement('a');a.className='tile';a.href='#'+t[0];
 a.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+ICON[t[2]]+'</svg><span>'+t[1]+'</span>';
 tl.appendChild(a);
});
var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
try{$('heroDate').textContent=new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura',{dateStyle:'full'}).format(new Date())+' · '+new Intl.DateTimeFormat('ar-EG',{dateStyle:'long'}).format(new Date())}catch(e){}

/* ---------- الموقع ---------- */
function getLoc(force){
 return new Promise(function(res,rej){
  var c=store.get('loc','');
  if(c&&!force){try{res(JSON.parse(c));return}catch(e){}}
  if(!navigator.geolocation){rej('nogeo');return}
  navigator.geolocation.getCurrentPosition(function(p){
   var l={lat:p.coords.latitude,lon:p.coords.longitude,t:Date.now()};store.set('loc',JSON.stringify(l));res(l);
  },function(e){
   var c2=store.get('loc','');if(c2&&force){try{res(JSON.parse(c2));return}catch(x){}}
   rej(e&&e.code===1?'denied':'fail');
  },{enableHighAccuracy:false,timeout:15000,maximumAge:3600000});
 });
}

/* ---------- مواقيت الصلاة ---------- */
var METHODS=[[5,'الهيئة المصرية العامة للمساحة'],[4,'جامعة أم القرى، مكة'],[2,'ISNA (أمريكا الشمالية)'],[3,'رابطة العالم الإسلامي'],[1,'جامعة العلوم الإسلامية، كراتشي'],[8,'منطقة الخليج'],[9,'الكويت'],[10,'قطر'],[12,'فرنسا (UOIF)'],[13,'تركيا (ديانت)']];
var NAMES={Fajr:'الفجر',Sunrise:'الشروق',Dhuhr:'الظهر',Asr:'العصر',Maghrib:'المغرب',Isha:'العشاء'};
var KEYS=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
var sm=$('setMethod');METHODS.forEach(function(m){var o=document.createElement('option');o.value=m[0];o.textContent=m[1];sm.appendChild(o)});
sm.value=store.get('method',5);sm.onchange=function(){store.set('method',sm.value);loadPrayer(false)};
var times=[],tzName='',placeLabel='';
function ddmmyyyy(d){return pad2(d.getDate())+'-'+pad2(d.getMonth()+1)+'-'+d.getFullYear()}
function pad2(n){return (n<10?'0':'')+n}
function fetchDay(d,q){
 var key='pt:'+q.key+':'+store.get('method',5)+':'+ddmmyyyy(d);
 var c=store.get(key,'');if(c){try{return Promise.resolve(JSON.parse(c))}catch(e){}}
 var url=q.city?'https://api.aladhan.com/v1/timingsByCity/'+ddmmyyyy(d)+'?city='+encodeURIComponent(q.city)+'&country='+encodeURIComponent(q.country)+'&method='+store.get('method',5)
  :'https://api.aladhan.com/v1/timings/'+ddmmyyyy(d)+'?latitude='+q.lat+'&longitude='+q.lon+'&method='+store.get('method',5);
 return fetch(url).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  var o={timings:j.data.timings,ts:+j.data.date.timestamp,tz:j.data.meta.timezone};store.set(key,JSON.stringify(o));return o});
}
function build(day){
 return KEYS.map(function(k){var hm=day.timings[k].split(' ')[0].split(':');return {k:k,t:day.ts*1000+(+hm[0]*60+ +hm[1])*60000,hm:hm[0]+':'+hm[1]}});
}
function fmt(hm){var h=+hm.split(':')[0],m=hm.split(':')[1],s=h>=12?'م':'ص';h=h%12||12;return ar(h)+':'+ar(m)+' '+s}
function loadPrayer(force){
 $('cityBox').hidden=true;
 var city=store.get('city','');
 var qp;
 if(city){var c=JSON.parse(city);qp=Promise.resolve({city:c.city,country:c.country,key:'c:'+c.city+c.country})}
 else qp=getLoc(force).then(function(l){return {lat:l.lat.toFixed(3),lon:l.lon.toFixed(3),key:l.lat.toFixed(2)+','+l.lon.toFixed(2)}});
 qp.then(function(q){
  var d=new Date(),d2=new Date(d.getTime()+86400000);
  return Promise.all([fetchDay(d,q),fetchDay(d2,q)]).then(function(r){
   times=build(r[0]).concat(build(r[1]));tzName=r[0].tz;
   $('prayerMeta').textContent='حسب التوقيت المحلي: '+tzName+(q.city?' · '+q.city:'')+(q.lat?' · تحديد تلقائي بالموقع':'');
   renderPrayer();
   if(q.lat)loadQibla(+q.lat,+q.lon);
  });
 }).catch(function(e){
  $('cityBox').hidden=false;
  $('prayerMeta').textContent=e==='denied'?'تم رفض إذن الموقع. اكتب مدينتك، أو اسمح بالموقع من إعدادات المتصفح.':'تعذر تحديد المواقيت. اكتب مدينتك أو تأكد من الإنترنت والموقع (يحتاج https).';
 });
}
$('cityGo').onclick=function(){
 var c=$('cityIn').value.trim(),k=$('countryIn').value.trim();if(!c||!k){toast('اكتب المدينة والدولة');return}
 store.set('city',JSON.stringify({city:c,country:k}));loadPrayer(false);
};
$('locBtn').onclick=function(){store.set('city','');loadPrayer(true)};
function nextPrayer(){
 var now=Date.now();
 for(var i=0;i<times.length;i++){if(times[i].k!=='Sunrise'&&times[i].t>now)return times[i]}
 return null;
}
function hms(ms){var s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);s=s%60;return pad2(h)+':'+pad2(m)+':'+pad2(s)}
function renderPrayer(){
 var l=$('prayerList');l.innerHTML='';
 var n=nextPrayer();
 times.slice(0,6).forEach(function(p){
  var d=document.createElement('div');d.className='prow'+(p.k==='Sunrise'?' sun':'')+(n&&n.k===p.k&&n.t===p.t?' next':'');
  d.innerHTML='<span>'+NAMES[p.k]+'</span><b>'+fmt(p.hm)+'</b>';l.appendChild(d);
 });
 tick();
}
function tick(){
 var n=nextPrayer();
 if(!n){return}
 var left=n.t-Date.now();
 $('nextName').textContent=NAMES[n.k];$('nextCount').textContent=hms(left);
 $('heroNext').textContent='الصلاة القادمة: '+NAMES[n.k]+' · '+fmt(n.hm)+' · بعد '+hms(left);
 // إعادة الترتيب عند تغير الصلاة القادمة
 if(tick.last&&tick.last!==n.t){tick.last=n.t;renderPrayer();return}
 tick.last=n.t;
}
setInterval(tick,1000);

/* ---------- التنبيه قبل الأذان بـ 15 دقيقة ---------- */
var LEAD=15*60000;
function notifSupported(){return 'Notification' in window}
function notifState(){
 var el=$('notifState');
 if(!notifSupported()){el.textContent='المتصفح ده مش بيدعم الإشعارات. هيظهر تنبيه داخل الصفحة بس لما تكون مفتوحة.';return}
 var p=Notification.permission;
 el.textContent=p==='granted'?'الإشعارات مسموحة.':p==='denied'?'الإشعارات محظورة من إعدادات المتصفح. فعّلها من هناك.':'لسه محتاج تسمح بالإشعارات.';
}
$('notifToggle').checked=store.get('notif','0')==='1';
$('notifToggle').onchange=function(){
 var on=this.checked;store.set('notif',on?'1':'0');
 if(on&&notifSupported()&&Notification.permission==='default')Notification.requestPermission().then(notifState);
 notifState();
};
notifState();
function fireNotif(title,body){
 toast(title+' · '+body,15000);
 try{if(navigator.vibrate)navigator.vibrate([200,100,200])}catch(e){}
 if(notifSupported()&&Notification.permission==='granted'){
  var opts={body:body,icon:'icons/icon-192.png',tag:'prayer-'+title,lang:'ar',dir:'rtl'};
  if('serviceWorker' in navigator&&navigator.serviceWorker.controller){navigator.serviceWorker.ready.then(function(r){r.showNotification(title,opts)}).catch(function(){try{new Notification(title,opts)}catch(e){}})}
  else{try{new Notification(title,opts)}catch(e){}}
 }
}
$('notifTest').onclick=function(){
 if(notifSupported()&&Notification.permission==='default')Notification.requestPermission().then(function(){notifState();fireNotif('اقتربت صلاة الظهر','باقي ١٥ دقيقة على الأذان (تجربة)')});
 else fireNotif('اقتربت صلاة الظهر','باقي ١٥ دقيقة على الأذان (تجربة)');
};
function checkAlerts(){
 if(store.get('notif','0')!=='1'||!times.length)return;
 var now=Date.now();
 times.forEach(function(p){
  if(p.k==='Sunrise')return;
  if(now>=p.t-LEAD&&now<p.t){
   var key='nt:'+p.t;if(store.get(key,''))return;store.set(key,'1');
   fireNotif('اقتربت صلاة '+NAMES[p.k],'باقي '+ar(Math.max(1,Math.ceil((p.t-now)/60000)))+' دقيقة على الأذان ('+fmt(p.hm)+')');
  }
 });
}
setInterval(checkAlerts,15000);
document.addEventListener('visibilitychange',function(){if(!document.hidden){tick();checkAlerts()}});
// جلب المواقيت في الخلفية لتفعيل التنبيه من أي شاشة
setTimeout(function(){if(store.get('loc','')||store.get('city',''))loadPrayer(false);else if(location.protocol==='https:'&&navigator.permissions){navigator.permissions.query({name:'geolocation'}).then(function(s){if(s.state==='granted')loadPrayer(false)}).catch(function(){})}},300);

/* ---------- السبحة ---------- */
var PH=['سبحان الله','الحمد لله','الله أكبر','لا إله إلا الله','أستغفر الله'];
var TG=[0,33,100];
var ts={phrase:store.get('ts_phrase',PH[0]),target:+store.get('ts_target',33),count:+store.get('ts_count',0),total:+store.get('ts_total',0)};
function tsSave(){store.set('ts_phrase',ts.phrase);store.set('ts_target',ts.target);store.set('ts_count',ts.count);store.set('ts_total',ts.total)}
function tsRender(){
 $('tsCount').textContent=ts.count;$('tsLabel').textContent=ts.phrase+(ts.target?' · الهدف '+ar(ts.target):'');
 $('tsTotal').textContent='الإجمالي: '+ts.total;
 var p=$('tsPhrases');p.innerHTML='';PH.forEach(function(x){var b=document.createElement('button');b.className='chip'+(x===ts.phrase?' on':'');b.textContent=x;b.onclick=function(){ts.phrase=x;ts.count=0;$('tsCustom').value='';tsSave();tsRender()};p.appendChild(b)});
 var g=$('tsTargets');g.innerHTML='';TG.forEach(function(x){var b=document.createElement('button');b.className='chip'+(x===ts.target?' on':'');b.textContent=x?ar(x):'بدون حد';b.onclick=function(){ts.target=x;tsSave();tsRender()};g.appendChild(b)});
}
$('tsBtn').onclick=function(){
 ts.count++;ts.total++;
 if(ts.target&&ts.count>=ts.target){try{navigator.vibrate&&navigator.vibrate([150,80,150])}catch(e){}if(ts.count>ts.target)ts.count=1;else toast('أتممت '+ar(ts.target),2500)}
 else{try{navigator.vibrate&&navigator.vibrate(15)}catch(e){}}
 tsSave();tsRender();
};
$('tsReset').onclick=function(){ts.count=0;tsSave();tsRender()};
$('tsCustom').oninput=function(){var v=this.value.trim();if(v){ts.phrase=v;ts.count=0;tsSave();tsRender();$('tsCustom').focus()}};
tsRender();

/* ---------- أسماء الله الحسنى ---------- */
// المعاني والشرح من كتاب «شرح أسماء الله الحسنى في ضوء الكتاب والسنة» للدكتور سعيد بن علي بن وهف القحطاني، عبر قاعدة rn0x/Names_Of_Allah_Json
var NM=null,nmAudio=null,nmCur=null,nmOK=null;
function loadNames(){
 if(NM)return;
 fetch('data/asma-explain.json').then(function(r){return r.json()}).then(function(j){NM=j;drawNames('');
  fetch('asma/001.ogg',{method:'HEAD'}).then(function(r){nmOK=r.ok;if(nmOK)drawNames($('namesSearch').value.trim())}).catch(function(){nmOK=false})
 }).catch(function(){$('namesGrid').textContent='تعذر التحميل'});
}
function nmStop(){if(nmAudio){nmAudio.pause();nmAudio=null}document.querySelectorAll('.nm-play.on').forEach(function(b){b.classList.remove('on');b.textContent='🔊 استمع'});nmCur=null}
function nmPlayBtn(n){
 var b=document.createElement('button');b.type='button';b.className='nm-play';b.textContent='🔊 استمع';
 b.onclick=function(e){e.stopPropagation();
  if(nmCur===n.n){nmStop();return}
  nmStop();nmCur=n.n;b.classList.add('on');b.textContent='⏹ إيقاف';
  var au=new Audio('asma/'+pad(n.n,3)+'.ogg');nmAudio=au;
  au.onended=function(){if(nmCur===n.n)nmStop()};
  au.onerror=function(){nmStop();b.style.display='none'};
  var p=au.play();if(p&&p.catch)p.catch(function(){if(nmCur===n.n){nmStop();b.style.display='none'}});
 };
 return b;
}
function nmOpen(n){
 nmStop();
 var o=document.createElement('div');o.className='nm-ov';
 var p=document.createElement('div');p.className='nm-panel';
 var h=document.createElement('div');h.className='nm-h';
 h.innerHTML='<span class="i"></span><div class="n"></div><button type="button" class="nm-x" aria-label="إغلاق">×</button>';
 h.children[0].textContent=ar(n.n);h.children[1].textContent=n.a;
 var close=function(){nmStop();o.remove();document.body.style.overflow=''};
 h.children[2].onclick=close;o.onclick=function(e){if(e.target===o)close()};
 p.appendChild(h);
 if(nmOK)p.appendChild(nmPlayBtn(n));
 var add=function(t,txt,cls){var d=document.createElement('div');d.className=cls||'nm-s';var k=document.createElement('b');k.textContent=t;var v=document.createElement('p');v.textContent=txt;d.appendChild(k);d.appendChild(v);p.appendChild(d)};
 add('المعنى',n.m);
 add('الشرح والتفسير',n.e);
 if(n.r&&n.r.length)add('أسماء مشروحة معه',n.r.join('، '));
 if(n.q&&n.q.length)add('من الأدلة',n.q.join('\n'));
 var s=document.createElement('p');s.className='src';
 s.innerHTML='المصدر: «شرح أسماء الله الحسنى في ضوء الكتاب والسنة»، د. سعيد بن علي بن وهف القحطاني، ص ';
 var a=document.createElement('a');a.href=n.u;a.target='_blank';a.rel='noopener';a.textContent=ar(n.p)+' (الشاملة)';s.appendChild(a);
 s.appendChild(document.createTextNode('. عبر قاعدة rn0x/Names_Of_Allah_Json. الشرح قد يكون مختصراً عن الأصل، وبعض الأسماء يشرحها المؤلف معاً.'));
 p.appendChild(s);o.appendChild(p);document.body.appendChild(o);document.body.style.overflow='hidden';
}
function drawNames(f){
 var g=$('namesGrid');g.innerHTML='';
 var strip=function(s){return s.replace(/[\u064B-\u065F\u0670]/g,'')};
 NM.forEach(function(n){
  if(f&&strip(n.a).indexOf(strip(f))<0&&strip(n.m).indexOf(strip(f))<0)return;
  var d=document.createElement('div');d.className='nm-card';d.tabIndex=0;
  d.innerHTML='<div class="i">'+ar(n.n)+'</div><div class="n"></div><div class="e"></div>';
  d.children[1].textContent=n.a;d.children[2].textContent=n.m.length>46?n.m.slice(0,44)+'…':n.m;
  if(nmOK)d.appendChild(nmPlayBtn(n));
  d.onclick=function(){nmOpen(n)};g.appendChild(d);
 });
}
$('namesSearch').oninput=function(){if(NM)drawNames(this.value.trim())};

/* ---------- الأذكار ---------- */
var AZ=null,azId=null,azCount={};
function loadAzkar(id){
 azId=id;
 var go=function(){
  var s=AZ[id];if(!s){$('azList').textContent='غير متاح';return}
  $('azTitle').textContent=s.title;
  var key='az:'+id+':'+new Date().toDateString();
  try{azCount=JSON.parse(store.get(key,'{}'))}catch(e){azCount={}}
  var l=$('azList');l.innerHTML='';
  s.items.forEach(function(it,i){
   var need=parseInt(it.n,10)||1,left=azCount[i]!==undefined?azCount[i]:need;
   var d=document.createElement('div');d.className='zk'+(left<=0?' done':'');
   d.innerHTML='<div class="tx"></div><span class="rp"></span>';
   d.children[0].textContent=it.t.replace(/\s+/g,' ').trim();
   d.children[1].textContent=left<=0?'تم ✓':'التكرار: '+ar(left)+' / '+ar(need);
   d.onclick=function(){left=Math.max(0,left-1);azCount[i]=left;store.set(key,JSON.stringify(azCount));d.className='zk'+(left<=0?' done':'');d.children[1].textContent=left<=0?'تم ✓':'التكرار: '+ar(left)+' / '+ar(need)};
   l.appendChild(d);
  });
  $('azReset').onclick=function(){store.set(key,'{}');loadAzkar(id)};
 };
 if(AZ)go();else fetch('data/azkar.json').then(function(r){return r.json()}).then(function(j){AZ=j;go()}).catch(function(){$('azList').textContent='تعذر التحميل'});
}

/* ---------- قصص الأنبياء ---------- */
// النصوص من كتب ابن كثير عبر ويكي مصدر، والتلاوات المسجلة للشيخ نبيل العوضي من archive.org
var ST=null,curStory=null,stSpeaking=false,storyAudioEl=null;
function pauseStoryAudio(){if(storyAudioEl)storyAudioEl.pause()}
function loadStories(cb){
 if(ST)return cb();
 fetch('data/stories.json').then(function(r){return r.json()}).then(function(j){ST=j;cb()}).catch(function(){$('stList').textContent='تعذر تحميل القصص. تأكد من الإنترنت في أول مرة.'});
}
var DL_SVG='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M6 11l6 6 6-6"/><path d="M4 21h16"/></svg>';
function downloadFile(url,fname,btn){
 if(btn&&btn.disabled)return;
 var host=btn?btn.parentNode:null,old=host&&host.querySelector('.dlprog');if(old)old.remove();
 var box=document.createElement('span');box.className='dlprog';
 box.innerHTML='<span class="dlbar"><i></i></span><b>٠٪</b>';
 box.onclick=function(e){e.stopPropagation()};
 var bar=box.querySelector('i'),lab=box.querySelector('b');
 if(btn){btn.disabled=true;btn.after(box)}
 function done(){if(btn)btn.disabled=false}
 function fail(){done();lab.textContent='فشل';A.toast('التحميل ما نجحش. تأكد من النت وحاول تاني')}
 A.toast('بيتحمّل صوت القصة... تابع النسبة جنب الزرار');
 var x=new XMLHttpRequest();x.open('GET',url);x.responseType='blob';
 x.onprogress=function(e){
  if(e.lengthComputable&&e.total){var p=Math.min(100,Math.floor(e.loaded/e.total*100));bar.style.width=p+'%';lab.textContent=ar(p)+'٪';box.classList.remove('ind')}
  else{box.classList.add('ind');lab.textContent=ar((e.loaded/1048576).toFixed(1))+' م.ب'}
 };
 x.onerror=fail;x.ontimeout=fail;
 x.onload=function(){
  if(x.status!==200&&x.status!==0)return fail();
  bar.style.width='100%';box.classList.remove('ind');lab.textContent=ar(100)+'٪ ✓';done();
  var u=URL.createObjectURL(x.response),a=document.createElement('a');a.href=u;a.download=fname;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(u);a.remove()},4000);
  A.toast('خلص التحميل ✓');
 };
 x.send();
}
function stBadges(s){
 var b=document.createElement('div');b.className='stbadges';
 if(s.audioLocal){var m0=document.createElement('span');m0.className='badge';m0.textContent='صوت آية المولّد (قراءة آلية)';b.appendChild(m0)}
 else if(s.audio){var m1=document.createElement('span');m1.className='badge';m1.textContent='تلاوة مسجلة بصوت الشيخ نبيل العوضي';b.appendChild(m1)}
 var m2=document.createElement('span');m2.className='badge';m2.textContent='قراءة آلية بصوت الجهاز';b.appendChild(m2);
 return b;
}
function renderStoriesList(){
 var l=$('stList');l.innerHTML='';
 ST.forEach(function(s){
  var d=document.createElement('div');d.className='zk stcard';
  var n=document.createElement('div');n.className='stn';n.textContent=s.name;d.appendChild(n);
  d.appendChild(stBadges(s));
  d.onclick=function(){location.hash='#stories/'+s.id};
  l.appendChild(d);
 });
}
function showStoriesList(){
 curStory=null;stSpeaking=false;stSpeakState();pauseStoryAudio();
 $('storyPage').hidden=true;$('stList').hidden=false;$('stSrc').hidden=false;$('stAll').hidden=true;
 renderStoriesList();
}
function stSpeakState(){var b=$('storySpeak');if(b)b.classList.toggle('on',stSpeaking)}
function openStory(id){
 var s=ST.filter(function(x){return x.id===id})[0];
 if(!s){showStoriesList();return}
 curStory=s;stSpeaking=false;stSpeakState();pauseStoryAudio();
 $('stList').hidden=true;$('stSrc').hidden=true;$('storyPage').hidden=false;$('stAll').hidden=false;
 $('storyName').textContent=s.name;
 var ab=$('storyAudio');ab.innerHTML='';
 var src=s.audioLocal||s.audio;
 if(src){
  var p=document.createElement('p');p.className='small';
  p.textContent=s.audioLocal?'الصوت المولّد للقصة (صوت آية المولّد، مش شيخ):':'تلاوة مسجلة بصوت الشيخ نبيل العوضي (من أرشيف الإنترنت archive.org):';
  ab.appendChild(p);
  ab.appendChild(buildStoryPlayer(src));
  if(s.audioLocal){
   var dl2=document.createElement('button');dl2.className='storydl';
   dl2.textContent='تحميل الصوت للجهاز';
   dl2.onclick=function(){downloadFile(s.audioLocal,s.id+'.ogg',dl2)};
   ab.appendChild(dl2);
  }
 }
 var t=$('storyText');t.innerHTML='';
 s.text.split('\n\n').forEach(function(par){
  if(par.indexOf('## ')===0){
   var lines=par.split('\n');
   var h=document.createElement('h4');h.textContent=lines[0].replace(/^## /,'');t.appendChild(h);
   var rest=lines.slice(1).join(' ').trim();
   if(rest){var p0=document.createElement('p');p0.textContent=rest;t.appendChild(p0)}
  }else{var p1=document.createElement('p');p1.textContent=par;t.appendChild(p1)}
 });
 window.scrollTo(0,0);
}
$('storySpeak').onclick=function(){
 if(stSpeaking){A.stopSpeak();stSpeaking=false;stSpeakState();return}
 if(!curStory)return;
 pauseStoryAudio();
 var ok=A.speakText(curStory.text.replace(/^## /gm,''),function(){stSpeaking=false;stSpeakState()});
 if(ok){stSpeaking=true;stSpeakState()}
};
$('stAll').onclick=function(){location.hash='#stories'};

/* مشغل صوت القصة بشريط تقديم وترجيع */
function fmtT(sec){
 sec=Math.max(0,Math.floor(sec||0));
 var m=Math.floor(sec/60),s=sec%60;
 return m+':'+(s<10?'0':'')+s;
}
function buildStoryPlayer(src){
 var a=new Audio();a.preload='metadata';a.src=src;storyAudioEl=a;
 var wrap=document.createElement('div');wrap.className='aplayer';
 var play=document.createElement('button');play.className='speak';play.setAttribute('aria-label','تشغيل/إيقاف');
 var SVG_ON='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M7 4h4v16H7zM13 4h4v16h-4z"/></svg>';
 var SVG_OFF='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
 play.innerHTML=SVG_OFF;
 var back=document.createElement('button');back.className='hbtn skip';back.textContent='‹ ١٠ ث';
 var seek=document.createElement('input');seek.type='range';seek.min=0;seek.max=1000;seek.value=0;seek.setAttribute('aria-label','شريط التقديم');
 var tm=document.createElement('span');tm.className='t';tm.textContent='0:00 / 0:00';
 var fwd=document.createElement('button');fwd.className='hbtn skip';fwd.textContent='١٠ ث ›';
 wrap.appendChild(back);wrap.appendChild(play);wrap.appendChild(seek);wrap.appendChild(tm);wrap.appendChild(fwd);
 var scrub=false;
 play.onclick=function(){if(a.paused){A.stopSpeak();stSpeaking=false;stSpeakState();a.play().catch(function(){})}else a.pause()};
 a.onplay=function(){play.innerHTML=SVG_ON;play.classList.add('on')};
 a.onpause=function(){play.innerHTML=SVG_OFF;play.classList.remove('on')};
 a.onended=function(){play.innerHTML=SVG_OFF;play.classList.remove('on')};
 a.ontimeupdate=function(){if(!scrub){seek.value=a.duration?Math.round(a.currentTime/a.duration*1000):0}tm.textContent=fmtT(a.currentTime)+' / '+fmtT(a.duration)};
 a.onloadedmetadata=function(){tm.textContent=fmtT(a.currentTime)+' / '+fmtT(a.duration)};
 seek.oninput=function(){scrub=true;if(a.duration)tm.textContent=fmtT(seek.value/1000*a.duration)+' / '+fmtT(a.duration)};
 seek.onchange=function(){if(a.duration)a.currentTime=seek.value/1000*a.duration;scrub=false};
 back.onclick=function(){a.currentTime=Math.max(0,a.currentTime-10)};
 fwd.onclick=function(){if(a.duration)a.currentTime=Math.min(a.duration,a.currentTime+10)};
 return wrap;
}

/* ---------- النوتة ---------- */
var NOTES=null,curNote=null,ntTimer=null;
function ntLoad(){if(NOTES)return;try{NOTES=JSON.parse(store.get('notes','[]'))}catch(e){NOTES=[]}if(!Array.isArray(NOTES))NOTES=[]}
function ntSaveAll(){store.set('notes',JSON.stringify(NOTES))}
function ntEsc(s){return (s||'').replace(/\s+/g,' ').trim()}
function renderNotes(f){
 ntLoad();
 var l=$('ntList');l.innerHTML='';
 var list=NOTES.slice().sort(function(x,y){return y.updated-x.updated});
 var found=0;
 list.forEach(function(n){
  if(f&&(ntEsc(n.title).indexOf(f)<0&&ntEsc(n.body).indexOf(f)<0))return;
  found++;
  var d=document.createElement('div');d.className='ntc';
  var t=document.createElement('div');t.className='t';t.textContent=ntEsc(n.title)||'بدون عنوان';d.appendChild(t);
  var p=document.createElement('div');p.className='p';p.textContent=ntEsc(n.body);d.appendChild(p);
  var dt=document.createElement('div');dt.className='d';dt.textContent=new Date(n.updated).toLocaleString('ar-EG',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'});d.appendChild(dt);
  d.onclick=function(){location.hash='#notes/'+n.id};
  l.appendChild(d);
 });
 if(!found)l.innerHTML='<p class="small" style="text-align:center;margin-top:30px">'+(f?'مفيش نوتة بتطابق البحث':'مفيش نوت لسه. دوس «+ جديدة» وابدأ اكتب')+'</p>';
}
function openNote(id){
 ntLoad();
 var n=NOTES.filter(function(x){return x.id===id})[0];
 if(!n){showNotesList();return}
 curNote=n;
 $('ntListWrap').hidden=true;$('ntEditor').hidden=false;$('ntAdd').hidden=true;
 $('ntTitle').value=n.title||'';$('ntBody').value=n.body||'';
 $('ntSaved').textContent=n.updated?'آخر حفظ: '+new Date(n.updated).toLocaleString('ar-EG',{hour:'numeric',minute:'2-digit'}):'';
 window.scrollTo(0,0);
}
function showNotesList(){
 curNote=null;
 $('ntEditor').hidden=true;$('ntListWrap').hidden=false;$('ntAdd').hidden=false;
 renderNotes($('ntSearch').value.trim());
}
function ntCommit(){
 if(!curNote)return;
 curNote.title=$('ntTitle').value;curNote.body=$('ntBody').value;curNote.updated=Date.now();
 ntSaveAll();
 $('ntSaved').textContent='اتحفظت '+new Date(curNote.updated).toLocaleString('ar-EG',{hour:'numeric',minute:'2-digit',second:'2-digit'});
}
function ntAuto(){clearTimeout(ntTimer);ntTimer=setTimeout(ntCommit,400)}
$('ntTitle').oninput=ntAuto;$('ntBody').oninput=ntAuto;
$('ntAdd').onclick=function(){
 ntLoad();
 var n={id:'n'+Date.now().toString(36),title:'',body:'',updated:Date.now()};
 NOTES.push(n);ntSaveAll();location.hash='#notes/'+n.id;
 setTimeout(function(){$('ntTitle').focus()},100);
};
$('ntDone').onclick=function(){ntCommit();location.hash='#notes'};
$('ntDel').onclick=function(){
 if(!curNote)return;
 if(!confirm('تمسح النوتة دي نهائي؟'))return;
 NOTES=NOTES.filter(function(x){return x.id!==curNote.id});ntSaveAll();curNote=null;
 location.hash='#notes';toast('اتمسحت النوتة');
};
$('ntShare').onclick=function(){
 if(!curNote)return;ntCommit();
 var txt=(curNote.title?curNote.title+'\n\n':'')+curNote.body;
 if(navigator.share){navigator.share({title:curNote.title||'نوتة',text:txt}).catch(function(){})}
 else if(navigator.clipboard){navigator.clipboard.writeText(txt).then(function(){toast('اتنسخت النوتة')}).catch(function(){toast('مش قادر أنسخ')})}
 else toast('المشاركة مش مدعومة في المتصفح ده');
};
$('ntSearch').oninput=function(){renderNotes(this.value.trim())};

/* ---------- القبلة ---------- */
var KAABA={lat:21.422487,lon:39.826206},qBearing=null,qHeading=null;
function localBearing(lat,lon){
 var r=Math.PI/180,p1=lat*r,p2=KAABA.lat*r,dl=(KAABA.lon-lon)*r;
 var y=Math.sin(dl)*Math.cos(p2),x=Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl);
 return (Math.atan2(y,x)/r+360)%360;
}
function showQibla(){
 if(qBearing===null)return;
 $('qDeg').textContent=ar(Math.round(qBearing))+'°';
 var rot=qBearing-(qHeading||0);
 $('needle').style.transform='rotate('+rot+'deg)';
 $('qInfo').textContent=qHeading===null?'السهم يشير للقبلة بالنسبة للشمال (أعلى الشاشة = الشمال).':'السهم يتحرك مع اتجاه الجهاز. لما السهم يبقى لأعلى فأنت في اتجاه القبلة.';
}
function loadQibla(lat,lon){
 qBearing=localBearing(lat,lon);showQibla();
 fetch('https://api.aladhan.com/v1/qibla/'+lat+'/'+lon).then(function(r){return r.json()}).then(function(j){if(j&&j.data&&typeof j.data.direction==='number'){qBearing=j.data.direction;showQibla()}}).catch(function(){});
}
function startCompass(){
 var h=function(e){
  var v=typeof e.webkitCompassHeading==='number'?e.webkitCompassHeading:(e.absolute&&e.alpha!==null?360-e.alpha:null);
  if(v!==null){qHeading=v;showQibla()}
 };
 window.addEventListener('deviceorientationabsolute',h,true);window.addEventListener('deviceorientation',h,true);
}
$('qCompass').onclick=function(){
 if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){DeviceOrientationEvent.requestPermission().then(function(s){if(s==='granted'){startCompass();$('qCompass').hidden=true}})}
 else{startCompass();$('qCompass').hidden=true}
};
function openQibla(){
 getLoc(false).then(function(l){loadQibla(l.lat,l.lon)}).catch(function(){$('qInfo').textContent='نحتاج إذن الموقع لتحديد القبلة. اسمح به من المتصفح (يحتاج https).'});
 if(typeof DeviceOrientationEvent!=='undefined'){if(DeviceOrientationEvent.requestPermission)$('qCompass').hidden=false;else{startCompass()}}
}

/* ---------- ربط الشاشات ---------- */
window.Extras={times:function(){return times},show:function(v,h){
 if(v==='prayer'&&!times.length)loadPrayer(false);
 if(v==='prayer')renderPrayer();
 if(v==='names')loadNames();
 if(v==='azkar'){var m=h.match(/azkar\/(\d+)/);loadAzkar(m?m[1]:'27')}
 if(v==='qibla')openQibla();
 if(v==='tasbeeh')tsRender();
 if(v==='stories'){var ms=h.match(/stories\/([a-z]+)/);loadStories(function(){ms?openStory(ms[1]):showStoriesList()})}
 else{pauseStoryAudio();if(stSpeaking){A.stopSpeak();stSpeaking=false;stSpeakState()}}
 if(v==='notes'){var mn=h.match(/notes\/([a-z0-9]+)/);if(mn){ntLoad();var nn=NOTES.filter(function(x){return x.id===mn[1]})[0];nn?openNote(mn[1]):showNotesList()}else{if(curNote)ntCommit();showNotesList()}}
}};
// الصفحة الرئيسية: لو الموقع محفوظ نعرض الصلاة القادمة
if(!store.get('loc','')&&!store.get('city','')&&!($('heroNext').textContent==='')){$('heroNext').textContent='افتح «مواقيت الصلاة» وفعّل الموقع لتظهر الصلاة القادمة'}
Extras.show(location.hash.replace('#','').split('/')[0].split('?')[0]||'home',location.hash.replace('#',''));
})();
