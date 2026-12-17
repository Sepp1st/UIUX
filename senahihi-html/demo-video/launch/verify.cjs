const {spawnSync,execFileSync}=require('node:child_process'),fs=require('fs'),assert=require('node:assert/strict');
const ffmpeg=require('@ffmpeg-installer/ffmpeg').path,probe=require('@ffprobe-installer/ffprobe').path;
const plan=require('./edit-plan.json'),report={};
assert(plan.shots.every(s=>plan.beats.includes(s.frame)));
assert.equal(plan.shots.find(s=>s.shot==='brand').frame,240);
assert.equal(plan.shots.at(-1).frame,2580);
assert.equal(plan.frames,2700);
assert.equal(plan.shots.find(s=>s.shot==='morning').frame,2520);
const seconds=plan.frames/plan.fps;
const payment=plan.fullPhone.cues.filter(c=>c.frame>=46*plan.fps && c.frame<58*plan.fps);
assert.deepEqual(payment.map(c=>[c.frame/plan.fps,c.name]),[[46,'paid'],[48,'paid'],[50.5,'paid'],[52,'afterPay'],[54,'history'],[56,'history']]);
assert.equal(plan.fullPhone.cues.find(c=>c.target==='save-payment').tapFrame,46*plan.fps);
assert.equal(plan.shots.find(s=>s.shot==='wrong').frame,58*plan.fps);
fs.mkdirSync('work',{recursive:true});
for(const [variant,[w,h,thumb]] of Object.entries({square:[1080,1080,320],wide:[1920,1080,400],vertical:[1080,1920,198]})){
 const file='SoCho-Launch-90s-'+variant+'.mp4';
 if(process.env.WAIT_FOR_RENDER){
  const until=Date.now()+120000;
  while(fs.existsSync('work/morning-'+variant+'.mp4') && Date.now()<until)
   Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,500);
 }
 const {streams,format}=JSON.parse(execFileSync(probe,['-v','error','-of','json','-show_streams','-show_format',file]));
 assert.equal(format.tags.title,'Sổ Chợ | A morning at the market');
 const [v,a]=streams;
 assert.deepEqual([v.width,v.height,v.codec_name,v.pix_fmt,v.avg_frame_rate,+v.nb_frames,+v.duration],[w,h,'h264','yuv420p','30/1',plan.frames,seconds]);
 assert.deepEqual([a.codec_name,a.channels,+a.sample_rate],['aac',2,48000]);
 assert(Math.abs(a.duration-seconds)<.06);
 const picks=[1352,1410,1470,1530,1590,1650,1710,2220,2550];
 const filter="select='"+picks.map(n=>'eq(n,'+n+')').join('+')+"',scale="+thumb+":-2,tile=3x3";
 const p=spawnSync(ffmpeg,['-hide_banner','-nostats','-xerror','-y','-i',file,'-map','0:v','-vf',filter,'-q:v','2','-frames:v','1','work/encoded-'+variant+'.jpg','-map','0:a','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],{encoding:'utf8'});
 if(p.status!==0)throw Error(p.stderr.slice(-950));
 const integrated=+p.stderr.match(/I:\s+(-?[.0-9]+) LUFS/)[1],peak=+p.stderr.match(/Peak:\s+(-?[.0-9]+) dBFS/)[1];
 report[variant]={file,w,h,frames:+v.nb_frames,fps:30,duration:+v.duration,codec:v.codec_name,audio:a.codec_name,integratedLUFS:integrated,peakDBTP:peak,bytes:fs.statSync(file).size};
 // Sample inside all four screen corners in every encoded demo frame.
 const {start,endExclusive}=plan.fullPhone;
 const device=variant==='vertical'?[1318,790]:[824,454];
 const [height,cy]=device,sw=w/4,sh=h/4;
 const data=execFileSync(ffmpeg,['-v','error','-i',file,'-vf','trim=start_frame='+start+':end_frame='+endExclusive+',scale='+sw+':'+sh+':flags=area,format=gray','-an','-vsync','0','-f','rawvideo','-'],{maxBuffer:Math.ceil(sw*sh*(endExclusive-start+1))});
 assert.equal(data.length,sw*sh*(endExclusive-start));
 for(let i=0;i<endExclusive-start;i++){
  for(const dx of [-181,181]) for(const dy of [-416,416]){
   const x=Math.floor((w/2+height*dx/844)/4),y=Math.floor((cy+height*dy/844)/4);
   const brightness=data[(i*sh+y)*sw+x];
   assert(brightness>135,variant+' screen corner at '+x+','+y+' covered on frame '+(start+i)+' (luma '+brightness+')');
  }
 }
 report[variant].wholePhoneFramesChecked=endExclusive-start;
 console.log(report[variant]);assert(peak<=-1 && Math.abs(integrated+16)<1);
}
fs.writeFileSync('video-qa.json',JSON.stringify(report,null,2)+'\n');
