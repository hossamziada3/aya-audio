/* مواقيت الصلاة (الموقع + المدينة) + شريط الصلاة القادمة + التنبيه + صوت الأذكار */
(function(){
'use strict';
var A=window.App,$=A.$,ar=A.ar,store=A.store,toast=A.toast;
if(!A||!$('v-prayer'))return;
var NAMES={Fajr:'الفجر',Sunrise:'الشروق',Dhuhr:'الظهر',Asr:'العصر',Maghrib:'المغرب',Isha:'العشاء'};
var KEYS=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
function pad2(n){return (n<10?'0':'')+n}
function ddmmyyyy(d){return pad2(d.getDate())+'-'+pad2(d.getMonth()+1)+'-'+d.getFullYear()}
function fmt(hm){var h=+hm.split(':')[0],m=hm.split(':')[1],s=h>=12?'م':'ص';h=h%12||12;return ar(h)+':'+ar(m)+'\u00a0'+s}
function hms(ms){var s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);s=s%60;return ar(pad2(h))+':'+ar(pad2(m))+':'+ar(pad2(s))}
function jget(k){try{return JSON.parse(store.get(k,''))}catch(e){return null}}
store.set('notif','0'); /* نوقف التنبيه القديم؛ التنبيه الجديد هنا */

var place=jget('sl_place'); /* {lat,lon,label} أو {city,country,label} */
var times=[],status='idle';

/* ---------- واجهة ---------- */
var page=$('v-prayer').querySelector('main.page');
['nextCard','prayerMeta','prayerList','cityBox'].forEach(function(id){var e=$(id);if(e)e.hidden=true});
var oldNotif=$('notifToggle')&&$('notifToggle').closest('.card');if(oldNotif)oldNotif.hidden=true;
var oldBtn=$('locBtn');if(oldBtn)oldBtn.hidden=true;
var box=document.createElement('div');box.id='slBox';
box.innerHTML=
'<div class="card big"><div class="small">الصلاة القادمة</div><div class="nm" id="slName">—</div><div class="count" id="slCount">--:--:--</div></div>'+
'<div class="meta" id="slMeta" role="status"></div>'+
'<div id="slList" class="plist"></div>'+
'<div class="card" id="slLoc"><b>الموقع</b>'+
' <p class="small">اضغط الزر وسيطلب المتصفح إذن معرفة موقعك لحساب المواقيت بدقة. الموقع يبقى على جهازك ولا يُحفظ عندنا.</p>'+
' <button id="slGeo" class="btn">📍 استخدم موقعي</button>'+
' <p class="small" style="margin-top:12px">أو اختر مدينتك يدويًا:</p>'+
' <div class="frm"><input id="slCity" placeholder="المدينة" autocomplete="off"><input id="slCountry" list="slCountries" placeholder="الدولة" autocomplete="off"><button id="slGo" class="btn">عرض</button></div>'+
' <datalist id="slCountries"><option>Egypt</option><option>Saudi Arabia</option><option>United Arab Emirates</option><option>Kuwait</option><option>Qatar</option><option>Bahrain</option><option>Oman</option><option>Jordan</option><option>Palestine</option><option>Lebanon</option><option>Syria</option><option>Iraq</option><option>Yemen</option><option>Sudan</option><option>Libya</option><option>Tunisia</option><option>Algeria</option><option>Morocco</option><option>Turkey</option><option>United Kingdom</option><option>United States</option><option>Germany</option><option>France</option><option>Pakistan</option><option>Indonesia</option><option>Malaysia</option></datalist>'+

'</div>'+
'<div class="card"><b>التنبيه قبل الأذان</b>'+
' <label class="sw" style="margin-top:8px"><input type="checkbox" id="slNotif"> <span>فعّل التنبيه قبل كل صلاة</span></label>'+
' <label class="small" style="display:block;margin-top:10px">قبل الأذان بـ <select id="slLead"></select></label>'+
' <div class="small" id="slNState"></div>'+
' <button id="slTest" class="btn ghost">جرّب التنبيه الآن</button>'+
' <p class="note">يعمل والموقع مفتوح (حتى في تبويب خلفي) بعد السماح بالإشعارات. لو الإشعارات غير مسموحة سيظهر تنبيه داخل الصفحة مع صوت واهتزاز. للتنبيه والموقع مقفول: ثبّت الموقع على الشاشة الرئيسية (على آيفون يلزم iOS 16.4 أو أحدث)، ولا يضمنه أي موقع ويب بنسبة ١٠٠٪ مثل تطبيقات الموبايل.</p>'+
'</div>'+
'<p class="src">المصدر: Aladhan API (aladhan.com). طريقة الحساب من الإعدادات.</p>';
page.insertBefore(box,page.firstChild);
var lead=$('slLead');[5,10,15,20,30,45,60].forEach(function(m){var o=document.createElement('option');o.value=m;o.textContent=ar(m)+' دقيقة';lead.appendChild(o)});
lead.value=store.get('sl_lead','15');
lead.onchange=function(){store.set('sl_lead',lead.value)};

/* شريط ثابت */
var bar=document.createElement('a');bar.id='slBar';bar.href='#prayer';
bar.innerHTML='<span id="slBarT">جاري تحديد الصلاة القادمة…</span>';
var alertEl=document.createElement('div');alertEl.id='slAlert';alertEl.hidden=true;alertEl.innerHTML='<div id="slAlertT"></div><div id="slAlertB"></div><button type="button" id="slAlertX" aria-label="إغلاق">×</button>';document.body.insertBefore(alertEl,document.body.firstChild);
var alertTimer;function showAlert(t,b){$('slAlertT').textContent=t;$('slAlertB').textContent=b;alertEl.hidden=false;clearTimeout(alertTimer);alertTimer=setTimeout(function(){alertEl.hidden=true},30000)}
$('slAlertX').onclick=function(){alertEl.hidden=true};
document.body.insertBefore(bar,document.body.firstChild);document.body.classList.add('hasbar');
function syncH(){document.documentElement.style.setProperty('--slh',bar.offsetHeight+'px')}
if(window.ResizeObserver)new ResizeObserver(syncH).observe(bar);window.addEventListener('resize',syncH);setTimeout(syncH,0);

/* ---------- الموقع ---------- */
function setMeta(t,err){var m=$('slMeta');m.textContent=t;m.className='meta'+(err?' slerr':'')}
function clearPlace(){
 place=null;times=[];todayDay=null;lastN=0;status='idle';tzName='';
 store.set('sl_place','');store.set('loc','');
 $('slList').innerHTML='';$('slName').textContent='—';$('slCount').textContent='--:--:--';
 $('slBarT').textContent='حدد موقعك لعرض الصلاة القادمة';
}
function geoErr(e,auto){
 var msg=e&&e.code===1?'تم رفض إذن الموقع. المواقيت تحتاج موقعك: اضغط «استخدم موقعي» واسمح به، أو اسمح به من إعدادات المتصفح (أيقونة القفل بجانب العنوان)، أو اختر مدينتك يدويًا من الأسفل.':
  e&&e.code===3?'انتهت مهلة تحديد الموقع. جرّب مرة أخرى أو اختر مدينتك يدويًا.':'تعذر تحديد موقعك. اختر مدينتك يدويًا من الأسفل.';
 if(!place||auto===false)setMeta(msg,1);
}
function requestGeo(userTap,quiet){
 if(!window.isSecureContext||!navigator.geolocation){if(userTap||!place)setMeta('المتصفح لا يدعم تحديد الموقع هنا. اختر مدينتك من الأسفل.',1);return}
 if(userTap)setMeta('بنحدد موقعك… اسمح للمتصفح بذلك عند ظهور الطلب.');
 navigator.geolocation.getCurrentPosition(function(p){
  var lat=+p.coords.latitude.toFixed(4),lon=+p.coords.longitude.toFixed(4);
  var moved=!place||!place.lat||Math.abs(place.lat-lat)>0.05||Math.abs(place.lon-lon)>0.05;
  place={lat:lat,lon:lon,src:'gps',label:moved?'':(place.label||'')};
  store.set('loc',JSON.stringify({lat:lat,lon:lon,t:Date.now()}));
  savePlace();loadTimes();if(!place.label)labelPlace();
 },function(e){if(e&&e.code===1&&place&&!place.city){clearPlace();geoErr(e,false)}else if(userTap||!place)geoErr(e,false)},{enableHighAccuracy:false,timeout:20000,maximumAge:userTap?600000:300000});
}
$('slGeo').onclick=function(){
 if(place&&place.city){place=null;savePlace();store.set('sl_place','')}
 requestGeo(true);
};
$('slGo').onclick=function(){
 var c=$('slCity').value.trim(),k=$('slCountry').value.trim();
 if(!c||!k){setMeta('اكتب المدينة والدولة (بالإنجليزية يفضّل).',1);return}
 place={city:c,country:k,label:c+'، '+k};savePlace();loadTimes();
};
function savePlace(){store.set('sl_place',JSON.stringify(place))}
function labelPlace(){
 if(!place||!place.lat)return;
 var p0=place;
 fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=ar&latitude='+place.lat+'&longitude='+place.lon).then(function(r){return r.json()}).then(function(j){
  var l=[j.city||j.locality||j.principalSubdivision,j.countryName].filter(Boolean).join('، ');
  if(l&&place===p0){place.label=l;savePlace();metaOK()}
 }).catch(function(){});
}
/* ---------- المواقيت ---------- */
function fetchDay(d){
 var m=store.get('method',5),key='sl2:'+(place.city?place.city+place.country:place.lat+','+place.lon)+':'+m+':'+ddmmyyyy(d);
 var c=jget(key);if(c)return Promise.resolve(c);
 var url=place.city?'https://api.aladhan.com/v1/timingsByCity/'+ddmmyyyy(d)+'?city='+encodeURIComponent(place.city)+'&country='+encodeURIComponent(place.country)+'&method='+m
  :'https://api.aladhan.com/v1/timings/'+ddmmyyyy(d)+'?latitude='+place.lat+'&longitude='+place.lon+'&method='+m;
 return fetch(url).then(function(r){return r.json().then(function(j){if(!r.ok||!j.data||!j.data.timings)throw new Error(j&&j.data&&String(j.data)||'bad');return j})}).then(function(j){
  var o={timings:j.data.timings,date:j.data.date.gregorian.date,tz:j.data.meta.timezone};store.set(key,JSON.stringify(o));return o});
}
/* ts من Aladhan هو منتصف الليل UTC ليوم الطلب؛ نعوّض فرق المنطقة الزمنية للمكان */
function tzOff(tz,ms){
 var parts=new Intl.DateTimeFormat('en-US',{timeZone:tz,hour12:false,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}).formatToParts(new Date(ms));
 var g={};parts.forEach(function(p){g[p.type]=+p.value});var h=g.hour===24?0:g.hour;
 return Date.UTC(g.year,g.month-1,g.day,h,g.minute,g.second)-Math.floor(ms/1000)*1000;
}
/* منتصف ليل المكان (بتوقيت UTC) لليوم المطلوب، من تاريخ الطلب ومنطقة المكان */
function fixTs(o){
 var p=o.date.split('-'),g=Date.UTC(+p[2],+p[1]-1,+p[0]);
 try{var off=tzOff(o.tz,g);off=tzOff(o.tz,g-off);return g-off}catch(e){return g}
}
function buildFixed(o,d){var base=fixTs(o);return KEYS.map(function(k){var hm=o.timings[k].split(' ')[0].split(':');return {k:k,t:base+(+hm[0]*60+ +hm[1])*60000,hm:hm[0]+':'+hm[1]}})}
var tzName='';
function loadTimes(){
 if(!place){return}
 status='loading';setMeta('بنجيب مواقيت اليوم…');
 var d=new Date(),d2=new Date(d.getTime()+86400000),d0=new Date(d.getTime()-86400000);
 Promise.all([fetchDay(d0),fetchDay(d),fetchDay(d2)]).then(function(r){
  tzName=r[1].tz;times=buildFixed(r[0],d0).concat(buildFixed(r[1],d),buildFixed(r[2],d2));status='ok';
  todayDay=r[1];lastN=0;metaOK();renderList(r[1]);tick();
 }).catch(function(){
  status='err';
  setMeta('تعذر جلب المواقيت (تأكد من الإنترنت أو من كتابة المدينة والدولة بالإنجليزية). جرّب مرة أخرى أو غيّر المدينة.',1);
  $('slBarT').textContent='تعذر تحميل المواقيت — اضغط لإعادة المحاولة';
 });
}
function placeName(){return place.label||(place.lat?(Math.abs(place.lat).toFixed(2)+(place.lat>=0?'°N ':'°S ')+Math.abs(place.lon).toFixed(2)+(place.lon>=0?'°E':'°W')):'')}
function metaOK(){setMeta('📍 المواقيت لـ '+placeName()+(tzName?' · '+tzName:''))}
function renderList(day){
 var l=$('slList');l.innerHTML='';
 var n=nextP();
 var base=fixTs(day);
 KEYS.forEach(function(k){
  var hm=day.timings[k].split(' ')[0].split(':'),t=base+(+hm[0]*60+ +hm[1])*60000;
  var d=document.createElement('div');d.className='prow'+(k==='Sunrise'?' sun':'')+(n&&n.k===k&&n.t===t?' next':'');
  d.innerHTML='<span>'+NAMES[k]+'</span><b>'+fmt(hm[0]+':'+hm[1])+'</b>';l.appendChild(d);
 });
}
function nextP(){var now=Date.now();for(var i=0;i<times.length;i++){if(times[i].k!=='Sunrise'&&times[i].t>now)return times[i]}return null}
var lastN=0,todayDay=null;
function tick(){
 var bt=$('slBarT');
 if(!times.length){
  if(!place){bt.textContent='حدد موقعك لعرض الصلاة القادمة';}
  return;
 }
 var n=nextP();
 if(!n){loadTimes();return}
 var left=n.t-Date.now();
 $('slName').textContent=NAMES[n.k];$('slCount').textContent=hms(left);
 bt.innerHTML='<b></b><i></i>';bt.firstChild.textContent=NAMES[n.k]+' '+fmt(n.hm);bt.lastChild.textContent='\u00b7\u00a0بعد\u00a0'+hms(left);bt.lastChild.style.marginInlineStart='14px';
 var hn=$('heroNext');if(hn)hn.textContent='الصلاة القادمة: '+NAMES[n.k]+' · '+fmt(n.hm)+' · بعد '+hms(left);
 if(lastN!==n.t){lastN=n.t;if(todayDay)renderList(todayDay)}
}
setInterval(tick,1000);

