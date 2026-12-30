const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const plain=o=>o&&Object.getPrototypeOf(o)===Object.prototype&&!Object.keys(o).some(k=>['__proto__','constructor','prototype'].includes(k))
const scalar=x=>['boolean','number','string'].includes(typeof x)
const list=a=>Array.isArray(a)&&a.every(o=>plain(o)&&typeof o.text==='string'&&typeof o.done==='boolean')
function valid(d){
 return plain(d)&&plain(d.prefs)&&Object.values(d.prefs).every(scalar)&&plain(d.lists)&&Object.values(d.lists).every(list)&&plain(d.days)&&Object.entries(d.days).every(([date,fields])=>/^\d{4}-\d\d-\d\d$/.test(date)&&plain(fields)&&Object.entries(fields).every(([k,v])=>k==='tasks'?list(v):scalar(v)))
}
export default {async fetch(req,env){
 const owner=req.headers.get('oai-authenticated-user-id')
 if(!owner)return reply({error:'Sign in required'},401)
 const url=new URL(req.url),p=url.pathname
 if(p==='/api/planner'){
  const db=env.DB
  if(req.method==='GET'){
   if(url.searchParams.has('history'))return reply((await db.prepare('SELECT revision,stored_at FROM planner_versions WHERE owner=? ORDER BY revision DESC LIMIT 30').bind(owner).all()).results)
   let n=Number(url.searchParams.get('revision'))
   let row=n?await db.prepare('SELECT revision,payload FROM planner_versions WHERE owner=? AND revision=?').bind(owner,n).first():await db.prepare('SELECT revision,payload FROM planner_versions WHERE owner=? ORDER BY revision DESC LIMIT 1').bind(owner).first()
   if(n&&!row)return reply({},404)
   return reply({revision:row?.revision||0,data:row?JSON.parse(row.payload):{days:{},prefs:{},lists:{}}})
  }
  if(req.method!=='POST'||req.headers.get('x-planner')!=='1'||(req.headers.get('origin')&&req.headers.get('origin')!==url.origin))return reply({},403)
  const body=await req.text()
  if(new TextEncoder().encode(body).length>1500000)return reply({},413)
  const msg=JSON.parse(body)
  if(!Number.isSafeInteger(msg.revision)||msg.revision<0||!valid(msg.data))return reply({},400)
  const n=msg.revision+1
  const result=await db.batch([
   db.prepare('INSERT OR IGNORE INTO planner_versions(owner,revision,stored_at,payload) SELECT ?,?,?,? WHERE (SELECT COALESCE(MAX(revision),0) FROM planner_versions WHERE owner=?)=?').bind(owner,n,Date.now(),JSON.stringify(msg.data),owner,msg.revision),
   db.prepare('DELETE FROM planner_versions WHERE owner=? AND revision <= (SELECT MAX(revision)-30 FROM planner_versions WHERE owner=?)').bind(owner,owner)])
  return result[0].meta.changes===1?reply({revision:n}):reply({},409)
 }
 const path=p==='/'?'/index.html':p
 if(!Object.hasOwn(assets,path))return new Response('Missing',{status:404})
 let mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',jpg:'image/jpeg',webp:'image/webp'}[path.split('.').pop()]
 return new Response(Uint8Array.from(atob(assets[path]),c=>c.charCodeAt(0)),{headers:{'Content-Type':mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
}}
