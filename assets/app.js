
'use strict';
const $=id=>document.getElementById(id);
const POPULAR=[['en','English'],['de','German'],['fr','French'],['es','Spanish'],['ja','Japanese'],['ru','Russian'],['zh','Chinese'],['ar','Arabic'],['pt','Portuguese'],['it','Italian'],['pl','Polish'],['uk','Ukrainian'],['fa','Persian'],['nl','Dutch'],['sv','Swedish'],['ko','Korean'],['tr','Turkish'],['id','Indonesian'],['he','Hebrew'],['simple','Simple English'],['bn','Bengali'],['hi','Hindi'],['ur','Urdu'],['ta','Tamil'],['vi','Vietnamese'],['cs','Czech'],['fi','Finnish'],['no','Norwegian'],['el','Greek'],['th','Thai'],['ceb','Cebuano'],['sr','Serbian'],['ms','Malay'],['eu','Basque'],['hy','Armenian'],['ca','Catalan'],['as','Assamese'],['az','Azerbaijani'],['bg','Bulgarian'],['da','Danish'],['et','Estonian'],['ga','Irish'],['hr','Croatian'],['kk','Kazakh'],['lt','Lithuanian'],['lv','Latvian'],['mk','Macedonian'],['ml','Malayalam'],['mr','Marathi'],['my','Burmese'],['ne','Nepali'],['pa','Punjabi'],['ro','Romanian'],['si','Sinhala'],['sk','Slovak'],['sl','Slovenian'],['sq','Albanian'],['te','Telugu'],['uz','Uzbek'],['gl','Galician'],['ka','Georgian'],['kn','Kannada'],['sw','Swahili'],['af','Afrikaans'],['be','Belarusian'],['bs','Bosnian'],['gu','Gujarati'],['is','Icelandic'],['ky','Kyrgyz'],['lb','Luxembourgish'],['mn','Mongolian'],['or','Odia'],['ps','Pashto'],['sd','Sindhi'],['tg','Tajik'],['tt','Tatar'],['yi','Yiddish'],['dag','Dagbani'],['hif','Fiji Hindi'],['zza','Zaza'],['pdc','Pennsylvania German'],['kaa','Karakalpak'],['pag','Pangasinan'],['vo','Volapük'],['gpe','Ghanaian Pidgin English'],['zh-min-nan','Min Nan Chinese'],['zh-yue','Cantonese'],['bat-smg','Samogitian'],['cbk-zam','Chavacano'],['fiu-vro','Võro'],['map-bms','Banyumasan'],['nds-nl','Dutch Low Saxon'],['roa-rup','Aromanian'],['roa-tara','Tarantino']];
const langs=new Map();POPULAR.forEach(([c,n])=>langs.set(c+'wiki',{code:c+'wiki',short:c,name:n}));
const S={events:[],counts:{},articles:{},editors:{},botBy:{},newBy:{},sizes:[],session:[],total:0,active:new Set(),
 selected:new Set(['enwiki']),all:true,paused:false,queue:[],source:null,start:Date.now(),lastAt:0,
 sound:false,editSound:true,theme:'dark',ambient:'none',soundType:'piano',volume:.18,motion:.65,minimal:false,hideBots:true,hideLogs:true,limit:25,groupBursts:true,
 muted:new Set(),seen:new Set(),logBy:{},botLogBy:{},topPeriod:'today',audio:null,ambientNodes:[],lastSound:0,voices:0,logTimes:[],ripples:[],ringCursor:0,labelCursor:0,angle:0,velocity:0,zoom:1,pointers:new Map(),
 range:'1h',rankWindow:'session',rankStart:0,lastRank:{},history:{},lastSave:0,milestone:1000,feedDirty:true,rankDirty:true,recent:[],recentBy:{},showPerf:false,fpsFrames:0,fpsAt:0,longTasks:0};
try{S.history=JSON.parse(localStorage.getItem('wm:history')||'{}')||{}}catch(e){S.history={}}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fmt(n){return Number(n||0).toLocaleString('en-US')}
function fmtDateTime(v){const d=new Date(v);if(isNaN(d))return '—';
 /* Always name the timezone: a bare time is ambiguous (UTC vs local). */
 try{return d.toLocaleString(undefined,{day:'2-digit',month:'2-digit',year:'numeric',
  hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZoneName:'short'})}
 catch(e){return d.toLocaleString()+' '+Intl.DateTimeFormat().resolvedOptions().timeZone}}
function hash(s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%360;return h}
/* Hatnote-inspired techniques, original implementation (no copied code/assets):
   slim events, deterministic article spots, sqrt-capped size, long-fade pooled
   rings/labels, bell/pluck sign sounds, voice cap, weighted rate, log cap. */
const RING_POOL_SIZE=96,RING_LIFE_MS=7200,LABEL_POOL_SIZE=5,VOICE_CAP=15,LOG_CAP_PER_SEC=3,RATE_TAU_SEC=25;
function hash32(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function editSize(delta){return Math.min(1,Math.sqrt(Math.abs(Number(delta)||0))/70)} /* sqrt, capped */
function articleSpot(e){const h=hash32(e.wiki+'|'+e.title),a=(h%3600)/3600*Math.PI*2,rad=.16+((h>>>12)%1000)/1000*.66;
 return{x:Math.cos(a)*rad,y:Math.sin(a)*rad*.82,size:editSize(e.delta)}}
function spawnRing(e){let ring=S.ripples[S.ringCursor];
 if(!ring){ring={wiki:'',at:0,x:0,y:0,size:0,delta:0};S.ripples[S.ringCursor]=ring}
 S.ringCursor=(S.ringCursor+1)%RING_POOL_SIZE;
 const spot=articleSpot(e);ring.wiki=e.wiki;ring.at=performance.now();ring.x=spot.x;ring.y=spot.y;ring.size=spot.size;ring.delta=e.delta;ring.title=e.title;ring.key=e.key;return ring}
const COLORS={enwiki:'#7fe3cf',dewiki:'#e3c88f',frwiki:'#b6a0e1',eswiki:'#f0a58a',jawiki:'#f2a7b8',ruwiki:'#8fb8e8',zhwiki:'#e6d98a',arwiki:'#8fd6a8',ptwiki:'#81c4e8',itwiki:'#e0b18a',urwiki:'#a8e6a1',hiwiki:'#f5c97b',bnwiki:'#9ad6c2'};
function color(code){return COLORS[code]||('hsl('+hash(code)+' 62% 72%)')}
function isEdition(w){return /^[a-z0-9_-]+wiki$/.test(w)&&!/(commons|wikidata|meta|mediawiki|species|incubator|sources|voyage|quote|news|books|test|donate|foundation|outreach)wiki$/.test(w)}
function language(code){if(!langs.has(code)){const short=code.replace(/wiki$/,'');let name=short.toUpperCase();
 const SPECIAL={simple:'Simple English','zh-min-nan':'Min Nan Chinese','zh-yue':'Cantonese',dag:'Dagbani',hif:'Fiji Hindi',zza:'Zaza',pdc:'Pennsylvania German',kaa:'Karakalpak',pag:'Pangasinan',vo:'Volapük',gpe:'Ghanaian Pidgin English',ceb:'Cebuano',war:'Waray',min:'Minangkabau',ace:'Acehnese',bug:'Buginese',bjn:'Banjar',gor:'Gorontalo',mad:'Madurese',sco:'Scots',ang:'Old English',got:'Gothic',la:'Latin',sa:'Sanskrit',pi:'Pali',cu:'Old Church Slavonic',nv:'Navajo',chr:'Cherokee',iu:'Inuktitut',kl:'Kalaallisut',haw:'Hawaiian',mi:'Māori',sm:'Samoan',to:'Tongan',fj:'Fijian',mg:'Malagasy',rw:'Kinyarwanda',sn:'Shona',st:'Sesotho',tn:'Tswana',ts:'Tsonga',ve:'Venda',xh:'Xhosa',zu:'Zulu',wo:'Wolof',yo:'Yoruba',ig:'Igbo',ha:'Hausa',am:'Amharic',ti:'Tigrinya',so:'Somali',om:'Oromo',ff:'Fula',kab:'Kabyle',shi:'Tachelhit',zgh:'Standard Moroccan Tamazight'};if(SPECIAL[short])name=SPECIAL[short];else try{const n=new Intl.DisplayNames(['en'],{type:'language'}).of(short.replace(/_/g,'-'));if(n&&n.toLowerCase()!==short.toLowerCase())name=n}catch(e){}
 langs.set(code,{code,short,name})}return langs.get(code)}
function base(e){const c=(e.wiki||'enwiki').replace(/wiki$/,'').replace(/_/g,'-');return 'https://'+c+'.wikipedia.org'}
function articleUrl(wiki,title){return 'https://'+wiki.replace(/wiki$/,'').replace(/_/g,'-')+'.wikipedia.org/wiki/'+encodeURIComponent(title.replace(/ /g,'_'))}
function ago(ts){const n=Math.max(0,Math.floor(Date.now()/1000-ts));return n<5?'just now':n<60?n+'s ago':n<3600?Math.floor(n/60)+'m ago':Math.floor(n/3600)+'h ago'}
function chosen(wiki){return S.all||S.selected.has(wiki)}
function savePrefs(){try{localStorage.setItem('wm:prefs',JSON.stringify({selected:[...S.selected],all:S.all,sound:S.sound,editSound:S.editSound,ambient:S.ambient,soundType:S.soundType,volume:S.volume,motion:S.motion,minimal:S.minimal,hideBots:S.hideBots,hideLogs:S.hideLogs,limit:S.limit,muted:[...S.muted],theme:S.theme,showPerf:S.showPerf,groupBursts:S.groupBursts}))}catch(e){}}
function loadPrefs(){try{const p=JSON.parse(localStorage.getItem('wm:prefs')||'null');if(!p){S.all=true;return}
 S.selected=new Set((p.selected||['enwiki']).filter(w=>/^[a-z0-9_-]+wiki$/.test(w)));S.all=!!p.all;S.sound=!!p.sound;S.editSound=p.editSound!==false;S.ambient=p.ambient===true?'piano':(p.ambient==='forest'?'breeze':(p.ambient||'none'));if(!['none','piano','breeze','ocean','rain','night'].includes(S.ambient))S.ambient='none';S.soundType=p.soundType||'piano';
 S.volume=Math.min(1,Math.max(0,Number(p.volume)||.18));S.motion=Math.min(1,Math.max(0,Number(p.motion)||.65));S.minimal=!!p.minimal;
 S.hideBots=p.hideBots!==false;S.hideLogs=p.hideLogs!==false;S.limit=Math.min(100,Math.max(10,Number(p.limit)||25));
 S.muted=new Set(p.muted||[]);S.theme=p.theme==='light'?'light':'dark';S.showPerf=!!p.showPerf;S.groupBursts=p.groupBursts!==false}catch(e){}}
let lastFloat=0,labelPool=null;const labelSpots=[];
function editorFloat(e){
 if(reduced()||e.bot)return;
 const now=performance.now();if(now-lastFloat<850)return;
 const box=$('editorFloats');if(!box||!box.parentElement||!box.parentElement.offsetParent)return;
 const spot=articleSpot(e);let x=50+spot.x*32,y=50+spot.y*32;
 for(let i=labelSpots.length-1;i>=0;i--)if(now-labelSpots[i].at>4800)labelSpots.splice(i,1);
 if(labelSpots.length>=5)return;
 for(const q of labelSpots){if(Math.abs(q.x-x)<24&&Math.abs(q.y-y)<11){y=q.y+(y>=q.y?12:-12)}}
 y=Math.max(10,Math.min(88,y));x=Math.max(16,Math.min(84,x));
 if(labelSpots.some(q=>Math.abs(q.x-x)<20&&Math.abs(q.y-y)<9))return;
 labelSpots.push({x,y,at:now});lastFloat=now;
 if(!labelPool){labelPool=[];for(let i=0;i<LABEL_POOL_SIZE;i++){const el=document.createElement('div');
   el.className='editorFloat';el.appendChild(document.createElement('span'));el.appendChild(document.createElement('small'));
   box.appendChild(el);labelPool.push(el)}}
 const el=labelPool[S.labelCursor];S.labelCursor=(S.labelCursor+1)%LABEL_POOL_SIZE;
 el.style.left=x+'%';el.style.top=y+'%';
 el.style.color=color(e.wiki);el.style.fontSize=(11+spot.size*4)+'px';
 el.children[0].textContent='✍️ '+String(e.user).slice(0,24);
 el.children[1].textContent=language(e.wiki).name+' · '+e.title.slice(0,28);
 el.style.animation='none';void el.offsetWidth;el.style.animation='';
}
const CALM_LINES=[
 '☕ Somewhere, a volunteer just fixed a comma. The world is healing.',
 '🌱 Every edit is a small seed. Wikipedia is a very large garden.',
 '📚 Fun fact: Wikipedia has articles in more than 300 languages.',
 '🐢 Slow and steady: thousands of editors improve one sentence at a time.',
 '✨ A new article is born somewhere every few minutes.',
 '🧘 Breathe in… someone just added a citation. Breathe out… knowledge grows.',
 '🦉 Night owls edit while the other side of Earth sleeps. The encyclopedia never does.',
 '🍰 No edit is too small. Even fixing one letter is a gift to a future reader.',
 '🌍 The globe pulses are languages, not locations — knowledge has no single home.',
 '💤 Bots do the boring chores so humans can write the interesting parts.'];
let calmIdx=0;
function calmLine(){const el=$('funnyLine');if(!el||document.hidden)return;
 el.style.transition='opacity .6s';el.style.opacity=0;
 setTimeout(()=>{calmIdx=(calmIdx+1)%CALM_LINES.length;el.textContent=CALM_LINES[calmIdx];el.style.opacity=1},620)}
function heartCatch(){if(reduced())return;const el=$('heartCatch');if(!el)return;el.classList.remove('pop');el.addEventListener('animationend',()=>el.classList.remove('pop'),{once:true});requestAnimationFrame(()=>el.classList.add('pop'))}
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),3000)}
function reduced(){return S.minimal||matchMedia('(prefers-reduced-motion: reduce)').matches}
/* ---- live stream: O(1) counters, throttled rendering (performance) ---- */
function normalize(r){const l=r.length||{},wiki=r.wiki||'unknownwiki',title=String(r.title||'(untitled)').slice(0,160);
 return{key:wiki+'|'+(r.id||'')+'|'+(r.timestamp||''),wiki,title,
 user:String(r.user||'Anonymous').slice(0,64),comment:String(r.comment||'').slice(0,140),type:r.type||'edit',
 ts:Number(r.timestamp)||Date.now()/1000,bot:!!r.bot,minor:!!r.minor,ns:Number(r.namespace)||0,
 delta:(Number(l.new)||0)-(Number(l.old)||0),oldLen:l.old==null?null:Number(l.old),newLen:l.new==null?null:Number(l.new),
 revNew:r.revision&&r.revision.new?Number(r.revision.new):0}} /* slim: no raw payload retained */
