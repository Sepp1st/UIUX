// Explicit Figma drawing; does not clone imported frames or use their clipping/coordinates.
function senaHiHiErrorText(error) {
  if (typeof error === 'string' && error.length > 0) {
    return error;
  }
  try {
    if (error && typeof error.message === 'string' && error.message) {
      return error.message;
    }
    var details = JSON.stringify(error);
    if (details && details !== '{}') {
      return details;
    }
  } catch (readError) {
    return 'API trả lỗi không đọc được';
  }
  if (error === undefined) {
    return 'API trả lỗi: undefined';
  }
  return 'API trả lỗi không có thông báo';
}
async function rebuildSenaHiHi(figma,config,scenes,runOptions={}){
  const marker='socho-rendered-native-v3-2',page=figma.currentPage;
  const linkVersion='no-self-v1';
  const oldSelection=[...page.selection],oldFlows=[...page.flowStartingPoints];
  const timeoutMs=runOptions.timeoutMs||15000,yieldEvery=runOptions.yieldEvery||24;
  let stage='Khởi động',notice,drawn=0,currentScreen='';
  const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
  function report(message){
    stage=message;
    if(notice&&typeof notice.cancel==='function')notice.cancel();
    notice=figma.notify(message,{timeout:60000});
    if(runOptions.verbose&&typeof print==='function')print(message);
  }
  async function timed(label,work){
    let timer;
    try{return await Promise.race([Promise.resolve().then(work),new Promise((unusedResolve,reject)=>{
      timer=setTimeout(()=>reject(Error(label+': chờ quá '+Math.round(timeoutMs/1000)+' giây.')),timeoutMs);
    })]);}finally{if(timer!==undefined){try{clearTimeout(timer);}catch(clearError){ timer = undefined; }}}
  }
  report('Đã bắt đầu Sổ Chợ. Đang kiểm tra dữ liệu…');
  await pause();
  function allText(frame){
    const screen=frame.absoluteBoundingBox;
    const bounds=new Map([[frame.id,screen]]);
    function boxOf(node){if(!bounds.has(node.id))bounds.set(node.id,node.absoluteBoundingBox);return bounds.get(node.id);}
    function overlaps(a,b){return a&&b&&Math.min(a.x+a.width,b.x+b.width)>Math.max(a.x,b.x)&&Math.min(a.y+a.height,b.y+b.height)>Math.max(a.y,b.y);}
    return frame.findAll(c=>c.type==='TEXT').filter(text=>{
      let box=boxOf(text);
      if(!overlaps(box,screen))return false;
      let node=text;const seen=new Set();
      while(node&&node.type!=='PAGE'){
        if(seen.has(node.id))throw Error('Vòng lặp cây layer tại '+frame.name);seen.add(node.id);
        if(node.visible===false||node.opacity===0||node.sectionContentsHidden===true)return false;
        if(node.clipsContent){const clip=boxOf(node);if(!overlaps(box,clip))return false;
          const x=Math.max(box.x,clip.x),y=Math.max(box.y,clip.y);
          box={x,y,width:Math.min(box.x+box.width,clip.x+clip.width)-x,height:Math.min(box.y+box.height,clip.y+clip.height)-y};}
        node=node.parent;
      }
      return text.fills.some(p=>p.type==='SOLID'&&p.visible!==false&&p.opacity!==0);
    }).map(c=>c.characters).join(' ');
  }
  let reactionMode='';
  function navigationReaction(destinationId,legacy){
    const action={type:'NODE',destinationId,navigation:'NAVIGATE',transition:null};
    return legacy?[{trigger:{type:'ON_CLICK'},action}]:[{trigger:{type:'ON_CLICK'},actions:[action]}];
  }
  async function applyReaction(hotspot,destinationId,mode,label){
    const reactions=navigationReaction(destinationId,mode.indexOf('legacy')!==-1);
    if(mode.indexOf('sync-')===0)hotspot.reactions=reactions;
    else{
      if(typeof hotspot.setReactionsAsync!=='function')throw Error('Scripter không cung cấp setReactionsAsync');
      await timed(label+' ['+mode+']',()=>hotspot.setReactionsAsync(reactions));
    }
    const saved=hotspot.reactions||[];
    const found=saved.some(r=>r.trigger&&r.trigger.type==='ON_CLICK'&&(r.actions&&r.actions.length?r.actions:(r.action?[r.action]:[]))
      .some(a=>a.type==='NODE'&&a.navigation==='NAVIGATE'&&a.destinationId===destinationId));
    if(!found)throw Error('Figma chưa lưu liên kết đến '+destinationId);
  }
  async function connect(hotspot,destinationId,label){
    if(reactionMode){
      try{await applyReaction(hotspot,destinationId,reactionMode,label);return;}
      catch(error){throw Error(label+' ['+reactionMode+'] — '+senaHiHiErrorText(error));}
    }
    const failures=[];
    // Scripter's original manifest uses the synchronous API. Dynamic-page
    // development plugins need the async API. Both documented reaction shapes
    // describe the same single navigation and are checked by reading it back.
    for(const mode of ['sync-modern','sync-legacy','async-modern','async-legacy']){
      try{await applyReaction(hotspot,destinationId,mode,label);reactionMode=mode;return;}
      catch(error){failures.push(mode+': '+senaHiHiErrorText(error));}
    }
    throw Error(label+' ('+hotspot.id+' → '+destinationId+') — '+failures.join(' | '));
  }
  async function wireFrames(section,frames){
    const plans=config.screens.map(s=>({code:s.code,links:s.links.map((link,index)=>({link,key:link.key||s.code+':'+index}))
      .filter(item=>item.link.to!==s.code&&frames[item.link.to].id!==frames[s.code].id)}));
    const total=plans.reduce((count,s)=>count+s.links.length,0);
    let links=0;section.setPluginData(marker,'wiring');
    try{
      for(const s of plans){
        const keep=new Set(s.links.map(item=>item.key));
        for(const child of [...frames[s.code].children]){const key=child.getPluginData('senahihi-link');if(key&&!keep.has(key))child.remove();}
      }
      for(const s of plans)for(const item of s.links){
        const link=item.link,key=item.key;
        const step='Đang nối nút '+(links+1)+'/'+total+' · '+s.code.toUpperCase();
        if(links%12===0){report(step);await pause();}else stage=step;
        let hotspot=frames[s.code].children.find(n=>n.getPluginData('senahihi-link')===key);
        if(!hotspot){hotspot=figma.createRectangle();frames[s.code].appendChild(hotspot);hotspot.setPluginData('senahihi-link',key);}
        hotspot.name='→ '+link.to.toUpperCase()+' · '+link.label;hotspot.resizeWithoutConstraints(link.width,link.height);hotspot.x=link.x;hotspot.y=link.y;
        hotspot.fills=[{type:'SOLID',color:{r:0,g:0,b:0},opacity:0}];
        await connect(hotspot,frames[link.to].id,'Nối nút '+s.code.toUpperCase()+' · '+link.label);links++;
        section.setPluginData('linkCount',String(links));
      }
      const starts=config.starts.map(f=>({nodeId:frames[f.code].id,name:'Sổ Chợ · '+f.name}));
      const ownStarts=new Set(starts.map(s=>s.nodeId));
      page.flowStartingPoints=[...starts,...oldFlows.filter(f=>!ownStarts.has(f.nodeId))];
      section.setPluginData('reactionMode',reactionMode);section.setPluginData('linkVersion',linkVersion);section.setPluginData(marker,'ready');section.setPluginData('lastError','');
      page.selection=[frames.w01];figma.viewport.scrollAndZoomIntoView([frames.w01]);
      if(notice&&typeof notice.cancel==='function')notice.cancel();
      figma.notify('Đã dựng đủ nội dung và nối '+links+' nút. W01 đang được chọn: bấm Present.',{timeout:15000});
      return {sectionId:section.id,startNodeId:frames.w01.id,frames:22,links,reactionMode,reused:false};
    }catch(error){
      const detail=senaHiHiErrorText(error);
      section.setPluginData(marker,'rendered');section.setPluginData('lastError',detail);
      page.flowStartingPoints=oldFlows;page.selection=[frames.w01];figma.viewport.scrollAndZoomIntoView([frames.w01]);
      if(notice&&typeof notice.cancel==='function')notice.cancel();
      throw Error('Đã giữ đủ 22 màn. '+stage+' — '+detail);
    }
  }
  const previous=page.findOne(n=>n.type==='SECTION'&&n.getPluginData(marker)==='ready'&&n.getPluginData('linkVersion')===linkVersion);
  if(previous){
    const start=previous.children.find(n=>n.getPluginData('screen')==='w01');
    if(config.screens.every(s=>previous.children.some(n=>n.getPluginData('screen')===s.code))&&start&&/Bà Tư/.test(allText(start))&&/Khách hàng/.test(allText(start))){
      page.selection=[start];figma.viewport.scrollAndZoomIntoView([start]);
      if(notice&&typeof notice.cancel==='function')notice.cancel();
      figma.notify('W01 đã có nội dung. Bấm Present để mở.',{timeout:10000});
      return {sectionId:previous.id,reused:true};
    }
  }
  const pending=page.findOne(n=>n.type==='SECTION'&&['rendered','wiring','ready'].indexOf(n.getPluginData(marker))!==-1);
  if(pending){
    const frames={};for(const frame of pending.children){const code=frame.getPluginData('screen');if(code)frames[code]=frame;}
    if(config.screens.every(s=>frames[s.code])&&/Bà Tư/.test(allText(frames.w01))){
      report('Đã có đủ 22 màn. Đang nối tiếp các nút…');await pause();
      return await wireFrames(pending,frames);
    }
  }
  if(runOptions.onlyWire)throw Error('Chưa tìm thấy bộ 22 màn đã dựng trong file này. Mở đúng file Figma hoặc dùng mã dựng đầy đủ.');
  if(scenes.length!==22||scenes.some(s=>s.root.width!==390||s.root.height!==844))throw Error('Dữ liệu chưa đủ 22 màn 390 × 844.');
  report('Đang đọc danh sách font…');await pause();
  const available=await timed('Đọc danh sách font',()=>figma.listAvailableFontsAsync()),fonts={};
  for(const [weight,style] of [[400,'Regular'],[500,'Medium'],[600,'SemiBold'],[700,'Bold']]){
    const match=available.find(f=>f.fontName.family==='Be Vietnam Pro'&&f.fontName.style.replace(/\s/g,'').toLowerCase()===style.toLowerCase())||
      available.find(f=>f.fontName.family==='Inter'&&f.fontName.style.replace(/\s/g,'').toLowerCase()===style.toLowerCase());
    if(!match)throw Error('Figma chưa có font Be Vietnam Pro hoặc Inter ('+style+').');
    fonts[weight]=match.fontName;
    report('Đang tải font '+match.fontName.family+' '+match.fontName.style+'…');
    await timed('Tải font '+match.fontName.style,()=>figma.loadFontAsync(match.fontName));
  }
  const paint=c=>c&&c.a>0?[{type:'SOLID',color:{r:c.r,g:c.g,b:c.b},opacity:c.a}]:[];
  const icons=new Map();
  async function draw(d,parent){
    if(++drawn%yieldEvery===0){report('Đang dựng '+currentScreen+' · '+drawn+' layer');await pause();}
    let n;
    if(d.type==='text'){
      n=figma.createText();parent.appendChild(n);n.fontName=fonts[d.weight>=650?700:d.weight>=550?600:d.weight>=450?500:400];
      n.fontSize=d.fontSize;n.lineHeight={unit:'PIXELS',value:d.height};n.letterSpacing={unit:'PIXELS',value:d.letterSpacing};
      n.characters=d.text;n.textAutoResize='WIDTH_AND_HEIGHT';n.fills=paint(d.color);
    }else if(d.type==='svg'){
      if(icons.has(d.svg))n=icons.get(d.svg).clone();
      else{n=figma.createNodeFromSvg(d.svg);icons.set(d.svg,n);}
      parent.appendChild(n);
    }else if(d.type==='radio'||d.type==='checkbox'){
      n=d.type==='radio'?figma.createEllipse():figma.createRectangle();parent.appendChild(n);n.resizeWithoutConstraints(d.width,d.height);
      n.fills=[{type:'SOLID',color:{r:1,g:1,b:1}}];n.strokes=[{type:'SOLID',color:{r:.025,g:.322,b:.361}}];n.strokeWeight=1.5;n.strokeAlign='INSIDE';
      if(d.type==='checkbox')n.cornerRadius=3;
      if(d.checked){const dot=d.type==='radio'?figma.createEllipse():figma.createRectangle();parent.appendChild(dot);dot.name='Đã chọn';dot.resizeWithoutConstraints(d.width*.5,d.height*.5);dot.x=d.x+d.width*.25;dot.y=d.y+d.height*.25;dot.fills=[{type:'SOLID',color:{r:.025,g:.322,b:.361}}];}
    }else{
      n=figma.createFrame();parent.appendChild(n);n.resizeWithoutConstraints(d.width,d.height);n.fills=paint(d.fill);n.clipsContent=d.clip;n.opacity=d.opacity;
      const corners=['topLeftRadius','topRightRadius','bottomRightRadius','bottomLeftRadius'];
      corners.forEach((key,i)=>{n[key]=Math.min(d.width/2,d.height/2,d.radius[i]);});
      const stroke=d.border.find(b=>b.width>0&&b.color&&b.color.a>0);
      if(stroke){n.strokes=paint(stroke.color);n.strokeAlign='INSIDE';['strokeTopWeight','strokeRightWeight','strokeBottomWeight','strokeLeftWeight'].forEach((k,i)=>{n[k]=d.border[i].width;});}
      else n.strokes=[];
      for(const child of d.children||[])await draw(child,n);
    }
    n.name=typeof d.name==='string'?d.name:String(d.type||'Layer');n.x=d.x;n.y=d.y;return n;
  }
  let section,rendered=false;
  try{
    const edge=Math.max(0,...page.children.map(n=>n.x+n.width));
    section=figma.createSection();section.name='Sổ Chợ · 22 màn · v3.2';section.sectionContentsHidden=false;section.x=edge+160;section.y=0;
    section.resizeWithoutConstraints(1820,5594);section.setPluginData(marker,'building');
    const frames={};
    for(let i=0;i<scenes.length;i++){
      const scene=scenes[i];currentScreen=scene.code.toUpperCase();report('Đang dựng '+currentScreen+' · '+(i+1)+'/22');await pause();
      const frame=await draw(scene.root,section);frame.name=scene.code.toUpperCase()+' · '+scene.title;
      frame.x=40+(i%4)*450;frame.y=40+Math.floor(i/4)*934;frame.setPluginData('screen',scene.code);frames[scene.code]=frame;
      if(i===0){page.selection=[frame];figma.viewport.scrollAndZoomIntoView([frame]);report('W01 đã dựng xong. Đang dựng các màn còn lại…');await pause();}
    }
    report('Đang kiểm tra nội dung 22 màn…');await pause();
    if(!/Bà Tư/.test(allText(frames.w01)))throw Error('W01 chưa có nội dung khách hàng.');
    for(const scene of scenes)if(!allText(frames[scene.code]).includes(scene.title))throw Error(scene.code.toUpperCase()+': tiêu đề đang bị che hoặc nằm ngoài màn.');
    section.setPluginData(marker,'rendered');rendered=true;
    return await wireFrames(section,frames);
  }catch(error){
    if(rendered)throw error;
    if(!rendered){if(section&&!section.removed)section.remove();page.flowStartingPoints=oldFlows;page.selection=oldSelection.filter(n=>!n.removed);}
    if(notice&&typeof notice.cancel==='function')notice.cancel();
    throw Error(stage+' — '+senaHiHiErrorText(error));
  }
}
if(typeof module!=='undefined')module.exports={rebuildSenaHiHi,senaHiHiErrorText};
