// Explicit Figma drawing; does not clone imported frames or use their clipping/coordinates.
function senaHiHiErrorText(error){
  if(typeof error==='string'&&error)return error;
  try{if(error&&typeof error.message==='string'&&error.message)return error.message;}catch(_){}
  try{const json=JSON.stringify(error);if(json&&json!=='{}')return json;}catch(_){}
  try{const value=String(error);if(value&&value!=='[object Object]')return 'API trả lỗi: '+value;}catch(_){}
  return 'API trả lỗi không có thông báo';
}
async function rebuildSenaHiHi(figma,config,scenes,runOptions={}){
  const marker='socho-rendered-native-v3',page=figma.currentPage;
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
    try{return await Promise.race([Promise.resolve().then(work),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error(label+': chờ quá '+Math.round(timeoutMs/1000)+' giây.')),timeoutMs);
    })]);}finally{if(timer!==undefined){try{clearTimeout(timer);}catch(_){}}}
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
    section=figma.createSection();section.name='Sổ Chợ · 22 màn · v3';section.sectionContentsHidden=false;section.x=edge+160;section.y=0;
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

const senaHiHiConfig=JSON.parse(
"{\"importNodeId\":\"7:1840\",\"screens\":[{\"code\":\"w01\",\"title\":\"Khách hàng\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w01:0\"},{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w01:1\"},{\"action\":\"go:w21\",\"label\":\"Thêm khách mới\",\"x\":330,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w21\",\"key\":\"w01:2\"},{\"action\":\"customer:tu\",\"label\":\"TưBà TưGiỏ đỏ · Cả nhà mua chung\",\"x\":20,\"y\":347.59,\"width\":350,\"height\":76,\"to\":\"w02\",\"key\":\"w01:3\"},{\"action\":\"go:w21\",\"label\":\"Thêm khách mới\",\"x\":20,\"y\":696,\"width\":350,\"height\":52,\"to\":\"w21\",\"key\":\"w01:4\"},{\"action\":\"go:w16\",\"label\":\"Hôm nay\",\"x\":134,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w16\",\"key\":\"w01:6\"},{\"action\":\"go:w19\",\"label\":\"Thêm\",\"x\":256,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w19\",\"key\":\"w01:7\"}]},{\"code\":\"w02\",\"title\":\"Sổ khách\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w02:0\"},{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w02:1\"},{\"action\":\"go:w01\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w01\",\"key\":\"w02:2\"},{\"action\":\"new-debt\",\"label\":\"Ghi thêm nợ\",\"x\":20,\"y\":455.78,\"width\":169,\"height\":58,\"to\":\"w03\",\"key\":\"w02:3\"},{\"action\":\"new-payment\",\"label\":\"Khách trả nợ\",\"x\":201,\"y\":455.78,\"width\":169,\"height\":58,\"to\":\"w07\",\"key\":\"w02:4\"},{\"action\":\"go:w08\",\"label\":\"Xem sổ cùng khách\",\"x\":20,\"y\":513.78,\"width\":350,\"height\":64,\"to\":\"w08\",\"key\":\"w02:5\"},{\"action\":\"go:w01\",\"label\":\"Khách hàng\",\"x\":12,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w01\",\"key\":\"w02:6\"},{\"action\":\"go:w16\",\"label\":\"Hôm nay\",\"x\":134,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w16\",\"key\":\"w02:7\"},{\"action\":\"go:w19\",\"label\":\"Thêm\",\"x\":256,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w19\",\"key\":\"w02:8\"}]},{\"code\":\"w03\",\"title\":\"Ghi thêm nợ\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w03:0\"},{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w03:1\"},{\"action\":\"go:w02\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w02\",\"key\":\"w03:2\"},{\"action\":\"go:w04\",\"label\":\"Chi tiết hàng bán\",\"x\":20,\"y\":485.69,\"width\":350,\"height\":44,\"to\":\"w04\",\"key\":\"w03:3\"},{\"action\":\"save-debt\",\"label\":\"Lưu khoản nợ\",\"x\":20,\"y\":772,\"width\":350,\"height\":52,\"to\":\"w05\",\"key\":\"w03:4\"}]},{\"code\":\"w04\",\"title\":\"Chi tiết hàng bán\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w04:0\"},{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w04:1\"},{\"action\":\"go:w03\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w03\",\"key\":\"w04:2\"},{\"action\":\"use-details\",\"label\":\"Dùng số tiền này\",\"x\":20,\"y\":772,\"width\":350,\"height\":52,\"to\":\"w03\",\"key\":\"w04:3\"}]},{\"code\":\"w05\",\"title\":\"Phiếu ghi sổ\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w05:0\"},{\"action\":\"go:w12\",\"label\":\"Mất mạng · 1 khoản chưa gửi\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w05:1\"},{\"action\":\"finish\",\"label\":\"Về danh sách khách\",\"x\":20,\"y\":716,\"width\":350,\"height\":52,\"to\":\"w01\",\"key\":\"w05:2\"},{\"action\":\"go:w02\",\"label\":\"Xem sổ khách\",\"x\":20,\"y\":776,\"width\":350,\"height\":48,\"to\":\"w02\",\"key\":\"w05:3\"}]},{\"code\":\"w06\",\"title\":\"Lỗi khi lưu\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w06:0\"},{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w06:1\"},{\"action\":\"retry-save\",\"label\":\"Lưu lại\",\"x\":20,\"y\":656,\"width\":350,\"height\":52,\"to\":\"w05\",\"key\":\"w06:2\"},{\"action\":\"keep-draft\",\"label\":\"Để ghi tiếp sau\",\"x\":20,\"y\":716,\"width\":350,\"height\":52,\"to\":\"w01\",\"key\":\"w06:3\"},{\"action\":\"discard-draft\",\"label\":\"Bỏ bản nháp\",\"x\":20,\"y\":776,\"width\":350,\"height\":48,\"to\":\"w02\",\"key\":\"w06:4\"}]},{\"code\":\"w07\",\"title\":\"Khách trả nợ\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w07:0\"},{\"action\":\"go:w12\",\"label\":\"Sổ đã cập nhật\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w07:1\"},{\"action\":\"go:w02\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w02\",\"key\":\"w07:2\"},{\"action\":\"save-payment\",\"label\":\"Ghi tiền khách trả\",\"x\":20,\"y\":772,\"width\":350,\"height\":52,\"to\":\"w08\",\"key\":\"w07:3\"}]},{\"code\":\"w08\",\"title\":\"Xem sổ cùng khách\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w08:0\"},{\"action\":\"go:w12\",\"label\":\"Sổ đã cập nhật\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w08:1\"},{\"action\":\"go:w02\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w02\",\"key\":\"w08:2\"},{\"action\":\"close-private\",\"label\":\"Đóng\",\"x\":20,\"y\":772,\"width\":350,\"height\":52,\"to\":\"w02\",\"key\":\"w08:3\"}]},{\"code\":\"w09\",\"title\":\"Sửa khoản ghi\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w09:0\"},{\"action\":\"go:w12\",\"label\":\"Sổ đã cập nhật\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w09:1\"},{\"action\":\"go:w02\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w02\",\"key\":\"w09:2\"},{\"action\":\"propose-correction\",\"label\":\"Gửi chủ sạp duyệt\",\"x\":20,\"y\":772,\"width\":350,\"height\":52,\"to\":\"w19\",\"key\":\"w09:3\"}]},{\"code\":\"w10\",\"title\":\"Duyệt chỉnh sửa\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w10:0\"},{\"action\":\"go:w12\",\"label\":\"Sổ đã cập nhật\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w10:1\"},{\"action\":\"go:w19\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w19\",\"key\":\"w10:2\"},{\"action\":\"approve-correction\",\"label\":\"Đồng ý sửa\",\"x\":20,\"y\":656,\"width\":350,\"height\":52,\"to\":\"w19\",\"key\":\"w10:3\"},{\"action\":\"reject-correction\",\"label\":\"Từ chối\",\"x\":20,\"y\":716,\"width\":350,\"height\":52,\"to\":\"w19\",\"key\":\"w10:4\"},{\"action\":\"defer-correction\",\"label\":\"Để sau\",\"x\":20,\"y\":776,\"width\":350,\"height\":48,\"to\":\"w19\",\"key\":\"w10:5\"}]},{\"code\":\"w11\",\"title\":\"Đổi người ghi\",\"links\":[{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w11:1\"},{\"action\":\"go:w19\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w19\",\"key\":\"w11:2\"},{\"action\":\"switch-operator\",\"label\":\"Đổi người ghi\",\"x\":20,\"y\":772,\"width\":350,\"height\":52,\"to\":\"w01\",\"key\":\"w11:3\"}]},{\"code\":\"w12\",\"title\":\"Cập nhật sổ\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w12:0\"},{\"action\":\"go:w19\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w19\",\"key\":\"w12:2\"},{\"action\":\"go:w13\",\"label\":\"Hai khoản có thể trùng\",\"x\":20,\"y\":543.09,\"width\":350,\"height\":64,\"to\":\"w13\",\"key\":\"w12:3\"},{\"action\":\"go:w01\",\"label\":\"Khách hàng\",\"x\":12,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w01\",\"key\":\"w12:4\"},{\"action\":\"go:w16\",\"label\":\"Hôm nay\",\"x\":134,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w16\",\"key\":\"w12:5\"},{\"action\":\"go:w19\",\"label\":\"Thêm\",\"x\":256,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w19\",\"key\":\"w12:6\"}]},{\"code\":\"w13\",\"title\":\"Có ghi trùng không?\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w13:0\"},{\"action\":\"go:w12\",\"label\":\"Mất mạng · 2 khoản chưa gửi\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w13:1\"},{\"action\":\"go:w12\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w12\",\"key\":\"w13:2\"},{\"action\":\"keep-both\",\"label\":\"Mua hai lần, giữ cả hai\",\"x\":20,\"y\":656,\"width\":350,\"height\":52,\"to\":\"w12\",\"key\":\"w13:3\"},{\"action\":\"mark-duplicate\",\"label\":\"Mua một lần, bỏ khoản trùng\",\"x\":20,\"y\":716,\"width\":350,\"height\":52,\"to\":\"w12\",\"key\":\""+
"w13:4\"},{\"action\":\"defer-conflict\",\"label\":\"Để sau\",\"x\":20,\"y\":776,\"width\":350,\"height\":48,\"to\":\"w12\",\"key\":\"w13:5\"}]},{\"code\":\"w14\",\"title\":\"Nhắc trả tiền\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w14:0\"},{\"action\":\"go:w12\",\"label\":\"Sổ đã cập nhật\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w14:1\"},{\"action\":\"go:w19\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w19\",\"key\":\"w14:2\"},{\"action\":\"reminder-choice\",\"label\":\"Tiếp tục\",\"x\":20,\"y\":716,\"width\":350,\"height\":52,\"to\":\"w22\",\"key\":\"w14:3\"},{\"action\":\"dismiss-reminder\",\"label\":\"Bỏ qua lần này\",\"x\":20,\"y\":776,\"width\":350,\"height\":48,\"to\":\"w19\",\"key\":\"w14:4\"}]},{\"code\":\"w15\",\"title\":\"Tin nhắn chưa gửi\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w15:0\"},{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w15:1\"},{\"action\":\"go:w14\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w14\",\"key\":\"w15:2\"},{\"action\":\"keep-reminder-draft\",\"label\":\"Lưu để gửi sau\",\"x\":20,\"y\":712,\"width\":350,\"height\":52,\"to\":\"w19\",\"key\":\"w15:3\"},{\"action\":\"in-person-reminder\",\"label\":\"Nhắc khi gặp\",\"x\":20,\"y\":772,\"width\":350,\"height\":52,\"to\":\"w19\",\"key\":\"w15:4\"}]},{\"code\":\"w16\",\"title\":\"Hôm nay\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w16:0\"},{\"action\":\"go:w12\",\"label\":\"Sổ đã cập nhật\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w16:1\"},{\"action\":\"go:w01\",\"label\":\"Khách hàng\",\"x\":12,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w01\",\"key\":\"w16:2\"},{\"action\":\"go:w19\",\"label\":\"Thêm\",\"x\":256,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w19\",\"key\":\"w16:4\"}]},{\"code\":\"w17\",\"title\":\"Sao lưu sổ\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w17:0\"},{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w17:1\"},{\"action\":\"go:w19\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w19\",\"key\":\"w17:2\"},{\"action\":\"go:w20\",\"label\":\"Cài đặt riêng tư\",\"x\":20,\"y\":541.59,\"width\":350,\"height\":64,\"to\":\"w20\",\"key\":\"w17:3\"},{\"action\":\"go:w18\",\"label\":\"Lấy lại sổ từ bản sao\",\"x\":20,\"y\":772,\"width\":350,\"height\":52,\"to\":\"w18\",\"key\":\"w17:4\"}]},{\"code\":\"w18\",\"title\":\"Khôi phục sổ\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w18:0\"},{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w18:1\"},{\"action\":\"go:w17\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w17\",\"key\":\"w18:2\"},{\"action\":\"go:w17\",\"label\":\"Hủy\",\"x\":20,\"y\":776,\"width\":350,\"height\":48,\"to\":\"w17\",\"key\":\"w18:3\"}]},{\"code\":\"w19\",\"title\":\"Thêm\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w19:0\"},{\"action\":\"go:w12\",\"label\":\"Mất mạng · 2 khoản chưa gửi\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w19:1\"},{\"action\":\"go:w11\",\"label\":\"Đổi người ghi\",\"x\":20,\"y\":314.59,\"width\":350,\"height\":52,\"to\":\"w11\",\"key\":\"w19:2\"},{\"action\":\"go:w12\",\"label\":\"Cập nhật sổ2 chưa gửi\",\"x\":20,\"y\":366.59,\"width\":350,\"height\":52,\"to\":\"w12\",\"key\":\"w19:3\"},{\"action\":\"go:w10\",\"label\":\"Đề nghị sửa sổ1\",\"x\":20,\"y\":418.59,\"width\":350,\"height\":52,\"to\":\"w10\",\"key\":\"w19:4\"},{\"action\":\"go:w14\",\"label\":\"Nhắc khách trả nợ\",\"x\":20,\"y\":470.59,\"width\":350,\"height\":52,\"to\":\"w14\",\"key\":\"w19:5\"},{\"action\":\"go:w17\",\"label\":\"Sao lưu và lấy lại sổ\",\"x\":20,\"y\":522.59,\"width\":350,\"height\":52,\"to\":\"w17\",\"key\":\"w19:6\"},{\"action\":\"go:w20\",\"label\":\"Quyền riêng tư\",\"x\":20,\"y\":574.59,\"width\":350,\"height\":52,\"to\":\"w20\",\"key\":\"w19:7\"},{\"action\":\"go:w01\",\"label\":\"Khách hàng\",\"x\":12,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w01\",\"key\":\"w19:8\"},{\"action\":\"go:w16\",\"label\":\"Hôm nay\",\"x\":134,\"y\":776,\"width\":122,\"height\":53,\"to\":\"w16\",\"key\":\"w19:9\"}]},{\"code\":\"w20\",\"title\":\"Quyền riêng tư\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w20:0\"},{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w20:1\"},{\"action\":\"go:w19\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w19\",\"key\":\"w20:2\"},{\"action\":\"go:w19\",\"label\":\"Xong\",\"x\":20,\"y\":772,\"width\":350,\"height\":52,\"to\":\"w19\",\"key\":\"w20:3\"}]},{\"code\":\"w21\",\"title\":\"Thêm khách\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w21:0\"},{\"action\":\"go:w12\",\"label\":\"Không có mạng\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w21:1\"},{\"action\":\"go:w01\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w01\",\"key\":\"w21:2\"},{\"action\":\"go:w01\",\"label\":\"Kiểm tra trước khi thêm\",\"x\":63,\"y\":571.98,\"width\":174.61,\"height\":44,\"to\":\"w01\",\"key\":\"w21:3\"},{\"action\":\"create-customer\",\"label\":\"Thêm khách\",\"x\":20,\"y\":772,\"width\":350,\"height\":52,\"to\":\"w02\",\"key\":\"w21:4\"}]},{\"code\":\"w22\",\"title\":\"Xem trước tin nhắn\",\"links\":[{\"action\":\"go:w11\",\"label\":\"Đổi người ghi sổ\",\"x\":330,\"y\":42.39,\"width\":40,\"height\":40,\"to\":\"w11\",\"key\":\"w22:0\"},{\"action\":\"go:w12\",\"label\":\"Sổ đã cập nhật\",\"x\":0,\"y\":92.8,\"width\":390,\"height\":30.8,\"to\":\"w12\",\"key\":\"w22:1\"},{\"action\":\"go:w14\",\"label\":\"Quay lại\",\"x\":8,\"y\":137.59,\"width\":40,\"height\":40,\"to\":\"w14\",\"key\":\"w22:2\"},{\"action\":\"edit-message\",\"label\":\"Sửa tin\",\"x\":309.77,\"y\":394.97,\"width\":60.23,\"height\":44,\"to\":\"w15\",\"key\":\"w22:3\"},{\"action\":\"go:w14\",\"label\":\"Quay lại\",\"x\":20,\"y\":776,\"width\":350,\"height\":48,\"to\":\"w14\",\"key\":\"w22:4\"}]}],\"starts\":[{\"code\":\"w01\",\"name\":\"Bắt đầu\"},{\"code\":\"w06\",\"name\":\"Thử lại khi lỗi lưu\"},{\"code\":\"w09\",\"name\":\"Sửa khoản ghi\"},{\"code\":\"w11\",\"name\":\"Đổi người ghi\"},{\"code\":\"w12\",\"name\":\"Đồng bộ\"},{\"code\":\"w14\",\"name\":\"Nhắc trả tiền\"},{\"code\":\"w16\",\"name\":\"Hôm nay\"},{\"code\":\"w17\",\"name\":\"Sao lưu\"}]}"
);
try {
  const result=await rebuildSenaHiHi(figma,senaHiHiConfig,[],{onlyWire:true});
  if(typeof print==='function')print('SenaHiHi đã nối xong',result);
} catch(error) {
  const detail=senaHiHiErrorText(error);
  figma.notify(detail,{error:true,timeout:20000});
  throw Error(detail);
}