function pruneRecent(nowSec){while(S.recent.length&&S.recent[0].at<nowSec-150){const old=S.recent.shift();
  if(!old.aged){S.recentBy[old.wiki]=Math.max(0,(S.recentBy[old.wiki]||1)-1)}}
 for(const item of S.recent){if(item.at>=nowSec-60)break;if(!item.aged){item.aged=true;
  S.recentBy[item.wiki]=Math.max(0,(S.recentBy[item.wiki]||1)-1)}}}
function record(e){
 const arrived=Date.now()/1000;S.recent.push({at:arrived,wiki:e.wiki,bot:e.bot,log:e.type==='log'||e.type==='categorize',aged:false});S.recentBy[e.wiki]=(S.recentBy[e.wiki]||0)+1;pruneRecent(arrived);
 S.total++;S.active.add(e.wiki);S.counts[e.wiki]=(S.counts[e.wiki]||0)+1;
 if(e.bot)S.botBy[e.wiki]=(S.botBy[e.wiki]||0)+1;
 if(e.type==='new')S.newBy[e.wiki]=(S.newBy[e.wiki]||0)+1;
 if(e.type==='log'||e.type==='categorize'){S.logBy[e.wiki]=(S.logBy[e.wiki]||0)+1;if(e.bot)S.botLogBy[e.wiki]=(S.botLogBy[e.wiki]||0)+1}
 if(!e.bot&&(e.type==='edit'||e.type==='new')&&Number(e.ns||0)===0){
   const ak=e.wiki+'|'+e.title;S.articles[ak]=(S.articles[ak]||0)+1;
   const ek=e.wiki+'|'+e.user;S.editors[ek]=(S.editors[ek]||0)+1;
   const m=Math.floor(e.ts/60)*60;S.history[m]=S.history[m]||{};S.history[m][e.wiki]=(S.history[m][e.wiki]||0)+1;
 }
 S.sizes.push(e.delta);if(S.sizes.length>600)S.sizes.shift();
 S.session.push(e);if(S.session.length>12000)S.session.splice(0,3000);
 S.lastAt=Date.now();
 if(Date.now()-S.lastSave>20000){S.lastSave=Date.now();try{localStorage.setItem('wm:history',JSON.stringify(S.history))}catch(x){}}
}
let inbox=[],flushScheduled=false,renderScheduled=false;
function scheduleRender(){if(renderScheduled)return;renderScheduled=true;
 requestAnimationFrame(()=>{renderScheduled=false;if(document.hidden)return;
  if(S.feedDirty&&$('v-live').classList.contains('active')&&!S.paused){feed();S.feedDirty=false}
  if(S.rankDirty&&$('v-globe').classList.contains('active')){rankings();S.rankDirty=false}})}

function enqueue(raw){inbox.push(raw);if(inbox.length>400)inbox.splice(0,inbox.length-400);
 if(!flushScheduled){flushScheduled=true;requestAnimationFrame(flushInbox)}}
function flushInbox(){flushScheduled=false;const batch=inbox.splice(0,140);
 for(const r of batch)onEvent(r);if(!document.hidden)stats();
 if(inbox.length&&!flushScheduled){flushScheduled=true;requestAnimationFrame(flushInbox)}}
function onEvent(raw){
 const e=normalize(raw);
 if(!isEdition(e.wiki))return; /* scope: Wikipedia editions only, no Commons/Wikidata */
 if(S.seen.has(e.key))return;S.seen.add(e.key);
 if(S.seen.size>4000){let i=0;for(const k of S.seen){S.seen.delete(k);if(++i>2000)break}}
 language(e.wiki);record(e);if(window.WMModes)WMModes.onEdit(e);
 let logCapped=false;
 if(e.type==='log'||e.type==='categorize'){const nowMs=Date.now();
   S.logTimes=S.logTimes.filter(t=>nowMs-t<1000);
   if(S.logTimes.length>=LOG_CAP_PER_SEC)logCapped=true;else S.logTimes.push(nowMs)}
 if(!logCapped){
  if(S.paused){S.queue.push(e);if(S.queue.length>600)S.queue.shift()}
  else{S.events.unshift(e);if(S.events.length>300)S.events.pop()}
 }
 if(!logCapped&&chosen(e.wiki)&&!(S.hideBots&&e.bot)&&!(S.hideLogs&&(e.type==='log'||e.type==='categorize'))){
   spawnRing(e);tone(e.wiki,false,e);editorFloat(e);
   const n=selectedTotal();
   if(n>=S.milestone){heartCatch();toast('🎉 '+fmt(S.milestone)+' edits observed — knowledge never sleeps');S.milestone+=1000}
 }
 S.feedDirty=true;S.rankDirty=true;scheduleRender();
}
function selectedCodes(){return S.all?[...langs.keys()].filter(isEdition):[...S.selected].filter(isEdition)}
function selectedTotal(){let n=0;for(const k of selectedCodes())n+=S.counts[k]||0;return n}
function connect(){
 if(S.source)S.source.close();
 setStatus('wait','Connecting…');
 const es=new EventSource('https://stream.wikimedia.org/v2/stream/recentchange');S.source=es;
 es.onopen=()=>setStatus('live','Live stream');
 es.onmessage=ev=>{try{const r=JSON.parse(ev.data);
   /* early filter: drop canary/non-edition/other types before queueing */
   if((r.meta&&r.meta.domain==='canary')||!isEdition(r.wiki||''))return;
   if(r.type==='edit'||r.type==='new'||r.type==='log')enqueue(r)}catch(x){}};
 es.onerror=()=>{setStatus('wait','Reconnecting…');es.close();setTimeout(()=>{if(S.source===es)connect()},2500)};
}
function setStatus(mode,msg){$('status').textContent=msg;$('footStatus').textContent=msg;
 $('dot').className='dot '+(mode==='live'?'live':mode==='off'?'off':'')}
/* ---- counters: computed from aggregates, never rescanning events ---- */
function stats(){
 const nowSec=Date.now()/1000;pruneRecent(nowSec);
 const codes=selectedCodes(),codeSet=new Set(codes);let n=0,bots=0,news=0,active=0,weighted=0;
 for(const k of codes){let c=S.counts[k]||0;const b=S.botBy[k]||0,l=S.logBy[k]||0,bl=S.botLogBy[k]||0;
  if(S.hideBots)c-=b;if(S.hideLogs)c-=(l-(S.hideBots?bl:0));c=Math.max(0,c);
  n+=c;bots+=b;news+=S.newBy[k]||0;if(c>0)active++}
 for(const item of S.recent){if(!codeSet.has(item.wiki))continue;
  if(S.hideBots&&item.bot)continue;if(S.hideLogs&&item.log)continue;
  weighted+=Math.exp(-(nowSec-item.at)/RATE_TAU_SEC)}
 const m=Math.round(weighted*60/RATE_TAU_SEC); /* weighted edits/min, smooth */
 $('mTotal').textContent=fmt(n);$('mRate').textContent=fmt(m);$('mActive').textContent=fmt(active);
 $('mHuman').textContent=n?Math.round((n-bots)/n*100)+'%':'0%';
 $('mBots').textContent=n?Math.round(bots/n*100)+'%':'0%';
 $('mNew').textContent=fmt(news);$('pMinute').textContent=fmt(m);
 $('pBar').style.width=Math.min(100,m/600*100)+'%'; /* bar full = 600 edits/min */
 const up=Math.floor((Date.now()-S.start)/1000);
 $('pUptime').textContent=String(Math.floor(up/60)).padStart(2,'0')+':'+String(up%60).padStart(2,'0');
 $('pLast').textContent=S.lastAt?ago(S.lastAt/1000):'Waiting…';
 if($('homeTotal')){$('homeTotal').textContent=fmt(n);$('homeRate').textContent=fmt(m);$('homeActive').textContent=fmt(active)}
 $('pShowing').textContent=S.all?'All languages':[...S.selected].map(w=>language(w).name).join(', ')||'None';
}
/* ---- feed: rendered at most ~1.4x/sec, capped rows ---- */
function visibleEvents(){
 const q=$('search').value.trim().toLowerCase(),type=$('typeSel').value,out=[];
 for(const e of S.events){
   if(!chosen(e.wiki)||!isEdition(e.wiki))continue;
   if(S.hideBots&&e.bot)continue;
   if(S.hideLogs&&(e.type==='log'||e.type==='categorize'))continue;
   if(type!=='all'&&e.type!==type)continue;
   if(q&&!(e.title+' '+e.user+' '+language(e.wiki).name+' '+e.comment).toLowerCase().includes(q))continue;
   out.push(e);if(out.length>=S.limit)break;
 }
 out.sort((a,b)=>b.ts-a.ts);if(!S.groupBursts)return out;
 const grouped=[];for(const e of out){const last=grouped[grouped.length-1];
  if(last&&last.wiki===e.wiki&&last.user===e.user&&last.type===e.type&&last.title===e.title&&Math.abs(last.ts-e.ts)<=45)last.burstCount=(last.burstCount||1)+1;
  else grouped.push({...e,burstCount:1})}
 return grouped;
}
function feed(){
 const list=visibleEvents();
 $('feed').innerHTML=list.length?list.map(e=>
  '<article class="event"><div class="time">'+new Date(e.ts*1000).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'})+
  '<div class="meta">'+ago(e.ts)+'</div></div>'+
  '<div class="langcol"><span class="lang" data-langpick="'+esc(e.wiki)+'"><i class="swatch" style="--c:'+color(e.wiki)+'"></i>'+esc(language(e.wiki).name)+'</span>'+
  '<div class="meta">'+esc(e.wiki)+'</div></div>'+
  '<div style="min-width:0"><a class="articleTitle" target="_blank" rel="noopener" title="Open article" href="'+esc(articleUrl(e.wiki,e.title))+'">'+esc(e.title)+' ↗</a>'+
  '<div class="meta">'+esc(e.user)+(e.bot?' · bot':'')+(e.minor?' · minor':'')+' · '+esc(e.comment||'No summary')+(e.burstCount>1?' · '+e.burstCount+' rapid edits grouped':'')+'</div>'+
  '<button class="btn inspect" data-inspect="'+esc(e.key)+'">🔍 History</button>'+(e.revNew?' <a class="btn inspect" target="_blank" rel="noopener" href="'+esc(base(e))+'/w/index.php?diff='+encodeURIComponent(e.revNew)+'">View this edit ↗</a>':'')+'</div>'+
  '<div><span class="type '+esc(e.type)+'">'+esc(e.type)+'</span><div class="delta '+(e.delta>=0?'pos':'neg')+'">'+(e.delta>0?'+':'')+fmt(e.delta)+' B</div></div></article>'
 ).join(''):'<div class="empty">'+(S.total?'No edits match these filters.<br><button class="btn" id="showAllBtn">Show all</button>':'<span class="spinner"></span>Waiting for live edits…')+'</div>';
 const b=$('showAllBtn');if(b)b.onclick=()=>{$('search').value='';$('typeSel').value='all';S.hideBots=false;S.hideLogs=false;$('hideBots').checked=false;$('hideLogs').checked=false;savePrefs();feed()};
}
function topOf(obj,n){return Object.entries(obj).sort((a,b)=>b[1]-a[1]).slice(0,n)}
function langTable(items,max){const prev=S.prevRank||{};
 if(!items.length)return '<div class="empty">Waiting for edits…</div>';
 return '<table class="table"><thead><tr><th>#</th><th>Edition</th><th>Edits</th><th></th><th>Move</th></tr></thead><tbody>'+
 items.map(([code,count],i)=>{
  const old=prev[code],move=old==null?'<span class="move">—</span>':i<old?'<span class="move up">▲ overtook</span>':i>old?'<span class="move down">▼ fell</span>':'<span class="move">—</span>';
  return '<tr><td class="rank">'+(i+1)+'</td><td><span class="lang" data-langpick="'+esc(code)+'"><i class="swatch" style="--c:'+color(code)+'"></i>'+esc(language(code).name)+'</span><div class="meta">'+esc(code)+'</div></td>'+
  '<td class="countCell">'+fmt(count)+'</td><td><div class="rbar"><i style="width:'+Math.max(3,count/max*100)+'%;background:'+color(code)+'"></i></div></td><td>'+move+'</td></tr>'
 }).join('')+'</tbody></table>';
}
function rankings(){
 const now=Date.now()/1000,win=S.rankWindow,cut=Math.max(S.rankStart,win==='10m'?now-600:win==='1h'?now-3600:0);
 let lc=S.counts;
 if(cut>0){lc={};for(const e of S.session){if(e.ts>=cut&&isEdition(e.wiki))lc[e.wiki]=(lc[e.wiki]||0)+1}}
 const items=topOf(Object.fromEntries(Object.entries(lc).filter(([k])=>isEdition(k))),15);
 const max=items.length?items[0][1]:1;
 $('langRank').innerHTML=langTable(items,max);
 const newRank={};items.forEach(([code],i)=>newRank[code]=i);
 $('globeLeaders').innerHTML=langTable(items.slice(0,8),max);S.prevRank=newRank;S.lastRank=newRank;
 const af=$('rankArticleLang').value;
 const arts=topOf(Object.fromEntries(Object.entries(S.articles).filter(([k])=>!af||k.startsWith(af+'|'))),12);
 $('artRank').innerHTML=articleTable(arts);
 $('articlesList').innerHTML=articleTable(topOf(S.articles,20));hydrateThumbs($('artRank'));hydrateThumbs($('articlesList'));
 const eds=topOf(S.editors,20);
 $('editorsList').innerHTML=eds.length?'<table class="table"><thead><tr><th>#</th><th>Editor</th><th>Edition</th><th>Edits</th></tr></thead><tbody>'+
  eds.map(([k,v],i)=>{const[w,...rest]=k.split('|');return '<tr><td class="rank">'+(i+1)+'</td><td>'+esc(rest.join('|'))+'</td><td>'+esc(language(w).name)+'</td><td class="countCell">'+fmt(v)+'</td></tr>'}).join('')+'</tbody></table>'
  :'<div class="empty">Waiting for edits…</div>';
}
const thumbCache=new Map(),thumbPending=new Map();
try{const saved=JSON.parse(localStorage.getItem('wm:thumbs')||'{}');
 for(const[k,v]of Object.entries(saved))if(typeof v==='string'&&v)thumbCache.set(k,v)}catch(e){}
