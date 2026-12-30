'use strict';
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),fmt=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),dt=k=>new Date(k+'T12:00:00'),shift=(k,n)=>{let d=dt(k);d.setDate(d.getDate()+n);return fmt(d)},today=()=>fmt(new Date()),seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),money=x=>'₹'+Number(x).toLocaleString('en-IN'),name=(k,o)=>dt(k).toLocaleDateString('en-US',o)
let db={days:{},prefs:{},lists:{}},key=today(),page='Today',storeOK=true,source,ctx,timer=1500,end=0,focusDate
try{db=JSON.parse(localStorage.getItem('afterRain.v1'))||db}catch{storeOK=false}
const prefs=db.prefs,read=k=>db.days[k]||{},entry=()=>db.days[key]??={},val=k=>k.startsWith('_')?prefs[k]:read(key)[k],save=()=>changed()
const paths={Today:'M3 10 12 3l9 7v11h-7v-7h-4v7H3Z',Calendar:'M3 6h18v15H3zM7 3v5m10-5v5M3 11h18',Progress:'M4 20V11m8 9V4m8 16v-6',Career:'M2 7h20v13H2zM8 7V4h8v3M2 11q10 5 20 0M12 12v3',Fitness:'M2 12h5l3-8 4 16 3-8h5',Faith:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',Family:'M12 21 3 12C-3 4 8 0 12 7 16 0 27 4 21 12Z',Money:'M20 8V5H3v15h18V8H3m18 4h-6v4h6',Journal:'M5 3h15v18H5zM3 8h4m-4 8h4m3-8h6m-6 4h5',sound:'M6 15a4 4 0 0 1 0-8 6 6 0 0 1 12 1 3.5 3.5 0 0 1 0 7M9 14l-2 6m7-6-2 6',gear:'M3 7h6m4 0h8M3 17h10m4 0h4M9 5h4v4H9zm4 10h4v4h-4z',play:'M7 4 20 12 7 20Z',pause:'M8 5v14m8-14v14',reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',task:'M3 6h2m4 0h12M3 12h2m4 0h12M3 18h2m4 0h12',target:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 9-9m-4 0v4h4'}
const icon=x=>'<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[x]+'"/></svg>',btn=(a,x,c='',label='')=>'<button class="'+c+'" data-do="'+a+'" '+(label?'aria-label="'+label+'" title="'+label+'"':'')+'>'+x+'</button>',card=(title,content,ico='Journal',cl='')=>'<article class="'+cl+'"><div class=line>'+icon(ico)+'<h2>'+title+'</h2></div>'+content+'</article>',field=(k,l,type='text',hint='')=>'<label class=field>'+l+(type=='area'?'<textarea data-field="'+k+'" placeholder="'+hint+'">'+esc(val(k))+'</textarea>':'<input type="'+type+'" '+(type==='number'?'min="0" step="any"':'')+' data-field="'+k+'" placeholder="'+hint+'" value="'+esc(val(k))+'">')+'</label>',num=(k,l)=>field(k,l,'number'),check=(k,l)=>'<label><input type=checkbox data-check="'+k+'" '+(val(k)?'checked':'')+'><span>'+esc(l)+'</span></label>',bar=p=>'<div class=bar><div style="width:'+Math.min(p,100)+'%"></div></div>',wrap=(a,b)=>'<div class=grid><div class=stack>'+a+'</div><div class=stack>'+b+'</div></div>'
function plan(k){let w=dt(k).getDay();return !w?'Rest':w%2&&k!='2027-01-01'?'Strength':'Walk'}
function habits(k){return [...(plan(k)=='Rest'?[['church','Church & fellowship']]:[['move',plan(k)=='Walk'?'Morning walk':'Home strength session']]),['bible','Telugu Bible reading'],['pray','Time in prayer'],['family','Time with family'],['boundary','Private commitment']]}
function score(k){let h=habits(k);return Math.round(100*h.filter(([x])=>read(k)[x]).length/h.length)}
function streak(k){let n=0;while(read(k).boundary){n++;k=shift(k,-1)}return n}
const month=()=>Object.keys(db.days).filter(k=>k.slice(0,7)==key.slice(0,7)),sum=(x,keys=month())=>keys.reduce((a,k)=>a+(Number(read(k)[x])||0),0)
function dateButton(k){let s=score(k);return btn('date:'+k,'<small>'+name(k,{weekday:'short'}).slice(0,2)+'</small>'+dt(k).getDate()+'<i style="background:'+(s===100?'#3cbe99':s?'#ff96a4':'#94a9b8')+'"></i>',key===k?'selected':'',k+' '+s+'%')}
function tasks(k,title,ph){let items=k==='today'?read(key).tasks:db.lists[k];return card(title,'<form class=line data-list="'+k+'"><input required maxlength=240 aria-label="'+title+'" placeholder="'+ph+'"><button class=primary>Add</button></form><div class=checks>'+(items||[]).map((o,i)=>'<div class="line item"><input aria-label="Complete task" type=checkbox data-item="'+k+':'+i+'" '+(o.done?'checked':'')+'><span class=grow>'+esc(o.text)+'</span>'+btn('remove:'+k+':'+i,'×','bare','Remove task')+'</div>').join('')+'</div>','task')}
function rhythm(){let s=score(key);return '<article class=rhythm><div class="line spread"><div><h2>Daily rhythm</h2><span class=muted>'+s/20+' of 5 complete</span></div><div class=ring style="background:conic-gradient(#99ecff '+s+'%,#ffffff26 0)"><span>'+s+'%</span></div></div><div class=checks>'+habits(key).map(x=>check(...x)).join('')+'</div></article>'}
function agenda(){let w=dt(key).getDay(),a=w?[['05:00','Wake up'],['05:10',plan(key)=='Walk'?'Mobility, then walk at daylight':'Home strength until 6:10'],['06:30','Bible reading & prayer'],['08:30',['','Node.js backend','System design','Python & SQL','Backend practice','Database design','Contest review'][w]],['11:30','DSA practice'],['14:30','Independent project work'],['19:00','Family & personal time'],['21:30','Lights out']]:[['Morning','Church & fellowship'],['Afternoon','Lunch and rest'],['Evening','Family, photography or F1'],['21:00','Weekly reflection']]
return card('Your schedule',a.map(x=>'<div class="line item"><span class=rowtime>'+x[0]+'</span>'+x[1]+'</div>').join('')+field('change','Plan changes','text','Adjust for college, work or travel'),'Calendar','agenda')}
function home(){let h=new Date().getHours(),start=shift(key,-((dt(key).getDay()+6)%7)),greeting=key==today()?'Good '+(h<12?'morning':h<17?'afternoon':'evening')+',':'Your day,'
return '<div class=hero><div><span class=pill><i class=dot></i>'+name(key,{weekday:'long'})+' &nbsp; / &nbsp; '+plan(key)+' day</span><h1>'+greeting+'<br>Tulasi.</h1><p>'+(['Be still, and know that I am God.','Begin with prayer. Take one task at a time.','What deserves your attention today?','Make room for a quiet moment.','What can you do for your parents today?','What did you learn this week?','Take the camera out for a walk.'][dt(key).getDay()])+'</p></div><div class=timer><div><small>FOCUS</small><strong id=clock></strong></div>'+btn('play',icon(end?'pause':'play'),'primary','Start or pause focus')+btn('reset',icon('reset'),'bare','Reset timer')+'</div></div>'+wrap(card('Today’s priority','<input aria-label="Main priority" data-field="priority" value="'+esc(val('priority'))+'" placeholder="One thing I want to finish…">','target','priority')+tasks('today','Quick tasks','Add a task…')+agenda(),rhythm()+card('This week','<div class=week>'+seq(7,i=>dateButton(shift(start,i)))+'</div>'+btn('page:Calendar','Open calendar  ›','plain'),'Calendar')+card('End of day',num('focus','Study or work minutes')+num('screen','Leisure screen minutes')+field('note','One thing worth remembering','area')))}
function section(){
let y=dt(key).getFullYear(),m=dt(key).getMonth(),first=key.slice(0,8)+'01',last=new Date(y,m+1,0).getDate(),title=name(key,{month:'long',year:'numeric'}),chosen=month(),stats=(pairs)=>pairs.map(([x,y])=>'<div class="line item spread">'+x+'<b>'+y+'</b></div>').join('')
switch(page){
case 'Today':return home()
case 'Calendar':return wrap(card(title,'<div class="line spread">'+btn('month:-1','‹ Previous')+btn('month:1','Next ›')+'</div><div class=week>'+seq((dt(first).getDay()+6)%7,()=>'<span></span>')+seq(last,i=>dateButton(shift(first,i)))+'</div><p>Green means complete, rose means partial and grey means no habits marked.</p>','Calendar')+card(name(key,{weekday:'long',day:'numeric',month:'long'}),'<p>'+esc(val('priority')||'No priority set')+'</p>'+btn('page:Today','Plan this day','primary'),'target'),agenda())
case 'Progress':return wrap(card(title,stats([['Days with a check-in',chosen.filter(k=>score(k)>0).length+' / '+last],['Focus time',(sum('focus')/60).toFixed(1)+' h'],['Strength sessions',chosen.filter(k=>plan(k)=='Strength'&&read(k).move).length],['Walks',chosen.filter(k=>plan(k)=='Walk'&&read(k).move).length],['Bible reading',sum('bible')+' days'],['Prayer',sum('pray')+' days'],['Family time',sum('family')+' days'],['Private streak to selected date',streak(key)+' days'],['Spending',money(sum('spent'))]]),'Progress')+card('Monthly review',field('review','What worked? What will I change?','area')) ,card('Last seven days',seq(7,i=>{let k=shift(key,i-6);return '<div class="line spread">'+name(k,{weekday:'short',day:'numeric',month:'short'})+'<b>'+score(k)+'%</b></div>'+bar(score(k))})+'<p>Each daily check counts equally. Sunday replaces training with fellowship. Missing days show zero.</p>','Progress')+card('First 90 days','<div class=checks>'+check('_jan','Jan 31  /  Review 12 strength sessions, 12 walks and 80 focus hours')+check('_feb','Feb 28  /  Demo an independent backend feature and review expenses')+check('_mar','Mar 31  /  Compare fitness, practise a mock interview and discuss the trip')+'</div>','target'))
case 'Career':return wrap(card('Engineering practice',num('focus','Focused minutes today')+field('built','What can I now build or explain independently?','area')+field('dsa','DSA takeaway','text','Pattern or mistake'),'Career')+tasks('roles','Applications','Company, role and follow-up'),card('First 90 days','<div class=checks>'+['Explain Redline’s real-time editing flow','Build a Node API with documentation','Test PostgreSQL queries and permissions','Implement retries in a Python client','Design a queue for AI jobs','Record a mock interview'].map((s,i)=>check('_eng'+i,s)).join('')+'</div>','target')+field('_joining','Joining and interview dates','area'))
case 'Fitness':return wrap(card(plan(key)+' day','<p>'+(plan(key)=='Rest'?'Sunday is reserved for rest.':plan(key)=='Walk'?'Walk outside once there is daylight.':'5:10–6:10 am at home, including warm-up and cool-down.')+'</p><div class=checks>'+(plan(key)=='Rest'?'':check('move','Completed session'))+'</div>'+num('sleep','Sleep hours')+field('session','Exercises, sets and reps','area'),'Fitness'),card('Measurements','<p>Earlier estimates were 43 inches and 3–5 push-ups. Log new measurements when available.</p>'+num('waist','Waist in inches')+num('push','Clean push-ups')+num('walk','Walk minutes')+num('weight','Weight in kg, optional'),'Progress')+card('Recent measurements',Object.keys(db.days).sort().reverse().filter(k=>read(k).waist||read(k).push).slice(0,6).map(k=>'<p>'+k+'　'+esc(read(k).waist||'—')+' in　'+esc(read(k).push||'—')+' reps</p>').join('')||'<p>Your entries will appear here.</p>','Calendar'))
case 'Faith':return wrap(card('Time with God','<div class=checks>'+habits(key).filter(([k])=>['bible','pray','church'].includes(k)).map(a=>check(...a)).join('')+'</div>'+field('reading','Telugu Bible passage')+field('reflection','What can I put into practice?','area'),'Faith'),card('Private commitment','<div class=big>'+streak(key)+' days</div><p>Streak through the selected day. Unmarked days break the recorded streak.</p><div class=checks>'+check('boundary','Kept my commitment')+'</div><p>Put both devices down, leave the room and spend a few minutes with family. After a setback, choose one safeguard and resume.</p>'+field('support','What helped today?','area'),'target'))
case 'Family':return wrap(card('At home','<div class=checks>'+check('family','Time together or helped at home')+'</div>'+field('parents','Something my parents would appreciate','area'),'Family')+tasks('home','Household responsibilities','Add a recurring responsibility'),trip()+tasks('ideas','Trip ideas','Place or family preference'))
case 'Money':return wrap(card('Daily record',num('spent','Personal spending ₹')+num('income','Income received ₹')+num('supportRs','Contribution to parents ₹')+field('expense','Spending note'),'Money')+card(title,stats([['Income',money(sum('income'))],['Personal spending',money(sum('spent'))],['Family contributions',money(sum('supportRs'))],['Trip deposits',money(sum('deposit'))]]),'Progress'),trip())
case 'Journal':return wrap(card('Daily journal',field('note','One thing worth remembering','area')+field('gratitude','What am I grateful for?','area')+num('screen','Leisure screen minutes')),card('Personal time',field('hobby','Photography, music, friends or F1','area')+field('look','Grooming and outfit ideas, optional')+field('review','Review for this date','area'))+tasks('fun','Things to try','A photo walk, album or race'))
}}
function trip(){let a=sum('deposit',Object.keys(db.days)),b=Number(prefs._budget);return card('First family trip','<div class=big>'+money(a)+'</div>'+bar(b?a/b*100:0)+'<p>'+(b?money(Math.max(b-a,0))+' remaining':'Set a goal when the trip is planned.')+'</p>'+num('_budget','Trip goal ₹')+num('deposit','Amount added today ₹')+field('_place','Destination and travel window'),'Family')}
function render(){
document.body.classList.toggle('photo',!!prefs.photo)
$('nav').innerHTML=Object.keys(paths).slice(0,9).map((x,i)=>(i==3?'<small>MY SPACES</small>':'')+btn('page:'+x,icon(x)+x,page==x?'active':'')).join('')
$('day').textContent=name(key,{month:'short',day:'numeric',year:'numeric'});$('picker').value=key
$('audio').innerHTML=icon('sound');$('audio').style.color=source?'var(--ice)':'white';$('gear').innerHTML=icon('gear')
$('view').innerHTML=page==='Today'?home():'<div class=sub><small>PROJECT 21 &nbsp; / &nbsp; '+name(key,{month:'long',day:'numeric'})+'</small><h1>'+page+'</h1></div>'+section()
tick();save()
}
function tick(){if(end){timer=Math.max(0,Math.ceil((end-Date.now())/1000));if(!timer){end=0;timer=1500;let rec=db.days[focusDate]??={};rec.focus=Number(rec.focus||0)+25;focusDate=null;render();$('status').textContent='25 minutes added to this date.'}}if($('clock'))$('clock').textContent=String(Math.floor(timer/60)).padStart(2,'0')+':'+String(timer%60).padStart(2,'0')}
function sound(){if(source){source.stop();source=null;return}
ctx=ctx||new AudioContext();ctx.resume();let b=ctx.createBuffer(2,ctx.sampleRate*8,ctx.sampleRate)
for(let c=0;c<2;c++){let a=b.getChannelData(c),v=0;for(let i=0;i<a.length;i++){let n=Math.random()-.5;v=.975*v+.025*n;a[i]=v*1.4+n*.03}}
source=ctx.createBufferSource();source.buffer=b;source.loop=true;source.connect(ctx.destination);source.start()}
function settings(){
$('modal').innerHTML='<div class="line spread"><h2>Settings</h2>'+btn('close','×','bare','Close')+'</div><h3>Wallpaper</h3><div class="line wrap">'+btn('road','Mountain road',!prefs.photo?'primary':'')+btn('glass','Rain on glass',prefs.photo?'primary':'')+'</div><h3>Private data</h3><p>Signed in through ChatGPT. This planner syncs to your private cloud database. This browser keeps a local copy. Export files contain plain text.</p>'+btn('history','Version history')+btn('cloud','Sync or resolve edits')+'<p>Keep backups private.</p>'+btn('export','Export backup','primary')+'<label>Restore a backup<input id=restore type=file accept=".json"></label><p>Restore replaces your current data. Only use a backup you made here.</p>'
if(!$('modal').open)$('modal').showModal()}
document.addEventListener('input',e=>{let el=e.target,k=el.dataset.field;if(!k)return;if(el.type=='number'&&!el.validity.valid){el.value=''}(k.startsWith('_')?prefs:entry())[k]=el.value;save()})
document.addEventListener('change',async e=>{let el=e.target,x=el.dataset
if(el.id==='restore'){if(!el.files.length)return;try{let data=JSON.parse(await el.files[0].text());if(!valid(data))throw Error();await restoreCloud(data)}catch{alert('Unable to restore. Check the backup and available browser storage.')}return}
if(el.id==='picker'&&el.value&&/^\d{4}-/.test(el.value))key=el.value
if(x.check)(x.check.startsWith('_')?prefs:entry())[x.check]=el.checked
if(x.item){let [k,i]=x.item.split(':');items(k)[i].done=el.checked}
if(!x.field)render()
else if(el.type==='number'){
let panel=el.closest('article')
if(panel&&['deposit','_budget'].includes(x.field)){
let tmp=document.createElement('div');tmp.innerHTML=trip()
for(let sel of ['.big','.bar','p'])panel.querySelector(sel).innerHTML=tmp.querySelector(sel).innerHTML
}
if(page==='Money'&&['income','spent','supportRs','deposit'].includes(x.field)){
let tmp=document.createElement('div');tmp.innerHTML=section();$('view').querySelectorAll('article')[1].innerHTML=tmp.querySelectorAll('article')[1].innerHTML
}
}
})
function valid(data){let obj=o=>o&&Object.prototype.toString.call(o)==='[object Object]',flat=o=>obj(o)&&Object.values(o).every(v=>['string','boolean','number'].includes(typeof v)),list=a=>Array.isArray(a)&&a.every(o=>obj(o)&&typeof o.text==='string'&&typeof o.done==='boolean')
return obj(data)&&flat(data.prefs)&&obj(data.days)&&obj(data.lists)&&Object.values(data.lists).every(list)&&Object.entries(data.days).every(([k,d])=>/^\d{4}-\d\d-\d\d$/.test(k)&&obj(d)&&Object.entries(d).every(([n,v])=>n==='tasks'?list(v):['string','boolean','number'].includes(typeof v)))}
function items(k){return k==='today'?(entry().tasks??=[]):(db.lists[k]??=[])}
document.addEventListener('submit',e=>{e.preventDefault();let t=e.target.querySelector('input').value.trim();if(t){items(e.target.dataset.list).push({text:t,done:false});render()}})
document.addEventListener('click',e=>{let b=e.target.closest('[data-do]');if(!b)return;let [a,k,i]=b.dataset.do.split(':')
switch(a){
case 'page':page=k;window.scrollTo(0,0);break
case 'next':case 'prev':key=shift(key,a==='next'?1:-1);break
case 'month':key=fmt(new Date(dt(key).getFullYear(),dt(key).getMonth()+Number(k),1));break
case 'today':key=today();page='Today';break
case 'date':key=k;break
case 'play':if(end){timer=Math.max(1,Math.ceil((end-Date.now())/1000));end=0}else {focusDate=focusDate||key;end=Date.now()+timer*1000};break
case 'reset':focusDate=null;end=0;timer=1500;break
case 'sound':sound();break
case 'cloud':resolveView();return
case 'history':historyView();return
case 'recover':restoreCloud(null,k);return
case 'pick':pick(k);return
case 'settings':settings();return
case 'close':$('modal').close();return
case 'road':case 'glass':prefs.photo=a==='glass';settings();break
case 'remove':items(k).splice(+i,1);break
case 'export':{let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));link.download='AfterRain-'+today()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);return}
}render()
})
render();setInterval(tick,1000);startSync()