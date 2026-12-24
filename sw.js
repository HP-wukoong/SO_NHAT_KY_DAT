const V='datso-4.8', SIZE=1172596;
const REST=['manifest.webmanifest','icon-192.png','icon-512.png'];
function tell(m){return self.clients.matchAll({includeUncontrolled:true,type:'window'}).then(cs=>cs.forEach(c=>c.postMessage(m)));}
// Tải index.html có báo tiến độ (byte thực nhận / kích thước bản mới) cho trang đang mở
async function getIndex(){
  const r=await fetch('index.html',{cache:'no-store'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  if(!r.body||!r.body.getReader){return new Response(await r.blob(),{headers:{'Content-Type':'text/html; charset=utf-8'}});}
  const rd=r.body.getReader(),parts=[];let got=0,last=0;
  for(;;){const x=await rd.read();if(x.done)break;parts.push(x.value);got+=x.value.length;const p=Math.min(.95,got/SIZE*.95);if(p-last>.03){last=p;tell({t:'upd',p:p,v:V});}}
  return new Response(new Blob(parts,{type:'text/html'}),{headers:{'Content-Type':'text/html; charset=utf-8'}});
}
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  tell({t:'upd',p:.02,v:V});
  const c=await caches.open(V),res=await getIndex();
  await c.put('index.html',res.clone());await c.put('./',res);
  await c.addAll(REST);
  await tell({t:'upd',p:1,v:V,done:true});
  await self.skipWaiting();
})());});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('datso-')===0&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting();});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const u=new URL(r.url); if(u.origin!==location.origin)return;
  if(r.mode==='navigate'||u.pathname.endsWith('.html')||u.pathname.endsWith('/')){
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res;}).catch(()=>caches.match(r).then(m=>m||caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res;})));
});
