(()=>{
const by=id=>document.getElementById(id),board=by('board'),query=by('cityQuery'),district=by('district'),topic=by('topic'),order=by('order')
const palette=['#08794e','#2061af','#9c5700','#c6312c','#646e7a'],words=['여유','보통','약간 붐빔','붐빔','관측 대기']
const key='odi-city-saved',cache={},normalize=s=>s.toLowerCase().replace(/[\s()·]/g,'')
const places=cityAreas.map(([id,name,gu,lat,lng,cat])=>({id,name,gu,lat,lng,cat,search:normalize(name+gu+cat)}))
let saved=new Set(),map,pins,busy=false,focused,failed=0
try{saved=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icons[i.dataset.i]||'')
for(const [select,field] of [[district,'gu'],[topic,'cat']]){
 const values=[...new Set(places.map(p=>p[field]))].sort((a,b)=>a.localeCompare(b,'ko'))
 for(const v of values)select.add(new Option(v,v))
}
const pressed=id=>by(id).getAttribute('aria-pressed')==='true'
const flag=(value,label='')=>`<span class="flag" style="--flag:${palette[value]}">${label}${words[value]}</span>`
const codeFromHash=()=>Number(location.hash.match(/^#poi(\d+)$/)?.[1])
const walks=new Map(walkData)
const originals=[105,68,101,66,91,7,9,73,95,83,116,120]
originals.forEach((id,i)=>{
 const [slug,min,title,walk]=visits[i]
 walks.set(id,[min,title,window.cityStops[i],walk,slug])
})
for(const p of places)if(walks.has(p.id))p.search+=normalize(walks.get(p.id).slice(1,3).join(''))
function course(id){
 if(!walks.has(id))return ''
 const [min,title,steps,tip,slug]=walks.get(id)
 return `<details class="walk"><summary><span>${icons.Map} 추천 코스 · 약 ${min}분</span>${title}</summary>
 <ol>${steps.map((stop,i)=>`<li><a href="https://map.kakao.com/link/search/${encodeURIComponent(stop)}" target="_blank" rel="noreferrer">${stop} ↗</a></li>`).join('')}</ol>
 <p>${tip}</p><small>추천 일정으로 대기 시간은 제외해요. 방문 전 운영 여부를 확인하세요.</small>
 ${'<a class="guideMore" href="/'+(slug||'walk-'+id)+'">사진과 상세 가이드 보기 →</a>'}</details>`
}
let selectedLevel=-1
const summary=by('overview')
summary.onclick=e=>{
 const b=e.target.closest('[data-level]');if(!b)return
 selectedLevel=selectedLevel===+b.dataset.level?-1:+b.dataset.level
 clearFocus();render()
}
function overview(){
 const counts=words.map((_,i)=>places.filter(p=>p.lvl===i).length)
 summary.innerHTML=words.map((word,i)=>`<button data-level="${i}" aria-pressed="${selectedLevel===i}" style="--tone:${palette[i]}"><span>${word}</span><strong>${counts[i]}</strong><em style="width:${100*counts[i]/places.length}%"></em></button>`).join('')
}
function card(p){
 const {id,name,gu,cat,lvl}=p,r=cache[id],upcoming=lvl<4?r.forecast.filter(f=>f[2]>Date.now()):[]
 const forecast=upcoming.length?`<details><summary>시간대별 예상 혼잡도</summary><div class="future">${upcoming.map(([h,l])=>flag(l,h+'시 ')).join('')}</div></details>`:''
 return `<article id="poi${id}" style="--tone:${palette[lvl]}"><div class="topline">${flag(lvl)}<small>${gu} · ${cat}</small></div><h2>${name}</h2>
 <small>${lvl<4?'서울시 '+r.time+' 기준'+(r.retained?' · 마지막 수신값':''):busy?'관측 자료 확인 중':'현재 관측 자료 없음'}</small>${course(id)}${forecast}<details class="history" data-trend="${id}" data-stamp="${r?.stamp||0}" data-level="${lvl}"><summary>지난 12시간 혼잡도</summary><div></div></details>
 <div class="actions"><a href="https://map.kakao.com/link/search/${encodeURIComponent(name.split("·")[0].replace(" 관광특구","").replace("(전통)",""))}" target="_blank" rel="noreferrer">카카오맵 ↗</a>
 <button data-save="${id}" aria-pressed="${saved.has(id)}" aria-label="${name} 저장">${saved.has(id)?'저장됨':'저장'}</button>
 <button data-send="${id}" aria-label="${name} 공유">공유</button></div></article>`
}
function draw(rows){
 if(by('cityMapWrap').hidden||!window.L)return
 if(!map){
 map=L.map('cityMap',{scrollWheelZoom:false,minZoom:9,maxZoom:18}).setView([37.55,127],11)
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:18}).addTo(map)
 pins=L.layerGroup().addTo(map)
 }
 map.invalidateSize();pins.clearLayers()
 const bounds=[]
 for(const p of rows){
 const ll=[p.lat,p.lng];bounds.push(ll)
 const jump=document.createElement('button');jump.textContent=p.name+' · '+words[p.lvl]+' ↓'
 jump.onclick=()=>{location.hash='poi'+p.id;by('poi'+p.id)?.scrollIntoView()}
 L.circleMarker(ll,{radius:8,color:'#142036',weight:1.5,fillColor:palette[p.lvl],fillOpacity:1}).bindTooltip(p.name+' · '+words[p.lvl]).bindPopup(jump).addTo(pins)
 }
 if(bounds.length)map.fitBounds(bounds,{padding:[22,22],maxZoom:15,animate:false})
}
function render(refit=true){
 const q=normalize(query.value),now=Date.now()
 for(const p of places){
 const r=cache[p.id]
 p.lvl=r&&now>=r.stamp&&now-r.stamp<4500000&&words[r.level]?r.level:4
 }
 overview()
 const rows=places.filter(p=>(selectedLevel<0||p.lvl===selectedLevel)&&(!pressed('courses')||walks.has(p.id))&&(!focused||focused===p.id)&&p.search.includes(q)&&(!topic.value||topic.value===p.cat)&&(!district.value||district.value===p.gu)&&(!pressed('onlySaved')||saved.has(p.id)))
 const score=p=>order.value==='name'?0:p.lvl===4?5:order.value==='busy'?3-p.lvl:p.lvl
 rows.sort((a,b)=>score(a)-score(b)||(order.value==='name'?0:Number(walks.has(b.id))-Number(walks.has(a.id)))||a.name.localeCompare(b.name,'ko'))
 by('progress').textContent='결과 '+rows.length+'곳 · 전체 '+places.length+'곳 중 실측 '+places.filter(p=>p.lvl<4).length+'곳'+(busy?' · 업데이트 중':failed?' · 일부 자료 수신 실패':'')
 const opened=[...board.querySelectorAll('details[open]')].map(d=>[d.parentNode.id,d.className])
 board.innerHTML=rows.map(card).join('')||'<p>맞는 장소가 없어요. 조건을 초기화해 보세요.</p>'
 for(const [id,cls] of opened){const d=by(id)?.querySelector(cls?'details.'+cls:'details:not(.walk,.history)');if(d)d.open=true}
 if(focused)board.querySelector('details.walk')?.setAttribute('open','')
 if(refit)draw(rows)
 by('resetCity').textContent=focused?'전체 보기':'초기화'
}
function clearFocus(){
 focused=null
 if(location.hash)history.replaceState(null,'',location.pathname)
}
function reset(){
 selectedLevel=-1;clearFocus();query.value=district.value=topic.value='';order.value='quiet'
 for(const id of ['onlySaved','courses'])by(id).setAttribute('aria-pressed','false')
 render()
}
function follow(){
 const id=codeFromHash()
 by('courses').setAttribute('aria-pressed',String(location.hash==='#courses'))
 focused=places.some(p=>p.id===id)?id:null
 if(focused){selectedLevel=-1;query.value=district.value=topic.value='';for(const n of ['onlySaved','courses'])by(n).setAttribute('aria-pressed','false')}
 render()
}
let pending,composing=false
function filterCity(){clearTimeout(pending);clearFocus();render()}
query.oncompositionstart=()=>{composing=true;clearTimeout(pending)}
query.oncompositionend=()=>{composing=false;filterCity()}
query.oninput=e=>{
 clearTimeout(pending)
 if(composing||e.isComposing)return
 if(!query.value)filterCity()
 else pending=setTimeout(filterCity,120)
}
for(const el of [district,topic,order])el.oninput=()=>{clearFocus();render()}
for(const id of ['courses','onlySaved'])by(id).onclick=()=>{clearFocus();by(id).setAttribute('aria-pressed',String(!pressed(id)));if(pressed('courses'))history.replaceState(null,'','#courses');render()}
by('resetCity').onclick=reset
by('toggleCityMap').onclick=e=>{
 const wrap=by('cityMapWrap');wrap.hidden=!wrap.hidden
 e.target.textContent=wrap.hidden?'지도 보기':'지도 접기'
 e.target.setAttribute('aria-expanded',String(!wrap.hidden));render()
}
board.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 const id=Number(b.dataset.save||b.dataset.send),p=places.find(x=>x.id===id)
 if(b.dataset.send){window.openOdiShare({title:p.name+' 혼잡도 | 어디갈래?',text:'현재 혼잡도와 시간대별 전망을 확인하세요.',url:'https://odigallae.com/seoul#poi'+id});return}
 if(saved.has(id))saved.delete(id);else saved.add(id)
 try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{by('progress').textContent='저장한 장소는 이 창에서만 유지돼요.'}
 if(pressed('onlySaved'))render()
 else{b.setAttribute('aria-pressed',String(saved.has(id)));b.textContent=saved.has(id)?'저장됨':'저장'}
}
async function refresh(){
 if(busy||document.hidden)return
 busy=true;failed=0;by('progress').textContent='서울시 관측 자료 업데이트 중…'
 const jobs=Array.from({length:9},(_,i)=>i)
 if(focused)jobs.unshift(...jobs.splice(Math.floor((focused-1)/16),1))
 await Promise.all([0,1,2].map(async()=>{
 while(jobs.length){
 try{
 const batch=jobs.shift()
 const r=await fetch('/api/crowds?batch='+batch+'&v=3',{signal:AbortSignal.timeout(36000)})
 if(!r.ok)throw Error()
 const data=await r.json()
 for(const p of places){
   if(((p.id-1)>>4)!==batch)continue
   const row=data[p.id]
   if(row?.id!==p.id){failed++;continue}
   if(row.retained)failed++
   if(row.stamp)cache[p.id]=row
   else delete cache[p.id]
 }
 }catch{failed++}
 }
 }))
 busy=false;render()
 by('retryCity').hidden=!failed
}
window.addEventListener('hashchange',follow)
by('retryCity').onclick=refresh
follow();refresh();setInterval(refresh,600000)
setInterval(()=>{if(!document.hidden&&places.some(p=>p.lvl<4&&Date.now()-cache[p.id]?.stamp>=4500000))render()},30000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
})()
