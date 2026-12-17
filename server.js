const http=require('node:http'), fs=require('node:fs'), path=require('node:path')
const root=path.resolve('public')
const server=http.createServer((req,res)=>{
 const url=req.url.split('?')[0]
 const fail=code=>{res.writeHead(code);res.end()}
 res.setHeader('Cache-Control','no-store')
 
 const cloud=!!process.env.RENDER_EXTERNAL_HOSTNAME
 const host=cloud?process.env.RENDER_EXTERNAL_HOSTNAME:'127.0.0.1:'+req.socket.localPort
 if(url==='/healthz'){res.writeHead(200);return res.end('ok')}
 if(req.headers.host!==host)return fail(403)
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Referrer-Policy','no-referrer')
 if(req.method==='POST'&&req.headers.origin!==(cloud?'https://':'http://')+host)return fail(403)
 if(!['GET','HEAD'].includes(req.method)&&!url.startsWith('/api/')&&url!=='/scan')return fail(405)

 if(url==='/scan'||url==='/js/config.js'||url.startsWith('/api/'))return require('./providers')(req,res,fail,url)

 const file=path.resolve(root,'.'+(url==='/'?'/index.html':url))
 if(!file.startsWith(root+path.sep))return fail(403)
 const type={'.js':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'}[path.extname(file)]
 if(!type)return fail(404)
 fs.readFile(file,(err,data)=>{
  if(err)return fail(404)
  res.setHeader('Content-Type',type+'; charset=utf-8');res.end(data)
 })
})
if(require.main===module) server.listen(Number(process.env.PORT)||4418,process.env.RENDER_EXTERNAL_HOSTNAME?'0.0.0.0':'127.0.0.1',()=>console.log('Listening on port '+server.address().port))
module.exports=server
