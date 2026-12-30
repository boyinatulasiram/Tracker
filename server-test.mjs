import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import worker from './dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_planner.sql','utf8'))
const DB={prepare(sql){const st=db.prepare(sql);return {bind(...args){return {first:()=>st.get(...args),all:()=>({results:st.all(...args)}),run:()=>({meta:st.run(...args)})}}}},batch:xs=>xs.map(x=>x.run())}
async function request(user,rev,query=''){
 const headers={'x-planner':'1'}
 if(user)headers['oai-authenticated-user-id']=user
 return worker.fetch(new Request('https://local/api/planner'+query,{headers,...(rev===undefined?{}:{method:'POST',body:JSON.stringify({revision:rev,data:{days:{'2027-01-03':{family:true}},prefs:{},lists:{}}})})}),{DB})
}
assert.equal((await request(null)).status,401)
assert.equal((await request('a',0)).status,200)
assert.equal((await request('a',0)).status,409)
assert.equal((await (await request('b')).json()).revision,0)
for(let i=1;i<34;i++)assert.equal((await request('a',i)).status,200)
assert.equal((await (await request('a',undefined,'?history')).json()).length,30)
assert.equal((await request('a',undefined,'?revision=1')).status,404)
assert.equal((await (await request('a',undefined,'?revision=6')).json()).data.days['2027-01-03'].family,true)
console.log('Auth, isolation, stale writes, retention and recovery passed')
import vm from 'node:vm'
function client(initial){
 const nodes={},store={'afterRain.v1':JSON.stringify(initial)}
 const context=vm.createContext({console,document:{getElementById:k=>nodes[k]??={style:{}},body:{classList:{toggle(){}}},addEventListener(){}},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},setTimeout(){},setInterval(){},clearTimeout(){},AbortSignal,fetch:async(path,opts)=>worker.fetch(new Request('https://local'+path,{...opts,headers:{...opts.headers,'oai-authenticated-user-id':'pair'}}),{DB})})
 vm.runInContext(fs.readFileSync('web/sync.js','utf8')+'\n'+fs.readFileSync('web/app.js','utf8').replace(';startSync()',''),context)
 return src=>vm.runInContext(src,context)
}
const laptop=client({days:{'2027-01-01':{focus:90}},prefs:{},lists:{}}),phone=client({days:{'2027-01-01':{pray:true}},prefs:{},lists:{}})
for(const c of [laptop,phone,laptop])await c("key='2027-01-01';sync()")
assert.equal(phone('entry().focus'),90)
assert.equal(laptop('entry().pray'),true)
await phone("entry().priority='A';sync()")
await laptop("entry().priority='B';sync()")
assert.equal(laptop('serverState'),'Review conflict')
await laptop("conflict=null;entry().priority='A';sync()")
assert.equal(laptop('serverState'),'Synced')
console.log('Two clients with different local histories and overlapping edits passed')
