import { readFileSync, writeFileSync, rmSync } from 'node:fs'

// Only the public, SDK-domain-restricted JavaScript key belongs in the browser.
const key = process.env.KAKAO_JS_KEY?.trim()
if (key) {
  if (!/^[a-f0-9]{32}$/i.test(key)) throw new Error('Invalid public Kakao JS key')
  const file = 'dist/map-provider.js'
  const source = readFileSync(file, 'utf8')
  const slot = /^const siteKakaoKey='[a-f0-9]*'$/im
  if (!slot.test(source)) throw new Error('Missing Kakao JS key slot')
  writeFileSync(file, source.replace(slot, "const siteKakaoKey='" + key + "'"))
}

// Give each generated map provider a content-specific URL, even when only the key changes.
const { createHash } = await import('node:crypto')
const provider = readFileSync('dist/map-provider.js')
const version = createHash('sha256').update(provider).digest('hex').slice(0, 16)
const asset = 'map-provider.' + version + '.js'
writeFileSync('dist/' + asset, provider)
const html = readFileSync('dist/index.html', 'utf8')
writeFileSync('dist/index.html', html.replace(/src="map-provider(?:\.[a-f0-9]+)?\.js"/, 'src="' + asset + '"'))

// Set the publisher first for site verification. Only add the slot after approval.
const publisher = process.env.ADSENSE_CLIENT?.trim()
const unit = process.env.ADSENSE_SLOT?.trim()
if (publisher && !/^ca-pub-\d{16}$/.test(publisher)) throw Error('Invalid ADSENSE_CLIENT')
if (unit && (!publisher || !/^\d{10}$/.test(unit))) throw Error('Invalid ADSENSE_SLOT or missing client')
const page = readFileSync('dist/index.html','utf8')
  .replace(/<!-- sponsor:start -->[\s\S]*?<!-- sponsor:end -->/g,'')
