// Measure rendered HTML into explicit native Figma drawing instructions.
const {chromium}=require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:1920,height:1080}});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../figma-all.html')).href);
    await page.evaluate(()=>document.fonts.ready);
    const screens=await page.evaluate(()=>{
      const num=v=>Number.parseFloat(v)||0;
      const round=v=>Math.round(v*100)/100;
      const rgba=v=>{
        const m=v.match(/^rgba?\(([^)]+)\)/);
        if(!m)return null;
        const parts=m[1].split(/[, /]+/).map(Number);
        return {r:parts[0]/255,g:parts[1]/255,b:parts[2]/255,a:parts[3]===undefined?1:parts[3]};
      };
      const box=r=>({x:round(r.x),y:round(r.y),width:round(r.width),height:round(r.height)});
      function textRuns(text,origin,style){
        const range=document.createRange(),lines=[];
        for(let i=0;i<text.length;i++){
          range.setStart(text,i);range.setEnd(text,i+1);
          const r=range.getBoundingClientRect();
          if(r.width<.01||r.height<.01)continue;
          let line=lines.at(-1);
          if(!line||Math.abs(line.y-r.y)>.5){line={x:r.x,y:r.y,width:r.width,height:r.height,text:''};lines.push(line);}
          line.text+=text.data[i];line.width=r.right-line.x;
        }
        const lineHeight=num(style.lineHeight)||num(style.fontSize)*1.5;
        return lines.filter(l=>l.text.trim()).map(l=>({
          type:'text',name:l.text.trim().slice(0,55),text:l.text.replace(/\s+/g,' '),
          x:round(l.x-origin.x),y:round(l.y-origin.y-(lineHeight-l.height)/2),
          width:round(l.width),height:round(lineHeight),fontSize:num(style.fontSize),
          weight:num(style.fontWeight)||400,letterSpacing:num(style.letterSpacing),color:rgba(style.color)
        }));
      }
      function controlText(el,rect,s){
        const value=el.value || el.getAttribute('placeholder') || '';
        if(!value||el.type==='password')return [];
        const mirror=document.createElement('div');
        const innerWidth=rect.width-num(s.paddingLeft)-num(s.paddingRight)-num(s.borderLeftWidth)-num(s.borderRightWidth);
        Object.assign(mirror.style,{position:'absolute',left:'0',top:'0',width:innerWidth+'px',
          fontFamily:s.fontFamily,fontWeight:s.fontWeight,fontSize:s.fontSize,lineHeight:s.lineHeight,
          letterSpacing:s.letterSpacing,textAlign:s.textAlign,whiteSpace:el.tagName==='TEXTAREA'?'pre-wrap':'pre'});
        mirror.textContent=value;document.body.appendChild(mirror);
        const runs=textRuns(mirror.firstChild,{x:0,y:0},s);
        const leading=num(s.lineHeight)||num(s.fontSize)*1.5;
        const x=num(s.paddingLeft)+num(s.borderLeftWidth);
        const y=el.tagName==='TEXTAREA'?num(s.paddingTop)+num(s.borderTopWidth):(rect.height-leading)/2;
        const color=el.value?rgba(s.color):rgba(getComputedStyle(el,'::placeholder').color);
        mirror.remove();return runs.map(r=>({...r,x:round(r.x+x),y:round(r.y+y),color}));
      }
      function walk(el,parentRect){
        const s=getComputedStyle(el),rect=el.getBoundingClientRect();
        if(s.display==='none'||s.visibility==='hidden'||num(s.opacity)===0||rect.width<.1||rect.height<.1)return null;
        const base={...box(rect),x:round(rect.x-parentRect.x),y:round(rect.y-parentRect.y),
          // SVG.className is an SVGAnimatedString object, even when empty.
          name:el.getAttribute('aria-label')||el.getAttribute('class')||el.tagName.toLowerCase()};
        if(el instanceof SVGElement){
          const copy=el.cloneNode(true),originals=[el,...el.querySelectorAll('*')],copies=[copy,...copy.querySelectorAll('*')];
          const attrs=['fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','fill-opacity','stroke-opacity','opacity'];
          originals.forEach((o,i)=>{const st=getComputedStyle(o),c=copies[i];c.removeAttribute('class');c.removeAttribute('style');
            for(const attr of attrs)c.setAttribute(attr,st.getPropertyValue(attr));});
          copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.setAttribute('width',String(round(rect.width)));copy.setAttribute('height',String(round(rect.height)));
          return {...base,type:'svg',svg:new XMLSerializer().serializeToString(copy)};
        }
        const radius=[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomRightRadius,s.borderBottomLeftRadius]
          .map(v=>v.includes('%')?Math.min(rect.width,rect.height)*num(v)/100:num(v));
        const border=['Top','Right','Bottom','Left'].map(side=>({width:num(s['border'+side+'Width']),color:rgba(s['border'+side+'Color'])}));
        const node={...base,type:'frame',fill:rgba(s.backgroundColor),opacity:num(s.opacity),radius,border,
          clip:s.overflowX!=='visible'||s.overflowY!=='visible',children:[]};
        if(el instanceof HTMLInputElement&&(el.type==='radio'||el.type==='checkbox')){
          node.type=el.type==='radio'?'radio':'checkbox';node.checked=el.checked;node.fill=null;return node;
        }
        if(el instanceof HTMLInputElement||el instanceof HTMLTextAreaElement){
          node.children=controlText(el,rect,s);return node;
        }
        for(const child of el.childNodes){
          if(child.nodeType===Node.TEXT_NODE)node.children.push(...textRuns(child,rect,s));
          else if(child.nodeType===Node.ELEMENT_NODE){const item=walk(child,rect);if(item)node.children.push(item);}
        }
        return node;
      }
      return [...document.querySelectorAll('.phone')].map(phone=>{
        const rect=phone.getBoundingClientRect(),root=walk(phone,rect);
        return {code:phone.dataset.screen,title:phone.dataset.name.split(' · ').slice(1).join(' · '),root};
      });
    });
    fs.writeFileSync(path.join(__dirname,'native-scenes.json'),JSON.stringify(screens,null,2)+'\n');
    let nodes=0,texts=0,icons=0;const visit=n=>{nodes++;texts+=n.type==='text';icons+=n.type==='svg';for(const c of n.children||[])visit(c);};
    screens.forEach(s=>visit(s.root));
    if(screens.length!==22)throw Error('Missing screens');
    console.log(`Captured ${screens.length} native scenes: ${nodes} nodes, ${texts} editable text runs, ${icons} vector icons.`);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
