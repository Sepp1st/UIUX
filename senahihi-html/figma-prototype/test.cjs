const assert=require('node:assert/strict');
const fs=require('node:fs');
const {connectSenaHiHi}=require('./connect-core.js');
const config=JSON.parse(fs.readFileSync(__dirname+'/navigation-map.json','utf8'));

function fixture(failAt=0) {
  let seq=0,reactions=0;
  const nodes=new Map();
  class Node {
    constructor(type,name='') {this.id='test:'+(++seq);this.type=type;this.name=name;this.children=[];this.data={};this.visible=true;this.x=0;this.y=0;this.width=0;this.height=0;nodes.set(this.id,this);}
    get absoluteTransform(){const p=this.parent?.absoluteTransform;return [[1,0,this.x+(p?.[0][2]||0)],[0,1,this.y+(p?.[1][2]||0)]];}
    appendChild(n){if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=this;this.children.push(n);}
    findAll(f){return this.children.flatMap(n=>[...(f(n)?[n]:[]),...n.findAll(f)]);}
    findOne(f){return this.findAll(f)[0]||null;}
    getPluginData(k){return this.data[k]||'';}
    setPluginData(k,v){this.data[k]=v;}
    resizeWithoutConstraints(w,h){assert(w>0&&h>0);this.width=w;this.height=h;}
    clone(){const c=new Node(this.type,this.name);for(const k of ['x','y','width','height','characters'])c[k]=this[k];for(const child of this.children)c.appendChild(child.clone());if(this.parent)this.parent.appendChild(c);return c;}
    remove(){if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.removed=true;this.parent=null;}
    async setReactionsAsync(r){assert.equal(this.type,'RECTANGLE');if(++reactions===failAt)throw Error('simulated reaction failure');const a=r[0].actions[0];assert.equal(r[0].trigger.type,'ON_CLICK');assert.equal(a.navigation,'NAVIGATE');assert.equal(nodes.get(a.destinationId).parent.type,'SECTION');this.reactions=r;}
  }
  const page=new Node('PAGE','Page 1');page.flowStartingPoints=[{nodeId:'old:1',name:'Existing flow'}];
  const section=new Node('SECTION','SenaHiHi · 22 màn hình · Câu chữ rút gọn');section.width=1768;section.height=5800;page.appendChild(section);
  const board=new Node('FRAME','Imported gallery');board.width=1768;board.height=5700;section.appendChild(board);
  config.screens.forEach((s,i)=>{
    const phone=new Node('FRAME','article');phone.resizeWithoutConstraints(390,844);phone.x=(i%4)*430;phone.y=Math.floor(i/4)*920;board.appendChild(phone);
    for(const text of [s.title,'Sạp chị Thảo','Chị Thảo','Còn nợ','Hôm nay']){const t=new Node('TEXT');t.characters=text;phone.appendChild(t);}
  });
  page.selection=[section];
  const api={currentPage:page,createSection(){const n=new Node('SECTION');page.appendChild(n);return n;},createFrame(){const n=new Node('FRAME');page.appendChild(n);return n;},createRectangle(){const n=new Node('RECTANGLE');page.appendChild(n);return n;},getNodeByIdAsync:async()=>section,viewport:{scrollAndZoomIntoView(){}},notify(){}};
  return {api,page,section,board,nodes};
}
const snapshot=n=>JSON.stringify({id:n.id,type:n.type,name:n.name,x:n.x,y:n.y,width:n.width,height:n.height,characters:n.characters,children:n.children.map(c=>JSON.parse(snapshot(c)))});

(async()=>{
  assert.equal(config.screens.length,22);
  for(const s of config.screens)for(const l of s.links){assert(l.x>=0&&l.y>=0&&l.x+l.width<=390.1&&l.y+l.height<=844.1,`${s.code} hotspot outside its screen`);assert(config.screens.some(d=>d.code===l.to));}
  console.log('PASS: all browser-measured hotspots fit their phone and have valid destinations');

  const f=fixture(),original=snapshot(f.section);
  const result=await connectSenaHiHi(f.api,config);
  const inactive = require('./inactive-self-links.json');
  assert.equal(inactive.length,5);
  assert(inactive.every(link=>link.screen===link.to));
  assert.equal(result.frames,22);assert.equal(result.links,119-inactive.length);
  assert.equal(snapshot(f.section),original,'source layers changed');
  const out=f.nodes.get(result.sectionId);
  assert.equal(out.children.length,22);
  assert(out.children.every(n=>n.width===390&&n.height===844&&n.parent.type==='SECTION'));
  assert.equal(f.page.selection[0].getPluginData('screen'),'w01');
  assert.equal(f.page.flowStartingPoints[0].nodeId,f.page.selection[0].id);
  assert.equal(f.page.flowStartingPoints.at(-1).name,'Existing flow');
  console.log('PASS: 22 independent frames, 114 native reactions, W01 starts, original and existing flow preserved');

  const before=snapshot(f.page),again=await connectSenaHiHi(f.api,config);
  assert.equal(again.reused,true);assert.equal(snapshot(f.page),before);
  console.log('PASS: running again does not duplicate or rewrite the generated artwork');

  const broken=fixture(17),brokenBefore=snapshot(broken.page),flows=JSON.stringify(broken.page.flowStartingPoints);
  await assert.rejects(connectSenaHiHi(broken.api,config),/simulated reaction failure/);
  assert.equal(snapshot(broken.page),brokenBefore);assert.equal(JSON.stringify(broken.page.flowStartingPoints),flows);assert.deepEqual(broken.page.selection,[broken.section]);
  console.log('PASS: interrupted wiring rolls back new layers, selection and flows');

  const reordered=fixture();reordered.board.children[0].children[0].characters='Wrong screen';
  const wrongBefore=snapshot(reordered.page);
  await assert.rejects(connectSenaHiHi(reordered.api,config),/Thứ tự màn/);
  assert.equal(snapshot(reordered.page),wrongBefore);
  const incomplete=fixture();incomplete.board.children.at(-1).remove();
  const missingBefore=snapshot(incomplete.page);
  await assert.rejects(connectSenaHiHi(incomplete.api,config),/đủ 22 màn/);
  assert.equal(snapshot(incomplete.page),missingBefore);
  console.log('PASS: missing or misordered screens are rejected before modifying any layer');
})().catch(e=>{console.error(e);process.exitCode=1;});