const block = value => '<!-- sponsor:start -->'+value+'<!-- sponsor:end -->'
let output = page
if (!publisher) rmSync("dist/ads.txt",{force:true})
if (publisher) {
  output = output.replace('</head>',block('<meta name="google-adsense-account" content="'+publisher+'">')+'</head>')
  writeFileSync('dist/ads.txt','google.com, '+publisher.slice(3)+', DIRECT, f08c47fec0942fa0\n')
}
function ad(position) {
  if(!unit) return ''
  return block(`<aside class="sponsor" data-after="${position}" aria-label="광고" hidden>
    <div>광고</div><ins class="adsbygoogle" data-ad-client="${publisher}" data-ad-slot="${unit}" data-ad-format="horizontal" data-full-width-responsive="true"></ins></aside>`)
}
if(unit) output=output.replace('</head>',block('<script defer src="placement.js"></script>')+'</head>')
for(const file of ['style.css','popular.js','visit.css','guide.js','app.js','placement.js','visits.js']){
  const token=createHash('sha256').update(readFileSync('dist/'+file)).digest('hex').slice(0,12)
  const named=file.replace(/\.(js|css)$/, '.'+token+'.$1')
  writeFileSync('dist/'+named,readFileSync('dist/'+file))
  output=output.replace('"'+file+'"','"'+named+'"')
}
writeFileSync('dist/index.html',output.replace('<!-- six -->',ad(8)).replace('<!-- twelve -->',ad(16)))
import {runInNewContext} from 'node:vm'
const readData=(file,name)=>runInNewContext(readFileSync('dist/'+file+'.js','utf8')+';'+name,{})
const locations=readData('data','places')
const plans=readData('visits','visits')
if(plans.length!==locations.length)throw Error('Missing visit guide')
for(const p of locations){
  const [slug,minutes,title,walk,indoor,rain,tip,ref,source]=plans[p.id]
  const search=q=>'https://map.kakao.com/link/search/'+encodeURIComponent(q)
  const detail=`<main class="visit wrap" data-place="${p.id}">
    <a class="return" href="/" onclick="if(document.referrer.startsWith(location.origin+'/') && history.length>1){history.back();return false}">← 장소 목록으로</a>
    <div id="visit-cover"><div class="cover"><img src="${p.src}" alt="${p.name}"></div></div>
    <article class="inside">
      <h1>${p.name}</h1><div class="loc">${p.gu} · ${p.station} · ${p.when} 추천</div>
      <p>${p.desc}</p>
      <section class="plan"><div class="eyebrow">추천 일정 · ${minutes}분</div><h2>${title}</h2><p>${walk}</p>
      <small>이동 전후 교통편과 대기 시간을 제외한 추천 일정이에요.</small>
      <div id="visit-steps">${p.steps.join(' → ')}</div></section>
      <div class="tip"><h3>가기 전에</h3><p>${tip}</p>${source?`<a target="_blank" rel="noreferrer" href="${source}">${ref} ↗</a>`:''}</div>
      <div class="tip"><h3>비 오는 날엔</h3><p>${rain}</p><a target="_blank" rel="noreferrer" href="${search(indoor)}">${indoor} 지도에서 보기 ↗</a></div>
      <h2>주변 혼잡도</h2><div id="visit-live"></div><details data-trend="${[105,68,101,66,91,7,9,73,95,83,116,120][p.id]}"><summary>지난 12시간 혼잡도</summary><div></div></details>
      <div class="buttons"><a class="secondary" href="${search(p.name)}" target="_blank" rel="noreferrer">카카오맵</a><button class="primary" data-act="fixed" data-id="${p.id}">이 코스 보기</button></div>
      <div class="more"><span id="visit-share"></span><button data-act="pick">맞춤 코스 뽑기</button></div>
    </article>${ad(0)}</main>`
  const pageHtml=output.replace(/<h1 id="spotTitle">.*?<\/h1>/,'<div id="spotTitle"></div>').replace('fetchpriority="high" src="assets/3.webp"','loading="lazy"').replace('<main>',detail+'<div hidden>').replace('</section></main>','</section></div>')
    .replace('<title>', '<link rel="canonical" href="https://odigallae.com/'+slug+'"><title>').replaceAll('href="#','href="/#').replace('href="assets/3.webp"','href="'+p.src+'"')
    .replace(/<title>.*?<\/title>/,'<title>'+p.name+' '+minutes+'분 산책 코스와 실내 대안 | 어디갈래?</title>')
    .replace(/<meta name="description".*?>/,'<meta name="description" content="'+walk+'">')
  writeFileSync('dist/'+slug+'.html',pageHtml)
}
const paths=['','events',...plans.map(row=>row[0]),'meet','regions','seoul']


const calendar=readFileSync('dist/calendar.fragment','utf8')
const calendarPage=output.replace(/<main>[\s\S]*?<\/main>/,()=>calendar)
  .replaceAll('href="#','href="/#')
  .replace(/<title>.*?<\/title>/,'<title>이번 주말 서울 축제와 무료 전시·공연 | 어디갈래?</title>')
  .replace(/<meta name="description".*?>/,'<meta name="description" content="이번 주말 서울 축제와 무료 전시, 공연을 날짜와 장소별로 확인하세요.">')
  .replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')
  .replace(/<link rel="preload" href="assets\/3.webp".*?>/,'')
  .replace(/<button data-act="pick">.*?<\/button>/,'<a href="/#pick"><i data-i="Dices"></i>코스 뽑기</a>')
  .replace(/<button data-act="search".*?<\/button>/,'<a href="/#search" aria-label="장소 검색" class="quickFind"><i data-i="Search"></i><span>장소, 역, 테마 검색</span></a>')
  .replace('data-tab="events"','class="active" aria-current="page"')
  .replace(/<button data-act="credits">.*?안내<\/button>/,'<a href="/">서울 추천 장소</a>')
  .replace('</head>','<link rel="canonical" href="https://odigallae.com/events"><link rel="stylesheet" href="/events.css?v=guide2"><script defer src="/icons.js"></script><script defer src="/events.js"></script></head>')
writeFileSync('dist/events.html',calendarPage)