function saveThumbCache(){try{const o={};
 for(const[k,v]of[...thumbCache].filter(([,v])=>v).slice(-200))o[k]=v;
 localStorage.setItem('wm:thumbs',JSON.stringify(o))}catch(e){}}
function thumbImg(url){return '<img class="listThumb" src="'+esc(url)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.outerHTML=\'<span class=listThumb>📄</span>\'">'}
function thumbSpan(wiki,title){const k=wiki+'|'+title,url=thumbCache.get(k);
 if(url)return thumbImg(url);
 if(thumbCache.has(k))return '<span class="listThumb">📄</span>'; /* known: no image */
 return '<span class="listThumb" data-thumb="'+esc(k)+'">📄</span>'}
async function fetchThumbs(wiki,titles){
 const short=wiki.replace(/wiki$/,'').replace(/_/g,'-');
 for(let i=0;i<titles.length;i+=40){
  const chunk=titles.slice(i,i+40);let done=false;
  for(let attempt=0;attempt<2&&!done;attempt++){
   try{const params=new URLSearchParams({origin:'*',format:'json',action:'query',prop:'pageimages',piprop:'thumbnail',pithumbsize:'92',titles:chunk.join('|')});
    const r=await fetch('https://'+short+'.wikipedia.org/w/api.php?'+params.toString());
    if(!r.ok)throw new Error('HTTP '+r.status);
    const d=await r.json(),q=d.query||{},alias={};
    (q.normalized||[]).forEach(x=>alias[x.from]=x.to);
    (q.redirects||[]).forEach(x=>alias[x.from]=x.to);
    const byTitle={};Object.values(q.pages||{}).forEach(pg=>{byTitle[pg.title]=pg.thumbnail?pg.thumbnail.source:null});
    chunk.forEach(t=>{let canon=t;for(let hop=0;hop<4&&alias[canon];hop++)canon=alias[canon];
     thumbCache.set(wiki+'|'+t,byTitle[canon]||null)});
    done=true;
   }catch(e){if(attempt===0)await new Promise(res=>setTimeout(res,600))}
  } /* on total failure leave uncached so a later render retries */
 }
 saveThumbCache();
}
function ensureThumbs(keys){
 const byWiki={};
 [...new Set(keys)].forEach(k=>{if(thumbCache.has(k)||thumbPending.has(k))return;
  const i=k.indexOf('|');(byWiki[k.slice(0,i)]=byWiki[k.slice(0,i)]||[]).push(k.slice(i+1))});
 for(const[wiki,titles]of Object.entries(byWiki)){
  const p=fetchThumbs(wiki,titles).finally(()=>titles.forEach(t=>thumbPending.delete(wiki+'|'+t)));
  titles.forEach(t=>thumbPending.set(wiki+'|'+t,p));
 }
 /* Every caller awaits the shared promise for its keys, even if another
    list (e.g. My collection) started the fetch first — this was the race
    that left Daily 3 showing 📄 while the collection showed the image. */
 return Promise.all([...new Set(keys)].map(k=>thumbPending.get(k)||Promise.resolve()));
}
async function hydrateThumbs(root){if(!root)return;
 for(let pass=0;pass<3;pass++){
  const els=[...root.querySelectorAll('[data-thumb]')];
  if(!els.length)return;
  await ensureThumbs(els.map(el=>el.dataset.thumb));
  let replaced=0;
  root.querySelectorAll('[data-thumb]').forEach(el=>{const url=thumbCache.get(el.dataset.thumb);
   if(url){el.outerHTML=thumbImg(url);replaced++}
   else if(thumbCache.has(el.dataset.thumb)){el.removeAttribute('data-thumb');replaced++}});
  if(!replaced)return; /* fetch failed twice; next render will retry */
  /* loop again: the list may have re-rendered while we were fetching */
 }
}
function articleTable(items){
 if(!items.length)return '<div class="empty">Waiting for article edits…</div>';
 const max=items[0][1];
 return '<table class="table"><thead><tr><th>#</th><th>Article</th><th>Edits</th><th></th></tr></thead><tbody>'+
 items.map(([k,v],i)=>{const[w,...rest]=k.split('|'),title=rest.join('|');
  return '<tr class="clickable" data-article="'+esc(w)+'|'+esc(title)+'"><td class="rank">'+(i+1)+'</td><td>'+thumbSpan(w,title)+'<span class="lang"><i class="swatch" style="--c:'+color(w)+'"></i>'+esc(title)+'</span><div class="meta">'+esc(language(w).name)+' · tap for history</div></td>'+
  '<td class="countCell">'+fmt(v)+'</td><td><div class="rbar"><i style="width:'+Math.max(3,v/max*100)+'%;background:'+color(w)+'"></i></div></td></tr>'}).join('')+'</tbody></table>';
}
/* ---- globe: guaranteed paint, capped DPR, pauses off-screen ---- */
const LAND=[[[-168,72],[-140,70],[-120,58],[-130,48],[-124,38],[-110,28],[-98,18],[-82,8],[-78,25],[-60,48],[-80,60],[-105,72]],
[[-82,12],[-65,8],[-48,-2],[-42,-20],[-55,-40],[-70,-55],[-78,-25]],
[[-12,70],[15,72],[35,60],[55,55],[75,60],[100,55],[125,50],[145,58],[160,48],[150,35],[130,20],[110,5],[100,-10],[120,-20],[145,-10],[155,-25],[135,-40],[115,-35],[105,-10],[80,5],[60,25],[40,35],[25,45],[10,35],[-10,35],[-20,15],[-5,0],[10,-10],[25,-35],[35,-25],[45,-15],[50,5],[35,20],[20,10],[10,0],[-10,5],[-20,15],[-35,30]],
[[-52,82],[-20,80],[-18,65],[-42,58],[-55,68]]];
function inPoly(lon,lat,p){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];
 if(((a[1]>lat)!==(b[1]>lat))&&(lon<(b[0]-a[0])*(lat-a[1])/(b[1]-a[1])+a[0]))hit=!hit}return hit}
let landDots=null,globeVisible=true,globeRAF=0,lastFrame=0,starPool=null,gradientCache={key:''};
function drawGlobeUnsafe(){
 const c=$('globe');if(!c)throw new Error('Globe canvas missing');const x=c.getContext('2d');if(!x)throw new Error('Canvas 2D context unavailable');
 const w=c.clientWidth||600,h=c.clientHeight||340,d=Math.min(1.2,devicePixelRatio||1);
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
 const cx=w/2,cy=h/2,r=Math.min(w,h)*.46*S.zoom,t=S.angle;
 if(!landDots){landDots=[];for(let lat=-76;lat<=78;lat+=2.6)for(let lon=-178;lon<=178;lon+=2.6)
   if(LAND.some(p=>inPoly(lon,lat,p)))landDots.push([lon,lat])}
 if(!starPool){starPool=[];for(let i=0;i<70;i++)starPool.push([(hash('s'+i)%1000)/1000,(hash('y'+i)%1000)/1000,i])}
 for(const[sfx,sfy,i]of starPool){x.fillStyle='rgba(205,232,238,'+(.12+.3*(.5+.5*Math.sin(t*2+i)))+')';x.fillRect(sfx*w,sfy*h,1.2,1.2)}
 const gKey=Math.round(w)+'x'+Math.round(h)+'x'+Math.round(r)+'x'+Math.round((S.angle%(Math.PI*2))*8)+'x'+Math.floor(Date.now()/600000);
 if(gradientCache.key!==gKey){const aura=x.createRadialGradient(cx,cy,r*.8,cx,cy,r*1.35);
  aura.addColorStop(0,'rgba(90,190,205,.30)');aura.addColorStop(1,'rgba(90,190,205,0)');
  const earth=x.createRadialGradient(cx-r*.35,cy-r*.42,2,cx,cy,r);
  earth.addColorStop(0,'#35738a');earth.addColorStop(.65,'#17465e');earth.addColorStop(1,'#071a2c');
  const utcH=new Date().getUTCHours()+new Date().getUTCMinutes()/60;
  const sunLon=(180-utcH*15)*Math.PI/180; /* subsolar longitude, approx */
  const termX=cx+Math.sin(sunLon-S.angle)*r; /* terminator centre on disc */
  const night=x.createLinearGradient(termX-r*.55,cy,termX+r*.55,cy);
  const nightSide=Math.cos(sunLon-S.angle)>=0?1:-1;
  night.addColorStop(0,nightSide>0?'rgba(0,0,10,0)':'rgba(0,0,10,.55)');
  night.addColorStop(1,nightSide>0?'rgba(0,0,10,.55)':'rgba(0,0,10,0)');
  gradientCache={key:gKey,aura,earth,night}} /* pooled canvas gradients */
 x.fillStyle=gradientCache.aura;x.beginPath();x.arc(cx,cy,r*1.35,0,7);x.fill();
 x.fillStyle=gradientCache.earth;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();
 x.save();x.beginPath();x.arc(cx,cy,r,0,7);x.clip();
 for(const[lon,lat]of landDots){const la=lat*Math.PI/180,lo=lon*Math.PI/180-S.angle;
   const front=Math.cos(lo)*Math.cos(la);if(front<-.02)continue;
   x.fillStyle='rgba(165,216,172,'+(.55+Math.max(0,front)*.4)+')';
   x.beginPath();x.arc(cx+Math.sin(lo)*Math.cos(la)*r,cy-Math.sin(la)*r,Math.max(1.1,r/150),0,7);x.fill()}
 x.fillStyle=gradientCache.night;x.fillRect(cx-r,cy-r,2*r,2*r);x.restore();
 x.strokeStyle='rgba(140,220,235,.85)';x.lineWidth=1.6;x.shadowColor='rgba(110,210,230,.8)';x.shadowBlur=18;x.beginPath();x.arc(cx,cy,r,0,7);x.stroke();x.shadowBlur=0;
 const leaders=topOf(Object.fromEntries(Object.entries(S.counts).filter(([k])=>isEdition(k))),6),now=performance.now();x.save();x.beginPath();x.arc(cx,cy,r,0,7);x.clip();
 leaders.forEach(([code],i)=>{const a=t*.35+i*1.05,rad=r*(.42+(hash(code)%5)*.07);
   const px=cx+Math.cos(a)*rad,py=cy+Math.sin(a)*rad*.58,p=.5+.5*Math.sin(now/450+i*1.7);
   x.globalAlpha=.55+.45*p;x.fillStyle=color(code);
   x.beginPath();x.arc(px,py,2.2+2.6*p*S.motion,0,7);x.fill();x.globalAlpha=1});
 for(const p of S.ripples){if(!p||!p.at)continue;const age=(now-p.at)/RING_LIFE_MS;if(age>=1)continue;
   const px=cx+p.x*r,py=cy+p.y*r,ease=1-Math.pow(1-age,3);
   const ringR=Math.min(3+ease*(12+42*p.size),r*.34); /* sqrt-capped size, long fade */
   x.globalAlpha=Math.pow(1-age,1.5)*.68;x.strokeStyle=color(p.wiki);x.lineWidth=1+p.size*1.4;
   x.setLineDash(p.delta<0?[4,4]:[]); /* removals dashed */
   x.beginPath();x.arc(px,py,ringR,0,7);x.stroke();x.setLineDash([]);x.globalAlpha=1}
x.restore();
}
function drawGlobe(){try{drawGlobeUnsafe();$('globeFallback').hidden=true;$('globe').style.visibility='visible'}catch(error){$('globeFallback').hidden=false;$('globe').style.visibility='hidden';console.error('[Wikipedia Multiverse] Canvas unavailable; showing SVG fallback',error)}}
function animateGlobe(now){
 globeRAF=0;
 if(document.hidden||!globeVisible||reduced()||S.motion===0){if(S.showPerf)$('fpsValue').textContent=document.hidden?'Paused · tab hidden':!globeVisible?'Paused · globe off-screen':'Paused · motion disabled';drawGlobe();return}
 const dt=lastFrame?Math.min(.05,(now-lastFrame)/1000):0;lastFrame=now;
 S.velocity*=Math.exp(-dt*1.6);S.angle+=dt*(.09*S.motion+S.velocity);
 if(S.showPerf){S.fpsFrames++;if(!S.fpsAt)S.fpsAt=now;if(now-S.fpsAt>=1000){$('fpsValue').textContent=Math.round(S.fpsFrames*1000/(now-S.fpsAt))+' FPS · globe canvas';$('longTaskValue').textContent='Long tasks: '+S.longTasks+' · '+(perfSupported?'over 50 ms':'API unavailable');S.fpsFrames=0;S.fpsAt=now}}
 drawGlobe();globeRAF=requestAnimationFrame(animateGlobe);
}
function startGlobe(){if(document.hidden||!globeVisible)return;drawGlobe();if(!globeRAF&&!reduced()&&S.motion>0)globeRAF=requestAnimationFrame(animateGlobe)}
/* ---- sound: per-language gentle tones ---- */
function audioCtx(){if(!S.audio){const C=window.AudioContext||window.webkitAudioContext;if(C)S.audio=new C()}
 if(S.audio&&S.audio.state==='suspended')S.audio.resume();return S.audio}
