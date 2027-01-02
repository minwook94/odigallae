import {courseIds} from '../../shared/courses.js'
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
export async function onRequest({request,env}){
 const db=env.VOTES,day=Math.floor((Date.now()+32400000)/86400000)
 try{
 if(request.method==='POST'){
 if(request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('content-type')!=='application/json'||Number(request.headers.get('content-length'))>180)return reply({},403)
 const {course,event,key}=await request.json().catch(()=>null)||{}
 if(!courseIds.includes(course)||!['open','save'].includes(event)||typeof key!=='string'||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(key))return reply({},400)
 await db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS course_events(day INTEGER,course INTEGER,event TEXT,token TEXT,PRIMARY KEY(day,course,event,token))'),
 db.prepare('DELETE FROM course_events WHERE day<?').bind(day-6),
 db.prepare('INSERT OR IGNORE INTO course_events VALUES(?,?,?,?)').bind(day,course,event,key)])
 return reply({ok:true})
 }
 if(request.method!=='GET')return reply({},405)
 const exists=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='course_events'").first()
 if(!exists)return reply([])
 const {results}=await db.prepare("SELECT course,count(*) AS score FROM course_events WHERE day BETWEEN ? AND ? GROUP BY course ORDER BY score DESC,course LIMIT 10").bind(day-6,day).all()
 return Response.json(results,{headers:{'Cache-Control':'public,max-age=60'}})
 }catch{return reply({},503)}
}
