const {createCanvas,GlobalFonts,loadImage,Path2D}=require('@napi-rs/canvas'),fs=require('fs'),{spawn}=require('child_process'),{once}=require('events');
const ffmpeg=require('@ffmpeg-installer/ffmpeg').path;
const mode=process.argv[2]||'review',aspect=process.argv[3]||'wide';
const [W,H]=({wide:[1920,1080],square:[1080,1080],vertical:[1080,1920]})[aspect],X=W/2,Y=H/2,V=H>W,N=W===H;
const C=createCanvas(W,H),c=C.getContext('2d'),pics={},areas=require('./frames/areas.json');
for(const [face,w] of [['Regular','Reg'],['Medium','Med'],['SemiBold','Semi'],['Bold','Bold']])GlobalFonts.registerFromPath('../../assets/fonts/ttf/BeVietnamPro-'+face+'.ttf',w);
GlobalFonts.registerFromPath('node_modules/@fontsource/fraunces/files/fraunces-latin-600-italic.woff2','Flourish');
const cream='#fff4d9',green='#063f3c',dark='#022f30',leaf='#bceda4',gold='#ffca59',orange='#ec502f',white='#fffdf6';
const Pi=Math.PI,cl=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t,eo=x=>1-(1-cl(x))**4,io=x=>cl(x)**2*(3-2*cl(x)),sin=Math.sin,cos=Math.cos;
let s=0,t=0,beat=0,frame=0;
const move=(x,y,angle,scale,fn)=>{c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);fn();c.restore()};
function alpha(a,fn){if(a<=0)return;c.save();c.globalAlpha*=cl(a);fn();c.restore()}
function block(x,y,w,h,col,r=0){c.fillStyle=col;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}}
function circ(x,y,r,col){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,Pi*2);c.fillStyle=col;c.fill()}
function rule(x,y,x2,y2,col,w){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function set(font,z){c.font=(font==='Flourish'?'italic ':'')+z+'px "'+font+'"';c.textAlign='center';c.textBaseline='alphabetic'}
function label(txt,x,y,z,col=cream,font='Semi',max=W*.88){set(font,z);const width=c.measureText(txt).width;if(width>max)set(font,z*max/width);c.fillStyle=col;c.fillText(txt,x,y)}
function appear(txt,x,y,z,col,font,max,u=t){const a=eo(u/.43);alpha(u/.22,()=>label(txt,x,y+(1-a)*48,z,col,font,max))}
function cover(img,zoom=1,fx=.5,fy=.5){const a=pics[img],sc=Math.max(W/a.width,H/a.height)*zoom,w=a.width*sc,h=a.height*sc;c.drawImage(a,(W-w)*fx,(H-h)*fy,w,h)}
function veil(top,bottom,colour='0,26,25'){let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba('+colour+','+top+')');g.addColorStop(.36,'rgba('+colour+',0.035)');g.addColorStop(1,'rgba('+colour+','+bottom+')');block(0,0,W,H,g)}
let seed=521;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
const specks=Array.from({length:65},()=>[rand(),rand(),rand(),rand()]);
function dust(){for(const [a,b,d,k] of specks)alpha(.12+.28*(.5+.5*sin(s*2+7*k)),()=>circ(a*W+24*sin(s*.52+k*60),H*((b+1-s*.005*(d+1))%1),1+d*2.7,'#ffe9a7'))}
function desk(dim=.23){if(V){move(X,Y,Pi/2,1,()=>{const width=H*(1.045+.024*sin(s*.41));c.drawImage(pics.table,-width/2,-width*.28125,width,width*.5625)})}else cover('table',1.035+.023*sin(s*.43),.5+.045*sin(s*.2),.5);block(0,0,W,H,'rgba(0,31,28,'+dim+')')}
const tile=createCanvas(360,360),tc=tile.getContext('2d'),id=tc.createImageData(360,360);
for(let i=0;i<id.data.length;i+=4){const n=rand();id.data[i]=id.data[i+1]=id.data[i+2]=n>.5?255:36;id.data[i+3]=Math.round(15*Math.abs(n-.5))}tc.putImageData(id,0,0);const grain=c.createPattern(tile,'repeat');
function paper(bg=cream,ink='#dfd9bb'){block(0,0,W,H,bg);for(let y=-55+(s*12)%60;y<H;y+=60)rule(0,y,W,y,ink,1.4);block(0,0,W,H,grain)}
function citrus(x,y,r,ang,colour=orange,inside=cream){move(x,y,ang,r/100,()=>{
 circ(0,0,100,colour);circ(0,0,87,inside);circ(0,0,81,colour);
 for(let k=0;k<9;k++){let a=k*2*Pi/9;rule(0,0,85*cos(a),85*sin(a),inside,4.6);move(51*cos(a+.33),51*sin(a+.33),a+.33,1,()=>{c.beginPath();c.ellipse(0,0,8,3,0,0,Pi*2);c.fillStyle=inside;c.fill()})}
 circ(0,0,8,inside);
})}
function edges(bg=cream){const a=bg===cream;paper(bg,a?'#e8dfc6':'#124b45');const r=W>1080?208:N?88:105;
 citrus(16,80+sin(s)*10,r*1.23,s*.08,a?'#f5a431':'#f5a431',cream);
 citrus(W-12,H-96,r*1.28,-s*.11,a?orange:leaf,a?cream:green);
 citrus(W-68,-40,r*.8,s*.18,a?'#719444':gold,a?cream:green);
 citrus(-30,H-62,r*.83,-s*.16,a?'#618758':orange,a?cream:green);
}
function star(x,y,r,a,col){move(x,y,a,1,()=>{for(let i=0;i<4;i++){c.rotate(Pi/4);rule(-r,0,r,0,col,r*.15)}})}
const book=new Path2D('M12 7v14m-9-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4a4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3a3 3 0 0 0-3-3z');
function logo(x,y,d,bg=gold,stroke=green){move(x,y,0,d/100,()=>{block(-50,-50,100,100,bg,27);c.translate(-33,-33);c.scale(2.75,2.75);c.lineJoin=c.lineCap='round';c.lineWidth=1.9;c.strokeStyle=stroke;c.stroke(book)})}
function wordmark(end=false){
 desk(.31);const u=Math.min(1,t/.34),sc=1+.14*(1-u)**4;
 move(X,Y-(V?55:15),0,sc,()=>{
 const a=V?1.08:1;
 logo(0,-178*a,140*a);
 label('Sổ Chợ',0,88,204,cream,'Bold',W*.76);
 const text=end?'Try the interactive demo.':'A pocket ledger for market stalls.';
 appear(text,0,184,V?53:49,gold,'Med',W*.86,t-.1);
 if(end)appear('By Team SenaHiHi',0,264,30,cream,'Reg',700,t-.27);
 else{for(let i of [-1,1])star(i*Math.min(W*.41,433),-24,32*eo(t/.3),i*eo(t/.55),gold)}
 });
}
function ring(x,y,at,start=16,end=40){const u=(s-at+.23)/.58;if(u<0||u>=1)return;alpha(1-io(u),()=>{circ(x,y,start*(1-u*.45),'#ffab28b0');c.beginPath();c.arc(x,y,mix(start,end,eo(u)),0,Pi*2);c.lineWidth=3;c.strokeStyle='#ff8c13';c.stroke()})}
// Each cue uses the full 390 × 844 screen. Coordinates come from the prototype DOM.
// [start in seconds, screen, target, tap at end, tap target]
const duration=90,firstUI=10,endUI=84;
const cues=[
 [10,'home','search-box',11.5],[11.5,'found','search-box'],
 [13,'found','customer:tu',16],
 [16,'private','balance-card'],[18,'private','reveal',19],
 [19,'open','balance-card'],[21.5,'open','new-debt',23],
 [23,'blank','amount-entry',25,'key:1'],
 [25,'one','amount-entry',26,'key:000'],[26,'oneK','amount-entry',27,'key:0'],
 [27,'tenK','amount-entry',28,'key:0'],[28,'debt','amount-entry'],
 [29.5,'debt','balance-preview'],[32.5,'debt','save-debt',34],
 [34,'saved',[95,190,200,104]],[35.5,'saved',[23,510,344,65]],[37,'saved','go:w02',38.5],
 [38.5,'afterDebt','new-payment',40],[40,'payBlank','amount:50.000',41.5],
 [41.5,'pay','amount-entry'],[43,'pay',[210,412,155,70]],[44.5,'pay','save-payment',46],
 [46,'paid',[95,190,200,104]],[48,'paid',[26,389,338,186]],
 [50.5,'paid','go:w02',52],[52,'afterPay','go:w08',54],
 [54,'history',[20,462,350,128]],[56,'history',[20,604,350,131]],
 [58,'error','audit-box'],[60,'error','field'],[61.5,'error','propose-correction',63],
 [63,'approve','comparison'],[65,'approve',[207,278,160,92]],
 [66.5,'approve',[20,435,350,130]],[68,'approve','approve-correction',69.5],
 [69.5,'fixed','balance-card'],[71.5,'fixed','go:w16',73],
 [73,'day',null],[75,'day','day-block'],[78,'day','day-block#1'],
 [81,'day','summary-primary']
];
const phoneHeight=V?1318:824,phoneCenter=V?790:454;
function bounds(name,target){
 if(Array.isArray(target))return target;
 const [k,i=0]=target.split('#');
 return areas[name][k][i];
}
function spotlight(box,intensity){
 const [x,y,w,h]=box;
 if(x<5||y<5||x+w>385||y+h>839)throw Error('Focus outside screen at '+frame);
 const pad=3,r=Math.min(16,h/3);
 const opening=new Path2D();
 opening.roundRect(x-pad,y-pad,w+pad*2,h+pad*2,r);
 const shade=new Path2D();
 shade.roundRect(-3,-3,396,850,10);shade.addPath(opening);
 c.save();
 c.globalAlpha=intensity;
 c.fillStyle='rgba(1,32,33,.28)';c.fill(shade,'evenodd');
 c.strokeStyle='#ffbc32';c.shadowColor='#ffad1da8';c.shadowBlur=5;
 c.lineWidth=3.2;c.stroke(opening);
 c.restore();
}
function phone(){
 const halfHeight=434*phoneHeight/844;
 if(phoneCenter-halfHeight<24||phoneCenter+halfHeight>=(V?H*.816-65:H-122-59))throw Error('Phone clearance, frame '+frame);
 const index=cues.findLastIndex(cue=>cue[0]<=s);
 const [at,name,target,tap,tapTarget=target]=cues[index];
 const end=cues[index+1]?.[0]??endUI;
 move(X,phoneCenter,0,phoneHeight/844,()=>{
  c.translate(-195,-422);
  c.save();c.shadowOffsetY=14;c.shadowBlur=32;c.shadowColor='#001a21b0';
  block(-12,-12,414,868,'#192c2b',31);c.restore();
  const rim=c.createLinearGradient(-9,0,400,820);
  ['#f2f4ea','#626f66','#eff4ed','#6e7771','#1a2222','#f1f5e9'].forEach((v,i)=>rim.addColorStop(i/5,v));
  block(-12,-12,414,868,rim,31);block(-10,-10,410,864,'#101a19',29);
  // No source rectangle or clipping path. Keep even the corners of the HTML capture.
  block(-3,-3,396,850,'#fff',10);
  c.drawImage(pics[name],0,0,390,844);
  if(target){
   const same=(other)=>other&&JSON.stringify(target)===JSON.stringify(other[2]);
   const fadeIn=same(cues[index-1])?1:eo((s-at)/.32);
   const fadeOut=same(cues[index+1])?1:io((end-s)/.24);
   spotlight(bounds(name,target),fadeIn*fadeOut);
  }
  if(tap){
   const [x,y,w,h]=bounds(name,tapTarget);
   ring(x+w/2,y+h/2,tap-.28,10,Math.min(27,h*.46));
  }
 });
}
function caption(text,sub='',onLight=false,u=t){
 const y=V?H*.816:H-122;
 if(!onLight){
  const g=c.createLinearGradient(0,y-115,0,y+105);
  g.addColorStop(0,'rgba(0,24,22,0)');g.addColorStop(1,'rgba(0,24,22,.72)');
  block(0,y-115,W,H,g);
 }
 appear(text,X,y,V?61:53,onLight?green:cream,'Bold',N?W*.73:W*.84,u);
 if(sub)appear(sub,X,y+(V?77:55),V?38:33,onLight?green:gold,'Med',N?W*.75:W*.84,u-.1)
}
function stroke(cx,y,w,k=1,color=orange){if(k<=0)return;c.save();c.translate(cx-w/2,y);c.beginPath();c.rect(-4,-28,(w+8)*eo(k),70);c.clip();c.beginPath();c.moveTo(0,12);c.quadraticCurveTo(w*.45,-10,w,1);c.lineWidth=7;c.strokeStyle=color;c.lineCap='round';c.stroke();c.restore()}
const notes={
 search:['Search for Bà Tư.'],
 find:['Which Bà Tư?','“Giỏ đỏ” means “red basket”.'],
 privacy:['Her balance stays hidden.','Tap to show it in private.'],
 show:['She owes 200,000 VND.'],
 credit:['Today, she buys on credit.'],
 type:['Enter 100,000 VND.'],
 before:['Check the new balance.','200,000 + 100,000 = 300,000 VND'],
 saved:['Saved. Even offline.'],
 repay:['She pays back 50,000 VND.'],
 remaining:['She still owes 250,000 VND.'],
 received:['Payment saved.','50,000 VND received. 250,000 VND left to pay.'],
 reopen:['Open her ledger to check together.'],
 history:['Check both entries.','See who recorded each one and when.'],
 wrong:['Hiếu spots a mistake.','He entered 150,000 instead of 100,000 VND.'],
 compare:['He asks the owner to correct it.','She can compare both amounts.'],
 review:['The owner checks the reason.'],
 corrected:['Corrected to 100,000 VND.'],
 daily:['This morning’s totals'],
 sales:['Sales','Everything sold so far, including sales on credit.'],
 receipts:['Money received','Sales paid on the spot, plus repayments.'],
 outstanding:['Still owed','All customers’ balances, including earlier debt.'],

};
const cuts=[
 [0,'market'],[2,'same'],[4,'which'],[6,'basket'],[8,'brand'],
 [10,'search'],[13,'find'],[16,'privacy'],[19,'show'],[22,'credit'],[24.5,'type'],
 [29.5,'before'],[34,'saved'],[38.5,'repay'],[43,'remaining'],[46,'received'],
 [50.5,'reopen'],[54,'history'],[58,'wrong'],[61.5,'compare'],[66.5,'review'],
 [69.5,'corrected'],[73,'daily'],[75,'sales'],[78,'receipts'],[81,'outstanding'],
 [84,'morning'],[86,'finish']];
const transitions={4:gold,8:orange,22:gold,38.5:leaf,58:orange,73:leaf,86:gold};
if(mode==='plan'){
 const plan={
  title:'Sổ Chợ | A morning at the market',fps:30,frames:duration*30,bpm:120,offset:0,framesPerBeat:15,
  beats:Array.from({length:duration*2},(_,i)=>15*i),
  halfBeats:Array.from({length:duration*2},(_,i)=>Math.round(15*i+7.5)),
  hits:{reveal:240,digits:[750,780,810,840],save:1020,payment:1380,approval:2085,morningTotals:2190,brand:2580},
  retimes:[],
  fullPhone:{start:firstUI*30,endExclusive:endUI*30,cues:cues.map(([at,name,target,tap])=>({frame:at*30,name,target,tapFrame:tap?tap*30:undefined}))},
  shots:cuts.map(([start,shot],i)=>({
   shot,frame:start*30,endExclusive:(cuts[i+1]?.[0]??duration)*30,
   ...(transitions[start]?{wipeFromFrame:start*30-9,wipeColor:transitions[start]}:{})
  }))
 };
 fs.writeFileSync('edit-plan.json',JSON.stringify(plan,null,2)+'\n');
 process.exit(0)
}
function draw(f){
 frame=f;s=f/30;beat=s*2;const [start,id]=cuts.filter(([q])=>q<=s).at(-1);t=s-start;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
 switch(id){
 case 'market':
  cover('market',1.15-.11*eo(s/2),V?.238:N?.18:.5,.34);veil(.04,.74);dust();
  appear('Two customers.',X,H*(V?.756:.825),V?100:113,cream,'Bold',W*.86,t+.1);
  stroke(X,H*(V?.756:.825)+19,Math.min(730,W*.64),(t-.32)/.55,gold);break;
 case 'same':
  edges();appear('One name.',X,Y+42,V?154:175,green,'Flourish',W*.76);
  stroke(X,Y+98,Math.min(640,W*.63),(t-.25)/.48,orange);break;
 case 'which':
  desk(.34);appear('Which',X,Y-52,116,cream,'Flourish',W*.8);appear('Bà Tư?',X,Y+160,229,gold,'Bold',W*.86,t-.12);stroke(X,Y+186,640,(t-.4)/.5,orange);break;
 case 'basket':
  cover('market',2.17+.27*io(t/2),.09,.97);veil(.08,.73);caption('The one with the red basket.');break;
 case 'brand':wordmark();break;
 default:
  if(!notes[id])throw Error('Missing shot '+id);
  desk(.32);dust();break;
 case 'morning':cover('market',1.16-.13*io(t/2),V?.93:N?.975:.54,.07);veil(.015,.63);dust();caption('Back to the morning rush.');break;
 case 'finish':wordmark(true);break;
 }
 for(const [k,col] of Object.entries(transitions)){
  const dt=s-Number(k);
  if(dt>=-.3&&dt<0){
   const a=cl(1+dt/.3),r=Math.hypot(W,H)*.59*a*a*a;
   if(notes[id]){
    for(const x of [0,W])citrus(x,H*.44,r*.52,a*.6,col,col===leaf?green:cream);
   }else{
    circ(X,Y,r,col);if(a>.52)citrus(X,Y,r*.68,a*.7,col,col===leaf?green:cream);
   }
  }
 }
 if(Boolean(notes[id])!==(f>=firstUI*30&&f<endUI*30))throw Error("Unexpected phone visibility on frame "+f);
 if(notes[id]){
  caption(...notes[id]);
  phone();
 }
 c.restore();
}
async function main(){
 for(const k of ['market','table',...Object.keys(areas)])pics[k]=await loadImage((areas[k]?'frames/':'')+k+'.png');
 const path='SoCho-Launch-90s-'+aspect;
 const output='work/morning-'+aspect+'.mp4';
 const frames=cuts.map(([q],i)=>Math.round(q*30+Math.min(33,((cuts[i+1]?.[0]||duration)-q)*19)));
 if(mode==='review'){
  const cols=V?7:N?6:4,w=V?192:N?255:384,h=Math.round(w*H/W);
  const contact=createCanvas((w+4)*cols,(h+4)*Math.ceil(frames.length/cols)),cc=contact.getContext('2d');
  cc.fillStyle='black';cc.fillRect(0,0,contact.width,contact.height);
  for(const [i,f] of frames.entries()){draw(f);cc.drawImage(C,(i%cols)*(w+4),Math.floor(i/cols)*(h+4),w,h)}
  fs.writeFileSync('work/review-'+aspect+'.jpg',contact.toBuffer('image/jpeg',93));
  draw(265);fs.writeFileSync('work/'+aspect+'.jpg',C.toBuffer('image/jpeg',94));return
 }
 if(mode==='still'){draw(+process.argv[4]);fs.writeFileSync('work/test-'+aspect+'.jpg',C.toBuffer('image/jpeg',95));return}
 const proc=spawn(ffmpeg,['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','30','-i','pipe:0','-i','work/market.wav','-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','224k','-ar','48000','-af','loudnorm=I=-16:TP=-1.7:LRA=8','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-threads','4','-crf','17','-movflags','+faststart','-metadata','title=Sổ Chợ | A morning at the market','-metadata','artist=Team SenaHiHi',output],{stdio:['pipe','inherit','inherit']});
 const done=once(proc,'exit');
 for(let f=0;f<duration*30;f++){
  draw(f);if(!proc.stdin.write(C.data()))await once(proc.stdin,'drain');
  if(f%300===0)console.log(aspect,f,new Date().toISOString());
 }
 proc.stdin.end();if((await done)[0])throw Error('encoding failed');
 fs.renameSync(output,path+'.mp4');
}
main().catch(e=>{console.error(e);process.exitCode=1})
