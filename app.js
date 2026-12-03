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
var Q,META,surahs,page=1,sel=null,queue=[],qi=-1,qCont=false,player=$('player'),cache={},mushafReady=false,wcache={};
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
function route(){
 var h=(location.hash||'#home').replace('#','');
 var m=h.match(/^(home|mushaf|stories|notes|prayer|tasbeeh|names|azkar|qibla|settings)/);
 var v=m?m[1]:'home';
 if(h.indexOf('p=')>=0&&v==='home')v='mushaf';
 VIEWS.forEach(function(x){$('v-'+x).hidden=x!==v});
 if(v!=='mushaf'){stop();stopSpeak();$('sheet').hidden=true}
 window.scrollTo(0,0);
 if(v==='mushaf')openMushaf();
 if(window.Extras&&Extras.show)Extras.show(v,h);
}
window.addEventListener('hashchange',route);

/* ---------- المصحف ---------- */
function openMushaf(){
 if(mushafReady){return}
 mushafReady=true;
 Promise.all([fetch('data/quran.json').then(function(r){return r.json()}),fetch('data/meta.json').then(function(r){return r.json()})]).then(function(a){
  Q=a[0];META=a[1];surahs=META.surahs;buildMushaf();
  Q.forEach(function(pg,i){pg.forEach(function(v){kmap[v[0]]=i+1})});
  if(!store.get('bookmark','')&&store.get('page',''))store.set('bookmark',store.get('page','1'));
  var h=location.hash.match(/p=(\d+)/),ha=location.hash.match(/a=(\d+:\d+)/);
  go(h?+h[1]:+store.get('page',1));
  if(ha)select(ha[1]);
 }).catch(function(e){mushafReady=false;$('text').textContent='تعذر تحميل البيانات: '+e});
}
function recName(){var r=RECITERS.filter(function(x){return x[0]===store.get('reciter',RECITERS[0][0])})[0]||RECITERS[0];return r[1]}
var kmap={},playMode=null,reciteRepeat=false,tList=[],tSegs=[],ti=-1,tRepeat=false;
function markBmk(){
 var b=+store.get('bookmark',0),rb=$('bmkRibbon'),bg=$('bmkGo'),bb=$('bmkBtn');
 if(!rb)return;
 rb.hidden=b!==page;
 bg.hidden=!b||b===page;
 if(b)bg.textContent='‹ علامتي (ص '+ar(b)+')';
 bb.textContent=b===page?'🔖 شيل العلامة':'🔖 علّم هنا';
}
function curSurah(){
 if(sel)return +sel.split(':')[0];
 return +Q[page-1][0][0].split(':')[0];
}
function rngDefaults(){
 var s=curSurah(),n=surahs[s-1][2];
 var from=sel&&+sel.split(':')[0]===s?+sel.split(':')[1]:1;
 $('rngFrom').max=n;$('rngTo').max=n;$('rngFrom').value=from;$('rngTo').value=Math.min(n,from+6);
 $('rngInfo').textContent='المقطع من سورة '+surahs[s-1][1]+' (آياتها '+ar(n)+'). التفسير الصوتي: التفسير الميسر بصوت آية المولّد.';
}
function buildMushaf(){
 var ts=$('tafsirSel');TAFSIRS.forEach(function(r){var o=document.createElement('option');o.value=r[0];o.textContent=r[1];ts.appendChild(o)});
 ts.value=store.get('tafsir',16);
 ts.onchange=function(){store.set('tafsir',ts.value);stopSpeak();loadTafsir()};
 if(TAF_FULL_URL){var tfd=$('tafFullDl');tfd.hidden=false;tfd.href=TAF_FULL_URL}
 renderSurahs('');
 $('surahSearch').oninput=function(){renderSurahs(this.value.trim())};
 $('prevBtn').onclick=function(){go(page-1)};
 $('nextBtn').onclick=function(){go(page+1)};
 $('pageInp').onchange=function(){go(+this.value)};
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
   stopTafsirAudio();stopSpeak();playMode='tafsir';tafsirPlay();
  });
 };
 $('bmkBtn').onclick=function(){
  var b=+store.get('bookmark',0);
  if(b===page){store.set('bookmark','');toast('اتشالت العلامة')}
  else{store.set('bookmark',page);toast('اتحفظت العلامة في صفحة '+ar(page))}
  markBmk();
 };
 $('bmkGo').onclick=function(){var b=+store.get('bookmark',0);if(b)go(b)};
 $('stopBtn').onclick=stop;
 $('sheetClose').onclick=function(){$('sheet').hidden=true;$('v-mushaf').style.paddingBottom='';stopSpeak();stopTafsirAudio()};
 $('speakBtn').onclick=speakTafsir;
 player.onended=function(){onPlayerEnded()};
 player.onerror=function(){$('nowPlaying').textContent='تعذر تحميل الصوت، تأكد من الإنترنت'};
 document.querySelectorAll('.tab').forEach(function(b){b.onclick=function(){
  document.querySelectorAll('.tab').forEach(function(x){x.classList.toggle('active',x===b)});
  ['written','words','audio'].forEach(function(t){$('tab-'+t).hidden=b.dataset.t!==t});
  if(b.dataset.t==='words')loadWords();
 }});
 document.addEventListener('keydown',function(e){if($('v-mushaf').hidden||e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;
  if(e.key==='ArrowLeft')go(page+1);if(e.key==='ArrowRight')go(page-1)});
}
function renderSurahs(f){
 var ul=$('surahList');ul.innerHTML='';
 surahs.forEach(function(s){
  if(f&&(s[1].indexOf(f)<0&&String(s[0])!==f))return;
  var li=document.createElement('li');li.dataset.id=s[0];
  li.innerHTML='<span>'+ar(s[0])+'. '+s[1]+'</span><small>'+ar(s[2])+' آية</small>';
  li.onclick=function(){go(s[3]);$('side').classList.remove('open')};
  ul.appendChild(li);
 });
}
function pageVerses(){return Q[page-1].map(function(v){return v[0]})}
function indexOfSel(){var i=pageVerses().indexOf(sel);return i<0?0:i}
function go(p){
 p=Math.max(1,Math.min(604,p||1));page=p;
 store.set('page',p);history.replaceState(null,'','#mushaf?p='+p+(sel?'&a='+sel:''));
 $('pageInp').value=p;$('recName').textContent=recName();markBmk();
 var box=$('text');box.innerHTML='';
 var first=Q[p-1][0][0].split(':');
 $('pageInfo').textContent='صفحة '+ar(p)+' · '+surahs[first[0]-1][1];
 document.querySelectorAll('#surahList li').forEach(function(li){li.classList.toggle('cur',+li.dataset.id===+first[0])});
 Q[p-1].forEach(function(v){
  var k=v[0].split(':'),s=+k[0],a=+k[1];
  if(a===1){
   var h=document.createElement('span');h.className='sura-head';h.textContent='سورة '+surahs[s-1][1];box.appendChild(h);
   if(s!==1&&s!==9){var b=document.createElement('span');b.className='bism';b.textContent='بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';box.appendChild(b)}
  }
  var sp=document.createElement('span');sp.className='ayah';sp.dataset.k=v[0];
  sp.appendChild(document.createTextNode(v[1]+' '));
  var n=document.createElement('span');n.className='num';n.textContent='﴿'+ar(a)+'﴾';sp.appendChild(n);
  sp.onclick=function(){select(v[0])};
  box.appendChild(sp);box.appendChild(document.createTextNode(' '));
 });
 if(sel&&!box.querySelector('[data-k="'+sel+'"]')){sel=null;$('sheet').hidden=true;stopSpeak()}
 markSel();
 window.scrollTo({top:0});
}
function markSel(){document.querySelectorAll('.ayah').forEach(function(e){e.classList.toggle('sel',e.dataset.k===sel)})}
function select(k){
 sel=k;markSel();history.replaceState(null,'','#mushaf?p='+page+'&a='+k);
 var p=k.split(':');
 $('sel').textContent='سورة '+surahs[p[0]-1][1]+' · آية '+ar(p[1]);
 $('sheet').hidden=false;$('hint').hidden=true;$('v-mushaf').style.paddingBottom='55vh';
 stopSpeak();loadTafsir();showAudioTafsir();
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
/* معاني الكلمات: quran.com word-by-word */
function loadWords(){
 if(!sel)return;var k=sel,box=$('wordsBox');
 box.textContent='جاري التحميل...';
 var show=function(ws){if(sel!==k)return;box.innerHTML='';
  ws.forEach(function(w){var d=document.createElement('div');d.className='w';
   d.innerHTML='<div class="a"></div><div class="m"></div><div class="tr"></div>';
   d.children[0].textContent=w.a;d.children[1].textContent=w.m;d.children[2].textContent=w.t;
   if(w.au)d.onclick=function(){var x=new Audio('https://audio.qurancdn.com/'+w.au);x.play().catch(function(){})};
   box.appendChild(d)})};
 if(wcache[k])return show(wcache[k]);
 fetch('https://api.quran.com/api/v4/verses/by_key/'+k+'?language=en&words=true&word_fields=text_uthmani&word_translation_language=en').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
  var ws=d.verse.words.filter(function(w){return w.char_type_name==='word'}).map(function(w){
   return {a:w.text_uthmani,m:(w.translation&&w.translation.text||'').trim(),t:(w.transliteration&&w.transliteration.text||'').trim(),au:w.audio_url}});
  wcache[k]=ws;show(ws);
 }).catch(function(){if(sel===k)box.textContent='تعذر تحميل معاني الكلمات. تأكد من الإنترنت.'});
}
function showAudioTafsir(){
 var box=$('audioTafsir');box.innerHTML='';
 var p=sel.split(':'),s=+p[0],a=+p[1];
 loadTmap(function(){
  if(sel!==p[0]+':'+p[1])return;
  box.innerHTML='';
  var st=tafClip(s,a);
  if(st===null){box.textContent='لا يوجد تفسير صوتي لهذه الآية.';return}
  var en=tafClipEnd(s,st);
  var t=document.createElement('p');
  t.textContent='مقطع: التفسير الميسر بصوت آية المولّد (قراءة آلية)، سورة '+surahs[s-1][1]+(st===1&&en===surahs[s-1][2]?' كاملة':' الآيات من '+ar(st)+' إلى '+ar(en));
  var au=document.createElement('audio');au.controls=true;au.className='big';au.preload='none';au.src=tafUrl(s,st);
  au.onplay=function(){stop();stopSpeak()};
  box.appendChild(t);box.appendChild(au);
 });
}
function stopTafsirAudio(){document.querySelectorAll('#audioTafsir audio').forEach(function(a){a.pause()})}

