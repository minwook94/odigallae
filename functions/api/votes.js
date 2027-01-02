import {courseIds} from '../../shared/courses.js'
const valid=s=>typeof s==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(s)
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export async function onRequest({request,env}){
 const db=env.VOTES, url=new URL(request.url),now=Date.now()
 let id=url.searchParams.get('id'),body
 if(request.method==='POST'){
 if(request.headers.get('origin')!==url.origin||request.headers.get('content-type')!=='application/json'||Number(request.headers.get('content-length'))>512)return reply({},403)
 body=await request.json().catch(()=>null)
 if(!body)return reply({},400)
 }else if(request.method!=='GET')return reply({},405)
 if(id===null&&body){
 const a=body.options
 if(!Array.isArray(a)||new Set(a).size!==a.length)return reply({},400)
 if(body.kind==='course'){
 if(a.length<3||a.length>5||!a.every(id=>courseIds.includes(id)))return reply({},400)
 }else if(a.length!==3||!a.every(s=>typeof s==='string'&&/^[가-힣0-9]{1,16}$/.test(s)))return reply({},400)
 id=crypto.randomUUID()
 await db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS polls(id TEXT PRIMARY KEY,options TEXT,expires INTEGER)'),
 db.prepare('CREATE TABLE IF NOT EXISTS ballots(poll TEXT,voter TEXT,choice INTEGER,PRIMARY KEY(poll,voter),FOREIGN KEY(poll) REFERENCES polls(id) ON DELETE CASCADE)'),
 db.prepare('CREATE INDEX IF NOT EXISTS expiry ON polls(expires)'),
 db.prepare('DELETE FROM polls WHERE expires<=?').bind(now),
 db.prepare('INSERT INTO polls VALUES(?,?,?)').bind(id,JSON.stringify(a),now+604800000)])
 return reply({id})
 }
 if(!valid(id))return reply({},400)
 const poll=await db.prepare('SELECT options,expires FROM polls WHERE id=? AND expires>?').bind(id,now).first()
 if(!poll)return reply({},404)
 const options=JSON.parse(poll.options)
 if(body){
 if(!valid(body.voter)||!Number.isInteger(body.choice)||body.choice<0||body.choice>=options.length)return reply({},400)
 await db.prepare('INSERT INTO ballots VALUES(?,?,?) ON CONFLICT(poll,voter) DO UPDATE SET choice=excluded.choice').bind(id,body.voter,body.choice).run()
 }
 const counts=options.map(()=>0)
 for(const row of (await db.prepare('SELECT choice,count(*) AS n FROM ballots WHERE poll=? GROUP BY choice').bind(id).all()).results)counts[row.choice]=row.n
 return reply({options,expires:poll.expires,counts})
}
