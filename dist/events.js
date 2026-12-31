(()=>{
document.querySelectorAll("[data-i]").forEach(i=>i.innerHTML=icons[i.dataset.i]||"")
const festival='https://news.seoul.go.kr/culture/archives/535603'
const culture=(id,menu=9)=>'https://culture.seoul.go.kr/culture/culture/cultureEvent/view.do?cultcode='+id+'&menuNo=2000'+String(menu).padStart(2,'0')
const curated=[
['축제·행사','새해 복놀이','종로구','광화문광장 잔디마당','2027-01-02','2027-01-02','14:00','요금 확인','판굿과 단심줄놀이로 새해를 맞는 야외 공연이에요.',festival],
['축제·행사','한복 런웨이','종로구','광화문광장 잔디마당','2027-01-03','2027-01-03','14:00','요금 확인','시민이 모델로 나서는 한복 패션쇼예요. 참가 신청은 마감됐어요.',festival],
['축제·행사','서울빛초롱축제','종로구','청계광장 분수대 ~ 삼일교','2026-12-11','2027-01-31','18:00–23:00','무료','청계광장에서 시작해 물에 비친 한지 등과 미디어아트를 만나보세요.','https://festival.seoul.go.kr/festival/main/festivalView.do?festacode=983&hl=ko-KR'],
['전시','김명식 기획초대전','광진구','세종뮤지엄갤러리 2관','2026-12-16','2027-01-03','09:30–17:00','무료','다양한 집들이 모인 회화 속에서 나만의 동네를 찾아보세요. 입장은 16시 30분까지예요.',culture(160609)],
['전시','셰자드 다우드 · 미래의 기억','금천구','서울시립 서서울미술관','2026-12-03','2027-02-28','겨울 주말 10:00–18:00','무료','미래를 상상하는 작가의 시선을 따라가는 뉴미디어 전시예요.',culture(160262)],
['전시','빚음, 이음 · 손이 지나간 자리','은평구','삼각산금암미술관','2026-12-16','2027-02-21','10:00–18:00','무료','흙과 천이 손을 거쳐 어떻게 다른 표정을 갖는지 비교해 보세요.',culture(160433)],
['공연','닻올림 스코어 2027 퍼포먼스','노원구','서울시립 북서울미술관','2027-01-06','2027-01-06','19:30–21:00','무료','음악가 여섯 명이 같은 악보를 각자의 소리로 풀어내는 무대예요.',culture(160679,10)],
['공연','신년음악회 · Ciao, Jazz','용산구','서울문화예술교육센터 용산','2027-01-27','2027-01-27','19:30','무료','이탈리아 재즈 트리오의 신년 공연이에요. 100명 모집으로 예약 가능 여부를 확인하세요.',culture(160655,11)]
].map(([type,title,area,place,start,end,time,fee,note,url])=>({type,title,area,place,start,end,time,fee,note,url}))
const root=document.querySelector('#calendar'),pick=s=>root.querySelector(s)
const iso=d=>d.toISOString().slice(0,10),md=s=>Number(s.slice(5,7))+'/'+Number(s.slice(8,10))
function weekend(now){
 const day=new Date(now+32400000),sat=new Date(day)
 sat.setUTCDate(day.getUTCDate()+6-(day.getUTCDay()||7))
 return [iso(day),iso(sat),iso(new Date(+sat+86400000))]
}
const labels=['이번 주말','축제·행사','무료 전시','무료 공연','전체 일정']
let mode=Math.max(0,['weekend','festival','exhibition','show','all'].indexOf(location.hash.slice(1))),extra=[],limit=9
const el=(tag,txt,cls)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(txt)node.textContent=txt;return node}
const anchor=(label,url)=>Object.assign(el('a',label),{href:url,target:'_blank',rel:'noopener noreferrer'})
function eventId(e){
 let h=2166136261
 for(const c of e.url+'|'+e.start+'|'+e.title)h=Math.imul(h^c.charCodeAt(0),16777619)
 return 'event-'+(h>>>0).toString(36)
}
let focusId=/^#event-[a-z0-9]+$/.test(location.hash)?location.hash.slice(1):''
if(focusId)mode=4
function render(){
 const [today,sat,sun]=weekend(Date.now()),start=today>sat?today:sat
 pick('#week-end').textContent=md(sat)+' 토 — '+md(sun)+' 일'
 const visible=[...curated,...extra].filter(e=>e.end>=today&&[e.start<=sun&&e.end>=start,e.type==='축제·행사',e.type==='전시'&&e.fee==='무료',e.type==='공연'&&e.fee==='무료',true][mode])
 visible.sort((a,b)=>Number(b.start===b.end&&b.start<=sun)-Number(a.start===a.end&&a.start<=sun)||a.end.localeCompare(b.end))
 const index=visible.findIndex(e=>eventId(e)===focusId)
 if(index>0)visible.unshift(visible.splice(index,1)[0])
 pick('#event-count').textContent=focusId&&index===-1?'공유한 행사를 찾을 수 없어요. 다른 일정을 확인해 보세요.':labels[mode]+' · '+visible.length+'건'
 root.querySelectorAll('.ev-filter button').forEach((b,i)=>b.setAttribute('aria-pressed',mode===i))
 const grid=pick('#event-list');grid.replaceChildren()
 for(const e of visible.slice(0,limit)){
  const card=el('article',null,'ticket'),top=el('div',null,'stub')
  card.id=eventId(e)
  if(card.id===focusId)card.classList.add('featured')
  card.dataset.kind=e.type
  top.append(el('strong',e.type),el('span',e.fee,e.fee==='무료'?'free':''))
  const date=e.start===e.end?md(e.start):md(e.start)+' – '+md(e.end)
  card.append(top,el('h2',e.title),el('b',date+(e.time?'  ·  '+e.time:'')),el('p',[e.area,e.place].filter(Boolean).join(' · '),'venue'),el('p',e.note||'세부 일정과 관람 조건은 공식 안내에서 확인하세요.'))
  const actions=el('div',null,'ev-links')
  actions.append(anchor('공식 안내 ↗',e.url),anchor('지도 보기 ↗','https://map.kakao.com/link/search/'+encodeURIComponent(e.place.split(' ~ ')[0])))
  const send=el('button','공유')
  send.setAttribute('aria-label',e.title+' 공유')
  send.onclick=()=>window.openOdiShare({title:e.title+' | 어디갈래?',text:[e.start===e.end?e.start:e.start+' ~ '+e.end,e.place,e.fee].join(' · '),url:'https://odigallae.com/events#'+card.id})
  actions.append(send)
  card.append(actions);grid.append(card)
 }
 if(!visible.length)grid.append(el('p','현재 조건에 맞는 등록 일정이 없어요. 전체 일정이나 서울문화포털을 확인해 보세요.','no-result'))
 pick('#more-events').hidden=visible.length<=limit
}
labels.forEach((l,i)=>{const b=el('button',l);b.onclick=()=>{focusId='';mode=i;limit=9;history.replaceState(null,'','#'+['weekend','festival','exhibition','show','all'][i]);render()};pick('.ev-filter').append(b)})
pick('#more-events').onclick=()=>{limit+=9;render()}
render()
fetch('/api/events',{signal:AbortSignal.timeout(11000)}).then(r=>r.json()).then(data=>{
 extra=data.events.filter(e=>!curated.some(c=>c.url===e.url||c.url.split('&')[0]===e.url.split('&')[0]||e.title.includes(c.title)))
 if(extra.length)pick('#ev-source').textContent='직접 고른 일정과 서울시 문화행사 API '+(data.sample?'샘플 ':'')+'조회 결과를 함께 보여드려요. 조회일 '+data.checked
 render()
}).catch(()=>{})
setInterval(()=>render(),600000)
})()