const shareSource=readFileSync('dist/share.js','utf8')
const shareFile='share.'+createHash('sha256').update(shareSource).digest('hex').slice(0,12)+'.js'
writeFileSync('dist/'+shareFile,shareSource)
const eventJs=readFileSync('dist/events.js','utf8')
const eventFile='events.'+createHash('sha256').update(eventJs).digest('hex').slice(0,12)+'.js'
writeFileSync('dist/'+eventFile,eventJs)
// Generate metadata in the HTML response, including for crawlers that do not run JS.
const base='https://odigallae.com/'
const brand='어디갈래?'
const siteId=base+'#website'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const credits=readData('photos','photos')
const staticCard=p=>`<article class="card"><a class="openCard" href="${p.path}"><span class="picture"><img src="${p.src}" loading="lazy" alt="${esc(p.name)}"></span><span class="cardTitle">${esc(p.name)}</span><span class="loc">${p.gu} · ${p.minutes}분</span><span class="tags">${esc(p.caption)}</span></a></article>`
const extra={meet:['지하철 중간지점 찾기','출발역 2~4곳을 입력하고 정거장 수와 환승 횟수로 서울 약속 장소 세 곳을 비교하세요.',`<form id="finder">${[1,2,3,4].map((n,i)=>'<label>출발역 '+n+(i>1?' (선택)':'')+'<input autocomplete="off" list="stations" placeholder="'+['신촌','잠실','사당','노원'][i]+'" '+(i<2?'required':'')+'></label>').join('')}<datalist id="stations"></datalist><button>중간지점 찾기</button></form><p>수도권 1~9호선 일부 구간 기준 · 환승 1회를 3정거장으로 계산해 가장 부담이 큰 사람의 점수가 낮은 순으로 골라요. 급행·대기·실제 소요 시간은 반영하지 않아요.</p><div id="results" aria-live="polite"></div><div id="poll"></div>`]}
const areas=`서울|경복궁|국립민속박물관|궁궐 산책 뒤 옛 생활 도구와 풍속 전시를 둘러보세요.
부산|해운대해수욕장|동백섬|해변 서쪽으로 걸어 동백섬 해안 산책로를 따라가세요.
대구|김광석 다시그리기 길|방천시장|벽화와 노랫말을 구경한 뒤 시장에서 한 끼를 즐겨보세요.
인천|인천 차이나타운|자유공원|차이나타운에서 식사하고 오르막을 따라 항구 전망을 보러 가세요.
광주|국립아시아문화전당|광주 동명동 카페거리|전시 후 취향에 맞는 카페를 골라 쉬어 가세요.
대전|한밭수목원|대전시립미술관|정원 산책과 미술 관람을 묶고 쉬는 날은 미리 확인하세요.
울산|태화강 국가정원|십리대숲|정원이 넓어 시간이 짧으면 대숲을 중심으로 둘러보세요.
세종|세종호수공원|국립세종도서관|호수 산책을 마치고 책을 고르며 쉬어 가세요.
경기|수원 화성행궁|행리단길|행궁 관람 뒤 골목을 걸으며 간식과 소품 가게를 찾아보세요.
강원|강릉 경포해변|경포호|바닷바람이 강하면 호수 쪽으로 이동해 짧게 산책하세요.
충북|청주 상당산성|상당산성 자연마당|성곽의 경사를 고려해 편한 신발을 준비하세요.
충남|공주 공산성|공주 산성시장|성곽에서 금강을 내려다본 뒤 시장 쪽으로 이동하세요.
전북|전주 경기전|전주 한옥마을|경기전 관람 후 한옥 골목으로 이어지는 길을 걸어보세요.
전남|여수 이순신광장|여수 해양공원|해 질 무렵 광장에서 출발해 바닷가 불빛을 감상하세요.
경북|경주 대릉원|황리단길|고분 사이를 걷고 골목에서 식사할 곳을 골라보세요.
경남|통영 중앙시장|동피랑 벽화마을|시장에서 간식을 사고 경사진 골목을 따라 올라가세요.
제주|제주 동문시장|탑동광장|시장 구경 후 바닷가 광장으로 걸어 나가세요.`.split('\n').map(s=>s.split('|'))
const mapLink=s=>'<a rel="noreferrer" target="_blank" href="https://map.kakao.com/link/search/'+encodeURIComponent(s)+'">'+s+' ↗</a>'
const regionPaths='seoul busan daegu incheon gwangju daejeon ulsan sejong gyeonggi gangwon chungbuk chungnam jeonbuk jeonnam gyeongbuk gyeongnam jeju'.split(' ').map(n=>'region-'+n)
extra.regions=['전국 주말 나들이 코스','17개 시도의 산책 코스를 골라보세요. 전국 코스에는 실시간 혼잡도가 표시되지 않아요.',
 '<select id="region" aria-label="지역 선택"><option value="">전국 보기</option>'+areas.map(([name],i)=>'<option value="r'+i+'">'+name+'</option>').join('')+'</select>'+areas.map(([name,a,b,tip],i)=>'<article data-area="r'+i+'"><b>'+name+'</b><h2>'+mapLink(a)+' → '+mapLink(b)+'</h2><p>'+tip+'</p><a href="/'+regionPaths[i]+'">'+name+' 코스 2개 보기 →</a></article>').join('')]
