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

const senaHiHiConfig={"importNodeId":"7:1840","screens":[{"code":"w01","title":"Khách hàng","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w01:0"},{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w01:1"},{"action":"go:w21","label":"Thêm khách mới","x":330,"y":137.59,"width":40,"height":40,"to":"w21","key":"w01:2"},{"action":"customer:tu","label":"TưBà TưGiỏ đỏ · Cả nhà mua chung","x":20,"y":347.59,"width":350,"height":76,"to":"w02","key":"w01:3"},{"action":"go:w21","label":"Thêm khách mới","x":20,"y":696,"width":350,"height":52,"to":"w21","key":"w01:4"},{"action":"go:w16","label":"Hôm nay","x":134,"y":776,"width":122,"height":53,"to":"w16","key":"w01:6"},{"action":"go:w19","label":"Thêm","x":256,"y":776,"width":122,"height":53,"to":"w19","key":"w01:7"}]},{"code":"w02","title":"Sổ khách","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w02:0"},{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w02:1"},{"action":"go:w01","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w01","key":"w02:2"},{"action":"new-debt","label":"Ghi thêm nợ","x":20,"y":455.78,"width":169,"height":58,"to":"w03","key":"w02:3"},{"action":"new-payment","label":"Khách trả nợ","x":201,"y":455.78,"width":169,"height":58,"to":"w07","key":"w02:4"},{"action":"go:w08","label":"Xem sổ cùng khách","x":20,"y":513.78,"width":350,"height":64,"to":"w08","key":"w02:5"},{"action":"go:w01","label":"Khách hàng","x":12,"y":776,"width":122,"height":53,"to":"w01","key":"w02:6"},{"action":"go:w16","label":"Hôm nay","x":134,"y":776,"width":122,"height":53,"to":"w16","key":"w02:7"},{"action":"go:w19","label":"Thêm","x":256,"y":776,"width":122,"height":53,"to":"w19","key":"w02:8"}]},{"code":"w03","title":"Ghi thêm nợ","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w03:0"},{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w03:1"},{"action":"go:w02","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w02","key":"w03:2"},{"action":"go:w04","label":"Chi tiết hàng bán","x":20,"y":485.69,"width":350,"height":44,"to":"w04","key":"w03:3"},{"action":"save-debt","label":"Lưu khoản nợ","x":20,"y":772,"width":350,"height":52,"to":"w05","key":"w03:4"}]},{"code":"w04","title":"Chi tiết hàng bán","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w04:0"},{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w04:1"},{"action":"go:w03","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w03","key":"w04:2"},{"action":"use-details","label":"Dùng số tiền này","x":20,"y":772,"width":350,"height":52,"to":"w03","key":"w04:3"}]},{"code":"w05","title":"Phiếu ghi sổ","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w05:0"},{"action":"go:w12","label":"Mất mạng · 1 khoản chưa gửi","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w05:1"},{"action":"finish","label":"Về danh sách khách","x":20,"y":716,"width":350,"height":52,"to":"w01","key":"w05:2"},{"action":"go:w02","label":"Xem sổ khách","x":20,"y":776,"width":350,"height":48,"to":"w02","key":"w05:3"}]},{"code":"w06","title":"Lỗi khi lưu","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w06:0"},{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w06:1"},{"action":"retry-save","label":"Lưu lại","x":20,"y":656,"width":350,"height":52,"to":"w05","key":"w06:2"},{"action":"keep-draft","label":"Để ghi tiếp sau","x":20,"y":716,"width":350,"height":52,"to":"w01","key":"w06:3"},{"action":"discard-draft","label":"Bỏ bản nháp","x":20,"y":776,"width":350,"height":48,"to":"w02","key":"w06:4"}]},{"code":"w07","title":"Khách trả nợ","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w07:0"},{"action":"go:w12","label":"Sổ đã cập nhật","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w07:1"},{"action":"go:w02","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w02","key":"w07:2"},{"action":"save-payment","label":"Ghi tiền khách trả","x":20,"y":772,"width":350,"height":52,"to":"w08","key":"w07:3"}]},{"code":"w08","title":"Xem sổ cùng khách","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w08:0"},{"action":"go:w12","label":"Sổ đã cập nhật","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w08:1"},{"action":"go:w02","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w02","key":"w08:2"},{"action":"close-private","label":"Đóng","x":20,"y":772,"width":350,"height":52,"to":"w02","key":"w08:3"}]},{"code":"w09","title":"Sửa khoản ghi","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w09:0"},{"action":"go:w12","label":"Sổ đã cập nhật","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w09:1"},{"action":"go:w02","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w02","key":"w09:2"},{"action":"propose-correction","label":"Gửi chủ sạp duyệt","x":20,"y":772,"width":350,"height":52,"to":"w19","key":"w09:3"}]},{"code":"w10","title":"Duyệt chỉnh sửa","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w10:0"},{"action":"go:w12","label":"Sổ đã cập nhật","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w10:1"},{"action":"go:w19","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w19","key":"w10:2"},{"action":"approve-correction","label":"Đồng ý sửa","x":20,"y":656,"width":350,"height":52,"to":"w19","key":"w10:3"},{"action":"reject-correction","label":"Từ chối","x":20,"y":716,"width":350,"height":52,"to":"w19","key":"w10:4"},{"action":"defer-correction","label":"Để sau","x":20,"y":776,"width":350,"height":48,"to":"w19","key":"w10:5"}]},{"code":"w11","title":"Đổi người ghi","links":[{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w11:1"},{"action":"go:w19","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w19","key":"w11:2"},{"action":"switch-operator","label":"Đổi người ghi","x":20,"y":772,"width":350,"height":52,"to":"w01","key":"w11:3"}]},{"code":"w12","title":"Cập nhật sổ","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w12:0"},{"action":"go:w19","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w19","key":"w12:2"},{"action":"go:w13","label":"Hai khoản có thể trùng","x":20,"y":543.09,"width":350,"height":64,"to":"w13","key":"w12:3"},{"action":"go:w01","label":"Khách hàng","x":12,"y":776,"width":122,"height":53,"to":"w01","key":"w12:4"},{"action":"go:w16","label":"Hôm nay","x":134,"y":776,"width":122,"height":53,"to":"w16","key":"w12:5"},{"action":"go:w19","label":"Thêm","x":256,"y":776,"width":122,"height":53,"to":"w19","key":"w12:6"}]},{"code":"w13","title":"Có ghi trùng không?","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w13:0"},{"action":"go:w12","label":"Mất mạng · 2 khoản chưa gửi","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w13:1"},{"action":"go:w12","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w12","key":"w13:2"},{"action":"keep-both","label":"Mua hai lần, giữ cả hai","x":20,"y":656,"width":350,"height":52,"to":"w12","key":"w13:3"},{"action":"mark-duplicate","label":"Mua một lần, bỏ khoản trùng","x":20,"y":716,"width":350,"height":52,"to":"w12","key":"w13:4"},{"action":"defer-conflict","label":"Để sau","x":20,"y":776,"width":350,"height":48,"to":"w12","key":"w13:5"}]},{"code":"w14","title":"Nhắc trả tiền","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w14:0"},{"action":"go:w12","label":"Sổ đã cập nhật","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w14:1"},{"action":"go:w19","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w19","key":"w14:2"},{"action":"reminder-choice","label":"Tiếp tục","x":20,"y":716,"width":350,"height":52,"to":"w22","key":"w14:3"},{"action":"dismiss-reminder","label":"Bỏ qua lần này","x":20,"y":776,"width":350,"height":48,"to":"w19","key":"w14:4"}]},{"code":"w15","title":"Tin nhắn chưa gửi","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w15:0"},{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w15:1"},{"action":"go:w14","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w14","key":"w15:2"},{"action":"keep-reminder-draft","label":"Lưu để gửi sau","x":20,"y":712,"width":350,"height":52,"to":"w19","key":"w15:3"},{"action":"in-person-reminder","label":"Nhắc khi gặp","x":20,"y":772,"width":350,"height":52,"to":"w19","key":"w15:4"}]},{"code":"w16","title":"Hôm nay","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w16:0"},{"action":"go:w12","label":"Sổ đã cập nhật","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w16:1"},{"action":"go:w01","label":"Khách hàng","x":12,"y":776,"width":122,"height":53,"to":"w01","key":"w16:2"},{"action":"go:w19","label":"Thêm","x":256,"y":776,"width":122,"height":53,"to":"w19","key":"w16:4"}]},{"code":"w17","title":"Sao lưu sổ","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w17:0"},{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w17:1"},{"action":"go:w19","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w19","key":"w17:2"},{"action":"go:w20","label":"Cài đặt riêng tư","x":20,"y":541.59,"width":350,"height":64,"to":"w20","key":"w17:3"},{"action":"go:w18","label":"Lấy lại sổ từ bản sao","x":20,"y":772,"width":350,"height":52,"to":"w18","key":"w17:4"}]},{"code":"w18","title":"Khôi phục sổ","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w18:0"},{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w18:1"},{"action":"go:w17","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w17","key":"w18:2"},{"action":"go:w17","label":"Hủy","x":20,"y":776,"width":350,"height":48,"to":"w17","key":"w18:3"}]},{"code":"w19","title":"Thêm","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w19:0"},{"action":"go:w12","label":"Mất mạng · 2 khoản chưa gửi","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w19:1"},{"action":"go:w11","label":"Đổi người ghi","x":20,"y":314.59,"width":350,"height":52,"to":"w11","key":"w19:2"},{"action":"go:w12","label":"Cập nhật sổ2 chưa gửi","x":20,"y":366.59,"width":350,"height":52,"to":"w12","key":"w19:3"},{"action":"go:w10","label":"Đề nghị sửa sổ1","x":20,"y":418.59,"width":350,"height":52,"to":"w10","key":"w19:4"},{"action":"go:w14","label":"Nhắc khách trả nợ","x":20,"y":470.59,"width":350,"height":52,"to":"w14","key":"w19:5"},{"action":"go:w17","label":"Sao lưu và lấy lại sổ","x":20,"y":522.59,"width":350,"height":52,"to":"w17","key":"w19:6"},{"action":"go:w20","label":"Quyền riêng tư","x":20,"y":574.59,"width":350,"height":52,"to":"w20","key":"w19:7"},{"action":"go:w01","label":"Khách hàng","x":12,"y":776,"width":122,"height":53,"to":"w01","key":"w19:8"},{"action":"go:w16","label":"Hôm nay","x":134,"y":776,"width":122,"height":53,"to":"w16","key":"w19:9"}]},{"code":"w20","title":"Quyền riêng tư","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w20:0"},{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w20:1"},{"action":"go:w19","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w19","key":"w20:2"},{"action":"go:w19","label":"Xong","x":20,"y":772,"width":350,"height":52,"to":"w19","key":"w20:3"}]},{"code":"w21","title":"Thêm khách","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w21:0"},{"action":"go:w12","label":"Không có mạng","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w21:1"},{"action":"go:w01","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w01","key":"w21:2"},{"action":"go:w01","label":"Kiểm tra trước khi thêm","x":63,"y":571.98,"width":174.61,"height":44,"to":"w01","key":"w21:3"},{"action":"create-customer","label":"Thêm khách","x":20,"y":772,"width":350,"height":52,"to":"w02","key":"w21:4"}]},{"code":"w22","title":"Xem trước tin nhắn","links":[{"action":"go:w11","label":"Đổi người ghi sổ","x":330,"y":42.39,"width":40,"height":40,"to":"w11","key":"w22:0"},{"action":"go:w12","label":"Sổ đã cập nhật","x":0,"y":92.8,"width":390,"height":30.8,"to":"w12","key":"w22:1"},{"action":"go:w14","label":"Quay lại","x":8,"y":137.59,"width":40,"height":40,"to":"w14","key":"w22:2"},{"action":"edit-message","label":"Sửa tin","x":309.77,"y":394.97,"width":60.23,"height":44,"to":"w15","key":"w22:3"},{"action":"go:w14","label":"Quay lại","x":20,"y":776,"width":350,"height":48,"to":"w14","key":"w22:4"}]}],"starts":[{"code":"w01","name":"Bắt đầu"},{"code":"w06","name":"Thử lại khi lỗi lưu"},{"code":"w09","name":"Sửa khoản ghi"},{"code":"w11","name":"Đổi người ghi"},{"code":"w12","name":"Đồng bộ"},{"code":"w14","name":"Nhắc trả tiền"},{"code":"w16","name":"Hôm nay"},{"code":"w17","name":"Sao lưu"}]};
await connectSenaHiHi(figma,senaHiHiConfig);
