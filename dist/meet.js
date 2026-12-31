const lines=`청량리 제기동 신설동 동묘앞 동대문 종로5가 종로3가 종각 시청 서울역 남영 용산 노량진 대방 신길 영등포 신도림 구로
시청 을지로입구 을지로3가 을지로4가 동대문역사문화공원 신당 상왕십리 왕십리 한양대 뚝섬 성수 건대입구 구의 강변 잠실나루 잠실 잠실새내 종합운동장 삼성 선릉 역삼 강남 교대 서초 방배 사당 낙성대 서울대입구 봉천 신림 신대방 구로디지털단지 대림 신도림 문래 영등포구청 당산 합정 홍대입구 신촌 이대 아현 충정로 시청
구파발 연신내 불광 녹번 홍제 무악재 독립문 경복궁 안국 종로3가 을지로3가 충무로 동대입구 약수 금호 옥수 압구정 신사 잠원 고속터미널 교대 남부터미널 양재 매봉 도곡 대치 학여울 대청 일원 수서 가락시장 경찰병원 오금
당고개 상계 노원 창동 쌍문 수유 미아 미아사거리 길음 성신여대입구 한성대입구 혜화 동대문 동대문역사문화공원 충무로 명동 회현 서울역 숙대입구 삼각지 신용산 이촌 동작 총신대입구 사당 남태령
방화 개화산 김포공항 송정 마곡 발산 우장산 화곡 까치산 신정 목동 오목교 양평 영등포구청 영등포시장 신길 여의도 여의나루 마포 공덕 애오개 충정로 서대문 광화문 종로3가 을지로4가 동대문역사문화공원 청구 신금호 행당 왕십리 마장 답십리 장한평 군자 아차산 광나루 천호 강동
응암 새절 증산 디지털미디어시티 월드컵경기장 마포구청 망원 합정 상수 광흥창 대흥 공덕 효창공원앞 삼각지 녹사평 이태원 한강진 버티고개 약수 청구 신당 동묘앞 창신 보문 안암 고려대 월곡 상월곡 돌곶이 석계 태릉입구 화랑대 봉화산 신내
도봉산 수락산 마들 노원 중계 하계 공릉 태릉입구 먹골 중화 상봉 면목 사가정 용마산 중곡 군자 어린이대공원 건대입구 뚝섬유원지 청담 강남구청 학동 논현 반포 고속터미널 내방 총신대입구 남성 숭실대입구 상도 장승배기 신대방삼거리 보라매 신풍 대림 남구로 가산디지털단지 철산 광명사거리 천왕 온수
암사 천호 강동구청 몽촌토성 잠실 석촌 송파 가락시장 문정 장지 복정 남위례 산성 남한산성입구 단대오거리 신흥 수진 모란
개화 김포공항 공항시장 신방화 마곡나루 양천향교 가양 증미 등촌 염창 신목동 선유도 당산 국회의사당 여의도 샛강 노량진 노들 흑석 동작 구반포 신반포 고속터미널 사평 신논현 언주 선정릉 삼성중앙 봉은사 종합운동장 삼전 석촌고분 석촌 송파나루 한성백제 올림픽공원 둔촌오륜 중앙보훈병원`.replace('당고개','불암산').replace('뚝섬유원지','자양').split('\n').map(s=>s.split(' '))
const graph=new Map(),stations=new Map()
lines.forEach((line,i)=>line.forEach((s,j)=>{
 const k=i+s
 if(!graph.has(k)){
 graph.set(k,[])
 if(!stations.has(s))stations.set(s,[])
 for(const other of stations.get(s)){graph.get(other).push([k,3]);graph.get(k).push([other,3])}
 stations.get(s).push(k)
 }
 if(j){const prev=i+line[j-1];graph.get(prev).push([k,1]);graph.get(k).push([prev,1])}
}))
function distances(s){
 const queue=[...stations.get(s)],d=new Map(queue.map(k=>[k,{cost:0,n:0,t:0}]))
 for(const k of queue)for(const [next,w] of graph.get(k)){
 const {cost,n,t}=d.get(k)
 if((d.get(next)?.cost??Infinity)>cost+w){
 d.set(next,{cost:cost+w,n:n+(w===1),t:t+(w===3)});queue.push(next)
 }}
 return d
}
function rank(names){
 const routes=names.map(distances)
 return [...stations].map(([name,keys])=>{
 const legs=routes.map(d=>keys.map(k=>d.get(k)).sort((a,b)=>a.cost-b.cost)[0])
 return {name,legs,max:Math.max(...legs.map(l=>l.cost)),sum:legs.reduce((v,l)=>v+l.cost,0)}
 }).sort((a,b)=>a.max-b.max||a.sum-b.sum).slice(0,3)
}
const findEl=id=>document.getElementById(id),results=findEl('results')
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icons[i.dataset.i]||'')
findEl('stations').innerHTML=[...stations.keys()].sort((a,b)=>a.localeCompare(b,'ko')).map(s=>'<option value="'+s+'">').join('')
findEl('finder').onsubmit=e=>{
 e.preventDefault()
 const names=[...e.target.querySelectorAll('input')].map(v=>v.value.trim()).filter(Boolean).map(s=>stations.has(s)?s:s.replace(/역$/,'').replace(/^서울$/,'서울역').replace(/^이수$/,'총신대입구'))
 if(names.some(s=>!stations.has(s))||new Set(names).size<2){results.textContent='목록에 있는 서로 다른 출발역을 두 곳 이상 입력해 주세요.';return}
 const top=rank(names)
 results.innerHTML=top.map(({name,legs},i)=>`<article><b>0${i+1}　${name==='서울역'?name:name+'역'}</b>${legs.map((l,j)=>'<p>'+names[j]+' 출발 · '+l.n+'정거장 · 환승 '+l.t+'회</p>').join('')}<a href="https://map.kakao.com/link/search/${encodeURIComponent(name==='서울역'?name:name+'역')}" target="_blank" rel="noreferrer">지도에서 보기 ↗</a></article>`).join('')
 if(window.enableVote)enableVote(top.map(x=>x.name))
}
const pollBox=findEl('poll')
function control(label,fn){
 const b=document.createElement('button')
 b.textContent=label;b.style.margin='5px';b.onclick=async()=>{
 b.disabled=true
 try{await fn()}catch{pollBox.append(' 요청을 처리하지 못했어요. 다시 시도해 주세요.')}finally{b.disabled=false}}
 pollBox.append(b)
}
async function api(id,body){
 const r=await fetch('/api/votes'+(id?'?id='+id:''),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 if(!r.ok)throw Error()
 return r.json()
}
window.enableVote=options=>{
 history.replaceState(null,'','/meet')
 pollBox.textContent='후보 3곳만 공유해요. 출발역은 저장하지 않아요. '
 control('7일간 투표 열기',async()=>{
 const {id}=await api('',{options})
 history.replaceState(null,'','#poll='+id)
 await showPoll(id)
 })
}
async function showPoll(id,body){
 const data=await api(id,body),key='vote-'+id
 pollBox.innerHTML='<h2>어디서 만날까요?</h2><p>이 브라우저에서 다시 선택하면 이전 표가 변경돼요. 링크를 가진 누구나 참여할 수 있어요.</p>'
 const saved=JSON.parse(localStorage.getItem(key)||'{}')
 if(body){saved.choice=body.choice;localStorage.setItem(key,JSON.stringify(saved))}
 data.options.forEach((s,i)=>control((saved.choice===i?'✓ ':'')+s+' · '+data.counts[i]+'표',async()=>{
 const record=JSON.parse(localStorage.getItem(key)||'{}')
 record.voter??=crypto.randomUUID()
 localStorage.setItem(key,JSON.stringify(record))
 await showPoll(id,{voter:record.voter,choice:i})
 }))
 const p=document.createElement('p');p.textContent=new Date(data.expires).toLocaleString('ko-KR')+' 마감';pollBox.append(p)
 control('투표 링크 공유',()=>window.openOdiShare({title:'약속 장소 투표 | 어디갈래?',text:data.options.join(' · '),url:location.href}))
 control('결과 새로고침',()=>showPoll(id))
}
if(/^#poll=[a-f0-9-]{36}$/.test(location.hash)){
 findEl('finder').before(pollBox)
 showPoll(location.hash.slice(6)).catch(()=>pollBox.textContent='만료됐거나 불러올 수 없는 투표예요.')
}