const citySrc=readFileSync('dist/city-data.js','utf8')
const cityRows=JSON.parse(citySrc.split('=')[1])
const additional=readData('walks','walkData').map(([id,[minutes,caption,steps,tip]])=>{
 const [,name,gu]=cityRows.find(row=>row[0]===id)
 return {id,name,gu,minutes,caption,steps,tip,path:'/walk-'+id,src:'/assets/walk-'+id+'.webp'}
})
const directory=locations.flatMap((p,i)=>[{...p,minutes:plans[i][1],caption:plans[i][2],path:'/'+plans[i][0]},...additional.slice(3*i,3*i+3)])
if(new Set(directory.map(p=>p.path)).size!==48)throw Error('Missing routes')
const cityVersion=createHash('sha256').update(citySrc).digest('hex').slice(0,12)
if(new Set(cityRows.map(r=>r[0])).size!==121)throw Error('Check Seoul coverage')
extra.seoul=['서울 121곳 실시간 혼잡도','혼잡도별 장소 수를 눌러 필터링하고, 산책 코스 48개를 둘러보세요.',`
<div id="overview" aria-label="전체 혼잡도별 필터"></div><section id="city">
<div class="criteria">
<input id="cityQuery" type="search" maxlength="50" placeholder="강남역, 한강, 성수…" aria-label="서울 장소 검색">
<select id="district" aria-label="지역"><option value="">모든 지역</option></select>
<select id="topic" aria-label="테마"><option value="">모든 테마</option></select>
<select id="order" aria-label="정렬"><option value="quiet">여유로운 순</option><option value="busy">붐비는 순</option><option value="name">가나다순</option></select>
</div>
<div class="switches"><button id="courses" aria-pressed="false">추천 코스 48</button><button id="onlySaved" aria-pressed="false">저장한 곳</button><button id="toggleCityMap" aria-expanded="false">지도 보기</button><button id="resetCity">초기화</button></div>
<div id="cityMapWrap" hidden><div id="cityMap"></div><p>핀은 권역의 대략적인 위치예요. 정확한 길찾기는 카카오맵을 이용하세요.</p></div>
<button id="retryCity" type="button" hidden>누락된 자료 다시 조회</button><p id="progress" role="status">서울시 121곳 · 혼잡도를 불러오는 중…</p>
<div id="board">${cityRows.map(([id,name,gu])=>'<a href="/seoul#poi'+id+'">'+esc(name)+' · '+gu+'</a>').join('')}</div>
<p id="citySource">출처 · <a href="https://data.seoul.go.kr/dataList/OA-21778/A/1/datasetView.do" target="_blank" rel="noreferrer">서울특별시 실시간 인구데이터</a> · 한국 시간 기준</p>
<p>통신 데이터로 추정한 권역별 혼잡도예요. 관측 후 75분이 지났거나 대체 자료인 경우 관측 대기로 표시하고 혼잡도 정렬에서 뒤로 보냅니다. 지역은 대표 지점 기준이에요.</p></section>`]
const regionNotes=[
 '궁궐을 둘러볼 때는 건물 전체가 보이는 마당과 처마 아래의 색을 번갈아 살펴보세요. 박물관에서는 방금 본 궁궐 풍경과 평범한 사람들의 일상을 비교해 보세요.',
 '해변에서 모래를 걷는 구간과 동백섬 산책길을 나눠 잡으세요. 아이와 함께라면 백사장에서 먼저 시간을 보내고 남은 체력에 따라 섬을 돌아보세요.',
 '벽화가 마음에 들면 같은 자리에서 골목 끝까지 한 장 더 찍어 보세요. 식사 시간 전에 시장 쪽으로 넘어가면 사진을 찍으며 천천히 메뉴를 고를 수 있어요.',
 '차이나타운의 간판과 문양을 살펴보다가 자유공원으로 올라가면 풍경이 바뀌어요. 경사가 부담스럽다면 공원을 먼저 보고 식사하러 내려오는 순서도 좋아요.',
 '관심 있는 전시 하나에 시간을 넉넉히 쓰고 동명동으로 넘어가 보세요. 전시를 본 뒤 서로 가장 기억에 남은 장면을 이야기하기 좋은 코스예요.',
 '수목원에서 계절에 따라 달라지는 나무를 관찰하고 미술관에서 비슷한 색을 찾아보세요. 전시 입장 시간이 정해져 있다면 관람을 먼저 잡아도 좋아요.',
 '강변의 탁 트인 풍경을 먼저 보고 대숲으로 들어가 보세요. 바람에 대나무가 부딪히는 소리를 듣고 싶다면 일행과 잠시 걸음을 멈춰 보세요.',
 '물가에서는 호수를 전부 돌기보다 도서관 방향으로 짧게 걸으세요. 도서관에서 각자 한 권을 골라 표지나 첫 문장을 소개해 보세요.',
 '행궁에서 인상적인 지붕선과 문을 눈여겨본 뒤 행리단길에서 옛집을 고쳐 만든 가게를 찾아보세요. 식사 약속은 행궁 관람이 끝난 뒤로 잡아 두세요.',
 '파도가 치는 해변과 잔잔한 호수를 한 번에 비교할 수 있어요. 두 곳에서 같은 구도로 수평선을 찍어 보세요. 호수는 한 바퀴를 다 돌지 않아도 좋아요.',
 '성곽을 따라 걷기 전에 돌아올 시간을 정해 두세요. 오르막에서 힘을 많이 썼다면 자연마당에서는 오래 걷기보다 쉬어 가는 일정을 권해요.',
 '성곽에서 강이 보이는 지점을 지나면 시장에서 먹어 볼 간식을 하나씩 골라 보세요. 시장 방문이 목적이라면 영업일을 먼저 확인하세요.',
 '경기전 안에서는 기둥 사이로 보이는 풍경을 담아 보세요. 한옥마을에서는 큰길을 따라가다가 골목으로 한 번 들어가 보는 짧은 동선을 추천해요.',
 '해가 지기 전에 광장에서 만나 바다 쪽으로 걸어 보세요. 어두워지면 물 위로 불빛이 비치는 곳에서 잠시 쉬고 바람이 강하면 일찍 돌아오세요.',
 '대릉원의 부드러운 능선을 보고 황리단길에서 낮은 지붕을 찾아보세요. 식사 대기가 길어질 수 있어 골목 산책 시간은 여유롭게 남겨 두세요.',
 '시장에서 산 음식은 오르막을 시작하기 전에 먹고 가볍게 움직이세요. 벽화 골목에서는 주민의 집 안이나 대문 앞을 촬영하지 않도록 주의하세요.',
 '시장에서 간식을 나눠 먹고 탑동광장으로 가서 바닷바람을 쐬어 보세요. 바람이 센 날은 광장에 오래 머물기보다 시장 구경에 시간을 더 쓰세요.'
]
const walkPhotos=readData('guide','walkCredits')
additional.forEach(({id,name,gu,minutes,caption,src,steps,tip},i)=>{
 const credit=walkPhotos[i]
 extra['walk-'+id]=[name+' '+minutes+'분 코스',gu+' · '+steps.join(' → '),
 `<img class="tripPhoto" src="${src}" alt="${credit.caption}"><small>사진 · <a href="${credit.url}">${esc(credit.author)}</a> · <a href="${credit.terms}">${credit.license}</a> · 크기 및 형식 조정</small>
 <article data-route="${id}"><h2>${caption}</h2><p>${tip}</p><ol>${steps.map(s=>'<li>'+mapLink(s)+'</li>').join('')}</ol>
 <p>약 ${minutes}분 · 교통편과 입장 대기 시간 제외</p><a href="/seoul#poi${id}">현재 혼잡도 및 예측 보기 →</a>
 <details data-trend="${id}"><summary>지난 12시간 혼잡도</summary><div></div></details>
 <button id="bookmark">저장하기</button> <button id="sendTrip">코스 공유</button></article>
 <h2>다른 산책 코스</h2><p>${additional.filter(p=>p.id!==id).sort((a,b)=>Number(b.gu===gu)-Number(a.gu===gu)||Math.abs(a.minutes-minutes)-Math.abs(b.minutes-minutes)).slice(0,3).map(p=>'<a href="'+p.path+'">'+p.name+'</a>').join(' · ')}</p><a href="/">전체 코스 보기 →</a>`]
})
const alternatives=[
 ['서울숲','뚝섬역','숲길을 짧게 걷고 역 쪽으로 나오면 이동 시간을 줄일 수 있어요.'],
 ['부산 자갈치시장','부산 BIFF광장','시장 안쪽을 둘러보고 광장에서 간식으로 마무리하세요.'],
 ['대구 근대문화골목','대구 계산성당','골목 건축을 보며 걷고 성당은 예식 시간을 피해 외관부터 감상하세요.'],
 ['인천 송도 센트럴파크','인천 송도 한옥마을','수로를 따라 걷다가 해 질 무렵 한옥 지붕 너머로 바뀌는 하늘을 담아보세요.'],
 ['광주 양림동 펭귄마을','광주 사직공원','골목의 전시물을 먼저 보고 오르막은 마지막에 짧게 걸어보세요.'],
 ['대전 엑스포다리','대전 엑스포과학공원','갑천을 건너 한빛탑 방향으로 걸으며 강변 풍경을 즐겨보세요.'],
 ['울산 대왕암공원','울산 일산해수욕장','해안 산책로의 계단이 부담되면 해변 구간만 선택하세요.'],
 ['국립세종수목원','세종 중앙공원','관람 예약과 휴관일을 먼저 확인한 뒤 잔디밭에서 쉬어 가세요.'],
 ['수원 화홍문','수원 방화수류정','성곽을 길게 돌기 어려울 때 연못 주변만 짧게 걸어보세요.'],
 ['강릉 월화거리','강릉 중앙시장','거리 산책을 먼저 하고 귀가 직전에 간식을 포장하세요.'],
 ['청주 국립현대미술관','청주 문화제조창','비가 오면 실내 전시와 문화 공간을 중심으로 둘러보세요.'],
 ['공주 무령왕릉과 왕릉원','국립공주박물관','고분을 먼저 보고 박물관에서 출토 유물을 찾아보세요.'],
 ['전주 풍남문','전주 남부시장','성문 주변을 살펴본 뒤 시장에서 지역 음식을 골라보세요.'],
 ['여수 오동도','여수 엑스포역','배차 시간에 맞춰 섬 산책을 줄이고 역까지 이동할 시간을 남겨두세요.'],
 ['경주 첨성대','경주 계림','햇빛이 강하면 첨성대 주변을 먼저 보고 숲길에서 쉬어 가세요.'],
 ['통영 강구안','통영 서피랑','항구에서 출발해 계단을 오르는 코스예요. 경사가 부담되면 항구에 머무세요.'],
 ['제주 용두암','제주 용연구름다리','바람이 강하면 해안 가장자리를 피하고 다리 입구에서 계곡을 감상하세요.']
]
if(alternatives.length!==areas.length)throw Error('Missing region')
areas.forEach(([region,a,b,tip],i)=>{
 const [c,d,advice]=alternatives[i]
 const slug=regionPaths[i]
 extra[slug]=[region+' 나들이 · '+a+'에서 '+b+'까지',tip,
 `<article><h2>추천 동선</h2><ol><li>${mapLink(a)}</li><li>${mapLink(b)}</li></ol><p>${regionNotes[i]}</p>
 <p>출발 전에 지도에서 이동 경로와 각 장소의 운영 여부를 확인하세요.</p>
 </article><article><h2>다른 코스</h2><ol><li>${mapLink(c)}</li><li>${mapLink(d)}</li></ol><p>${advice}</p></article><p>두 코스 모두 추천 동선이며 실시간 혼잡도는 제공하지 않아요.</p><button id="sendTrip">코스 공유</button>
 <h2>다른 지역 둘러보기</h2><p>${areas.map(([name],n)=>n===i?'':'<a href="/'+regionPaths[n]+'">'+name+'</a>').filter(Boolean).join(' · ')}</p><a href="/regions">전국 나들이 목록 →</a>`]
})
paths.push(...additional.map(p=>p.path.slice(1)),...regionPaths)
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(path=>'<url><loc>https://odigallae.com/'+path+'</loc></url>').join('\n')+'</urlset>')
for(const [slug,[name,desc,body]] of Object.entries(extra)){
 const script=/^(walk|region)-/.test(slug)?'trip':slug
 const page=calendarPage.replace(/<main[^>]*>[\s\S]*?<\/main>/,()=>`<main class="wrap planner"><h1>${name}</h1><p>${desc}</p>${body}</main>`).replace('class="active" aria-current="page"','').replace('data-tab="'+slug+'"','class="active" aria-current="page"').replace('/events.js','/'+script+'.js?v='+createHash('sha256').update(readFileSync('dist/'+script+'.js')).digest('hex').slice(0,12))
 writeFileSync('dist/'+slug+'.html',script==='trip'?page.replace('</head>','<script defer src="/popular.js?v=1"></script></head>'):page)
}
for(const [i,slug] of [...paths,'privacy'].entries()){
  const file='dist/'+(slug||'index')+'.html',url=base+slug
  let raw=readFileSync(file,'utf8').replace('</head>','<script defer src="/stats.js?v=guide4"></script></head>')
  if(slug!=='privacy')raw=raw.replace('<head>', '<head><script defer src="/trend.js?v=2"></script><script defer src="/walks.js?v=36"></script><script defer src="/city-data.js?v='+cityVersion+'"></script>'+(slug==='seoul'?'<script defer src="/vendor/leaflet.js"></script>':''))
  if(slug==='seoul')raw=raw.replace('wrap planner','wrap planner cityPage')
    .replace('<h1>서울 121곳 실시간 혼잡도</h1><p>'+extra.seoul[1]+'</p>', '<div class="cityHero"><span>서울시 인구 데이터 · 121곳</span><h1>서울 실시간 혼잡도</h1><p>'+extra.seoul[1]+'</p></div>')
    .replace('<head>','<head><script>window.cityStops='+JSON.stringify(locations.map(p=>p.steps))+'</script><script defer src="/visits.js?v=48"></script>')
  if(slug!=='privacy')raw=raw.replace('</head>','<link rel="stylesheet" href="/tools.css?v=guide4"></head>')
  if(slug!=='privacy')raw=raw.replace('</head>','<script defer src="/'+shareFile+'" data-key="'+(key||'')+'"></script></head>').replace('src="/events.js"','src="/'+eventFile+'"')
  const p=slug==='privacy'?null:locations[i-2], plan=p&&plans[p.id]
  let title,description
  if(!slug){
    title='어디갈래? | 주말 나들이·데이트 코스 추천'
    description='서울 121곳의 실시간 혼잡도를 비교하고 동행과 예산에 맞는 산책·데이트 코스를 추천받고, 비 오는 날 갈 만한 실내 명소와 무료 전시·공연, 축제 일정을 확인하세요.'
    raw=raw.replace('<div id="list" aria-live="polite"></div>','<div id="list" aria-live="polite">'+directory.slice(0,8).map(staticCard).join('')+'</div>')
      .replace('<div id="next-list" class="continuation"></div>','<div id="next-list" class="continuation">'+directory.slice(8).map(staticCard).join('')+'</div>')
      .replace('<h2 id="title"></h2>','<h2 id="title">서울 추천 장소</h2>')
  }else if(p){
    title=p.name+' '+plan[1]+'분 산책 코스 · '+p.station+' 주변 가볼 만한 곳 | 어디갈래?'
    description=p.steps.join(' → ')+'. '+p.name+'의 '+p.when+' 추천 동선과 방문 팁, 비 오는 날 들를 '+plan[4]+' 정보까지 확인하세요.'
    const c=credits[p.id]
    raw=raw.replace('</article>',`<small>사진 · <a href="${esc(c.url)}" rel="noreferrer" target="_blank">${esc(c.author)}</a> · <a href="${esc(c.terms)}" rel="noreferrer" target="_blank">${esc(c.license)}</a> · 공유용 사진은 원본을 잘라 크기를 조정했습니다.</small></article>`)
  }else if(extra[slug]){title=extra[slug][0]+' | 어디갈래?';description=extra[slug][1]
  }else if(slug==='events'){
    title='이번 주말 서울 축제와 무료 전시·공연 일정 | 어디갈래?'
    description='서울에서 이번 토요일과 일요일에 열리는 행사와 무료로 즐길 전시·공연을 모았어요. 행사 기간, 장소, 관람료와 공식 예약 안내를 확인하세요.'
  }else{
    title='개인정보와 광고 안내 | 어디갈래?'
    description='어디갈래의 브라우저 저장 정보, 외부 지도와 날씨 서비스, 광고 쿠키 및 맞춤 광고 설정을 안내합니다.'
  }
  const image=base+'og/odigallae.jpg'
  const alt='어디갈래? 주말 나들이 · 데이트 코스 추천'
  const img={'@type':'ImageObject',url:image,width:1200,height:630,caption:alt}

  const page={'@type':slug==='events'||!slug?'CollectionPage':'WebPage','@id':url+'#page',url,name:title,description,inLanguage:'ko-KR',primaryImageOfPage:img,isPartOf:{'@id':siteId}}
  if(p)page.about={'@type':'Place',name:p.name,geo:{'@type':'GeoCoordinates',latitude:p.lat,longitude:p.lng}}
  if(!slug)page.mainEntity={'@type':'ItemList',itemListElement:directory.map((place,n)=>({'@type':'ListItem',position:n+1,url:base+place.path.slice(1),name:place.name}))}
  const schema={'@context':'https://schema.org','@graph':[{'@type':'WebSite','@id':siteId,url:base,name:brand,alternateName:'어디갈래',inLanguage:'ko-KR'},page]}
  const og={title,description,url,type:'website',locale:'ko_KR',site_name:brand,image,'image:type':'image/jpeg','image:width':'1200','image:height':'630','image:alt':alt}
  const tw={card:'summary_large_image',title,description,image,'image:alt':alt}
  const tags=[...(slug ? [] : ['<meta name="google-site-verification" content="WqKpkdxiFAL3a7UnJiTx3b21yY9jtYUNU631NeMbxQs">','<meta name="naver-site-verification" content="720824cacc0c336ce96517e154a4fd8458232747">']),`<title>${esc(title)}</title>`,`<meta name="description" content="${esc(description)}">`,`<link rel="canonical" href="${url}">`,'<meta name="robots" content="max-image-preview:large">',
    ...Object.entries(og).map(([name,v])=>`<meta property="og:${name}" content="${esc(v)}">`),
    ...Object.entries(tw).map(([name,v])=>`<meta name="twitter:${name}" content="${esc(v)}">`),
    '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>'].join('\n')
  raw=raw.replace(/<title>.*?<\/title>|<link rel="canonical"[^>]*>|<meta name="description"[^>]*>/g,'')
  writeFileSync(file,raw.replace(/<head>/,()=>'<head>\n'+tags+'\n').replace(/<meta charset="utf-8">/,'').replace('<head>','<head><meta charset="utf-8">'))
}
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n')
