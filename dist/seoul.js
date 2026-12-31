document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icons[i.dataset.i]||'')
const data={},board=document.getElementById('board'),statusLine=document.getElementById('progress')
const levels=['여유','보통','약간 붐빔','붐빔']
function paint(){
 board.replaceChildren()
 const rows=Object.values(data)
 statusLine.textContent='서울시 주요 장소 '+rows.length+'곳'
 for(const r of rows){
 const a=document.createElement('a')
 a.href='https://map.kakao.com/link/search/'+encodeURIComponent(r.area)
 a.textContent=r.id+' · '+r.area+' · '+(levels[r.level]||'관측 대기')
 const box=document.createElement('article');box.append(a);board.append(box)
 }}
async function load(batch){
 try{const res=await fetch('/api/crowds?batch='+batch);Object.assign(data,await res.json());paint()}catch{}
}
Promise.all(Array.from({length:2},async(_,i)=>{for(let n=i;n<8;n+=2)await load(n)}))
