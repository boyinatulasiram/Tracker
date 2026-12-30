const vm=require('vm'),fs=require('fs'),event={},els={},assert=require('node:assert/strict')
let storage='',sandbox={console,document:{getElementById:k=>els[k]??={classList:{toggle(){}},style:{}},body:{classList:{toggle(){}}},addEventListener:(n,f)=>event[n]=f},localStorage:{getItem:()=>storage,setItem:(k,v)=>storage=v},setTimeout(){},clearTimeout(){},setInterval(){},alert:console.log,confirm:()=>true,location:{reload(){}},assert}
vm.runInNewContext(fs.readFileSync('web/sync.js','utf8')+'\n'+fs.readFileSync('web/app.js','utf8').replace(';startSync()','')+`
key='2027-01-03';assert.equal(plan(key),'Rest');assert.equal(plan('2027-01-04'),'Strength')
for(let x of Object.keys(paths).slice(0,9)){page=x;render();assert.ok($('view').innerHTML.length>300)}
key='2027-01-31';entry().boundary=true;key=shift(key,1);entry().boundary=true;assert.equal(streak(key),2)
entry().move=true;assert.equal(score(key),40);entry().deposit=750;assert.match(trip(),/750/);items('today').push({text:'<abc>',done:false});render();assert.ok(valid(JSON.parse(JSON.stringify(db))));assert.ok(!valid({}))
console.log('Daily, calendar, trip, streak and backup tests passed')`,sandbox)
vm.runInNewContext(fs.readFileSync('web/sync.js','utf8')+`
let device=empty(),remote=empty()
device.days['2027-01-01']={move:true}
remote.days['2027-01-01']={pray:true}
let combined=merge(empty(),device,remote)
assert.equal(combined.conflicts.length,0)
assert.equal(combined.data.days['2027-01-01'].pray,true)
assert.equal(combined.data.days['2027-01-01'].move,true)
remote.days['2027-01-01'].move=false
assert.equal(merge(empty(),device,remote).conflicts.length,1)
assert.equal(merge(empty(),device,remote,'cloud').data.days['2027-01-01'].move,false)
console.log('First sync, merged fields and conflict resolution passed')
`,{assert,console,localStorage:{getItem(){return null}}})