function tone(code,preview,event){
 if(!preview&&(!S.sound||!S.editSound))return;if(S.muted.has(code)&&!preview)return;
 if(!preview&&Date.now()-S.lastSound<110)return;if(S.voices>=VOICE_CAP)return;S.lastSound=Date.now();
 const c=audioCtx();if(!c)return;const h=hash(code);
 const scales=[[0,2,4,7,9,12,14,16],[0,3,5,7,10,12,15,17],[0,2,5,7,9,12,14,17]];
 const scale=scales[h%3];let f=196*Math.pow(2,scale[h%8]/12)*(h%3===0?1.5:1);
 if(event)f*=1.35-.65*editSize(event.delta); /* bigger edit = deeper pitch */
 const type=S.soundType||'piano'; /* live + preview both use the chosen edit sound */
 const peak=S.volume*(preview?.32:.14),t=c.currentTime;S.voices++;let voiceDone=false;
 const endVoice=()=>{if(!voiceDone){voiceDone=true;S.voices=Math.max(0,S.voices-1)}};
 const master=c.createGain();master.connect(c.destination);
 const partials=type==='bells'?[[1,1,'sine',2.2],[2.76,.45,'sine',1.4],[5.4,.16,'sine',.7]]
  :type==='pluck'?[[1,1,'triangle',.9],[2,.35,'sine',.5],[3,.12,'sine',.3]]
  :type==='marimba'?[[1,1,'sine',.8],[4,.28,'sine',.35],[9.2,.07,'sine',.18]]
  :[[1,1,'triangle',2.6],[2,.55,'sine',1.9],[3,.28,'sine',1.2],[4,.13,'sine',.7],[5,.06,'sine',.4]]; /* piano */
 for(const[mult,amp,wave,dec]of partials){
  const o=c.createOscillator(),g=c.createGain();
  o.type=wave;o.frequency.value=f*mult;
  g.gain.setValueAtTime(0,t);
  g.gain.linearRampToValueAtTime(peak*amp,t+(type==='piano'?.008:.02));
  g.gain.exponentialRampToValueAtTime(.0006,t+dec);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+dec+.1);
  if(mult===1)o.onended=endVoice;
 }
 setTimeout(endVoice,3200); /* safety if onended is missed */
}

/* ---- real music library: CC0 / public-domain recordings, Wikimedia Commons ----
   Licence verified per file via Commons API extmetadata (LicenseShortName
   CC0 or Public domain) on 2026-12-18. No generated or copyrighted audio. */
const U='https://upload.wikimedia.org/wikipedia/commons/';
const MUSIC={
 piano:[
  ['Chopin — Nocturne Op. 37 No. 1','CC0',U+'6/6d/Chopin-_Nocturne_op._37_no._1.ogg','Chopin_-_Nocturne_op._37_no._1.ogg'],
  ['Chopin — Nocturne Op. 55 No. 1','CC0 · Luke Faulkner',U+'2/2f/Chopin_-_Nocturne-op-55-no-1.ogg','Chopin_-_Nocturne-op-55-no-1.ogg'],
  ['Chopin — Nocturne Op. 55 No. 2','CC0',U+'8/8f/Chopin_-_Nocturne-op-55-no-2.ogg','Chopin_-_Nocturne-op-55-no-2.ogg'],
  ['Debussy — Clair de Lune','Public domain',U+'6/67/Clair_de_Lune_by_Claude_Debussy_%281905%2C_piano_solo%29.opus','Clair_de_Lune_by_Claude_Debussy_(1905,_piano_solo).opus'],
  ['Satie — Gymnopédie No. 1','CC0',U+'b/b7/Gymnopedie_No._1..ogg','Gymnopedie_No._1..ogg'],
  ['Satie — Gymnopédie No. 3','CC0',U+'c/ce/Gymnop%C3%A9die_no.3.ogg','Gymnopédie_no.3.ogg'],
  ['Beethoven — Moonlight Sonata (Allegretto)','Public domain',U+'f/f5/Moonlight_Sonata_Allegretto.ogg','Moonlight_Sonata_Allegretto.ogg'],
  ['Bach — Prelude No. 1 in C major','CC0',U+'a/ac/JS_Bach_-_Well_Tempered_Clavier_-_Prelude_in_Fugue_No.1_in_C_major.ogg','JS_Bach_-_Well_Tempered_Clavier_-_Prelude_in_Fugue_No.1_in_C_major.ogg'],
  ['Liszt — Consolation No. 3','Public domain',U+'5/5f/Franz_Liszt_-_Consolation_3.ogg','Franz_Liszt_-_Consolation_3.ogg'],
  ['Schubert — Impromptu D 946 No. 3','CC0',U+'a/ab/Franz_Schubert%2C_Impromptu_Opus_post._D_946_-_No._3_in_C_major_%28Allegro%29.ogg','Franz_Schubert,_Impromptu_Opus_post._D_946_-_No._3_in_C_major_(Allegro).ogg'],
  ['Brahms — Intermezzo Op. 118 No. 2','Public domain',U+'7/7e/Johannes_Brahms_-_klavierstucke%2C_op._118_-_ii._intermezzo.ogg','Johannes_Brahms_-_klavierstucke,_op._118_-_ii._intermezzo.ogg']],
 night:[
  ['Satie — Gymnopédie No. 1 (Robin Alciatore)','Public domain',U+'9/90/Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg','Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg'],
  ['Chopin — Nocturne Op. 27 No. 1','Public domain',U+'e/e0/Chopin_Nocturne_Op.27_No.1.oga','Chopin_Nocturne_Op.27_No.1.oga'],
  ['Beethoven — Moonlight Sonata','Public domain',U+'3/34/Moonlight_Sonata_2.ogg','Moonlight_Sonata_2.ogg']],
 breeze:[
  ['Forest ambience','Public domain',U+'0/0a/20090610_0_ambience.ogg','20090610_0_ambience.ogg'],
  ['Hemlock stream in the forest','Public domain',U+'3/32/Hemlock_stream.ogg','Hemlock_stream.ogg']],
 ocean:[
  ['On a pebble beach','Public domain',U+'7/73/On_a_pebble_beach.ogg','On_a_pebble_beach.ogg'],
  ['Flowing, pouring, trickling water','Public domain',U+'4/4f/Water_flowing_pouring_trickling.ogg','Water_flowing_pouring_trickling.ogg']],
 rain:[
  ['Rain','Public domain',U+'0/0e/Rain_%281%29.ogg','Rain_(1).ogg'],
  ['Rain against the window','Public domain',U+'4/41/Rain_against_the_window.ogg','Rain_against_the_window.ogg'],
  ['Rain and thunder','Public domain',U+'4/42/Rain_and_thunder.ogg','Rain_and_thunder.ogg'],
  ['Rain on a veranda','Public domain',U+'7/7c/Rain_on_a_veranda_and_t.ogg','Rain_on_a_veranda_and_t.ogg']]};
