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
  await at(6,()=>text({chapter:1,eyebrow:'01 / RECOGNISE CUSTOMERS',headline:'Choose the right<br>customer.',body:'Names and short notes distinguish customers with the same name.',proof:'Recognition is easier than remembering an account number.'}));
  await at(8,async()=>{await click('[name="search"]');await app.locator('#app [name="search"]').pressSequentially('Bà Tư',{delay:dry?1:140});assert.equal(await app.locator('#app .customer-row').count(),2);});
  await at(11,async()=>{await clear();await focus('[data-customer-list]');await shot('01-same-name');});
  await at(14,async()=>{await clear();await click('[data-action="customer:tu"]');await expectScreen('w02');assert((await app.locator('[data-balance-private]').innerText()).includes('•'));});
  await at(16,()=>text({chapter:1,eyebrow:'01 / RECOGNISE CUSTOMERS',headline:'Show amounts<br>when needed.',body:'The account opens with its balance hidden. The user chooses when to reveal it.',proof:'Useful when a shared phone is used at a busy counter.'}));
  await at(18,async()=>{await focus('.balance-card');await shot('02-private-balance');});
  await at(20,async()=>{await click('[data-action="reveal"]');assert((await app.locator('[data-balance-private]').innerText()).includes('200.000'));});
  await at(23,async()=>{await clear();await text({chapter:2,eyebrow:'02 / CHECK AMOUNTS',headline:'Check the balance<br>before saving.',body:'Large amount controls and an immediate balance preview make the transaction easier to check.',proof:'200,000 VND + 100,000 VND = 300,000 VND'});});
  await at(25,async()=>{await click('[data-action="new-debt"]');await expectScreen('w03');});
  await at(27,async()=>{await click('[name="amount"]');await app.locator('#app [name="amount"]').press('Control+A');await app.locator('#app [name="amount"]').press('Backspace');});
  await at(28,()=>click('[data-action="key:1"]'));
  await at(29,()=>click('[data-action="key:000"]'));
  await at(30,()=>click('[data-action="key:0"]'));
  await at(31,()=>click('[data-action="key:0"]'));
  await at(32,async()=>{await clear();await focus('.balance-preview');assert((await app.locator('[data-balance-after]').innerText()).includes('300.000'));await shot('03-balance-preview');});
  await at(35,async()=>{await clear();await click('[data-action="save-debt"]');await expectScreen('w05');assert((await app.locator('[data-receipt-balance]').innerText()).includes('300.000'));});
  await at(37,async()=>{await clear();await text({chapter:2,eyebrow:'02 / CHECK AMOUNTS',headline:'Saving has a<br>clear result.',body:'A receipt confirms that the transaction was saved on this device. Syncing has its own status.',proof:'Local save and cloud sync are shown as separate states.'});await focus('.receipt');await shot('04-local-save');});
  await at(42,async()=>{await clear();await click('[data-action="go:w02"]');await expectScreen('w02');});
  await at(45,async()=>{await text({chapter:2,eyebrow:'02 / CHECK AMOUNTS',headline:'Keep partial<br>payments clear.',body:'The payment screen previews what remains owed before the repayment is saved.',proof:'300,000 VND − 50,000 VND = 250,000 VND'});await click('[data-action="new-payment"]');await expectScreen('w07');});
  await at(48,async()=>{await clear();await focus('.balance-preview');assert((await app.locator('[data-balance-after]').innerText()).includes('250.000'));});
  await at(52,async()=>{await clear();await click('[data-action="save-payment"]');await expectScreen('w05');assert((await app.locator('[data-receipt-balance]').innerText()).includes('250.000'));});
  await at(55,()=>click('[data-action="go:w02"]'));
  await at(57,async()=>{await click('[data-action="go:w08"]');await expectScreen('w08');assert((await app.locator('[data-review-balance]').innerText()).includes('250.000'));await clear();await shot('05-payment-history');});
  await at(61,async()=>{await clear();await page.evaluate(()=>window.demo.cover(true));await app.locator('[data-scenario="correction"]').evaluate(el=>el.click());await expectScreen('w09');await text({chapter:3,eyebrow:'03 / REVIEW CHANGES · SEPARATE EXAMPLE',headline:'Correct a mistake<br>with a reason.',body:'A helper requests a correction. The original amount, proposed amount and reason stay visible.',proof:'Chị Hai: 150,000 VND → 100,000 VND'});await page.evaluate(()=>window.demo.cover(false));});
  await at(64,async()=>{await focus('.audit-box');await shot('06-correction-request');});
  await at(67,async()=>{await clear();await click('[data-action="propose-correction"]');await expectScreen('w02');});
  await at(69,async()=>{await click('.context-action');await expectScreen('w11');});
  await at(70,()=>text({chapter:3,eyebrow:'03 / REVIEW CHANGES',headline:'The owner reviews<br>the change.',body:'Switching operators gives the owner a separate review step before approving the correction.',proof:'The request names the helper who submitted it.'}));
  await at(71,async()=>{await click('[data-action="select-operator:thao"]');await click('[name="pin"]');await app.locator('#app [name="pin"]').pressSequentially('2468',{delay:dry?1:130});});
  await at(74,async()=>{await click('[data-action="switch-operator"]');await expectScreen('w19');});
  await at(76,async()=>{await click('[data-action="go:w10"]');await expectScreen('w10');await clear();await focus('.comparison');assert((await app.locator('[data-proposal-amount]').innerText()).includes('100.000'));await shot('07-owner-review');});
  await at(80,async()=>{await clear();await click('[data-action="approve-correction"]');await expectScreen('w19');const state=await app.evaluate(()=>JSON.parse(localStorage.getItem('senahihi-prototype-v1')));assert.equal(state.proposal.status,'approved');assert.equal(state.proposal.reviewer,'Chị Thảo');assert(state.events.some(e=>e.kind==='adjustment'&&e.amount===-50000));});
  await at(84,async()=>{await clear();await text({chapter:0,eyebrow:'SENAHIHI / THREE INTERFACE DECISIONS',headline:'Built around<br>everyday tasks.',body:'Recognise the right customer. Check amounts before saving. Review changes with a named author.',proof:'A focused walkthrough of the working HTML prototype.'});await shot('08-outro');});
  await at(90,async()=>{});
  assert(!log.some(e=>e.error),JSON.stringify(log));
  const video=page.video();await context.close();
  const videoPath=video?await video.path():null;
  fs.writeFileSync(path.join(out,dry?'dry-run.json':'recording.json'),JSON.stringify({duration:90,language:'English',resolution:'1920x1080',audio:'none',rawVideo:videoPath,log,clickCues,transitionCues},null,2));
  console.log(JSON.stringify({ok:true,dry,videoPath,steps:log.length}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({error:e.stack,log},null,2));server.close();process.exitCode=1;});
