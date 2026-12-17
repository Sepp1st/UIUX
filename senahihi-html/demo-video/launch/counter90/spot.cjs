const {createCanvas,GlobalFonts,loadImage,Path2D}=require('@napi-rs/canvas'),fs=require('fs'),{spawn}=require('child_process'),{once}=require('events');
const ffmpeg=require('@ffmpeg-installer/ffmpeg').path;
const mode=process.argv[2]||'review',aspect=process.argv[3]||'wide';
const [W,H]=({wide:[1920,1080],square:[1080,1080],vertical:[1080,1920]})[aspect],X=W/2,Y=H/2,V=H>W,N=W===H;
const C=createCanvas(W,H),c=C.getContext('2d'),pics={},areas=require('./frames/areas.json');
for(const [face,w] of [['Regular','Reg'],['Medium','Med'],['SemiBold','Semi'],['Bold','Bold']])GlobalFonts.registerFromPath('../../../assets/fonts/ttf/BeVietnamPro-'+face+'.ttf',w);
GlobalFonts.registerFromPath('../node_modules/@fontsource/fraunces/files/fraunces-latin-600-italic.woff2','Flourish');
const Pi=Math.PI,cl=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t,eo=x=>1-(1-cl(x))**4,io=x=>cl(x)**2*(3-2*cl(x)),sin=Math.sin,cos=Math.cos;
let s=0,t=0,beat=0,frame=0;
const move=(x,y,angle,scale,fn)=>{c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);fn();c.restore()};
function alpha(a,fn){if(a<=0)return;c.save();c.globalAlpha*=cl(a);fn();c.restore()}
function block(x,y,w,h,col,r=0){c.fillStyle=col;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}}
function circ(x,y,r,col){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,Pi*2);c.fillStyle=col;c.fill()}
function rule(x,y,x2,y2,col,w){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function set(font,z){c.font=(font==='Flourish'?'italic ':'')+z+'px "'+font+'"';c.textAlign='center';c.textBaseline='alphabetic'}
function label(txt,x,y,z,col=cream,font='Semi',max=W*.88){set(font,z);const width=c.measureText(txt).width;if(width>max)set(font,z*max/width);c.fillStyle=col;c.fillText(txt,x,y)}
let seed=521;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
const tile=createCanvas(360,360),tc=tile.getContext('2d'),id=tc.createImageData(360,360);
for(let i=0;i<id.data.length;i+=4){const n=rand();id.data[i]=id.data[i+1]=id.data[i+2]=n>.5?255:36;id.data[i+3]=Math.round(15*Math.abs(n-.5))}tc.putImageData(id,0,0);const grain=c.createPattern(tile,'repeat');
const {plan,scenes,wipe}=require('./edit.cjs'),{cues}=plan.fullPhone
const cream='#FFF6E4',white='#fffdf5',ink='#073e42',pine='#005859',jade='#118573',lime='#a8c84f',honey='#ffc44b',red='#ee533a',rust='#ae3429',mint='#c6ebd9',hair='#172f37',peach='#fcaf79',coral='#ff9371',sky='#80c6c9'
const palette=[cream,'#ffdbbf',pine,mint],mark=[rust,rust,honey,pine]
const pathCache={}
function path(d,col,st=0){const q=pathCache[d]??=new Path2D(d);if(st){c.strokeStyle=col;c.lineWidth=st;c.stroke(q)}else{c.fillStyle=col;c.fill(q)}}
function oval(x,y,w,h,col,rot=0){c.beginPath();c.ellipse(x,y,w,h,rot,0,2*Pi);c.fillStyle=col;c.fill()}
function bounce(u){let k=cl(u)-1;return 1+2.45*k**3+1.45*k**2}
function shine(x,y,r,col){move(x,y,0,r*(.92+.14*sin(5*s+x)),()=>path('M0 -1Q.08 -.08 .78 0Q.08 .08 0 1Q-.08 .08 -.78 0Q-.08 -.08 0 -1',col))}
function leaves(x,y,a,k=1){move(x,y,a+.03*sin(s*3+x),k,()=>{
 path('M0 0Q-72 -69 -28 -120Q-14 -135 -5 -104C30 -176 69 -105 33 -74Q61 -50 0 0',lime)
 path('M0 0Q-2 -62 15 -103M1 -28L-24 -77M3 -49L31 -83',pine,5)
})}
function tomato(x,y,a,k=1){move(x,y,a,k,()=>{
 path('M0 -39 C-54 -59 -77 -9 -47 29 Q-29 53 1 44 C37 56 72 6 48 -29Q35 -53 0 -39',red)
 path('M-49 25Q13 51 49 -24C64 -3 48 55 2 44Q-30 53 -49 25',rust)
 path('M0 -38Q-13 -57 -35 -42L-11 -34L-30 -17L-1 -29L14 -13L11 -32L36 -34L9 -41L5 -58Z',pine)
 oval(-31,-10,11,5,'#ff9e74',-.83)
})}
function helper(){woman(0,9,.98,false,0,false,true);move(0,101,-.1,.54,()=>page(0,0,0,white));move(58,80,.53,.48,pencil)}
function woman(x,y,sz,older=false,angle=0,writing=false,male=false){
 move(x,y,angle,sz,()=>{
 const dress=male?'#345b97':older?'#97455c':jade,cap=older?'#e87957':honey,skin=older?'#ed9768':peach,mane=older?'#475256':hair
 path('M-142 187L-122 38 Q-109 -8 -41 -8L40 -7Q112 -2 125 55L143 187Z',dress)
 path('M-63 -5L-49 55H51L63 -5H84L78 55L112 187H-105L-83 53L-83 -3Z',male?'#233f66':older?coral:pine)
 block(-47,94,94,65,male?sky:older?rust:jade,12);rule(-39,104,38,104,cream,3)
 block(-23,-77,46,95,skin,21);oval(0,-24,22,22,'#bf593a')
 move(0,-95+sin(s*3.1)*2,.028*sin(s*2.6)+.085*sin(t*4)*Math.exp(-t),1,()=>{
 if(!male)circ(-65,-70,43,mane);circ(-2,-13,87,mane);oval(-3,-8,86,54,cap,-.33)
 oval(-3,6,84,54,mane,-.37);circ(-67,7,15,skin);circ(65,7,15,skin)
 oval(1,7,69,73,skin)
 path('M-72 23Q-104 -70 -5 -85Q81 -81 70 13Q32 0 16 -43Q-13 -10 -63 -6L-66 20Z',mane)
 if(male)path('M-74 -7Q-115 -87 -63 -82L-77 -111Q-43 -108 -26 -99L-20 -117Q85 -121 79 -9L34 -42L35 -22L-8 -39Q-36 -9 -74 -7',hair)
 for(const i of [-1,1]){
  oval(28*i,11,4.6,(s+.22*(+older))%3.4<.11?1:7,hair)
  oval(i*46,30,13,6,'#ee7757',i*.17)
  rule(i*20,-5,i*35,-8,mane,4)
  if(!male)circ(i*69,24,6,honey)
  if(older){c.beginPath();c.arc(i*31,12,22,0,2*Pi);c.strokeStyle=hair;c.lineWidth=4;c.stroke();rule(-8,11,8,11,hair,3)}
 }
 path('M1 13L-5 27 3 28','#cd6243',3)
 path('M-13 44 Q0 57 17 41',hair,4.3)
 })
 for(let i of [-1,1]){const a=i===1&&writing?sin(s*14)*7:3*sin(s*3)
  move(i*105,44,i*.23,1,()=>{
   rule(0,0,i*6,71,dress,62)
   rule(i*6,71,-i*57,97+a,skin,37)
   circ(-i*65,96+a,22,skin)
   if(i===1&&writing)move(-65,96+a,.28+.09*sin(14*s),.55,()=>pencil())
  })}
 })
}
function pencil(){
 block(-12,-134,24,234,honey,5);block(4,-100,8,200,'#f68b43');block(-12,-134,24,28,red,4);block(-13,-112,26,15,sky)
 path('M-12 100L0 137L12 100Z','#f3bb81');path('M-5 122L0 137L5 122Z',ink)
}
function scale(){
 block(-114,10,228,131,pine,49);block(-132,119,264,32,hair,9);block(-22,-53,44,64,hair,7)
 circ(0,60,82,jade);circ(0,60,70,cream)
 for(let k=0;k<13;k++)move(0,60,(k-6)*.37,1,()=>rule(0,-59,0,k%3?-53:-46,ink,3))
 move(0,60,.67+sin(t*10)*.8*Math.exp(-t*1.7)+.08*sin(s*4),1,()=>rule(0,15,0,-53,red,6));circ(0,60,9,ink)
 move(0,-43+4*sin(t*8)*Math.exp(-t),0,1,()=>{
 for(let i=0;i<3;i++)tomato(i*87-87,-49,i-.7,1.06)
 tomato(18,-105-64*(1-eo(t/.45)),.1,.97)
 path('M-177 -39H177L119 5Q95 17 30 17H-80Q-128 19 -177 -39',sky)
 block(-183,-44,366,17,ink,8)
 })
}
function note(x,y,a){move(x,y,a,1,()=>{
 block(-139,-66,278,132,pine,12);block(-132,-58,264,116,lime,9);block(-113,-42,226,84,jade,6)
 for(let i of [-1,1]){circ(i*110,0,15,lime);circ(i*110,0,6,pine)}
 circ(0,0,51,mint);label('₫',0,21,62,pine,'Bold')
})}
function page(x,y,angle,col,name=''){
 move(x,y,angle,1,()=>{
 block(-104,-127,217,271,ink,12);block(-109,-134,214,270,col,12)
 rule(-82,-48,77,-48,ink,4)
 if(name)label(name,0,-69,36,ink,'Bold',178);else{block(-80,-105,77,22,red,4);circ(67,-94,11,jade)}
 for(let k=0;k<4;k++){
  const y=-16+32*k;rule(-80,y,-12+14*sin(k),y,sky,7);rule(21,y,73,y,pine,7)
 }
 })
}
function check(x,y,r,colour=jade){move(x,y,0,r/70,()=>{
 circ(0,0,73,colour);path('M-36 1L-10 27L40 -27',white,15)
})}
function bookArt(){
 for(let i of [-1,1]){
 c.save();c.scale(i,1);path('M0 -86Q63 -121 170 -111L183 116Q75 99 0 144Z',ink)
 path('M0 -90Q61 -133 154 -122L163 96Q56 84 0 126Z',white)
 for(let j=0;j<6;j++){let y=-68+j*27;move(14,y,0,1,()=>path('M0 0Q46 -19 119 -17',sky,3))}
 c.restore()}
 path('M-34 -105L-14 -92L-22 148L-34 134L-48 146Z',red)
 move(64+24*sin(s*4),-53+6*sin(s*16),.6+.08*cos(s*6),.96,pencil)
}
function fish(){
 for(let i of [-1,1])move(i*14,i*70+sin(s*3+i)*12,-.13,.91,()=>{
 c.scale(i,1)
 path('M-128 0L-205 -63Q-179 0 -213 62L-119 14Z',jade)
 path('M-60 -45L-26 -93L34 -50Z',ink)
 path('M-145 5Q33 -145 173 -6Q58 134 -145 5',sky)
 path('M-145 5Q33 -145 173 -6Q36 -56 -145 5',pine)
 circ(98,-6,14,cream);circ(101,-7,7,ink)
 for(let j=0;j<4;j++)move(j*35-65,1,0,1,()=>path('M4 -12Q-14 0 5 15',cream,4))
 })
}
function icon(id){
 const wobble=.045*sin(2*s)
 switch(id){
 case 'helper':helper();break;
 case 'owner':woman(0,10,.93,false,0,true);break;
 case 'tags':page(-63,-9,-.25+wobble,white,'06:20');page(61,22,.16+wobble,honey,'06:21');break
 case 'key':
 move(-4,-6,-.22+wobble,1,()=>{
 path('M-85 -18V-69C-85 -200 85 -200 85 -69V-18',ink,37)
 path('M-85 -18V-69C-85 -200 85 -200 85 -69V-18',sky,21)
 block(-125,-45,250,188,ink,42);block(-125,-56,250,183,honey,42)
 circ(0,13,29,ink);block(-12,7,24,76,ink,8);rule(-84,-32,-42,-32,cream,7)
 });break
 case 'scale':scale();break
 case 'pencil':case 'book':bookArt();break
 case 'slip':case 'stamp':case 'receipt':
 page(-18,0,-.14+wobble,white)
 if(id==='slip')move(100,-31,.52+.1*sin(8*s),1,pencil)
 else move(78,51,-.17,Math.max(.01,bounce((t-.07)/.34)),()=>check(0,0,82,red));break
 case 'cash':
 note(-23,-54,-.28+wobble);note(17,30,.13+wobble);move(83,96+8*sin(4*s),.2,1,()=>{circ(0,0,55,rust);circ(0,-6,54,honey);label('₫',0,13,57,rust,'Bold')});break
 case 'buyer':woman(0,8,.98,true);move(0,107,0,.64,()=>note(0,0,-.08));break
 case 'pair':woman(-92,10,.75,true,-.08);woman(95,2,.77,false,.09);move(0,84,.05,.55,bookArt);break
 case 'letter':case 'draft':
 move(0,12,-.12+wobble,1,()=>{
 path('M-151 -47L0 -164L151 -47V117H-151Z',rust)
 move(0,5-49*eo(t/.6),0,.84,()=>page(0,0,0,white))
 path('M-151 -47L0 44L151 -47V123H-151Z',red);path('M-151 123L0 11L151 123Z',coral)
 if(id==='draft')move(110,-60,.51,.9,pencil);else circ(0,47,24,honey)
 });break
 case 'fish':fish();break
 case 'sync':
 for(let i=0;i<2;i++)move(0,0,i*Pi+t*1.4,1,()=>{path('M-124 -4A124 124 0 0 1 114 -51',cream,19);path('M129 -19L62 -51L137 -87Z',cream)})
 check(0,0,64,red);break
 case 'folder':
 block(-159,-104,318,223,rust,14);block(-159,-131,132,65,rust,15)
 move(0,-17+12*sin(t*3),.15,.88,()=>page(0,0,0,white))
 path('M-156 129L-178 -39H178L157 129Z',honey);check(0,46,58);break
 default:throw Error(id)
 }}
function skyline(){
 const u=V?H-470:H-70
 for(let j=0;j<15;j++){
  let x=j*165-130+s*1.4%30,y=u-280+(j*113%179)
  block(x,y,150,800,'#acdacf');block(x-7,y-12,166,20,'#94cabc')
  block(x+20,y-61,5,49,pine);rule(x+3,y-53,x+40,y-53,pine,3)
  for(let i=0;i<3;i++)block(x+17+41*i,y+26,22,53,'#85bcab',7)
 }
}
function vendor(){
 path('M-410 -277H-380V336H-410ZM382 -277H410V336H382Z',pine)
 for(let i=-4;i<=4;i++)move(i*101,-326+3*sin(i+s*2),0,1,()=>{
 const color=i%2?red:'#ffdea0'
 path('M-51 -69H51V22Q51 74 0 74Q-51 74 -51 22Z',color)
 path('M-51 -50H51V8H-51Z',i%2?'#cc382b':'#f6dfae')
 })
 woman(0,-18,1.14,false,.022*sin(s*2),s<3)
 block(-436,143,872,223,ink,15);block(-452,143,904,31,'#c16b37',11)
 block(-430,173,859,173,'#ec9962')
 for(let i=-4;i<=4;i++)rule(i*103,184,i*103,341,'#cc6b41',5)
 move(-244,42,-.04,.77,scale)
 for(let i=0;i<6;i++)leaves(113+46*i,116,(i-2)*.33,1.21)
 for(let i=0;i<7;i++)tomato(96+i*50,98+16*cos(i*3),i*.85,.79)
 block(54,120,373,56,'#b85a32',7);block(50,120,376,15,honey,4)
 move(0,142,0,.35,bookArt)
}
function accent(x,y,w,col,u){
 const p=cl(u);if(!p)return
 c.save();c.beginPath();c.rect(x-w*.54,y-35,w*1.09*eo(p),80);c.clip()
 move(x,y,0,w/500,()=>path('M-256 12Q-134 -15 102 -8Q234 -5 256 8Q-7 -2 -235 25Z',col));c.restore()
}
function headline(txt,x,y,size,colour,width,delay=0,font='Bold'){
 const a=t-delay
 alpha(a/.19,()=>label(txt,x,y+44*(1-eo(a/.45)),size,colour,font,width))
}
function hook(close=false){
 const compact=V||N
 block(0,0,W,H,cream)
 circ(W*.84, H*.18+80*(1-eo(t/3)),V?270:220,honey)
 const loc=compact?X:486, baseline=V?1250:N?737:590
 skyline()
 for(let i=0;i<4;i++)move(W*(.52+.11*i)-s*9,114+58*sin(i*13)+30*sin(s+i),-.18,.8,()=>{
 let h=-18+sin(7*s+i)*16;c.beginPath();c.moveTo(-37,h);c.quadraticCurveTo(-10,-21,0,0);c.quadraticCurveTo(10,-16,37,h-4);c.strokeStyle=pine;c.lineWidth=6;c.stroke()
 })
 if(compact){block(0,0,W,V?666:422,cream)}
 move(loc,baseline,0,(compact?(N?.77:1.09):1)*(1+.05*io(t/4)),vendor)
 const x=compact?X:1394,y=compact?(V?235:114):266
 const z=compact?(N?83:110):117
 if(!close){
 headline('6:12 AM',x,y-28,compact?34:40,rust,550,-.2)
 headline('Two crates.',x,y+z*.97,z,ink,compact?940:780,-.14)
 headline('One sale.',x,y+z*2.02,z*1.1,rust,compact?900:760,.35,'Flourish')
 accent(x,y+z*2.02+33,z*3.9,red,(t-.63)/.51)
 headline('What if the buyer only pays part?',x,y+z*2.02+113,compact?34:41,ink,compact?940:780,1.08,'Med')
 }else{
 headline('All recorded.',x,y+z*.78,z*.95,ink,850,-.15)
 headline('Next, please!',x,y+z*1.9,z,rust,compact?900:800,.07,'Flourish')
 }
 const ground=V?H-10:N?H+42:1052
 for(let i=0;i<12;i++)leaves(-135+i*199,ground+120,.55*sin(i*7),2.15)
 for(let i=0;i<10;i++)tomato(-100+232*i,ground+42+40*cos(i*11),i*.56,1.78)
}
const book=new Path2D('M12 7v14m-9-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4a4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3a3 3 0 0 0-3-3z');
function logo(x,y,d,bg=honey,stroke=ink){move(x,y,0,d/100,()=>{block(-50,-50,100,100,bg,27);c.translate(-33,-33);c.scale(2.75,2.75);c.lineJoin=c.lineCap='round';c.lineWidth=1.9;c.strokeStyle=stroke;c.stroke(book)})}
function brand(end){
 block(0,0,W,H,pine)
 let m=V?1.15:N?.85:1
 for(let i of [-1,1])for(let j of [-1,1])move(X+i*(X-13),Y+j*(Y-18),i>0?-.72:.74,1,()=>{
  for(let a=-1;a<=1;a++)leaves(0,0,a*.5+(j==-1?Pi:0),m*2.47)
  tomato(15,15,s*.1,2.1*m)
 })
 for(let i of [-1,1]){shine(X+i*424*m,Y+126*i,35*m,honey);shine(X+i*385*m,Y-132*i,18*m,cream)}
 move(X,Y,0,m*(1+.12*(1-cl(t/.3))**3),()=>{
 logo(0,-213,163)
 label('Sổ Chợ',0,92,212,cream,'Bold',853)
 accent(10,138,562,honey,t/.63)
 headline(end?'Open your stall’s ledger.':'A ledger for the morning rush.',0,250,52,white,1010,.13,'Med')
 if(end)headline('SenaHiHi',0,337,36,honey,750,.4,'Semi')
 })
}
function backdrop(idx,id){
 let col=palette[idx],fg=idx===2?cream:ink
 block(0,0,W,H,col)
 const prominent=idx===2?'#146664':idx===1?'#f9cab1':idx===3?'#b0e1cd':'#f4e8ca'
 const origin=V?H*.68:N?H*.72:H*.78
 for(let j=0;j<10;j++)rule(0,origin+68*j,W,origin+68*j,prominent,2)
 const xy=V?[X,240]:N?[W-168,420]:[W-354,538]
 const k=V?.94:N?.64:1.27
 move(...xy,.04*sin(s),k,()=>{
 circ(0,0,218,prominent)
 const pop=bounce((t+.04)/.47)
 move(0,5*sin(2*s)+65*(1-pop),.12*(1-pop),.7+.3*pop,()=>alpha((t+.04)/.21,()=>icon(id)))
 for(let j of [-1,1]){
  shine(176*j,128*j,20,idx==2?honey:red)
  shine(198*j,-128*j,13,idx==2?white:pine)
 }
 })
 if(!V){
  move(W-55,H-38,-.5,1,()=>{leaves(0,65,-.7,1.75);leaves(12,50,.55,1.55);tomato(0,54,.5,1.27)})
  move(28,H+47,.5,1,()=>{leaves(5,20,-.25,1.32);leaves(39,3,.43,1.56)})
 }
 const brandX=V?116:N?65:108,brandY=V?130:N?91:108
 logo(brandX,brandY,54,idx==2?honey:pine,idx==2?pine:cream)
 set('Bold',32);c.textAlign='left';c.fillStyle=fg;c.fillText('Sổ Chợ',brandX+43,brandY+11)
}
function words(idx,head,body){
 let a=head.split('|'),b=body.split('|')
 const fg=idx===2?cream:ink,x=V?X:N?165:354,z=V?74:N?47:86,m=V?973:N?297:614
 const y=V?1593:N?725:508
 if(V){
  const l=a.join(' ');headline(l,x,y,78,fg,m,.02)
  accent(x,y+32,335,idx===2?honey:red,(t-.15)/.4)
  b.forEach((v,j)=>headline(v,x,y+117+j*56,44,fg,m,.16+.04*j,'Med'))
 }else{
  const yy=y-(a.length-1)*z*.52
  a.forEach((v,j)=>headline(v,x,yy+j*z*1.13,z,j===1?mark[idx]:fg,m,.09*j))
  const base=yy+(a.length-1)*z*1.13
  accent(x,base+z*.38,m*.56,idx===2?honey:red,(t-.17)/.41)
  b.forEach((v,j)=>headline(v,x,base+z*1.45+j*(N?30:48),N?23:36,fg,m,.17+.055*j,'Med'))
 }
}
const ph=V?1006:N?766:951,cy=V?940:Y
function pointer(idx){
 if(V||N)return
 let i=cues.findLastIndex(v=>v.frame<=frame)
 let cue=cues[i],stop=cues[i+1]?.frame||plan.fullPhone.endExclusive
 if(!['match','found','details','debt','saved','pay','paid','history','message','approve','fixed','duplicate','copy','day'].includes(cue.name))return
 const age=frame-cue.frame,fade=io((stop-frame)/9)
 if(age<2||fade===0)return
 let [x,y,w,h]=cue.target
 let tx=X+ph*208/844+16,ty=cy+ph*(y+h/2-422)/844,dir=ty>Y?-1:1
 let p=new Path2D()
 p.moveTo(tx+199,ty+82*dir);p.bezierCurveTo(tx+147,ty+150*dir,tx+131,ty+46*dir,tx+173,ty+44*dir)
 p.bezierCurveTo(tx+215,ty+45*dir,tx+169,ty+119*dir,tx+91,ty+36*dir)
 p.quadraticCurveTo(tx+52,ty-5*dir,tx,ty)
 const col=idx===2?honey:rust
 alpha(fade,()=>{c.translate(tx,ty);c.scale(.67,.79);c.translate(-tx,-ty);
 c.save();c.lineWidth=7;c.strokeStyle=col;c.setLineDash([510*eo((age-2)/19),640]);c.stroke(p);c.restore()
 if(age>10)move(tx,ty,0,eo((age-10)/7),()=>path('M28 -18L0 0L27 15',col,7))
 })
}
function device(){
 const i=cues.findLastIndex(q=>q.frame<=frame),item=cues[i],end=cues[i+1]?.frame??plan.fullPhone.endExclusive
 const {name,target,tapFrame,tapBox}=item
 move(X,cy,0,ph/844,()=>{
 c.translate(-195,-422)
 block(-11,-5,416,869,'#062d3344',35)
 block(-12,-12,414,868,'#1e3336',30);block(-10,-10,410,864,'#81958e',29);block(-8,-8,406,860,'#13242a',27)
 block(-2,-2,394,848,white,6)
 c.drawImage(pics[name],0,0,390,844)
 const [x,y,w,h]=target
 const f=io((frame-item.frame)/7)*io((end-frame)/6)
 if(x<4||x+w>386||y+h>840)throw Error(name+' '+target)
 alpha(f,()=>{
 const box=new Path2D();box.roundRect(x-3,y-3,w+6,h+6,13)
 const mask=new Path2D();mask.rect(0,0,390,844);mask.addPath(box);c.fillStyle='rgba(3,41,43,.21)';c.fill(mask,'evenodd')
 c.strokeStyle='#f5a117';c.lineWidth=3.6;c.stroke(box)
 })
 if(tapFrame){
  const [l,b,w,h]=tapBox,tx=l+w*(w>250?.81:.5),ty=b+h/2,u=(frame-tapFrame+15)/15
  if(u>0)alpha(sin(u*Pi)**.52,()=>{
   circ(tx,ty,10,honey);c.beginPath();c.arc(tx,ty,11+u*19,0,2*Pi);c.strokeStyle='#ff8a2f';c.lineWidth=3;c.stroke()
   circ(tx,ty,5,cream)
  })
 }
 })
}
function swish(){
 for(const at of wipe){
 const dt=s-at
 if(dt<-.28||dt>=.28||([4,88].includes(at)&&dt>=0))continue
 const from=scenes[scenes.findIndex(g=>g[0]==at)-1],to=scenes.find(g=>g[0]==at)
 const shift=dt<0?io(1+dt/.28)-1:io(dt/.28)
 move(X+shift*W*1.25,Y,-.065,1,()=>{
 for(let j=0;j<10;j++){
 let w=W*1.13+sin(9*j)*W*.08
 block(-w/2,-H*.64+j*H*.136,w,H*.165,honey,H*.08)
 block(-w/2+40,-H*.64+j*H*.136,w-80,H*.16,palette[to[1]],H*.08)
 }
 })
 }}
function draw(f){
 frame=f;s=f/30;beat=s*2
 const [at,idx,id,h,b]=scenes.findLast(q=>q[0]<=s);t=s-at
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';c.lineCap=c.lineJoin='round'
 if(id==='market'||id==='return')hook(id==='return')

 else if(id==='reveal'||id==='finish')brand(id==='finish')
 else {backdrop(idx,id);words(idx,h,b);pointer(idx)}
 swish()
 block(0,0,W,H,grain)
 if(f>=plan.fullPhone.start&&f<plan.fullPhone.endExclusive)device()
 c.restore()
}
async function main(){
 for(const name of new Set(cues.map(q=>q.name)))pics[name]=await loadImage('frames/'+name+'.png')
 const frames=scenes.map(([at],i)=>Math.round(30*(at+Math.min(1.45,((scenes[i+1]?.[0]??90)-at)*.58))))
 if(mode==='review'){
 const cols=V?7:N?6:4,w=V?196:N?259:396,h=Math.round(w*H/W)
 const contact=createCanvas((w+4)*cols,(h+4)*Math.ceil(frames.length/cols)),cc=contact.getContext('2d')
 for(const [i,f] of frames.entries()){draw(f);cc.drawImage(C,(i%cols)*(w+4),Math.floor(i/cols)*(h+4),w,h)}
 fs.writeFileSync('work/'+aspect+'.jpg',contact.toBuffer('image/jpeg',94));return
 }
 if(mode==='still'){draw(+process.argv[4]);fs.writeFileSync('work/'+aspect+'-'+process.argv[4]+'.jpg',C.toBuffer('image/jpeg',95));return}
 const file='SoCho-Counter90-'+aspect+'.mp4'
 const enc=spawn(ffmpeg,['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','30','-i','pipe:0','-i','work/market.wav','-map','0:v','-map','1:a','-c:a','aac','-b:a','224k','-ar','48000','-af','loudnorm=I=-16:TP=-1.7:LRA=8','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-threads','4','-crf','16','-movflags','+faststart','-metadata','title=Sổ Chợ | A morning at the market','-metadata','artist=SenaHiHi','work/'+file],{stdio:['pipe','inherit','inherit']})
 const done=once(enc,'exit')
 for(let i=0;i<plan.frames;i++){draw(i);if(!enc.stdin.write(C.data()))await once(enc.stdin,'drain');if(i%480===0)console.log(aspect,i,new Date().toISOString())}
 enc.stdin.end();if((await done)[0])throw Error(file)
 fs.renameSync('work/'+file,file)
}
main().catch(e=>{console.error(e);process.exitCode=1})
