from pathlib import Path

root=Path(__file__).resolve().parent
source=(root/'stage.html').read_text()
extra='''
<style>
.device{transform-origin:center;transition:transform .7s cubic-bezier(.2,.75,.25,1);will-change:transform}
.edition{transition:opacity .35s}.copy-inner{will-change:transform,opacity}.headline .title-line{display:block}
.copy-inner.enter .eyebrow{animation:wordIn .6s both}.copy-inner.enter .title-line{animation:wordIn .7s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i)*.08s)}
.copy-inner.enter .explanation{animation:wordIn .65s .12s both}.copy-inner.enter .proof{animation:wordIn .65s .2s both}
.film-started .brand{animation:brandIn .75s both}.film-started .device{animation:phoneIn .9s cubic-bezier(.16,1,.3,1) both}
.focus.visible{animation:focusPulse 1.8s ease-in-out infinite}.proof{border-left-width:4px}.chapters span.active{transition:color .2s,border-color .2s;box-shadow:0 -1px 0 #06525c}
.chapterfx{position:absolute;inset:0;z-index:70;pointer-events:none;display:none;background:#06525c;color:#f7f9f8;overflow:hidden}
.chapterfx.active{display:flex;align-items:center;animation-duration:.92s;animation-fill-mode:both;animation-timing-function:cubic-bezier(.65,0,.35,1)}
.chapterfx:after{content:'';position:absolute;right:-80px;top:-40px;width:180px;height:1200px;background:#81b5ad;transform:skew(-16deg);opacity:.6}
.chapterfx .fx-number{font-size:190px;font-weight:500;letter-spacing:-8px;margin-left:150px;line-height:1;opacity:.42}
.chapterfx .fx-label{font-size:62px;line-height:1.2;font-weight:500;letter-spacing:-1.8px;max-width:850px;margin-left:85px}
.chapterfx.swipe{animation-name:panelSwipe}.chapterfx.diagonal{animation-name:panelDiagonal}.chapterfx.circle{animation-name:panelCircle}.chapterfx.close{animation-name:panelClose}
@keyframes wordIn{from{opacity:0;transform:translateY(23px)}to{opacity:1;transform:translateY(0)}}
@keyframes brandIn{from{opacity:.4;transform:translateY(-15px)}to{opacity:1;transform:translateY(0)}}
@keyframes phoneIn{from{opacity:.4;translate:40px 20px}to{opacity:1;translate:0 0}}
@keyframes focusPulse{0%,100%{box-shadow:0 0 0 5px #2b87910b}50%{box-shadow:0 0 0 10px #2b879124}}
@keyframes panelSwipe{0%{transform:translateX(-110%)}30%,68%{transform:translateX(0)}100%{transform:translateX(110%)}}
@keyframes panelDiagonal{0%{clip-path:polygon(0 0,0 0,-25% 100%,0 100%)}35%,65%{clip-path:polygon(0 0,125% 0,100% 100%,0 100%)}100%{clip-path:polygon(125% 0,125% 0,100% 100%,100% 100%)}}
@keyframes panelCircle{0%{clip-path:circle(0% at 76% 50%)}34%,64%{clip-path:circle(160% at 76% 50%)}100%{clip-path:circle(0% at 24% 50%)}}
@keyframes panelClose{0%{opacity:0;transform:scale(1.04)}30%,66%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.98)}}
</style>
<div class="chapterfx" id="chapterfx"><div class="fx-number" id="fx-number"></div><div class="fx-label" id="fx-label"></div></div>
<script>
(()=>{
 const baseStart=window.demo.start.bind(window.demo);let currentChapter=0;
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 function write(data){
  document.querySelector('#eyebrow').textContent=data.eyebrow;
  document.querySelector('#headline').innerHTML=data.headline.split('<br>').map((line,i)=>'<span class="title-line" style="--i:'+i+'">'+line+'</span>').join('');
  document.querySelector('#explanation').textContent=data.body;document.querySelector('#proof').textContent=data.proof||'';
  for(let i=1;i<=3;i++)document.querySelector('#c'+i).classList.toggle('active',data.chapter===i);
  const box=document.querySelector('#copy');box.classList.remove('enter','changing');void box.offsetWidth;box.classList.add('enter');
 }
 function camera(data){
  let zoom=1;
  if(data.chapter===2&&data.headline.startsWith('Check'))zoom=1.065;
  if(data.chapter===2&&data.headline.startsWith('Keep'))zoom=1.065;
  if(data.chapter===3&&data.headline.startsWith('The owner'))zoom=1.06;
  document.querySelector('.device').style.transform='scale('+zoom+')';
  document.querySelector('.edition').style.opacity=zoom>1?'0':'1';
 }
 window.demo.start=function(){
  baseStart();document.body.classList.add('film-started');
  const h=document.querySelector('#headline');h.innerHTML=h.innerHTML.split('<br>').map((line,i)=>'<span class="title-line" style="--i:'+i+'">'+line+'</span>').join('');
  document.querySelector('#copy').classList.add('enter');
 };
 window.demo.text=async function(data){
  this.hidePointer();this.focus(null);
  const major=data.chapter!==currentChapter;
  if(major){
   const fx=document.querySelector('#chapterfx'),mode=({1:'swipe',2:'diagonal',3:'circle',4:'swipe',0:'close'})[data.chapter];
   document.querySelector('#fx-number').textContent=data.chapter?'0'+data.chapter:'S';
   document.querySelector('#fx-label').textContent=({1:'Recognise customers',2:'Check amounts',3:'Review changes',4:'Daily totals',0:'Sổ Chợ'})[data.chapter];
   fx.className='chapterfx active '+mode;await sleep(350);write(data);camera(data);await sleep(640);fx.className='chapterfx';
  }else{
   const box=document.querySelector('#copy');box.classList.add('changing');await sleep(180);write(data);camera(data);await sleep(720);
  }
  currentChapter=data.chapter;
 };
})();
</script>
'''
(root/'stage-edited.html').write_text(source.replace('</body>',extra+'\n</body>'))
print('Built edited stage with chapter transitions, animated type and camera punch-ins.')
