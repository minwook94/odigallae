const crowdText=[
 '사람 사이에 공간이 넉넉해요. 일행과 나란히 걷거나 잠시 멈춰 주변을 둘러보기 좋은 편이에요.',
 '지나는 사람이 꾸준히 있지만 대체로 원하는 속도로 걸을 수 있어요. 인기 있는 입구나 포토존에는 사람이 모일 수 있어요.',
 '좁은 길이나 교차로에서 걷는 속도가 느려질 수 있어요. 약속이 있다면 이동 시간을 조금 넉넉하게 잡으세요.',
 '사람이 많이 모여 앞사람을 따라 천천히 이동해야 할 수 있어요. 한적한 나들이를 원한다면 방문 시간을 바꾸거나 주변 장소와 비교해 보세요.'
]
function legend(){
 return '<div class="legend">'+levels.map((title,i)=>`<div class="l${i}"><b><span class="dot"></span>${title}</b><p>${crowdText[i]}</p></div>`).join('')+'</div>'
}
const seoulLink='<a target="_blank" rel="noreferrer" href="https://data.seoul.go.kr/SeoulRtd/map">서울시 실시간 지도 보기</a>'
function aboutCrowds(){
 return `<h3>같은 인원인데 왜 다르게 표시될까요?</h3>
 <p>넓은 한강공원과 좁은 골목에 같은 수의 사람이 있어도 걸을 때 느끼는 혼잡함은 달라요. 서울시는 통신 데이터로 추정한 인구를 최근 28일의 인구 패턴과 비교하고, 장소 면적과 특성도 고려해 단계를 정해요.</p>
 <h3>방문 전에 확인하세요</h3>
 <p>한 지역의 전반적인 보행 환경을 보여주는 지표예요. 특정 식당의 대기 시간이나 주차장 빈자리까지 알려주지는 않아요. 행사나 교통 통제로 현장 상황이 빠르게 달라질 수 있어요.</p>
 <p>사진은 장소를 소개하는 자료로, 촬영 당시 인파와 표시된 단계는 서로 무관해요.</p>
 <p>${seoulLink} · <a target="_blank" rel="noreferrer" href="https://data.seoul.go.kr/dataList/OA-21778/A/1/datasetView.do">서울시 인구데이터</a></p>`
}
function statusText(){
 if(!guidePage){const list=tab==='saved'?saved.map(getTrip):allTrips;return '서울시 관측 자료가 있는 장소는 '+list.filter(p=>p.live).length+'곳이에요. 예시 또는 자료가 없는 곳은 혼잡도순 정렬에서 뒤로 보내요.'}
 const count=places.filter(p=>p.live).length
 if(!count)return '현재 12곳 모두 예시입니다. 예시 값은 정렬이나 추천에 사용하지 않아요. 실제 방문 전에는 서울시 지도에서 확인해 주세요.'
 return '서울시 자료를 받은 '+count+'곳은 상세 화면에 지역명과 관측 시각을 표시해요. 관측 시각과 조회 시각에 차이가 있어요.'+(count<12?' 나머지 장소는 예시로 표시하며, 혼잡도순 정렬 시 실측 장소 뒤에 표시해요. 예시 값은 추천에 사용하지 않아요.':'')
}
function crowdGuide(){
 show(`<div class="inside guide"><h2>${ico('Users')}혼잡도 안내</h2><p class="notice">${statusText()}</p><h3>걸을 때 느끼는 혼잡도 4단계</h3>${legend()}${aboutCrowds()}<button data-act="close" class="primary">확인</button></div>`)
}
function contextCrowd(p){
 return `<div class="context l${p.level}"><div><b><span class="dot"></span> ${levels[p.level]}</b><small>${p.live?'서울시 '+p.area+' · '+p.time+' 기준':'예시 · 현재 관측값이 아니에요'}</small></div>
 <p>${crowdText[p.level]}</p><details><summary>혼잡도 4단계와 산정 기준</summary>${legend()}${aboutCrowds()}</details></div>`
}
function photoSources(){
 show(`<div class="inside guide"><h2>${ico('Camera')}사진 출처</h2><p>촬영자 이름을 누르면 원본 사진을 볼 수 있어요. 사진은 웹에 맞게 크기와 파일 형식을 조정했으며 화면 비율에 따라 일부가 잘려 보일 수 있어요. 각 사진은 표시된 이용 조건을 따릅니다.</p>
 ${[12,...places.map(p=>p.id)].map(i=>{
 const s=photos[i]
 return `<div class="credit"><img src="assets/${i===12?'hero':i}.webp" alt=""><div><b>${i===12?'메인 · 서울 야경':places[i].name}</b>
 <small><a href="${s.url}" target="_blank" rel="noreferrer" title="${s.title}">${s.author}</a> · <a href="${s.terms}" target="_blank" rel="noreferrer">${s.license}</a></small>
 <small>${s.title}</small>${i===7?'<small>2018년 5월 · <a href="https://knto.or.kr/" target="_blank" rel="noreferrer">한국관광공사</a> 제공 · 공공누리 제1유형</small>':''}</div></div>`
 }).join('')}
 <h3>산책 코스 사진 · Wikimedia Commons</h3>
 ${walkCredits.map((s,i)=>`<div class="credit"><img loading="lazy" src="${newTrips[i].src}" alt=""><div><b>${newTrips[i].name} · ${s.caption}</b><small><a href="${s.url}" target="_blank" rel="noreferrer">${s.author}</a> · <a href="${s.terms}" target="_blank" rel="noreferrer">${s.license}</a></small></div></div>`).join('')}</div>`)
}
function info(){
 show(`<div class="inside guide"><h2>데이터 출처 및 안내</h2><h3>장소별 혼잡도</h3><p>${statusText()}</p><button class="textlink" data-act="crowd">혼잡도 단계와 산정 기준</button>
 <h3>날씨와 지도</h3><p>서울 시각과 <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>의 서울 중심부 기온을 표시합니다. 서울 지도는 카카오맵 연결 시 카카오 지도를 사용하며, 연결되지 않은 경우 © OpenStreetMap 기여자의 지도를 사용합니다.</p>
 <button data-act="settings" class="textlink">카카오맵 연결 설정</button>
 <h3>추천 코스와 저장함</h3><p>추천순은 에디터 선정 순서예요. 코스는 선택한 조건과 장소의 특징을 점수로 비교해 추천해요. 예산은 참고용입니다. 방문 전 운영 시간과 비용을 확인하세요.</p><p>저장한 장소는 이 브라우저에만 보관됩니다.</p>
 <button class="textlink" data-act="credits">사진 출처와 이용 조건</button></div>`)
}
const walkCredits=[
 {
  "caption": "별마당도서관",
  "url": "https://commons.wikimedia.org/wiki/File%3AStarfield_Library.jpg",
  "author": "Republic of Korea / KOREA.NET · Lee Jeong Woo",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "흥인지문",
  "url": "https://commons.wikimedia.org/wiki/File%3AHeunginjimun%2C_Seoul.jpg",
  "author": "Tristan Surtel",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "명동대성당",
  "url": "https://commons.wikimedia.org/wiki/File%3AMyeongdong_Cathedral_front.jpg",
  "author": "Tristan Surtel",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "리움미술관",
  "url": "https://commons.wikimedia.org/wiki/File%3AMuseums_of_Seoul_-_SeoulMuseums2380.jpg",
  "author": "lumoplank",
  "terms": "https://creativecommons.org/publicdomain/zero/1.0/",
  "license": "CC0 1.0"
 },
 {
  "caption": "청계천",
  "url": "https://commons.wikimedia.org/wiki/File%3ASeoul_cheonggyecheon.jpg",
  "author": "Flickr user riNux",
  "terms": "https://creativecommons.org/licenses/by-sa/2.0/",
  "license": "CC BY-SA 2.0"
 },
 {
  "caption": "경회루",
  "url": "https://commons.wikimedia.org/wiki/File%3AGyeonghoeru%2C_Gyeongbokgung.jpg",
  "author": "Tristan Surtel",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "보신각",
  "url": "https://commons.wikimedia.org/wiki/File%3ABosingak%2C_Seoul.jpg",
  "author": "Tristan Surtel",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "돈화문",
  "url": "https://commons.wikimedia.org/wiki/File%3ADonhwamun_Gate_Changdeokgung_1.jpg",
  "author": "kallerna",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "일감호",
  "url": "https://commons.wikimedia.org/wiki/File%3AIlgam_Lake_in_the_fall.jpg",
  "author": "Konkukeditor",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "서울고속버스터미널",
  "url": "https://commons.wikimedia.org/wiki/File%3AExpress_Bus_Terminal_Seoul.jpg",
  "author": "kallerna",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "낙산성곽",
  "url": "https://commons.wikimedia.org/wiki/File%3ASeoul_Fortress_Wall%2C_Naksan.jpg",
  "author": "Rtflakfizer",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "전쟁기념관",
  "url": "https://commons.wikimedia.org/wiki/File%3AKorean_War_Memorial_Outdoor_Exhibit.jpg",
  "author": "Gary Todd",
  "terms": "https://creativecommons.org/publicdomain/zero/1.0/",
  "license": "CC0 1.0"
 },
 {
  "caption": "서울식물원",
  "url": "https://commons.wikimedia.org/wiki/File%3A20261023_Seoul_Botanic_Park_1.jpg",
  "author": "슐라",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "서울로7017",
  "url": "https://commons.wikimedia.org/wiki/File%3ASeoullo_7017_01.jpg",
  "author": "분당선M",
  "terms": "https://creativecommons.org/licenses/by-sa/3.0/",
  "license": "CC BY-SA 3.0"
 },
 {
  "caption": "신촌",
  "url": "https://commons.wikimedia.org/wiki/File%3ASeoul-Sinchon-01.jpg",
  "author": "by thelearnr",
  "terms": "https://creativecommons.org/licenses/by/2.0/",
  "license": "CC BY 2.0"
 },
 {
  "caption": "용산역광장",
  "url": "https://commons.wikimedia.org/wiki/File%3AYongsan_Station_Plaza.jpg",
  "author": "Danleo~commonswiki (추정)",
  "terms": "https://creativecommons.org/licenses/by-sa/3.0/",
  "license": "CC BY-SA 3.0"
 },
 {
  "caption": "마로니에공원",
  "url": "https://commons.wikimedia.org/wiki/File%3AMarronnier_Park_01.jpg",
  "author": "Seefooddiet",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "가로수길",
  "url": "https://commons.wikimedia.org/wiki/File%3AGarosu-gil.jpg",
  "author": "sellyourseoul",
  "terms": "https://creativecommons.org/licenses/by/2.0/",
  "license": "CC BY 2.0"
 },
 {
  "caption": "광장시장",
  "url": "https://commons.wikimedia.org/wiki/File%3AGwangjang_Market.JPG",
  "author": "ChongDae",
  "terms": "https://creativecommons.org/licenses/by-sa/3.0/",
  "license": "CC BY-SA 3.0"
 },
 {
  "caption": "덕수궁돌담길",
  "url": "https://commons.wikimedia.org/wiki/File%3ARoad_of_Deoksugung.jpg",
  "author": "Byung do jung",
  "terms": "https://creativecommons.org/licenses/by-sa/3.0/",
  "license": "CC BY-SA 3.0"
 },
 {
  "caption": "통인시장",
  "url": "https://commons.wikimedia.org/wiki/File%3ATongin_Market_2018-06-17-18-28-59.jpg",
  "author": "ChoiSojeong",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "여의도공원",
  "url": "https://commons.wikimedia.org/wiki/File%3AYeouido_Park_230722.jpg",
  "author": "Wikiwater2020",
  "terms": "https://creativecommons.org/licenses/by-sa/3.0/",
  "license": "CC BY-SA 3.0"
 },
 {
  "caption": "신용산역",
  "url": "https://commons.wikimedia.org/wiki/File%3ASinyongsan_Station_20230408_006.jpg",
  "author": "Mobius6",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "쌈지길",
  "url": "https://commons.wikimedia.org/wiki/File%3ASsamzigil_in_Insadong.jpg",
  "author": "Christian Bolz (크리스티안 볼츠)",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "광화문광장",
  "url": "https://commons.wikimedia.org/wiki/File%3AGwanghwamun_Square.jpg",
  "author": "螺钉",
  "terms": "https://creativecommons.org/licenses/by-sa/3.0/",
  "license": "CC BY-SA 3.0"
 },
 {
  "caption": "국립중앙박물관",
  "url": "https://commons.wikimedia.org/wiki/File%3ABuilding_by_the_Lake_outside_the_National_Museum_of_Korea_in_Seoul.jpg",
  "author": "Ethan Doyle White",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "뚝섬한강공원",
  "url": "https://commons.wikimedia.org/wiki/File%3ATtukseom_Hangang_Park_20260416_1.jpg",
  "author": "Motoko C. K.",
  "terms": "https://creativecommons.org/licenses/by/4.0/",
  "license": "CC BY 4.0"
 },
 {
  "caption": "망원한강공원",
  "url": "https://commons.wikimedia.org/wiki/File%3AMangwon_Hangang_Park.png",
  "author": "Brit in Seoul",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "북서울꿈의숲",
  "url": "https://commons.wikimedia.org/wiki/File%3ADreamforest_%28%EB%B6%81%EC%84%9C%EC%9A%B8_%EA%BF%88%EC%9D%98_%EC%88%B2%29_-_panoramio.jpg",
  "author": "골뱅이",
  "terms": "https://creativecommons.org/licenses/by-sa/3.0/",
  "license": "CC BY-SA 3.0"
 },
 {
  "caption": "어린이대공원",
  "url": "https://commons.wikimedia.org/wiki/File%3ASeoulChildrensGrandPark-zoo-elephant.jpg",
  "author": "Kang Byeong Kee",
  "terms": "https://creativecommons.org/licenses/by-sa/3.0/",
  "license": "CC BY-SA 3.0"
 },
 {
  "caption": "하늘공원",
  "url": "https://commons.wikimedia.org/wiki/File%3AHaneul_Park_Seoul_01.jpg",
  "author": "U2em",
  "terms": "https://creativecommons.org/licenses/by-sa/3.0/",
  "license": "CC BY-SA 3.0"
 },
 {
  "caption": "남대문시장",
  "url": "https://commons.wikimedia.org/wiki/File%3ANamdaemun_market_in_Seoul_I.jpg",
  "author": "Smiley.toerist",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "석촌호수",
  "url": "https://commons.wikimedia.org/wiki/File%3ASeokchon_Lake.jpg",
  "author": "Christophe95",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "보라매공원",
  "url": "https://commons.wikimedia.org/wiki/File%3A20241115_%EB%B3%B4%EB%9D%BC%EB%A7%A4%EA%B3%B5%EC%9B%90.jpg",
  "author": "Striker9498",
  "terms": "https://creativecommons.org/publicdomain/zero/1.0/",
  "license": "CC0 1.0"
 },
 {
  "caption": "독립문",
  "url": "https://commons.wikimedia.org/wiki/File%3AThe_Dongnimmun_Gate.jpg",
  "author": "Ethan Doyle White",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 },
 {
  "caption": "올림픽공원",
  "url": "https://commons.wikimedia.org/wiki/File%3AAutumn_in_Olympic_Park%2C_Seoul.jpg",
  "author": "Firadrn",
  "terms": "https://creativecommons.org/licenses/by-sa/4.0/",
  "license": "CC BY-SA 4.0"
 }
]
