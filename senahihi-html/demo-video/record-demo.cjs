const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const fs=require('node:fs');const path=require('node:path');const http=require('node:http');const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const args=process.argv.slice(2),dry=args.includes('--dry'),centered=args.includes('--centered'),edited=args.includes('--edited')||centered,rate=dry?0:1;
const out=path.join(__dirname,centered?'output-centered':edited?'output-edited':'output');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{try{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep))throw Error('outside root');const data=fs.readFileSync(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data);}catch{res.writeHead(404);res.end('Not found');}});
const log=[],clickCues=[],transitionCues=[];
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh',...(dry?{}:{recordVideo:{dir:path.join(out,'raw'),size:{width:1920,height:1080}}})});
 await context.addInitScript(()=>{
  const OriginalDate=Date,fixed=OriginalDate.parse('2026-12-07T06:15:00+07:00');
  class DemoDate extends OriginalDate{constructor(...args){super(...(args.length?args:[fixed]));}static now(){return fixed;}}
  window.Date=DemoDate;
 });
 const page=await context.newPage();page.on('pageerror',e=>log.push({error:e.message}));
 try{
  await page.goto('http://127.0.0.1:'+server.address().port+'/demo-video/'+(centered?'stage-centered.html':edited?'stage-edited.html':'stage.html'));
  const app=page.frames().find(f=>f.url().includes('/prototype.html'))||await(await page.locator('#app-frame').elementHandle()).contentFrame();
  await app.locator('#app .phone').waitFor();await page.evaluate(()=>document.fonts.ready);await app.evaluate(()=>document.fonts.ready);
  await app.addStyleTag({content:'*{cursor:none!important} input,textarea{caret-color:#06525c}'});
  await page.waitForTimeout(dry?50:1100);await page.evaluate(()=>window.demo.start());
  const start=Date.now();
  async function at(second,fn){if(rate){const wait=start+second*1000-Date.now();if(wait>0)await page.waitForTimeout(wait);}await fn();let layout;if(centered){const device=await page.locator('.device').boundingBox(),copy=await page.locator('.copy').boundingBox();assert(Math.abs(device.x+device.width/2-960)<1,'phone must stay horizontally centered');assert(device.y+device.height<copy.y,'phone must not overlap captions');layout={phoneCenterX:+(device.x+device.width/2).toFixed(2),phoneBottom:+(device.y+device.height).toFixed(2),captionTop:copy.y};}log.push({at:second,elapsed:+((Date.now()-start)/1000).toFixed(2),screen:await app.locator('#app .phone').getAttribute('data-screen'),...(layout?{layout}:{})});}
  let lastChapter=0;
  async function text(data){transitionCues.push({time:+((Date.now()-start)/1000).toFixed(3),major:data.chapter!==lastChapter,chapter:data.chapter});lastChapter=data.chapter;await page.evaluate(data=>window.demo.text(data),data);}
  async function click(selector){const el=app.locator('#app '+selector).first();await el.waitFor({state:'visible'});const b=await el.boundingBox();assert(b,'click target has bounds');const x=b.x+b.width/2,y=b.y+b.height/2;await page.evaluate(({x,y})=>window.demo.move(x,y),{x,y});await page.mouse.move(x,y,{steps:8});await page.waitForTimeout(dry?15:360);await page.evaluate(({x,y})=>window.demo.tap(x,y),{x,y});clickCues.push({time:+((Date.now()-start)/1000).toFixed(3),selector});await el.click();}
  async function focus(selector){const b=await app.locator('#app '+selector).first().boundingBox();await page.evaluate(b=>window.demo.focus(b),b);}
  const clear=()=>page.evaluate(()=>{window.demo.focus(null);window.demo.hidePointer();});
  async function expectScreen(code){assert.equal(await app.locator('#app .phone').getAttribute('data-screen'),code);}
  async function shot(name){await page.screenshot({path:path.join(out,name+'.png')});}

  await at(0,async()=>{await expectScreen('w01');await shot('00-intro');});
  await at(5,()=>text({chapter:1,eyebrow:'01 / RECOGNISE CUSTOMERS',headline:'Which Bà Tư is it?',body:'The red basket and stall number help the seller tell two customers apart.'}));
  await at(6.5,async()=>{await click('[name="search"]');await app.locator('#app [name="search"]').pressSequentially('Bà Tư',{delay:dry?1:140});assert.equal(await app.locator('#app .customer-row').count(),2);});
  await at(9,async()=>{await clear();await focus('[data-customer-list]');await shot('01-same-name');});
  await at(11,async()=>{await clear();await click('[data-action="customer:tu"]');await expectScreen('w02');assert((await app.locator('[data-balance-private]').innerText()).includes('•'));});
  await at(12,()=>text({chapter:1,eyebrow:'01 / RECOGNISE CUSTOMERS',headline:'Keep the balance private.',body:'The seller can check the name first and reveal the amount when the customer is ready.'}));
  await at(14,async()=>{await focus('.balance-card');await shot('02-private-balance');});
  await at(16,async()=>{await click('[data-action="reveal"]');assert((await app.locator('[data-balance-private]').innerText()).includes('200.000'));});
  await at(18,async()=>{await clear();await text({chapter:2,eyebrow:'02 / CHECK AMOUNTS',headline:'Check the balance<br>before saving.',body:'Bà Tư owes 200,000 VND. A new purchase on credit adds 100,000 VND.',proof:'The preview shows the new balance of 300,000 VND.'});});
  await at(19.5,async()=>{await click('[data-action="new-debt"]');await expectScreen('w03');});
  await at(21,async()=>{await click('[name="amount"]');await app.locator('#app [name="amount"]').press('Control+A');await app.locator('#app [name="amount"]').press('Backspace');});
  await at(22,()=>click('[data-action="key:1"]'));
  await at(23,()=>click('[data-action="key:000"]'));
  await at(24,()=>click('[data-action="key:0"]'));
  await at(25,()=>click('[data-action="key:0"]'));
  await at(26,async()=>{await clear();await focus('.balance-preview');assert((await app.locator('[data-balance-after]').innerText()).includes('300.000'));await shot('03-balance-preview');});
  await at(29,async()=>{await clear();await click('[data-action="save-debt"]');await expectScreen('w05');assert((await app.locator('[data-receipt-balance]').innerText()).includes('300.000'));});
  await at(30,async()=>{await clear();await text({chapter:2,eyebrow:'02 / CHECK AMOUNTS',headline:'The seller knows the entry was saved.',body:'The receipt shows the amount added and what Bà Tư now owes, even without a connection.'});await focus('.receipt');await shot('04-local-save');});
  await at(34,async()=>{await clear();await click('[data-action="go:w02"]');await expectScreen('w02');});
  await at(36,async()=>{await text({chapter:2,eyebrow:'02 / CHECK AMOUNTS',headline:'Keep partial<br>payments clear.',body:'Bà Tư pays back 50,000 VND. The seller can show her how much she still owes.',proof:'300,000 VND − 50,000 VND = 250,000 VND'});await click('[data-action="new-payment"]');await expectScreen('w07');});
  await at(39,async()=>{await clear();await focus('.balance-preview');assert((await app.locator('[data-balance-after]').innerText()).includes('250.000'));});
  await at(42,async()=>{await clear();await click('[data-action="save-payment"]');await expectScreen('w05');assert((await app.locator('[data-receipt-balance]').innerText()).includes('250.000'));});
  await at(44,()=>click('[data-action="go:w02"]'));
  await at(46,async()=>{await click('[data-action="go:w08"]');await expectScreen('w08');assert((await app.locator('[data-review-balance]').innerText()).includes('250.000'));await clear();await shot('05-payment-history');});
  await at(51,async()=>{await clear();await page.evaluate(()=>window.demo.cover(true));await app.locator('[data-scenario="correction"]').evaluate(el=>el.click());await expectScreen('w09');await text({chapter:3,eyebrow:'03 / REVIEW CHANGES · SEPARATE EXAMPLE',headline:'Correct a mistake<br>with a reason.',body:'Hiếu entered 150,000 VND for Chị Hai. He asks the owner to lower it by 50,000 VND.'});await page.evaluate(()=>window.demo.cover(false));});
  await at(53,async()=>{await focus('.audit-box');await shot('06-correction-request');});
  await at(56,async()=>{await clear();await click('[data-action="propose-correction"]');await expectScreen('w02');});
  await at(58,async()=>{await click('.context-action');await expectScreen('w11');});
  await at(59,()=>text({chapter:3,eyebrow:'03 / REVIEW CHANGES',headline:'The owner reviews<br>the change.',body:'Chị Thảo can see who asked for the change, both amounts and the reason before she approves it.'}));
  await at(60,async()=>{await click('[data-action="select-operator:thao"]');await click('[name="pin"]');await app.locator('#app [name="pin"]').pressSequentially('2468',{delay:dry?1:130});});
  await at(63,async()=>{await click('[data-action="switch-operator"]');await expectScreen('w19');});
  await at(65,async()=>{await click('[data-action="go:w10"]');await expectScreen('w10');await clear();await focus('.comparison');assert((await app.locator('[data-proposal-amount]').innerText()).includes('100.000'));await shot('07-owner-review');});
  await at(69,async()=>{await clear();await click('[data-action="approve-correction"]');await expectScreen('w19');const state=await app.evaluate(()=>JSON.parse(localStorage.getItem('senahihi-prototype-v1')));assert.equal(state.proposal.status,'approved');assert.equal(state.proposal.reviewer,'Chị Thảo');assert(state.events.some(e=>e.kind==='adjustment'&&e.amount===-50000));});
  await at(72,async()=>{
    await clear();await page.evaluate(()=>window.demo.cover(true));
    await app.locator('[data-scenario="summary"]').evaluate(el=>el.click());await expectScreen('w16');
    await text({chapter:4,eyebrow:'04 / DAILY TOTALS · SAMPLE DAY',headline:'How much do all customers still owe?',body:'The total includes earlier debt, new purchases on credit and repayments.',proof:'100,000 + 300,000 − 80,000 = 320,000 VND'});
    await page.evaluate(()=>window.demo.cover(false));
    assert.equal(await app.locator('[data-total=balance]').innerText(),'320.000 ₫');
    await focus('.summary-primary');
  });
  await at(75,()=>shot('08-total-debt'));
  await at(78,async()=>{
    await text({chapter:4,eyebrow:'04 / DAILY TOTALS',headline:'Sales and cash received are different.',body:'Sales total 400,000 VND. The stall collected 100,000 VND at purchase and 80,000 VND in repayments.',proof:'Cash received today = 180,000 VND'});
    assert.equal(await app.locator('[data-total=sales]').innerText(),'400.000 ₫');
    assert.equal(await app.locator('[data-total=received]').innerText(),'180.000 ₫');
    await focus('.day-block');await shot('09-day-sales');
  });
  await at(81,async()=>{await focus('.collected');await shot('10-day-receipts');});
  await at(85,async()=>{await clear();await text({chapter:0,eyebrow:'SỔ CHỢ / TEAM SENAHIHI',headline:'From one customer to the whole stall.',body:'Sellers can check each balance and see how much money came in today.'});await shot('11-outro');});
  await at(90,async()=>{});
  assert(!log.some(e=>e.error),JSON.stringify(log));
  const video=page.video();await context.close();
  const videoPath=video?await video.path():null;
  fs.writeFileSync(path.join(out,dry?'dry-run.json':'recording.json'),JSON.stringify({duration:90,language:'English',resolution:'1920x1080',audio:'none',rawVideo:videoPath,log,clickCues,transitionCues},null,2));
  console.log(JSON.stringify({ok:true,dry,videoPath,steps:log.length}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({error:e.stack,log},null,2));server.close();process.exitCode=1;});