let musicEl=null,musicIdx=0,musicGen=0,musicFailures=0,musicNeedsTap=false,musicCurrent=null;
function musicNote(icon){const n=$('musicNow');if(!n||!musicCurrent)return;
 const[title,lic,file,idx,total]=musicCurrent;
 n.innerHTML=icon+' '+esc(title)+' · '+esc(lic)+' · <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file)+'">source &amp; licence ↗</a> ('+idx+'/'+total+')'}
function soundNote(){const note=$('soundStateNote');if(!note)return;
 note.textContent=!S.sound?'Master sound is Off — edit sounds and music stay silent until you turn Sound on at the top.'
  :musicNeedsTap?'Master sound is On. Your browser needs one tap before audio can start — tap anywhere on the page and the music will begin.'
  :'Master sound is On. Edit sounds and background music below are live.'}
function stopAmbient(){musicGen++;musicNeedsTap=false;musicCurrent=null;if(musicEl){musicEl.pause();musicEl.removeAttribute('src')}const n=$('musicNow');if(n)n.textContent='Real recordings only — CC0 / public domain, streamed from Wikimedia Commons.'}
function playMusic(step){
 const list=MUSIC[S.ambient];if(!list||!list.length||!S.sound){stopAmbient();return}
 musicIdx=((musicIdx+(step||0))%list.length+list.length)%list.length;
 const[title,lic,url,file]=list[musicIdx],gen=++musicGen;
 if(!musicEl){musicEl=new Audio();musicEl.preload='auto';
  musicEl.addEventListener('ended',()=>{musicFailures=0;playMusic(1)});
  musicEl.addEventListener('error',()=>{if(!musicEl.getAttribute('src')||!S.sound)return;
   if(++musicFailures>=list.length){toast('Music could not load — stopped trying');stopAmbient();return}
   toast('Track failed to load — trying next');setTimeout(()=>{if(S.sound)playMusic(1)},700)})}
 musicEl.src=url;musicEl.volume=Math.min(1,S.volume*1.6);
 musicCurrent=[title,lic,file,musicIdx+1,list.length];musicNote('🎵');
 musicEl.play().then(()=>{if(gen!==musicGen)return;musicFailures=0;musicNeedsTap=false;musicNote('▶');soundNote()}).catch(err=>{
  if(gen!==musicGen||(err&&err.name==='AbortError'))return;
  if(err&&err.name==='NotAllowedError'){musicNeedsTap=true;musicNote('⏸ Tap anywhere to start:');soundNote();
   toast('Sound is On — tap anywhere to start music')}});
}
function ambient(){if(!S.sound||!S.ambient||S.ambient==='none'){stopAmbient();return}musicIdx=0;musicFailures=0;playMusic(0)}

function setSound(on,opts){S.sound=on;const b=$('soundBtn');b.textContent=on?'🔊 Sound: On':'🔇 Sound: Off';
 b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
 b.setAttribute('aria-label',on?'Turn sound off':'Turn sound on');b.title=on?'Turn sound off':'Turn sound on';
 if(on&&opts&&opts.restore){
  /* Restored preference after reload: browsers block autoplay, so do not
     even try to play yet. Sound stays honestly On and the first tap
     anywhere starts the music — no contradictory "Tap Sound on" prompt. */
  musicNeedsTap=true;
  const list=MUSIC[S.ambient];
  if(list&&list.length){musicIdx=((musicIdx%list.length)+list.length)%list.length;
   const[title,lic,file]=list[musicIdx];musicCurrent=[title,lic,file,musicIdx+1,list.length];
   musicNote('⏸ Tap anywhere to start:')}
 }else if(on){musicNeedsTap=false;audioCtx();ambient()}
 else stopAmbient();
 soundNote();savePrefs()}
function resumeAudioOnTap(e){
 if(!S.sound||!musicNeedsTap)return;
 if(e.target&&e.target.closest&&e.target.closest('#soundBtn'))return; /* that tap means Off */
 musicNeedsTap=false;audioCtx();ambient();soundNote();
}
document.addEventListener('pointerdown',resumeAudioOnTap,true);
document.addEventListener('keydown',resumeAudioOnTap,true);
/* ---- detail panel + real article history (Wikimedia APIs) ---- */
let detailReturn=null;
function openDetail(html,eyebrow,title){detailReturn=document.activeElement;
 $('detailEyebrow').textContent=eyebrow;$('detailTitle').textContent=title;$('detailBody').innerHTML=html;
 $('detail').classList.add('open');$('detailClose').focus()}
function closeDetail(){$('detail').classList.remove('open');if(detailReturn&&detailReturn.focus)detailReturn.focus()}
function inspect(key){
 const e=S.events.find(x=>x.key===key)||S.session.find(x=>x.key===key);if(!e)return;
 openDetail('<dl><dt>Edition</dt><dd><span class="lang"><i class="swatch" style="--c:'+color(e.wiki)+'"></i>'+esc(language(e.wiki).name)+'</span> · '+esc(e.wiki)+'</dd>'+
 '<dt>Editor</dt><dd>'+esc(e.user)+(e.bot?' (bot)':'')+'</dd><dt>Type</dt><dd>'+esc(e.type)+(e.minor?' · minor':'')+'</dd>'+
 '<dt>When</dt><dd>'+fmtDateTime(e.ts*1000)+' ('+ago(e.ts)+')</dd>'+
 '<dt>Summary</dt><dd>'+esc(e.comment||'No summary')+'</dd>'+
 '<dt>Size change</dt><dd class="'+(e.delta>=0?'pos':'neg')+'">'+(e.delta>0?'+':'')+fmt(e.delta)+' bytes'+(e.oldLen!=null?' ('+fmt(e.oldLen)+' → '+fmt(e.newLen)+')':'')+'</dd>'+
 '<dt>Open</dt><dd><a class="btn primary" target="_blank" rel="noopener" href="'+esc(articleUrl(e.wiki,e.title))+'">Open article ↗</a> '+
 (e.revNew?'<a class="btn" target="_blank" rel="noopener" href="'+esc(base(e))+'/w/index.php?diff='+encodeURIComponent(e.revNew)+'">View this edit (diff) ↗</a>':'')+'</dd></dl>'+
 '<div id="readerZone"></div><div id="histZone"></div>','Change details',e.title);
 loadReader(e.wiki,e.title,$('readerZone'),e);loadArticleHistory(e.wiki,e.title,$('histZone'));
}
const articleHistoryCache=new Map();
const RANGES=[['daily','Daily · 30d'],['monthly','Monthly · 1y'],['yearly','Yearly · 5y'],['3y','Last 3 years'],['5y','Last 5 years'],['all','All time']];
function rangeDates(range){const now=new Date(),end=new Date(now);let start=new Date(now),gran='daily',bucket='day';if(range==='daily')start.setDate(start.getDate()-30);else if(range==='monthly'){start.setFullYear(start.getFullYear()-1);gran='monthly';bucket='month'}else if(range==='yearly'){start.setFullYear(start.getFullYear()-5);gran='monthly';bucket='year'}else if(range==='3y'){start.setFullYear(start.getFullYear()-3);gran='monthly';bucket='month'}else if(range==='5y'){start.setFullYear(start.getFullYear()-5);gran='monthly';bucket='month'}else{start=new Date(2001,0,1);gran='monthly';bucket='month'}return{start,end,gran,bucket}}
function ymd(d){return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')}
function articleBucket(ts,bucket){const d=new Date(ts);return bucket==='day'?d.toISOString().slice(0,10):bucket==='year'?String(d.getUTCFullYear()):d.toISOString().slice(0,7)}
async function loadArticleHistory(wiki,title,zone){
 if(!zone)return;const short=wiki.replace(/wiki$/,'').replace(/_/g,'-');
 zone.innerHTML='<div class="head" style="margin-top:18px"><div><h2>📜 Article history</h2><p>Revision analytics and pageviews from Wikimedia APIs.</p></div></div><div class="chips" data-histchips>'+RANGES.map(([v,l],i)=>'<button class="chip'+(i===0?' on':'')+'" data-hrange="'+v+'">'+l+'</button>').join('')+'</div><div data-histbody><div class="empty"><span class="spinner"></span>Loading history…</div></div>';
 const body=zone.querySelector('[data-histbody]');let requestId=0,activeController=null;
 async function run(range){
  const id=++requestId;if(activeController)activeController.abort();activeController=new AbortController();zone.querySelectorAll('[data-hrange]').forEach(b=>b.classList.toggle('on',b.dataset.hrange===range));body.innerHTML='<div class="empty"><span class="spinner"></span>Loading '+range+' history…</div>';
  const{start,end,gran,bucket}=rangeDates(range),signal=activeController.signal;
  try{
   const cacheKey=wiki+'|'+title+'|'+range,cached=articleHistoryCache.get(cacheKey);
   let revisions=[],hasMore=false,requests=0,viewsData=null;
   if(cached&&Date.now()-cached.at<900000){revisions=cached.revisions;hasMore=cached.hasMore;requests=cached.requests;viewsData=cached.viewsData}
   else{
    const baseParams={origin:'*',format:'json',action:'query',prop:'info|revisions',inprop:'url',titles:title,rvprop:'ids|timestamp|size|user|comment',rvlimit:'500',rvstart:end.toISOString(),rvend:start.toISOString(),rvdir:'older'};
    let continuation=null;
    const pvUrl='https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/'+short+'.wikipedia/all-access/all-agents/'+encodeURIComponent(title.replace(/ /g,'_'))+'/'+gran+'/'+ymd(start)+'/'+ymd(end);
    const pvPromise=fetch(pvUrl,{signal}).then(r=>r.ok?r.json():null).catch(()=>null);
    do{const params=new URLSearchParams(baseParams);if(continuation)Object.entries(continuation).forEach(([k,v])=>params.set(k,String(v)));
     const response=await fetch('https://'+short+'.wikipedia.org/w/api.php?'+params.toString(),{signal,headers:{Accept:'application/json'}});
     if(!response.ok)throw new Error('MediaWiki API returned HTTP '+response.status);
     const data=await response.json();if(data.error)throw new Error(data.error.info||'MediaWiki API error');if(!data.query)throw new Error('Unexpected MediaWiki API response.');
     const page=Object.values(data.query.pages||{})[0];if(!page||page.missing!==undefined){body.innerHTML='<div class="empty">Article not found in '+esc(language(wiki).name)+' Wikipedia.</div>';return}
     revisions.push(...(page.revisions||[]));continuation=data.continue||null;requests++;
     if(continuation&&revisions.length<25000){body.innerHTML='<div class="empty"><span class="spinner"></span>Loading full history… '+fmt(revisions.length)+' revisions fetched</div>';await new Promise(resolve=>setTimeout(resolve,60))}
    }while(continuation&&revisions.length<25000);
    hasMore=!!continuation;if(id!==requestId||signal.aborted)return;viewsData=await pvPromise;if(id!==requestId||signal.aborted)return;
    articleHistoryCache.set(cacheKey,{at:Date.now(),revisions,hasMore,requests,viewsData});if(articleHistoryCache.size>40)articleHistoryCache.delete(articleHistoryCache.keys().next().value);
   }
   if(id!==requestId||signal.aborted)return;
   revisions.sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp));
   const editors=new Map(),buckets=new Map();revisions.forEach(r=>{const key=articleBucket(r.timestamp,bucket),row=buckets.get(key)||{edits:0,editors:new Set(),size:0};row.edits++;if(r.user)row.editors.add(r.user);row.size=Number(r.size)||row.size;buckets.set(key,row);const name=r.user||'Unknown editor';editors.set(name,(editors.get(name)||0)+1)});
   const rows=[...buckets.entries()].sort((a,b)=>a[0].localeCompare(b[0])),editSeries=rows.map(x=>x[1].edits),cumulative=[];let total=0;editSeries.forEach(v=>{total+=v;cumulative.push(total)});
   const editorSeries=rows.map(x=>x[1].editors.size),sizeSeries=rows.map(x=>x[1].size),topEditors=[...editors.entries()].sort((a,b)=>b[1]-a[1]).slice(0,10),peak=rows.reduce((best,row)=>!best||row[1].edits>best[1].edits?row:best,null);
   const views=viewsData&&viewsData.items?viewsData.items:[],totalViews=views.reduce((a,v)=>a+(Number(v.views)||0),0),oldest=revisions[0],newest=revisions[revisions.length-1],truncated=hasMore&&revisions.length>=25000;
   body.innerHTML='<div class="kpis"><div class="kpi"><strong>'+fmt(revisions.length)+(truncated?'+':'')+'</strong><span>'+(truncated?'Revisions fetched (sample)':'Revisions in range')+'</span></div><div class="kpi"><strong>'+fmt(editors.size)+'</strong><span>Distinct editors fetched</span></div><div class="kpi"><strong>'+fmt(totalViews)+'</strong><span>Pageviews in range</span></div><div class="kpi"><strong>'+fmt(newest?newest.size||0:0)+' B</strong><span>Latest fetched page size</span></div></div>'+
    '<div class="two"><div><p class="sub">Oldest fetched: '+(oldest?fmtDateTime(oldest.timestamp):'—')+'</p><p class="sub">Newest fetched: '+(newest?fmtDateTime(newest.timestamp):'—')+'</p></div><div><p class="sub">Peak period: '+(peak?esc(peak[0])+' · '+fmt(peak[1].edits)+' edits':'—')+'</p><p class="sub">Top editor: '+(topEditors[0]?esc(topEditors[0][0])+' · '+fmt(topEditors[0][1]):'—')+'</p></div></div>'+
    '<h3>Edits over time</h3><canvas class="chart" data-edits-chart></canvas><h3>Cumulative revisions</h3><canvas class="chart" data-cumulative-chart></canvas><h3>Distinct editors over time</h3><canvas class="chart" data-editors-chart></canvas><h3>Page size growth · bytes</h3><canvas class="chart" data-size-chart></canvas>'+
    (views.length?'<h3>Pageviews ('+gran+')</h3><canvas class="chart" data-pvchart></canvas>':'<p class="sub">Pageview data unavailable for this period or article. This does not affect revision history.</p>')+
    '<h3>Top editors in fetched revisions</h3>'+(topEditors.length?'<table class="table"><thead><tr><th>Editor</th><th>Revisions</th></tr></thead><tbody>'+topEditors.map(x=>'<tr><td>'+esc(x[0])+'</td><td>'+fmt(x[1])+'</td></tr>').join('')+'</tbody></table>':'<div class="empty">No editor names supplied.</div>')+
    '<h3>Latest revisions in range</h3>'+(revisions.length?'<table class="table"><thead><tr><th>When</th><th>Editor</th><th>Size</th><th>Summary</th></tr></thead><tbody>'+revisions.slice(-15).reverse().map(r=>'<tr><td>'+new Date(r.timestamp).toLocaleDateString()+'</td><td>'+esc(r.user||'')+'</td><td>'+fmt(r.size||0)+' B</td><td class="meta" style="white-space:normal">'+esc((r.comment||'').slice(0,90))+'</td></tr>').join('')+'</tbody></table>':'<div class="empty">No revisions in this range.</div>')+
    '<p class="sub">MediaWiki revision API + Wikimedia Pageviews API. '+(truncated?'Latest 25,000 matching revisions only; older revisions are excluded from charts and editor counts. ':'')+'The browser paginates sequentially and caps requests at 25,000 revisions to avoid unbounded downloads. '+(range==='all'?'All time fetches the article actual full revision history (up to 25,000 revisions); only articles edited more than that are sampled.':'')+'</p>'+
    '<p class="sub"><a target="_blank" rel="noopener" href="'+esc(articleUrl(wiki,title))+'">Open article ↗</a> · <a target="_blank" rel="noopener" href="https://'+short+'.wikipedia.org/w/index.php?title='+encodeURIComponent(title.replace(/ /g,'_'))+'&action=history">Full revision history ↗</a></p>';
   const a=body.querySelector('[data-edits-chart]'),b=body.querySelector('[data-cumulative-chart]'),c=body.querySelector('[data-editors-chart]'),d=body.querySelector('[data-size-chart]'),p=body.querySelector('[data-pvchart]');
   if(a)drawLine(a,[{values:editSeries,col:color(wiki)}]);if(b)drawLine(b,[{values:cumulative,col:'#e3c88f'}]);if(c)drawLine(c,[{values:editorSeries,col:'#b6a0e1'}]);if(d)drawLine(d,[{values:sizeSeries,col:'#8fb8e8'}]);if(p)drawBars(p,views.map(v=>({label:v.timestamp.slice(0,8),value:v.views})),color(wiki));
  }catch(err){if(err.name==='AbortError'||id!==requestId)return;body.innerHTML='<div class="empty">Could not load history. Check connection and try this range again.<br><small>'+esc(err.message)+'</small></div>'}
 }
 zone.querySelector('[data-histchips]').onclick=e=>{const b=e.target.closest('[data-hrange]');if(b)run(b.dataset.hrange)};run('daily');
}
function drawBars(c,items,col){
 const w=c.clientWidth||520,h=c.clientHeight||220,d=Math.min(1.25,devicePixelRatio||1),x=c.getContext('2d');
 c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
 if(!items.length)return;
 const max=Math.max(...items.map(z=>z.value),1),slot=(w-46)/items.length,bw=Math.max(2,slot*.68);
 x.font='9px system-ui';x.fillStyle='#93aebe';x.fillText(fmt(max),2,12);
 items.forEach((z,i)=>{const bh=(h-42)*z.value/max,xx=40+i*slot;
   x.fillStyle=col||'#7fe3cf';x.beginPath();
   if(x.roundRect)x.roundRect(xx,h-26-bh,bw,bh,2);else x.rect(xx,h-26-bh,bw,bh);x.fill()});
 x.fillStyle='#93aebe';
 if(items[0])x.fillText(items[0].label,40,h-8);
 if(items.length>1){const last=items[items.length-1].label;x.fillText(last,w-40-x.measureText(last).width,h-8)}
}
function drawLine(c,series){
 const w=c.clientWidth||520,h=c.clientHeight||220,d=Math.min(1.25,devicePixelRatio||1),x=c.getContext('2d');
 c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
 const max=Math.max(1,...series.flatMap(s=>s.values));
 x.strokeStyle='#23405a';x.fillStyle='#93aebe';x.font='10px system-ui';
 for(let i=0;i<4;i++){const y=14+(h-44)*i/3;x.beginPath();x.moveTo(38,y);x.lineTo(w-8,y);x.stroke();
   x.fillText(String(Math.round(max*(1-i/3))),2,y+3)}
 for(const s of series){if(!s.values.length)continue;x.beginPath();
   s.values.forEach((v,i)=>{const xx=38+(s.values.length===1?0:i/(s.values.length-1)*(w-46)),yy=14+(h-44)*(1-v/max);
     i?x.lineTo(xx,yy):x.moveTo(xx,yy)});
   x.strokeStyle=s.col;x.lineWidth=2.2;x.lineJoin='round';x.stroke();
   x.lineTo(38+(w-46),h-30);x.lineTo(38,h-30);x.closePath();
   x.globalAlpha=.13;x.fillStyle=s.col;x.fill();x.globalAlpha=1}
}
/* ---- languages tab ---- */
function languageView(){
 const q=$('langSearch').value.trim().toLowerCase();
 const items=[...langs.values()].filter(l=>isEdition(l.code)&&(l.name+' '+l.code).toLowerCase().includes(q))
  .sort((a,b)=>(S.counts[b.code]||0)-(S.counts[a.code]||0));
 $('picker').innerHTML=items.map(l=>'<div class="langitem'+((S.all||S.selected.has(l.code))?' sel':'')+'" data-pick="'+esc(l.code)+'" role="checkbox" aria-checked="'+(S.all||S.selected.has(l.code))+'" tabindex="0">'+
  '<i class="swatch" style="--c:'+color(l.code)+'"></i>'+esc(l.name)+' <small class="meta">'+esc(l.code)+'</small><span class="count">'+fmt(S.counts[l.code]||0)+'</span></div>').join('')
  ||'<div class="empty">No language matches.</div>';
 $('selLabel').textContent=S.all?'All languages':S.selected.size+' selected';
 $('legend').innerHTML=items.slice(0,24).map(l=>'<div class="legenditem"><i class="swatch" style="--c:'+color(l.code)+'"></i>'+esc(l.name)+
  '<button class="btn" data-preview="'+esc(l.code)+'">▶ Preview</button>'+
  '<button class="btn" data-mute="'+esc(l.code)+'">'+(S.muted.has(l.code)?'Unmute':'Mute')+'</button></div>').join('');
 quickLangs();
}
function quickLangs(){
 const quick=[['__all','🌐 All'],['enwiki','English'],['urwiki','Urdu'],['hiwiki','Hindi'],['arwiki','Arabic'],['dewiki','German'],['frwiki','French'],['eswiki','Spanish'],['jawiki','Japanese']];
 $('quickLangs').innerHTML=quick.map(([code,label])=>{
  const on=code==='__all'?S.all:(!S.all&&S.selected.size===1&&S.selected.has(code));
  return '<button class="chip'+(on?' on':'')+'" data-quick="'+code+'">'+label+'</button>'}).join('');
}
function setSelection(all,codes){S.all=all;if(codes)S.selected=new Set(codes);savePrefs();
 S.feedDirty=true;S.rankDirty=true;stats();feed();languageView();
 toast(all?'🌐 Showing all languages':'Showing '+[...S.selected].map(w=>language(w).name).join(', '))}
