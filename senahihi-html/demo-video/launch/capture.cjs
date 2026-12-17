const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
const page=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
await page.clock.setFixedTime(new Date('2026-12-13T06:15:00+07:00'));
await page.goto(pathToFileURL(path.resolve('../../prototype.html')).href);await page.evaluate(()=>document.fonts.ready);
await page.addStyleTag({content:'*{transition:none!important;animation:none!important;caret-color:transparent!important;scrollbar-width:none!important}*:focus{outline:0!important} .toast{display:none!important}'});
const el=q=>page.locator('#app '+q).first(),act=a=>el('[data-action="'+a+'"]').click(),scene=k=>page.locator('[data-scenario="'+k+'"]').evaluate(e=>e.click());
const data={};
async function shot(name,check){
 await page.mouse.move(1,1);
 const phone=el('.phone');if(check)assert((await phone.innerText()).includes(check),name);
 const bounds=await phone.boundingBox();assert.equal(bounds.width,390);assert.equal(bounds.height,844);
 await phone.screenshot({path:'frames/'+name+'.png'});
 data[name]=await phone.evaluate(p=>{const r=p.getBoundingClientRect(),res={};for(const n of p.querySelectorAll('button,.customer-row,.balance-card,.amount-entry,.balance-preview,.receipt,.comparison,.summary-primary,.day-block,.transaction,.audit-box,.private-balance,.search-box,.customer-chip,.section-label,.customer-identity,.field,.screen-body,.action-grid,.receipt-title')){const b=n.getBoundingClientRect();if(!b.width)continue;const k=n.dataset.action||n.classList[0];(res[k]??=[]).push([b.x-r.x,b.y-r.y,b.width,b.height].map(Math.round))}return res})
}
await shot('home');await el('[name=search]').fill('Bà Tư');await shot('found');await act('customer:tu');await shot('private','••••');await act('reveal');await shot('open','200.000');
await act('new-debt');await el('[name=amount]').fill('');await shot('blank');
for(const [key,name] of [['1','one'],['000','oneK'],['0','tenK'],['0','debt']]){await act('key:'+key);await shot(name)}
await act('save-debt');await shot('saved','300.000');await act('go:w02');await shot('afterDebt','••••');
await act('new-payment');await el('[name=amount]').fill('');await shot('payBlank');await act('amount:50.000');await shot('pay','250.000');await act('save-payment');await shot('paid','250.000');await act('go:w02');await shot('afterPay','••••');await act('go:w08');await shot('history','250.000');
await scene('correction');await shot('error','150.000');await act('propose-correction');await act('go:w11');await act('select-operator:thao');await el('[name=pin]').fill('2468');await act('switch-operator');await act('go:w10');await shot('approve','100.000');await act('approve-correction');await act('go:w01');await act('customer:hai');await act('reveal');await shot('fixed','100.000');
await scene('summary');await shot('day','320.000');fs.writeFileSync('frames/areas.json',JSON.stringify(data,null,1));console.log(Object.keys(data));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
