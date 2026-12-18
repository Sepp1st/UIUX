// So Cho v3.2 | Scripter | start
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

const senaHiHiConfig=JSON.parse(soChoUnpack([
"007b00220069006d0070006f00720074004e006f00640065004900640022003a00220037003a00310038003400300022002c002200730063007200650065006e0073008e005b0080006300890065008e002200770030003100970022007400690074006c00a6008f004b0068005c0075003000300065003100630068002000b500b700b90030006e006700ac006c0069006e006b00a0003a00a200220061006300ae006f006e00a70067006f003a0077003100ab0098006c006100620065006c00a700b600aa0031003000b600310065006400350069002000c300e10031006200e4007500e60064006400ea0067006800ea007300e500e7003500ac0078008e",
"00330033003000980079008e00340032002e0033003900980077006900640074006801050102002200680065006900f60074011100980074006f00a700d700d90022006b00650104008f00a90031003a0096007d002c008000ce00d000d2008f00d400d60031003200c500dc00de00a700b400e100300066003400c3002000630139006600330020006d00fa0061003100c300fd008e01120123003901070038010b010d010f00ff003901120114011600680118003a0101002e014f00ad011c0124013200ac0121012300a800aa009200220129012b00cf006900d100d300d500770032011f00db00dd00df008f005400bf00b800650061006d0020006b0178",
"00b900bb00bd014400f100e7006200690149015a01010103008e003100330037002e0035010a00a801510110003a00950098015601170119015e011d017101620122011d01660133016900cd016b016d008f006300750073011b006d00650072003a007400750134017400a7005400ed00ef0042013900650030002001b600b700ee00300047006900fa00630066002000ed00d801c401c60139006200370020004301450142006e017f01bb014300750061013e006800750148009800fe003a0032014b00ff0034018f01910150010e01950033003501550115019a003a00370036011a015f016501330098016301a1012600330168012a01a5012d016e00d6",
"019e00da013501750022017701ba017b017d01d40181014300fa00640186018801e0018b003a0036003901f0019301e700ff01ea019801ec0158008e0035003201f1019d011f01f601240166003401fa016a01fd012f016f0031003601b30136008f004801400034017c006e0061010401dd018c003300340211003701ef01e6015200920032021f0113021b01590035003302200160022d01f501a002240126022d01a4012c016c012e0022013000d70039022e0203020500c0017a006d020f003502150123023d0215010c0217024102430199021c003a0247024900a800310258024c0164012501ee0168005d01a400a4008a01a101f400ad00af00b100a7",
"0053020c0035020801ba018100c500c700c900a10228025301fe011e025900e001bf00e3028100ea00ec01bf00ef020c00f4002000f600f802810188010001e1019601070109023f0195019702440157015902a5011b011d00d8019f0272003000320127022701fc028b022a0131027b0173022f0022013800c0013b013d013f02bc0142018300e6014601dc002201de029f014d015c02a3015301eb02a700ff003002ca019c0160027b022301f30167025101a60254025600aa028e008f005101d700790020006c0145003101870238003a015d0123018d01e401920265024002a5026902a8011202aa024e02ad027a01df02b2025201a70022006e00650077",
"002d008a00620118020101b4008f004700f70020010f0206023400fa006501f902e702100022012300950039002e0037015d02ee0195022c019202f1021d015d02f40165030f0120024d02d601f902d8022902fc02fe002d0070023601ad006e0303002202b8020302bb0179020a0074007201d100eb030d032201de01e0003102110314031603180194018c0213021a02ce026b031f01f200a9003702f6022402b00226032702b40255016f0030003802dd002200580065017c00f9018400e8013e01400039013d017e028400bc020f029f00340036018f031702cb015a021902a601ed0036023b02d201650357027102f700fc035202fb02db017202020137",
"020900bc00be01ba00c200c402e70132023c023e02160240013202680245021d024803740125034e02d6025001fb02fa02da022b024b0331037e02300232023402360188018d0373026203890319018c0242034701ed026c0391022c039300a902b0034d037a039801310270039b0305020401d4017b025f0261008e0263036d038c03a9026a03ab0320025703ae02af02e80275027700a501a1032200ae00b000b20022030700ea030a025c0207006e033b028600c800ca00cc0397028c02ac030402b901c800f000f200e900eb006701b703e300e70298029a0020035d03e4029d018a0312010502a102ed0344019602cd01ed02a9034b03df032302ae0033",
"02b103b203de02b7039c02ba017f02bd0067036002c0020b018402c4038502c6014a021102c903430266010903f8026a015b034a02ab02d4032400a903ff00ab040102b503af035802df023602e202e402e6040f02e8021102eb019003f5026602f0038e03f7026d04220377022403ff01a3039602d9028c0030022603e002030043030800ae00fa0062006600740382025c038400200062028400d20310036800380035002e0346038a01e8036f031d0196037303c4043c03c603ff03260439032800730061007600650300006503020358004c03e800750208006f01d1006e033a0184030e03670388024303a6036e041602460243045a00fc043503210196",
"03c901fb027803d000a9043d027c03cf00a7044003d301c301840444044601d40449044b025c014703d9028800cb028a037b022b037d03b703e2029203e603e8029700f5030803ee00fb03f0036803f4036d0430034803fa02ab0222041c043c0400045f035302560161043e037f023202be014002c102e402c502c70411014e036d041503c101590418043304b403fd01a1003402d704b1049800d600300322033200a7042402e102e3040c02e5018802e9023902ec04a80478019b045a032202d5048402f80420002201aa0464008a007400610069006c00a004b5008f00440361013d04a3006400310309048b00e600630147047001790030023704290311",
"03a4047503f601e904dc026b047a034b04ce03c604c903260276048103cb0224047c0486027e008f005000f704430066046b03ec04f2051000c603da028902b304cc028d04ed0022049c035e03e5029400aa0296035e03eb04a2029c02e7029e034004a70454019b045704ab016004ad02ae003504b0049703b300d7040303b7004d01450035044602c2017a0147040801cc01ce04f4017e046d040c0033046f00bc03e801d803e7047100f4018802c804bf0532015a015404c202cf02d103c404c604e000300539041f04cb0254006600c70069007301100522005601c404f40064006101d303ed036500bd036404920366044e023c022c04c004560431021e",
"043302dc047d00a905390438053b043b053e02b9035a035c028102830577056b04fe029f03be05590503055c01960419034f03c60539050b03ca02790224039a03ce051200220469035e003700ea017e00ea04d40528003001b200da028703db0586042103fc04d0008f052403e40293055305aa04a00299052c052504a505300108042e02ef05040535026e053701a10036053a051f053c04c605b3040504b7040802bf00b80141040b02c30546055604be02d1047604c10370041702d00597026e041b02ae05c8056405b00022009c03370079002d046104630468046a042604d50428033d029f00360260057c0504057f0391056203c605c8058505ca00a7",
"0121006500700300007200610445035805b500650063014203ec0442048c0066007003ed006105ac0590057a02640502057d034805f8045a05c6059e015a02f9043a008f00f4009a00610072006406030605033005cd01b9018401c5044a046e00eb02090070047303f201ee03a5061705c305df043404c7061d0351050c00a3050e0165034d011a027d03d00334018003810337033903d7047104cf05ae051e03dd05b1049a03e1029003e900e805b7049f052a04a1029b05bd052e03f103130531047604a903f902f303fb061c064105c90650035402b603580280052501c70290003101ba014202bf02c30064061001d30145010e05d70634041204c0055b",
"05dc04c305de04c505e101a1009105e405fe042102af042302e005ef05d505f1008e04d80092018e042d04db059505c4063a0561009105fd066905eb0464032c0079032e0629040403d204f5056e046f0576033506480338054d0633050005f60595061a05070376063b0667059b050d059d037500ac05a003d0058a0573066e05d1013a0362040806a80647058f051c049503dc0620066a052103b6065300e20655052605b801c005ba0519052d0429052f0634010605c00695068004dd066503c60038066806ca04b305880203066d03e4066f00e20671025c06730679067700bf0675033004bd067c055805da067f045704c403ac0684022406e106870669",
"02db06e504d1068c04d4068e04d7042b069301e505590662026a0697068a0582035604e2056500a70063006c006f0073069e0072006900760061007400a60522052405d2054e040e05f2047406af06dd0505058006fb0375061e007d063e0022048201a103b506bb027f030d0570046c062f029a049405af068806cb05b2040406080656049e02950655052b065b03ef065d04a606db070a05c3066404ac03c6003906e2032806e4066c058c01c806eb017906ed040c06760630067906f2041006f405d9050206f7043106f9055f072a00a9075006fe06e30355070102de0703042707060634042c07090661074c0729074f071105e500700072006f00840717",
"002d00a40072009c043a05220047073500ea0550047101ce04a30146061000640075007901c40037075e01df0591003705010414061803aa050602ab03b50561075006b6063f06b800d700960643048704ee079007920446078904f7036200bd04a300e70061073a064f076b013106520203074006d1065800f2074506be074706d7065e03f3074a07750696074d053603ae00e3075104b2022b076d002206e700fb06e900d8075700b90759067506ef075d067b014c06f507620504076503fb076707c9076a0752022b03b505cd04d2068d0545068f042a0772070805c102a4077603ac079e041c07c9069b06ca00610070077b006f046307800085078301fd",
"071f0654020c072206e9013a006407be009d057006ad008e05f40616079905f7079c016007f2027207c9045e05e5009c006a0609007407fc07820819028b052201be00e6046601d9020c04d6057906340037057b0593079a03c20810026e081202ab0030047f04e3008a006601ae081b07fe081e06cd07b80801062c014204610613072408270636080e06960639026f07c808310379072e073007c707a605a107b90657074306d400f707b30496073c07530522064604070409072105d4054504bc075f07da076104140763034807de041a07c8012607e207cb03b4068b0425070407e9077102ea07ed06dc053407c6082e08690779073c0073010c007400bc",
"002d077d01ae071c00850607083c05b6074205b9065905bb07ea04ff03bd07970726045706b101f7087907a1072f0640053d06ba0644048806ee075c075a0446051a085506c907e307b6088506cf049d052706d3088a06d5065c07c0074902a2074b07c504c50666053d07ca05200847052207e70870014607ea0691077307ee05330431069708b706b408b407f508a300d704cf0404004804e90737054d054f04b9030906f006090142064902bc06c2080a026b00340033002e003008bf04770595037204c504df07f302b008150857035507b704b6058e044704fb086002410388080d038b03a8072703c3050708b301320832071205b1039a05cd023102bc",
"023300eb03a00386023a08f003bf08f308910390055f039a04e008f8037908fa073d07e50404025b017903ba031005f5084208f1031a0907057e090903fb082f02d30212048007a20483018d089907a7002201d0040a060c06ab05d206c2058d05d2013c0067003f08a105e504b308e905b4088600fb0851088907bc065a080700e805be06d9066003f6070b02f208b207c803ff0128090f0858083a00a70540040c0542085e040d080401cd0020003208cd02c3054e082307430552078707d9008e067d0593086501ed086702d3094804ca093507cc086e04d3077002e708bd087408b0072708c207e00437061f0328060006020062006f01520522004d01d7",
"00be08cc08ba0037006e002c029904f6009d01c60674017a0142006804e908d8080c0890057e082d08980582018d072c090f006d0624006b03000075007000c60063071c071e094d008f097e01d8054400640039044609820984062e062c01c6054b062f08d5092d08ee088d01ee082905da082b0479068309670351090f0834083600a4006e0066099f06a2049b0939060a06110840008e09b5059209b8063809bb099503ff084a059c092404850733008f004e08d206050063030906ab095906a5062c049305ad051d085606ff049908a500d806d0093b08a9093d088b093f051001de06d8065f07c3094407f0055f08f704c9094a0969066b052207cf035f",
"07560672040907d6089d06f1095f003a096106f607dd068206fa07c804c9086b08b6091103b708b9096d0429096f04da0971087604c5091f026e04c908c60353009c006d00c7008a007207800068006f0069006309a205cd00540987044406100074030d0035006308d8082809190218080f043302420a0d099705e506220a2100730073002d0a200a2201ae0358062b04f701c60071097f09ab04fa00c104fd084103a40a3608df097208460a1b00d704c9063d09d402ab051009d7020400c70a04017a0066054f017801c0095d0554042806c7073b09e608a4080008a6052509eb052909ed08ab07bf09f107c102a009f4042f09f606df0995053909fa08e7",
"09fc09a305ce08ff04b8040a0544040d0a060a0807dc0595096505e007c805630976086c0a57096b07e808bb087204d906940a1808c108770a920a7c087a066909780a42035b0a440a24006406040606052205a305aa046b0a00083d0299078709c90a340387082a0a3807f10a8e0a3c073c00c7032b01ae007300d10aa10a21006e0a23035809d90145006609dc05a70aae048c00370632082606ae0ab306b0099308c3090c05390a5906b70924059f089a039d08ff039f04fd0a6907b408c7073e09c60a6e088708a80a7103ea093e08a0074805bf08af07c409720a9b03fc090c05c80a7e0a6b09940a8109fe02820aac07580a02017a075b0678089e0a88",
"07db08640a0a055e07df07c805e30a90052005810a81064600ba0381048f08ee0ab20a510906038d0619091d0893099505fc0b0705cb0a1102b9091300b9091504fe09170b11055903c008f40b1508110b050832084b089700310642051103d000530061006f05ef0aaa09ef09340a7f06cc05cd0850088809ec0ae609ee0ae808ad0aea08de094506de074e099500910af207b50af405cd085a0931085c013a04ba04d508ee05570863024005db06f80a0b076607c806860b1903de0b1b02030a1305f00a9606920a170aec0a190ab50b460a9e0b4901e00358092904fb00ea0aac00e601cd044607190206013d0a30074308d80035003400310a9809ce08e0",
"0459034b0b6b0b6808e60af3009305ed0950096c05f009ef0309030d006209ad0959046f0461011c0acc088e07980b5509b9021d0ad006b3090c00910ad4092302ab06b30a5d0b4c00ea007008d200650a320b3509e306c809fb0b38073f093907410ae407440ae706d60a7508ae0b420a7a0b4508c4009308b505cb07cd0b4c0a84085d0a8605d602e70b5304130b55096305dd0b030868099506fd0b5c05b10b2d07e6076f0b61096e07070b6409f508b103ac0b2d090c06e10a1e08b60bd008ca030d00370a4f09cb07960a5205940a5404c50bda07f306e10895084c0878084e03d00b1d025d0b360b85093705230baf07ba085208aa05bc0a7400ff0a76",
"06da0aeb0bd70aed0947099507500b480adf07cd094f02c309510bc2013d054809560958098b0a6305510ac8082105550bc405d80bc601e80bc806810bca09660c0509680b370ae006ce09e908a706d20ae500f3065a08d80033003100340b7d06370acf0c040bba07500bdd0bbd0b6c089c0afd06f109ef0957078905aa0a660c16088c029f0033003600360c2f084408f40ad007e007a00bce073d07a50a81060804f803e608d200630b8e07b00736051a011f0a50010500930c460b970ab4055f0c4e090c075009bd0bac0c2d0ac209da0ac5092f06c509dd064a03d80b940196003702d007740c300c4804c504850c62026b0c4c04b30bdf03b70b300b32",
"05a901c0046b007603830a9400350b89068e0ba906140634021e01070c730c4708910ad00bea0813075003950bac0b820a8102df079109e1046f0b7403d50b7603e80b7900370c2e0c8e0c5e0c3103910c970c7803b1094b08e803580b0b020a0b0e072303a709050b23091b0b14058008f70750035704e304b308fc0be00ada09010be3069203a3088e0a520b24090804c5090b07f307500258072d0a5a01240c970a5d0c9906a600200c9d09140c9f0b780baa0a6a0b490c23083b0ae2093a0b3b0c2807bd0b3f0bb50b4108750a9a0c3204e001e00bbc04020cad04060b4d06c005d30c0d0cb101270c19067e0b02084607670cea0a0f0b1a0a9308ba0825",
"0a150bd50c5d07ef0bd8055f0a560cea0c350b5d0358005800d10cf309cc088f0ace0c750b6708c40cea0bed089702000b2e01b503b9017c06c40b0c06c6064e09e50cdb0bf60b3a0bb10853074604a40ae909420a7805c20d040a7b0d1301260c070a9105cc04040bbf05d008d00cf20aff0b540c1b0cf709d00d2e0c210af30b090bd1086f0a1401de0a160d0208c004aa0a9b0b090ce901260d0806890bf6004b0987060a017c033701d809b20b3c020d0ac604410d1a018800360390012300350828002e00390c1a018c0ca20452033f09720b800b160d3d0b8406ca009b017a071d078001aa01ac0a45081f0d1a0c6a0d1d0a340d0f0b7e0d11045a0cf9",
"01260b9e089607a30a3a0bf000a706bd0d560c28006209dc00ae046f0c390a61044d03310d1f08a20d310d220bf80a700bb20b3e0bb40bfe0bb60ce60d480ce8041c02420ceb05b107cd0af607d101c906ec0afa00610afc09da067a0c1807600d64055a0d3b0a0c05820da10cfb03de04850d410c8708710bd407ec0bd60a790d2c02ab0c770da002b00d4d002200e700af002d01ad0a40006100670a2a040407cf07b104f50d9009f108dd03160037021101090c2e00390dd70559003602d00032039005340d6a016005100ce908e50c7a022b0db804040b6007050c6f09cd0c74053408460dc202720da10a59005d009801ab06240074073b0bee03920098",
"023501ad00a70a470a6104460b70017a003701b20cce0165039a0e000bf10ba608060cfe05a603080870006405a50b330c8102b20dfd08dd00ac0e0d0734055401d809b008ce088b0e190b2b011f0e1d09380cde0bb00c270d9807390e0a0af40e270bf70e290803049100f20ccc0ad50dc10e1c017b03d00ac3040c0c6908d509df060d04f704930e2e03ad0dff0e3a00a708fe09300adb0e2407a30b2c0e390e01008f0c7e0e1700ef0e090276"
].join(""),16242));
try {
  const result=await rebuildSenaHiHi(figma,senaHiHiConfig,[],{onlyWire:true});
  if(typeof print==='function')print('SenaHiHi đã nối xong',result);
} catch(error) {
  const detail=senaHiHiErrorText(error);
  figma.notify(detail,{error:true,timeout:20000});
  throw Error(detail);
}
// So Cho v3.2 | end of links