/* ---------- التنبيه ---------- */
function nSupported(){return 'Notification' in window}
function nState(){
 var el=$('slNState'),on=$('slNotif').checked;
 if(!on){el.textContent='التنبيه متوقف.';return}
 if(!nSupported()){el.textContent='المتصفح لا يدعم الإشعارات. سيظهر تنبيه داخل الصفحة مع صوت واهتزاز.';return}
 var p=Notification.permission;
 el.textContent=p==='granted'?'الإشعارات مسموحة. التنبيه قبل الأذان بـ '+ar(lead.value)+' دقيقة.':p==='denied'?'الإشعارات محظورة من إعدادات المتصفح. سيظهر تنبيه داخل الصفحة بدلًا منها.':'اسمح بالإشعارات عند ظهور الطلب.';
}
function askPerm(cb){
 if(nSupported()&&Notification.permission==='default'){try{var r=Notification.requestPermission(function(){});if(r&&r.then)r.then(function(){nState();cb&&cb()});else{nState();cb&&cb()}}catch(e){cb&&cb()}}
 else cb&&cb();
}
$('slNotif').checked=store.get('sl_notif','0')==='1';
$('slNotif').onchange=function(){store.set('sl_notif',this.checked?'1':'0');if(this.checked)askPerm();nState();checkAlerts()};
lead.addEventListener('change',function(){nState();});
nState();
var actx;
function beep(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state!=='running')actx.resume();var o=actx.createOscillator(),g=actx.createGain();o.connect(g);g.connect(actx.destination);o.frequency.value=660;g.gain.setValueAtTime(.15,actx.currentTime);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+1.2);o.start();o.stop(actx.currentTime+1.2)}catch(e){}}
function fire(title,body){
 showAlert(title,body);beep();
 try{if(navigator.vibrate)navigator.vibrate([250,120,250])}catch(e){}
 if(nSupported()&&Notification.permission==='granted'){
  var opts={body:body,icon:'icons/icon-192.png',tag:'prayer-'+title,lang:'ar',dir:'rtl',vibrate:[200,100,200],data:{url:'./#prayer'}};
  var viaNew=function(){try{new Notification(title,opts)}catch(e){}};
  if('serviceWorker' in navigator){navigator.serviceWorker.getRegistration().then(function(r){if(r)return r.showNotification(title,opts);viaNew()}).catch(viaNew)}
  else viaNew();
 }
}
function checkAlerts(){
 if(store.get('sl_notif','0')!=='1'||!times.length)return;
 var now=Date.now(),L=(+lead.value||15)*60000;
 times.forEach(function(p){
  if(p.k==='Sunrise')return;
  if(now>=p.t-L&&now<p.t){
   var key='slnt:'+p.t+':'+lead.value;if(store.get(key,''))return;store.set(key,'1');
   var mins=Math.max(1,Math.ceil((p.t-now)/60000));
   fire((mins<=20?'اقتربت صلاة ':'الصلاة الجاية: ')+NAMES[p.k],'باقي\u00a0'+ar(mins)+'\u00a0دقيقة على الأذان ('+fmt(p.hm)+')');
  }
 });
}
setInterval(checkAlerts,10000);
document.addEventListener('visibilitychange',function(){if(!document.hidden){tick();checkAlerts()}});
$('slTest').onclick=function(){askPerm(function(){nState();fire('الصلاة الجاية: (تجربة)','هكذا سيظهر التنبيه قبل الأذان بـ '+ar(lead.value)+' دقيقة')})};
bar.addEventListener('click',function(){if(status==='err')loadTimes()});

