const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  await page.goto(pathToFileURL(path.resolve('../index.html')).href);
  const links=await page.locator('a').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
  for(const href of links)assert(fs.existsSync(path.resolve('..',href)),href);
  for(const [aspect,width,height] of [['wide',1920,1080],['vertical',1080,1920],['square',1080,1080]]){
   if(aspect!=='wide')await page.locator('video').evaluate((video,aspect)=>video.src='launch/SoCho-Launch-90s-'+aspect+'.mp4',aspect);
   await page.waitForFunction(()=>document.querySelector('video').readyState>=1,null,{timeout:8000});
   const info=await page.locator('video').evaluate(async video=>{
    await video.play();await new Promise(r=>setTimeout(r,550));video.pause();
    const played=video.currentTime;
    for(const seconds of [8,24,45,46.5,49,51,53,55,57,74,85,88])await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('seek timed out')),5000);
     video.onseeked=()=>{clearTimeout(timer);resolve()};video.currentTime=seconds;
    });
    return [video.videoWidth,video.videoHeight,video.duration,played,video.currentTime,video.error?.message||'ok'];
   });
   console.log(aspect,info);assert.deepEqual(info.slice(0,2),[width,height]);assert(Math.abs(info[2]-90)<.05&&info[3]>.05&&info[4]===88&&info[5]==='ok');
  }
  await page.click('footer a:first-child');await page.waitForSelector('#app .phone',{timeout:6000});console.log('Prototype link OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