/* ---------- قراءة التفسير بصوت آلي (Web Speech) ---------- */
var speaking=false;
function arVoices(){var vs=window.speechSynthesis?speechSynthesis.getVoices():[];return vs.filter(function(v){return /^ar/i.test(v.lang)})}
function pickVoice(){
 var vs=arVoices(),name=store.get('voice','');
 var v=vs.filter(function(x){return x.name===name})[0];
 return v||vs[0]||null;
}
function chunks(t){
 var out=[],parts=t.replace(/\s+/g,' ').split(/(?<=[\.،؛؟!:\n])\s+/),cur='';
 parts.forEach(function(p){
  while(p.length>180){var i=p.lastIndexOf(' ',180);if(i<60)i=180;if(cur){out.push(cur);cur=''}out.push(p.slice(0,i));p=p.slice(i).trim()}
  if((cur+' '+p).length>180){out.push(cur);cur=p}else cur=(cur?cur+' ':'')+p;
 });
 if(cur)out.push(cur);return out.filter(function(x){return x.trim()});
}
function stopSpeak(){speaking=false;if(window.speechSynthesis)speechSynthesis.cancel();var b=$('speakBtn');if(b)b.classList.remove('on')}
function speakText(text,onend){
 if(!window.speechSynthesis){toast('المتصفح ده مش بيدعم القراءة الصوتية');return false}
 var v=pickVoice();
 if(!v){toast('مفيش صوت عربي متثبت على جهازك. ثبّت صوت عربي من إعدادات النظام (Text-to-speech) وجرب تاني.',9000);return false}
 stop();speechSynthesis.cancel();speaking=true;
 var parts=chunks(text),i=0;
 (function nextPart(){
  if(!speaking||i>=parts.length){speaking=false;if(onend)onend();return}
  var u=new SpeechSynthesisUtterance(parts[i++]);u.voice=v;u.lang=v.lang;u.rate=0.95;
  u.onend=nextPart;u.onerror=function(){speaking=false;if(onend)onend()};
  speechSynthesis.speak(u);
 })();
 return true;
}
function speakTafsir(){
 var b=$('speakBtn');
 if(speaking){stopSpeak();return}
 var t=$('tafsirText').textContent;
 if(!t||/^جاري التحميل|^تعذر/.test(t)){toast('استنى التفسير يظهر الأول');return}
 stopTafsirAudio();
 if(speakText(t,function(){b.classList.remove('on')}))b.classList.add('on');
}
App.speakText=speakText;App.stopSpeak=stopSpeak;App.arVoices=arVoices;