/* ---- history tab (locally observed) ---- */
function fillHistSelectors(){
 const codes=selectedCodes().length?selectedCodes():['enwiki'];
 const opts=codes.map(k=>'<option value="'+esc(k)+'">'+esc(language(k).name)+'</option>').join('');
 const a=$('histLang'),b=$('histCompare'),av=a.value,bv=b.value;
 a.innerHTML=opts;b.innerHTML='<option value="">No comparison</option>'+opts;
 if(codes.includes(av))a.value=av;if(codes.includes(bv))b.value=bv;
}
function historyView(){
 fillHistSelectors();
 const now=new Date(),nowSec=Math.floor(now.getTime()/1000);let start=new Date(now),bucket='minute',label=S.range;
 if(S.range==='1h')start.setHours(start.getHours()-1);
 else if(S.range==='24h'){start.setDate(start.getDate()-1);bucket='hour'}
 else if(S.range==='7d'){start.setDate(start.getDate()-7);bucket='day'}
 else if(S.range==='30d'||S.range==='daily'){start.setDate(start.getDate()-30);bucket='day'}
 else if(S.range==='monthly'){start.setMonth(start.getMonth()-12);bucket='month'}
 else if(S.range==='yearly'){start.setFullYear(start.getFullYear()-5);bucket='year'}
 else if(S.range==='3y'){start.setFullYear(start.getFullYear()-3);bucket='month'}
 else if(S.range==='5y'){start.setFullYear(start.getFullYear()-5);bucket='month'}
 else{start=new Date(0);bucket='year'}
 const startSec=Math.floor(start.getTime()/1000),code=$('histLang').value||'enwiki',cmp=$('histCompare').value;
 const valsMap=new Map(),cmpMap=new Map();
 function keyFor(ts){const d=new Date(ts*1000);if(bucket==='minute')return Math.floor(ts/60)*60;if(bucket==='hour')return d.toISOString().slice(0,13);if(bucket==='day')return d.toISOString().slice(0,10);if(bucket==='month')return d.toISOString().slice(0,7);return String(d.getUTCFullYear())}
 for(const[k,row]of Object.entries(S.history)){const ts=Number(k);if(!Number.isFinite(ts)||ts<startSec||ts>nowSec)continue;const key=keyFor(ts);valsMap.set(key,(valsMap.get(key)||0)+(row[code]||0));if(cmp)cmpMap.set(key,(cmpMap.get(key)||0)+(row[cmp]||0))}
 const keys=[...valsMap.keys()].sort((a,b)=>String(a).localeCompare(String(b))),vals=keys.map(k=>valsMap.get(k)||0),vals2=keys.map(k=>cmpMap.get(k)||0);
 $('chartTitle').textContent=language(code).name+' · observed edits · '+label;
 $('histEmpty').hidden=vals.some(v=>v>0);
 $('histEmpty').textContent='No locally observed edits in this range. Data begins when this browser starts collecting events; older global history is not available here.';
 const series=[{values:vals,col:color(code)}];if(cmp)series.push({values:vals2,col:color(cmp)});
 drawLine($('histChart'),series);
 drawBars($('shareChart'),topOf(S.counts,14).map(([k,v])=>({label:language(k).short,value:v})),'#7fe3cf');
 drawBars($('sizeChart'),[{label:'Removed',value:S.sizes.filter(x=>x<0).length},{label:'Small +',value:S.sizes.filter(x=>x>=0&&x<200).length},{label:'Medium +',value:S.sizes.filter(x=>x>=200&&x<2000).length},{label:'Large +',value:S.sizes.filter(x=>x>=2000).length}],'#e3c88f');
}
/* ---- article search ---- */
function decodeEntities(t){const ta=document.createElement('textarea');ta.innerHTML=String(t||'');return ta.value}
async function articleSearch(wiki,title,outId){
 wiki=wiki||$('artLang').value;title=(title==null?$('artSearch').value:title).trim();outId=outId||'artResults';
 if(!title){toast('Type an article name first');return}
 $(outId).innerHTML='<div class="empty"><span class="spinner"></span>Searching '+esc(language(wiki).name)+' Wikipedia…</div>';
 try{
  const short=wiki.replace(/wiki$/,'').replace(/_/g,'-');
  const r=await fetch('https://'+short+'.wikipedia.org/w/api.php?origin=*&format=json&action=query&list=search&srsearch='+encodeURIComponent(title)+'&srlimit=8');
  const data=await r.json(),hits=(data.query&&data.query.search)||[];
  if(!hits.length){$(outId).innerHTML='<div class="empty">No article found for “'+esc(title)+'”.</div>';return}
  $(outId).innerHTML='<table class="table"><tbody>'+hits.map(h=>
   '<tr class="clickable" data-article="'+esc(wiki)+'|'+esc(h.title)+'"><td>'+thumbSpan(wiki,h.title)+'<b style="color:var(--txt)">'+esc(h.title)+'</b><div class="meta" style="white-space:normal">'+
   esc(decodeEntities(h.snippet.replace(/<[^>]+>/g,'')))+'</div></td><td>'+fmt(h.wordcount||0)+' words</td></tr>').join('')+'</tbody></table>';hydrateThumbs($(outId));
 }catch(e){$(outId).innerHTML='<div class="empty">Search failed: '+esc(e.message)+'</div>'}
}
function collection(){try{return JSON.parse(localStorage.getItem('wm:collection')||'[]')}catch(e){return[]}}
function saveCollection(list){try{localStorage.setItem('wm:collection',JSON.stringify(list.slice(0,60)))}catch(e){}renderCollection()}
function isSaved(wiki,title){return collection().some(x=>x.wiki===wiki&&x.title===title)}
function toggleSave(wiki,title){let list=collection();const had=isSaved(wiki,title);
 list=had?list.filter(x=>!(x.wiki===wiki&&x.title===title)):[{wiki,title,at:Date.now()},...list];
 saveCollection(list);toast(had?'Removed from collection':'Saved to My collection');return !had}
function renderCollection(){const el=$('collectionList');if(!el)return;const list=collection();
 el.innerHTML=list.length?list.slice(0,8).map((x,i)=>'<div class="miniItem"><span>'+thumbSpan(x.wiki,x.title)+'<button class="articleTitle" data-collect="'+i+'">'+esc(x.title)+'</button> <span class="sub">'+esc(language(x.wiki).name)+'</span></span><button class="btn" data-collect-remove="'+i+'" aria-label="Remove '+esc(x.title)+' from collection">Remove ✕</button></div>').join('')
 :'<span class="sub">Nothing saved yet. Open any article and tap “Save to collection”.</span>';hydrateThumbs(el);
 el.querySelectorAll('[data-collect]').forEach(b=>b.onclick=()=>{const x=list[Number(b.dataset.collect)];openArticle(x.wiki,x.title)});
 el.querySelectorAll('[data-collect-remove]').forEach(b=>b.onclick=()=>{const x=list[Number(b.dataset.collectRemove)];toggleSave(x.wiki,x.title)});}
const JOURNEY_POOL=['Earth','Pakistan','Photosynthesis','Moon','Ocean','Human brain','Volcano','Rainforest','Solar System','History of writing','Bee','Mountain','River','Star','Library','Language','Music','Map'];
function renderJourney(){const el=$('dailyJourney');if(!el)return;
 const day=new Date().toISOString().slice(0,10);let seed=hash32(day);const pool=[...JOURNEY_POOL],picks=[];
 while(picks.length<3){seed=(Math.imul(seed,1664525)+1013904223)>>>0;picks.push(pool.splice(seed%pool.length,1)[0])}
 let done=[];try{done=JSON.parse(localStorage.getItem('wm:journey:'+day)||'[]')}catch(e){}
 el.innerHTML=picks.map((t,i)=>'<label class="miniItem"><span><input type="checkbox" data-journey="'+i+'" '+(done.includes(t)?'checked':'')+'> '+thumbSpan('enwiki',t)+'<button class="articleTitle" data-journey-open="'+i+'">'+esc(t)+'</button></span><span class="sub">stop '+(i+1)+'/3</span></label>').join('')+
 '<span class="sub">'+done.filter(t=>picks.includes(t)).length+' of 3 done today'+(done.length>=3?' — lovely work 🌿':'')+'</span>';
 hydrateThumbs(el);el.querySelectorAll('[data-journey-open]').forEach(b=>b.onclick=e=>{e.preventDefault();openArticle('enwiki',picks[Number(b.dataset.journeyOpen)])});
 el.querySelectorAll('[data-journey]').forEach(c=>c.onchange=()=>{const t=picks[Number(c.dataset.journey)];
  done=c.checked?[...new Set([...done,t])]:done.filter(x=>x!==t);
  try{localStorage.setItem('wm:journey:'+day,JSON.stringify(done))}catch(e){}renderJourney()});}
