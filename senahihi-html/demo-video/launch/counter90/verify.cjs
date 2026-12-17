const {spawnSync,execFileSync}=require('node:child_process'),fs=require('fs'),assert=require('assert/strict')
const ffmpeg=require('@ffmpeg-installer/ffmpeg').path,probe=require('@ffprobe-installer/ffprobe').path;
const plan=require('./edit-plan.json'),report={};
assert.equal(plan.frames,2700)
assert.equal(new Set(plan.fullPhone.cues.map(x=>x.screen)).size,22)
assert(plan.shots.every(s=>plan.beats.includes(s.frame)))
assert.equal(plan.shots.find(s=>s.shot==='reveal').frame,120)
const screens=require('./frames/screens.json')
for(const cue of plan.fullPhone.cues){
 const [x,y,w,h]=cue.target
 assert(x>=3&&y>=3&&x+w<=387&&y+h<=841)
 assert(/^0[67]:/.test(screens[cue.name].text))
 assert(!screens[cue.name].text.includes('·'))
}
for(const v of ['180.000 ₫','130.000 ₫','350.000 ₫'])assert(screens.day.text.includes(v))
for(const [variant,[width,height,ph,cy]] of Object.entries({wide:[1920,1080,951,540],vertical:[1080,1920,1006,940],square:[1080,1080,766,540]})){
 if(process.argv[2]&&variant!==process.argv[2])continue
 const file='SoCho-Counter90-'+variant+'.mp4';
 const {streams:[v,a]}=JSON.parse(execFileSync(probe,['-v','error','-of','json','-show_streams',file]));
 assert.deepEqual([v.width,v.height,v.codec_name,v.pix_fmt,v.avg_frame_rate,+v.nb_frames,+v.duration],[width,height,'h264','yuv420p','30/1',2700,90]);
 assert.deepEqual([a.codec_name,a.channels,+a.sample_rate],['aac',2,48000]);
 assert(Math.abs(a.duration-90)<.06);
 const picks=[91,156,305,489,754,1038,1282,1610,1755,1998,2590,2680];
 const filter="select='"+picks.map(n=>'eq(n,'+n+')').join('+')+"',scale="+(variant==='vertical'?240:394)+":-2,tile=4x3";
 const {start,endExclusive}=plan.fullPhone;
 const x=Math.round(width/2-180*ph/844),y=Math.round(cy-414*ph/844);
 const sx=Math.round(width/2+180*ph/844),sy=Math.round(cy+414*ph/844)
 const corners='[0:v]trim=start_frame='+start+':end_frame='+endExclusive+',split=4[a][b][c][d];'+[[x,y],[sx,y],[x,sy],[sx,sy]].map(([l,t],i)=>'['+'abcd'[i]+']crop=6:6:'+(l-3)+':'+(t-3)+'[p'+i+'];').join('')+'[p0][p1][p2][p3]hstack=inputs=4,format=gray[points]'
 const p=spawnSync(ffmpeg,['-hide_banner','-nostats','-xerror','-y','-threads','4','-i',file,'-filter_complex',corners,'-map','[points]','-vsync','0','-f','rawvideo','pipe:1','-map','0:v','-vf',filter,'-q:v','2','-frames:v','1','work/encoded-'+variant+'.jpg','-map','0:a','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],{maxBuffer:3000000})
 const log=p.stderr.toString()
 if(p.status!==0)throw Error(log.slice(-1000))
 const integrated=+log.match(/I:\s+(-?[.0-9]+) LUFS/)[1],peak=+log.match(/Peak:\s+(-?[.0-9]+) dBFS/)[1]
 assert.equal(p.stdout.length,144*2460)
 let min=255
 for(let i=0;i<2460;i++)for(let j=0;j<4;j++){
  let q=0;for(let k=0;k<6;k++)for(let l=0;l<6;l++)q+=p.stdout[144*i+k*24+j*6+l]
  min=Math.min(min,q/36)
  assert(q/36>89,[i+180,j,q/36])
 }
 report[variant]={file,width,height,frames:2700,fps:30,duration:90,screens:22,phoneFramesChecked:2460,minimumCornerLuma:min,integratedLUFS:integrated,peakDBTP:peak,bytes:fs.statSync(file).size}
 console.log(report[variant]);assert(peak<=-1&&Math.abs(integrated+16)<1.1)
}
fs.writeFileSync('work/qa-'+(process.argv[2]||'all')+'.json',JSON.stringify(report,null,2))
