const {chromium}=require('playwright-core'),assert=require('assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 const p=await b.newPage()
 const home='http://localhost:8080/index.php'
 p.on('pageerror',e=>console.log(e.message.slice(0,140)))
 p.on('console',m=>{if(m.text().includes('ServiceWorker'))console.log(m.text().slice(0,600))})
 await p.goto(home+'/login')
 await p.locator('input[name=user]').fill('tester2643')
 await p.locator('input[name=password]').fill('test-bookmarks-2643')
 await p.locator('input[name=password]').press('Enter')
 await p.waitForURL(url=>!url.pathname.includes('/login'),{timeout:30000})
 const keep=['previews','js','other-app']
 await p.evaluate(async names=>{for(const name of names){const c=await caches.open(name);await c.put('/probe',new Response('kept'))}},[...keep,'static-cache-1.0.0#1','dynamic-cache-1.0.0#1'])
 await p.goto(home+'/apps/bookmarks/')
 await p.evaluate(async()=>{
 const path='/index.php/apps/bookmarks/service-worker.js'
 const r=await navigator.serviceWorker.register(path)
 console.log('ServiceWorker test scope '+r.scope)
 })
 await p.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration('/index.php/apps/bookmarks/');return r?.active?.scriptURL.endsWith('/apps/bookmarks/service-worker.js') && r.active.state==='activated'},null,{timeout:40000})
 await p.waitForFunction(async()=>!(await caches.has('static-cache-1.0.0#1')) && !(await caches.has('dynamic-cache-1.0.0#1')),null,{timeout:20000})
 const names=await p.evaluate(async()=>{
  for(let i=0;i<50;i++){
   const keys=await caches.keys()
   if(!keys.some(k=>k.includes('1.0.0#1')))return keys
   await new Promise(r=>setTimeout(r,200))
  }
  return caches.keys()
 })
 console.log('checks',await p.evaluate(async()=>Promise.all(['static-cache-1.0.0#1','dynamic-cache-1.0.0#1'].map(async k=>[k,await caches.has(k),await caches.match('/probe',{cacheName:k}).then(r=>r?.status)]))))
 console.log('active caches',names)
 for(const k of keep)assert.equal(await p.evaluate(async k=>(await (await caches.open(k)).match('/probe'))?.text(),k),'kept')
 for(const key of ['static-cache-1.0.0#1','dynamic-cache-1.0.0#1'])assert(!names.includes(key))
 assert(names.some(k=>k.startsWith('static-cache-17.')))
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})