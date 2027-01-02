// Each row contains only public congestion levels for one of nine district batches.
export async function onRequestGet({env,request}){
 const id=Number(new URL(request.url).searchParams.get('poi'))
 if(!Number.isInteger(id)||id<1||id>131)return Response.json([],{status:400})
 const part=(id-1)>>4, hour=Math.floor(Date.now()/3600000)
 try{
   const {results}=await env.VOTES.prepare('SELECT hour, levels FROM crowd_hours WHERE part=? AND hour BETWEEN ? AND ? ORDER BY hour').bind(part,hour-11,hour).all()
   const samples=[]
   for(const r of results){
     const value=JSON.parse(r.levels)[id]
     if(Number.isInteger(value)&&value>=0&&value<=3)samples.push([r.hour,value])
   }
   return Response.json(samples,{headers:{'Cache-Control':'public, max-age=180'}})
 }catch{return Response.json([],{status:503})}
}
