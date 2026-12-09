const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
    await page.waitForFunction(()=>document.querySelector('video').readyState>=1);
    const metadata=await page.locator('video').evaluate(v=>({duration:v.duration,width:v.videoWidth,height:v.videoHeight,source:v.currentSrc}));
    assert(Math.abs(metadata.duration-90)<.05);
    assert.equal(metadata.width,1920);assert.equal(metadata.height,1080);
    assert(metadata.source.endsWith('SenaHiHi-Demo-90s-English-Centered.mp4'));
    await page.locator('video').evaluate(async v=>{v.muted=false;v.volume=.25;v.currentTime=32;await v.play();});
    await page.waitForTimeout(1800);
    const playback=await page.locator('video').evaluate(v=>({time:v.currentTime,paused:v.paused,muted:v.muted,error:v.error?.message||null,audioDecodedBytes:v.webkitAudioDecodedByteCount}));
    assert(playback.time>33);assert(!playback.paused);assert(!playback.muted);assert.equal(playback.error,null);assert(playback.audioDecodedBytes>0);
    await page.locator('video').evaluate(v=>v.pause());
    const qaPath=path.join(__dirname,'video-qa-centered.json');
    const qa=JSON.parse(fs.readFileSync(qaPath,'utf8'));
    qa.browser_playback={status:'passed',...metadata,...playback};
    fs.writeFileSync(qaPath,JSON.stringify(qa,null,2)+'\n');
    console.log(JSON.stringify(qa.browser_playback));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