async function loadOnThisDay(){const el=$('onThisDay');if(!el)return;
 const wiki=($('homeLang')&&$('homeLang').value)||'enwiki',short=wiki.replace(/wiki$/,'').replace(/_/g,'-');
 const now=new Date(),mm=String(now.getMonth()+1).padStart(2,'0'),dd=String(now.getDate()).padStart(2,'0');
 const dl=$('otdDate');if(dl)dl.textContent=now.toLocaleDateString(undefined,{day:'numeric',month:'long'});
 try{const r=await fetch('https://'+short+'.wikipedia.org/api/rest_v1/feed/onthisday/selected/'+mm+'/'+dd);
  if(!r.ok)throw new Error('HTTP '+r.status);const d=await r.json(),items=(d.selected||[]).slice(0,4);
  if(!items.length)throw new Error('empty');
  el.innerHTML=items.map((x,i)=>{const pg=(x.pages||[])[0],t=pg?pg.title.replace(/_/g,' '):'';
   return '<div class="miniItem"><span>'+(t?thumbSpan(wiki,t):'')+'<span class="sub">'+esc(x.year||'')+'</span> '+esc(x.text||'')+(t?' <button class="articleTitle" data-otd="'+i+'">Read: '+esc(t)+' →</button>':'')+'</span></div>'}).join('');hydrateThumbs(el);
  el.querySelectorAll('[data-otd]').forEach(b=>b.onclick=()=>{const pg=(items[Number(b.dataset.otd)].pages||[])[0];if(pg)openArticle(wiki,pg.title.replace(/_/g,' '))});
 }catch(e){el.innerHTML='<span class="sub">On this day is not available for this language right now — try English.</span>'}}
async function loadReader(wiki,title,zone,event){
 if(!zone)return;const short=wiki.replace(/wiki$/,'').replace(/_/g,'-');
 zone.innerHTML='<div class="empty"><span class="spinner"></span>Loading reader…</div>';
 const diff=event&&event.revNew?base(event)+'/w/index.php?diff='+encodeURIComponent(event.revNew):'';
 const editUrl='https://'+short+'.wikipedia.org/w/index.php?title='+encodeURIComponent(title.replace(/ /g,'_'))+'&action=edit';
 try{
  const[sumR,secR]=await Promise.all([
   fetch('https://'+short+'.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(title.replace(/ /g,'_'))),
   fetch('https://'+short+'.wikipedia.org/w/api.php?origin=*&format=json&action=parse&prop=sections&page='+encodeURIComponent(title))]);
  const sum=sumR.ok?await sumR.json():{},sec=secR.ok?await secR.json():{};
  const sections=((sec.parse&&sec.parse.sections)||[]).filter(x=>Number(x.toclevel)<=2).slice(0,18);
  const img=(sum.thumbnail&&sum.thumbnail.source)||(sum.originalimage&&sum.originalimage.source); /* thumbnail first: far faster than original */
  zone.innerHTML='<div class="head" style="margin-top:16px"><div><h2>📖 Reader</h2><p>'+esc(sum.description||'Summary from Wikipedia')+' · honest label: short summary, not the full article.</p></div></div>'+
  (img?'<figure class="readerFigure"><div class="readerHeroWrap"><span aria-hidden="true">🖼️</span><img class="readerHero" src="'+esc(img)+'" alt="'+esc(title)+'" loading="lazy" decoding="async" fetchpriority="low" referrerpolicy="no-referrer" onload="this.previousElementSibling.remove()" onerror="this.parentElement.innerHTML=\'📄 No image available\'"></div><figcaption>'+esc(title)+(sum.description?' — '+esc(sum.description):'')+' · image from Wikipedia</figcaption></figure>':'<figure class="readerFigure"><div class="readerHeroWrap">📄</div><figcaption>No image for this article yet.</figcaption></figure>')+
  '<p>'+esc(sum.extract||'No summary available for this article yet.')+'</p>'+
  (sections.length?'<h3>Sections</h3><div class="sectionChips">'+sections.map(x=>'<a class="chip" target="_blank" rel="noopener" href="'+esc(articleUrl(wiki,title))+'#'+esc(x.anchor)+'">'+esc(x.line.replace(/<[^>]+>/g,''))+'</a>').join('')+'</div>':'')+
  '<p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><a class="btn primary" target="_blank" rel="noopener" href="'+esc(articleUrl(wiki,title))+'">Read full article ↗</a>'+
  (diff?'<a class="btn" target="_blank" rel="noopener" href="'+esc(diff)+'">View this edit (diff) ↗</a>':'')+
  '<a class="btn" target="_blank" rel="noopener" href="'+esc(editUrl)+'">✏️ Edit on Wikipedia ↗</a>'+
  '<button class="btn" id="readerSave" aria-pressed="'+isSaved(wiki,title)+'">'+(isSaved(wiki,title)?'🔖 Saved — tap to remove':'🔖 Save to collection')+'</button></p>';
  const sb=zone.querySelector('#readerSave');if(sb)sb.onclick=()=>{const nowSaved=toggleSave(wiki,title);sb.textContent=nowSaved?'🔖 Saved — tap to remove':'🔖 Save to collection';sb.setAttribute('aria-pressed',String(nowSaved))};
 }catch(e){zone.innerHTML='<p class="sub">Reader summary could not load. <a target="_blank" rel="noopener" href="'+esc(articleUrl(wiki,title))+'">Open article ↗</a></p>'}}
function openArticle(wiki,title){
 openDetail('<p class="sub"><span class="lang"><i class="swatch" style="--c:'+color(wiki)+'\"></i>'+esc(language(wiki).name)+' Wikipedia</span></p><div id="readerZone2"></div><div id="histZone2"></div>',
  'Reader · summary, sections, history',title);
 loadReader(wiki,title,$('readerZone2'));loadArticleHistory(wiki,title,$('histZone2'));
}

/* ---- home: most edited articles by period (real Wikimedia APIs) ---- */
const topCache=new Map();
try{const saved=JSON.parse(localStorage.getItem('wm:top:v2')||'{}');for(const[k,v]of Object.entries(saved))topCache.set(k,v)}catch(e){}
function saveTopCache(){try{const o={};for(const[k,v]of[...topCache].slice(-12))o[k]=v;localStorage.setItem('wm:top:v2',JSON.stringify(o))}catch(e){}}
let topRequest=0;
async function loadTop(){
 const wiki=$('homeLang').value||'enwiki',period=S.topPeriod,short=wiki.replace(/wiki$/,'').replace(/_/g,'-');
 const zone=$('homeTop'),note=$('topNote');if(!zone)return;
 const ck=wiki+'|'+period,cached=topCache.get(ck),req=++topRequest;
 const fresh=cached&&Date.now()-cached.at<600000;
 if(cached){zone.innerHTML=cached.html;hydrateThumbs(zone);note.textContent=cached.note+(fresh?'':' (refreshing…)');if(fresh)return}
 else zone.innerHTML='<div class="empty"><span class="spinner"></span>Counting edits in '+esc(language(wiki).name)+' Wikipedia…</div>';
 try{
  let items=[],noteText='';
  if(period==='all'){
   const r=await fetch('https://'+short+'.wikipedia.org/w/api.php?origin=*&format=json&action=query&list=querypage&qppage=Mostrevisions&qplimit=25');
   const d=await r.json();items=((d.query&&d.query.querypage&&d.query.querypage.results)||[])
    .filter(x=>x.ns===0).slice(0,20).map(x=>[wiki+'|'+x.title,Number(x.value)||0]);
   noteText='All time: articles with the most revisions ever in '+language(wiki).name+' Wikipedia (MediaWiki Mostrevisions). Tap for history.';
  }else{
   const now=new Date(),start=new Date(now);
   if(period==='today')start.setHours(0,0,0,0);
   else if(period==='month')start.setDate(1),start.setHours(0,0,0,0);
   else start.setMonth(0,1),start.setHours(0,0,0,0);
   /* Paginate the real period. Small editions finish fully; busy editions
      (e.g. English month/year = hundreds of thousands of edits) hit the cap
      and are honestly labelled as a latest-edits sample with its time window. */
   const CAP=period==='today'?20000:30000,PAGE=500;
   const counts={};let cont=null,sampled=0,oldest=null,complete=false;
   while(sampled<CAP){
    const params=new URLSearchParams({origin:'*',format:'json',action:'query',list:'recentchanges',
     rcnamespace:'0',rctype:'edit|new',rclimit:String(PAGE),rcprop:'title|timestamp|flags',
     rcstart:now.toISOString(),rcend:start.toISOString(),rcdir:'older'});
    if(cont)params.set('rccontinue',cont);
    const r=await fetch('https://'+short+'.wikipedia.org/w/api.php?'+params.toString());
    if(!r.ok)throw new Error('HTTP '+r.status);
    const d=await r.json();if(d.error)throw new Error(d.error.info||'API error');
    const rows=(d.query&&d.query.recentchanges)||[];
    for(const row of rows){if(row.bot!==undefined)continue;counts[row.title]=(counts[row.title]||0)+1;sampled++;oldest=row.timestamp}
    cont=d.continue&&d.continue.rccontinue;
    if(req===topRequest&&!cached)zone.innerHTML='<div class="empty"><span class="spinner"></span>Counting… '+fmt(sampled)+' edits so far</div>';
    if(!cont||!rows.length){complete=true;break}
   }
   items=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,20).map(([t,v])=>[wiki+'|'+t,v]);
   const label=period==='today'?'today':period==='month'?'this month':'this year';
   noteText=complete
    ?'Complete count: all '+fmt(sampled)+' human article edits '+label+' in '+language(wiki).name+' Wikipedia. Tap for history.'
    :'Sampled count: latest '+fmt(sampled)+' human article edits in '+language(wiki).name+' Wikipedia (back to '+(oldest?fmtDateTime(oldest):'—')+', your local time). Full '+label+' total is too large to count in-browser, so this is not the whole period. Tap for history.';
  }
  if(req!==topRequest)return;
  const html=articleTable(items);
  topCache.set(ck,{at:Date.now(),html,note:noteText});saveTopCache();
  if($('homeLang').value===wiki&&S.topPeriod===period){zone.innerHTML=html;note.textContent=noteText;hydrateThumbs(zone)}
 }catch(e){if(req===topRequest&&!cached)zone.innerHTML='<div class="empty">Could not load top articles: '+esc(e.message)+'</div>'}
}

