const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)], ico=n=>icons[n]||'', modal=$('#modal'),toast=$('#toast')
const currentHour=()=>Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',timeZone:'Asia/Seoul',hourCycle:'h23'}).format(new Date()))
const clock=()=>$('#clock').textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'})
all('[data-i]').forEach(i=>i.innerHTML=ico(i.dataset.i))
const newTrips=walkData.map(([poi,[minutes,title,steps,tip]],i)=>{
 const [,name,gu,lat,lng,cat]=cityAreas.find(r=>r[0]===poi)
 const tags=['산책']
 if([1,3,4,6,10,15,32,40,54,59,64,67,78,93,94,121,127].includes(poi))tags.push('데이트')
 if([1,2,3,4,8,10,12,24,30,33,54,64,67,78,88,89,115,124].includes(poi))tags.push('문화')
 if([1,3,17,40,59,60,67,78,94,115].includes(poi))tags.push('쇼핑')
 if([4,15,40,46,59,64,76,78,121].includes(poi))tags.push('카페')
 if([2,6,24,33,54,88,93,94].includes(poi))tags.push('야경')
 return {id:1000+poi,poi,caption:walkCredits[i].caption,name,gu,lat,lng,cat,tags,minutes,title,steps,tip,station:steps[0],src:"/assets/walk-"+poi+".webp",live:false}
})
const allTrips=places.flatMap((p,i)=>[p,...newTrips.slice(i*3,i*3+3)])
const getTrip=id=>places[id]||newTrips.find(t=>t.id===id)
function walkDetail(p){
 recordCourse(p.id,"open")
 show(`<div class="cover"><img src="${p.src}" alt="${p.caption}">${savedButton(p,'round')}</div><div class="inside"><h2>${p.name}</h2><small>${p.gu} · 약 ${p.minutes}분 · ${p.live?levels[p.level]+' ('+p.time+' 기준)':'혼잡도 확인 중 또는 자료 없음'}</small><h3>${p.title}</h3>${steps(p)}<p>${p.tip}</p><a class="textlink" href="/walk-${p.poi}">코스 상세 페이지 →</a><details data-trend="${p.poi}" data-stamp="${p.stamp||0}" data-level="${p.level}"><summary>지난 12시간 혼잡도</summary><div></div></details><small>대기 시간을 제외한 추천 일정이에요. 방문 전 운영 여부를 확인하세요.</small><div class="buttons"><a class="secondary" href="/seoul#poi${p.poi}">혼잡도 상세</a><button class="primary" data-act="walkShare" data-id="${p.id}">코스 공유</button></div></div>`)
}
const mainPois=[105,68,101,66,91,7,9,73,95,83,116,120]
let collecting=false
function expireCrowds(){
 let changed=false
 for(const p of allTrips)if(p.live&&!(p.stamp<=Date.now()&&Date.now()-p.stamp<4500000)){
   Object.assign(p,{live:false,forecast:null,stamp:0});changed=true
 }
 if(changed)render()
}
async function loadCrowds(){
 if(!window.SEOUL_API||document.hidden||collecting)return
 collecting=true
 try{
 const targets=guidePage?[places[Number(guidePage.dataset.place)]]:allTrips
 const groups=new Map()
 for(const p of targets){
   const id=p.poi||mainPois[p.id],batch=(id-1)>>4
   if(!groups.has(batch))groups.set(batch,[])
   groups.get(batch).push([p,id])
 }
 const jobs=[...groups]
 await Promise.all([0,1,2].map(async()=>{
 while(jobs.length){
   const [batch,items]=jobs.shift()
   try{
     const res=await fetch('/api/crowds?batch='+batch+'&v=3',{signal:AbortSignal.timeout(36000)})
     if(!res.ok)continue
     const data=await res.json(),now=Date.now()
     for(const [p,id] of items){
       const c=data[id]
       if(c?.id!==id)continue
       const live=!!(levels[c.level]&&c.stamp<=now&&now-c.stamp<4500000)
       Object.assign(p,{live,level:live?c.level:p.example,stamp:live?c.stamp:0,time:c.time,area:c.area,
         forecast:live?(c.forecast||[]).filter(f=>f[2]>now):null})
     }
     if(!guidePage&&jobs.length===groups.size-3)render()
   }catch{}
 }
 }))
 }finally{collecting=false;expireCrowds();render()}
}
let saved=[],tab='home',filter='전체',settings=[1,0,0,2,0],timer,seen=[],map,marks,rain=false
try{saved=JSON.parse(localStorage.getItem('odi-places')||'[]').filter(id=>getTrip(id))}catch{saved=[]}
function say(s){clearTimeout(timer);(modal.open?modal:document.body).append(toast);toast.textContent=s;toast.className='show';timer=setTimeout(()=>toast.className='',2100)}
function save(id){
 const remove=saved.includes(id)
 if(!remove)recordCourse(id,"save")
 saved=remove?saved.filter(i=>i!==id):[id,...saved]
 let ok=true
 try{localStorage.setItem('odi-places',JSON.stringify(saved))}catch{ok=false}
 all('[data-act=save]').filter(b=>+b.dataset.id===id).forEach(b=>{b.classList.toggle('saved',!remove);b.setAttribute('aria-pressed',String(!remove));b.setAttribute('aria-label',getTrip(id).name+(remove?' 저장':' 저장 취소'))})
 $('#count').textContent=saved.length||''
 if(tab==='saved')render();else lastRail=null
 say(!ok?'이 창에서만 변경돼요.':remove?'저장함에서 삭제했어요.':'저장함에 담았어요.')
}
function savedButton(p,cls='save'){const on=saved.includes(p.id);return `<button class="${cls} ${on?'saved':''}" data-act="save" data-id="${p.id}" aria-pressed="${on}" aria-label="${p.name} ${on?'저장 취소':'저장'}">${ico('Bookmark')}</button>`}
const badge=p=>p.live?`<span class="badge l${p.level}">${levels[p.level]}</span>`:'<span class="badge unknown">관측 대기</span>'
function courseCard(p,km=null){
 const tag=p.poi?'button':'a'
 const target=p.poi?'data-act="walk" data-id="'+p.id+'"':'href="/'+visits[p.id][0]+'"'
 const mins=p.minutes||visits[p.id][1],name=(p.poi===1?'코엑스·봉은사':p.name).replace(' 관광특구','').replace('광장(전통)시장','광장시장')
 const distance=km===null?'':`<b>${km<1?Math.round(km*1000)+'m':km.toFixed(1)+'km'}</b> · `
 return `<article class="card"><${tag} class="openCard" ${target}><span class="picture"><img src="${p.src}" loading="lazy" decoding="async" alt="${p.caption||''}">${badge(p)}</span><span class="cardTitle">${name}</span><span class="loc">${distance}${p.gu} · ${mins}분</span><span class="tags">${p.title||visits[p.id][2]}</span></${tag}>${savedButton(p)}</article>`
}
const featureSlides=[
 [3,'북촌, 기와지붕 너머<br>오래된 도서관','52%'],
 [1,'성수의 붉은 벽돌길,<br>커피 한 잔의 여유','56%'],
 [8,'불이 켜지는 저녁,<br>반포대교 아래서','53%'],
 [2,'서울숲 나무 사이로<br>거울연못까지','56%']
]
let slide=0
function turn(delta){
 slide=(slide+delta+featureSlides.length)%featureSlides.length
 const [id,title,focus]=featureSlides[slide],p=places[id]
 $('#spotImage').src=p.src
 $('#spotImage').style.objectPosition='50% '+focus
 $('#spot').href='/'+visits[id][0]
 $('#spotTitle').innerHTML=title
 $('#spotMeta').textContent=p.gu+'　·　도보 '+visits[id][1]+'분'
 $('#spotPage').textContent='0'+(slide+1)+' / 0'+featureSlides.length
}
$('#spotPrev').onclick=()=>turn(-1)
$('#spotNext').onclick=()=>turn(1)
let startPoint
$('#spot').addEventListener('touchstart',e=>{startPoint=e.touches[0]},{passive:true})
$('#spot').addEventListener('touchend',e=>{
 const end=e.changedTouches[0]
 if(!startPoint||!end)return
 const dx=end.clientX-startPoint.clientX
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(end.clientY-startPoint.clientY)*1.6){if(e.cancelable)e.preventDefault();turn(dx<0?1:-1)}
 startPoint=null
})
let lastRail=null,feed='today',temps=null,distances=null,locStatus='',locating=false,geoRequest=0
const rail=$('#rail')
function travelDistance(a,b,p){
 const rad=Math.PI/180
 const h=Math.sin((p.lat-a)*rad/2)**2+Math.cos(a*rad)*Math.cos(p.lat*rad)*Math.sin((p.lng-b)*rad/2)**2
 return 12742*Math.asin(Math.min(1,Math.sqrt(h)))
}
function findMe(){
 if(!navigator.geolocation){locStatus='현재 브라우저에서는 위치를 사용할 수 없어요.';recommend();return}
 const request=++geoRequest
 locating=true;locStatus='현재 위치를 확인하고 있어요.';recommend()
 navigator.geolocation.getCurrentPosition(({coords})=>{
 if(request!==geoRequest)return
 distances=new Map(allTrips.map(p=>[p.id,travelDistance(coords.latitude,coords.longitude,p)]))
 locStatus='';locating=false;rail.scrollLeft=0;recommend()
 },e=>{
 if(request!==geoRequest)return
 locating=false;locStatus=e.code===1?'위치 권한이 꺼져 있어요. 브라우저에서 권한을 허용하고 다시 시도해 주세요.':'위치를 확인하지 못했어요. 다시 시도해 주세요.'
 recommend()
 },{timeout:10000,maximumAge:60000})
}
function railControls(){
 const last=rail.scrollWidth-rail.clientWidth
 $('.railNav').hidden=last<2
 $('#railPrev').disabled=rail.scrollLeft<2
 $('#railNext').disabled=rail.scrollLeft>=last-2
}
rail.onscroll=railControls
window.addEventListener('resize',railControls)
for(const [sel,sign] of [['#railPrev',-1],['#railNext',1]])$(sel).onclick=()=>{
 const step=rail.children[1]?.offsetLeft-rail.children[0]?.offsetLeft
 if(step)rail.scrollBy({left:sign*step*Math.max(1,Math.floor((rail.clientWidth+24)/step)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
function recommend(){
 if(guidePage||tab!=='home')return
 const hour=currentHour(),inside=rain||temps!==null&&(temps<=3||temps>=30)
 let rows=[],text='',empty=''
 const near=feed==='near',km=Number($('#km').value)
 for(const b of all('[data-feed]'))b.setAttribute('aria-pressed',String(b.dataset.feed===feed))
 $('#radius').hidden=!near
 $('#forget').hidden=!distances&&!locating
 $('#locate').disabled=locating
 if(near){
 if(distances)rows=allTrips.filter(p=>!km||distances.get(p.id)<=km).sort((a,b)=>distances.get(a.id)-distances.get(b.id))
 text=locStatus||(distances?'가까운 코스 '+rows.length+'곳 · 권역 중심까지 직선거리':'위치를 허용하면 가까운 순서대로 보여드려요. 좌표는 저장하지 않아요.')
 if(distances&&!rows.length)empty='반경 안에 코스가 없어요. 거리를 더 넓혀 보세요.'
 }else if(feed==='calm'){
 rows=allTrips.filter(p=>p.live&&p.level===0)
 text='서울시 관측 기준 ‘여유’인 코스 '+rows.length+'곳'
 if(!rows.length)empty=allTrips.some(p=>p.live)?'확인된 코스 중 지금 여유로운 곳이 없어요.':'현재 확인할 수 있는 관측 자료가 없어요.'
 }else{
 const night=hour>=17||hour<6
 const ids=inside?[1001,1,1064,1017,1004,9,1010,1003]:night?[8,9,5,4,1006,11,0,1033]:[2,1008,7,1094,0,1054,11,1127]
 rows=ids.map(getTrip)
 text=inside?(rain?'비나 눈을 피해':temps<=3?'추위를 피해':'더위를 피해')+' 실내에서 쉬어 가는 코스':night?'해가 진 뒤, 야경과 골목길을 따라':'낮에 걷기 좋은 숲길과 물가 산책'
 if(temps===null)text=night?'저녁에 걷기 좋은 야경 명소':'숲길부터 한강까지, 산책 코스 여덟 곳'
 }
 $('#reason').textContent=text
 const content=rows.map(p=>courseCard(p,near?distances.get(p.id):null)).join('')||(empty?'<p class="noFeed">'+empty+'</p>':'')
 if(lastRail!==content){rail.innerHTML=content;lastRail=content}
 railControls()
}
for(const b of all('[data-feed]'))b.onclick=()=>{feed=b.dataset.feed;rail.scrollLeft=0;recommend()}
$('#km').onchange=()=>{rail.scrollLeft=0;recommend()}
$('#locate').onclick=findMe
$('#forget').onclick=()=>{geoRequest++;locating=false;distances=null;locStatus='';recommend()}
const guidePage = document.querySelector('.visit')
function render(){
 if(guidePage){
   const p=places[Number(guidePage.dataset.place)]
   $('#count').textContent=saved.length||''
   $('#visit-cover').innerHTML=cover(p)
   $('#visit-live').innerHTML=contextCrowd(p)+(p.forecast?.length?'<h3>시간대별 예상 혼잡도</h3><div class="forecast">'+p.forecast.map(f=>'<span>'+f[0]+'시 · '+levels[f[1]]+'</span>').join('')+'</div>':'')
   const historyBox=$('.visit [data-trend]')
   historyBox.dataset.stamp=p.live?p.stamp:0
   historyBox.dataset.level=p.level
   if(historyBox.open)historyBox.dispatchEvent(new Event('trend-refresh',{bubbles:true}))
   $('#visit-steps').innerHTML=steps(p)
   $('#visit-share').innerHTML=shareBtn(p,'place')+`<button data-act="send-place">${ico('Share2')}공유하기</button>`
   return
 }
 $('#hero').hidden=tab!=='home'
 $('#title').innerHTML=tab==='home'?'서울 코스 전체 <small>48</small>':tab==='map'?'서울 지도':'저장함'
 $('#mapBox').hidden=tab!=='map'
 $('#count').textContent=saved.length||''
 $('#source').textContent='실측 '+(tab==='saved'?saved.map(getTrip):allTrips).filter(p=>p.live).length+'곳 · 안내'
 all('[data-tab]').forEach(el=>{
   el.classList.toggle('active',el.dataset.tab===tab)
   if(el.dataset.tab===tab)el.setAttribute('aria-current','page')
   else el.removeAttribute('aria-current')
 })
 if($('#filters').dataset.chosen!==filter){
 $('#filters').dataset.chosen=filter
 $('#filters').innerHTML=Object.entries(cats).map(([name,key])=>`<button class="${name===filter?'on':''}" aria-pressed="${name===filter}" data-act="category" data-name="${name}">${ico(key)}${name}</button>`).join('')
 }
 const list=(tab==='saved'?saved.map(getTrip):allTrips).filter(p=>filter==='전체'||p.tags.includes(filter)).filter(p=>tab!=='map'||[p.name,p.gu,...p.steps,p.station,p.poi===1?'코엑스':p.id===9?'DDP':''].join('').replace(/\s/g,'').toLowerCase().includes($('#mapQuery').value.replace(/\s/g,'').toLowerCase()))
 switch($('#sort').value){
 case 'quiet':list.sort((a,b)=>(a.live?a.level:4)-(b.live?b.level:4));break
 case 'busy':list.sort((a,b)=>(b.live?b.level:-1)-(a.live?a.level:-1));break
 case 'name':list.sort((a,b)=>a.name.localeCompare(b.name,'ko'));break
 }
 $('.directory').classList.toggle('mapMode',tab==='map')
 recommend()
 $('#resultCount').textContent=filter!=='전체'&&tab!=='map'?filter+' · '+list.length+'곳':''
 const cards=tab==='map'?[]:list.map(p=>courseCard(p))
 $('#next-list').innerHTML=cards.slice(8).join('')
 $('#list').innerHTML=cards.slice(0,8).join('')||(tab==='map'?'':`<div class="empty">${ico('Bookmark')}<h3>${filter!=='전체'?'이 분류에 맞는 코스가 없어요':'아직 저장한 장소가 없어요'}</h3><p>마음에 드는 장소의 북마크를 눌러 보세요.</p><a class="primary" href="#">장소 둘러보기</a></div>`)
 window.dispatchEvent(new Event('directory-render'))
 if(tab==='map'){
 $('#legend-items').innerHTML=levels.map((n,i)=>'<span class="l'+i+'"><b class="dot"></b>'+n+'</span>').join('')
 mapPanel(list);drawMap(list)
 }
}
let mapSignature='',activePlace=null
function pinGroups(list,point){
 const groups=[]
 list.forEach((p,i)=>{
 const {x,y}=point(p)
 const hit=groups.find(g=>Math.abs(g.x-x)<40&&Math.abs(g.y-y)<40)
 if(hit)hit.items.push(p)
 else groups.push({x,y,items:[p],i})
 })
 return groups
}
function pinButton({items,i},zoom){
 const p=items[0],multi=items.length>1,b=document.createElement('button')
 b.className='coursePin '+(multi?'cluster':p.live?'l'+p.level:'unknown')
 b.textContent=multi?items.length+'곳':i+1
 b.title=multi?items.length+'개 코스 확대':p.name
 b.setAttribute('aria-label',b.title)
 b.onclick=e=>{e.stopPropagation();if(multi)zoom(items);else selectPlace(p)}
 return b
}
function selectPlace(p){
 activePlace=p
 const current=$('#mapResults .current')
 current?.classList.remove('current')
 const selectedRow=$('#mapResults [data-locate="'+p.id+'"]')
 selectedRow?.classList.add('current')
 if(selectedRow){
 const panel=$('#mapResults'),rect=selectedRow.getBoundingClientRect(),frame=panel.getBoundingClientRect()
 if(rect.top<frame.top||rect.bottom>frame.bottom)panel.scrollTop+=rect.top-frame.top
 }
 const box=$('#mapPreview')
 box.hidden=false
 box.innerHTML=`<img src="${p.src}" alt=""><div><small>${p.gu} · ${p.minutes||visits[p.id][1]}분 · ${p.live?levels[p.level]:'관측 대기'}</small><strong>${p.name}</strong><button data-act="${p.poi?'walk':'detail'}" data-id="${p.id}">코스 자세히 보기 →</button></div><button aria-label="미리보기 닫기" class="hidePreview">${ico('X')}</button>`
 box.querySelector('.hidePreview').onclick=()=>{activePlace=null;box.hidden=true;selectedRow?.classList.remove("current")}
}
function mapPanel(list){
 const panel=$('#mapResults')
 panel.innerHTML=list.map((p,i)=>`<button class="mapRow" data-locate="${p.id}"><img src="${p.src}" loading="lazy" alt=""><span><strong>${i+1}. ${p.name}</strong><small>${p.gu} · ${p.minutes||visits[p.id][1]}분</small></span><em class="${p.live?'l'+p.level:'unknown'}">${p.live?levels[p.level]:'대기'}</em></button>`).join('')||'<p>조건에 맞는 코스가 없어요.</p>'
 $('#mapTotal').textContent=list.length+'곳'
 panel.onclick=e=>{
 const row=e.target.closest('[data-locate]');if(!row)return
 const p=getTrip(+row.dataset.locate)
 selectPlace(p)
 if(kakaoMap&&!$('#kakao-canvas').hidden){kakaoMap.setLevel(3);kakaoMap.setCenter(new kakao.maps.LatLng(p.lat,p.lng))}
 else if(map)map.setView([p.lat,p.lng],16,{animate:false})
 }
 if(activePlace&&list.includes(activePlace))selectPlace(activePlace)
 else {activePlace=null;$('#mapPreview').hidden=true}
}
function leafletPins(){
 marks.clearLayers()
 const groups=pinGroups(mapList,p=>map.latLngToContainerPoint([p.lat,p.lng]))
 groups.forEach(g=>{
 const p=g.items[0],btn=pinButton(g,items=>map.fitBounds(items.map(t=>[t.lat,t.lng]),{padding:[48,48],maxZoom:18,animate:false}))
 L.marker([p.lat,p.lng],{keyboard:false,icon:L.divIcon({className:'courseAnchor',html:btn,iconSize:[34,34]})}).addTo(marks)
 })
}

const pinHelp='숫자가 있는 남색 원은 묶인 코스 수예요. 색상 핀은 목록 번호예요. 위치는 권역 기준입니다.'
$('#mapQuery').oninput=()=>{$('#mapResults').scrollTop=0;render()}
function leafletMap(list,refit){
 const mobile=innerWidth<970
 if(!map){
 map=L.map('map',{scrollWheelZoom:false,minZoom:10,maxZoom:18,attributionControl:true}).setView([37.55,127],12)
 map.attributionControl.setPrefix(false)
 const river=[[37.58,126.84],[37.565,126.89],[37.54,126.92],[37.525,126.949],[37.505,126.982],[37.518,127.015],[37.537,127.041],[37.524,127.072],[37.519,127.104],[37.54,127.125],[37.558,127.14]]
 const water=L.polyline(river,{color:'#336fa6',weight:17,interactive:false,pane:'tilePane'}).addTo(map)
 let tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',maxZoom:18})
 tiles.on('tileerror',()=>{$('#mapNote').textContent='배경 지도를 불러오지 못해 장소 위치만 표시해요. 핀을 누르면 자세히 볼 수 있어요.'})
 tiles.once('tileload',()=>water.remove());tiles.addTo(map);marks=L.layerGroup().addTo(map)
 }
 map.on('zoomend',leafletPins)
 map.invalidateSize()
 if(refit&&list.length)map.fitBounds(list.map(p=>[p.lat,p.lng]),{padding:[38,48],maxZoom:15,animate:false})
 leafletPins()
 $('#mapNote').textContent=pinHelp
}
function show(html){
 document.body.append(toast);toast.className=''
 modal.innerHTML=`<button class="close" data-act="close" aria-label="닫기">${ico("X")}</button>`+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}})
modal.addEventListener('close',()=>{document.body.append(toast);toast.className=''})
const maps=q=>'https://map.kakao.com/link/search/'+encodeURIComponent(q)
const link=(q,t)=>`<a target="_blank" rel="noopener noreferrer" href="${maps(q)}">${t}</a>`
function steps(p){return p.steps.map((s,i)=>`<a class="step" href="${maps(s)}" target="_blank" rel="noopener noreferrer"><b>${i+1}</b>${s}${ico('MapPin')}</a>`).join('')}
const cover=p=>`<div class="cover"><img src="${p.src}" alt="">${badge(p)}${savedButton(p,'round')}</div>`
const shareBtn=(p,type)=>`<button data-act="share" data-id="${p.id}" data-type="${type}">${ico('Copy')} ${type==='trip'?'코스':'장소'} 복사</button>`
function detail(p){location.assign('/'+visits[p.id][0])}
let duration=0
function picker(){
 show(`<div class="inside"><h2>${ico('Dices')}맞춤 코스 뽑기</h2><div class="group"><h3>산책 시간은 얼마나 있나요?</h3><div class="choices">${[0,45,60,90].map(n=>`<button class="option ${duration===n?'on':''}" data-act="duration" data-id="${n}" aria-pressed="${duration===n}">${n?n+'분 이내':'상관없음'}</button>`).join('')}</div></div>${conditions.map(([q,labels,keys],i)=>`<div class="group"><h3>${q}</h3><div class="choices">${labels.map((a,j)=>`<button data-act="choose" data-group="${i}" data-id="${j}" class="option ${settings[i]===j?'on':''}" aria-pressed="${settings[i]===j}">${ico(keys[j])}${a}</button>`).join('')}</div></div>`).join('')}<button class="primary" data-act="roll">${ico('Dice5')}코스 뽑기</button><small>교통비를 제외한 예산이에요. 혼잡도는 서울시 관측값만 반영해요.</small></div>`)
}
const selected=()=>settings.map((v,i)=>conditions[i][1][v])
function roll(){
 const [who,mood,time,budget,transport]=selected(),h=currentHour(),when=time==='지금'?(h<6||h>=17?'저녁':h<12?'오전':'오후'):time
 let options=places.filter(p=>!(p.id===3&&(when==='저녁'||(time==='지금'&&(h<10||h>=16)))))
 if(duration)options=options.filter(p=>visits[p.id][1]<=duration)
 if(options.every(p=>seen.includes(p.id)))seen=[]
 const ranked=options.filter(p=>!seen.includes(p.id)).map(p=>{
 let score= Math.random()*3+(p.who.includes(who)?3:0)+(p.when===when?4:0)
 if(when==='저녁'&&p.tags.includes('야경'))score+=2
 if(p.live&&mood==='한적한')score+=4*(3-p.level)
 if(p.live&&mood==='활기찬')score+=4*p.level
 if(mood==='감성적인'&&(p.tags.includes('데이트')||p.tags.includes('카페')))score+=4
 if(transport==='자동차'&&[0,2,8,9,11].includes(p.id))score+=3
 if(transport==='도보'&&p.tags.includes('산책'))score+=2
 if(!settings[3]&&p.tags.includes('산책'))score+=3
 if(settings[3]&&p.tags.includes('카페'))score+=1
 if((rain||temps!==null&&(temps<=3||temps>=30))&&time==='지금'&&(p.tags.includes('카페')||p.id===9))score+=4
 return {p,score}
 }).sort((a,b)=>b.score-a.score)
 const p=ranked[0].p;seen.push(p.id);trip(p)
}
const allowance=['무료 산책 · 간식은 미리 준비해요.','카페나 간식에 1만원 이내','식사 2만원과 카페 1만원 이내','식사 2만원, 카페 1만원과 쇼핑 2만원 이내']
function trip(p){
 const [who,mood,time,budget,transport]=selected()
 const access=[link(p.steps[0],'출발 지점까지 걷기'),link(p.steps[0],p.station+' 인근 출발 지점 확인'),link(p.steps[0]+' 주변 주차장','출발 지점 주변 주차장 찾기')][settings[4]]
 show(cover(p)+`<div class="inside"><h2>${p.name} 코스</h2><small>${[who,time,transport,'1인 '+budget].join(' · ')}${p.live?' · 서울시 '+p.time:' · 관측 대기'}</small><p>${p.desc}</p>${contextCrowd(p)}<h3>약 ${visits[p.id][1]}분 · ${visits[p.id][2]}</h3>${steps(p)}<p>${visits[p.id][3]}</p>
 <details><summary>비가 오면 · ${visits[p.id][4]}</summary><p>${visits[p.id][5]}</p>${link(visits[p.id][4],'실내 장소 확인')}</details>
 <small>${access} · 이후 도보 이동</small>
 <h3>예산 가이드</h3><p>${allowance[settings[3]]}</p>
 <small>${settings[3]?link(p.steps[1]+' 근처 '+(settings[3]===1?'카페':'맛집'),'주변 '+(settings[3]===1?'카페':'맛집')+' 찾기')+' · ':''}교통비와 유료 입장료는 별도예요.</small>
 <div class="buttons"><button class="secondary" data-act="pick">${ico('SlidersHorizontal')}조건 변경</button><button class="primary" data-act="roll">${ico('RefreshCw')}다시 뽑기</button></div>
 <div class="more">${shareBtn(p,'trip')}<button data-act="native" data-id="${p.id}">${ico('Share2')}공유하기</button></div></div>`)
}
function tripURL(p){return 'https://odigallae.com/'+visits[p.id][0]+'?course='+settings.join('')+(duration?'&duration='+duration:'')}
async function share(p,trip,native){
 const [who,mood,time,budget,transport]=selected()
 let text='[어디갈래?] '+p.name+'\n'+(trip?[who,time,transport,'1인 '+budget].join(' · ')+'\n'+p.steps.join(' → ')+'\n'+allowance[settings[3]]:p.desc)+'\n'+maps(p.steps[trip?0:1])
 try{
 text=(trip?tripURL(p):'https://odigallae.com/'+visits[p.id][0])+'\n'+text
 if(native&&navigator.share){await navigator.share({title:p.name,text});return}
 await navigator.clipboard.writeText(text);say(native?'코스를 복사했어요. 대화창에 붙여넣으세요.':'복사했어요. 대화창에 붙여넣으세요.')
 }catch(e){if(e.name!=='AbortError'){show('<div class="inside"><h2>내용 복사하기</h2><p>아래 내용을 복사해서 공유하세요.</p><textarea rows="8" readonly></textarea></div>');$('textarea').value=text;$('textarea').select()}}
}
function search(){
 show(`<div class="inside placeSearch"><h2>장소 검색</h2><label class="searchbar">${ico('Search')}<input type="search" aria-label="장소 검색" placeholder="장소, 자치구, 지하철역, 테마" maxlength="60" autocomplete="off"></label><div id="matches"><a class="match" href="/seoul">서울 121곳 혼잡도 전체 보기 →</a><div class="rows"></div><p role="status" hidden>검색 결과가 없어요. 다른 지역이나 테마를 입력해 보세요.</p></div></div>`)
 const input=modal.querySelector('input'), box=$('#matches'), rows=box.querySelector('.rows'), empty=box.querySelector('p')
 const normalize=s=>s.replace(/[\s()·]/g,'').toLowerCase()
 const trips=allTrips.map(p=>normalize([p.name,p.gu,p.station,...p.tags,...p.steps,p.id===9?'DDP':p.poi===1?'코엑스':''].join('')))
 const areas=cityAreas.filter(([id])=>!mainPois.includes(id)&&!newTrips.some(t=>t.poi===id))
 const keys=trips.concat(areas.map(([,name,gu,,,cat])=>normalize(name+gu+cat)))
 rows.innerHTML=allTrips.map(p=>p.poi?`<button class="match" data-act="walk" data-id="${p.id}"><img loading="lazy" src="${p.src}" alt=""><span>${p.name}<small>${p.title} · ${p.minutes}분</small></span>${ico("ChevronRight")}</button>`:`<button class="match" data-act="detail" data-id="${p.id}"><img src="${p.src}" alt=""><span>${p.name}<small>${p.gu} · ${p.station}</small></span>${ico('ChevronRight')}</button>`).join('')+
 areas.map(([id,name,gu])=>`<a href="/seoul#poi${id}" class="match"><span>${name}<small>${gu} · 실시간 혼잡도</small></span>${ico('ChevronRight')}</a>`).join('')
 const items=[...rows.children]
 let pending, last, first, composing=false
 function update(){
   clearTimeout(pending)
   const q=normalize(input.value)
   if(q===last||!input.isConnected)return
   const visible=keys.map((key,i)=>q?key.includes(q):i<trips.length)
   const index=visible.indexOf(true)
   if(composing&&index<0)return
   last=q
   first=items[index]
   items.forEach((item,i)=>{if(item.hidden===visible[i])item.hidden=!visible[i]})
   empty.hidden=!!first
   box.scrollTop=0
 }
 function schedule(){
   clearTimeout(pending)
   if(!input.value)update()
   else pending=setTimeout(update,composing?180:100)
 }
 input.oncompositionstart=()=>{composing=true;clearTimeout(pending)}
 input.oncompositionend=()=>{composing=false;schedule()}
 input.oninput=schedule
 input.onkeydown=e=>{
   if(e.key==='Enter'&&!composing&&!e.isComposing&&e.keyCode!==229){
     e.preventDefault()
     update()
     first?.click()
   }
 }
 update()
 input.focus({preventScroll:true})
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 const id=Number(b.dataset.id),p=places[id]
 switch(b.dataset.act){
 case 'walk':walkDetail(getTrip(id));break
 case 'walkShare':{const t=getTrip(id);modal.close();window.openOdiShare({title:t.name+' · '+t.minutes+'분 코스',text:t.steps.join(' → '),url:'https://odigallae.com/walk-'+t.poi});break}
 case 'category':filter=b.dataset.name;render();break
 case 'save':save(id);break
 case 'detail':detail(p);break
 case 'fixed':duration=0;settings=[1,0,['지금','오전','오후','저녁'].indexOf(p.when),0,0];seen=[p.id];trip(p);break
 case 'share':share(p,b.dataset.type==='trip',false);break
 case 'send-place':window.openOdiShare();break
 case 'native':window.openOdiShare({title:p.name+' 코스 | 어디갈래?',text:selected().join(' · ')+' · '+p.steps.join(' → '),url:tripURL(p)});break
 case 'info':info();break
 case 'crowd':crowdGuide();break
 case 'credits':photoSources();break
 case 'settings':mapSettings();break
 case 'connect':changeKey(false);break
 case 'resetKey':changeKey(true);break
 case 'resetMap':activePlace=null;filter='전체';$('#mapQuery').value='';$('#mapResults').scrollTop=0;mapSignature='';render();break
 case 'pick':picker();break
 case 'duration':duration=id;seen=[];for(const x of b.parentNode.children){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))}break
 case 'choose':settings[+b.dataset.group]=id;seen=[];[...b.parentElement.children].forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))});break
 case 'roll':roll();break
 case 'search':search();break
 case 'close':modal.close()
 }
})
function route(){
 mapSignature='';activePlace=null;modal.close();tab=['#map','#saved'].includes(location.hash)?location.hash.slice(1):'home'
 filter='전체';$('#mapQuery').value='';$('#filters').scrollLeft=0;$('#sort').value='rec';render();window.scrollTo(0,0)
 if(!guidePage && ["#pick","#search"].includes(location.hash)){const action=location.hash;history.replaceState(null,"",location.pathname);action==="#pick"?picker():search()}
}
async function weather(){
 const el=$('#weather')
 try{
 const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m,weather_code&timezone=Asia%2FSeoul',{signal:AbortSignal.timeout(7500)})
 const {current:c}=await r.json()
 if(!Number.isFinite(c.temperature_2m)||Math.abs(Date.now()-Date.parse(c.time+':00+09:00'))>5400000)throw Error()
 temps=c.temperature_2m;const code=c.weather_code;rain=code>=50
 const symbol=code>=95?'CloudLightning':code>=71&&code<=77||code>=85?'Snowflake':rain?'CloudRain':code>=3?'Cloud':currentHour()>=18||currentHour()<6?'CloudMoon':code?'CloudSun':'Sun'
 el.innerHTML=ico(symbol)+Math.round(c.temperature_2m)+'°C';el.title='서울 기온 · '+c.time.slice(11)+' 기준';$('.wline').hidden=false
 }catch{el.innerHTML='';$('.wline').hidden=true;temps=null;rain=false}
 recommend()
}
window.addEventListener('hashchange',route);$('#sort').onchange=render
function restoreTrip(){
 const code=new URLSearchParams(location.search).get('course')
 if(!guidePage|| !/^\d{5}$/.test(code))return
 const values=Array.from(code,Number)
 if(values.some((n,i)=>n>=conditions[i][1].length))return
 const limit=Number(new URLSearchParams(location.search).get("duration"))
 duration=[45,60,90].includes(limit)?limit:0
 settings=values
 const p=places[+guidePage.dataset.place]
 seen=[p.id];trip(p)
 history.replaceState(null,'',location.pathname)
}
clock();setInterval(clock,10000);route();restoreTrip();weather();setInterval(weather,900000);loadCrowds();setInterval(loadCrowds,600000)

