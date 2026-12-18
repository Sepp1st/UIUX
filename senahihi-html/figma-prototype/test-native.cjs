const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {rebuildSenaHiHi,senaHiHiErrorText}=require('./native-core.js');
const config=JSON.parse(fs.readFileSync(__dirname+'/navigation-map.json','utf8'));
const LINK_COUNT=config.screens.reduce((count,s)=>count+s.links.length,0);
const inactiveSelf=JSON.parse(fs.readFileSync(__dirname+'/inactive-self-links.json','utf8'));
const scenes=JSON.parse(fs.readFileSync(__dirname+'/native-scenes.json','utf8'));
function fixture(failAt=0,mode='sync-modern'){
 let seq=0,reactions=0;const nodes=new Map(),loaded=[],notices=[];let parsedSvg=0;
 class Node{
  constructor(type){this.id='native:'+(++seq);this.type=type;this.children=[];this.data={};this.visible=true;this.x=0;this.y=0;this.width=0;this.height=0;this.fills=[];this.opacity=1;nodes.set(this.id,this);}
  appendChild(n){if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=this;this.children.push(n);}
  findAll(f){return this.children.flatMap(n=>[...(f(n)?[n]:[]),...n.findAll(f)]);}
  findOne(f){return this.findAll(f)[0]||null;}
  getPluginData(k){return this.data[k]||'';}setPluginData(k,v){this.data[k]=v;}
  set name(value){assert.equal(typeof value,'string','Figma name must be a string');this.layerName=value;}
  get name(){return this.layerName||'';}
  resizeWithoutConstraints(w,h){assert(w>0&&h>0);this.width=w;this.height=h;}
  remove(){if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null;this.removed=true;}
  clone(){const c=new Node(this.type);for(const k of ['name','x','y','width','height','svg','fills','opacity'])if(this[k]!==undefined)c[k]=this[k];if(this.parent)this.parent.appendChild(c);return c;}
  set characters(text){assert(loaded.some(f=>JSON.stringify(f)===JSON.stringify(this.fontName)),'font must be loaded before setting text');this.value=text;this.width=text.length*(this.fontSize||16)*.55;this.height=this.lineHeight.value;}
  get characters(){return this.value||'';}
  get absoluteBoundingBox(){const p=this.parent?.absoluteBoundingBox;return{x:this.x+(p?.x||0),y:this.y+(p?.y||0),width:this.width,height:this.height};}
  set reactions(r){
   const isLegacy=!!r[0].action;
   if(mode!==(isLegacy?'sync-legacy':'sync-modern'))throw 'Synchronous reactions are unsupported in this plugin context';
   this.commitReaction(r);
  }
  get reactions(){return this.savedReactions||[];}
  commitReaction(r){if(++reactions===failAt)throw 'native wiring interrupted';assert.equal(r[0].trigger.type,'ON_CLICK');const a=r[0].action||(r[0].actions||[])[0],destination=nodes.get(a.destinationId);assert.equal(destination.type,'FRAME');assert.equal(destination.parent.type,'SECTION');assert.equal(this.parent.type,'FRAME');if(destination.id===this.parent.id)throw 'in set_reactions: NAVIGATE destinations must be a different top-level frame on the same page';assert.equal(destination.parent.parent,this.parent.parent.parent,'navigation must stay on the same page');this.savedReactions=r;}
  async setReactionsAsync(r){
   const isLegacy=!!r[0].action;
   if(mode!==(isLegacy?'async-legacy':'async-modern'))throw undefined;
   this.commitReaction(r);
  }
 }
 const page=new Node('PAGE');page.flowStartingPoints=[{nodeId:'user:flow',name:'User flow'},{nodeId:'old:flow',name:'SenaHiHi · Bắt đầu'}];
 const emptyImport=new Node('SECTION');emptyImport.name='SenaHiHi · 22 màn hình · Khôi phục';emptyImport.width=1800;page.appendChild(emptyImport);page.selection=[emptyImport];
 const create=type=>{const n=new Node(type);page.appendChild(n);return n;};
 const api={currentPage:page,createSection:()=>create('SECTION'),createFrame:()=>create('FRAME'),createText:()=>create('TEXT'),createRectangle:()=>create('RECTANGLE'),createEllipse:()=>create('ELLIPSE'),
  createNodeFromSvg(svg){parsedSvg++;assert(svg.includes('http://www.w3.org/2000/svg'));const n=create('FRAME');n.width=Number(svg.match(/\bwidth="([\d.]+)"/)[1]);n.height=Number(svg.match(/\bheight="([\d.]+)"/)[1]);n.svg=svg;return n;},
  listAvailableFontsAsync:async()=>['Regular','Medium','SemiBold','Bold'].map(style=>({fontName:{family:'Be Vietnam Pro',style}})),loadFontAsync:async font=>{loaded.push(font);},viewport:{scrollAndZoomIntoView(){}},notify(message){notices.push(message);return{cancel(){}};}};
 return{api,page,nodes,emptyImport,notices,get parsedSvg(){return parsedSvg;}};
}
function flatten(d){return[d,...(d.children||[]).flatMap(flatten)];}
function intersect(a,b){const x=Math.max(a.x,b.x),y=Math.max(a.y,b.y);return{x,y,width:Math.max(0,Math.min(a.x+a.width,b.x+b.width)-x),height:Math.max(0,Math.min(a.y+a.height,b.y+b.height)-y)};}
function visibleText(frame){const out=[];function walk(n,ox,oy,clip){const r={x:ox+n.x,y:oy+n.y,width:n.width,height:n.height};if(n.visible===false||n.opacity===0)return;if(n.type==='TEXT'&&intersect(r,clip).height>0&&intersect(r,clip).width>0&&n.fills.some(p=>p.opacity>0))out.push(n.characters);const next=n.clipsContent?intersect(clip,r):clip;for(const c of n.children)walk(c,r.x,r.y,next);}walk(frame,-frame.x,-frame.y,{x:0,y:0,width:390,height:844});return out.join(' ');}

