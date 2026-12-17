const assert=require('node:assert/strict'), fs=require('fs')
const hospitals=require('./public/data/hospitals.json').filter(h=>h.id.startsWith('LKO-'))
const directory=fs.readFileSync('public/data/pmjay-official.json','utf8')
const vm=require('vm'), ctx={URL,AbortController,setTimeout,clearTimeout,haversineKm:()=>0.35,fetch:async()=>({ok:true,json:async()=>({code:'Ok',distances:[[0,375.7]]})})}
vm.runInNewContext(fs.readFileSync('public/js/directions.js','utf8'),ctx)
async function test(){
assert.equal(hospitals.length,8)
const coords={lat:26.8467,lng:80.9462}, names=new Set()
for(const h of hospitals){
 assert.ok(ctx.validPoint(h)&&h.snapshotId&&directory.includes(String(h.snapshotId)),h.id)
 const u=new URL(ctx.directionsUrl(h,{coords}))
 assert.equal(u.searchParams.get('origin'),'26.846700,80.946200')
 const name=u.searchParams.get('destination')
 assert.match(name,/Lucknow/)
 names.add(name)
}
assert.equal(names.size,8)
assert.equal(ctx.directionsOrigin({coords:{lat:95,lng:80}}),null)
const h={...hospitals[4]}
await ctx.attachRoadDistances([h],coords)
assert.equal(ctx.bestDistance(h,coords).km,0.3757)
assert.equal(ctx.bestDistance(h,{...coords,lat:26.85}).kind,'straight')
assert.equal(ctx.bestDistance({...h,lng:81},coords).kind,'straight')
h.roadAt=0
assert.equal(ctx.bestDistance(h,coords).km,0.35)
console.log('PASS | 8 named links and snapshot references, invalid GPS, mocked route, moved endpoints, expired cache')
}
test().catch(e=>{console.error(e);process.exitCode=1})
