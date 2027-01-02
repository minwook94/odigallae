(()=>{
const base='https://odigallae.com',key=document.currentScript.dataset.key
const box=document.createElement('dialog')
box.className='send-box'
box.setAttribute('aria-labelledby','send-title')
box.innerHTML=`<div class="inside"><button class="close" aria-label="공유 닫기">×</button><h2 id="send-title">공유하기</h2><p></p><div class="send-actions"><button class="talk">카카오톡</button><button class="copy-url">링크 복사</button><button class="system-share">다른 앱으로 공유</button></div><input aria-label="공유 주소" readonly><small role="status"></small></div>`
document.body.append(box)
const q=s=>box.querySelector(s),status=s=>q('small').textContent=s
let payload,sdk
function load(){
 if(!key)return Promise.reject()
 if(!sdk)sdk=new Promise((resolve,reject)=>{
 const s=document.createElement('script')
 s.src='https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js'
 s.integrity='sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj'
 s.crossOrigin='anonymous'
 s.onload=()=>{try{if(!window.Kakao.isInitialized())window.Kakao.init(key);resolve()}catch{reject()}}
 s.onerror=reject;document.head.append(s)
 })
 return sdk
}
function page(){
 const url=new URL(location.pathname,base)
 if(location.pathname==='/seoul'&&/^#(poi[0-9]{1,3}|courses)$/.test(location.hash))url.hash=location.hash
 if(location.pathname==="/regions" &&/^#r[0-9]{1,2}$/.test(location.hash))url.hash=location.hash
 if(location.pathname==="/meet"&&/^#poll=[a-f0-9-]{36}$/.test(location.hash))url.hash=location.hash
 if(location.pathname==='/events'||location.pathname==='/events.html'){
  url.pathname='/events';url.hash=location.hash
 }else if(location.hash==='#map')url.hash='map'
 if(location.pathname==='/'&&/^#vote=[a-f0-9-]{36}$/.test(location.hash))url.hash=location.hash
 if(location.hash==='#saved')url.pathname='/'
 return {title:location.hash==='#map'?'어디갈래? 서울 지도':document.title,url:url.href,text:document.querySelector('meta[name="description"]')?.content||''}
}
window.openOdiShare=data=>{
 payload=data||page()
 q('p').textContent=payload.title;q('input').value=payload.url
 q('.system-share').hidden=!navigator.share
 q('.talk').disabled=true
 status('링크를 복사하거나 공유할 앱을 선택하세요.')
 box.showModal()
 load().then(()=>{q('.talk').disabled=false}).catch(()=>{sdk=null;status('카카오톡을 불러오지 못했어요. 링크를 복사해 주세요.')})
}
q('.close').onclick=()=>box.close()
box.addEventListener('click',e=>{if(e.target===box)box.close()})
q('input').onclick=e=>e.target.select()
q('.copy-url').onclick=async()=>{
 try{await navigator.clipboard.writeText(payload.url);status('링크를 복사했어요. 대화창에 붙여넣으세요.')}
 catch{q('input').select();status('선택된 주소를 직접 복사해 주세요.')}
}
q('.system-share').onclick=async()=>{try{await navigator.share(payload)}catch(e){if(e.name!=='AbortError')status('공유할 수 없어요. 링크를 복사해 주세요.')}}
q('.talk').onclick=()=>{
 const link={webUrl:payload.url,mobileWebUrl:payload.url}
 try{window.Kakao.Share.sendDefault({objectType:'feed',content:{title:payload.title,description:payload.text.slice(0,150),imageUrl:base+'/og/odigallae.jpg',link},buttons:[{title:'어디갈래에서 보기',link}]})}
 catch{status('카카오톡을 열지 못했어요. 링크를 복사해 주세요.')}
}
document.querySelector('#send-page').onclick=()=>window.openOdiShare()
})()
