const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
const page=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
page.setDefaultTimeout(3500)
const clock=t=>page.clock.setFixedTime(new Date('2026-12-13T'+t+':00+07:00'))
await clock('06:12')
await page.goto(pathToFileURL(path.resolve('../../../prototype.html')).href);await page.evaluate(()=>document.fonts.ready);
await page.addStyleTag({content:'*{transition:none!important;animation:none!important;caret-color:transparent!important;scrollbar-width:none!important}*:focus{outline:0!important} .toast{display:none!important}'});
await page.addStyleTag({content:`
.phone[data-screen=w02]:has(.transaction) .customer-identity{padding:3px 0}
.phone[data-screen=w02]:has(.transaction) .balance-card{padding:13px 18px;margin:4px 0 9px}
.phone[data-screen=w02]:has(.transaction) .balance-value{margin:4px 0 0;font-size:31px}
.phone[data-screen=w02]:has(.transaction) .section-label{margin:6px 0 1px}
.phone[data-screen=w02]:has(.transaction) .menu-row{min-height:44px;padding:6px 0}
.phone[data-screen=w02]:has(.transaction) .transaction{position:relative;padding:8px 0}
.phone[data-screen=w02]:has(.transaction) .transaction .tag{position:absolute;right:0;bottom:9px;font-size:11px;padding:1px 5px}
.phone[data-screen=w02]:has(.transaction) .balance-after{margin-top:3px}
.phone[data-screen=w02]:has(.transaction) .data-row{padding:6px 0!important}
.phone[data-screen=w08] .private-balance{margin:10px 0}
.phone[data-screen=w08] .transaction{padding:9px 0}
.phone[data-screen=w08] .section-label{margin:8px 0}
.phone[data-screen=w08] .screen-body{padding-bottom:6px}
`});
const el=q=>page.locator('#app '+q).first(),act=a=>el('[data-action="'+a+'"]').click(),scene=k=>page.locator('[data-scenario="'+k+'"]').evaluate(e=>e.click()),fill=(k,v)=>el('[name='+k+']').fill(v),net=()=>page.locator('#toggle-network').evaluate(e=>e.click()),jump=async k=>{await page.evaluate(k=>location.hash=k,k);await el('[data-screen='+k+']').waitFor()};
const data={},screens={};
async function shot(name,check){
 await page.mouse.move(1,1);await page.evaluate(()=>{document.querySelector('#app .statusbar span').textContent=new Date().toTimeString().slice(0,5);let w=document.createTreeWalker(document.querySelector('#app'),NodeFilter.SHOW_TEXT);while(w.nextNode())w.currentNode.data=w.currentNode.data.replace(/Giỏ đỏ\s*·\s*Cả nhà mua chung/gi,'Cả nhà mua chung').replace(/Giỏ đỏ/gi,'Mua cho gia đình').replaceAll('·','\u2002');document.activeElement.blur()})
 const phone=el('.phone'),text=await phone.innerText();if(check)assert(text.includes(check),name);
 const bounds=await phone.boundingBox();assert.equal(bounds.width,390);assert.equal(bounds.height,844);
 await phone.screenshot({path:'frames/'+name+'.png'});
 screens[name]={code:await phone.getAttribute('data-screen'),text};
 console.log(name,screens[name].code,await el('.screen-body').evaluate(a=>a.scrollHeight-a.clientHeight))
 data[name]=await phone.evaluate(p=>{const r=p.getBoundingClientRect(),res={};for(const n of p.querySelectorAll('button,input,textarea,.customer-row,.balance-card,.amount-entry,.balance-preview,.receipt,.comparison,.summary-primary,.day-block,.transaction,.audit-box,.private-balance,.search-box,.customer-chip,.section-label,.customer-identity,.field,.screen-body,.action-grid,.receipt-title,.backup-card,.sync-hero,.data-row,[data-message-preview],.radio-option,.profile-choice,.dialog')){const b=n.getBoundingClientRect();if(!b.width)continue;const k=n.dataset.action||n.name||n.classList[0];(res[k]??=[]).push([b.x-r.x,b.y-r.y,b.width,b.height].map(Math.round))}return res})
 fs.writeFileSync('frames/areas.json',JSON.stringify(data));fs.writeFileSync('frames/screens.json',JSON.stringify(screens,null,2));
}
await shot('home');await act('go:w21');await fill('alias','Bà Tư');await shot('match');await act('go:w01');await fill('search','Bà');await shot('typing');await fill('search','Bà Tư');await shot('found');await act('customer:tu');await shot('private','••••');await act('reveal');await shot('open','200.000');
await act('new-debt');await fill('amount','');await shot('blank');
await act('go:w04');await fill('goods','2 sọt cà chua');await fill('sale','180.000');await fill('paidNow','80.000');await shot('details');await act('use-details');await shot('debt','300.000');
await page.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){Storage.prototype.setItem=original;throw new Error('demo: storage temporarily unavailable')}})
await act('save-debt');await shot('fail');await act('retry-save');await shot('saved','300.000');await act('go:w02');await shot('afterDebt','••••');
await clock('06:14');await act('new-payment');await fill('amount','');await shot('payBlank');await act('amount:50.000');await shot('pay','250.000');await act('save-payment');await shot('paid','250.000');await act('go:w02');await shot('afterPay','••••');await act('go:w08');await shot('history','250.000');
await clock('06:15');await act('close-private');await act('go:w19');await act('go:w14');await shot('remind');await act('reminder-choice');await shot('draft');await act('keep-reminder-draft');await net();await act('go:w14');await act('reminder-choice');await shot('message','250.000');
await jump('w12');await act('sync');await clock('06:17');await jump('w11');await act('select-operator:hieu');await fill('pin','1234');await act('switch-operator');await act('go:w01');await act('customer:hai');await jump('w09');await shot('error','150.000');await act('propose-correction');await act('go:w11');await act('select-operator:thao');await fill('pin','2468');await shot('switch');await act('switch-operator');await act('go:w10');await shot('approve','100.000');await act('approve-correction');await act('go:w01');await act('customer:hai');await act('reveal');await shot('fixed','100.000');
await jump('w12');await act('sync');await clock('07:05');await act('go:w19');await shot('menu');await act('go:w20');await shot('privacy');await act('go:w19');await act('go:w17');await shot('backup');
const dl=page.waitForEvent('download');await act('export-backup');const file=await dl;await file.saveAs('work/SoCho_13-12-2026.json');await shot('copy');await act('go:w18');await el('[name=backupFile]').setInputFiles('work/SoCho_13-12-2026.json');await el('[data-restore-checks]').waitFor();await el('[name=restoreConsent]').check();await shot('restore');await act('restore-backup');await shot('confirm');await el('[data-dialog-option="0"]').click();await el('[data-screen=w17]').waitFor();await jump('w16');await shot('day','350.000');await act('summary-entries');await shot('entries');
await clock('06:24');await scene('seafood');await shot('queue');await net();await act('go:w13');await shot('duplicate');await act('keep-both');await act('sync');await shot('synced');
assert.equal(new Set(Object.values(screens).map(x=>x.code)).size,22);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
