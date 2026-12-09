/* Native Figma navigation. Input/data processing remains in prototype.html. */
async function connectSenaHiHi(figma, config) {
  const page = figma.currentPage;
  const marker = 'senahihi-native-prototype-v1';
  const previous = page.findOne(n => n.type === 'SECTION' && n.getPluginData(marker) === 'ready');
  if (previous) {
    const start = previous.children.find(n => n.getPluginData('screen') === 'w01');
    if (start) {
      page.selection = [start];
      figma.viewport.scrollAndZoomIntoView([start]);
      figma.notify('Đã có bản Prototype. Chọn Present để mở W01.');
      return {sectionId:previous.id, reused:true};
    }
  }

  function phones(root) {
    const candidates = root.findAll(n => n.type === 'FRAME' && n.visible !== false &&
      Math.abs(n.width - 390) < 1 && Math.abs(n.height - 844) < 1 &&
      n.findAll(c => c.type === 'TEXT').length > 4);
    const ids = new Set(candidates.map(n => n.id));
    // An importer may have multiple wrappers of identical size. Keep the outermost.
    return candidates.filter(n => {
      let p = n.parent;
      while (p && p !== root) {
        if (ids.has(p.id)) return false;
        p = p.parent;
      }
      return true;
    });
  }

  const roots = [];
  for (const selected of page.selection) {
    let node = selected;
    while (node && node !== page) {
      if ('findAll' in node && !roots.includes(node)) roots.push(node);
      node = node.parent;
    }
  }
  // The latest successful import, including a restored copy after deletion.
  const importNodeId=config.importNodeId || '1:2306';
  const imported = typeof figma.getNodeByIdAsync === 'function'
    ? await figma.getNodeByIdAsync(importNodeId) : figma.getNodeById(importNodeId);
  if (imported && imported.parent === page && 'findAll' in imported && !roots.includes(imported)) roots.push(imported);
  for (const section of page.findAll(n => n.type === 'SECTION' && /SenaHiHi/i.test(n.name))) {
    if (!roots.includes(section) && !section.getPluginData(marker)) roots.push(section);
  }
  let source = null;
  let originals = [];
  for (const candidate of roots) {
    const found = phones(candidate);
    if (found.length === config.screens.length) {source = candidate; originals = found; break;}
  }
  if (!source) throw new Error('Chọn section SenaHiHi chứa đủ 22 màn rồi chạy lại. Chưa sửa layer nào.');
  originals.sort((a,b) => {
    const ay=a.absoluteTransform[1][2], by=b.absoluteTransform[1][2];
    return Math.abs(ay-by)>20 ? ay-by : a.absoluteTransform[0][2]-b.absoluteTransform[0][2];
  });
  for (let i=0; i<originals.length; i++) {
    const words=originals[i].findAll(n=>n.type==='TEXT').map(n=>n.characters).join(' ').replace(/\s+/g,' ');
    if (!words.includes(config.screens[i].title)) {
      throw new Error('Thứ tự màn không khớp tại '+config.screens[i].code.toUpperCase()+'. Chưa sửa layer nào.');
    }
  }
  const oldSelection = [...page.selection];
  const oldFlows = [...page.flowStartingPoints];
  let section;
  try {
    // Sections can contain independent presentation frames without wrapping them in a giant frame.
    const edge = Math.max(0,...page.children.map(n => n.x + n.width));
    section = figma.createSection();
    section.name = 'SenaHiHi · Prototype';
    section.x = edge + 160;
    section.y = source.y;
    section.resizeWithoutConstraints(1820, 5734);
    section.setPluginData(marker, 'building');
    const frames = {};
    for (let i=0; i<config.screens.length; i++) {
      const s=config.screens[i];
      const frame=figma.createFrame();
      section.appendChild(frame);
      frame.name=s.code.toUpperCase()+' · '+s.title;
      frame.resizeWithoutConstraints(390,844);
      frame.x=40+(i%4)*450;
      frame.y=40+Math.floor(i/4)*934;
      frame.clipsContent=true;
      frame.fills=[{type:'SOLID',color:{r:1,g:1,b:1}}];
      frame.setPluginData('screen',s.code);
      const artwork=originals[i].clone();
      frame.appendChild(artwork);
      artwork.x=0;
      artwork.y=0;
      artwork.constraints={horizontal:'MIN',vertical:'MIN'};
      frames[s.code]=frame;
    }
    let links=0;
    for (const s of config.screens) {
      for (const link of s.links) {
        const destination=frames[link.to];
        if (!destination) throw new Error('Không tìm thấy màn '+link.to);
        const hotspot=figma.createRectangle();
        frames[s.code].appendChild(hotspot);
        hotspot.name='→ '+link.to.toUpperCase()+' · '+link.label;
        hotspot.resizeWithoutConstraints(link.width,link.height);
        hotspot.x=link.x;
        hotspot.y=link.y;
        // A transparent fill is a clickable hotspot; the artwork stays editable underneath.
        hotspot.fills=[{type:'SOLID',color:{r:0,g:0,b:0},opacity:0}];
        await hotspot.setReactionsAsync([{
          trigger:{type:'ON_CLICK'},
          actions:[{type:'NODE',destinationId:destination.id,navigation:'NAVIGATE',transition:null,resetScrollPosition:true}]
        }]);
        links++;
      }
    }
    const starts=config.starts.map(flow=>({nodeId:frames[flow.code].id,name:'SenaHiHi · '+flow.name}));
    page.flowStartingPoints=[...starts,...oldFlows];
    section.setPluginData(marker,'ready');
    section.setPluginData('linkCount',String(links));
    page.selection=[frames.w01];
    figma.viewport.scrollAndZoomIntoView([frames.w01]);
    figma.notify('Đã tách 22 màn và nối '+links+' nút. Chọn Present để mở W01.',{timeout:10000});
    return {sectionId:section.id,frames:22,links,reused:false};
  } catch (error) {
    if (section && !section.removed) section.remove();
    page.flowStartingPoints=oldFlows;
    page.selection=oldSelection.filter(n=>!n.removed);
    throw error;
  }
}

if (typeof module !== 'undefined') module.exports = {connectSenaHiHi};
