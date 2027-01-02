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
for(const file of ['style.css','visit.css','guide.js','app.js','placement.js','visits.js']){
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
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(path=>'<url><loc>https://odigallae.com/'+path+'</loc></url>').join('\n')+'</urlset>')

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
extra.regions=['전국 주말 나들이 코스','17개 시도에서 한 곳씩 골랐어요. 지역을 선택하고 장소 이름을 누르면 카카오맵에서 위치를 확인할 수 있어요.',
 '<select id="region" aria-label="지역 선택"><option value="">전국 보기</option>'+areas.map(([name],i)=>'<option value="r'+i+'">'+name+'</option>').join('')+'</select>'+areas.map(([name,a,b,tip],i)=>'<article data-area="r'+i+'"><b>'+name+'</b><h2>'+mapLink(a)+' → '+mapLink(b)+'</h2><p>'+tip+'</p><a href="#r'+i+'">'+name+'만 보기</a></article>').join('')]
const citySrc=readFileSync('dist/city-data.js','utf8')
const cityRows=JSON.parse(citySrc.split('=')[1])
const additional=readData('walks','walkData').map(([id,[minutes,caption]])=>{
 const [,name,gu]=cityRows.find(row=>row[0]===id)
 return {name,gu,minutes,caption,path:'/seoul#poi'+id,src:'/assets/walk-'+id+'.webp'}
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
<p id="progress" role="status">서울시 121곳 · 혼잡도를 불러오는 중…</p>
<div id="board">${cityRows.map(([id,name,gu])=>'<a href="/seoul#poi'+id+'">'+esc(name)+' · '+gu+'</a>').join('')}</div>
<p id="citySource">출처 · <a href="https://data.seoul.go.kr/dataList/OA-21778/A/1/datasetView.do" target="_blank" rel="noreferrer">서울특별시 실시간 인구데이터</a> · 한국 시간 기준</p>
<p>통신 데이터로 추정한 권역별 혼잡도예요. 관측 후 75분이 지났거나 대체 자료인 경우 관측 대기로 표시하고 혼잡도 정렬에서 뒤로 보냅니다. 지역은 대표 지점 기준이에요.</p></section>`]
for(const [slug,[name,desc,body]] of Object.entries(extra)){
 const page=calendarPage.replace(/<main[^>]*>[\s\S]*?<\/main>/,()=>`<main class="wrap planner"><h1>${name}</h1><p>${desc}</p>${body}</main>`).replace('class="active" aria-current="page"','').replace('data-tab="'+slug+'"','class="active" aria-current="page"').replace('/events.js','/'+slug+'.js?v='+createHash('sha256').update(readFileSync('dist/'+slug+'.js')).digest('hex').slice(0,12))
 writeFileSync('dist/'+slug+'.html',page)
}
for(const [i,slug] of [...paths,'privacy'].entries()){
  const file='dist/'+(slug||'index')+'.html',url=base+slug
  let raw=readFileSync(file,'utf8').replace('</head>','<script defer src="/stats.js?v=guide2"></script></head>')
  if(slug!=='privacy')raw=raw.replace('<head>', '<head><script defer src="/trend.js?v=2"></script><script defer src="/walks.js?v=36"></script><script defer src="/city-data.js?v='+cityVersion+'"></script>'+(slug==='seoul'?'<script defer src="/vendor/leaflet.js"></script>':''))
  if(slug==='seoul')raw=raw.replace('wrap planner','wrap planner cityPage')
    .replace('<h1>서울 121곳 실시간 혼잡도</h1><p>'+extra.seoul[1]+'</p>', '<div class="cityHero"><span>서울시 인구 데이터 · 121곳</span><h1>서울 실시간 혼잡도</h1><p>'+extra.seoul[1]+'</p></div>')
    .replace('<head>','<head><script>window.cityStops='+JSON.stringify(locations.map(p=>p.steps))+'</script><script defer src="/visits.js?v=48"></script>')
  if(slug!=='privacy')raw=raw.replace('</head>','<link rel="stylesheet" href="/tools.css?v=guide2"></head>')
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
