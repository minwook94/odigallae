(()=>{
 const labels=['여유','보통','약간 붐빔','붐빔']
 const cache=new Map()
 function graph(samples){
   const levels=new Map(samples),hour=Math.floor(Date.now()/3600000)
   const latest=[...levels].sort((a,b)=>b[0]-a[0])[0]
   const caption='마지막 관측 시간대 · '+String((latest[0]+9)%24).padStart(2,'0')+'시 '+labels[latest[1]]

   return '<small>'+caption+'</small><div class="trend">'+Array.from({length:12},(_,i)=>{
     const h=hour-11+i,l=levels.get(h),t=String((h+9)%24).padStart(2,'0')
     const desc=t+'시 '+(labels[l]||'자료 없음')
     return '<span title="'+desc+'" aria-label="'+desc+'" role="img"><b class="l'+l+'" style="height:'+(labels[l]?10*(l+1):2)+'px"></b>'+t+'</span>'
   }).join('')+'</div><small>최근 12시간 · 한국 시간 · 시간별 마지막 수집값<br>높을수록 혼잡해요. 회색은 관측 기록이 없는 시간이에요.</small>'
 }
 async function update(box){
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
     paint(box,result.items,false)
   }catch{paint(box,[],true)}
 }
 function paint(box,history,failed){
   const stamp=+box.dataset.stamp,level=+box.dataset.level,hour=Math.floor(Date.now()/3600000)
   const items=history.filter(([h,l])=>h>=hour-11&&h<=hour&&Number.isInteger(l)&&labels[l])
   if(stamp&&Date.now()-stamp<4500000&&labels[level])items.push([Math.floor(stamp/3600000),level])
   box.querySelector('div').innerHTML=(items.length?graph(items):failed?'':'아직 수집된 기록이 없어요.')+(failed?'<small>이전 관측 기록은 불러오지 못했어요.</small>':'')
 }
 document.addEventListener('toggle',e=>update(e.target),true)
 document.addEventListener('trend-refresh',e=>update(e.target))
})()
