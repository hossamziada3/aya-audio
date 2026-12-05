(function(){
'use strict';
var $=function(i){return document.getElementById(i)};
var AR='٠١٢٣٤٥٦٧٨٩';
function ar(n){return String(n).replace(/\d/g,function(d){return AR[d]})}
function pad(n,l){n=String(n);while(n.length<l)n='0'+n;return n}
var store={get:function(k,d){try{var v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
var RECITERS=[
 ['Alafasy_128kbps','مشاري العفاسي'],
 ['Maher_AlMuaiqly_64kbps','ماهر المعيقلي'],
 ['Abdurrahmaan_As-Sudais_192kbps','عبد الرحمن السديس'],
 ['Saood_ash-Shuraym_128kbps','سعود الشريم'],
 ['Husary_128kbps','محمود خليل الحصري'],
 ['Minshawy_Murattal_128kbps','محمد صديق المنشاوي (مرتل)'],
 ['Abdul_Basit_Murattal_192kbps','عبد الباسط عبد الصمد (مرتل)'],
 ['Abu_Bakr_Ash-Shaatree_128kbps','أبو بكر الشاطري'],
 ['Hudhaify_128kbps','علي الحذيفي']
];
var TAFSIRS=[[16,'التفسير الميسر'],[91,'تفسير السعدي'],[14,'تفسير ابن كثير'],[15,'تفسير الطبري'],[90,'تفسير القرطبي'],[93,'التفسير الوسيط (طنطاوي)'],[94,'تفسير البغوي']];
var TAF_AUDIO_BASE='https://hossamziada3.github.io/aya-audio/audio/';
var TMAP=null,tmapP=null;
function loadTmap(cb){
 if(TMAP){cb();return}
 if(!tmapP)tmapP=fetch('data/tafsir-map.json').then(function(r){return r.json()}).then(function(m){TMAP=m}).catch(function(){tmapP=null});
 tmapP.then(function(){TMAP?cb():toast('تعذر تحميل بيانات التفسير الصوتي')});
}
function tafClip(s,a){ /* أكبر بداية مقطع <= الآية */
 var arr=TMAP&&TMAP[String(s)];if(!arr)return null;
 var st=null;for(var i=0;i<arr.length;i++){if(arr[i]<=a)st=arr[i];else break}
 return st;
}
function tafClipEnd(s,st){
 var arr=TMAP[String(s)],nx=null;
 for(var i=0;i<arr.length;i++){if(arr[i]>st){nx=arr[i];break}}
 return nx?nx-1:surahs[s-1][2];
}
function tafUrl(s,st){return TAF_AUDIO_BASE+pad(s,3)+'/'+pad(st,3)+'.ogg'}
var TAF_FULL_URL='https://archive.org/download/quran-tafsir-muyassar-charon-ar/tafsir-all.zip'; /* لما صوت التفسير المولّد يترفع: حط لينك التحميل الكامل هنا */
var GH={},ghHit=-1,RES_KEY='resume',Q,META,surahs,page=1,sel=null,queue=[],qi=-1,qCont=false,player=$('player'),cache={},mushafReady=false,wcache={};
window.App={$:$,ar:ar,store:store,RECITERS:RECITERS,TAFSIRS:TAFSIRS,toast:toast,applyTheme:applyTheme};

/* ---------- المظهر ---------- */
function applyTheme(t){
 document.body.setAttribute('data-theme',t);store.set('theme',t);
 var m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='dark'?'#1c140f':'#0f5a43';
 $('themeBtn').textContent=t==='dark'?'☀':'☾';
 document.querySelectorAll('#themeSeg button').forEach(function(b){b.classList.toggle('on',b.dataset.th===t)});
}
function toast(msg,ms){var t=$('toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){t.hidden=true},ms||6000)}
$('toast').onclick=function(){this.hidden=true};

/* ---------- التنقل ---------- */
var VIEWS=['home','mushaf','stories','notes','prayer','tasbeeh','names','azkar','qibla','settings'];
var cur={v:'home',h:'#home'},lastY=0,pendingRestore=null;
window.addEventListener('scroll',function(){if($('v-settings')&&$('v-settings').hidden)lastY=window.pageYOffset},{passive:true});
function saveOrigin(){
 var o={v:cur.v,h:cur.h,y:lastY,sel:null,tab:null};
 if(cur.v==='mushaf'){
  o.h='#mushaf?p='+page+'&s='+viewS+(sel?'&a='+sel:'');
  if(sel&&!$('sheet').hidden){o.sel=sel;var t=document.querySelector('.tab.active');o.tab=t?t.dataset.t:null}
 }
 store.set('settings_origin',JSON.stringify(o));
}
function restoreOrigin(){
 var o=null;try{o=JSON.parse(store.get('settings_origin',''))}catch(e){}
 if(!o||!o.h||o.h.indexOf('settings')>=0)o={v:'home',h:'#home',y:0};
 pendingRestore=o;
 if(location.hash===o.h)route();else location.hash=o.h;
}
function applyRestore(o){
 if(o.v==='mushaf'&&o.sel&&Q&&$('sheet').hidden){
  select(o.sel);
  if(o.tab){var tb=document.querySelector('.tab[data-t='+o.tab+']');if(tb&&!tb.classList.contains('active'))tb.click()}
 }
 window.scrollTo(0,o.y||0);
}
function route(){
 var h=(location.hash||'#home').replace('#','');
 var m=h.match(/^(home|mushaf|stories|notes|prayer|tasbeeh|names|azkar|qibla|settings)/);
 var v=m?m[1]:'home';
 if(h.indexOf('p=')>=0&&v==='home')v='mushaf';
 if(v==='settings'&&cur.v!=='settings')saveOrigin();
 if(v!=='settings')cur={v:v,h:location.hash||'#home'};else cur.v='settings';
 VIEWS.forEach(function(x){$('v-'+x).hidden=x!==v});
 if(v!=='mushaf'){stop();$('sheet').hidden=true;ayaLayer=false}
 window.scrollTo(0,0);
 if(v==='mushaf')openMushaf();
 if(window.Extras&&Extras.show)Extras.show(v,h);
 if(pendingRestore&&v!=='settings'){var po=pendingRestore;pendingRestore=null;setTimeout(function(){applyRestore(po)},80);setTimeout(function(){window.scrollTo(0,po.y||0)},600)}
}
/* الرجوع خطوة واحدة بس: يقفل لوحة التفسير أو يشيل تعليم الآية من غير ما يطلع من الصفحة */
var ayaLayer=false,navSwallow=false;
window.addEventListener('popstate',function(){
 if(!ayaLayer)return;
 if((location.hash||'').indexOf('#mushaf')!==0){ayaLayer=false;return} /* تنقل جديد (زي ⚙ الإعدادات) مش رجوع: سيب الراوت يشتغل */
 ayaLayer=false;navSwallow=true;setTimeout(function(){navSwallow=false},300);
 if(!$('sheet').hidden){closeSheet();return}
 if(sel){sel=null;startK=null;markSel();return}
});
window.addEventListener('hashchange',function(){if(navSwallow){navSwallow=false;return}route()});

/* ---------- المصحف ---------- */
function jf(u){return fetch(u).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})}
function mushafFail(msg){
 var t=$('text');if(Q)return;mushafReady=false;t.innerHTML='';
 var p=document.createElement('p');p.textContent=msg;p.style.textAlign='center';
 var b=document.createElement('button');b.className='btn';b.textContent='إعادة المحاولة';b.style.display='block';b.style.margin='10px auto';
 b.onclick=function(){openMushaf()};t.appendChild(p);t.appendChild(b);
}
function openMushaf(){
 if(mushafReady){return}
 mushafReady=true;
 $('text').textContent='جاري تحميل المصحف...';
 var slow=setTimeout(function(){mushafFail('التحميل بطيء. تأكد من النت ثم دوس إعادة المحاولة.')},25000);
 Promise.all([jf('data/quran.json'),jf('data/meta.json')]).then(function(a){
  clearTimeout(slow);
  Q=a[0];META=a[1];GH={};surahs=META.surahs;buildMushaf();
  Q.forEach(function(pg,i){pg.forEach(function(v){kmap[v[0]]=i+1})});
  if(!store.get('bookmark','')&&store.get('page',''))store.set('bookmark',store.get('page','1'));
  var h=location.hash.match(/p=(\d+)/),ha=location.hash.match(/a=(\d+:\d+)/);
  var hs=location.hash.match(/s=(\d+)/);viewS=hs?+hs[1]:+store.get('vs',0);go(h?+h[1]:+store.get('page',1));
  if(ha)select(ha[1]);
  /* معاني الكلمات بتتحمل بعد ما الصفحة تظهر، من غير ما توقف المصحف */
  jf('data/gharib.json').then(function(g){GH=g||{};if(!sel&&!queue.length)go(page)}).catch(function(){});
 }).catch(function(e){clearTimeout(slow);mushafFail('تعذر تحميل المصحف: '+e)});
}
function recName(){var r=RECITERS.filter(function(x){return x[0]===store.get('reciter',RECITERS[0][0])})[0]||RECITERS[0];return r[1]}
var startK=null,viewS=0,sMode=store.get('pmode','s')!=='m',kmap={},playMode=null,reciteRepeat=false,tList=[],tSegs=[],ti=-1,tRepeat=false;
function markBmk(){
 var b=+store.get('bookmark',0),rb=$('bmkRibbon'),bg=$('bmkGo'),bb=$('bmkBtn');
 if(!rb)return;
 var bs=+store.get('bookmark_s',0),here=b===page&&(!bs||bs===viewS);
 rb.hidden=!here;
 bg.hidden=!(b&&!here);bg.textContent=b?'العلامة: '+(bs&&sMode?surahs[bs-1][1]+' ص '+ar(b-sFirst(bs)+1):'ص '+ar(b))+' ›':'';
 bb.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.2L5 21V4a1 1 0 0 1 1-1z"/></svg>';bb.classList.toggle('on',here);bb.title=here?'شيل العلامة':'علّم مكانك';bb.setAttribute('aria-label',bb.title);
}
function curSurah(){
 if(sel)return +sel.split(':')[0];
 return viewS||+Q[page-1][0][0].split(':')[0];
}
function rngDefaults(){
 var s=curSurah(),n=surahs[s-1][2];
 var from=sel&&+sel.split(':')[0]===s?+sel.split(':')[1]:1;
 $('rngFrom').max=n;$('rngTo').max=n;$('rngFrom').value=from;$('rngTo').value=Math.min(n,from+6);
 $('rngInfo').textContent='المقطع من سورة '+surahs[s-1][1]+' (آياتها '+ar(n)+'). التفسير الصوتي: التفسير الميسر بصوت آية المولّد.';
}
function buildMushaf(){
 bindPlayer(player);
 var ts=$('tafsirSel');TAFSIRS.forEach(function(r){var o=document.createElement('option');o.value=r[0];o.textContent=r[1];ts.appendChild(o)});
 ts.value=store.get('tafsir',16);
 ts.onchange=function(){store.set('tafsir',ts.value);loadTafsir()};
 if(TAF_FULL_URL){var tfd=$('tafFullDl');tfd.hidden=false;tfd.href=TAF_FULL_URL;
  tfd.textContent='⬇ تحميل التفسير الصوتي كامل (٤٨٤ ميجا)';
  var tfdArm=0;
  tfd.addEventListener('click',function(e){
   if(Date.now()<tfdArm)return;
   e.preventDefault();tfdArm=Date.now()+8000;
   toast('الملف كبير: حوالي ٤٨٤ ميجابايت، الأفضل تتحمّل على واي فاي. دوس تاني للتأكيد.',6000);
  });}
 renderSurahs('');
 $('surahSearch').oninput=function(){renderSurahs(this.value.trim())};
 $('prevBtn').onclick=function(){turn(-1)};
 $('nextBtn').onclick=function(){turn(1)};
 $('pageInp').onchange=function(){var v=Math.max(1,+this.value||1);if(sMode){v=Math.min(v,sLast(viewS)-sFirst(viewS)+1);go(sFirst(viewS)+v-1)}else go(v)};
 $('menuBtn').onclick=function(){$('side').classList.toggle('open')};
 $('playAyah').onclick=function(){if(!sel){toast('اختر آية أولاً');return}startQueue(pageVerses(),indexOfSel(),true)};
 $('playPage').onclick=function(){startQueue(pageVerses(),0,true)};
 $('playSurah').onclick=function(){
  var s=curSurah(),n=surahs[s-1][2],list=[];
  for(var i=1;i<=n;i++)list.push(s+':'+i);
  var i0=sel&&+sel.split(':')[0]===s?+sel.split(':')[1]-1:0;
  startQueue(list,i0,false);
 };
 $('rngBtn').onclick=function(){var p=$('rangePanel');p.hidden=!p.hidden;if(!p.hidden)rngDefaults()};
 $('rngRepeat').checked=store.get('rng_repeat','0')==='1';
 $('rngRepeat').onchange=function(){store.set('rng_repeat',this.checked?'1':'0')};
 $('rngPlay').onclick=function(){
  var s=curSurah(),n=surahs[s-1][2],f=+$('rngFrom').value,t=+$('rngTo').value;
  if(!f||!t||f<1||t>n||f>t){toast('تأكد من أرقام الآيات (من 1 لـ '+ar(n)+')');return}
  var list=[];for(var i=f;i<=t;i++)list.push(s+':'+i);
  reciteRepeat=$('rngRepeat').checked;
  startQueue(list,0,false);
 };
 $('rngTafsir').onclick=function(){
  var s=curSurah(),n=surahs[s-1][2],f=+$('rngFrom').value,t=+$('rngTo').value;
  if(!f||!t||f<1||t>n||f>t){toast('تأكد من أرقام الآيات (من 1 لـ '+ar(n)+')');return}
  loadTmap(function(){
   var arr=TMAP[String(s)]||[];
   var segs=arr.filter(function(st){return st<=t&&tafClipEnd(s,st)>=f}).map(function(st){return [s,st,tafClipEnd(s,st)]});
   if(!segs.length){toast('مفيش تفسير صوتي للمقطع ده لسه');return}
   tSegs=segs;tList=segs.map(function(x){return tafUrl(x[0],x[1])});ti=0;tRepeat=$('rngRepeat').checked;
   stopTafsirAudio();playMode='tafsir';tafsirPlay();
  });
 };
 $('bmkBtn').onclick=function(){
  var b=+store.get('bookmark',0);
  if(b===page&&(!(+store.get('bookmark_s',0))||+store.get('bookmark_s',0)===viewS)){store.set('bookmark','');toast('اتشالت العلامة')}
  else{store.set('bookmark',page);store.set('bookmark_s',viewS);store.set('bookmark_a',sel&&kmap[sel]===page?sel:'');toast('اتحفظت العلامة في صفحة '+ar(page)+(store.get('bookmark_a','')?' عند الآية '+ar(store.get('bookmark_a','').split(':')[1]):''))}
  markBmk();
 };
 $('bmkGo').onclick=function(){
  var b=+store.get('bookmark',0);
  if(!b){toast('مفيش علامة محفوظة. دوس «علّم هنا» عشان تحفظ مكانك');return}
  var bs=+store.get('bookmark_s',0)||0;if(b!==page||(bs&&bs!==viewS))goS(bs||viewS,b);
  var a=store.get('bookmark_a',''),el=a?document.querySelector('.ayah[data-k="'+a+'"]'):null;
  window.scrollTo({top:0,behavior:'smooth'});
  if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.add('bmkflash');setTimeout(function(){el.classList.remove('bmkflash')},2500)}
  else{var rb=$('bmkRibbon');rb.classList.add('bmkflash2');setTimeout(function(){rb.classList.remove('bmkflash2')},2500)}
  toast('العلامة في صفحة '+ar(b),2200);
 };
 $('stopBtn').onclick=function(){stop();store.set(RES_KEY,'');startK=null;var n=$('nowPlaying');if(n)n.textContent='';updMain();toast('وقف التشغيل تمامًا',1800)};
 $('setBtn').onclick=function(){location.hash='#settings'};
 $('modeBtn').onclick=function(){sMode=!sMode;store.set('pmode',sMode?'s':'m');go(page)};
 $('sheetClose').onclick=closeSheet;
 document.querySelectorAll('.tab').forEach(function(b){b.onclick=function(){
  var wasOpen=b.classList.contains('active');
  document.querySelectorAll('.tab').forEach(function(x){x.classList.toggle('active',!wasOpen&&x===b)});
  ['written','words','audio'].forEach(function(t){$('tab-'+t).hidden=wasOpen||b.dataset.t!==t});
  if(!wasOpen&&b.dataset.t==='words')loadWords();
 }});
 var tx0=0,ty0=0,tt0=0,tOK=false,mv=$('v-mushaf');
 mv.addEventListener('touchstart',function(e){
  if(e.touches.length!==1||(e.target.closest&&e.target.closest('#sheet,#side,input,select,textarea,.bar,#rangePanel'))){tOK=false;return}
  var t=e.touches[0];tx0=t.clientX;ty0=t.clientY;tt0=Date.now();tOK=true;
 },{passive:true});
 var lock=0,mu=$('mushaf');
 mv.addEventListener('touchmove',function(e){
  if(!tOK||turning)return;var t=e.touches[0],dx=t.clientX-tx0,dy=t.clientY-ty0;
  if(!lock){if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.4)lock=1;else if(Math.abs(dy)>12)lock=-1}
  if(lock===1){var lim=dx<0?nextView():prevView();var k=lim?1:.25;mu.style.transition='none';mu.style.transform='translateX('+(dx*k)+'px)';mu.style.opacity=String(1-Math.min(.5,Math.abs(dx)/(mu.offsetWidth*1.4)))}
 },{passive:true});
 mv.addEventListener('touchcancel',function(){tOK=false;lock=0;mu.style.transition='transform .2s';mu.style.transform='';mu.style.opacity=''},{passive:true});
 mv.addEventListener('touchend',function(e){
  if(!tOK)return;tOK=false;var lk=lock;lock=0;
  var t=e.changedTouches[0],dx=t.clientX-tx0,dy=t.clientY-ty0;
  var ok=lk===1&&Date.now()-tt0<1200&&Math.abs(dx)>=70&&Math.abs(dy)<=Math.abs(dx)*0.6;
  var sl=window.getSelection?String(window.getSelection()):'';if(sl)ok=false;
  var v=dx<0?nextView():prevView();
  if(!ok||!v){mu.style.transition='transform .22s cubic-bezier(.2,.8,.2,1),opacity .22s';mu.style.transform='';mu.style.opacity='';setTimeout(function(){mu.style.transition=''},240);return}
  /* أكمل الانزلاق من مكان الإصبع */
  var w=mu.offsetWidth+30,dir=dx<0?1:-1;turning=true;setTimeout(clearTurn,900);
  mu.style.transition='transform .16s ease-in,opacity .16s';mu.style.transform='translateX('+(dir*-w)+'px)';mu.style.opacity='.2';
  setTimeout(function(){
   toView(v);mu.style.transition='none';mu.style.transform='translateX('+(dir*w)+'px)';void mu.offsetWidth;
   mu.style.transition='transform .26s cubic-bezier(.2,.8,.2,1),opacity .26s';mu.style.transform='';mu.style.opacity='';
   setTimeout(function(){mu.style.transition='';turning=false},280);
  },160);
 },{passive:true});
 $('restartBtn').onclick=restartPlay;
 $('playMain').onclick=function(){
  if(playMode&&!player.paused&&!startK){pausePlay();return}
  var cur=curKey();
  if(cur&&kmap[cur]===page&&!startK){resumePlay();return}
  startHere();
 };
 $('moreBtn').onclick=function(){var m=$('morePanel');m.hidden=!m.hidden;$('moreBtn').classList.toggle('on',!m.hidden)};
 $('morePanel').addEventListener('click',function(e){if(e.target.tagName==='BUTTON'&&e.target.id!=='rngBtn'){this.hidden=true;$('moreBtn').classList.remove('on')}});
 updMain();
 window.addEventListener('pagehide',savePos);
 document.addEventListener('visibilitychange',function(){if(document.hidden)savePos()});
 showSaved();
 document.addEventListener('keydown',function(e){if($('v-mushaf').hidden||e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;
  if(e.key==='ArrowLeft')turn(1);if(e.key==='ArrowRight')turn(-1)});
}
function renderSurahs(f){
 var ul=$('surahList');ul.innerHTML='';
 surahs.forEach(function(s){
  if(f&&(s[1].indexOf(f)<0&&String(s[0])!==f))return;
  var li=document.createElement('li');li.dataset.id=s[0];
  li.innerHTML='<span>'+ar(s[0])+'. '+s[1]+'</span><small>'+ar(s[2])+' آية</small>';
  li.onclick=function(){var k1=s[0]+':1';sel=null;goS(s[0],kmap[k1]||s[3]);startK=k1;updMain();$('side').classList.remove('open')};
  ul.appendChild(li);
 });
}
/* ---- ترقيم خاص بكل سورة: صفحات السورة = صفحات المصحف اللي فيها آيات السورة، وتعرض آيات السورة بس ---- */
function sFirst(s){return kmap[s+':1']||1}
function sLast(s){return kmap[s+':'+surahs[s-1][2]]||sFirst(s)}
function viewList(s,p){
 var a=Q[p-1];
 if(!sMode||!s)return a;
 var r=a.filter(function(v){return +v[0].split(':')[0]===s});
 return r.length?r:a;
}
function pageVerses(){return viewList(viewS,page).map(function(v){return v[0]})}
function goS(s,p){viewS=s;go(p)}
function nextView(){
 if(!sMode)return page<604?{s:0,p:page+1}:null;
 if(page<sLast(viewS))return {s:viewS,p:page+1};
 if(viewS<114)return {s:viewS+1,p:sFirst(viewS+1)};
 return null;
}
function prevView(){
 if(!sMode)return page>1?{s:0,p:page-1}:null;
 if(page>sFirst(viewS))return {s:viewS,p:page-1};
 if(viewS>1)return {s:viewS-1,p:sLast(viewS-1)};
 return null;
}
function toView(v){if(v)goS(v.s,v.p)}
/* حركة قلب الصفحة */
var turning=false;
function clearTurn(){var m=$('mushaf');if(!m)return;m.style.transition='';m.style.transform='';m.style.opacity='';turning=false}
window.addEventListener('resize',clearTurn);window.addEventListener('orientationchange',clearTurn);document.addEventListener('visibilitychange',clearTurn);
function slideTo(v,dir){
 if(!v)return;
 var m=$('mushaf');if(turning)return;
 if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){toView(v);return}
 turning=true;setTimeout(clearTurn,900);var w=m.offsetWidth+30;
 m.style.transition='transform .2s ease-in,opacity .2s';m.style.transform='translateX('+(dir*-w)+'px)';m.style.opacity='.2';
 setTimeout(function(){
  toView(v);
  m.style.transition='none';m.style.transform='translateX('+(dir*w)+'px)';
  void m.offsetWidth;
  m.style.transition='transform .26s cubic-bezier(.2,.8,.2,1),opacity .26s';m.style.transform='';m.style.opacity='';
  setTimeout(function(){m.style.transition='';turning=false},280);
 },200);
}
function turn(dir){slideTo(dir>0?nextView():prevView(),dir)}
function indexOfSel(){var i=pageVerses().indexOf(sel);return i<0?0:i}
function go(p){
 p=Math.max(1,Math.min(604,p||1));page=p;startK=null;
 if(!viewS||p<sFirst(viewS)||p>sLast(viewS))viewS=+Q[p-1][0][0].split(':')[0];
 store.set('vs',viewS);
 store.set('page',p);history.replaceState(null,'','#mushaf?p='+p+'&s='+viewS+(sel?'&a='+sel:''));
 if(typeof updMain==='function')updMain();$('recName').textContent=recName();markBmk();
 var box=$('text');box.innerHTML='';
 var VL=viewList(viewS,p),first=VL[0][0].split(':');
 var sn=surahs[viewS-1][1],lo=p-sFirst(viewS)+1,lt=sLast(viewS)-sFirst(viewS)+1;
 $('pageInfo').innerHTML=sMode?('<b>'+sn+'</b> · صفحة '+ar(lo)+' من '+ar(lt)+'<small> (ص '+ar(p)+' في المصحف)</small>'):('صفحة '+ar(p)+' · '+sn);
 $('pageInp').value=sMode?lo:p;$('pageInp').max=sMode?lt:604;
 if($('mushafTitle'))$('mushafTitle').textContent='سورة '+sn;
 if($('playSurah'))$('playSurah').textContent='سورة '+sn+' كلها';
 if($('modeBtn'))$('modeBtn').textContent=sMode?'📖 ترقيم المصحف':'📖 ترقيم السورة';
 document.querySelectorAll('#surahList li').forEach(function(li){li.classList.toggle('cur',+li.dataset.id===viewS)});
 VL.forEach(function(v){
  var k=v[0].split(':'),s=+k[0],a=+k[1];
  if(a===1){
   var h=document.createElement('span');h.className='sura-head';h.textContent='سورة '+surahs[s-1][1];box.appendChild(h);
   if(s!==1&&s!==9){var b=document.createElement('span');b.className='bism';b.textContent='بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';box.appendChild(b)}
  }
  var sp=document.createElement('span');sp.className='ayah';sp.dataset.k=v[0];
  var ents=GH[v[0]]||[],mark=[];
  ents.forEach(function(en,ei){if(en.r)for(var q=en.r[0];q<=en.r[1];q++)mark[q]=ei});
  if(!ents.length)sp.appendChild(document.createTextNode(v[1]+' '));
  else{
   var ws=v[1].split(' '),i=0;
   while(i<ws.length){
    if(mark[i]===undefined){sp.appendChild(document.createTextNode(ws[i]+' '));i++;continue}
    var g=document.createElement('span');g.className='gh';g.dataset.g=mark[i];var tx=[],mm=mark[i];
    while(i<ws.length&&mark[i]===mm){tx.push(ws[i]);i++}
    g.textContent=tx.join(' ');sp.appendChild(g);sp.appendChild(document.createTextNode(' '));
   }
  }
  var n=document.createElement('span');n.className='num';n.innerHTML=rosette(a);sp.appendChild(n);
  var lp=null,lpx=0,lpy=0,lpDone=0;
  function press(h){
   lpDone=Date.now();var wt=document.querySelector('.tab[data-t=words]');
   if(sel===v[0]&&!$('sheet').hidden){
    if(h&&!wt.classList.contains('active')){ghHit=+h.dataset.g;wt.click();return}
    closeSheet();return;
   }
   ghHit=h?+h.dataset.g:-1;select(v[0]);if(h)wt.click();
  }
  sp.addEventListener('pointerdown',function(e){
   if(e.pointerType==='mouse'&&e.button!==0)return;
   var h=e.target.closest&&e.target.closest('.gh');lpx=e.clientX;lpy=e.clientY;
   clearTimeout(lp);lp=setTimeout(function(){lp=null;press(h)},480);
  });
  sp.addEventListener('pointermove',function(e){if(lp&&(Math.abs(e.clientX-lpx)>10||Math.abs(e.clientY-lpy)>10)){clearTimeout(lp);lp=null}});
  ['pointerup','pointercancel','pointerleave'].forEach(function(n){sp.addEventListener(n,function(){clearTimeout(lp);lp=null})});
  sp.addEventListener('contextmenu',function(e){e.preventDefault();if(Date.now()-lpDone>900){clearTimeout(lp);lp=null;press(e.target.closest&&e.target.closest('.gh'))}});
  sp.onclick=function(){
   if(Date.now()-lpDone<900)return; /* بعد الضغطة المطولة لا تعلّم */
   var k=v[0];
   if(!$('sheet').hidden){select(k);return} /* اللوحة مفتوحة: بدّل الآية */
   if(sel===k){sel=null;markSel();history.replaceState(null,'','#mushaf?p='+page);return}
   sel=k;startK=null;markSel();
   var ah='#mushaf?p='+page+'&s='+viewS+'&a='+k;
   if(ayaLayer)history.replaceState(null,'',ah);else{ayaLayer=true;history.pushState(null,'',ah)}
  };
  box.appendChild(sp);box.appendChild(document.createTextNode(' '));
 });
 if(sel&&!box.querySelector('[data-k="'+sel+'"]')){sel=null;$('sheet').hidden=true}
 markSel();
 window.scrollTo({top:0});
}
function rosette(n){
 var t=ar(n),fs=t.length>=3?13.5:t.length===2?17:20,c='';
 for(var i=0;i<12;i++){var a=i*Math.PI/6;c+='<circle cx="'+(20+14.3*Math.sin(a)).toFixed(2)+'" cy="'+(20-14.3*Math.cos(a)).toFixed(2)+'" r="5.3"/>'}
 return '<svg class="rose" viewBox="0 0 40 40" aria-hidden="true"><g class="pt">'+c+'</g><circle class="in" cx="20" cy="20" r="14.2"/><text x="20" y="21.5" font-size="'+fs+'" text-anchor="middle" dominant-baseline="central">'+t+'</text></svg>';
}
function closeSheet(){
 sel=null;$('sheet').hidden=true;$('v-mushaf').style.paddingBottom='';$('hint').hidden=false;
 stopTafsirAudio();markSel();history.replaceState(null,'','#mushaf?p='+page);
}
function markSel(){document.querySelectorAll('.ayah').forEach(function(e){e.classList.toggle('sel',e.dataset.k===sel)})}
function select(k){
 sel=k;startK=null;markSel();$('side').classList.remove('open');
 var ah='#mushaf?p='+page+'&s='+viewS+'&a='+k;
 if(ayaLayer)history.replaceState(null,'',ah);else{ayaLayer=true;history.pushState(null,'',ah)}
 var p=k.split(':');
 $('sel').textContent='سورة '+surahs[p[0]-1][1]+' · آية '+ar(p[1]);
 $('sheet').hidden=false;$('hint').hidden=true;$('v-mushaf').style.paddingBottom='55vh';
 if(!document.querySelector('.tab.active')){var t0=document.querySelector('.tab[data-t=written]');if(t0)t0.click()}
 loadTafsir();showAudioTafsir();
 if(!$('tab-words').hidden)loadWords();
}
function cleanHtml(h){
 h=(h||'').replace(/<\/(p|div|h\d)>/gi,'\n').replace(/<br\s*\/?>/gi,'\n');
 return new DOMParser().parseFromString(h,'text/html').body.textContent.trim();
}
function loadTafsir(){
 if(!sel){return}
 var id=$('tafsirSel').value,k=sel,out=$('tafsirText'),ck=id+'/'+k;
 out.textContent='جاري التحميل...';
 var done=function(t){if(sel===k)out.textContent=t};
 if(cache[ck])return done(cache[ck]);
 fetch('https://api.quran.com/api/v4/tafsirs/'+id+'/by_ayah/'+k).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
  var t=cleanHtml(d.tafsir.text);
  var v=d.tafsir.verses?Object.keys(d.tafsir.verses):[];
  if(v.length&&v.indexOf(k)<0)t='(هذا التفسير مكتوب مع الآية '+v[0]+')\n\n'+t;
  cache[ck]=t||'لا يوجد تفسير لهذه الآية في هذا الكتاب.';done(cache[ck]);
 }).catch(function(){done('تعذر تحميل التفسير. تأكد من الاتصال بالإنترنت وحاول مرة أخرى.')});
}
/* معاني الكلمات: الميسر في غريب القرآن الكريم (مجمع الملك فهد) */
function loadWords(){
 if(!sel)return;var box=$('wordsBox');box.className='glist';box.innerHTML='';
 var list=GH[sel]||[];
 if(!list.length){var e=document.createElement('p');e.className='note';e.textContent='لا توجد في هذه الآية كلمات غريبة مشروحة في هذا المصدر.';box.appendChild(e);return}
 list.forEach(function(en,i){
  var d=document.createElement('div');d.className='gi'+(i===ghHit?' hit':'');
  var p=document.createElement('div');p.className='gp';p.textContent=en.p;
  var m=document.createElement('div');m.className='gm';m.textContent=en.m;
  d.appendChild(p);d.appendChild(m);box.appendChild(d);
 });
 ghHit=-1;
}
function showAudioTafsir(){
 var box=$('audioTafsir');stopTafsirAudio();box.innerHTML='';
 var p=sel.split(':'),s=+p[0],a=+p[1];
 loadTmap(function(){
  if(sel!==p[0]+':'+p[1])return;
  stopTafsirAudio();box.innerHTML='';
  var st=tafClip(s,a);
  if(st===null){box.textContent='لا يوجد تفسير صوتي لهذه الآية.';return}
  var en=tafClipEnd(s,st);
  var t=document.createElement('p');
  t.textContent='مقطع: التفسير الميسر بصوت آية المولّد (قراءة آلية)، سورة '+surahs[s-1][1]+(st===1&&en===surahs[s-1][2]?' كاملة':' الآيات من '+ar(st)+' إلى '+ar(en));
  var au=document.createElement('audio');au.controls=true;au.className='big';au.preload='none';au.src=tafUrl(s,st);
  au.onplay=function(){stop()};
  var dl=document.createElement('a');dl.className='btn ghost';dl.href=tafUrl(s,st);
  dl.setAttribute('download','tafsir-'+pad(s,3)+'-'+pad(st,3)+'.ogg');
  dl.textContent='⬇ تحميل مقطع التفسير (tafsir-'+pad(s,3)+'-'+pad(st,3)+'.ogg)';
  dl.onclick=function(){toast('بيتحمّل مقطع التفسير — هيتساب في التنزيلات/الملفات على جهازك',4000)};
  box.appendChild(t);box.appendChild(au);box.appendChild(dl);
 });
}
function stopTafsirAudio(){document.querySelectorAll('#audioTafsir audio').forEach(function(a){a.pause()})}

/* ---------- التلاوة والتفسير الصوتي ---------- */
function startQueue(list,i,cont){stopTafsirAudio();playMode='recite';queue=list;qi=i;qCont=!!cont;playCurrent()}
/* ---- تشغيل متصل بدون تقطيع: تحميل مسبق للمقطعين التاليين + تبديل قبل نهاية المقطع بلحظة ---- */
var pre={},LEAD_SEC=0.1;
function bindPlayer(el){
 if(el._b)return el;el._b=1;
 ['play','pause'].forEach(function(n){el.addEventListener(n,function(){if(el===player)updMain()})});
 el.addEventListener('ended',function(){if(el===player&&!el._adv){el._adv=1;onPlayerEnded()}});
 el.addEventListener('error',function(){if(el===player){var n=$('nowPlaying');if(n){var alt=ALT[el.src];if(alt&&!el._tried&&el.tagName){el._tried=1;markSrcBad();el.src=alt;var q=el.play();if(q&&q.catch)q.catch(function(){});return}
 n.textContent='تعذر تحميل الصوت. تأكد من الإنترنت. ';var b=document.createElement('button');b.className='btn';b.textContent='إعادة المحاولة';b.onclick=function(){if(playMode==='recite'&&queue[qi])playCurrent();else if(playMode==='tafsir')tafsirPlay()};n.appendChild(b)}}});
 el.addEventListener('timeupdate',function(){if(el!==player)return;var n=Date.now();if(n-(savePos.t||0)>1500){savePos.t=n;savePos()}});
 return el;
}

/* ---- محرك صوت متصل (Web Audio): تحميل وفك ترميز المقاطع التالية مسبقاً وجدولة بداية كل مقطع على نهاية السابق بالضبط ---- */
var AC=null,bufs={},tails=[],hoAt=0;
function ac(){if(!AC){var C=window.AudioContext||window.webkitAudioContext;if(C){try{AC=new C()}catch(e){}}}return AC}
var IS_IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function unlockAC(){var c=ac();if(c&&c.state!=='running'){try{var p=c.resume();if(p&&p.catch)p.catch(function(){})}catch(e){}}return c}
['touchend','click'].forEach(function(n){document.addEventListener(n,function(){if(AC&&AC.state!=='running'){try{var p=AC.resume();if(p&&p.catch)p.catch(function(){})}catch(e){}}},{passive:true})});
document.addEventListener('visibilitychange',function(){if(!document.hidden&&AC&&AC.state!=='running'){try{var p=AC.resume();if(p&&p.catch)p.catch(function(){})}catch(e){}}});
var ISL={'Alafasy_128kbps':'128/ar.alafasy','Maher_AlMuaiqly_64kbps':'64/ar.mahermuaiqly','Abdurrahmaan_As-Sudais_192kbps':'192/ar.abdurrahmaansudais','Saood_ash-Shuraym_128kbps':'64/ar.saoodshuraym','Husary_128kbps':'128/ar.husary','Minshawy_Murattal_128kbps':'128/ar.minshawi','Abdul_Basit_Murattal_192kbps':'192/ar.abdulbasitmurattal','Abu_Bakr_Ash-Shaatree_128kbps':'128/ar.shaatree','Hudhaify_128kbps':'128/ar.hudhaify'};
var SRC_BAD=false,ALT={};try{SRC_BAD=sessionStorage.getItem('aya_src_bad')==='1'}catch(e){}
function markSrcBad(){if(SRC_BAD)return;SRC_BAD=true;try{sessionStorage.setItem('aya_src_bad','1')}catch(e){}}
function gnum(k){var p=k.split(':'),n=+p[1];for(var i=0;i<+p[0]-1;i++)n+=surahs[i][2];return n}
function fetchBuf(url){
 if(bufs[url])return bufs[url];
 var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){markSrcBad();if(ctl)ctl.abort()},7000);
 return bufs[url]=fetch(url,ctl?{signal:ctl.signal}:{}).then(function(r){clearTimeout(tm);if(!r.ok)throw 0;return r.arrayBuffer()}).then(function(ab){
  return new Promise(function(ok,no){var p=AC.decodeAudioData(ab,ok,no);if(p&&p.catch)p.catch(no)});
 }).catch(function(e){delete bufs[url];throw e});
}
function WA(url){
 var me=this;me.src=url;me.paused=true;me.duration=NaN;me.readyState=0;me._ls={};me._base=0;me._off=0;me._n=null;me._h=null;me._want=false;me._b=0;me._dead=false;
 me._p=fetchBuf(url).then(function(b){me.buf=b;me.duration=b.duration;me.readyState=4;me._emit('loadedmetadata')},function(){me._fail=1;me._emit('loadedmetadata')});
}
WA.prototype={
 addEventListener:function(n,f){(this._ls[n]=this._ls[n]||[]).push(f)},
 removeEventListener:function(n,f){this._ls[n]=(this._ls[n]||[]).filter(function(x){return x!==f})},
 _emit:function(n){(this._ls[n]||[]).slice().forEach(function(f){try{f.call(null,{})}catch(e){}})},
 get currentTime(){
  if(this._h)return this._h.currentTime;
  if(this._n&&!this.paused){return Math.min(this.duration,this._base+Math.max(0,AC.currentTime-this._t))}
  return this._off;
 },
 set currentTime(t){
  this._off=t;
  if(this._h){this._h.currentTime=t;return}
  if(this._n){this._kill();this._go(0)}
 },
 removeAttribute:function(){this._dead=true;this._want=false;this._kill();this.buf=null},
 load:function(){},
 _kill:function(){var n=this._n;this._n=null;if(n){try{n.onended=null;n.stop()}catch(e){}}},
 _go:function(when){
  var me=this,c=AC;if(!me.buf||me._dead)return;
  var s=c.createBufferSource();s.buffer=me.buf;s.connect(c.destination);
  var t=Math.max(when||0,c.currentTime);
  me._t=t;me._base=me._off;me._endAt=t+(me.duration-me._off);me._n=s;
  s.onended=function(){if(me._n!==s)return;me._n=null;if(!me.paused){me.paused=true;me._off=0;me._emit('ended')}};
  s.start(t,me._off);
 },
 play:function(when){
  var me=this;me.paused=false;me._want=true;me._at=when||0;
  var c=ac(),gate=me._p;
  if(c&&c.state!=='running'){
   var rp;try{rp=c.resume()}catch(e){}
   if(rp&&rp.then)gate=Promise.race([rp.catch(function(){}),new Promise(function(r){setTimeout(r,800)})]).then(function(){return me._p});
  }
  me._emit('play');
  return gate.then(function(){
   if(!me._want||me._dead)return;
   if(!me._fail&&c&&c.state!=='running'&&!me._n)me._fail=1;
   if(me._fail){
    var h=me._h=new Audio(me.src);h.preload='auto';
    h.onended=function(){me.paused=true;me._emit('ended')};
    h.onerror=function(){var alt=ALT[me.src];if(alt&&!me._tried){me._tried=1;markSrcBad();h.src=alt;var q=h.play();if(q&&q.catch)q.catch(function(){});return}me._emit('error')};
    if(me._off)try{h.currentTime=me._off}catch(e){}
    return h.play();
   }
   if(!me._n)me._go(me._at);
  });
 },
 pause:function(){
  var me=this;if(me.paused&&!me._n&&!me._h)return;
  me._off=me.currentTime;me.paused=true;me._want=false;me._kill();if(me._h)me._h.pause();me._emit('pause');
 }
};
function killTails(){tails.forEach(function(t){t._want=false;t.paused=true;t._kill()});tails=[]}
function useWA(){return playMode==='recite'&&!IS_IOS&&!SRC_BAD&&!!ac()}
function mkAudio(url){var a;if(useWA()){a=new WA(url)}else{a=new Audio();a.preload='auto';a.src=url}return bindPlayer(a)}
function getAudio(url){
 var a=pre[url];
 if(a){delete pre[url];return a}
 return mkAudio(url);
}
function ayahUrl(k){
 var p=k.split(':'),r=store.get('reciter',RECITERS[0][0]);
 var ev='https://everyayah.com/data/'+r+'/'+pad(p[0],3)+pad(p[1],3)+'.mp3';
 var il=ISL[r]?'https://cdn.islamic.network/quran/audio/'+ISL[r].split('/')[0]+'/'+ISL[r].split('/')[1]+'/'+gnum(k)+'.mp3':null;
 if(!il)return ev;
 if(SRC_BAD){ALT[il]=ev;return il}
 ALT[ev]=il;return ev;
}
function upcoming(){
 var arr=[],j,idx;
 if(playMode==='recite'&&queue.length){
  for(j=1;j<=2;j++){idx=qi+j;
   if(idx<queue.length)arr.push(ayahUrl(queue[idx]));
   else if(!qCont&&reciteRepeat)arr.push(ayahUrl(queue[idx%queue.length]));
   else if(qCont&&idx===queue.length){var nv=nextView();if(nv){var vl=viewList(nv.s,nv.p);if(idx===queue.length&&vl[0][0].split(':')[0]===queue[qi].split(':')[0]){arr.push(ayahUrl(vl[0][0]))}}}
  }
 }else if(playMode==='tafsir'&&tList.length){
  for(j=1;j<=2;j++){idx=ti+j;
   if(idx<tList.length)arr.push(tList[idx]);else if(tRepeat)arr.push(tList[idx%tList.length]);
  }
 }
 return arr;
}
function preloadNext(){
 var want=upcoming(),k;
 for(k in pre){if(want.indexOf(k)<0){try{pre[k].removeAttribute('src');pre[k].load()}catch(e){}delete pre[k]}}
 want.forEach(function(u){if(!pre[u]){var a=mkAudio(u);try{if(a.load)a.load()}catch(e){}pre[u]=a}});
 for(var bk in bufs){if(want.indexOf(bk)<0&&!(player&&player.src===bk))delete bufs[bk]}
}
function switchTo(url){
 var old=player,nu=getAudio(url);
 nu._adv=0;
 if(old!==nu){
  player=nu;
  if(hoAt&&old&&old instanceof WA){tails=tails.filter(function(t){return t._n});tails.push(old)}
  else{killTails();if(old&&!old.paused){old.pause()}}
  if(old&&old.id!=='player'&&!(hoAt&&old instanceof WA)){try{old.removeAttribute('src');old.load()}catch(e){}}
 }
 return nu;
}
var LEAD_WA=0.4,tuN=0;
setInterval(function(){
 if(!playMode||player.paused||player._adv)return;
 if(player instanceof WA){
  if(player._n&&(++tuN%40===0))player._emit('timeupdate');
  if(!player._n||!isFinite(player.duration))return;
  var u=upcoming()[0],nx=u&&pre[u];
  if(nx&&nx.buf&&player._endAt-AC.currentTime<LEAD_WA&&AC.state==='running'){
   var t=player._endAt;player._adv=1;hoAt=t;
   (window.AyaDbg.handoffs=window.AyaDbg.handoffs||[]).push({from:player.src.slice(-10),to:u.slice(-10),sched:t,lead:+(t-AC.currentTime).toFixed(3)});
   try{onPlayerEnded()}finally{hoAt=0}
  }
  return;
 }
 if(!player.duration||!isFinite(player.duration))return;
 if(player.duration-player.currentTime<LEAD_SEC){player._adv=1;onPlayerEnded()}
},25);
window.AyaDbg={gaps:[],log:function(){return this.gaps}};
function playAt(t){if(t>0){var el=player;if(el.readyState>=1){try{el.currentTime=t}catch(e){}}else{var h=function(){el.removeEventListener('loadedmetadata',h);try{el.currentTime=t}catch(e){}};el.addEventListener('loadedmetadata',h)}}}
function watchSound(){
 clearTimeout(watchSound.t);
 watchSound.t=setTimeout(function(){
  if(playMode&&player&&player instanceof WA&&AC&&AC.state!=='running'&&!player.paused)toast('الصوت مش شغّال: اتأكد من زرار الصامت وإن الصوت مرفوع، واضغط شغّل تاني',7000);
 },1200);
}
function playCurrent(t0){
 var k=queue[qi];if(!k){stop();return}
 var p=k.split(':');
 var pg=kmap[k],ks=+p[0];if(pg&&(pg!==page||ks!==viewS))goS(ks,pg);
 switchTo(ayahUrl(k));
 playAt(t0);var pp=player.play(hoAt);if(pp&&pp.catch)pp.catch(function(e){if(e&&e.name==='AbortError')return;if(player&&player.paused)toast('مفيش صوت طلع: اتأكد من زرار الصامت وإن الصوت مرفوع، واضغط شغّل تاني',7000)});watchSound();preloadNext();
 document.querySelectorAll('.ayah').forEach(function(e){e.classList.toggle('playing',e.dataset.k===k)});
 $('nowPlaying').textContent='يُتلى الآن: سورة '+surahs[p[0]-1][1]+' آية '+ar(p[1])+(reciteRepeat?' · تكرار':'');
 var el=document.querySelector('.ayah.playing');if(el&&el.scrollIntoView)el.scrollIntoView({block:'center',behavior:'smooth'});
}
function tafsirPlay(t0){
 var u=tList[ti];if(!u){stop();return}
 playMode='tafsir';
 switchTo(u);playAt(t0);player.play().catch(function(e){if(e&&e.name==='AbortError')return;toast('مفيش صوت طلع: اتأكد من زرار الصامت وإن الصوت مرفوع، واضغط شغّل تاني',7000)});preloadNext();
 var seg=tSegs[ti];
 document.querySelectorAll('.ayah.playing').forEach(function(e){e.classList.remove('playing')});
 $('nowPlaying').textContent='التفسير الصوتي (الميسر - صوت آية المولّد): سورة '+surahs[seg[0]-1][1]+' الآيات '+ar(seg[1])+'–'+ar(seg[2])+(tRepeat?' · تكرار':'');
 var k=seg[0]+':'+seg[1];if(kmap[k]===page){var el=document.querySelector('[data-k="'+k+'"]');if(el)el.classList.add('playing')}
}
function onPlayerEnded(){
 if(playMode==='tafsir'){
  ti++;
  if(ti>=tList.length){if(tRepeat){ti=0;tafsirPlay();return}endAll();return}
  tafsirPlay();return;
 }
 next();
}
function next(){
 qi++;
 if(qi>=queue.length){
  if(!qCont&&reciteRepeat&&queue.length){qi=0;playCurrent();return}
  if(qCont&&queue.length>1){var nv=nextView();if(nv){toView(nv);queue=pageVerses();qi=0;playCurrent();return}}
  endAll();return;
 }
 playCurrent();
}
function curKey(){
 if(playMode==='recite'&&queue[qi])return queue[qi];
 if(playMode==='tafsir'&&tSegs[ti])return tSegs[ti][0]+':'+tSegs[ti][1];
 var o=loadSaved();if(!o)return null;
 return o.m==='r'?o.q[o.i]:(o.s[o.i]?o.s[o.i][0]+':'+o.s[o.i][1]:null);
}
function startHere(){
 if(playMode)stop();
 var v=pageVerses(),i=v.indexOf(startK||sel);if(i<0)i=0;
 startK=null;store.set(RES_KEY,'');
 startQueue(v,i,true);
}
function updMain(){
 var b=$('playMain');if(!b)return;
 if(playMode&&player&&!player.paused&&!startK){b.textContent='⏸ إيقاف مؤقت';var np=$('nowPlaying');if(np&&/متوقف/.test(np.textContent)&&playMode==='recite'&&queue[qi]){var pq=queue[qi].split(':');np.textContent='يُتلى الآن: سورة '+surahs[pq[0]-1][1]+' آية '+ar(pq[1])}}
 else if(playMode||(curKey()&&kmap[curKey()]===page&&!startK))b.textContent='▶ كمّل';
 else b.textContent='▶ شغّل';
}
function endAll(){stop();store.set(RES_KEY,'')}
function savePos(){
 if(!playMode||!player.src)return;var o;
 if(playMode==='recite'&&queue.length)o={m:'r',q:queue,i:qi,c:qCont,t:player.currentTime,rp:reciteRepeat,rec:store.get('reciter',RECITERS[0][0])};
 else if(playMode==='tafsir'&&tList.length)o={m:'t',l:tList,s:tSegs,i:ti,t:player.currentTime,rp:tRepeat};
 else return;
 store.set(RES_KEY,JSON.stringify(o));
}
function loadSaved(){try{var o=JSON.parse(store.get(RES_KEY,''));return o&&o.m?o:null}catch(e){return null}}
function fmtTime(t){t=Math.floor(t||0);return ar(Math.floor(t/60))+':'+ar(pad(t%60,2))}
function showSaved(){
 var o=loadSaved(),n=$('nowPlaying');if(!o||!n||playMode)return;
 var k=o.m==='r'?o.q[o.i]:(o.s[o.i][0]+':'+o.s[o.i][1]);if(!k)return;var p=k.split(':');
 n.textContent='آخر موضع محفوظ: سورة '+surahs[p[0]-1][1]+' آية '+ar(p[1])+' · '+fmtTime(o.t)+' (اضغط استمرار)';
}
function pausePlay(){
 if(!playMode||!player.src){toast('مفيش تشغيل شغّال دلوقتي');return}
 if(!player.paused){killTails();player.pause();savePos();var n=$('nowPlaying');n.textContent='متوقف مؤقتاً عند '+fmtTime(player.currentTime)+' (اضغط استمرار)'}
}
function resumeSaved(o,restart){
 stopTafsirAudio();var t=restart?0:o.t;
 if(o.m==='r'){
  if(o.rec&&o.rec!==store.get('reciter',RECITERS[0][0]))t=0;
  playMode='recite';queue=o.q;qi=o.i;qCont=o.c;reciteRepeat=o.rp;playCurrent(t);
 }else{
  playMode='tafsir';tList=o.l;tSegs=o.s;ti=o.i;tRepeat=o.rp;tafsirPlay(t);
 }
}
function resumePlay(){
 if(playMode&&player.src){if(player.paused)player.play().catch(function(){});return}
 var o=loadSaved();
 if(!o){toast('مفيش موضع محفوظ. شغّل آية أو صفحة الأول');return}
 resumeSaved(o,false);
}
function restartPlay(){
 var ck=curKey();
 if(!playMode&&(!ck||kmap[ck]!==page||startK)){startHere();return}
 if(playMode&&player.src){player.currentTime=0;player.play().catch(function(){});return}
 var o=loadSaved();
 if(o){resumeSaved(o,true);return}
 if(!Q)return;startQueue(pageVerses(),indexOfSel(),true);
}
function stop(){
 savePos();
 killTails();player.pause();playMode=null;queue=[];qi=-1;qCont=false;reciteRepeat=false;tList=[];tSegs=[];ti=-1;tRepeat=false;preloadNext();updMain();
 document.querySelectorAll('.ayah.playing').forEach(function(e){e.classList.remove('playing')});
 var n=$('nowPlaying');if(n)n.textContent='';
}

