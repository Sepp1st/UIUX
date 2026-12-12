const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 try {
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.setDefaultTimeout(2500);
 page.on('pageerror',e=>errors.push(e.message));
 const load=name=>page.goto(pathToFileURL(path.resolve(__dirname,name)).href);
 await load('figma-all.html');await page.evaluate(()=>document.fonts.ready);
 const frames=await page.locator('.phone').evaluateAll(phones=>phones.map(p=>{
  const body=p.querySelector('.screen-body'),r=p.getBoundingClientRect();
  return [p.dataset.screen,r.width,r.height,body.scrollHeight-body.clientHeight,[...p.querySelectorAll('*')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.className)];
 }));
 assert.equal(frames.length,22);
 for(const [code,...checks] of frames)assert.deepEqual(checks,[390,844,0,[]],code);
 console.log('PASS 22 full frames at 390 x 844');
 await load('prototype.html');
 const el=s=>page.locator('#app '+s),click=a=>el('[data-action="'+a+'"]').first().click(),fill=(k,v)=>el('[name='+k+']').fill(v),get=sel=>el(sel).first().innerText(),scenario=name=>page.locator('[data-scenario="'+name+'"]').evaluate(e=>e.click());
 const total=(key,n)=>get('[data-total='+key+']').then(actual=>assert.equal(actual,n,key));
 await click('customer:tu');await click('new-debt');await click('go:w04');await fill('sale','180.000');await fill('paidNow','80.000');await click('use-details');assert.equal(await get('[data-balance-after]'),'300.000 ₫');await click('save-debt');
 assert.equal(await get('.receipt-title'),'Đã lưu');await click('finish');await click('go:w16');
 await total('balance','450.000 ₫');await total('sales','180.000 ₫');await total('received','80.000 ₫');
 await click('go:w01');await click('customer:tu');await click('new-payment');await fill('amount','350.000');assert.equal(await get('[data-balance-after]'),'—');await click('amount:50.000');await click('save-payment');await click('finish');await click('go:w16');
 await total('balance','400.000 ₫');await total('sales','180.000 ₫');await total('received','130.000 ₫');
 await page.reload();await total('balance','400.000 ₫');await click('summary-entries');assert.equal(await el('.day-entry').count(),2);await el('[data-dialog-option="0"]').click();
 console.log('PASS daily totals after a partial sale, repayment, reload and itemised review');
 await click('go:w01');await click('customer:mai');await click('new-debt');await click('save-debt');await click('finish');await click('go:w16');await total('balance','500.000 ₫');await total('sales','Chưa đủ số liệu');await total('received','Chưa đủ số liệu');
 console.log('PASS incomplete sales do not produce invented totals');
 await scenario('summary');await total('balance','320.000 ₫');await total('sales','400.000 ₫');await total('received','180.000 ₫');await click('summary-entries');assert.equal(await el('.day-entry').count(),3);
 await scenario('debt');await click('go:w21');await fill('alias','Bà Tư');assert(await el('[data-name-match]').isVisible());await fill('customerNote','Xe màu cam');await click('create-customer');assert.equal(await get('[data-customer-note]'),'Xe màu cam');
 await scenario('seafood');await click('go:w13');await click('keep-both');await click('go:w16');await total('balance','350.000 ₫');
 await scenario('reminder');await click('reminder-choice');assert.match(await get('[data-message-preview]'),/250.000/);
 await scenario('debt');await click('go:w19');await click('go:w17');const dl=page.waitForEvent('download');await click('export-backup');const file=await dl;await click('go:w18');assert(await el('[data-action=restore-backup]').isDisabled());await el('[name=backupFile]').setInputFiles(await file.path());await el('[data-restore-checks]').waitFor();await el('[name=restoreConsent]').check();await click('restore-backup');await el('[data-dialog-option="0"]').click();assert(await el('[data-screen=w17]').isVisible());
 assert.deepEqual(errors,[]);console.log('PASS sample day, namesakes, duplicate review, reminder and backup restore');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
