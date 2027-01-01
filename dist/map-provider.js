// 도메인 제한을 적용한 카카오맵 Web SDK용 JavaScript 키만 사용하세요.
const siteKakaoKey=''
let kakaoMap,kakaoPins=[],kakaoLoader,mapSequence=0,mapList=[],mapFailure=false
function localKey(){try{return localStorage.getItem('odi-kakao-js')||''}catch{return ''}}
function mapSettings(){
 show(`<div class="inside guide"><h2>${ico('Map')}카카오맵 연결</h2>
 <p>카카오디벨로퍼스에서 카카오맵 사용을 켜고, 아래 주소를 JavaScript SDK 도메인으로 등록하세요.</p><p class="notice">${location.origin}</p>
 <p><a href="https://developers.kakao.com/" target="_blank" rel="noreferrer">카카오디벨로퍼스</a> · <a href="https://apis.map.kakao.com/web/guide/" target="_blank" rel="noreferrer">공식 설정 안내</a></p>
 <label>웹용 JavaScript 키<input id="kakao-input" autocomplete="off" maxlength="32" spellcheck="false" placeholder="32자리 JavaScript 키"></label><small>이 브라우저에만 저장되며 지도 로딩 시 카카오로 전송됩니다. REST API 키, 어드민 키, 시크릿은 입력하지 마세요.</small>
 <small id="key-error" role="alert"></small>
 <div class="buttons">${localKey()?'<button class="secondary" data-act="resetKey">저장한 키 삭제</button>':''}<button class="primary" data-act="connect">저장하고 지도 보기</button></div></div>`)
}
function changeKey(reset){
 const key=reset?'':$('#kakao-input').value.trim()
 if(!reset&&!/^[a-f0-9]{32}$/i.test(key)){$('#key-error').textContent='JavaScript 키 32자리를 다시 확인해 주세요.';return}
 try{
 if(reset)localStorage.removeItem('odi-kakao-js')
 else localStorage.setItem('odi-kakao-js',key)
 }catch{$('#key-error').textContent='이 브라우저에서 저장이 제한되어 있어요.';return}
 const url=new URL(location.href);url.hash='map';history.replaceState(null,'',url);location.reload()
}
function loadSDK(key){
 if(kakaoLoader)return kakaoLoader
 kakaoLoader=new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>reject(Error('timeout')),9500)
 const script=document.createElement('script')
 script.src='https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&appkey='+encodeURIComponent(key)
 script.onload=()=>{try{window.kakao.maps.load(()=>{clearTimeout(timer);resolve(window.kakao.maps)})}catch(e){clearTimeout(timer);reject(e)}}
 script.onerror=()=>{clearTimeout(timer);reject(Error('sdk'))}
 document.head.append(script)
 })
 return kakaoLoader
}
function kakaoLayer(K,list,refit){
 function paint(){
 kakaoPins.forEach(pin=>pin.setMap(null))
 const projection=kakaoMap.getProjection()
 const pos=p=>new K.LatLng(p.lat,p.lng)
 kakaoPins=pinGroups(mapList,p=>projection.containerPointFromCoords(pos(p))).map(g=>{
 const node=pinButton(g,items=>{
 const bounds=new K.LatLngBounds()
 items.forEach(p=>bounds.extend(pos(p)))
 kakaoMap.setBounds(bounds,50,50,50,50)
 })
 return new K.CustomOverlay({position:pos(g.items[0]),content:node,clickable:true,xAnchor:.5,yAnchor:.5,map:kakaoMap})
 })
 }
 if(!kakaoMap){
 kakaoMap=new K.Map($('#kakao-canvas'),{center:new K.LatLng(37.55,127),level:8,scrollwheel:false})
 kakaoMap.addControl(new K.ZoomControl(),K.ControlPosition.RIGHT)
 K.event.addListener(kakaoMap,'idle',paint)
 }
 kakaoMap.relayout()
 if(refit&&list.length){
 const bounds=new K.LatLngBounds()
 list.forEach(p=>bounds.extend(new K.LatLng(p.lat,p.lng)))
 if(list.length===1){kakaoMap.setLevel(4);kakaoMap.setCenter(new K.LatLng(list[0].lat,list[0].lng))}
 else kakaoMap.setBounds(bounds,48,48,48,48)
 }
 paint()
}
async function drawMap(list,force=false){
 const signature=list.map(p=>p.id).join(',')
 const refit=force||signature!==mapSignature
 mapSignature=signature
 const seq=++mapSequence,key=localKey()||siteKakaoKey
 mapList=list
 if(key&&!mapFailure){
 $('#mapNote').textContent='카카오맵을 불러오는 중이에요.'
 try{
 const K=await loadSDK(key)
 if(seq!==mapSequence||tab!=='map')return
 $('#map').hidden=true;$('#kakao-canvas').hidden=false
 kakaoLayer(K,list,refit);$('#mapNote').textContent=pinHelp;return
 }catch{
 if(seq!==mapSequence||tab!=='map')return
 mapFailure=true
 }
 }
 $('#kakao-canvas').hidden=true;$('#map').hidden=false
 leafletMap(list,refit||mapFailure)
 if(mapFailure)$('#mapNote').innerHTML='카카오맵 연결에 실패해 기본 지도를 표시해요. <button class="textlink" data-act="settings">키와 도메인 확인</button>'
}
let adjustTimer
window.addEventListener('resize',()=>{
 if(tab==='map') {clearTimeout(adjustTimer);adjustTimer=setTimeout(()=>{if(tab==='map')drawMap(mapList)},180)}
})
