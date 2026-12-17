// Export character poses and props from the motion master.
const {readFileSync}=require('fs')
const source=readFileSync('spot.cjs','utf8').split('async function main()')[0]
new Function('require', source+'\n('+stills.toString()+')()')(require)
function stills(){
const dir=process.argv[2]||'work/stills'
fs.mkdirSync(dir,{recursive:true})
const save=(i,img)=>{const png=i===3||i===7||i>=21&&i!==33; fs.writeFileSync(dir+'/image'+i+(png?'.png':'.jpeg'),img.toBuffer(png?'image/png':'image/jpeg',96))}
function art(i,hue,render){
 const big=[1,2,33].includes(i),h=big?1080:680,w=Math.round(h*({1:.956,2:.775,3:1.515,4:1.119,5:1.119,6:1.119,33:.852}[i]||1.513))
 t=1.65;s=1.61+i*.22;if(s%3.4<.22)s+=.34
 c.save();c.lineJoin=c.lineCap='round';block(0,0,w,h,hue)
 move(w/2,h/2,0,h/480,()=>{
 circ(0,-7,205,hue===mint?'#a9deca':hue===cream?'#ffe8ad':hue===pine?'#126969':'#ffc28e')
 for(let j of [-1,1]){shine((big?150:190)*j,130*j,17,hue===pine?honey:rust);shine((big?162:202)*j,-134*j,9,hue===pine?white:pine)}
 render()
 })
 block(0,0,w,h,grain);c.restore()
 const out=createCanvas(w,h);out.getContext('2d').drawImage(C,0,0,w,h,0,0,w,h);save(i,out)
}
const play=(id,x=0,y=0,k=1,r=0)=>move(x,y,r,k,()=>icon(id))
art(1,cream,()=>{move(0,15,0,.51,vendor);for(let i=-2;i<=2;i++)leaves(i*95,320,i*.22,1.03);for(let i=-2;i<=2;i++)tomato(i*99,261+8*sin(i),i,.98)})
art(2,mint,()=>{move(0,-22,0,.9,scale);move(-7,127,0,.65,bookArt)})
art(3,cream,()=>{play('helper',-128,-6,.92,.06);play('owner',128,-6,.92,-.08);move(0,116,0,.69,bookArt)})
art(4,mint,()=>play('owner',0,5,1.1))
art(5,cream,()=>play('helper',0,3,1.05))
art(6,'#ffdbbf',()=>play('buyer',0,1,1.03))
art(12,cream,()=>move(0,5,0,.62,vendor))
art(13,mint,()=>{play('buyer',-124,3,1);play('cash',128,2,.78)})
art(14,'#ffdbbf',()=>{play('owner',-103,0,1);play('slip',118,12,.97)})
art(15,cream,()=>{woman(-122,6,.98,true);woman(124,4,.99);move(0,115,.14,.81,()=>note(0,0,0))})
art(16,mint,()=>{play('owner',-118,7,1.03);play('receipt',123,17,1)})
art(17,cream,()=>play('pair',0,3,1.27))
art(18,'#ffdbbf',()=>{play('helper',-108,3,1.03);page(122,-6,.12,white,'150.000 ₫')})
art(19,cream,()=>{play('helper',-108,3,1.03);page(122,-6,.12,white,'100.000 ₫');move(205,25,.47,.94,pencil)})
art(20,mint,()=>{play('helper',-126,8,.98,.06);play('owner',126,6,1,-.07);check(0,101,71)})
art(33,'#ffdbbf',()=>{play('owner',0,-13,1.04);move(-1,120,-.06,.66,bookArt);tomato(-163,160,.1,1.04);tomato(163,170,.23,1.1)})
;(async()=>{for(const [i,n] of [[7,'pay'],[21,'home'],[23,'found'],[25,'debt'],[27,'saved'],[30,'history'],[32,'approve']]){
 const a=createCanvas(812,1720),ctx=a.getContext('2d');ctx.fillStyle='#102e2c';ctx.fillRect(0,0,812,1720);ctx.drawImage(await loadImage('frames/'+n+'.png'),16,16);save(i,a)
}})()
}
