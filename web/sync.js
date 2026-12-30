const empty=()=>({days:{},prefs:{},lists:{}}),copy=x=>JSON.parse(JSON.stringify(x)),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function merge(base,mine,cloud,choose){
 const conflicts=[]
 function visit(b,m,c,path){
  if(equal(m,c)||equal(c,b))return m
  if(equal(m,b))return c
  if(m&&c&&typeof m==='object'&&typeof c==='object'&&!Array.isArray(m)&&!Array.isArray(c)){
   const result={}
   for(const k of new Set([...Object.keys(m),...Object.keys(c)])){
    if(['constructor','prototype','__proto__'].includes(k))continue
    const value=visit(b?.[k],m[k],c[k],path.concat(k))
    if(value!==undefined)result[k]=value
   }
   return result
  }
  conflicts.push({path:path.join(' / '),mine:m,cloud:c})
  return choose==='cloud'?c:m
 }
 const data=visit(base,mine,cloud,[])
 return {data,conflicts}
}
let base=empty(),revision=0,busy=false,scheduled,conflict=null,serverState='Connecting',paused=false
try{
 const snap=JSON.parse(localStorage.getItem('afterRain.sync'))
 if(snap){base=snap.base;revision=snap.revision}
 else if(localStorage.getItem('afterRain.v1')&&!localStorage.getItem('afterRain.beforeSync'))localStorage.setItem('afterRain.beforeSync',localStorage.getItem('afterRain.v1'))
}catch{}
function status(text){
 serverState=text
 $('cloud').textContent=text
 $('status').textContent=text+'  /  '+(storeOK?'Private planner. Backups and history are in Settings.':'Local storage unavailable. Export a backup before closing.')
}
function cache(){
 try{localStorage.setItem('afterRain.v1',JSON.stringify(db));localStorage.setItem('afterRain.sync',JSON.stringify({base,revision}));storeOK=true}catch{storeOK=false}
}
function changed(){
 cache()
 if(conflict){status('Review conflict');return}
 if(!equal(db,base)){
  status('Pending')
  clearTimeout(scheduled);scheduled=setTimeout(sync,950)
 }else status(serverState)
}
async function api(q='',body){
 const res=await fetch('/api/planner'+q,{cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json','X-Planner':'1'},body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error(String(res.status))
 return await res.json()
}
function apply(data){
 db.days=copy(data.days);db.lists=copy(data.lists)
 for(const k of Object.keys(prefs))delete prefs[k]
 Object.assign(prefs,copy(data.prefs));render()
}
async function sync(){
 if(busy||paused||conflict)return
 busy=true
 try{
  const latest=await api()
  if(!valid(latest.data))throw Error('invalid')
  const result=merge(base,db,latest.data)
  if(result.conflicts.length){conflict=latest;status('Review conflict');return}
  if(!equal(result.data,db)&&document.activeElement?.matches('input,textarea,select')){status('Update waiting');return}
  base=latest.data;revision=latest.revision
  if(!equal(result.data,db))apply(result.data)
  cache()
  if(!equal(db,base)){
   status('Saving…')
   let sent=copy(db)
   const ack=await api('',{data:sent,revision})
   if(ack.revision!==revision+1)throw Error('invalid')
   base=sent;revision=ack.revision;cache()
  }
  status(equal(db,base)?'Synced':'Pending')
  if(!equal(db,base))setTimeout(sync,500)
 }catch(e){
  if(e.message==='409'){status('Retrying');setTimeout(sync,250)}
  else status(e.message==='413'?'Too large to sync':e.message==='401'?'Sign in again':'Sync unavailable')
 }finally{busy=false}
}
function resolveView(){
 if(!conflict){sync();return}
 const d=$('modal'),info=merge(base,db,conflict.data)
 d.innerHTML='<div class="line spread"><h2>Conflicting edits</h2>'+btn('close','×','bare')+'</div><p>Both devices changed these fields. Choose which version to keep for the conflicts below. Other changes will be combined.</p>'+info.conflicts.map(o=>'<p><b>'+esc(o.path)+'</b><br>This device: '+esc(JSON.stringify(o.mine)??'Removed')+'<br>Cloud: '+esc(JSON.stringify(o.cloud)??'Removed')+'</p>').join('')+btn('export','Back up this device')+btn('pick:mine','Keep device edits')+btn('pick:cloud','Keep cloud edits')
 if(!d.open)d.showModal()
}
function pick(which){
 const result=merge(base,db,conflict.data,which)
 base=conflict.data;revision=conflict.revision;conflict=null
 $('modal').close();apply(result.data);sync()
}
async function historyView(){
 const d=$('modal')
 d.innerHTML='<div class="line spread"><h2>Version history</h2>'+btn('close','×','bare')+'</div><p>Last 30 saved changes. Restoring an older version creates a new save.</p><section id="versions">Loading…</section>'
 try{let rows=await api('?history');if($('versions'))$('versions').innerHTML=rows.map(r=>btn('recover:'+r.revision,'v'+r.revision+'　'+new Date(r.stored_at).toLocaleString())).join('')||'No cloud saves yet.'}catch{if($('versions'))$('versions').textContent='Could not load history. Check your connection.'}
}
async function restoreCloud(data,n){
 if(busy||conflict||!equal(db,base)){alert('Finish syncing and resolve conflicts first.');return}
 paused=true
 try{
  const snap=n?(await api('?revision='+n)).data:data
  if(!valid(snap)||!equal(db,base))throw Error()
  if(!confirm('Replace all current planner entries? This will sync to your other devices.'))return
  const ack=await api('',{revision,data:snap})
  if(ack.revision!==revision+1)throw Error()
  revision=ack.revision;base=snap;apply(snap);$('modal').close();status('Synced')
 }catch{alert('Restore could not be confirmed. Refresh the planner and check version history.')}finally{paused=false;sync()}
}
function startSync(){
 status('Connecting');sync()
 setInterval(()=>{if(!document.hidden)sync()},6000)
 window.addEventListener('online',sync)
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('beforeunload',e=>{if(!equal(db,base)&&!storeOK){e.preventDefault();e.returnValue=''}})
}
