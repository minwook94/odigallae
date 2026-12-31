document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icons[i.dataset.i]||'')
const regionPicker=document.querySelector('#region')
function showRegion(){
 regionPicker.value=[...regionPicker.options].some(o=>o.value===location.hash.slice(1))?location.hash.slice(1):''
 document.querySelectorAll('[data-area]').forEach(a=>a.hidden=!!regionPicker.value&&a.dataset.area!==regionPicker.value)
}
regionPicker.onchange=()=>{history.replaceState(null,'',regionPicker.value?'#'+regionPicker.value:'/regions');showRegion()}
window.addEventListener('hashchange',showRegion)
showRegion()
