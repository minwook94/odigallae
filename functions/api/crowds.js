const areas = [
 [105,'여의도한강공원'],[68,'성수카페거리'],[101,'서울숲공원'],
 [66,'북촌한옥마을'],[91,'남산공원'],[7,'홍대 관광특구'],
 [9,'광화문·덕수궁'],[73,'연남동'],[95,'반포한강공원'],
 [83,'DDP(동대문디자인플라자)'],[116,'익선동'],[120,'잠실롯데타워·석촌호수']
]
const levels = ['여유','보통','약간 붐빔','붐빔']
function stamp(s) {
 return /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(s) ? Date.parse(s.replace(' ','T')+':00+09:00') : NaN
}
async function read([number,area],key) {
 if(key==='sample' && number!==9) return
 const code='POI'+String(number).padStart(3,'0')
 const res=await fetch('http://openapi.seoul.go.kr:8088/'+key+'/json/citydata_ppltn/1/1/'+code,
   {redirect:'error',signal:AbortSignal.timeout(8000)})
 if(!res.ok) return
 const row=(await res.json())['SeoulRtd.citydata_ppltn']?.[0]
 if(row?.AREA_CD!==code || !row.AREA_NM) return
 const info={area:area||row.AREA_NM,id:number}
 if(row.REPLACE_YN==='Y') return info
 const now=Date.now(),age=now-stamp(row.PPLTN_TIME),level=levels.indexOf(row.AREA_CONGEST_LVL)
 if(!(age>=0 && age<=4500000) || level<0) return info
 const forecast=[]
 for(const f of Array.isArray(row.FCST_PPLTN)?row.FCST_PPLTN:[]){
   const delta=stamp(f?.FCST_TIME)-now, n=levels.indexOf(f?.FCST_CONGEST_LVL)
   if(delta>0 && delta<=43200000 && n>=0) forecast.push([f.FCST_TIME.slice(11,13),n,stamp(f.FCST_TIME)])
 }
 return {...info,stamp:stamp(row.PPLTN_TIME),time:row.PPLTN_TIME.slice(5).replace('-','/'),level,forecast:forecast.slice(0,12)}
}
export async function onRequestGet({env,request,waitUntil}) {
 const key=env.SEOUL_API_KEY?.trim() || 'sample'
 if(!/^[a-zA-Z0-9]{1,128}$/.test(key)) return Response.json({})
 const batch=new URL(request.url).searchParams.get('batch')
 if(batch!==null&&!/^[0-8]$/.test(batch))return Response.json({}, {status:400})
 const url=new URL('/api/crowds',request.url)
 url.search=key==='sample'?'sample':'live'
 if(batch!==null)url.search+='&v=3&batch='+batch
 const cache=caches.default, hit=await cache.match(url.href)
 if(hit) return hit
 const valid=id=>id<=131&&![22,28,57,62,65,69,75,97,99,113].includes(id)
 const targets=batch===null?areas:Array.from({length:16},(_,i)=>[+batch*16+i+1]).filter(([id])=>valid(id))
 const db=batch!==null&&key!=='sample'?env.VOTES:null
 function respond(data,ttl){
   const response=Response.json(data,{headers:{'Cache-Control':'public, max-age='+ttl}})
   waitUntil(cache.put(url.href,response.clone()))
   return response
 }
 // Reuse a single snapshot across edge locations. The lock expires automatically on failure.
 let claimed=false, previous={}, lease
 if(db){
   try{
     await db.prepare('CREATE TABLE IF NOT EXISTS city_cache (part INTEGER PRIMARY KEY, expires INTEGER, payload TEXT)').run()
     const now=Date.now()
     const prev=await db.prepare('SELECT * FROM city_cache WHERE part=?').bind(+batch).first()
     if(prev?.payload)previous=JSON.parse(prev.payload)
     if(prev?.expires>now)return respond(previous,Math.min(prev.payload?600:5,Math.max(1,Math.floor((prev.expires-now)/1000))))
     lease=now+40000
     const lock=await db.prepare('INSERT INTO city_cache(part,expires) VALUES(?,?) ON CONFLICT(part) DO UPDATE SET expires=excluded.expires WHERE city_cache.expires<=?').bind(+batch,lease,now).run()
     claimed=!!lock.meta.changes
     if(!claimed)return respond(previous,5)
   }catch{}
 }
 const results=[]
 for(let i=0;i<targets.length;i+=5){
   results.push(...await Promise.allSettled(targets.slice(i,i+5).map(a=>read(a,key))))
 }
 const data={}
 results.forEach(({value},i)=>{if(value&&(batch!==null||value.stamp))data[batch===null?i:value.id]=value})
 const ttl=Object.keys(data).length===targets.length?600:90
 // Never override explicit replacement flags. Keep timestamps on transient misses.
 for(const [id] of targets){
   const old=previous[id]
   if(!data[id]&&old?.id===id&&old.stamp<=Date.now()&&Date.now()-old.stamp<4500000)
     data[id]={...old,retained:true}
 }
 if(claimed)waitUntil(saveHours(db,+batch,data).catch(()=>console.warn("Crowd history unavailable")))
 if(claimed)await db.prepare('UPDATE city_cache SET expires=?,payload=? WHERE part=? AND expires=?').bind(Date.now()+ttl*1000,JSON.stringify(data),+batch,lease).run().catch(()=>{})
 return respond(data,ttl)
}

// Aggregate only valid observations. Delayed or incomplete responses leave gaps intact.
async function saveHours(db,part,data){
 const buckets=new Map()
 for(const row of Object.values(data)){
   if(row.retained||!row.stamp||!levels[row.level])continue
   const hour=Math.floor(row.stamp/3600000)
   if(!buckets.has(hour))buckets.set(hour,{})
   buckets.get(hour)[row.id]=row.level
 }
 if(!buckets.size)return
 await db.prepare('CREATE TABLE IF NOT EXISTS crowd_hours(part INTEGER,hour INTEGER,levels TEXT NOT NULL,PRIMARY KEY(part,hour))').run()
 const queries=Array.from(buckets,([hour,bucket])=>db.prepare(
   'INSERT INTO crowd_hours(part,hour,levels) VALUES (?,?,?) ON CONFLICT(part,hour) DO UPDATE SET levels=json_patch(crowd_hours.levels,excluded.levels)'
 ).bind(part,hour,JSON.stringify(bucket)))
 queries.push(db.prepare('DELETE FROM crowd_hours WHERE part=? AND hour<?').bind(part,Math.floor(Date.now()/3600000)-24))
 await db.batch(queries)
}
