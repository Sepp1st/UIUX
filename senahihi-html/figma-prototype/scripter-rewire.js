// So Cho v3.1 | Scripter | start
function soChoUnpack(hex, expectedLength) {
  var dictionary = [];
  var output = [];
  var previous = "";
  var index = 0;
  for (index = 0; index < 128; index++) {
    dictionary.push(String.fromCharCode(index));
  }
  for (index = 0; index < hex.length; index += 4) {
    var code = parseInt(hex.slice(index, index + 4), 16);
    var word = dictionary[code];
    if (code === dictionary.length && previous) {
      word = previous + previous.charAt(0);
    }
    if (!word) {
      throw Error('Dữ liệu bị lỗi. Hãy sao chép lại toàn bộ mã.');
    }
    output.push(word);
    if (previous && dictionary.length < 65536) {
      dictionary.push(previous + word.charAt(0));
    }
    previous = word;
  }
  var result = output.join("");
  if (result.length !== expectedLength) {
    throw Error('Mã chưa đủ. Hãy sao chép lại toàn bộ mã.');
  }
  return result;
}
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

const senaHiHiConfig=JSON.parse(soChoUnpack([
"007b00220069006d0070006f00720074004e006f00640065004900640022003a00220037003a00310038003400300022002c002200730063007200650065006e0073008e005b0080006300890065008e002200770030003100970022007400690074006c00a6008f004b0068005c0075003000300065003100630068002000b500b700b90030006e006700ac006c0069006e006b00a0003a00a200220061006300ae006f006e00a70067006f003a0077003100ab0098006c006100620065006c00a700b600aa0031003000b600310065006400350069002000c300e10031006200e4007500e60064006400ea0067006800ea007300e500e7003500ac0078008e",
"00330033003000980079008e00340032002e0033003900980077006900640074006801050102002200680065006900f60074011100980074006f00a700d700d90022006b00650104008f00a90031003a0096007d002c008000ce00d000d2008f00d400d60031003200c500dc00de00a700b400e100300066003400c3002000630139006600330020006d00fa0061003100c300fd008e01120123003901070038010b010d010f00ff003901120114011600680118003a0101002e014f00ad011c0124013200ac0121012300a800aa009200220129012b00cf006900d100d300d500770032011f00db00dd00df008f005400bf00b800650061006d0020006b0178",
"00b900bb00bd014400f100e7006200690149015a01010103008e003100330037002e0035010a00a801510110003a00950098015601170119015e011d017101620122011d01660133016900cd016b016d008f006300750073011b006d00650072003a007400750134017400a7005400ed00ef0042013900650030002001b600b700ee00300047006900fa00630066002000ed00d801c401c60139006200370020004301450142006e017f01bb014300750061013e006800750148009800fe003a0032014b00ff0034018f01910150010e01950033003501550115019a003a00370036011a015f016501330098016301a1012600330168012a01a5012d016e00d6",
"019e00da013501750022017701ba017b017d01d40181014300fa00640186018801e0018b003a0036003901f0019301e700ff01ea019801ec0158008e0035003201f1019d011f01f601240166003401fa016a01fd012f016f0031003601b30136008f004801400034017c006e0061010401dd018c003300340211003701ef01e6015200920032021f0113021b01590035003302200160022d01f501a002240126022d01a4012c016c012e0022013000d70039022e0203020500c0017a006d020f003502150123023d0215010c0217024102430199021c003a0247024900a800310258024c0164012501ee0168005d01a400a4008a01a101f400ad00af00b100a7",
"0053020c0035020801ba018100c500c700c900a10228025301fe011e025900e001bf00e3028100ea00ec01bf00ef020c00f4002000f600f802810188010001e1019601070109023f0195019702440157015902a5011b011d00d8019f0272003000320127022701fc028b022a0131027b0173022f0022013800c0013b013d013f02bc0142018300e6014601dc002201de029f014d015c02a3015301eb02a700ff003002ca019c0160027b022301f30167025101a60254025600aa028e008f005101d700790020006c0145003101870238003a015d0123018d01e401920265024002a5026902a8011202aa024e02ad027a01df02b2025201a70022006e00650077",
"002d008a00620118020101b4008f004700f70020010f0206023400fa006501f902e7021000220123003400350035002e0037015d02ee0195022c019202f1021d015d02f40165030f0120024d02d601f902d8022902fc02fe002d0070023601ad006e0303002202b8020302bb0179020a0074007201d100eb030d032301de01e00031021103140316031802cb00920213021a02ce026b032001f200a9003702f6022402b00226032802b40255016f0030003802dd002200580065017c00f9018400e8013e01400039013d017e028400bc020f029f0035018d031703190194021802cd01ed0036023b02d201650358027102f700fc035302fb02db017202020137",
"020900bc00be01ba00c200c402e70132023c023e02160240013202680245021d024803740125034f02d6025001fb02fa02da022b024b0332037e02300232023402360188018d037302620389031a018c0242034801ed026c0391022c039300a902b0034e037a039801310270039b0305020401d4017b025f0261008e02630345038c03a9026a03ab0321025703ae02af02e80275027700a501a1032300ae00b000b20022030700ea030a025c0207006e033c028600c800ca00cc0397028c02ac030402b901c800f000f200e900eb006701b703e300e70298029a0020035e03e4029d018a0312010502a102ed036e01960370026a02a9034c03df032402ae0033",
"02b103b203de02b7039c02ba017f02bd0067036102c0020b018402c4038502c6014a021102c9036d0266010903f80159015b034b02ab02d4032500a903ff00ab040102b503af035902df023602e202e402e6040f02e8021102eb019003f5026602f0038e03f7026d04220377022403ff01a3039602d9028c0030022603e002030043030800ae00fa0062006600740382025c038400200062028400d20310029f0034003803160347038a01e8021902a601ed0034037303c4043c03c603ff03270439032900730061007600650300006503020359004c03e800750208006f01d1006e033b0184030e03680388024303a6015a0456031e026b0243045b00fc0435",
"0322019603c901fb027803d000a9043d027c03cf00a7044003d301c301840444044601d40449044b025c014703d9028800cb028a037b022b037d03b703e2029203e603e8029700f5030803ee00fb03f0044f03f403450430034903fa02ab0222041c043c04000460035402560161043e037f023202be014002c102e402c502c70411014e0345041503c1041702d0041902d303c6003402d704b3049a00d600300323033300a7042402e102e3040c02e5018802e9023902ec04aa0416019b045b032302d5048602f80420002201aa0465008a007400610069006c00a004b7008f00440362013d04a5006400310309048d00e60063014704710179003002370429",
"031103a4047603f601e904dd047b043304cf04c9015a048200a303cb0224047e0488027e008f005000f704430066046c03ec04f3050f00c603da028902b304cd028d04ee0022049e035f03e5029400aa0296035f03eb04a4029c02e7029e034104a90454019b047a04ad016004af02ae003504b2049903b300d7040303b7004d01450035044602c2017a0147040801cc01ce04f5017e046e040c0033047000bc03e801d803e7047200f4018802c804c10531015a015404c402cf02d103c404b603fd01a10538041f04cc0254006600c70069007301100521005601c404f50064006101d303ed036600bd036504940367044e023c022c04c204790431021e0507",
"0536056104e30564043b053d02b9035b035d028102830576056a04ff029f03be05580504055b019604c701f303c60538032702760483050d0165039a03ce05110022046a035f003700ea017e00ea04d50527003001b200da028703db053a03de049c03e1029003e900e80293055205a804a20299052b052404a7052f0108042e02ef05050534026e0580022400360539051e053b055f04d100b30406013c040802bf00b80141040b02c30545055504c002d1047704c30457026a04180433055f04e1003005c6056305ae008f009c03380079002d046204640469046b042604d60428033e029f00360260057b0505057e03910030050f05e005c6043805e40324",
"0065007003000072006104450359052304f8014203ec0442048e0066007003ed006105aa058d057902640503057c034905f7045b05c4059c050a04e400f4009a00610072006406020604033105cb002201b9018401c5044a046f00eb02090070047403f201ee03a5061505c105940434056005c50481007d0599050c02790224034e011a027d03d00335018003810338033a03d7047204d005ac051d03dd042103fc0626060700fb05b504a1052904a3029b05bb052d03f103130530047704ab045802f303fb061a034d05c7064e035502b603590280052401c70290003101ba014202bf02c30064060e01d30145010e05d60631041204c2055a05db04c5055d",
"03fb041b02ae009105e305c80584042302e005ee05d405f0008e04d90092018e042d04dc059205c2063705e0009105fd0685008f05ea0465032d0079032f0625040403d204f6056d04700575033606460339054c0630050105f505920618034c035703c60091059803ca063e037500ac059e03d005870572066b05d0013a0363040806a50645058c051b049703dc043a064f05b00203065205b404a0029505b3052a065803ef065a04a805be0691067d04de066203c60038066506c70667053c0669058901c8066e025c06700676067400bf0672033104bf0679055705d9067c047a05dd03ac068101a106db0684066602db0585020304d306890544068b042a",
"0631042c01e50558065f03f90661027a06da058205fe0063006c006f0073069b0072006900760061007400a60521052305d1054d040e05f1047506ac06d7050605f806f3022406db06b3059a06b500a903b506b8027f030d056f046d062c029a049605ad069806de0650040406cb052505b601c005b80518052c0429052e0631010606d5070305c10706053503c6003906dc032904b506f9072a066b06e2066f0409067206e7067606ea041006ec05d8050306ef043106f1055e07210165074706f606dd06f80687042504d5068a04d8042b068f0702065e07430507075d07270709073200700072006f0084070e002d00a40072009c043a05210047072b00ea",
"054f047201ce04a50146060e00640075007901c40037075401df058e003705020414061603aa047c03fb03b505e007470724063d048500e306b7064200a70044078707890446078004f8036300bd04a500e700610730064d0761049b060605b2049f05260739065605b906d104a606d305bd02a207420692074405c303ae00e3074804b4022b074b008f066a03e4066c00e206e3017906e5040c0673062d07530678014c06ed07580505075b068007be003004cb05fe04b503b5062606fb076506fd07670700076905bf02a4076c03ac0795041c07bf06970666006100700772006f046407770085077a01fd071607af035f071907c7013a006406bb00e607a8",
"06aa008e05f30614079005f6079302ab07e8027207bf045f05fe009c006a006500cf07f20779080f07f503b602b901be07fe006201d9020c04d7057806310037057a0590079103c208060160080802ab07d803520583008f008a006601ae081107f4028b07f600e203e90063014204620611071b081e0633080406920636026f07d7026b050b0022048404ae079c0489008f0736065406ce073a00f707aa04980732074a0359064404070409071805d3054404be075507d1075704140759034907d5041a07be012607600749022b07dc040407de042707e102ea07e306d6053307bc03c5047f011e077006660073010c007400bc002d077401ae0713008507ae",
"083307b00738052800f206d008000632078f02400591071e06ae01f70862061c063c0843059b06df06410847002201d007cc075207cc04460519084e06c60865013106c9028f08800524084a05b707b3073b0659073d065b03f30741076b07bb05de0663013207c0051f083f0521086905ef086b04da069007ba071e069308b50638026e02b007eb07ac013104d00404004804ea072d054c054e04bb030906e8080f0142064702bc06bf0886003500340033002e003007e4036f0592037205de04e007e902b0080b0850035608a105cc0573044704fc0859024103880803038b03a8088b0390061907be035102f908c400d7039a0626023102bc023300eb03a0",
"0386023a08ed03bf08f0047a03c303fb039a04e108b20379082a0733086703b7025b017903ba031005f4083a08ee031b0904057d08f2079408f4021208420844016003cd079d008f08970856060a06a805d106bf058a05d105ce003f089d07da07ad083200d805b3073706550884065707fd07b608aa06d407b908ae08bd087003fc090903ff0128090c08510521053f040c05410857040d07fa01cd0020003208ca02c3054d081a06ce0551077e07d0008e067a0590085e01ed086004c80872018d07d908e4066808b6068807df014606fe068d070108db0432093e05de076e096008c3032901210600002d0062006f0152094601d700be08c909660037006e",
"002c029904f7009d01c60671017a0142006804ea08860802071d0905082408c107be045e08f60329006d0620006b03000075007000c600630713071508150203004d097a0543006400390446097d097f062b062901c6054a062c08d2092808eb050003bd082005d908220246098e089308c000d703ff082905fe082c082e00a4006e0066099a069f049d07f70608060f0838008e09b00632091608dc08bd083e096f03ff03790890091f026e04870729008f004e08cf06040063030906a8095106a20629049505ab051c084f06f70930099e08a209320881093503ea0937089c07b7073f065d03f6070402f208b007be04ca0943092f096309e807c406e1066d",
"074f0985006107cd0675089a0957003a095906ee07d404c6096e09f7096109e603b4076304d4086a02e70969086d08bc086f05de0826016004ca09710354009c006d00c7008a007207770068006f00690063099d0626005409820444060e0074030d003500630886081f09cc04780805043302420a0d08e30666061e0a2000730073002d0a1f0a2101ae0359062804f801c60071097a09a604fb00c104fe083903a40a35088a0533083e0a1a09d5063a09d308920031050f09d7020400c707ce040c0066054e017801c009550553042806c407310a0f052009fc052209c5065306cd08a6093607b4093800e805bc09f108ad09f307e6055e08b1053809f90962",
"09b70626085305ce0855013a04bc04d608eb0556085c0889095b05dc0a0b06f207be0562099207c10131048707dd09650a1304290a1504db0a17043108be0487090905380a1d02fb097306010a42006e0a2206230605052105a105a8046c074e06290609077e09c70a33038708210a3707e70a90061c090c00c7032c01ae007300d10a41035c0a430072035909d90145006609dc05a5029904430037062f081d06ab0ab606ad09b608bf0aa00a5706b4079a059d0922002208fb092b039f04fe0a6807ab089f0a6b06510a6e06cc07b1088309ed0a7309ef093a07b8096b09f406d80845095f05c60a7e0a6a05ca040407c500fb07c700d807c900b907cb0751",
"0a5f06e90a060a0807d30592095d098f0af20a0e08f702dc0521064400ba0381049108eb0ab50a500903038d0617091a088d0b080aa205c9090e081603b9025e091303bc09cb0b1406ad0b17082507be05c603520a58072600310640051003d000530061006f05ee0aad0a74051a064c09e508f7073409c408a303e408a507b20a7208a806d20aec0a77093c0a7908af03ac08b100910af40b3907c3040504b905cf08cd0543040d0b0207d2085d0a0a067f0861095f06830a9208b40b1c06fa0a9708b80a1407680a9b093d0a180ab80b5a087408f701e00359092400c100ea0aaf00e601cd044607100206013d0a2f06ce08d50034003108bb09b3050508de",
"03910b6b0b680a3b0b3903760a6c05a102c300350a1205ef0b350309030d08190493095104700462011c0acf03bd078e098c057d0ad30b85090900910b290ad702ab0b850a5c0a8200ea007008cf00650a310b35092e0a7f0b3a05b10b3c0a6f0ae706cf09ee073c01de073e065c0a78042f0a7a06d9095f06db0b4b0ae20af603b70a8204ba040a0b5205d502e70a8904130a8b0b5709cf07be06f50b5c05c90b2d0a9607640a9801de0a9a0b7c0b46096d03ac0b2d090906db0b1a03de0bd008c7030d00370a4e09c9078d0a5109b40105083e0bda07e90723091e0a5907280ada091000b9091203320b37089e0a930ae307350ae50934084b08a705ba0b42",
"0bb408ab02a00bb705c00b470a7b07be07470bbd0bf70bbf02b909470b88054204bd054600c0094d094f09ab08cb095305a80a6507fe05540bc605d70bc801e80a8c067e0bcb095f075f0bce05af087f09ea08a40a700b3f0ae9072f0b95015a003100340bd6083c088b0ad308b107470bdd064f0b4d08970aff0a0406e90b35094f07800c180acb0a6608860033003600360c3208890be7071f075c0c070aba09fa00d700960931029109e103e608cf0063081907a7072c0519011f0a4f010500930c4904550ab7055e0c5209b8026f063a0944022b0a9504040ac60a600ac9038000bd08d209df064907fe033d0be40341003702d0076a06340ad205de0a9f",
"07e90747090b0c500b2c06690b310b3301c0046c0076038306fc00610b890c8c02e50ba90c2e021e01070c7b0c33098d05de0bea0809074703950c500b810a6c02df078809e104700b7403d50b7603e808d500370c310c950c4a0c63034c0c9e0909074703b10c6904ce08e60b4e058b08e900c10b1102430b13055803c008f1057f0c4e035804e404b508f90be008fc0ade03a1090109150b230cbf03ac09080c800a070bed07260c9e0a5c0ca006a300200ca409110ca60b7809e306c50c830cb508490c2a0ae800f30bb208a90c00093b0aee0bb90af109b801e008b305c90b4d0bc10b500bc30c100b540a8a0c1f0bca0a0c08720ced08640c0a0b5e04d2",
"0b6007660b6207e20b640bd70b66055e0a55017007d80c38090d0359005800d1071a0c77083a08880c620c7d0b670cec07d8079808910cd3011f0a5c0bf1025d092a06c20baa0af50ce00bfa0b3e0ce306d00c910b430bb60b450bb80c050bba0cec01260c0908b40cf005cd0bc208560bc40a880c1d067b0cf80a8f0cfa08630c2504210b0b0c9f0d0007e00d02086c0d040d2d0bd808f30d3e0b690ae20d420a8109820835017c033801d809ad0c2b020d0c6f03d30b1e01880036039001230035081f002e00390c1e018c0ca9002e0036034008bd045a06af066301710c4f0732009b017a0714077701aa01ac0a4405210d1e020706c10b0e058c0c5e0887",
"0b98061709b602af03ae0d6e0b9e072504850a390894059f06ba0d560ce3006209dc00ae04700c3d017a0a610d220b390d240bae0ae608820bb10aea0bb300ff0c0107400d2c0c040d4a0d2f04e102420cee040206e0074d09ff06e40750017a0a0309da06770c1c07560d6405590d3c0c4d0cfa02b00cfc08b40c6b03b708b70d010a990b630c6105320a9d093f0c7f02720da70d0b00e700af002d01ad0a3f006100670a290af7072b0d5500c7029d08da03170037021101090c3100390dda0558003602d00032039005330d6b02ab05fa041c0da70b830bbe0dbd02b90dbf0d4506120ccb0ad109ce0c7e0d8408f5063b063b009801ab06200074073109d4",
"03920098023501ad00a70a460d9404460b70017a003701b20b9f05c500ac0e0203d0025b0c1a0c8f05a4030807df006405a30c8700ef0e0b0d8701a103b50e0f074c0c1a01d80c150b9107b402b20dff03fc0e1f08480d250ce20d9c072f0e0c0b0702fc017b03d006cb07f90b9000e702580e2f00d704870e2900220c6d02c30ac809dd033a060b04f804950e3903ad0e010e3200a70adc013a08fd023501040e460b2d0e3c0b300b3205a70c8803c9"
].join(""),16242));
try {
  const result=await rebuildSenaHiHi(figma,senaHiHiConfig,[],{onlyWire:true});
  if(typeof print==='function')print('SenaHiHi đã nối xong',result);
} catch(error) {
  const detail=senaHiHiErrorText(error);
  figma.notify(detail,{error:true,timeout:20000});
  throw Error(detail);
}
// So Cho v3.1 | end of links
