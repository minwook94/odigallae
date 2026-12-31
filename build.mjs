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
for(const file of ['visit.css','app.js','placement.js','visits.js']){
  const token=createHash('sha256').update(readFileSync('dist/'+file)).digest('hex').slice(0,12)
  const named=file.replace(/\.(js|css)$/, '.'+token+'.$1')
  writeFileSync('dist/'+named,readFileSync('dist/'+file))
  output=output.replace('"'+file+'"','"'+named+'"')
}
writeFileSync('dist/index.html',output.replace('<!-- six -->',ad(6)).replace('<!-- twelve -->',ad(12)))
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
      <h2>주변 혼잡도</h2><div id="visit-live"></div>
      <div class="buttons"><a class="secondary" href="${search(p.name)}" target="_blank" rel="noreferrer">카카오맵</a><button class="primary" data-act="fixed" data-id="${p.id}">이 코스 보기</button></div>
      <div class="more"><span id="visit-share"></span><button data-act="pick">맞춤 코스 뽑기</button></div>
    </article>${ad(0)}</main>`
  const pageHtml=output.replace('<main>',detail+'<div hidden>').replace('</section></main>','</section></div>')
    .replace('<title>', '<link rel="canonical" href="https://odigallae.com/'+slug+'"><title>').replaceAll('href="#','href="/#').replace('href="assets/hero.webp"','href="'+p.src+'"')
    .replace(/<title>.*?<\/title>/,'<title>'+p.name+' '+minutes+'분 산책 코스와 실내 대안 | 어디갈래?</title>')
    .replace(/<meta name="description".*?>/,'<meta name="description" content="'+walk+'">')
  writeFileSync('dist/'+slug+'.html',pageHtml)
}
const paths=['','events',...plans.map(row=>row[0]),'meet']
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(path=>'<url><loc>https://odigallae.com/'+path+'</loc></url>').join('\n')+'</urlset>')

const calendar=readFileSync('dist/calendar.fragment','utf8')
const calendarPage=output.replace(/<main>[\s\S]*?<\/main>/,()=>calendar)
  .replaceAll('href="#','href="/#')
  .replace(/<title>.*?<\/title>/,'<title>이번 주말 서울 축제와 무료 전시·공연 | 어디갈래?</title>')
  .replace(/<meta name="description".*?>/,'<meta name="description" content="이번 주말 서울 축제와 무료 전시, 공연을 날짜와 장소별로 확인하세요.">')
  .replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')
  .replace(/<link rel="preload" href="assets\/hero.webp".*?>/,'')
  .replace(/<button data-act="pick">.*?<\/button>/,'<a href="/#pick"><i data-i="Dices"></i>코스 뽑기</a>')
  .replace(/<button data-act="search".*?<\/button>/,'<a href="/#search" aria-label="장소 검색"><i data-i="Search"></i></a>')
  .replace('data-tab="events"','class="active" aria-current="page"')
  .replace(/<button data-act="credits">.*?안내<\/button>/,'<a href="/">서울 추천 장소</a>')
  .replace('</head>','<link rel="canonical" href="https://odigallae.com/events"><link rel="stylesheet" href="/events.css"><script defer src="/icons.js"></script><script defer src="/events.js"></script></head>')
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
const staticCard=(p)=>`<article class="card"><a class="openCard" href="/${plans[p.id][0]}"><span class="picture"><img src="${p.src}" loading="lazy" alt="${esc(p.name)}"></span><span class="cardTitle">${esc(p.name)}</span><span class="loc">${p.gu} · ${p.station}</span><span class="duration">${plans[p.id][1]}분 산책</span></a></article>`
const extra={meet:['지하철 중간지점 찾기','출발역 2~4곳을 입력하고 정거장 수와 환승 횟수로 서울 약속 장소 세 곳을 비교하세요.',`<form id="finder">${[1,2,3,4].map((n,i)=>'<label>출발역 '+n+(i>1?' (선택)':'')+'<input autocomplete="off" list="stations" placeholder="'+['신촌','잠실','사당','노원'][i]+'" '+(i<2?'required':'')+'></label>').join('')}<datalist id="stations"></datalist><button>중간지점 찾기</button></form><p>수도권 1~9호선 일부 구간 기준 · 환승 1회를 3정거장으로 계산해 가장 부담이 큰 사람의 점수가 낮은 순으로 골라요. 급행·대기·실제 소요 시간은 반영하지 않아요.</p><div id="results" aria-live="polite"></div><div id="poll"></div>`]}
for(const [slug,[name,desc,body]] of Object.entries(extra)){
 const page=calendarPage.replace(/<main[^>]*>[\s\S]*?<\/main>/,()=>`<main class="wrap planner"><h1>${name}</h1><p>${desc}</p>${body}</main>`).replace('class="active" aria-current="page"','').replace('/events.js','/'+slug+'.js')
 writeFileSync('dist/'+slug+'.html',page)
}
for(const [i,slug] of [...paths,'privacy'].entries()){
  const file='dist/'+(slug||'index')+'.html',url=base+slug
  let raw=readFileSync(file,'utf8').replace('</head>','<script defer src="/stats.js"></script></head>')
  if(slug!=='privacy')raw=raw.replace('</head>','<link rel="stylesheet" href="/tools.css"></head>').replace(slug?'</main>':'<section class="wrap directory">',m=>'<div class="wrap explore"><a href="/meet">중간지점 찾기</a><a href="/events">주말 행사 보기</a></div>'+m)
  if(slug!=='privacy')raw=raw.replace('</head>','<script defer src="/'+shareFile+'" data-key="'+(key||'')+'"></script></head>').replace('src="/events.js"','src="/'+eventFile+'"')
  const p=slug==='privacy'?null:locations[i-2], plan=p&&plans[p.id]
  let title,description
  if(!slug){
    title='어디갈래? | 주말 나들이·데이트 코스 추천'
    description='이번 주말 어디 갈까? 동행과 예산에 맞는 산책·데이트 코스를 추천받고, 비 오는 날 갈 만한 실내 명소와 무료 전시·공연, 축제 일정을 확인하세요.'
    raw=raw.replace('<div id="list" aria-live="polite"></div>','<div id="list" aria-live="polite">'+locations.slice(0,6).map(staticCard).join('')+'</div>')
      .replace('<div id="next-list" class="continuation"></div>','<div id="next-list" class="continuation">'+locations.slice(6).map(staticCard).join('')+'</div>')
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
  if(!slug)page.mainEntity={'@type':'ItemList',itemListElement:locations.map((place,n)=>({'@type':'ListItem',position:n+1,url:base+plans[n][0],name:place.name}))}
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
