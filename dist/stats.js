(()=>{
 const id='G-4PS2PTCG6X', key='odiAnalytics'
 let value
 try{value=localStorage.getItem(key)}catch{return}
 const box=document.createElement('aside')
 box.style.cssText='margin:20px auto;padding:15px;width:min(92%,760px);background:#f5f6f7;color:#454b53;border-radius:15px;text-align:center;font:14px/2 sans-serif'
 box.innerHTML=value?'방문 통계 '+(value==='yes'?'허용':'거절')+' · <button>설정 변경</button>':'방문 경로 분석을 위해 Google Analytics 쿠키를 허용할까요? <a href="/privacy">자세히</a> <button>허용</button> <button>거절</button>'
 box.querySelectorAll('button').forEach((b,i)=>{
 b.style.cssText='padding:6px 14px;border-radius:12px;background:#fff;color:#262b31;border:1px solid #ddd;margin:3px;cursor:pointer'
 b.onclick=()=>{
 if(value){localStorage.removeItem(key);for(const c of document.cookie.split(';'))if(/^_ga($|_)/.test(c.trim().split('=')[0]))document.cookie=c.split('=')[0].trim()+'=;Max-Age=0;Path=/';location.reload();return}
 localStorage.setItem(key,i?'no':'yes');location.reload()
 }
 })
 document.body.append(box)
 if(value!=='yes'||!['odigallae.com','www.odigallae.com'].includes(location.hostname))return
 window.dataLayer=window.dataLayer||[]
 function gtag(){dataLayer.push(arguments)}
 gtag('js',new Date())
 gtag('config',id,{page_location:document.querySelector('link[rel=canonical]').href,page_referrer:document.referrer?new URL(document.referrer).origin:'',cookie_domain:'none',allow_google_signals:false,allow_ad_personalization_signals:false})
 // Use fixed event names only. Never include typed queries or coordinates.
 let timer
 document.addEventListener('input',e=>{
   if(!e.target.matches('input[type=search]'))return
   clearTimeout(timer)
   if(e.target.value.trim())timer=setTimeout(()=>gtag('event','place_search'),700)
 })
 document.addEventListener('click',e=>{
   if(e.target.closest('#toggleCityMap,a[href$="#map"],[data-locate]'))gtag('event','map_select')
   else if(e.target.closest('.openCard,.guideMore,details.walk summary,[data-act="walk"]'))gtag('event','course_select')
 })
 const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.append(s)
})()