(async()=>{
 assert.equal(LINK_COUNT,114);assert.equal(inactiveSelf.length,5);
 for(const s of config.screens)assert(s.links.every(l=>l.to!==s.code),'active-screen controls must not navigate to their own frame');
 for(const s of scenes){assert(s.root.fill.a===1&&s.root.fill.r===1,'phone background must be opaque white');assert.equal(s.root.width,390);assert.equal(s.root.height,844);for(const d of flatten(s.root)){assert.equal(typeof d.name,'string','captured layer names must be strings');assert(d.name.trim());assert(Number.isFinite(d.x)&&Number.isFinite(d.y));if(d.type==='text'){assert(d.color.a>0);assert(d.height>0&&d.fontSize>0);}if(d.type==='svg')assert(!d.svg.includes('currentColor'),'vector color must be resolved');}}
 assert(flatten(scenes[0].root).some(d=>d.text==='Bà Tư'));
 console.log('PASS: all 22 scenes contain explicit visible paints, finite geometry and resolved vector colors');
 const f=fixture(),r=await rebuildSenaHiHi(f.api,config,scenes);
 assert.equal(r.frames,22);assert.equal(r.links,LINK_COUNT);assert.equal(f.emptyImport.children.length,0,'source import was changed');
 const uniqueSvg=new Set(scenes.flatMap(s=>flatten(s.root)).filter(n=>n.type==='svg').map(n=>n.svg)).size;
 assert.equal(f.parsedSvg,uniqueSvg,'duplicate SVG icons should be cloned');
 const firstShown=f.notices.findIndex(m=>m.startsWith('W01 đã dựng xong'));
 const secondStart=f.notices.findIndex(m=>m.startsWith('Đang dựng W02'));
 assert(firstShown>0&&secondStart>firstShown,'show W01 before rendering the remaining screens');
 const section=f.nodes.get(r.sectionId);assert.equal(section.children.length,22);
 for(const frame of section.children){const s=scenes.find(s=>s.code===frame.getPluginData('screen'));assert(visibleText(frame).includes(s.title),`${s.code}: title is outside the visible screen`);}
 const receipt=visibleText(section.children[4]),summary=visibleText(section.children[15]);
 assert(receipt.includes('Đã lưu')&&!receipt.includes('Đã lưu trên'));
 for(const label of ['Tổng nợ của tất cả khách','320.000 ₫','Tiền bán hàng hôm nay','400.000 ₫','Tiền đã thu hôm nay','180.000 ₫'])assert(summary.includes(label),label);
 for(const idx of [1,3,4,7])assert(visibleText(section.children[idx]).includes('Cà chua · 2 sọt'),'Missing goods on W0'+(idx+1));
 assert(summary.includes('Rau cải · 4 bó'));
 for(const idx of [4,7])for(const label of ['Tiền hàng 180.000 ₫','Trả ngay 80.000 ₫'])assert(visibleText(section.children[idx]).includes(label),label);
 const w01=section.children[0],w01Text=visibleText(w01);
 for(const label of ['Khách hàng','Bà Tư','Giỏ đỏ','Thêm khách mới'])assert(w01Text.includes(label),`W01 paint/clip hides ${label}`);
 assert.equal(f.page.selection[0],w01);assert.equal(f.page.flowStartingPoints[0].nodeId,w01.id);assert(f.page.flowStartingPoints.some(f=>f.name==='User flow'));assert(f.page.flowStartingPoints.some(f=>f.nodeId==='old:flow'));
 console.log('PASS: rebuilt frames show all titles; W01 has visible customer rows and actions inside its clipping bounds');
 const before=f.page.children.length,again=await rebuildSenaHiHi(f.api,config,scenes);assert(again.reused);assert.equal(f.page.children.length,before);
 console.log('PASS: rerun reuses the repaired section and selects the correct starting frame');
 const staleScenes=JSON.parse(JSON.stringify(scenes));
 for(const scene of staleScenes)for(const d of flatten(scene.root))if(d.type==='svg')d.name={};
 const legacy=fixture(),legacyResult=await rebuildSenaHiHi(legacy.api,config,staleScenes);
 assert.equal(legacyResult.frames,22);assert.equal(legacyResult.links,LINK_COUNT);
 assert([...legacy.nodes.values()].every(n=>typeof n.name==='string'));
 console.log('PASS: legacy SVG name objects reproduce the reported input and are safely normalized before the Figma setter');
 const fail=fixture(10),oldFlows=JSON.stringify(fail.page.flowStartingPoints);await assert.rejects(rebuildSenaHiHi(fail.api,config,scenes),/native wiring interrupted/);assert.equal(fail.page.children.length,2);assert.equal(JSON.stringify(fail.page.flowStartingPoints),oldFlows);
 const pending=fail.page.selection[0].parent;assert.equal(pending.getPluginData('socho-rendered-native-v3-2'),'rendered');assert.equal(pending.children.length,22);
 const partialSvg=fail.parsedSvg;const resumed=await rebuildSenaHiHi(fail.api,config,[],{onlyWire:true});
 assert.equal(resumed.sectionId,pending.id);assert.equal(resumed.links,LINK_COUNT);assert.equal(fail.parsedSvg,partialSvg,'resume must not rebuild the UI');
 assert.equal(pending.children.reduce((count,frame)=>count+frame.children.filter(n=>n.getPluginData('senahihi-link')).length,0),LINK_COUNT,'resume must not duplicate hotspots');
 console.log('PASS: plain-string link errors retain all 22 screens; rerun resumes wiring without redrawing or duplicate hotspots');
 const drawFail=fixture();drawFail.api.createNodeFromSvg=()=>{throw 'SVG draw failed';};await assert.rejects(rebuildSenaHiHi(drawFail.api,config,scenes),/SVG draw failed/);assert.equal(drawFail.page.children.length,1);assert.equal(drawFail.page.selection[0],drawFail.emptyImport);
 console.log('PASS: incomplete drawing still rolls back and preserves the original import');
 const stalledFonts=fixture();stalledFonts.api.listAvailableFontsAsync=()=>new Promise(()=>{});
 await assert.rejects(rebuildSenaHiHi(stalledFonts.api,config,scenes,{timeoutMs:25}),/Đọc danh sách font: chờ quá/);
 assert.equal(stalledFonts.page.children.length,1);assert(stalledFonts.notices.some(m=>m.includes('Đang đọc danh sách font')));
 const stalledLink=fixture(0,'async-modern');stalledLink.api.createRectangle=(()=>{const create=stalledLink.api.createRectangle;return()=>{const n=create();n.setReactionsAsync=()=>new Promise(()=>{});return n;};})();
 await assert.rejects(rebuildSenaHiHi(stalledLink.api,config,scenes,{timeoutMs:25}),/Nối nút W01/);assert.equal(stalledLink.page.children.length,2);
 console.log('PASS: pending font/link promises time out with a named stage; W01 appears early and repeated SVGs are cloned');
 for(const mode of ['sync-legacy','async-modern','async-legacy']){
  const compatible=fixture(0,mode),out=await rebuildSenaHiHi(compatible.api,config,scenes);
  assert.equal(out.reactionMode,mode);assert.equal(out.links,LINK_COUNT);
 }
 assert.equal(senaHiHiErrorText('actual API error'),'actual API error');assert.equal(senaHiHiErrorText({message:'object API error'}),'object API error');
 assert(senaHiHiErrorText(undefined).includes('API trả lỗi'));
 const unsupported=fixture(0,'unsupported');await assert.rejects(rebuildSenaHiHi(unsupported.api,config,scenes),e=>e.message.includes('Synchronous reactions are unsupported')&&e.message.includes('API trả lỗi: undefined')&&e.message.includes('async-legacy'));
 assert.equal(unsupported.page.children.length,2);
 console.log('PASS: all four documented API/shape combinations work; undefined/string rejections retain full method and destination context');
 const packaged=fixture(),script=fs.readFileSync(__dirname+'/scripter.js','utf8');
 assert(script.includes('const senaHiHiScenes=JSON.parse('),'serialized scenes should not be a large inferred TypeScript object literal');
 const dataScript=script.slice(0,script.lastIndexOf('try {'));
 const decoded=vm.runInNewContext(dataScript+'\nJSON.stringify([senaHiHiConfig,senaHiHiScenes]);');
 assert.deepEqual(JSON.parse(decoded),[config,scenes],'the packed script must retain all original text, SVGs, positions and routes');
 await vm.runInNewContext('(async()=>{\n'+script+'\n})()',{
   figma:packaged.api,setTimeout,clearTimeout,console,print(){}
 });
 assert.equal(packaged.page.selection[0].getPluginData('screen'),'w01');
 assert.equal(packaged.parsedSvg,uniqueSvg);
 const packagedSection=packaged.page.selection[0].parent;
 assert.equal(packagedSection.children.length,22);
 assert.equal(packagedSection.getPluginData('linkCount'),String(LINK_COUNT));
 console.log('PASS: exact generated Scripter code decodes scene chunks and completes 22 frames/114 links against the API contract');
 const sameScreen=f.api.createRectangle();w01.appendChild(sameScreen);
 assert.throws(()=>{sameScreen.reactions=[{trigger:{type:'ON_CLICK'},actions:[{type:'NODE',navigation:'NAVIGATE',destinationId:w01.id,transition:null}]}];},/different top-level frame/);sameScreen.remove();
 const oldConfig=JSON.parse(JSON.stringify(config));
 for(const link of inactiveSelf)oldConfig.screens.find(s=>s.code===link.screen).links.push(link);
 for(const s of oldConfig.screens)s.links.sort((a,b)=>Number(a.key.split(':')[1])-Number(b.key.split(':')[1]));
 const oldPending=fixture(6);await assert.rejects(rebuildSenaHiHi(oldPending.api,oldConfig,scenes),/native wiring interrupted/);
 const kept=oldPending.page.selection[0].parent,oldW01=kept.children.find(n=>n.getPluginData('screen')==='w01');
 const invalidHotspot=oldPending.api.createRectangle();oldW01.appendChild(invalidHotspot);invalidHotspot.setPluginData('senahihi-link',inactiveSelf.find(l=>l.screen==='w01').key);
 const oldSvgCount=oldPending.parsedSvg;
 const rewired=await rebuildSenaHiHi(oldPending.api,oldConfig,[],{onlyWire:true});
 assert.equal(rewired.links,LINK_COUNT);assert.equal(rewired.sectionId,kept.id);assert.equal(oldPending.parsedSvg,oldSvgCount);assert(invalidHotspot.removed,'remove failed same-screen hotspot from the previous run');
 console.log('PASS: API rejects same-screen destinations; legacy 119-link config skips five invalid edges and removes the old failed hotspot');
 const missing=fixture();await assert.rejects(rebuildSenaHiHi(missing.api,config,[],{onlyWire:true}),/Chưa tìm thấy bộ 22 màn/);assert.equal(missing.parsedSvg,0);assert.equal(missing.page.children.length,1);
 const rewireScript=fs.readFileSync(__dirname+'/scripter-rewire.js','utf8');assert(!rewireScript.includes('const senaHiHiScenes='));
 await vm.runInNewContext('(async()=>{\n'+rewireScript+'\n})()',{figma:oldPending.api,setTimeout,clearTimeout,console,print(){}});
 assert.equal(oldPending.parsedSvg,oldSvgCount);assert.equal(oldPending.page.selection[0].parent.id,kept.id);
 console.log('PASS: small rewire-only script requires existing screens and never redraws them');
})().catch(e=>{console.error(e);process.exitCode=1;});
