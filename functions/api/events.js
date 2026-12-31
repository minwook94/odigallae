const clean=(s,n=120)=>String(s??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,n)
function convert(r){
 const code=clean(r.CODENAME),title=clean(r.TITLE),place=clean(r.PLACE,75)
 const type=/축제|행사/.test(code)?'축제·행사':/전시|미술/.test(code)?'전시':/공연|음악|국악|콘서트|연극|무용|뮤지컬|클래식|독주|독창|오페라/.test(code)?'공연':''
 const date=s=>clean(s,10).replaceAll('.','-')
 const start=date(r.STRTDATE),end=date(r.END_DATE)
 if(!type||!title||!place||![start,end].every(s=>/^\d{4}-\d\d-\d\d$/.test(s))||end<start)return
 let url
 try{url=new URL(r.HMPG_ADDR);if(url.hostname!=='culture.seoul.go.kr')return;url.protocol='https:'}catch{return}
 return {type,title,place,start,end,url:url.href,area:clean(r.GUNAME,12),fee:clean(r.IS_FREE)==='무료'?'무료':clean(r.IS_FREE)==='유료'?'유료':'요금 확인',time:clean(r.EVENT_TIME||r.TIME,70),note:clean(r.USE_FEE,80)}
}
export async function onRequestGet({request,env,waitUntil}){
 const key=env.SEOUL_CULTURE_KEY?.trim()||env.SEOUL_API_KEY?.trim()||'sample'
 if(!/^[a-zA-Z0-9]{1,128}$/.test(key))return Response.json({events:[]})
 const sample=key==='sample',cache=caches.default
 const id=new URL('/api/events?'+(sample?'sample':'key'),request.url).href
 const prev=await cache.match(id)
 if(prev)return prev
 const urls=sample?['','축제','클래식','국악','연극','무용','콘서트'].map(c=>'1/5/'+(c?encodeURIComponent(c)+'/':'')):['1/250/','251/500/','501/750/','751/1000/']
 const results=await Promise.allSettled(urls.map(async path=>{
 const res=await fetch('http://openapi.seoul.go.kr:8088/'+key+'/json/culturalEventInfo/'+path,{redirect:'error',signal:AbortSignal.timeout(8000)})
 if(!res.ok)return []
 const data=await res.json()
 return (data.culturalEventInfo?.row||[]).map(convert).filter(Boolean)
 }))
 const today=new Date(Date.now()+32400000).toISOString().slice(0,10)
 const events=[...new Map(results.flatMap(r=>r.value||[]).filter(e=>e.end>=today).map(e=>[e.url,e])).values()]
 const res=Response.json({events,sample,checked:today},{headers:{'Cache-Control':'public,max-age='+(events.length?10800:600)}})
 waitUntil(cache.put(id,res.clone()))
 return res
}
