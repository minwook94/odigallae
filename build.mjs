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
const paths=['','events',...plans.map(row=>row[0])]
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
