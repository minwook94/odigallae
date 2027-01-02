import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {runInNewContext as evaluate} from 'node:vm'
import {onRequestGet as health} from '../functions/api/health.js'
import {onRequestGet as crowds} from '../functions/api/crowds.js'
const source=file=>read(file,'utf8')
const data=(file,name)=>evaluate(source('dist/'+file+'.js')+';'+name,{})
const city=data('city-data','cityAreas')
const ids=new Set(city.map(r=>r[0]))
assert.equal(ids.size,121)
assert.equal(city.length,121)
const homes=JSON.parse(source('dist/app.js').match(/const mainPois=(\[.*?\])/)[1])
const courses=new Set([...homes,...data('walks','walkData').map(t=>t[0])])
assert.equal(courses.size,48)
for(const id of courses)assert(ids.has(id))
const urls=[...source('dist/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
assert.equal(urls.length,new Set(urls).size)
for(const url of urls){
 const path=new URL(url).pathname.slice(1)||'index'
 const html=source('dist/'+path+'.html')
 assert.equal(html.match(/rel="canonical"/g)?.length,1,path)
 assert(html.includes('href="'+url+'"'),path)
 if(path.startsWith('region-'))assert.equal(html.match(/map.kakao.com\/link\/search/g)?.length,4)
}
assert.equal((await health().json()).status,'ok')
globalThis.caches={default:{match:async()=>null,put:async()=>{}}}
let calls=0
globalThis.fetch=async()=>{calls++;throw Error('offline')}
const get=(batch,db)=>crowds({env:{SEOUL_API_KEY:'test',VOTES:db},request:new Request('https://example.org/api/crowds?batch='+batch),waitUntil(){}})
assert.equal((await get('9')).status,400)
const db=expires=>({prepare(){return {bind(){return this},run:async()=>({meta:{changes:1}}),first:async()=>({expires,payload:JSON.stringify({1:{id:1,stamp:Date.now()-60000,level:0},2:{id:2,stamp:Date.now()-4800000,level:1}})})}}})
await get(0,db(Date.now()+30000));assert.equal(calls,0)
const fallback=await (await get(0,db(0))).json()
assert(fallback[1].retained);assert(!fallback[2])
assert.equal(calls,16)
console.log('PASS',urls.length,'canonical pages,',ids.size,'areas,',courses.size,'courses, cache and failure cases')
