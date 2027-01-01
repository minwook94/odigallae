const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)], ico=n=>icons[n]||'', modal=$('#modal'),toast=$('#toast')
const flame='<svg viewBox="0 0 24 26" aria-hidden="true" shape-rendering="crispEdges"><path fill="#ff633e" d="M10 0h3v2h3v3h2v6h2V8h2v5h2v7h-2v3h-4v2H6v-2H3v-3H1v-8h2V8h2v4h2V7h3z"/><path fill="#ffac49" d="M11 6h2v3h2v6h3v-2h2v7h-2v3h-3v2H8v-2H6v-3H4v-5h3v2h2v-5h2z"/><path fill="#fff6a4" d="M12 15h2v4h2v4h-2v2h-4v-2H8v-4h2v-2h2z"/></svg>'
const currentHour=()=>Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',timeZone:'Asia/Seoul',hourCycle:'h23'}).format(new Date()))
const clock=()=>$('#clock').textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'})
all('[data-i]').forEach(i=>i.innerHTML=ico(i.dataset.i))
$('.sky').innerHTML=Array.from({length:24},(_,i)=>'<b style="left:'+((i*37+3)%99)+'%;top:'+((i*19+7)%39)+'%;width:'+(i%4*2+4)+'px;aspect-ratio:1;animation-delay:-'+(i%7*.49)+'s"></b>').join('')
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
function walkCard(p){
 return `<article class="card"><button class="openCard" data-act="walk" data-id="${p.id}"><span class="picture"><img src="${p.src}" loading="lazy" decoding="async" alt="${p.caption}">${p.live?badge(p):'<span class="badge">산책 코스</span>'}</span><span class="cardTitle">${p.name}</span>${loc(p)}<span class="tags">${p.title}</span><span class="duration">추천 ${p.minutes}분 · 코스 보기 →</span></button>${savedButton(p)}</article>`
}
function walkDetail(p){
 show(`<div class="cover"><img src="${p.src}" alt="${p.caption}"></div><div class="inside"><h2>${p.name}</h2><small>${p.gu} · 약 ${p.minutes}분 · ${p.live?levels[p.level]+' ('+p.time+' 기준)':'혼잡도 확인 중 또는 자료 없음'}</small><h3>${p.title}</h3>${steps(p)}<p>${p.tip}</p><small>대기 시간을 제외한 추천 일정이에요. 방문 전 운영 여부를 확인하세요.</small><div class="buttons"><a class="secondary" href="/seoul#poi${p.poi}">혼잡도 상세</a><button class="primary" data-act="walkShare" data-id="${p.id}">코스 공유</button></div></div>`)
}
async function moreLive(){
 if(guidePage||document.hidden)return
 const batches=[...new Set(newTrips.map(p=>(p.poi-1)>>4))]
 await Promise.all([1,2].map(async()=>{
 while(batches.length){
 const batch=batches.shift()
 try{
 const r=await fetch('/api/crowds?batch='+batch+'&v=3',{signal:AbortSignal.timeout(24000)})
 if(!r.ok)continue
 const data=await r.json()
 for(const p of newTrips){
 const row=data[p.poi]
 if(row&&levels[row.level]&&Date.now()-row.stamp<4500000)Object.assign(p,{live:true,time:row.time,level:row.level,stamp:row.stamp})
 }
 }catch{}
 }
 }))
 newTrips.forEach(p=>{if(Date.now()-p.stamp>=4500000)p.live=false})
 render()
}

