const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
for(const file of ['guide.js',...fs.readdirSync('public/js').map(x=>'js/'+x)]) new vm.Script(fs.readFileSync('public/'+file,'utf8'),{filename:file})
process.env.GROQ_API_KEY='test-only-credential'
process.env.RENDER_EXTERNAL_HOSTNAME='demo.onrender.com'
const server=require('./server')
const http=require('node:http')
const request=(path,body,origin='https://demo.onrender.com')=>new Promise((resolve,reject)=>{
 const r=http.request({host:'127.0.0.1',port:server.address().port,path,method:body?'POST':'GET',headers:{Host:'demo.onrender.com',Origin:origin,'Sec-Fetch-Site':'same-origin','Content-Type':path==='/scan'?'image/jpeg':'application/json'}},res=>{
 let str='';res.on('data',c=>str+=c);res.on('end',()=>resolve([res.statusCode,str]))
 });r.on('error',reject);r.end(body)
})
global.fetch=async(url,opt)=>{
 assert.ok(url.startsWith('https://api.groq.com/openai/v1/'))
 assert.equal(opt.headers.Authorization,'Bearer test-only-credential')
 return Response.json({choices:[{message:{content:'DEMO'}}],data:[{id:'openai/gpt-oss-20b'}]})
}
server.listen(0,'127.0.0.1',async()=>{
 try{
 for(const path of ['/healthz','/','/dashboard.html','/guide.js','/js/config.js','/api/models']){
  const [status,text]=await request(path);assert.equal(status,200,path);assert(!text.includes(process.env.GROQ_API_KEY))
 }
 const chat='/api/chat/completions',payload=JSON.stringify({model:'openai/gpt-oss-20b',messages:[{role:'user',content:'Demo'}]})
 assert.equal((await request(chat,payload,'https://other.example'))[0],403)
 assert.equal((await request(chat,'{}'))[0],400)
 assert.equal((await request(chat,payload))[0],200)
 assert.equal((await request('/api/search'))[0],404)
 assert.deepEqual(await request('/scan',fs.readFileSync('public/sample.jpg')),[200,'DEMO'])
 for(let i=0;i<20;i++)await request('/api/models')
 assert.equal((await request('/api/models'))[0],429)
 const ctx={URL,groqFetch:async()=>Response.json({choices:[{message:{content:JSON.stringify([{url:'https://nha.gov.in/'},{url:'https://unseen.example/'}]),executed_tools:[{output:'https://nha.gov.in/'}]}}]})}
 vm.runInNewContext(fs.readFileSync('public/js/groqSearch.js','utf8'),ctx)
 assert.equal((await ctx.groqSearch('test')).results.length,1)
 console.log('PASS | simulated Render host, config, mocked Groq chat, sources, vision, limits and rejected origins')
 }finally{server.close()}
})
