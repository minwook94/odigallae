async function recordCourse(course,event){
 try{
 if(localStorage.getItem('odiAnalytics')!=='yes')return
 const day=Math.floor((Date.now()+32400000)/86400000)
 const slot='odi-count-'+course
 const entry=JSON.parse(localStorage.getItem(slot)||'null')
 const key=entry?.day===day?entry.key:crypto.randomUUID()
 localStorage.setItem(slot,JSON.stringify({day,key}))
 if(sessionStorage.getItem(slot+event)===String(day))return
 const res=await fetch('/api/ranking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({course,event,key}),keepalive:true})
 if(res.ok)sessionStorage.setItem(slot+event,String(day))
 }catch{}
}
async function refreshPopular(){
 if(document.hidden||location.hash==='#map'||location.hash==='#saved')return
 const box=document.getElementById('ranking')
 try{
 const r=await fetch('/api/ranking',{signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error()
 const list=(await r.json()).filter(x=>getTrip(x.course))
 box.innerHTML=list.map(({course},i)=>{
 const p=getTrip(course)
 return `<a href="${p.poi?'/walk-'+p.poi:'/'+visits[p.id][0]}"><strong>${i+1}</strong><img loading="lazy" alt="" src="${p.src}"><span>${p.name}<small>${p.gu} · ${p.minutes||visits[p.id][1]}분</small></span></a>`
 }).join('')||'<p>첫 조회와 저장을 기다리고 있어요. 기록이 쌓이면 순위가 표시돼요.</p>'
 }catch{box.innerHTML='<p>지금은 인기 순위를 불러올 수 없어요.</p>'}
}