/* ---------- التلاوة والتفسير الصوتي ---------- */
function startQueue(list,i,cont){stopTafsirAudio();stopSpeak();playMode='recite';queue=list;qi=i;qCont=!!cont;playCurrent()}
function playCurrent(){
 var k=queue[qi];if(!k){stop();return}
 var p=k.split(':');
 var pg=kmap[k];if(pg&&pg!==page)go(pg);
 player.src='https://everyayah.com/data/'+store.get('reciter',RECITERS[0][0])+'/'+pad(p[0],3)+pad(p[1],3)+'.mp3';
 player.play().catch(function(){});
 document.querySelectorAll('.ayah').forEach(function(e){e.classList.toggle('playing',e.dataset.k===k)});
 $('nowPlaying').textContent='يُتلى الآن: سورة '+surahs[p[0]-1][1]+' آية '+ar(p[1])+(reciteRepeat?' · تكرار':'');
 var el=document.querySelector('.ayah.playing');if(el&&el.scrollIntoView)el.scrollIntoView({block:'center',behavior:'smooth'});
}
function tafsirPlay(){
 var u=tList[ti];if(!u){stop();return}
 playMode='tafsir';
 player.src=u;player.play().catch(function(){});
 var seg=tSegs[ti];
 document.querySelectorAll('.ayah.playing').forEach(function(e){e.classList.remove('playing')});
 $('nowPlaying').textContent='التفسير الصوتي (الميسر - صوت آية المولّد): سورة '+surahs[seg[0]-1][1]+' الآيات '+ar(seg[1])+'–'+ar(seg[2])+(tRepeat?' · تكرار':'');
 var k=seg[0]+':'+seg[1];if(kmap[k]===page){var el=document.querySelector('[data-k="'+k+'"]');if(el)el.classList.add('playing')}
}
function onPlayerEnded(){
 if(playMode==='tafsir'){
  ti++;
  if(ti>=tList.length){if(tRepeat){ti=0;tafsirPlay();return}stop();return}
  tafsirPlay();return;
 }
 next();
}
function next(){
 qi++;
 if(qi>=queue.length){
  if(!qCont&&reciteRepeat&&queue.length){qi=0;playCurrent();return}
  if(qCont&&queue.length>1&&page<604){go(page+1);queue=pageVerses();qi=0;playCurrent();return}
  stop();return;
 }
 playCurrent();
}
function stop(){
 player.pause();playMode=null;queue=[];qi=-1;qCont=false;reciteRepeat=false;tList=[];tSegs=[];ti=-1;tRepeat=false;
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
 // voices
 var vs=$('setVoice');
 function fillVoices(){
  var list=arVoices();vs.innerHTML='';
  if(!list.length){$('voiceInfo').textContent='مفيش صوت عربي على الجهاز ده. ثبّت صوت عربي من إعدادات النظام.';return}
  list.forEach(function(v){var o=document.createElement('option');o.value=v.name;o.textContent=v.name+' ('+v.lang+')';vs.appendChild(o)});
  var cur=pickVoice();if(cur)vs.value=cur.name;
  $('voiceInfo').textContent='الصوت ده آلي ومش صوت شيخ. بيتغير حسب الأصوات المتاحة في جهازك.';
 }
 if(window.speechSynthesis){fillVoices();speechSynthesis.onvoiceschanged=fillVoices}else $('voiceInfo').textContent='المتصفح ده مش بيدعم القراءة الصوتية.';
 vs.onchange=function(){store.set('voice',vs.value)};
 $('voiceTest').onclick=function(){speakText('بسم الله الرحمن الرحيم')};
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
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js').catch(function(){});
route();
})();