/* ---------- الإعدادات ---------- */
function buildSettings(){
 var r=$('setReciter');RECITERS.forEach(function(x){var o=document.createElement('option');o.value=x[0];o.textContent=x[1];r.appendChild(o)});
 r.value=store.get('reciter',RECITERS[0][0]);r.onchange=function(){store.set('reciter',r.value);$('recName').textContent=recName()};
 var t=$('setTafsir');TAFSIRS.forEach(function(x){var o=document.createElement('option');o.value=x[0];o.textContent=x[1];t.appendChild(o)});
 t.value=store.get('tafsir',16);t.onchange=function(){store.set('tafsir',t.value);if($('tafsirSel'))$('tafsirSel').value=t.value};
 var f=$('setFont');f.value=store.get('fs',30);
 var af=function(){document.documentElement.style.setProperty('--fs',f.value+'px');$('fsVal').textContent=ar(f.value)};
 f.oninput=function(){store.set('fs',f.value);af()};af();
 document.querySelectorAll('#themeSeg button').forEach(function(b){b.onclick=function(){applyTheme(b.dataset.th)}});
 $('themeBtn').onclick=function(){applyTheme(document.body.getAttribute('data-theme')==='dark'?'light':'dark')};
}
// install
var dip=null;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();dip=e;$('installBtn').hidden=false});
$('installBtn').onclick=function(){if(dip){dip.prompt();dip=null;$('installBtn').hidden=true}};
$('installInfo').textContent='لو الزر مش ظاهر: من قائمة المتصفح اختر «إضافة إلى الشاشة الرئيسية». على iPhone: زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».';

applyTheme(store.get('theme','light'));
// اطلب من المتصفح يحافظ على بيانات الموقع (الإعدادات) وما يمسحهاش لوحده
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){})}catch(e){}
buildSettings();
$('setBack').onclick=function(e){e.preventDefault();restoreOrigin()};
var doSave=function(){
 store.set('reciter',$('setReciter').value);store.set('tafsir',$('setTafsir').value);
 store.set('fs',$('setFont').value);store.set('theme',document.body.getAttribute('data-theme'));
 if($('setMethod').value)store.set('method',$('setMethod').value);
 toast('اتحفظت الإعدادات ✓',2500);restoreOrigin();
};
$('setSave').onclick=doSave;$('setSave2').onclick=doSave;
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js').catch(function(){});
route();
})();
