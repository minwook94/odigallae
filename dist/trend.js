(()=>{
 const labels=['여유','보통','약간 붐빔','붐빔']
 const cache=new Map()
 function graph(samples){
   const levels=new Map(samples),hour=Math.floor(Date.now()/3600000)
   return '<div class="trend">'+Array.from({length:12},(_,i)=>{
     const h=hour-11+i,l=levels.get(h),t=String((h+9)%24).padStart(2,'0')
     const desc=t+'시 '+(labels[l]||'자료 없음')
     return '<span title="'+desc+'" aria-label="'+desc+'" role="img"><b class="l'+l+'" style="height:'+(labels[l]?10*(l+1):2)+'px"></b>'+t+'</span>'
   }).join('')+'</div><small>최근 12시간 · 한국 시간 · 시간별 마지막 수집값<br>높을수록 혼잡해요. 회색은 관측 기록이 없는 시간이에요.</small>'
 }
 document.addEventListener('toggle',async e=>{
   const box=e.target
   if(!box.open||!box.matches('details[data-trend]'))return
   const id=box.dataset.trend,output=box.querySelector('div')
   output.textContent='기록을 불러오고 있어요.'
   try{
     let result=cache.get(id)
     if(!result||Date.now()-result.time>180000){
       const res=await fetch('/api/history?poi='+id,{signal:AbortSignal.timeout(7000)})
       if(!res.ok)throw Error()
       result={time:Date.now(),items:await res.json()}
       cache.set(id,result)
     }
     output.innerHTML=result.items.length?graph(result.items):'아직 수집된 기록이 없어요.'
   }catch{output.textContent='지금은 관측 기록을 불러올 수 없어요.'}
 },true)
})()
