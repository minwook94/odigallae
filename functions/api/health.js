// Liveness only. No extra upstream calls, credentials or visitor data.
export function onRequestGet(){
 return Response.json({status:'ok',service:'odigallae',time:new Date().toISOString()},
  {headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
}
