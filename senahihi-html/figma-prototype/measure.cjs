// Build the Figma navigation map from the actual browser layout.
// PLAYWRIGHT_CORE points to a locally installed playwright-core package.
const {chromium} = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome', headless:true, args:['--no-sandbox']});
  try {
    const page = await browser.newPage({viewport:{width:1800,height:1000}});
    await page.goto(pathToFileURL(path.join(root,'figma-all.html')).href);
    await page.evaluate(() => document.fonts.ready);
    const screens = await page.locator('.phone').evaluateAll(phones => phones.map(phone => {
      const box=phone.getBoundingClientRect();
      return {
        code:phone.dataset.screen, title:phone.dataset.name.split(' · ').slice(1).join(' · '),
        width:box.width, height:box.height,
        controls:[...phone.querySelectorAll('[data-action]')].map(el=>{
          const r=el.getBoundingClientRect();
          return {action:el.dataset.action,label:el.getAttribute('aria-label')||el.textContent.trim().replace(/\s+/g,' '),
            x:+(r.x-box.x).toFixed(2),y:+(r.y-box.y).toFixed(2),width:+r.width.toFixed(2),height:+r.height.toFixed(2)};
        }).filter(r=>r.width>0&&r.height>0&&r.y>=0&&r.y+r.height<=844.1)
      };
    }));
    if(screens.length!==22||screens.some(s=>s.width!==390||s.height!==844)) throw Error('Expected 22 frames at 390 × 844.');
    fs.writeFileSync(path.join(__dirname,'screen-controls.json'), JSON.stringify(screens,null,2)+'\n');
    console.log(`Measured ${screens.length} screens and ${screens.reduce((n,s)=>n+s.controls.length,0)} controls.`);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