/* ---------- البدء ---------- */
(function(){
 var secure=window.isSecureContext&&navigator.geolocation;
 var neutral=function(){$('slBarT').textContent='حدد موقعك لعرض الصلاة القادمة';setMeta('المواقيت تحتاج موقعك. اضغط «استخدم موقعي» واسمح للمتصفح، أو اختر مدينتك من الأسفل.')};
 var start=function(state){
  if(state==='denied'&&place&&!place.city){clearPlace();geoErr({code:1},false);return}
  if(place)loadTimes();else if(state==='denied')geoErr({code:1},false);else neutral();
  if(secure&&state!=='denied'&&!(place&&place.city))requestGeo(false);
 };
 if(secure&&navigator.permissions&&navigator.permissions.query)navigator.permissions.query({name:'geolocation'}).then(function(st){start(st.state)}).catch(function(){start('unknown')});
 else start('unknown');
})();
document.addEventListener('visibilitychange',function(){if(!document.hidden&&place&&!place.city&&Date.now()-((jget('loc')||{}).t||0)>600000)requestGeo(false)});

/* ---------- صوت الأذكار ---------- */
var AZORDER=['27','28','25'],azOff=null,cur=null,curBtn=null,au=new Audio();
au.preload='none';
function offsets(cb){
 if(azOff)return cb(azOff);
 fetch('data/azkar.json').then(function(r){return r.json()}).then(function(j){var o={},n=0;AZORDER.forEach(function(k){o[k]=n;n+=j[k].items.length});azOff=o;cb(o)});
}
function stopAz(){au.pause();if(curBtn){curBtn.textContent='🔊 استمع';curBtn.classList.remove('on')}cur=null;curBtn=null}
au.onended=stopAz;
au.onerror=function(){var b=curBtn;stopAz();toast('تعذر تشغيل الصوت. تأكد من الاتصال بالإنترنت.');};
var azOK=null;
function decorate(){
 var l=$('azList');if(!l)return;
 if(azOK===null){fetch('adhkar/001.ogg',{method:'HEAD'}).then(function(r){azOK=r.ok;if(azOK)decorate()}).catch(function(){azOK=false});return}
 if(!azOK)return;var m=location.hash.match(/azkar\/(\d+)/),id=m?m[1]:'27';
 offsets(function(o){
  if(o[id]===undefined)return;
  [].forEach.call(l.querySelectorAll('.zk'),function(z,i){
   if(z.querySelector('.azplay'))return;
   var b=document.createElement('button');b.type='button';b.className='azplay';b.textContent='🔊 استمع';
   var num=pad3(o[id]+i+1);b.dataset.n=num;
   b.onclick=function(ev){ev.stopPropagation();
    if(cur===num){stopAz();return}
    stopAz();cur=num;curBtn=b;b.textContent='⏹ إيقاف';b.classList.add('on');
    au.src='adhkar/'+num+'.ogg';var p=au.play();if(p&&p.catch)p.catch(function(){if(cur===num){stopAz();toast('تعذر تشغيل الصوت.')}});
   };
   z.appendChild(b);
  });
 });
}
function pad3(n){return ('00'+n).slice(-3)}
var azl=$('azList');
if(azl){new MutationObserver(function(){decorate()}).observe(azl,{childList:true});}
window.addEventListener('hashchange',function(){stopAz()});
})();