setInterval(expireCrowds,30000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){expireCrowds();loadCrowds()}})
if(guidePage)recordCourse(+guidePage.dataset.place,'open')
else {refreshPopular();setInterval(refreshPopular,60000);window.addEventListener('hashchange',refreshPopular)}

async function coursePoll(id,body){
 const response=await fetch('/api/votes'+(id?'?id='+encodeURIComponent(id):''),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 if(!response.ok)throw Error(response.status===404?'만료되었거나 없는 투표예요.':'요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.')
 return response.json()
}
function composeVote(){
 const entries=allTrips.slice().sort((a,b)=>Number(saved.includes(b.id))-Number(saved.includes(a.id)))
 show(`<div class="inside ballot"><h2>친구와 어디 갈까요?</h2><p>후보를 3~5곳 골라주세요. 링크로 7일 동안 투표할 수 있어요.</p><input type="search" placeholder="장소, 역, 자치구 검색" aria-label="후보 검색"><div class="candidates">${entries.map(p=>`<label><input type="checkbox" value="${p.id}"><img loading="lazy" src="${p.src}" alt=""><span>${p.name}<small>${p.gu} · ${p.minutes||visits[p.id][1]}분 ${saved.includes(p.id)?'· 저장함':''}</small></span></label>`).join('')}</div><small role="status"></small><button class="primary" disabled>투표 만들기</button></div>`)
 const root=modal.querySelector('.ballot'),boxes=[...root.querySelectorAll('label input')],submit=root.querySelector('.primary'),note=root.querySelector('[role=status]')
 const picked=()=>boxes.filter(b=>b.checked).map(b=>+b.value)
 root.querySelector('input').oninput=e=>{
 const q=e.target.value.replace(/\s/g,'').toLowerCase()
 for(const b of boxes){const p=getTrip(+b.value);b.parentNode.hidden=![p.name,p.gu,p.station,...p.steps].join('').replace(/\s/g,'').toLowerCase().includes(q)}
 }
 root.onchange=()=>{
 const selected=picked()
 for(const b of boxes)b.disabled=selected.length>=5&&!b.checked
 submit.disabled=selected.length<3
 note.textContent=selected.length+' / 5　'+selected.map(id=>getTrip(id).name).join(', ')
 }
 root.onchange()
 submit.onclick=async()=>{
 submit.disabled=true
 try{
 const {id}=await coursePoll('',{kind:'course',options:picked()})
 if(root.isConnected&&modal.open){history.replaceState(null,'','/#vote='+id);await openVote(id)}
 }catch(err){note.textContent=err.message;submit.disabled=false}
 }
}
async function openVote(id,body){
 const key='vote-'+id
 if(!body)show('<div class="inside ballot"><h2>친구와 투표</h2><p>결과를 불러오고 있어요.</p></div>')
 const prev=modal.querySelector('.ballot')
 if(!prev)return
 prev.querySelectorAll('button').forEach(b=>b.disabled=true)
 try{
 const data=await coursePoll(id,body)
 if(!modal.open||!prev.isConnected)return
 const items=data.options.map(n=>typeof n==='number'&&getTrip(n))
 if(!items.every(Boolean))throw Error('코스 투표 링크를 확인해 주세요.')
 if(body)localStorage.setItem(key,JSON.stringify(body))
 const choice=JSON.parse(localStorage.getItem(key)||'{}').choice
 const total=data.counts.reduce((s,n)=>s+n,0)
 show(`<div class="inside ballot"><h2>친구와 어디 갈까요?</h2><p>${total}표 · ${new Date(data.expires).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})} 마감</p>${items.map((p,i)=>`<button class="candidate" aria-pressed="${choice===i}" data-option="${i}" style="--ratio:${100*data.counts[i]/(total||1)}%"><img src="${p.src}" alt=""><span>${choice===i?'✓ ':''}${p.name}<small>${p.steps.join(' → ')}</small></span><b>${data.counts[i]}표</b></button>`).join('')}<small>링크를 가진 누구나 참여할 수 있어요. 같은 브라우저에서 다시 선택하면 내 표가 바뀌어요.</small><div class="buttons"><button class="secondary">새로고침</button><button class="primary">투표 링크 공유</button></div></div>`)
 const root=modal.querySelector('.ballot')
 root.querySelector('.secondary').onclick=()=>openVote(id)
 root.querySelector('.primary').onclick=()=>window.openOdiShare({title:'어디갈래? 친구와 코스 투표',text:items.map(p=>p.name).join(' · '),url:'https://odigallae.com/#vote='+id})
 root.querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>{
 try{
 const record=JSON.parse(localStorage.getItem(key)||'{}')
 record.voter??=crypto.randomUUID()
 localStorage.setItem(key,JSON.stringify(record))
 openVote(id,{voter:record.voter,choice:+b.dataset.option})
 }catch{say('투표하려면 브라우저 저장소를 허용해 주세요.')}
 })
 }catch(err){if(prev.isConnected&&modal.open){prev.querySelectorAll('button').forEach(b=>b.disabled=false);prev.querySelector('p').textContent=err.message}}
}
function followVote(){
 if(!guidePage&&/^#vote=[a-f0-9-]{36}$/.test(location.hash))openVote(location.hash.slice(6))
}
$('#makeVote').onclick=composeVote
window.addEventListener('hashchange',followVote)
followVote()
