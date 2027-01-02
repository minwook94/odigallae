(()=>{
 document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icons[el.dataset.i]||'')
 document.getElementById('sendTrip').onclick=()=>window.openOdiShare()
 const route=document.querySelector('[data-route]')
 if(!route)return
 const id=1000+Number(route.dataset.route),key='odi-places',save=document.getElementById('bookmark')
 const read=()=>{try{const v=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(v))return v}catch{}return []}
 function sync(){
   const items=read(),on=items.includes(id)
   save.textContent=on?'저장 취소':'저장하기'
   save.setAttribute('aria-pressed',String(on))
   document.getElementById('count').textContent=items.length||''
 }
 sync()
 save.onclick=()=>{
   const items=read(),on=items.includes(id)
   try{localStorage.setItem(key,JSON.stringify(on?items.filter(n=>n!==id):[id,...items]))}
   catch{save.textContent='브라우저 저장소를 확인해 주세요';return}
   if(!on)recordCourse(id,'save')
   sync()
 }
 window.addEventListener('storage',sync)
 window.addEventListener('DOMContentLoaded',()=>recordCourse(id,'open'))
})()
