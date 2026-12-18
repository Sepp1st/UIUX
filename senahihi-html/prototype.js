/* SenaHiHi local interaction prototype. No authentication, message transport or server sync. */
(() => {
  'use strict';
  const KEY = 'senahihi-prototype-v1';
  const app = document.getElementById('app');
  const manifest = JSON.parse(document.getElementById('screen-manifest').textContent);
  const money = n => new Intl.NumberFormat('vi-VN').format(n) + ' ₫';
  const number = n => new Intl.NumberFormat('vi-VN').format(n);
  const escapeHTML = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => globalThis.crypto?.randomUUID?.() || 'entry-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  const time = () => new Intl.DateTimeFormat('vi-VN', {hour:'2-digit', minute:'2-digit', timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
  const parseVND = text => {
    const value = String(text).trim();
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(value)) return null;
    const result = Number(value.replace(/\./g,''));
    return Number.isSafeInteger(result) && result <= 999999999999 ? result : null;
  };
  const dayKey=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
  const ledgerDay=()=>state.scenario==='summary'?'2026-11-30':dayKey();
  const account = () => state.customers.find(c => c.id === state.customerId);
  const balance = id => {
    const customer = state.customers.find(c => c.id === id);
    if (!customer) return 0;
    return customer.opening + state.events.filter(e => e.customerId === id && !e.excluded).reduce((sum,e) => sum + (e.kind === 'payment' ? -e.amount : e.amount),0);
  };
  const operators = {thao:{name:'Chị Thảo',role:'Chủ sạp',pin:'2468',id:'thao'},hieu:{name:'Hiếu',role:'Phụ bán',pin:'1234',id:'hieu'},bay:{name:'Chú Bảy',role:'Chủ sạp',pin:'2468',id:'bay'},hau:{name:'Hậu',role:'Phụ bán',pin:'1234',id:'hau'}};
  let screen = 'w01', revealed = false, selectedOperator = 'hieu', editingAmount = false, toastTimer;
  let importedBackup = null, contextStack = [], busy = false;

  function fresh(scenario='debt') {
    const customers = [
      {id:'tu',name:'Bà Tư',note:'Giỏ đỏ · Cả nhà mua chung',initials:'Tư',opening:200000,color:'sand',due:true},
      {id:'tu12',name:'Bà Tư',note:'Bán ở sạp 12',initials:'Tư',opening:0,color:'blue'},
      {id:'hai',name:'Chị Hai',note:'Áo xanh · Lấy hàng buổi sáng',initials:'Hai',opening:150000,color:''},
      {id:'mai',name:'Cô Mai',note:'Giỏ tre · Quán bún đầu chợ',initials:'Mai',opening:0,color:'rose'}
    ];
    const data = {version:1,scenario,stallId:'thao-stall',stall:'Sạp chị Thảo',operatorId:'thao',customerId:'tu',customers,events:[],draft:null,online:false,reminder:{message:'',outcome:'draft'},proposal:null,conflict:'none',privacy:{list:true,exit:true,notifications:true},backup:null};
    const seed = (kind,amount,actor,at) => data.events.push({id:uid(),stallId:data.stallId,customerId:'tu',kind,amount,actor,at,status:'acknowledged'});
    if (['payment','reminder'].includes(scenario)) {
      seed('debt',100000,'Chị Thảo','06:12');
      data.events.at(-1).details={goods:'Cà chua · 2 sọt',sale:180000,paidNow:80000};
    }
    if (scenario === 'payment') {data.operatorId='hieu';data.online=true;}
    if (scenario === 'reminder') {seed('payment',50000,'Hiếu','06:14');data.online=true;}
    if (scenario === 'correction') {
      data.operatorId='hieu';data.customerId='hai';data.online=true;
      data.customers.find(c=>c.id==='hai').opening=0;
      data.events.push({id:'demo-correction-hai',stallId:data.stallId,customerId:'hai',kind:'debt',amount:150000,actor:'Hiếu',actorId:'hieu',at:'06:10',status:'acknowledged'});
      data.correctionTarget='demo-correction-hai';
    }
    if (scenario === 'seafood') {
      data.stallId='bay-stall';data.stall='Sạp hải sản Bảy';data.operatorId='bay';data.customerId='hung';
      data.customers=[{id:'hung',name:'Hùng rau',note:'Khách lấy cá buổi sáng',initials:'H',opening:200000,color:'',due:false}];
      data.events=[{id:uid(),stallId:data.stallId,customerId:'hung',kind:'debt',amount:100000,actor:'Chú Bảy',at:'06:20',status:'waiting'},{id:uid(),stallId:data.stallId,customerId:'hung',kind:'payment',amount:50000,actor:'Chú Bảy',at:'06:23',status:'waiting'}];
      data.proposal=null;
      data.conflict='pending';
    }
    if (scenario === 'summary') {
      data.online=true;
      data.customers.forEach(c=>c.opening=c.id==='tu'?100000:0);
      data.proposal=null;
      for(const [at,id,goods] of [['06:20','tu','Cà chua · 2 sọt'],['07:10','mai','Rau cải · 4 bó']]){
        seed('debt',150000,'Chị Thảo',at);
        Object.assign(data.events.at(-1),{customerId:id,details:{sale:200000,paidNow:50000,goods}});
      }
      seed('payment',80000,'Hiếu','08:15');
    }
    data.events.forEach(e=>e.day=scenario==='summary'?'2026-11-30':dayKey());
    return data;
  }

  let state;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    state = saved?.version === 1 && Array.isArray(saved.customers) && Array.isArray(saved.events) && saved.customers.length ? saved : fresh();
  } catch {state = fresh();}
  function dateEntries(){
    const undated=state.events.filter(e=>!e.day);
    for(const entry of undated)entry.day=ledgerDay();
    if(undated.length)persist();
  }
  dateEntries();
  function persist(throwOnError=false) {
    try { localStorage.setItem(KEY,JSON.stringify(state)); return true; }
    catch (error) {if (throwOnError) throw error; return false;}
  }
  function op() {return operators[state.operatorId] || operators.thao;}
  function uncertainBalance(){return ['pending','decision-pending'].includes(state.conflict)||(state.proposal?.status==='pending'&&state.proposal.customerId===state.customerId)||state.dispute?.customerId===state.customerId;}
  function text(selector,value) {app.querySelectorAll(selector).forEach(el => {el.textContent=value;});}
  function toast(message) {
    clearTimeout(toastTimer);app.querySelector('.toast')?.remove();
    const el=document.createElement('div');el.className='toast';el.setAttribute('role','status');el.textContent=message;
    const footer=app.querySelector('.screen-actions');
    if(footer)el.style.bottom=(footer.offsetHeight+10)+'px';
    app.querySelector('.phone').append(el);toastTimer=setTimeout(()=>el.remove(),4800);
  }
  function owner() {
    if (op().role==='Chủ sạp') return true;
    toast('Mục này chỉ dành cho chủ sạp.');return false;
  }
  function dialog(title,description,options,extra='') {
    app.querySelector('.dialog-backdrop')?.remove();
    const lastFocus=document.activeElement;
    const overlay=document.createElement('div');overlay.className='dialog-backdrop';
    overlay.innerHTML='<section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><h2 id="dialog-title">'+escapeHTML(title)+'</h2>'+(description?'<p>'+escapeHTML(description)+'</p>':'')+extra+options.map((option,i)=>'<button type="button" class="btn btn--'+(option.style||'secondary')+' full" data-dialog-option="'+i+'">'+escapeHTML(option.label)+'</button>').join('')+'</section>';
    function close(){overlay.remove();lastFocus?.focus?.();}
    overlay.addEventListener('click',event=>{
      const target=event.target.closest('[data-dialog-option]');
      if(!target)return;
      const option=options[Number(target.dataset.dialogOption)];
      const value=overlay.querySelector('textarea,input')?.value || '';
      if(option.required && !value.trim()){overlay.querySelector('textarea,input').focus();return;}
      close();option.action?.(value);
    });
    overlay.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();close();}
      if(event.key==='Tab'){
        const nodes=[...overlay.querySelectorAll('button,input,textarea')];
        const first=nodes[0],last=nodes.at(-1);
        if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
        if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
      }
    });
    app.querySelector('.phone').append(overlay);overlay.querySelector('textarea,input,button')?.focus();
  }
  function hideMoney(){revealed=false;}
  const changeLabel = n=>n===0?'Không đổi':(n<0?'Giảm ':'Tăng ')+money(Math.abs(n));
  const kindLabel = e=>e.kind==='payment'?'Khách trả nợ':e.kind==='adjustment'?(e.amount<0?'Sửa giảm nợ':'Sửa tăng nợ'):'Mua nợ';
  function dayTotals(){
    const events=state.events.filter(e=>!e.excluded&&e.day===ledgerDay());
    const debts=events.filter(e=>e.kind==='debt');
    const sum=items=>items.reduce((n,e)=>n+e.amount,0);
    const opening=state.customers.reduce((n,c)=>n+c.opening,0)+state.events
      .filter(e=>!e.excluded&&e.day!==ledgerDay()).reduce((n,e)=>n+(e.kind==='payment'?-e.amount:e.amount),0);
    const credit=sum(debts), payments=sum(events.filter(e=>e.kind==='payment'));
    const adjustment=sum(events.filter(e=>e.kind==='adjustment'));
    const complete=debts.every(e=>e.details&&Number.isSafeInteger(e.details.paidNow)&&e.details.paidNow>=0&&e.details.sale-e.details.paidNow===e.amount);
    const cash=complete?debts.reduce((n,e)=>n+e.details.paidNow,0):null;
    return {events,opening,credit,payments,adjustment,cash,complete,balance:opening+credit-payments+adjustment};
  }
  // Old backups and quick entries may have no item description.
  function goodsOf(entry){
    const goods=entry.kind==='debt' && entry.details?.goods;
    return typeof goods==='string' ? goods.trim() : '';
  }
  function saleDetails(entry,showPrices=true){
    if(entry.kind!=='debt'||!entry.details)return '';
    const goods=goodsOf(entry);
    const {sale,paidNow}=entry.details;
    const item=goods?'<div class="sale-goods">'+escapeHTML(goods)+'</div>':'';
    const prices=showPrices && Number.isSafeInteger(sale) && Number.isSafeInteger(paidNow)
      ? '<div class="sale-prices"><span>Tiền hàng '+money(sale)+'</span><span>Trả ngay '+money(paidNow)+'</span></div>' : '';
    return item+prices;
  }
  function renderDay(){
    const d=dayTotals(),amount=(n,sign='')=>n===null?'Chưa đủ số liệu':(n?sign:'')+money(Math.abs(n));
    text('[data-day]',state.scenario==='summary'?'30/11/2026 · Ngày bán mẫu':new Date().toLocaleDateString('vi-VN'));
    const totals={balance:money(d.balance),opening:money(d.opening),newDebt:amount(d.credit,'+'),repaid:amount(d.payments,'−'),
      adjustment:amount(d.adjustment,d.adjustment<0?'−':'+'),sales:amount(d.complete?d.cash+d.credit:null),
      cash:d.complete?money(d.cash):'Chưa rõ',credit:money(d.credit),received:amount(d.complete?d.cash+d.payments:null),payments:money(d.payments)};
    for(const [key,value] of Object.entries(totals))text('[data-total="'+key+'"]',value);
    app.querySelectorAll('[data-adjust-label],[data-total=adjustment]').forEach(n=>n.hidden=!d.adjustment);
    app.querySelector('.day-warning').hidden=d.complete;
    const preview=app.querySelector('[data-day-goods]');
    const lastSale=d.events.filter(e=>e.kind==='debt').at(-1);
    const goods=lastSale && goodsOf(lastSale);
    preview.textContent=goods?'Đơn gần nhất · '+goods:'';
    preview.hidden=!goods;
    app.querySelectorAll('.day-head strong').forEach(n=>n.classList.toggle('incomplete',!d.complete));
  }
  function showDayEntries(){
    const {events}=dayTotals();
    const items=events.map(e=>{
      const c=state.customers.find(c=>c.id===e.customerId);
      const detail=e.kind==='debt' && !e.details
        ? '<div class="small muted">Chưa ghi tiền hàng và tiền trả ngay</div>' : saleDetails(e);
      return '<div class="day-entry"><strong>'+escapeHTML(e.at+' · '+c.name+' · '+c.note)+'</strong><div>'+kindLabel(e)+' '+money(Math.abs(e.amount))+'</div>'+detail+'</div>';
    }).join('');
    dialog('Các khoản trong ngày',events.length?'':'Hôm nay chưa ghi khoản nào.',[{label:'Đóng',style:'primary'}],'<div class="day-entries">'+items+'</div>');
  }
  function updateNetwork(){
    const waiting=state.events.filter(e=>e.status==='waiting').length;
    const line=app.querySelector('.sync-line');
    if(line){
      const ok=state.online && !waiting && state.conflict!=='decision-pending';
      line.classList.toggle('synced',ok);
      const source=document.getElementById(ok?'template-w16':'template-w01').content.querySelector('.sync-line svg');
      line.querySelector('svg').replaceWith(source.cloneNode(true));
      if(state.online&&!ok)line.querySelector('svg').replaceWith(document.getElementById('template-w12').content.querySelector('.sync-hero svg').cloneNode(true));
    }
    text('[data-queue-network]',state.online?'Có mạng':'Không có mạng');
    app.querySelector('[data-queue-network]')?.classList.toggle('amber',!state.online);
    const pending=waiting?waiting+' khoản chưa gửi':state.conflict==='decision-pending'?'Chưa gửi kết quả kiểm tra':'';
    text('[data-sync-label]',state.online?(pending||'Sổ đã cập nhật'):(pending?'Mất mạng · '+pending:'Không có mạng'));
    const toggle=document.getElementById('toggle-network');if(toggle)toggle.textContent=state.online?'Có mạng':'Ngoại tuyến';
  }
  function ensureDraft(kind) {
    if(state.draft?.kind===kind && state.draft.customerId===state.customerId && state.draft.actorId===state.operatorId)return;
    state.draft={id:uid(),kind,customerId:state.customerId,actorId:state.operatorId,raw:kind==='payment'?'50.000':'100.000',details:null};persist();
  }
  function show(code, options={}) {
    const template=document.getElementById('template-'+code);
    if(!template)return;
    if(['w10','w14','w15','w17','w18','w22','w13'].includes(code) && op().role!=='Chủ sạp') {toast('Mục này chỉ dành cho chủ sạp.');return;}
    if(['w14','w15','w22'].includes(code)&&balance(state.customerId)<=0){toast('Khách này không còn nợ.');return;}
    if(['w14','w22'].includes(code) && state.conflict==='pending'){toast('Kiểm tra hai khoản nghi trùng trước khi nhắc.');return;}
    if(!options.replace && code!==screen)contextStack.push(screen);
    screen=code;revealed=false;editingAmount=false;busy=false;
    app.replaceChildren(template.content.cloneNode(true));
    text('[data-stall]',state.stall);text('[data-context-actor]',op().name);text('[data-context-role]',op().role);
    text('[data-operator-name]',op().name);text('[data-operator-role]',op().role);text('[data-operator-initials]',op().name==='Hiếu'?'H':op().name==='Chú Bảy'?'B':'Th');
    const info=manifest.find(s=>s.code===code);document.getElementById('current-frame').textContent=code.toUpperCase()+' · '+info.title;
    if(location.hash!=='#'+code)history.replaceState(null,'','#'+code);
    updateNetwork();
    if(['w02','w03','w04','w05','w07','w08','w14','w15','w22'].includes(code)) updateCustomer();
    if(code==='w01')renderCustomers();
    if(code==='w16')renderDay();
    if(code==='w21'){
      for(const field of ['alias','customerNote'])app.querySelector('[name='+field+']').value='';
      checkName();
    }
    if(code==='w02'){revealed=!state.privacy.exit&&!options.hide;renderHistory(false);}
    if(['w03','w07'].includes(code)) {
      ensureDraft(code==='w03'?'debt':'payment');
      app.querySelector('[name=amount]').value=state.draft.raw;updateAmount();
    }
    if(code==='w04') {
      ensureDraft('debt');const d=state.draft.details;
      app.querySelector('[name=sale]').value=number(d?.sale ?? parseVND(state.draft.raw) ?? 0);
      app.querySelector('[name=paidNow]').value=number(d?.paidNow ?? 0);
      app.querySelector('[name=goods]').value=d?.goods ?? '';
      updateSale();
    }
    if(code==='w05' && !state.lastReceipt)app.querySelector('[data-receipt-details]').replaceChildren();
    if(code==='w05' && state.lastReceipt){
      const r=state.lastReceipt;
      app.querySelector('[data-receipt-details]').innerHTML=saleDetails(r);
      text('[data-receipt-type]',kindLabel(r));
      text('[data-receipt-label]',r.kind==='debt'?'Nợ lần này':'Đã nhận');
      text('[data-receipt-amount]',money(r.amount));
      text('[data-receipt-balance]',money(r.balance));text('[data-receipt-actor]',r.actor+' · '+r.at);
    }
    if(code==='w06' && state.draft){
      updateCustomer();text('[data-failed-actor]',op().name);const row=app.querySelector('.receipt .data-row');
      row.firstElementChild.textContent=state.draft.kind==='payment'?'Tiền khách trả':'Khoản ghi nợ';
      row.lastElementChild.textContent=money(parseVND(state.draft.raw)||0);
    }
    if(code==='w08') {text('[data-review-balance]',money(balance(state.customerId)));renderHistory(true);}
    if(code==='w09')renderCorrection();
    if(code==='w10' && state.proposal) {
      updateCustomer(state.proposal.customerId);
      text('[data-proposal-amount]',money(state.proposal.amount));text('[data-proposal-difference]',changeLabel(correctionDelta(state.proposal.old,state.proposal.amount,state.proposal.kind)));text('[data-proposal-reason]',state.proposal.reason);
      text('.comparison > div:first-child strong',money(state.proposal.old));
      const requester=app.querySelector('.row.top16 .small.strong');
      if(requester)requester.textContent=state.proposal.proposer+' đề nghị sửa';
      text('.row.top16 .micro',state.proposal.requestedAt||'');
      if(state.proposal.status!=='pending'){
        app.querySelector('[data-action=approve-correction]').disabled=true;
        app.querySelector('[data-action=reject-correction]').disabled=true;
        text('.screen-body > .top16 .tag',state.proposal.status==='approved'?'Đã duyệt':'Đã từ chối');}
    }
    if(code==='w10' && !state.proposal){
      app.querySelector('.screen-body').innerHTML='<p class="body-copy muted">Không có đề nghị sửa nào đang chờ.</p>';
      for(const name of ['approve-correction','reject-correction'])app.querySelector('[data-action="'+name+'"]').disabled=true;
    }
    if(code==='w11') {
      selectedOperator=['hieu','hau'].includes(state.operatorId)?(state.stallId==='bay-stall'?'bay':'thao'):(state.stallId==='bay-stall'?'hau':'hieu');
      if(state.stallId==='bay-stall'){
        const ownerChoice=app.querySelector('[data-action="select-operator:thao"]');ownerChoice.dataset.action='select-operator:bay';ownerChoice.querySelector('.strong').textContent='Chú Bảy';
        const helperChoice=app.querySelector('[data-action="select-operator:hieu"]');helperChoice.dataset.action='select-operator:hau';helperChoice.querySelector('.strong').textContent='Hậu';
      }
      text('[data-current-operator]',op().name+' · '+op().role);updateOperatorChoice();
      if(state.draft)app.querySelector('[data-handover-draft]').hidden=false;
    }
    if(code==='w12')renderQueue();
    if(code==='w13') {text('[data-customer-name]',state.stallId==='bay-stall'?'Hùng rau':'Bà Tư');text('[data-customer-note]',state.stallId==='bay-stall'?'Khách lấy cá buổi sáng':'Giỏ đỏ · Cả nhà mua chung');text('[data-conflict-actor="0"]',state.stallId==='bay-stall'?'Chú Bảy':'Chị Thảo');text('[data-conflict-actor="1"]',state.stallId==='bay-stall'?'Hậu':'Hiếu');}
    if(['w14','w15','w22'].includes(code))updateReminder();
    if(code==='w17')updateBackup();
    if(code==='w18') {
      text('[data-backup-stall]',state.stall);
      app.querySelector('[data-restore-checks]').hidden=!importedBackup;
      text('[data-backup-file]',importedBackup?.filename||'Chọn tệp sao lưu của sạp này');
      text('.backup-card .time',importedBackup?new Date(importedBackup.at).toLocaleString('vi-VN'):'Chưa chọn bản sao');
      text('[for=FIELD_backupFile]',importedBackup?'Chọn bản sao khác':'Chọn bản sao');
      app.querySelector('[data-action=restore-backup]').disabled=!importedBackup;
    }
    if(code==='w19'){
      const waiting=state.events.filter(e=>e.status==='waiting').length;
      const syncTag=app.querySelector('[data-action="go:w12"] .tag');if(syncTag){syncTag.textContent=waiting?waiting+' chưa gửi':'Đã gửi hết';syncTag.classList.toggle('amber',waiting>0);syncTag.classList.toggle('gray',waiting===0);}
      const reviewTag=app.querySelector('[data-action="go:w10"] .tag');if(reviewTag){const pending=state.proposal?.status==='pending';reviewTag.textContent=pending?'1':'0';reviewTag.classList.toggle('amber',pending);reviewTag.classList.toggle('gray',!pending);}
    }
    if(code==='w19'){
      const review=app.querySelector('[data-action="go:w10"]');
      review.hidden=!state.proposal||state.proposal.status!=='pending'||op().role!=='Chủ sạp';
      if(op().role!=='Chủ sạp')for(const id of ['w14','w17'])app.querySelector('[data-action="go:'+id+'"]').hidden=true;
    }
    if(code==='w20')app.querySelectorAll('.switch').forEach(el=>{const key=el.dataset.action.split(':')[1];el.classList.toggle('on',state.privacy[key]);el.setAttribute('aria-checked',String(state.privacy[key]));});
    const heading=app.querySelector('.screen-heading h1');if(heading){heading.tabIndex=-1;if(options.focus)heading.focus({preventScroll:true});}
  }
  function updateCustomer(id=state.customerId){const c=state.customers.find(customer=>customer.id===id);if(!c)return;text('[data-customer-name]',c.name);text('[data-customer-note]',c.note);text('[data-customer-initials]',c.initials);}
  function correctionEntries(customerId){
    const customer=state.customers.find(c=>c.id===customerId);
    if(!customer)return [];
    const entries=state.events.filter(e=>e.customerId===customerId&&!e.excluded&&['debt','payment'].includes(e.kind));
    const targets=entries.map(e=>({id:e.id,kind:e.kind,amount:e.amount,label:kindLabel(e),actor:e.actor,at:e.at}));
    if(customer.opening>0)targets.unshift({id:'opening',kind:'debt',amount:customer.opening,label:'Nợ từ hôm trước',actor:'Số dư đầu kỳ',at:''});
    return targets.map(target=>{
      const latest=state.events.filter(e=>e.customerId===customerId&&e.kind==='adjustment'&&!e.excluded&&e.correctionTarget===target.id).at(-1);
      if(latest&&Number.isSafeInteger(latest.correctedAmount))target.amount=latest.correctedAmount;
      return target;
    });
  }
  function correctionDelta(old,amount,kind){return kind==='payment'?old-amount:amount-old;}
  function correctionEntry(customerId=state.customerId,targetId=state.correctionTarget){
    const entries=correctionEntries(customerId);
    return targetId?entries.find(e=>e.id===targetId):entries[0];
  }
  function chooseCorrection(){
    const targets=correctionEntries(state.customerId);
    if(!targets.length){toast('Khách này chưa có khoản nào để sửa.');return;}
    if(op().role==='Chủ sạp'){
      dialog('Đổi người ghi để đề nghị sửa','Người phụ bán gửi yêu cầu, chủ sạp kiểm tra và duyệt.',[
        {label:'Đổi người ghi',style:'primary',action:()=>show('w11')},{label:'Quay lại'}]);
      return;
    }
    if(state.proposal?.status==='pending'){toast('Còn một đề nghị chờ chủ sạp. Hãy xử lý trước khi gửi đề nghị mới.');return;}
    dialog('Chọn khoản cần sửa','Chọn đúng giao dịch của '+account().name+'.',[
      ...targets.map(target=>({label:target.label+' · '+money(target.amount)+(target.at?' · '+target.at:'')+' · '+target.actor,action:()=>{
        state.correctionTarget=target.id;persist();show('w09');
      }})),{label:'Quay lại'}]);
  }
  function renderCorrection(){
    updateCustomer();
    const target=correctionEntry()||correctionEntries(state.customerId)[0];
    const submit=app.querySelector('[data-action=propose-correction]');
    if(!target){
      app.querySelector('.screen-body').innerHTML='<p class="body-copy muted">Chưa có khoản ghi nào để sửa. Hãy mở sổ khách và chọn một khoản.</p>';
      submit.disabled=true;return;
    }
    state.correctionTarget=target.id;
    const box=app.querySelector('.audit-box');
    box.querySelector('.tag').textContent=target.label;
    box.children[1].textContent=money(target.amount);
    box.querySelector('.micro').textContent=[target.at,target.actor].filter(Boolean).join(' · ');
    const preset=target.id==='demo-correction-hai'&&target.amount===150000;
    app.querySelector('[name=corrected]').value=number(preset?100000:target.amount);
    app.querySelector('[name=reason]').value=preset?'Ghi thừa 50.000 đồng.':'';
    text('[data-correction-difference]',changeLabel(correctionDelta(target.amount,preset?100000:target.amount,target.kind)));
  }
  function checkName(){
    const name=app.querySelector('[name=alias]').value.trim().toLocaleLowerCase('vi');
    const matches=state.customers.filter(c=>c.name.toLocaleLowerCase('vi')===name);
    app.querySelector('[data-name-match]').hidden=!matches.length;
    text('[data-match-info]',matches.map(c=>c.note).join(' / '));
  }
  function renderCustomers(query='',filter='all'){
    const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
    let customers=state.customers.filter(c=>normalize(c.name+' '+c.note).includes(normalize(query)));
    if(filter==='due')customers=customers.filter(c=>c.due&&balance(c.id)>0);
    if(filter==='recent')customers=customers.filter(c=>state.events.some(e=>e.customerId===c.id));
    const list=app.querySelector('[data-customer-list]');if(!list)return;
    text('[data-empty-label]',query?'Không tìm thấy khách':filter==='due'?'Chưa có khách đến hẹn trả':'Chưa ghi khoản nào gần đây');
    list.innerHTML=customers.map(c=>`<button type="button" class="customer-row" data-action="customer:${escapeHTML(c.id)}"><span class="avatar ${c.color||''}">${escapeHTML(c.initials)}</span><span class="fill"><span class="customer-name">${escapeHTML(c.name)}</span><span class="customer-note" style="display:block">${escapeHTML(c.note)}</span></span><span class="muted" aria-hidden="true">${state.privacy.list?'›':money(balance(c.id))}</span></button>`).join('');
    app.querySelector('[data-search-empty]').hidden=customers.length>0;
    const count=app.querySelector('.filter-count');if(count)count.textContent=state.customers.length;
  }
  function renderHistory(privateView){
    const container=app.querySelector(privateView?'[data-review-history]':'[data-account-history]');if(!container)return;
    const c=account();let current=c.opening;
    if(!privateView){
      const heading=container.previousElementSibling;
      if(heading&&!heading.querySelector('[data-action=choose-correction]')){
        const button=document.createElement('button');
        button.type='button';button.className='text-link';button.dataset.action='choose-correction';button.textContent='Sửa khoản ghi';
        heading.append(button);
      }
    }
    const value=n=>privateView||revealed?money(n):'•••• ₫';
    container.innerHTML='<div class="data-row"><span>Nợ từ hôm trước</span><strong>'+value(current)+'</strong></div>';
    for(const e of state.events.filter(e=>e.customerId===c.id && !e.excluded)){
      current+=e.kind==='payment'?-e.amount:e.amount;
      const title=kindLabel(e),sign=e.kind==='payment'||e.amount<0?'−':'+';
      container.innerHTML+=`<div class="transaction"><span class="row-icon ${e.kind==='debt'?'amber':''}" aria-hidden="true">${sign}</span><div class="fill"><div class="between"><span class="type">${title}</span><span class="amount ${e.kind==='payment'?'positive':''}">${privateView||revealed?sign+money(Math.abs(e.amount)):'•••• ₫'}</span></div>${saleDetails(e,privateView||revealed)}<div class="sub">${escapeHTML(e.day!==ledgerDay()?e.day.split('-').reverse().join('/')+' · '+e.at:e.at)} · ${escapeHTML(e.actor)}</div><div class="balance-after">Còn nợ ${value(current)}</div>${e.status==='waiting'?'<span class="tag amber">Chưa gửi lên mạng</span>':''}</div></div>`;
    }
    if(!privateView){
      const reveal=app.querySelector('[data-action=reveal]');
      reveal.setAttribute('aria-pressed',String(revealed));reveal.setAttribute('aria-label',revealed?'Ẩn số tiền':'Hiện số tiền');
      text('[data-reveal-label]',revealed?'Ẩn':'Hiện');
      text('[data-balance-private]',revealed?number(balance(c.id)):'••••••');app.querySelector('.balance-card')?.classList.toggle('hidden-balance',!revealed);}
  }
  function error(name,message){const e=app.querySelector('[data-error="'+name+'"]');if(e){e.hidden=!message;e.textContent=message;e.id=e.id||name+'-error';e.setAttribute('role','alert');}const input=app.querySelector('[name="'+name+'"]');if(input){input.setAttribute('aria-invalid',message?'true':'false');if(e)input.setAttribute('aria-describedby',Array.from(new Set((input.getAttribute('aria-describedby')||'').split(' ').filter(Boolean).concat(e.id))).join(' '));if(message)input.focus();}}
  function updateAmount(){
    const field=app.querySelector('[name=amount]');if(!field)return;
    const amount=parseVND(field.value),before=balance(state.customerId);
    text('[data-balance-before]',money(before));const over=screen==='w07'&&amount!==null&&amount>before;
    text('[data-balance-after]',amount===null||over?'—':money(before+(screen==='w07'?-amount:amount)));
    if(over)error('amount','Khách chỉ còn nợ '+money(before)+'.');
    if(state.draft){state.draft.raw=field.value;persist();}
  }
  function updateSale(){const s=parseVND(app.querySelector('[name=sale]')?.value||''),p=parseVND(app.querySelector('[name=paidNow]')?.value||'');text('[data-sale-debt]',s===null||p===null||p>s?'—':money(s-p));}
  function setAmount(raw){const input=app.querySelector('[name=amount]');if(!input)return;input.value=raw;error('amount','');updateAmount();}
  function save(kind){
    if(busy)return;
    if(kind==='payment'&&uncertainBalance()){toast('Còn khoản cần kiểm tra. Hãy hỏi chủ sạp trước khi thu nợ.');return;}
    ensureDraft(kind);
    const input=app.querySelector('[name=amount]');if(input)state.draft.raw=input.value;
    const amount=parseVND(state.draft.raw);
    if(amount===null||amount<=0){error('amount','Nhập số tiền lớn hơn 0.');return;}
    if(kind==='payment'&&amount>balance(state.customerId)){error('amount','Số tiền này vượt khoản còn nợ. Kiểm tra lại với khách.');return;}
    const d=state.draft;
    if(d.customerId!==state.customerId||d.actorId!==state.operatorId){toast('Khách hoặc người ghi đã đổi. Kiểm tra lại khoản này.');return;}
    if(d.details&&(d.details.sale-d.details.paidNow!==amount||d.details.sale<=0||d.details.paidNow<0)){toast('Tiền hàng và khoản nợ chưa khớp.');return;}
    const button=app.querySelector('[data-action="save-'+kind+'"]');busy=true;if(button)button.disabled=true;
    const exists=state.events.some(e=>e.id===d.id);
    if(exists){state.draft=null;persist();show('w05');return;}
    const old=JSON.stringify(state);
    const event={id:d.id,stallId:state.stallId,customerId:state.customerId,kind,amount,actor:op().name,actorId:state.operatorId,at:time(),day:ledgerDay(),status:'waiting',details:d.details};
    state.events.push(event);state.lastReceipt={...event,balance:balance(state.customerId)};state.draft=null;
    try{persist(true);show('w05');}
    catch{state=JSON.parse(old);show('w06');}
    finally{busy=false;}
  }
  function renderQueue(){
    const queue=state.events.filter(e=>e.status==='waiting');text('[data-queue-count]',queue.length);
    text('[data-conflict-count]',state.conflict==='pending'?'1':'0');
    app.querySelector('[data-action=sync]').disabled=!queue.length&&state.conflict!=='decision-pending';
    app.querySelector('[data-action="go:w13"]').parentElement.hidden=state.conflict==='none';
    const list=app.querySelector('[data-queue-list]');
    list.innerHTML=queue.length?queue.map(e=>{const c=state.customers.find(c=>c.id===e.customerId),sign=e.kind==='payment'||e.amount<0?'−':'+';return `<div class="queue-item"><span class="row-icon ${e.kind==='debt'?'amber':''}">${sign}</span><div class="fill"><div class="customer-name">${escapeHTML(c?.name||'Khách')}</div><div class="customer-note">${kindLabel(e)} · ${escapeHTML(e.at)}</div></div><span class="small strong">${money(Math.abs(e.amount))}</span></div>`;}).join(''):'<p class="body-copy muted top16">Không có khoản chờ.</p>';
    if(state.conflict!=='pending') {
      const review=app.querySelector('[data-action="go:w13"]');review.querySelector('.fill').textContent=state.conflict==='none'?'Không có khoản cần kiểm tra':state.conflict==='acknowledged'?'Đã lưu kết quả kiểm tra':'Chưa gửi kết quả kiểm tra';
      review.querySelector('.customer-note')?.remove();
      review.disabled=true;
    }
  }
  function updateOperatorChoice(){app.querySelectorAll('.profile-choice').forEach(el=>el.classList.toggle('selected',el.dataset.action==='select-operator:'+selectedOperator));}
  function defaultMessage(){return account().name+' ơi, sổ bên sạp ghi mình còn nợ '+number(balance(state.customerId))+' đồng. Mình xem lại giúp nhé. Cảm ơn nhiều!';}
  function updateReminder(){
    const value=money(balance(state.customerId));
    const c=account();
    text('[data-reminder-recipient]',c.name+' · '+c.note.split(' · ')[0]);
    const key=c.id+'|'+balance(c.id);
    if(state.reminder.key!==key){state.reminder={key,message:defaultMessage(),outcome:'draft'};}
    app.querySelectorAll('.audit-box .data-row').forEach(row=>{
      if(row.firstElementChild.textContent==='Hẹn trả ngày'&&state.scenario!=='reminder')row.hidden=true;
    });
    app.querySelectorAll('.audit-box .data-row').forEach(row=>{if(row.firstElementChild?.textContent.includes('nợ')||row.firstElementChild?.textContent.includes('Số dư'))row.lastElementChild.textContent=value;});
    if(!state.reminder.message)state.reminder.message=defaultMessage();
    const draft=app.querySelector('[name=reminderDraft]');if(draft)draft.value=state.reminder.message;
    text('[data-message-preview]',state.reminder.message);state.reminder.reviewedBalance=balance(state.customerId);
  }
  function updateBackup(){
    if(!state.backup){text('.backup-card .time','Chưa có bản sao');app.querySelector('.backup-card .tag').hidden=true;text('[data-backup-place]','Bấm “Tạo bản sao” để tải sổ về máy.');}
    else{app.querySelector('.backup-card .tag').hidden=false;const date=new Date(state.backup.at);text('.backup-card .time',date.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}));text('[data-backup-place]',state.backup.filename);}
  }
  function exportBackup(){
    if(!owner())return;
    const snapshot=JSON.parse(JSON.stringify(state));snapshot.draft=null;
    const at=new Date().toISOString();const filename='SoCho_'+state.stallId+'_'+at.slice(0,10)+'.json';
    const payload={format:'senahihi-demo-backup',version:1,at,stallId:state.stallId,ledger:snapshot};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    state.backup={at,filename};persist();updateBackup();toast('Đã tạo tệp sao lưu.');
  }
  function selectBackup(file){
    if(!file)return;
    importedBackup=null;
    app.querySelector('[name=restoreConsent]').checked=false;
    app.querySelector('[data-restore-checks]').hidden=true;
    app.querySelector('[data-action=restore-backup]').disabled=true;
    text('[data-backup-file]','Chọn tệp sao lưu của sạp này');text('.backup-card .time','Chưa chọn bản sao');
    if(file.size>5000000){toast('Chọn tệp sao lưu dưới 5 MB.');return;}
    file.text().then(raw=>{
      try{
        const backup=JSON.parse(raw);
        if(backup.format!=='senahihi-demo-backup'||backup.version!==1||!backup.at||!backup.ledger)throw new Error('format');
        if(backup.stallId!==state.stallId)throw new Error('stall');
        const ledger=backup.ledger;
        if(!Array.isArray(ledger.customers)||!ledger.customers.length||!Array.isArray(ledger.events))throw new Error('format');
        const ids=new Set(ledger.customers.map(c=>c.id));
        if(ids.size!==ledger.customers.length||ledger.customers.some(c=>!c.id||typeof c.name!=='string'||typeof c.note!=='string'||typeof c.initials!=='string'||!Number.isSafeInteger(c.opening)||c.opening<0))throw new Error('format');
        if(new Set(ledger.events.map(e=>e.id)).size!==ledger.events.length||ledger.events.some(e=>!e.id||!ids.has(e.customerId)||e.stallId!==state.stallId||!['debt','payment','adjustment'].includes(e.kind)||!Number.isSafeInteger(e.amount)||typeof e.actor!=='string'||typeof e.at!=='string'))throw new Error('format');
        if(!ids.has(ledger.customerId)||ledger.stallId!==state.stallId)throw new Error('format');
        importedBackup={...backup,filename:file.name};
        app.querySelector('[data-restore-checks]').hidden=false;app.querySelector('[data-action=restore-backup]').disabled=false;
        text('[for=FIELD_backupFile]','Chọn bản sao khác');text('[data-backup-file]',file.name);text('.backup-card .time',new Date(backup.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}));
      }catch(error){importedBackup=null;toast(error.message==='stall'?'Bản sao thuộc sạp khác.':'Bản sao không hợp lệ. Chưa thay đổi dữ liệu.');}
    }).catch(()=>toast('Không đọc được tệp. Chọn lại bản sao.'));
  }
  function restore(){
    if(!owner())return;
    if(!importedBackup){toast('Chọn tệp sao lưu của sạp này.');return;}
    if(!app.querySelector('[name=restoreConsent]').checked){toast('Xác nhận đúng sạp và ngày sao lưu.');return;}
    dialog('Khôi phục bản sao này?','Sổ hiện tại sẽ được giữ một bản trước khi thay.',[
      {label:'Khôi phục',style:'primary',action:()=>{
        const previous=JSON.stringify(state);
        try{
          localStorage.setItem(KEY+'-before-restore',previous);
          const restored=JSON.parse(JSON.stringify(importedBackup.ledger));restored.operatorId=state.operatorId;restored.draft=null;restored.backup={at:importedBackup.at,filename:'Tệp vừa khôi phục'};
          localStorage.setItem(KEY,JSON.stringify(restored));const roundTrip=JSON.parse(localStorage.getItem(KEY));
          if(JSON.stringify(roundTrip.customers)!==JSON.stringify(restored.customers)||JSON.stringify(roundTrip.events)!==JSON.stringify(restored.events))throw new Error('verify');
          state=restored;dateEntries();persist();show('w17');toast('Đã khôi phục. Kiểm tra lại khách và lịch sử.');
        }catch{try{localStorage.setItem(KEY,previous);}catch{}state=JSON.parse(previous);toast('Khôi phục chưa xong. Thử lại.');}
      }},{label:'Hủy'}]);
  }
  function action(value,element){
    const [name,arg]=value.split(':');
    switch(name){
      case 'go': show(arg,{focus:true});break;
      case 'customer':state.customerId=arg;state.correctionTarget=null;persist();show('w02');break;
      case 'filter':app.querySelectorAll('.filter').forEach(el=>{const selected=el===element;el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',String(selected));});renderCustomers(app.querySelector('[name=search]').value,arg);break;
      case 'reveal':revealed=!revealed;text('[data-reveal-label]',revealed?'Ẩn':'Hiện');element.setAttribute('aria-pressed',String(revealed));element.setAttribute('aria-label',revealed?'Ẩn số tiền':'Hiện số tiền');renderHistory(false);break;
      case 'new-debt':ensureDraft('debt');show('w03');break;
      case 'new-payment':if(uncertainBalance()){toast('Còn khoản cần kiểm tra. Hãy hỏi chủ sạp trước khi thu nợ.');break;}if(balance(state.customerId)<=0){toast('Khách đã trả hết nợ.');break;}ensureDraft('payment');show('w07');break;
      case 'amount':editingAmount=false;setAmount(arg==='all'?number(balance(state.customerId)):arg);break;
      case 'key':{
        const input=app.querySelector('[name=amount]');let raw=input.value.replace(/\./g,'');
        if(arg==='delete')raw=raw.slice(0,-1);else{if(!editingAmount)raw='';raw=(raw+arg).replace(/^0+(?=\d)/,'');}editingAmount=true;
        if(raw.length<=12)setAmount(raw?number(Number(raw)):'');break;
      }
      case 'save-debt':save('debt');break;
      case 'save-payment':save('payment');break;
      case 'retry-save':save(state.draft?.kind||'debt');break;
      case 'keep-draft':persist();show('w01');toast('Chưa ghi vào sổ.');break;
      case 'discard-draft':dialog('Bỏ khoản chưa lưu?','Số tiền đang nhập sẽ bị xóa.',[{label:'Bỏ bản nháp',style:'primary',action:()=>{state.draft=null;persist();show('w02');}},{label:'Nhập tiếp'}]);break;
      case 'use-details':{
        const sale=parseVND(app.querySelector('[name=sale]').value),paidNow=parseVND(app.querySelector('[name=paidNow]').value);
        if(sale===null||sale<=0){error('sale','Tổng tiền hàng phải lớn hơn 0.');break;}
        if(paidNow===null||paidNow<0){error('paidNow','Nhập số tiền từ 0 trở lên, không có phần lẻ.');break;}
        if(paidNow>=sale){error('paidNow',paidNow>sale?'Tiền trả ngay cao hơn tiền hàng.':'Đã trả hết, không còn tiền để ghi nợ.');break;}
        state.draft.raw=number(sale-paidNow);
        state.draft.details={sale,paidNow,goods:app.querySelector('[name=goods]').value.trim()};persist();show('w03');toast('Đã thêm chi tiết.');break;
      }
      case 'finish':hideMoney();show('w01');break;
      case 'close-private':hideMoney();show('w02',{hide:true});break;
      case 'dispute':
        dialog('Khoản nào cần kiểm tra?','Chọn khoản cần sửa hoặc ghi điều chưa rõ cho chủ sạp.',[
          {label:'Chọn khoản cần sửa',style:'primary',action:chooseCorrection},
          {label:'Ghi chú cần kiểm tra',action:()=>dialog('Ghi chú cần kiểm tra','Số nợ vẫn giữ nguyên cho đến khi được xác nhận.',[{label:'Gửi chủ sạp',style:'primary',required:true,action:reason=>{state.dispute={customerId:state.customerId,reason,actor:op().name,at:time()};persist();toast('Đã gửi chủ sạp kiểm tra.');}},{label:'Quay lại'}],'<label for="dispute-reason">Cần kiểm tra gì?</label><textarea id="dispute-reason"></textarea>')},
          {label:'Quay lại'}]);
        break;
      case 'choose-correction':chooseCorrection();break;
      case 'propose-correction':{
        if(op().role==='Chủ sạp'){toast('Đổi sang người phụ bán để gửi đề nghị sửa.');break;}
        const target=correctionEntry();if(!target){toast('Hãy chọn một khoản cần sửa.');break;}
        if(state.proposal?.status==='pending'&&!(state.proposal.customerId===state.customerId&&(state.proposal.targetId||'opening')===target.id&&state.proposal.proposer===op().name)){
          toast('Còn một đề nghị sửa đang chờ chủ sạp.');break;
        }
        const amount=parseVND(app.querySelector('[name=corrected]').value),reason=app.querySelector('[name=reason]').value.trim();
        if(amount===null||amount<=0){error('corrected','Số tiền phải lớn hơn 0.');break;}
        if(amount===target.amount){error('corrected','Số tiền vẫn như cũ. Nhập số tiền cần sửa.');break;}
        if(balance(state.customerId)+correctionDelta(target.amount,amount,target.kind)<0){error('corrected','Số tiền sửa làm số nợ âm. Kiểm tra lại.');break;}
        if(!reason){error('reason','Nhập lý do sửa.');break;}
        state.proposal={amount,old:target.amount,customerId:state.customerId,kind:target.kind,targetId:target.id,reason,proposer:op().name,requestedAt:time(),status:'pending'};persist();show('w02');toast('Đã gửi đề nghị. Số nợ chưa đổi.');break;
      }
      case 'approve-correction':{
        if(!owner()||!state.proposal||state.proposal.status!=='pending')break;
        const p=state.proposal;if(p.proposer===op().name){toast('Bạn không thể tự duyệt khoản mình đề nghị.');break;}
        const target=correctionEntry(p.customerId,p.targetId||'opening'),delta=correctionDelta(p.old,p.amount,p.kind);
        if(!target||target.amount!==p.old||balance(p.customerId)+delta<0){toast('Khoản ghi đã thay đổi. Hãy kiểm tra lại trước khi duyệt.');break;}
        const snapshot=JSON.stringify(state);p.status='approved';p.reviewer=op().name;p.at=time();state.events.push({id:uid(),stallId:state.stallId,customerId:p.customerId,kind:'adjustment',amount:delta,actor:op().name,at:time(),day:ledgerDay(),status:'waiting',reason:p.reason,correctionTarget:target.id,correctedAmount:p.amount});
        if(!persist()){state=JSON.parse(snapshot);toast('Chưa lưu được. Khoản này vẫn chờ duyệt.');break;}
        show('w19');toast('Đã duyệt chỉnh sửa.');break;
      }
      case 'reject-correction':if(owner()&&state.proposal?.status==='pending')dialog('Lý do từ chối','Khoản ghi sẽ giữ nguyên.',[{label:'Từ chối',style:'primary',required:true,action:reason=>{state.proposal.status='rejected';state.proposal.rejectionReason=reason;state.proposal.reviewer=op().name;persist();show('w19');toast('Đã từ chối.');}},{label:'Quay lại'}],'<label for="rejection-reason">Lý do từ chối</label><textarea id="rejection-reason"></textarea>');break;
      case 'defer-correction':show('w19');toast('Vẫn đang chờ duyệt.');break;
      case 'select-operator':selectedOperator=arg;updateOperatorChoice();break;
      case 'switch-operator':{
        if(state.draft){dialog('Còn một khoản chưa lưu','Lưu hoặc bỏ bản nháp trước khi đổi người.',[{label:'Nhập tiếp',style:'primary',action:()=>show(state.draft.kind==='payment'?'w07':'w03')},{label:'Bỏ bản nháp',action:()=>{state.draft=null;persist();show('w11');}},{label:'Để sau'}]);break;}
        const pin=app.querySelector('[name=pin]').value;
        if(pin!==operators[selectedOperator].pin){error('pin','PIN chưa đúng. Thử lại.');break;}
        state.operatorId=selectedOperator;persist();show('w19');toast('Đã đổi sang '+op().name+' · '+op().role+'.');break;
      }
      case 'sync':
        if(!state.online){toast('Chưa có mạng. Thử lại sau.');break;}
        state.events.forEach(e=>e.status='acknowledged');if(state.conflict==='decision-pending')state.conflict='acknowledged';persist();show('w12');toast('Đã cập nhật sổ mẫu.');break;
      case 'keep-both':if(owner()&&state.conflict==='pending'){state.conflict='decision-pending';state.conflictDecision={choice:'both',actor:op().name,at:time()};state.events.push({id:'B-019-'+state.stallId,stallId:state.stallId,customerId:state.customerId,kind:'debt',amount:100000,actor:state.stallId==='bay-stall'?'Hậu':'Hiếu',at:'06:21',day:ledgerDay(),status:'waiting'});persist();show('w12');toast('Đã giữ cả hai khoản, chưa gửi lên mạng.');}break;
      case 'mark-duplicate':if(owner())dialog('Chỉ tính một lần mua?','Giữ khoản của chủ sạp. Không tính thêm khoản B-019 của người phụ bán.',[{label:'Đánh dấu trùng',style:'primary',required:true,action:reason=>{state.conflict='decision-pending';state.conflictDecision={choice:'duplicate-B-019',reason,actor:op().name,at:time()};persist();show('w12');toast('Đã đánh dấu trùng, chưa gửi lên mạng.');}},{label:'Quay lại so sánh'}],'<label for="duplicate-reason">Lý do</label><textarea id="duplicate-reason"></textarea>');break;
      case 'defer-conflict':show('w12');toast('Để chủ sạp kiểm tra sau.');break;
      case 'reminder-choice':{
        if(!owner())break;if(uncertainBalance()){toast('Kiểm tra lại số nợ trước khi nhắc.');break;}const choice=app.querySelector('[name=reminderChannel]:checked').value;
        if(choice==='message'){show(state.online?'w22':'w15');break;}
        state.reminder.outcome=choice==='person'?'in-person':'deferred';persist();show('w19');toast(choice==='person'?'Đã chọn nhắc khi gặp.':'Đã để nhắc sau.');break;
      }
      case 'dismiss-reminder':state.reminder.outcome='dismissed';persist();show('w19');toast('Đã bỏ lần nhắc này.');break;
      case 'keep-reminder-draft':state.reminder.message=app.querySelector('[name=reminderDraft]').value;state.reminder.outcome='draft';persist();show('w19');toast('Đã lưu nháp, chưa gửi.');break;
      case 'in-person-reminder':state.reminder.outcome='in-person';persist();show('w19');toast('Đã chọn nhắc khi gặp.');break;
      case 'edit-message':dialog('Sửa tin nhắn','',[{label:'Lưu nháp',style:'primary',required:true,action:message=>{state.reminder.message=message.trim();persist();show('w22');}},{label:'Hủy'}],'<label for="message-editor">Nội dung</label><textarea id="message-editor">'+escapeHTML(state.reminder.message||defaultMessage())+'</textarea>');break;
      case 'send-reminder':if(owner()){
        if(uncertainBalance()){toast('Chưa gửi. Cần kiểm tra lại số nợ.');break;}
        if(!state.online){show('w15');break;}
        if(balance(state.customerId)!==state.reminder.reviewedBalance){show('w14');toast('Số nợ đã đổi. Kiểm tra lại trước khi gửi.');break;}
        state.reminder.outcome='not-connected';persist();toast('Bản mẫu chỉ lưu tin nhắn, chưa gửi cho khách.');
      }break;
      case 'summary-entries':showDayEntries();break;
      case 'export-backup':exportBackup();break;
      case 'restore-backup':restore();break;
      case 'privacy':state.privacy[arg]=!state.privacy[arg];persist();element.classList.toggle('on',state.privacy[arg]);element.setAttribute('aria-checked',String(state.privacy[arg]));break;
      case 'create-customer':{
        const name=app.querySelector('[name=alias]').value.trim(),note=app.querySelector('[name=customerNote]').value.trim(),phone=app.querySelector('[name=phone]').value.trim();
        if(!name){error('alias','Nhập tên khách.');break;}if(!note){error('customerNote','Nhập ghi chú để phân biệt khách.');break;}
        if(state.customers.some(c=>c.name===name&&c.note===note)){error('alias','Đã có khách trùng tên và ghi chú. Kiểm tra lại.');break;}
        const snapshot=JSON.stringify(state),id=uid();state.customers.push({id,name,note,phone,opening:0,initials:name.split(' ').at(-1).slice(0,2),color:'sand'});state.customerId=id;
        if(!persist()){state=JSON.parse(snapshot);error('alias','Chưa lưu được. Thử lại.');break;}show('w02');toast('Đã thêm khách.');break;
      }
      case 'lock':lock();break;
    }
  }
  function lock(){
    hideMoney();if(screen==='w02')renderHistory(false);
    dialog('Sổ đã khóa','Nhập PIN của '+op().name+' để mở lại.',[{label:'Mở sổ',style:'primary',required:true,action:pin=>{if(pin!==op().pin){lock();toast('PIN chưa đúng.');}else show('w01');}}],'<label for="unlock-pin">Mã PIN</label><input id="unlock-pin" type="password" inputmode="numeric" maxlength="4">');
  }
  function chooseScenario(scenario){
    const start={debt:'w01',payment:'w07',correction:'w09',seafood:'w12',reminder:'w14',summary:'w16'};
    const proceed=()=>{state=fresh(scenario);importedBackup=null;contextStack=[];persist();show(start[scenario],{replace:true});};
    if(state.draft)dialog('Đổi tình huống?','Dữ liệu mẫu sẽ được đặt lại.',[{label:'Bắt đầu',style:'primary',action:proceed},{label:'Ở lại'}]);else proceed();
  }
  app.addEventListener('click',event=>{const el=event.target.closest('[data-action]');if(el&&!el.disabled)action(el.dataset.action,el);});
  app.addEventListener('input',event=>{
    const el=event.target;
    if(el.name==='alias')checkName();
    if(el.name==='search')renderCustomers(el.value,app.querySelector('.filter.selected').dataset.action.split(':')[1]);
    if(el.name==='amount'){editingAmount=true;error('amount','');updateAmount();}
    if(['sale','paidNow'].includes(el.name))updateSale();
    if(el.name==='corrected'){const value=parseVND(el.value),target=correctionEntry();text('[data-correction-difference]',value===null||!target?'—':changeLabel(correctionDelta(target.amount,value,target.kind)));}
    if(el.name==='reminderDraft'){state.reminder.message=el.value;persist();}
  });
  app.addEventListener('change',event=>{
    const el=event.target;
    if(el.name==='backupFile')selectBackup(el.files[0]);
    if(el.name==='reminderChannel')app.querySelectorAll('.radio-option').forEach(row=>row.classList.toggle('selected',row.contains(el)));
  });
  app.addEventListener('keydown',event=>{
    const row=event.target.closest('[role=button][data-action]');
    if(row&&['Enter',' '].includes(event.key)){event.preventDefault();action(row.dataset.action,row);}
  });
  document.querySelectorAll('[data-scenario]').forEach(button=>button.addEventListener('click',()=>chooseScenario(button.dataset.scenario)));
  document.getElementById('toggle-network')?.addEventListener('click',()=>{state.online=!state.online;persist();updateNetwork();toast(state.online?'Đã có mạng.':'Không có mạng.');});
  document.getElementById('reset-demo')?.addEventListener('click',()=>chooseScenario(state.scenario));
  window.addEventListener('hashchange',()=>{const target=location.hash.slice(1);if(manifest.some(s=>s.code===target))show(target,{replace:true});});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){hideMoney();if(screen==='w02')renderHistory(false);if(screen==='w08')show('w02',{replace:true,hide:true});}});
  const requested=location.hash.slice(1);show(manifest.some(s=>s.code===requested)?requested:'w01',{replace:true});
})();