/* ---- Wikipedia-style search suggestions: title, thumbnail, description ---- */
let suggestTimer=0,suggestItems=[],suggestSel=-1;
function hideSuggest(){$('homeSuggest').hidden=true;$('homeSuggest').innerHTML='';suggestItems=[];suggestSel=-1}
async function fetchSuggest(){
 const q=$('homeSearch').value.trim(),wiki=$('homeLang').value||'enwiki';
 if(q.length<2){hideSuggest();return}
 const short=wiki.replace(/wiki$/,'').replace(/_/g,'-');
 try{
  const params=new URLSearchParams({origin:'*',format:'json',action:'query',generator:'prefixsearch',
   gpssearch:q,gpslimit:'7',gpsnamespace:'0',prop:'pageimages|pageterms|description',
   piprop:'thumbnail',pithumbsize:'92',wbptterms:'description'});
  const r=await fetch('https://'+short+'.wikipedia.org/w/api.php?'+params.toString());
  const d=await r.json(),pages=Object.values((d.query&&d.query.pages)||{});
  pages.sort((a,b)=>(a.index||99)-(b.index||99));
  if($('homeSearch').value.trim()!==q)return;
  suggestItems=pages;suggestSel=-1;
  if(!pages.length){hideSuggest();return}
  $('homeSuggest').innerHTML='<div class="suggestList" role="listbox">'+pages.map((pg,i)=>{
   const desc=pg.description||((pg.terms&&pg.terms.description)||[])[0]||'';
   const thumb=pg.thumbnail&&pg.thumbnail.source;
   return '<button class="suggestItem" role="option" data-suggest="'+i+'">'+
    (thumb?'<img src="'+esc(thumb)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML=\'<span class=suggestThumb>📄</span>\'">':'<span class="suggestThumb">📄</span>')+
    '<span style="min-width:0"><b>'+esc(pg.title)+'</b>'+(desc?'<span>'+esc(desc)+'</span>':'')+'</span></button>'}).join('')+'</div>';
  $('homeSuggest').hidden=false;
 }catch(e){hideSuggest()}
}
function bindSuggest(){
 const input=$('homeSearch');
 input.addEventListener('input',()=>{clearTimeout(suggestTimer);suggestTimer=setTimeout(fetchSuggest,180)});
 input.addEventListener('keydown',e=>{
  const items=[...document.querySelectorAll('[data-suggest]')];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!items.length)return;e.preventDefault();
   suggestSel=(suggestSel+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;
   items.forEach((el,i)=>el.classList.toggle('sel',i===suggestSel));
   input.value=suggestItems[suggestSel].title}
  else if(e.key==='Escape')hideSuggest();
  else if(e.key==='Enter'&&suggestSel>=0&&suggestItems[suggestSel]){e.preventDefault();
   const t=suggestItems[suggestSel].title;hideSuggest();openArticle($('homeLang').value,t)}
 });
 $('homeSuggest').addEventListener('click',e=>{const b=e.target.closest('[data-suggest]');if(!b)return;
  const pg=suggestItems[Number(b.dataset.suggest)];if(!pg)return;
  $('homeSearch').value=pg.title;hideSuggest();openArticle($('homeLang').value,pg.title)});
 document.addEventListener('click',e=>{if(!e.target.closest('.bigSearch')&&!e.target.closest('.suggest'))hideSuggest()});
}
/* ---- navigation: five clean tabs ---- */
function nav(view,push=true){
 const alias={rank:'home',articles:'home',history:'home',editors:'home',sound:'settings',about:'settings'};
 if(alias[view])view=alias[view];
 if(!$('v-'+view))view='home';
 document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='v-'+view));
 document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
 if(push&&location.hash!=='#'+view)history.pushState({view},'','#'+view);
 const globeCard=$('globeCard'),pulseCard=$('pulseCard');
 if(view==='globe'){$('globeStage').appendChild(globeCard);$('pulseStage').appendChild(pulseCard)}
 else if(view==='live'){document.querySelector('#v-live .hero').prepend(globeCard);document.querySelector('#v-live .side').appendChild(pulseCard)}
 else if(view==='home'){$('homeGlobeStage').appendChild(globeCard)}
 const soundCard=$('soundSetting');
 if(view==='sound')$('soundStage').appendChild(soundCard);
 else if(view==='settings')document.querySelector('#v-settings .settings').prepend(soundCard);
 if(view==='home')loadTop();setInterval(calmLine,18000);
 if(view==='live'){feed()}
 if(view==='globe'){rankings();$('globeLegend').innerHTML=topOf(Object.fromEntries(Object.entries(S.counts).filter(([k])=>isEdition(k))),8).map(([k,v])=>'<span><i class="swatch" style="--c:'+color(k)+'"></i> '+esc(language(k).name)+' · '+fmt(v)+'</span>').join('')||'<span>Waiting for edits…</span>'}
 if(view==='history')historyView();
 if(view==='languages')languageView();
 window.scrollTo({top:0,behavior:reduced()?'auto':'smooth'});
 requestAnimationFrame(startGlobe);
}
/* ---- wiring ---- */
function fillLangSelects(){
 const opts=[...langs.values()].filter(l=>isEdition(l.code))
  .map(l=>'<option value="'+esc(l.code)+'">'+esc(l.name)+'</option>').join('');
 $('artLang').innerHTML=opts;$('artLang').value='enwiki';$('homeLang').innerHTML=opts;$('homeLang').value='enwiki';
 $('rankArticleLang').innerHTML='<option value="">All editions</option>'+opts;
}
function bind(){
 $('nav').onclick=e=>{const b=e.target.closest('[data-view]');if(b)nav(b.dataset.view)};
 document.addEventListener('click',e=>{
  const g=e.target.closest('[data-goto]');if(g){nav(g.dataset.goto);return}
  const ins=e.target.closest('[data-inspect]');if(ins){inspect(ins.dataset.inspect);return}
  const art=e.target.closest('[data-article]');if(art){const[w,...rest]=art.dataset.article.split('|');openArticle(w,rest.join('|'));return}
  const pick=e.target.closest('[data-langpick]');if(pick){setSelection(false,[pick.dataset.langpick]);return}
  const quick=e.target.closest('[data-quick]');if(quick){
    if(quick.dataset.quick==='__all')setSelection(true);
    else setSelection(false,[quick.dataset.quick]);return}
  const pv=e.target.closest('[data-preview]');if(pv){spawnRing({wiki:pv.dataset.preview,title:'Preview',delta:900});
    tone(pv.dataset.preview,true);drawGlobe();return}
  const mu=e.target.closest('[data-mute]');if(mu){const c=mu.dataset.mute;
    S.muted.has(c)?S.muted.delete(c):S.muted.add(c);savePrefs();languageView();return}
  const pk=e.target.closest('[data-pick]');if(pk){const c=pk.dataset.pick;
    if(S.all){S.all=false;S.selected=new Set([c])}
    else{S.selected.has(c)?S.selected.delete(c):S.selected.add(c);if(!S.selected.size)S.selected.add('enwiki')}
    savePrefs();S.feedDirty=true;stats();feed();languageView();return}
 });
 let feedSearchTimer=0;$('search').oninput=()=>{S.feedDirty=true;clearTimeout(feedSearchTimer);feedSearchTimer=setTimeout(()=>{if($('v-live').classList.contains('active')&&!S.paused){feed();S.feedDirty=false}},160)};
 $('typeSel').onchange=feed;
 $('pauseBtn').onclick=()=>{S.paused=!S.paused;
   $('pauseBtn').textContent=S.paused?'▶ Resume':'⏸ Pause';
   if(!S.paused){S.queue.splice(0).forEach(e=>S.events.unshift(e));
     S.events=S.events.slice(0,300);feed();toast('Live again — counters never stopped')}
   else toast('Feed paused — counters keep counting')};
 function applyTheme(){document.documentElement.dataset.theme=S.theme;$('themeBtn').textContent=S.theme==='light'?'🌙 Dark':'☀️ Light';document.querySelector('meta[name=theme-color]').content=S.theme==='light'?'#eef6f8':'#050b16'}
 $('themeBtn').onclick=()=>{S.theme=S.theme==='light'?'dark':'light';applyTheme();savePrefs();drawGlobe()};
 applyTheme();
 $('soundBtn').onclick=()=>setSound(!S.sound);
 $('soundOn').onchange=e=>{S.editSound=e.target.checked;savePrefs();toast(!S.sound?'Saved — but master Sound is Off, so edits stay silent':(S.editSound?'Edit sounds on':'Edit sounds off — music unchanged'))};
 $('ambientSel').onchange=e=>{S.ambient=e.target.value;if(S.ambient!=='none'&&!S.sound)setSound(true);ambient();savePrefs()};
 $('soundType').onchange=e=>{S.soundType=e.target.value;savePrefs();tone('enwiki',true)};
 let volTimer=0;$('volume').oninput=e=>{S.volume=Number(e.target.value)/100;$('volText').textContent=e.target.value+'%';savePrefs();if(musicEl)musicEl.volume=Math.min(1,S.volume*1.6)};
 $('motion').oninput=e=>{S.motion=Number(e.target.value)/100;
   $('motionText').textContent=S.motion===0?'Off':S.motion<=.65?'Gentle':'Full';savePrefs();startGlobe()};
 $('minimal').onchange=e=>{S.minimal=e.target.checked;$('motion').disabled=S.minimal;$('motionText').textContent=S.minimal?'Minimal (slider off)':(S.motion===0?'Off':S.motion<=.65?'Gentle':'Full');savePrefs();startGlobe()};
 $('hideBots').onchange=e=>{S.hideBots=e.target.checked;savePrefs();feed()};
 $('hideLogs').onchange=e=>{S.hideLogs=e.target.checked;savePrefs();feed()};
 $('groupBursts').checked=S.groupBursts;$('groupBursts').onchange=e=>{S.groupBursts=e.target.checked;savePrefs();feed()};
 $('showPerf').onchange=e=>{S.showPerf=e.target.checked;$('perfPanel').hidden=!S.showPerf;if(S.showPerf){$('fpsValue').textContent='Measuring…';$('longTaskValue').textContent='Long tasks: '+S.longTasks+' · '+(perfSupported?'observed':'not supported')}savePrefs()};
 $('feedLimit').onchange=e=>{S.limit=Number(e.target.value);savePrefs();feed()};
 $('rankWindow').onchange=e=>{S.rankWindow=e.target.value;rankings()};
 $('rankArticleLang').onchange=rankings;
 $('resetRank').onclick=()=>{if(!confirm('Reset all live counts?'))return;S.counts={};S.articles={};S.editors={};S.botBy={};S.newBy={};
   S.session=[];S.rankStart=Date.now()/1000;S.lastRank={};S.milestone=1000;rankings();stats();
   toast('Counts reset — every edition starts equal')};
 $('langSearch').oninput=languageView;
 $('langAll').onclick=()=>setSelection(true);
 $('langEnglish').onclick=()=>setSelection(false,['enwiki']);
 $('langClear').onclick=()=>setSelection(false,['enwiki']);
 $('ranges').onclick=e=>{const b=e.target.closest('[data-range]');if(!b)return;S.range=b.dataset.range;
   document.querySelectorAll('#ranges .chip').forEach(x=>x.classList.toggle('on',x===b));historyView()};
 $('histLang').onchange=historyView;$('histCompare').onchange=historyView;
 $('artGo').onclick=()=>articleSearch();
 $('homeGo').onclick=()=>articleSearch($('homeLang').value,$('homeSearch').value,'homeResults');
 $('homeSearch').onkeydown=e=>{if(e.key==='Enter')articleSearch($('homeLang').value,$('homeSearch').value,'homeResults')};
 $('homeLang').onchange=()=>{loadTop();loadOnThisDay()};
 $('topPeriods').onclick=e=>{const b=e.target.closest('[data-period]');if(!b)return;S.topPeriod=b.dataset.period;
   document.querySelectorAll('#topPeriods .chip').forEach(x=>x.classList.toggle('on',x===b));loadTop()};
 $('musicNext').onclick=()=>{if(S.ambient==='none')toast('Choose background music first');else playMusic(1)};
 $('musicPrev').onclick=()=>{if(S.ambient==='none')toast('Choose background music first');else playMusic(-1)};
 bindSuggest();renderCollection();renderJourney();loadOnThisDay();
 $('zoomReset').onclick=()=>{S.zoom=1;S.angle=0;S.velocity=0;drawGlobe();toast('Globe view reset')};
 $('artSearch').onkeydown=e=>{if(e.key==='Enter')articleSearch()};
 $('detailClose').onclick=closeDetail;
 $('detail').onclick=e=>{if(e.target===$('detail'))closeDetail()};
 document.onkeydown=e=>{if(e.key==='Escape')closeDetail()};
 window.addEventListener('popstate',()=>nav(location.hash.slice(1)||'home',false));
 window.addEventListener('resize',()=>{drawGlobe();
   if($('v-history').classList.contains('active'))historyView()});
 $('exportJson').onclick=()=>download('wikipedia-multiverse-history.json',
   JSON.stringify({exportedAt:new Date().toISOString(),history:S.history,counts:S.counts},null,2),'application/json');
 $('exportCsv').onclick=()=>{const rows=[['timestamp_utc','wiki','edits']];
   Object.keys(S.history).sort().forEach(k=>Object.entries(S.history[k]).forEach(([w,v])=>
     rows.push([new Date(Number(k)*1000).toISOString(),w,v])));
   download('wikipedia-multiverse-history.csv',rows.map(r=>r.join(',')).join('\n'),'text/csv')};
 $('eraseHist').onclick=()=>{if(confirm('Clear locally observed history?')){S.history={};
   localStorage.removeItem('wm:history');historyView();toast('Local history cleared')}};
 const c=$('globe');
 let tapStart=null;
 c.addEventListener('pointerdown',e=>{tapStart={x:e.clientX,y:e.clientY,t:Date.now()};c.setPointerCapture(e.pointerId);
   S.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});S.velocity=0});
 c.addEventListener('pointermove',e=>{if(!S.pointers.has(e.pointerId))return;
   const old=S.pointers.get(e.pointerId),dx=e.clientX-old.x;
   S.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(S.pointers.size===1){S.angle+=dx*.006;S.velocity=dx*.0028}
   else{const p=[...S.pointers.values()],dist=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
     if(S.pinch)S.zoom=Math.max(.8,Math.min(1.4,S.zoom*dist/S.pinch));S.pinch=dist}
   drawGlobe()});
 const endP=e=>{S.pointers.delete(e.pointerId);if(S.pointers.size<2)S.pinch=0;startGlobe();
   if(tapStart&&Date.now()-tapStart.t<400&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)<8&&window.WMModes)
     WMModes.globeTap(c,e.clientX,e.clientY);
   tapStart=null};
 c.addEventListener('pointerup',endP);c.addEventListener('pointercancel',endP);
 c.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();
   S.zoom=Math.max(.8,Math.min(1.4,S.zoom*(e.deltaY>0?.96:1.04)));drawGlobe()},{passive:false});
 new IntersectionObserver(en=>{globeVisible=en[0].isIntersecting;if(globeVisible)startGlobe()}).observe(c);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)startGlobe()});
}
function download(name,text,type){const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
let perfSupported=false;
function init(){
 loadPrefs();
 if('PerformanceObserver'in window){try{const po=new PerformanceObserver(list=>{S.longTasks+=list.getEntries().length;if(S.showPerf)$('longTaskValue').textContent='Long tasks: '+S.longTasks+' · over 50 ms'});po.observe({type:'longtask',buffered:true});perfSupported=true}catch(e){perfSupported=false}}
 $('pStarted').textContent=new Date(S.start).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
 $('soundOn').checked=S.editSound;$('ambientSel').value=S.ambient||'none';$('soundType').value=S.soundType||'piano';
 $('volume').value=Math.round(S.volume*100);$('volText').textContent=Math.round(S.volume*100)+'%';
 $('motion').value=Math.round(S.motion*100);
 $('motionText').textContent=S.motion===0?'Off':S.motion<=.65?'Gentle':'Full';
 $('minimal').checked=S.minimal;$('motion').disabled=S.minimal;if(S.minimal)$('motionText').textContent='Minimal (slider off)';$('hideBots').checked=S.hideBots;$('hideLogs').checked=S.hideLogs;
 $('feedLimit').value=String(S.limit);$('showPerf').checked=S.showPerf;$('perfPanel').hidden=!S.showPerf;
 fillLangSelects();bind();quickLangs();
 setSound(!!S.sound,{restore:true});
 connect();stats();drawGlobe();startGlobe();if(window.WMModes)WMModes.init();
 const startView=location.hash.slice(1);
 if(startView&&$('v-'+startView))nav(startView,false);
 /* instant like Termux: rAF-coalesced render, no artificial delay */
 setInterval(()=>{if(!document.hidden)stats()},1000);
 loadTop();
}
init();

