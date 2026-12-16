const {chromium}=require('playwright-core'),http=require('http'),fs=require('fs'),assert=require('assert/strict')
const version=require('./package.json').version
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 for (const file of ['original.js','bookmarks-service-worker.js']){
 const src=fs.readFileSync('js/'+file)
 const srv=http.createServer((req,res)=>req.url==='/sw.js'?res.writeHead(200,{'Content-Type':'application/javascript'}).end(src):res.end('ok'))
 await new Promise(r=>srv.listen(0,'127.0.0.1',r))
 const p=await browser.newPage()
 await p.goto('http://127.0.0.1:'+srv.address().port)
 const keep=['previews','js','other-app','static-cache-'+version+'#1','dynamic-cache-'+version+'#1']
 const result=await p.evaluate(async keep=>{
 for(const k of [...keep,'static-cache-1.0.0#1','dynamic-cache-1.0.0#1'])await caches.open(k)
 await navigator.serviceWorker.register('/sw.js')
 const {active}=await navigator.serviceWorker.ready
 if(active.state!=='activated') await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('activation timeout')),15000)
   active.addEventListener('statechange',()=>{if(active.state==='activated'){clearTimeout(timeout);resolve()}})
 })
 return caches.keys()
 },keep)
 console.log(file,result)
 assert.deepEqual(result.sort(),(file==='original.js'?keep.slice(3):keep).sort())
 await p.close();srv.close()
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})