let saved=[],tab='home',filter='전체',settings=[1,0,0,2,0],timer,seen=[],map,marks,rain=false
try{saved=JSON.parse(localStorage.getItem('odi-places')||'[]').filter(id=>getTrip(id))}catch{saved=[]}
function say(s){clearTimeout(timer);(modal.open?modal:document.body).append(toast);toast.textContent=s;toast.className='show';timer=setTimeout(()=>toast.className='',2100)}
function save(id){
 const remove=saved.includes(id)
 saved=remove?saved.filter(i=>i!==id):[id,...saved]
 let ok=true
 try{localStorage.setItem('odi-places',JSON.stringify(saved))}catch{ok=false}
 all('[data-act=save]').filter(b=>+b.dataset.id===id).forEach(b=>{b.classList.toggle('saved',!remove);b.setAttribute('aria-pressed',String(!remove));b.setAttribute('aria-label',getTrip(id).name+(remove?' 저장':' 저장 취소'))})
 $('#count').textContent=saved.length||''
 if(tab==='saved')render()
 say(!ok?'이 창에서만 변경돼요.':remove?'저장함에서 삭제했어요.':'저장함에 담았어요.')
}
function savedButton(p,cls='save'){const on=saved.includes(p.id);return `<button class="${cls} ${on?'saved':''}" data-act="save" data-id="${p.id}" aria-pressed="${on}" aria-label="${p.name} ${on?'저장 취소':'저장'}">${ico('Bookmark')}</button>`}
const badge=p=>`<span class="badge l${p.level}">${levels[p.level]}${p.live?'':' · 예시'}</span>`
const loc=p=>`<span class="loc">${ico("MapPin")}${p.gu} · ${p.station}</span>`
const card=(p,index)=>`<article class="card"><a href="/${visits[p.id][0]}" class="openCard"><span class="picture"><img src="${p.src}" alt="" loading="${p.id<4?'eager':'lazy'}">${badge(p)}</span><span class="cardTitle">${tab==='map'?'<small>'+(index+1)+'. </small>':''}${p.name}</span>${loc(p)}<span class="tags">${p.tags.map(t=>'#'+t).join(' ')}</span><span class="duration">${p.when} · 추천 ${visits[p.id][1]}분</span></a>${savedButton(p)}</article>`
const guidePage = document.querySelector('.visit')
function render(){
 if(guidePage){
   const p=places[Number(guidePage.dataset.place)]
   $('#count').textContent=saved.length||''
   $('#visit-cover').innerHTML=cover(p)
   $('#visit-live').innerHTML=contextCrowd(p)+(p.forecast?.length?'<h3>시간대별 예상 혼잡도</h3><div class="forecast">'+p.forecast.map(f=>'<span>'+f[0]+'시 · '+levels[f[1]]+'</span>').join('')+'</div>':'')
   $('#visit-steps').innerHTML=steps(p)
   $('#visit-share').innerHTML=shareBtn(p,'place')+`<button data-act="send-place">${ico('Share2')}공유하기</button>`
   return
 }
 $('#hero').hidden=tab!=='home'
 $('#title').innerHTML=tab==='home'?flame+'서울 추천 코스 48':tab==='map'?ico('Map')+'서울 지도':ico('Bookmark')+'저장함'
 $('#mapBox').hidden=tab!=='map'
 $('#count').textContent=saved.length||''
 $('#source').textContent='실측 '+(tab==='saved'?saved.map(getTrip):allTrips).filter(p=>p.live).length+'곳 · 안내'
 all('[data-tab]').forEach(el=>el.classList.toggle('active',el.dataset.tab===tab))
 $('#filters').innerHTML=Object.entries(cats).map(([name,key])=>`<button class="${name===filter?'on':''}" aria-pressed="${name===filter}" data-act="category" data-name="${name}">${ico(key)}${name}</button>`).join('')
 const list=(tab==='saved'?saved.map(getTrip):allTrips).filter(p=>filter==='전체'||p.tags.includes(filter)).filter(p=>tab!=='map'||[p.name,p.gu,...p.steps,p.station].join('').replace(/\s/g,'').toLowerCase().includes($('#mapQuery').value.replace(/\s/g,'').toLowerCase()))
 switch($('#sort').value){
 case 'quiet':list.sort((a,b)=>(a.live?a.level:4)-(b.live?b.level:4));break
 case 'busy':list.sort((a,b)=>(b.live?b.level:-1)-(a.live?a.level:-1));break
 case 'name':list.sort((a,b)=>a.name.localeCompare(b.name,'ko'));break
 }
 $('.directory').classList.toggle('mapMode',tab==='map')
 const cards=tab==='map'?[]:list.map((p,i)=>p.poi?walkCard(p):card(p,i))
 $('#next-list').innerHTML=cards.slice(6).join('')
 $('#list').innerHTML=cards.slice(0,6).join('')||`<div class="empty">${ico('Bookmark')}<h3>${saved.length?'이 분류에 저장한 곳이 없어요':'아직 저장한 장소가 없어요'}</h3><p>마음에 드는 장소의 북마크를 눌러 보세요.</p><a class="primary" href="#">장소 둘러보기</a></div>`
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
 const box=$('#mapPreview')
 box.hidden=false
 box.innerHTML=`<img src="${p.src}" alt=""><div><small>${p.gu} · ${p.minutes||visits[p.id][1]}분 · ${p.live?levels[p.level]:'관측 대기'}</small><strong>${p.name}</strong><button data-act="${p.poi?'walk':'detail'}" data-id="${p.id}">코스 자세히 보기 →</button></div><button aria-label="미리보기 닫기" class="hidePreview">${ico('X')}</button>`
 box.querySelector('.hidePreview').onclick=()=>{activePlace=null;box.hidden=true}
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
$('#mapQuery').oninput=()=>render()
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
 show(`<div class="inside"><h2>${ico('Dices')}맞춤 코스 뽑기</h2><div class="group"><h3>산책 시간은 얼마나 있나요?</h3><div class="choices">${[0,45,60,90].map(n=>`<button class="option ${duration===n?'on':''}" data-act="duration" data-id="${n}" aria-pressed="${duration===n}">${n?n+'분 이내':'상관없음'}</button>`).join('')}</div></div>${conditions.map(([q,labels,keys],i)=>`<div class="group"><h3>${q}</h3><div class="choices">${labels.map((a,j)=>`<button data-act="choose" data-group="${i}" data-id="${j}" class="option ${settings[i]===j?'on':''}" aria-pressed="${settings[i]===j}">${ico(keys[j])}${a}</button>`).join('')}</div></div>`).join('')}<button class="primary" data-act="roll">${ico('Dice5')}코스 뽑기</button><small>교통비를 제외한 예산이에요. 혼잡도는 예시가 포함될 수 있어요.</small></div>`)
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
 if(rain&&time==='지금'&&(p.tags.includes('카페')||p.id===9))score+=4
 return {p,score}
 }).sort((a,b)=>b.score-a.score)
 const p=ranked[0].p;seen.push(p.id);trip(p)
}
const allowance=['무료 산책 · 간식은 미리 준비해요.','카페나 간식에 1만원 이내','식사 2만원과 카페 1만원 이내','식사 2만원, 카페 1만원과 쇼핑 2만원 이내']
function trip(p){
 const [who,mood,time,budget,transport]=selected()
 const access=[link(p.steps[0],'출발 지점까지 걷기'),link(p.steps[0],p.station+' 인근 출발 지점 확인'),link(p.steps[0]+' 주변 주차장','출발 지점 주변 주차장 찾기')][settings[4]]
 show(cover(p)+`<div class="inside"><h2>${p.name} 코스</h2><small>${[who,time,transport,'1인 '+budget].join(' · ')}${p.live?' · 서울시 '+p.time:' · 혼잡도 예시'}</small><p>${p.desc}</p>${contextCrowd(p)}<h3>약 ${visits[p.id][1]}분 · ${visits[p.id][2]}</h3>${steps(p)}<p>${visits[p.id][3]}</p>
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
 show(`<div class="inside"><h2>장소 검색</h2><label class="searchbar">${ico('Search')}<input type="search" aria-label="장소 검색" placeholder="장소, 자치구, 지하철역, 테마" maxlength="60" autocomplete="off"></label><div id="matches"></div></div>`)
 const input=modal.querySelector('input');input.focus()
 input.oninput=()=>{
 const q=input.value.replace(/[\s()·]/g,'').toLowerCase()
 const found=allTrips.filter(p=>[p.name,p.gu,p.station,...p.tags,...p.steps,p.id===9?'DDP':''].join('').replace(/\s/g,'').toLowerCase().includes(q))
 const more=cityAreas.filter(([id,name,gu,,,cat])=>q&&!newTrips.some(t=>t.poi===id)&&(name+gu+cat).replace(/[\s()·]/g,'').toLowerCase().includes(q)).map(([id,name,gu])=>`<a href="/seoul#poi${id}" class="match"><span>${name}<small>${gu} · 실시간 혼잡도</small></span>${ico('ChevronRight')}</a>`).join('')
 $('#matches').innerHTML=found.map(p=>p.poi?`<button class="match" data-act="walk" data-id="${p.id}"><span>${p.name}<small>${p.title} · ${p.minutes}분</small></span>${ico("ChevronRight")}</button>`:`<button class="match" data-act="detail" data-id="${p.id}"><img src="${p.src}" alt=""><span>${p.name}<small>${p.gu} · ${p.station}</small></span>${ico('ChevronRight')}</button>`).join('')+more||'<p>검색 결과가 없어요. 다른 지역이나 테마를 입력해 보세요.</p>'
 $('#matches').insertAdjacentHTML('afterbegin','<a class="match" href="/seoul">서울 121곳 혼잡도 전체 보기 →</a>')
 };input.oninput()
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#matches button,#matches a[href*=poi]')?.click()}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 const id=Number(b.dataset.id),p=places[id]
 switch(b.dataset.act){
 case 'walk':walkDetail(getTrip(id));break
 case 'walkShare':{const t=getTrip(id);modal.close();window.openOdiShare({title:t.name+' · '+t.minutes+'분 코스',text:t.steps.join(' → '),url:'https://odigallae.com/seoul#poi'+t.poi});break}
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
 case 'resetMap':activePlace=null;filter='전체';$('#mapQuery').value='';mapSignature='';render();break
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
 filter='전체';$('#filters').scrollLeft=0;$('#sort').value='rec';render();window.scrollTo(0,0)
 if(!guidePage && ["#pick","#search"].includes(location.hash)){const action=location.hash;history.replaceState(null,"",location.pathname);action==="#pick"?picker():search()}
}
async function weather(){
 const el=$('#weather')
 try{
 const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m,weather_code&timezone=Asia%2FSeoul',{signal:AbortSignal.timeout(7500)})
 const {current:c}=await r.json()
 if(!Number.isFinite(c.temperature_2m)||Math.abs(Date.now()-Date.parse(c.time+':00+09:00'))>5400000)throw Error()
 const code=c.weather_code;rain=code>=50
 const symbol=code>=95?'CloudLightning':code>=71&&code<=77||code>=85?'Snowflake':rain?'CloudRain':code>=3?'Cloud':currentHour()>=18||currentHour()<6?'CloudMoon':code?'CloudSun':'Sun'
 el.innerHTML=ico(symbol)+Math.round(c.temperature_2m)+'°C';el.title='서울 기온 · '+c.time.slice(11)+' 기준';$('.wline').hidden=false
 }catch{el.innerHTML='';$('.wline').hidden=true;rain=false}
}
async function loadCrowds(){
 if(!window.SEOUL_API)return
 try{
 const res=await fetch('/api/crowds?v=2',{signal:AbortSignal.timeout(18000)})
 if(!res.ok)throw Error()
 const data=await res.json()
 places.forEach(p=>{
 const c=data[p.id];p.live=!!(c&&levels[c.level]);p.level=p.live?c.level:p.example
 p.time=c?.time;p.area=c?.area;p.forecast=c?.forecast
 })
 }catch{places.forEach(p=>{p.live=false;p.level=p.example;p.forecast=null})}
 render()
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

if(!guidePage){moreLive();setInterval(moreLive,600000)}
