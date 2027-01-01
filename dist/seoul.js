(()=>{
const by=id=>document.getElementById(id),board=by('board'),query=by('cityQuery'),district=by('district'),topic=by('topic'),order=by('order')
const palette=['#5af0ca','#95c8ff','#ffcf72','#ff929a','#c1c7d4'],words=['여유','보통','약간 붐빔','붐빔','관측 대기']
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
const walks=new Map([[1, [90, "책장 너머 사찰까지", ["삼성역", "별마당도서관", "봉은사"], "코엑스 안에서 책 한 권을 고른 뒤 북쪽 출입구로 나와 길을 건너세요. 봉은사에서는 법당 바깥길을 조용히 걸어요."]],
[2, [60, "성문에서 헌책방까지", ["동대문역", "흥인지문", "청계천 헌책방거리"], "성문 앞에서 옹성의 곡선을 보고 청계천 방향으로 내려가세요. 책을 구경하려면 다리 위 도로 쪽으로 걸어요."]],
[3, [60, "명동의 두 얼굴", ["명동역", "명동예술극장", "명동대성당"], "쇼핑 거리 한가운데서 극장 외관을 찾고 동쪽 언덕으로 올라가세요. 미사 중에는 성당 앞마당에서 쉬어 가세요."]],
[4, [75, "이태원 골목과 미술관", ["이태원역", "이태원 세계음식거리", "리움미술관"], "음식거리에서 간식을 고르고 한강진역 방향으로 걸어요. 마지막 오르막이 있어요. 전시를 보려면 예약과 관람 시간을 따로 잡으세요."]],
[6, [60, "물길 따라 종로 한 바퀴", ["종각역", "광통교", "세운교"], "광통교에서 물가로 내려가 동쪽으로 걸으세요. 세운교에서 올라오면 종로와 을지로 중 다음 행선지를 고르기 좋아요."]],
[8, [90, "궁궐의 연못 두 곳", ["광화문", "경회루", "향원정"], "근정전 뒤에서 서쪽으로 방향을 틀어 경회루를 보고 북쪽 연못까지 올라가세요. 입장 마감과 휴궁일을 먼저 확인하세요."]],
[10, [45, "종소리와 오래된 서점가", ["보신각", "영풍문고 종각종로본점", "청계천 광통교"], "종각 앞에서 만난 뒤 서점에서 서로에게 추천할 책을 골라 보세요. 남은 시간은 다리 근처에서 보내요."]],
[12, [75, "궁궐 밖 돌담길", ["안국역", "창덕궁 돈화문", "종묘 외대문"], "돈화문부터 국악로를 따라 남쪽으로 걷다가 종로에서 동쪽으로 꺾으세요. 궁궐 내부를 관람하지 않아도 이어지는 길이에요."]],
[15, [60, "캠퍼스 호숫가 산책", ["건대입구역", "건국대학교 일감호", "건국대학교 박물관"], "호수 가장자리에서 붉은 벽돌 건물을 찾아보세요. 교내 출입이 제한된 날에는 역 남쪽 상점가로 바꿔요."]],
[17, [60, "터미널 실내 쇼핑", ["고속터미널역", "고투몰", "파미에스테이션"], "지하상가에서 구경할 구역을 하나만 정하고 센트럴시티 표지판을 따라 돌아오세요. 일행과 만날 매장을 미리 정해요."]],
[24, [90, "성곽 따라 낙산으로", ["동대문역", "한양도성박물관", "낙산공원"], "성곽을 따라 북쪽으로 오르는 길이에요. 계단이 많으니 중간 전망 지점에서 한 번 쉬고 정상까지 갈지 결정하세요."]],
[30, [75, "삼각지에서 전쟁기념관으로", ["삼각지역", "전쟁기념관 평화의광장", "전쟁기념관 야외전시장"], "광장을 건너 야외 전시물부터 살펴보세요. 실내 전시까지 볼 날은 한 시간 이상 더 비워두세요."]],
[32, [90, "식물원 호숫가 한 바퀴", ["마곡나루역", "서울식물원 열린숲", "서울식물원 호수원"], "숲길을 따라 호수로 들어가 물가를 한 바퀴 돌아보세요. 온실은 별도 관람 일정으로 잡으면 여유로워요."]],
[33, [75, "서울역 위 공중 산책", ["문화역서울284", "서울로7017", "만리동광장"], "옛 역사 외관을 보고 서울로에 올라 서쪽으로 걸으세요. 선로가 보이는 곳에서 기차를 구경한 뒤 만리동에서 쉬어요."]],
[40, [60, "두 대학 사이 골목", ["신촌역 2호선", "신촌 명물거리", "이화여자대학교 정문"], "명물거리에서 간식을 사고 경의중앙선 신촌역 쪽으로 걸어 이대 정문으로 넘어가세요. 학교 밖 상점가에서 마무리해요."]],
[46, [60, "철길 옆 용산 산책", ["용산역", "용산역 앞 광장", "용리단길"], "역 앞에서 신용산역 쪽으로 건너가 북쪽 골목을 따라가세요. 식당이 붐비면 삼각지 방향으로 조금 더 걸어보세요."]],
[54, [75, "대학로에서 언덕 위까지", ["혜화역", "마로니에공원", "낙산공원"], "공원에서 공연 포스터를 보고 낙산길을 따라 올라요. 내려올 때는 왔던 길로 돌아오면 공연장 찾기가 편해요."]],
[59, [60, "가로수길에서 작은 골목으로", ["신사역", "신사동 가로수길", "도산공원"], "큰길에서 마음에 드는 가게를 두 곳만 고르고 동쪽으로 걸어요. 공원까지 가기 부담되면 세로수길에서 마쳐요."]],
[60, [60, "시장 간식과 물길", ["종로5가역", "광장시장", "청계천 배오개다리"], "시장 안에서 간식을 나눠 먹고 남쪽 청계천 방향으로 나가세요. 줄이 길면 산책부터 하고 돌아오세요."]],
[64, [60, "정동의 붉은 벽돌길", ["덕수궁 대한문", "정동제일교회", "서울시립미술관 서소문본관"], "돌담을 따라 걷다가 교회 외관을 보고 미술관 앞길로 돌아오세요. 전시를 관람할 경우 마감 시간을 확인해요."]],
[67, [75, "서촌 골목과 시장", ["경복궁역", "통인시장", "수성동계곡"], "시장에서 간식을 사고 옥인길을 따라 인왕산 쪽으로 올라가세요. 짧게 걷고 싶다면 시장부터 다시 역으로 돌아와요."]],
[72, [60, "빌딩 숲 사이 공원", ["여의도역", "여의도공원 문화의마당", "여의도공원 한국전통의숲"], "넓은 광장을 가로질러 북쪽 숲길로 들어가세요. 자전거길과 보행로가 나뉘는 곳에서는 보행로 표지를 따라요."]],
[76, [60, "용산 골목 맛보기", ["신용산역", "용리단길", "삼각지역"], "신용산에서 골목을 따라 북쪽으로 올라가요. 식사와 디저트 가게를 한 곳씩 정해 두면 길을 되짚지 않아도 돼요."]],
[78, [60, "공예품과 찻집 골목", ["안국역", "쌈지길", "탑골공원"], "쌈지길의 경사로를 따라 상점을 둘러보고 인사동길을 남쪽으로 내려오세요. 골목 찻집에서 쉬려면 30분을 더 잡아요."]],
[88, [45, "광장 끝에서 궁궐까지", ["광화문역", "세종대왕 동상", "광화문"], "세종대왕 동상에서 북악산을 배경으로 사진을 찍고 광장 북쪽으로 걸어요. 궁 안에 들어가지 않고도 즐길 수 있어요."]],
[89, [90, "거울못과 숲길", ["이촌역", "국립중앙박물관 거울못", "용산가족공원"], "거울못에 비친 건물을 보고 박물관 동쪽의 공원으로 이동하세요. 전시실 관람은 별도 일정으로 두세요."]],
[93, [60, "다리 아래 강바람", ["자양역", "뚝섬한강공원", "뚝섬한강공원 음악분수"], "역에서 강 쪽으로 나와 물가를 따라 걸어요. 분수가 운영되지 않는 날에도 강변 벤치에서 풍경을 즐길 수 있어요."]],
[94, [75, "시장부터 한강까지", ["망원역", "망원시장", "망원한강공원"], "시장에서 포장할 간식을 사고 망원나들목을 통해 강변으로 가세요. 귀가할 때는 역까지 돌아갈 시간을 따로 남겨요."]],
[96, [90, "숲속 연못과 한옥", ["북서울꿈의숲 동문", "월영지", "창녕위궁재사"], "동문에서 연못 방향으로 들어가 물가를 따라 걸으세요. 한옥 외관을 둘러보고 가까운 잔디밭에서 쉬어요."]],
[104, [90, "아이와 걷는 공원길", ["어린이대공원역", "서울어린이대공원 정문", "서울어린이대공원 동물원"], "정문에서 안내도를 보고 보고 싶은 동물 두 종류만 먼저 정해요. 아이가 지치면 정문 방향으로 바로 돌아와요."]],
[106, [90, "호수에서 억새 언덕까지", ["월드컵경기장역", "평화의공원 난지연못", "하늘공원"], "연못을 지나 하늘공원 쪽으로 걸어요. 오르막이 부담스러우면 계단 대신 평화의공원 안에서 한 바퀴 돌아요."]],
[115, [60, "남대문 장보기", ["회현역", "남대문시장", "숭례문"], "시장 골목에서 먹거리와 잡화 구역을 나눠 둘러보세요. 서쪽 큰길로 나와 숭례문을 바라보며 마무리해요."]],
[121, [60, "송리단길과 호수 동쪽", ["송파나루역", "송리단길", "석촌호수 동호"], "골목에서 음료를 고른 뒤 동호 남쪽으로 걸어가세요. 호수 한 바퀴가 길면 롯데월드타워가 보이는 곳까지만 가요."]],
[123, [60, "비행기와 잔디광장", ["보라매공원역", "보라매공원 에어파크", "보라매공원 잔디광장"], "비행기 외관을 비교해 보고 광장 둘레를 걸어요. 아이와 함께라면 기종마다 다른 날개 모양을 찾아보세요."]],
[124, [75, "독립문과 역사 산책", ["독립문역", "독립문", "서대문형무소역사관"], "독립문을 먼저 본 뒤 공원을 지나 역사관 쪽으로 걸어요. 내부 관람을 원하면 입장 마감 전에 도착하세요."]],
[127, [90, "평화의 문에서 나무 한 그루까지", ["몽촌토성역", "세계평화의문", "올림픽공원 나홀로나무"], "광장에서 공원 안쪽 이정표를 따라 이동하세요. 언덕에 오르면 나무와 잔디밭을 한 화면에 담아 보세요."]]])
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
 ${slug?'<a class="guideMore" href="/'+slug+'">사진과 상세 가이드 보기 →</a>':''}</details>`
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
 <small>${lvl<4?'서울시 '+r.time+' 기준':busy?'관측 자료 확인 중':'현재 관측 자료 없음'}</small>${course(id)}${forecast}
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
 p.lvl=r&&now-r.stamp<4500000&&words[r.level]?r.level:4
 }
 overview()
 const rows=places.filter(p=>(selectedLevel<0||p.lvl===selectedLevel)&&(!pressed('courses')||walks.has(p.id))&&(!focused||focused===p.id)&&p.search.includes(q)&&(!topic.value||topic.value===p.cat)&&(!district.value||district.value===p.gu)&&(!pressed('onlySaved')||saved.has(p.id))&&(!pressed('onlyCalm')||p.lvl===0))
 const score=p=>order.value==='name'?0:p.lvl===4?5:order.value==='busy'?3-p.lvl:p.lvl
 rows.sort((a,b)=>score(a)-score(b)||(order.value==='name'?0:Number(walks.has(b.id))-Number(walks.has(a.id)))||a.name.localeCompare(b.name,'ko'))
 by('progress').textContent='결과 '+rows.length+'곳 · 전체 '+places.length+'곳 중 실측 '+places.filter(p=>p.lvl<4).length+'곳'+(busy?' · 업데이트 중':failed?' · 일부 자료 수신 실패':'')
 const opened=[...board.querySelectorAll('details[open]')].map(d=>[d.parentNode.id,d.className])
 board.innerHTML=rows.map(card).join('')||'<p>맞는 장소가 없어요. 조건을 초기화해 보세요.</p>'
 for(const [id,cls] of opened){const d=by(id)?.querySelector(cls?'details.walk':'details:not(.walk)');if(d)d.open=true}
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
for(const el of [query,district,topic,order])el.oninput=()=>{clearFocus();render()}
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
 busy=true;failed=0;render(false)
 const jobs=Array.from({length:9},(_,i)=>i)
 if(focused)jobs.unshift(...jobs.splice(Math.floor((focused-1)/16),1))
 await Promise.all([0,1,2].map(async()=>{
 while(jobs.length){
 try{
 const r=await fetch('/api/crowds?batch='+jobs.shift()+'&v=3',{signal:AbortSignal.timeout(36000)})
 if(!r.ok)throw Error()
 const data=await r.json()
 if(!Object.keys(data).length)failed++
 for(const p of places)if(data[p.id]?.stamp)cache[p.id]=data[p.id]
 }catch{failed++}
 }
 }))
 busy=false;render()
}
window.addEventListener('hashchange',follow)
follow();refresh();setInterval(refresh,600000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
})()
