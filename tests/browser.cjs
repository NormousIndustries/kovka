const { chromium, webkit, devices } = require('/tmp/kovka-tools/node_modules/playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const assert = require('node:assert/strict');
const path = require('node:path');

async function check(engine, mobile) {
  let root = '/tmp/kovka-v1';
  const types = {'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png'};
  const server = createServer(async (req,res) => {
    const name = new URL(req.url,'http://localhost').pathname;
    const file = name === '/kovka/' ? 'index.html' : name.slice(7);
    if(name==='/outside.html') return res.writeHead(200,{'Content-Type':'text/html'}).end('<title>Worker observer</title>');
    if (!name.startsWith('/kovka/') || !Object.hasOwn(types,path.extname(file)) || file.includes('/')) return res.writeHead(404).end();
    try { const data = await readFile(path.join(root,file)); res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-store'}).end(data); }
    catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const url = 'http://127.0.0.1:'+server.address().port+'/kovka/';
  const browser = await engine.launch();
  try {
    const ctx = await browser.newContext(mobile ? devices['iPhone 15'] : {});
    const page = await ctx.newPage();
    await page.goto(url);
    await page.waitForFunction(() => navigator.serviceWorker.controller && document.querySelector('#offlineStatus').textContent.includes('Offline ready'));
    const saved = await page.evaluate(async () => {
      const storage = await import('./storage.mjs');
      const state = await storage.loadState();
      const {calendar} = await import('./schedule.mjs');
      const {makeSnapshot,newSession} = await import('./workouts.mjs');
      const d = state.prefs.start;
      const session = newSession(makeSnapshot(calendar(d,state)[0],state),d);
      session.status='done'; session.notes='synthetic upgrade test';
      state.sessions[session.id]=session;
      return storage.saveState(state);
    });
    root = process.cwd();
    await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
    const observer = await ctx.newPage();
    await observer.goto(url+'../outside.html');
    await observer.evaluate(async scope => {
      const reg = await navigator.serviceWorker.getRegistration(scope);
      for(let i=0;i<250;i++){if(reg.waiting)return;await new Promise(r=>setTimeout(r,100));}
      throw Error('New worker did not finish installation');
    },url);
    await page.close();
    await observer.evaluate(async scope => {
      const reg = await navigator.serviceWorker.getRegistration(scope);
      for(let i=0;i<250;i++){
        const names=(await caches.keys()).filter(k=>k.startsWith('kovka-shell:'));
        if(!reg.waiting && reg.active?.state==='activated' && names.length===1 && names[0].endsWith('1.1.0-v23'))return;
        await new Promise(r=>setTimeout(r,100));
      }
      throw Error('New worker did not finish activation');
    },url);
    const next = await ctx.newPage();
    await next.goto(url);
    await next.waitForFunction(() => navigator.serviceWorker.controller && !!document.querySelector('#app .card'));
    // Remove the origin itself so even the service worker cannot reach it.
    await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
    if(!mobile) await ctx.setOffline(true);
    await next.reload();
    await next.waitForFunction(() => !!document.querySelector('#app .card'));
    assert.deepEqual(await next.evaluate(async ()=>(await import('./storage.mjs')).loadState()),saved);
    const swap = await next.evaluate(async () => {
      const {loadState,saveState}=await import('./storage.mjs');
      const {swapDays,addDays}=await import('./schedule.mjs');
      const {makeSnapshot}=await import('./workouts.mjs');
      const s=await loadState(); const date=addDays(s.prefs.start,7);
      swapDays(s,date,addDays(date,1),makeSnapshot);
      await saveState(s); return date;
    });
    await next.reload();
    assert.deepEqual(await next.evaluate(async date => {
      const {loadState,saveState}=await import('./storage.mjs');
      const {reverseSwap}=await import('./schedule.mjs'); const s=await loadState();
      if (!Object.keys(s.moves).length) throw Error('Missing offline swap');
      reverseSwap(s,date); await saveState(s); return s.sessions;
    },swap), saved.sessions);
    for(const nav of ['today','programme','history','progress','settings']) {
      await next.locator('[data-nav='+nav+']').click();
      assert.ok(await next.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),nav+' overflows');
    }
    console.log(engine.name()+' passed upgrade, mobile layout, offline reload, persisted swap and ledger');
  } finally { await browser.close(); server.close(); }
}
(async()=>{await check(chromium,false); await check(webkit,true);})().catch(err=>{console.error(err);process.exit(1)});
