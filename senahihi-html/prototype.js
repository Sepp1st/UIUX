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
      {id:'tu',name:'Bà Tư',note:'Giỏ đỏ · Tài khoản gia đình',initials:'Tư',opening:200000,color:'sand',due:true},
      {id:'tu12',name:'Bà Tư',note:'Sạp 12 · Khách khác',initials:'Tư',opening:0,color:'blue'},
      {id:'hai',name:'Chị Hai',note:'Áo xanh · Lấy hàng buổi sáng',initials:'Hai',opening:150000,color:''},
      {id:'mai',name:'Cô Mai',note:'Giỏ tre · Quán bún đầu chợ',initials:'Mai',opening:0,color:'rose'}
    ];
    const data = {version:1,scenario,stallId:'thao-stall',stall:'Sạp chị Thảo',operatorId:'thao',customerId:'tu',customers,events:[],draft:null,online:false,reminder:{message:'',outcome:'draft'},proposal:{amount:100000,old:150000,customerId:'hai',reason:'Nhập thừa 50.000 đồng khi ghi vội.',proposer:'Hiếu',status:'pending'},conflict:'none',privacy:{list:true,exit:true,notifications:true},backup:null};
    const seed = (kind,amount,actor,at) => data.events.push({id:uid(),stallId:data.stallId,customerId:'tu',kind,amount,actor,at,status:'acknowledged'});
    if (['payment','reminder'].includes(scenario)) seed('debt',100000,'Chị Thảo','06:12');
    if (scenario === 'payment') {data.operatorId='hieu';data.online=true;}
    if (scenario === 'reminder') {seed('payment',50000,'Hiếu','06:14');data.online=true;}
    if (scenario === 'correction') {data.operatorId='hieu';data.customerId='hai';data.online=true;}
    if (scenario === 'seafood') {
      data.stallId='bay-stall';data.stall='Sạp hải sản Bảy';data.operatorId='bay';data.customerId='hung';
      data.customers=[{id:'hung',name:'Hùng rau',note:'Khách lấy cá buổi sáng',initials:'H',opening:200000,color:'',due:false}];
      data.events=[{id:uid(),stallId:data.stallId,customerId:'hung',kind:'debt',amount:100000,actor:'Chú Bảy',at:'06:20',status:'waiting'},{id:uid(),stallId:data.stallId,customerId:'hung',kind:'payment',amount:50000,actor:'Chú Bảy',at:'06:23',status:'waiting'}];
      data.proposal=null;
      data.conflict='pending';
    }
    if (scenario === 'summary') data.online=true;
    return data;
  }

  let state;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    state = saved?.version === 1 && Array.isArray(saved.customers) && Array.isArray(saved.events) && saved.customers.length ? saved : fresh();
  } catch {state = fresh();}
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
  function updateNetwork(){
    const waiting=state.events.filter(e=>e.status==='waiting').length;
    const line=app.querySelector('.sync-line');
    if(line)line.classList.toggle('synced',state.online && !waiting);
    text('[data-sync-label]',state.online?(waiting?`${waiting} khoản chờ đồng bộ`:'Đã đồng bộ'):(waiting?`Không có mạng · ${waiting} khoản chờ`:'Không có mạng'));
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
    if(['w14','w22'].includes(code) && state.conflict==='pending'){toast('Kiểm tra khoản đang tranh chấp trước khi nhắc.');return;}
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
    if(code==='w02')renderHistory(false);
    if(['w03','w07'].includes(code)) {
      ensureDraft(code==='w03'?'debt':'payment');
      app.querySelector('[name=amount]').value=state.draft.raw;updateAmount();
    }
    if(code==='w04') {
      ensureDraft('debt');const d=state.draft.details;
      app.querySelector('[name=sale]').value=number(d?.sale ?? parseVND(state.draft.raw) ?? 0);
      app.querySelector('[name=paidNow]').value=number(d?.paidNow ?? 0);
      if(d?.goods)app.querySelector('[name=goods]').value=d.goods;
      updateSale();
    }
    if(code==='w05' && state.lastReceipt){
      const r=state.lastReceipt;text('[data-receipt-type]',r.kind==='payment'?'Nhận tiền':'Ghi nợ');
      text('[data-receipt-amount]',(r.kind==='payment'?'−':'+')+money(r.amount));
      text('[data-receipt-balance]',money(r.balance));text('[data-receipt-actor]',r.actor+' · '+r.at);
    }
    if(code==='w06' && state.draft){
      updateCustomer();const row=app.querySelector('.receipt .data-row');
      row.firstElementChild.textContent=state.draft.kind==='payment'?'Tiền nhận trả nợ':'Khoản ghi nợ';
      row.lastElementChild.textContent=money(parseVND(state.draft.raw)||0);
    }
    if(code==='w08') {text('[data-review-balance]',money(balance(state.customerId)));renderHistory(true);}
    if(code==='w09'){text('[data-customer-name]','Chị Hai');text('[data-customer-note]','Áo xanh · Lấy hàng buổi sáng');text('[data-customer-initials]','Hai');}
    if(code==='w10' && state.proposal) {
      text('[data-proposal-amount]',money(state.proposal.amount));text('[data-proposal-difference]',money(state.proposal.amount-state.proposal.old));text('[data-proposal-reason]',state.proposal.reason);
      if(state.proposal.status!=='pending'){app.querySelector('[data-action=approve-correction]').disabled=true;text('.screen-body > .top16 .tag',state.proposal.status==='approved'?'Đã duyệt':'Đã từ chối');}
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
    if(code==='w13') {text('[data-customer-name]',state.stallId==='bay-stall'?'Hùng rau':'Bà Tư');text('[data-customer-note]',state.stallId==='bay-stall'?'Khách lấy cá buổi sáng':'Giỏ đỏ · Tài khoản gia đình');text('[data-conflict-actor="0"]',state.stallId==='bay-stall'?'Chú Bảy':'Chị Thảo');text('[data-conflict-actor="1"]',state.stallId==='bay-stall'?'Hậu':'Hiếu');}
    if(['w14','w15','w22'].includes(code))updateReminder();
    if(code==='w17')updateBackup();
    if(code==='w18') {text('[data-backup-stall]',state.stall);if(!importedBackup){text('[data-backup-file]','Chưa chọn bản sao');app.querySelector('.backup-card .time').textContent='Chưa chọn tệp';}}
    if(code==='w19'){
      const waiting=state.events.filter(e=>e.status==='waiting').length;
      const syncTag=app.querySelector('[data-action="go:w12"] .tag');if(syncTag){syncTag.textContent=waiting?waiting+' chờ':'Không chờ';syncTag.classList.toggle('amber',waiting>0);syncTag.classList.toggle('gray',waiting===0);}
      const reviewTag=app.querySelector('[data-action="go:w10"] .tag');if(reviewTag){const pending=state.proposal?.status==='pending';reviewTag.textContent=pending?'1':'0';reviewTag.classList.toggle('amber',pending);reviewTag.classList.toggle('gray',!pending);}
    }
    if(code==='w20')app.querySelectorAll('.switch').forEach(el=>{const key=el.dataset.action.split(':')[1];el.classList.toggle('on',state.privacy[key]);el.setAttribute('aria-checked',String(state.privacy[key]));});
    const heading=app.querySelector('.screen-heading h1');if(heading){heading.tabIndex=-1;if(options.focus)heading.focus({preventScroll:true});}
  }
  function updateCustomer(){const c=account();if(!c)return;text('[data-customer-name]',c.name);text('[data-customer-note]',c.note);text('[data-customer-initials]',c.initials);}
  function renderCustomers(query='',filter='all'){
    const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
    let customers=state.customers.filter(c=>normalize(c.name+' '+c.note).includes(normalize(query)));
    if(filter==='due')customers=customers.filter(c=>c.due);
    if(filter==='recent')customers=customers.filter(c=>state.events.some(e=>e.customerId===c.id));
    const list=app.querySelector('[data-customer-list]');if(!list)return;
    const arrow=app.querySelector('[data-action="go:w21"] .ic')?.outerHTML || '';
    list.innerHTML=customers.map(c=>`<button type="button" class="customer-row" data-action="customer:${escapeHTML(c.id)}"><span class="avatar ${c.color||''}">${escapeHTML(c.initials)}</span><span class="fill"><span class="customer-name">${escapeHTML(c.name)}</span><span class="customer-note" style="display:block">${escapeHTML(c.note)}</span></span><span class="muted" aria-hidden="true">›</span></button>`).join('');
    app.querySelector('[data-search-empty]').hidden=customers.length>0;
    const count=app.querySelector('.filter-count');if(count)count.textContent=state.customers.length;
  }
  function renderHistory(privateView){
    const container=app.querySelector(privateView?'[data-review-history]':'[data-account-history]');if(!container)return;
    const c=account();let current=c.opening;
    const value=n=>privateView||revealed?money(n):'•••• ₫';
    container.innerHTML='<div class="data-row" style="padding:14px 0;border-bottom:1px solid var(--line)"><span>Nợ trước đó</span><strong>'+value(current)+'</strong></div>';
    for(const e of state.events.filter(e=>e.customerId===c.id && !e.excluded)){
      current+=e.kind==='payment'?-e.amount:e.amount;
      const title=e.kind==='payment'?'Nhận tiền':e.kind==='adjustment'?'Đã sửa':'Ghi nợ';
      container.innerHTML+=`<div class="transaction"><span class="row-icon ${e.kind==='debt'?'amber':''}" aria-hidden="true">${e.kind==='payment'?'−':'+'}</span><div class="fill"><div class="between"><span class="type">${title}</span><span class="amount ${e.kind==='payment'?'positive':''}">${privateView||revealed?(e.kind==='payment'?'−':'+')+money(e.amount):'•••• ₫'}</span></div><div class="sub">${escapeHTML(e.at)} · ${escapeHTML(e.actor)}</div><div class="balance-after">Còn nợ ${value(current)}</div>${e.status==='waiting'?'<span class="tag amber">Chờ đồng bộ</span>':''}</div></div>`;
    }
    if(!privateView){text('[data-balance-private]',revealed?number(balance(c.id)):'••••••');app.querySelector('.balance-card')?.classList.toggle('hidden-balance',!revealed);}
  }
  function error(name,message){const e=app.querySelector('[data-error="'+name+'"]');if(e){e.hidden=!message;e.textContent=message;e.id=e.id||name+'-error';e.setAttribute('role','alert');}const input=app.querySelector('[name="'+name+'"]');if(input){input.setAttribute('aria-invalid',message?'true':'false');if(e)input.setAttribute('aria-describedby',Array.from(new Set((input.getAttribute('aria-describedby')||'').split(' ').filter(Boolean).concat(e.id))).join(' '));if(message)input.focus();}}
  function updateAmount(){
    const field=app.querySelector('[name=amount]');if(!field)return;
    const amount=parseVND(field.value),before=balance(state.customerId);
    text('[data-balance-before]',money(before));text('[data-balance-after]',amount===null?'—':money(before+(screen==='w07'?-amount:amount)));
    if(state.draft){state.draft.raw=field.value;persist();}
  }
  function updateSale(){const s=parseVND(app.querySelector('[name=sale]')?.value||''),p=parseVND(app.querySelector('[name=paidNow]')?.value||'');text('[data-sale-debt]',s===null||p===null?'—':money(s-p));}
  function setAmount(raw){const input=app.querySelector('[name=amount]');if(!input)return;input.value=raw;error('amount','');updateAmount();}
  function save(kind){
    if(busy)return;
    if(kind==='payment'&&uncertainBalance()){toast('Kiểm tra lại số nợ trước khi nhận tiền.');return;}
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
    const event={id:d.id,stallId:state.stallId,customerId:state.customerId,kind,amount,actor:op().name,actorId:state.operatorId,at:time(),status:'waiting',details:d.details};
    state.events.push(event);state.lastReceipt={...event,balance:balance(state.customerId)};state.draft=null;
    try{persist(true);show('w05');}
    catch{state=JSON.parse(old);show('w06');}
    finally{busy=false;}
  }
  function renderQueue(){
    const queue=state.events.filter(e=>e.status==='waiting');text('[data-queue-count]',queue.length);
    const list=app.querySelector('[data-queue-list]');
    list.innerHTML=queue.length?queue.map(e=>{const c=state.customers.find(c=>c.id===e.customerId);return `<div class="queue-item"><span class="row-icon ${e.kind==='debt'?'amber':''}">${e.kind==='payment'?'−':'+'}</span><div class="fill"><div class="customer-name">${escapeHTML(c?.name||'Khách')}</div><div class="customer-note">${e.kind==='payment'?'Nhận tiền':'Ghi nợ'} · ${escapeHTML(e.at)}</div></div><span class="small strong">${money(e.amount)}</span></div>`;}).join(''):'<p class="body-copy muted top16">Không có khoản chờ.</p>';
    if(state.conflict!=='pending') {
      const review=app.querySelector('[data-action="go:w13"]');review.querySelector('.fill').textContent=state.conflict==='none'?'Không có khoản cần kiểm tra':state.conflict==='acknowledged'?'Đã lưu quyết định':'Quyết định chờ đồng bộ';
      review.querySelector('.customer-note')?.remove();
      if(state.conflict==='none')review.disabled=true;
    }
  }
  function updateOperatorChoice(){app.querySelectorAll('.profile-choice').forEach(el=>el.classList.toggle('selected',el.dataset.action==='select-operator:'+selectedOperator));}
  function defaultMessage(){return `${account().name} ơi, gần đến ngày hẹn trả tiền rồi. Khi tiện, bà ghé sạp đối chiếu khoản còn nợ ${number(balance(state.customerId))} đồng nhé. Cảm ơn bà!`;}
  function updateReminder(){
    const value=money(balance(state.customerId));
    app.querySelectorAll('.audit-box .data-row').forEach(row=>{if(row.firstElementChild?.textContent.includes('nợ')||row.firstElementChild?.textContent.includes('Số dư'))row.lastElementChild.textContent=value;});
    if(!state.reminder.message)state.reminder.message=defaultMessage();
    const draft=app.querySelector('[name=reminderDraft]');if(draft)draft.value=state.reminder.message;
    text('[data-message-preview]',state.reminder.message);state.reminder.reviewedBalance=balance(state.customerId);
  }
  function updateBackup(){
    if(!state.backup){text('.backup-card .time','Chưa tạo bản sao');text('.backup-card .tag','Chưa có bản sao');text('[data-backup-place]','Tệp tải xuống');}
    else{const date=new Date(state.backup.at);text('.backup-card .time',date.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}));text('[data-backup-place]',state.backup.filename);}
  }
  function exportBackup(){
    if(!owner())return;
    const snapshot=JSON.parse(JSON.stringify(state));snapshot.draft=null;
    const at=new Date().toISOString();const filename='SenaHiHi_'+state.stallId+'_'+at.slice(0,10)+'.json';
    const payload={format:'senahihi-demo-backup',version:1,at,stallId:state.stallId,ledger:snapshot};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    state.backup={at,filename};persist();updateBackup();toast('Đã tạo tệp sao lưu.');
  }
  function selectBackup(file){
    if(!file)return;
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
        importedBackup=backup;text('[data-backup-file]',file.name);text('.backup-card .time',new Date(backup.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}));toast('Đã đọc bản sao.');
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
          state=restored;show('w17');toast('Đã khôi phục. Kiểm tra lại khách và lịch sử.');
        }catch{try{localStorage.setItem(KEY,previous);}catch{}state=JSON.parse(previous);toast('Khôi phục chưa xong. Thử lại.');}
      }},{label:'Hủy'}]);
  }
  function action(value,element){
    const [name,arg]=value.split(':');
    switch(name){
      case 'go': show(arg,{focus:true});break;
      case 'customer':state.customerId=arg;persist();show('w02');break;
      case 'filter':app.querySelectorAll('.filter').forEach(el=>{const selected=el===element;el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',String(selected));});renderCustomers(app.querySelector('[name=search]').value,arg);break;
      case 'reveal':revealed=!revealed;element.setAttribute('aria-pressed',String(revealed));element.setAttribute('aria-label',revealed?'Ẩn số tiền':'Hiện số tiền');renderHistory(false);break;
      case 'new-debt':ensureDraft('debt');show('w03');break;
      case 'new-payment':if(uncertainBalance()){toast('Kiểm tra lại số nợ trước khi nhận tiền.');break;}if(balance(state.customerId)<=0){toast('Khách đã trả hết nợ.');break;}ensureDraft('payment');show('w07');break;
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
        const sale=parseVND(app.querySelector('[name=sale]').value),paidNow=parseVND(app.querySelector('[name=paidNow]').value),debt=parseVND(state.draft.raw);
        if(sale===null||sale<=0){error('sale','Tổng tiền hàng phải lớn hơn 0.');break;}
        if(paidNow===null||paidNow<0){error('paidNow','Nhập số tiền từ 0 trở lên, không có phần lẻ.');break;}
        if(sale-paidNow!==debt){error('paidNow','Tiền hàng trừ tiền đã trả phải bằng '+money(debt)+'.');break;}
        state.draft.details={sale,paidNow,goods:app.querySelector('[name=goods]').value.trim()};persist();show('w03');toast('Đã thêm chi tiết.');break;
      }
      case 'finish':hideMoney();show('w01');break;
      case 'close-private':hideMoney();show('w02');break;
      case 'dispute':dialog('Khoản nào cần kiểm tra?','Ghi khoản cần chủ sạp kiểm tra.',[{label:'Gửi chủ sạp',style:'primary',required:true,action:reason=>{state.dispute={customerId:state.customerId,reason,actor:op().name,at:time()};persist();toast('Đã gửi chủ sạp kiểm tra.');}},{label:'Quay lại'}],'<label for="dispute-reason">Cần kiểm tra gì?</label><textarea id="dispute-reason"></textarea>');break;
      case 'propose-correction':{
        const amount=parseVND(app.querySelector('[name=corrected]').value),reason=app.querySelector('[name=reason]').value.trim();
        if(amount===null||amount<=0){error('corrected','Số tiền phải lớn hơn 0.');break;}
        if(!reason){error('reason','Nhập lý do sửa.');break;}
        state.proposal={amount,old:150000,customerId:'hai',reason,proposer:op().name,status:'pending'};persist();show('w02');toast('Đã gửi, chờ chủ sạp duyệt.');break;
      }
      case 'approve-correction':{
        if(!owner()||!state.proposal||state.proposal.status!=='pending')break;
        const p=state.proposal;if(p.proposer===op().name){toast('Bạn không thể tự duyệt khoản mình đề nghị.');break;}
        const snapshot=JSON.stringify(state);p.status='approved';p.reviewer=op().name;p.at=time();state.events.push({id:uid(),stallId:state.stallId,customerId:p.customerId,kind:'adjustment',amount:p.amount-p.old,actor:op().name,at:time(),status:'waiting',reason:p.reason});
        if(!persist()){state=JSON.parse(snapshot);toast('Chưa lưu được. Khoản này vẫn chờ duyệt.');break;}
        show('w19');toast('Đã duyệt chỉnh sửa.');break;
      }
      case 'reject-correction':if(owner())dialog('Lý do từ chối','Khoản ghi sẽ giữ nguyên.',[{label:'Từ chối',style:'primary',required:true,action:reason=>{state.proposal.status='rejected';state.proposal.rejectionReason=reason;state.proposal.reviewer=op().name;persist();show('w19');toast('Đã từ chối.');}},{label:'Quay lại'}],'<label for="rejection-reason">Lý do từ chối</label><textarea id="rejection-reason"></textarea>');break;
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
        state.events.forEach(e=>e.status='acknowledged');if(state.conflict==='decision-pending')state.conflict='acknowledged';persist();show('w12');toast('Đã đồng bộ trong bản mẫu.');break;
      case 'keep-both':if(owner()&&state.conflict==='pending'){state.conflict='decision-pending';state.conflictDecision={choice:'both',actor:op().name,at:time()};state.events.push({id:'B-019-'+state.stallId,stallId:state.stallId,customerId:state.customerId,kind:'debt',amount:100000,actor:state.stallId==='bay-stall'?'Hậu':'Hiếu',at:'06:21',status:'waiting'});persist();show('w12');toast('Đã giữ cả hai khoản, chờ đồng bộ.');}break;
      case 'mark-duplicate':if(owner())dialog('Đánh dấu khoản B-019 bị trùng','Giữ A-041, đánh dấu B-019 là khoản trùng.',[{label:'Đánh dấu trùng',style:'primary',required:true,action:reason=>{state.conflict='decision-pending';state.conflictDecision={choice:'duplicate-B-019',reason,actor:op().name,at:time()};persist();show('w12');toast('Đã đánh dấu trùng, chờ đồng bộ.');}},{label:'Quay lại so sánh'}],'<label for="duplicate-reason">Lý do</label><textarea id="duplicate-reason"></textarea>');break;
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
        state.reminder.outcome='not-connected';persist();toast('Chưa gửi được: chưa kết nối kênh gửi. Đã giữ bản nháp.');
      }break;
      case 'summary-entries':dialog('Giao dịch ngày 30/11','Tiền hàng 400.000 ₫ · Đã thu 180.000 ₫ · Còn nợ 320.000 ₫',[{label:'Đóng',style:'primary'}],'<div class="audit-box small">Nợ đầu ngày: 100.000 ₫<hr class="rule">Lần bán 1: 200.000 ₫ · Trả ngay 50.000 ₫<br>Lần bán 2: 200.000 ₫ · Trả ngay 50.000 ₫<br>Trả nợ: 80.000 ₫</div>');break;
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
    if(el.name==='search')renderCustomers(el.value,app.querySelector('.filter.selected').dataset.action.split(':')[1]);
    if(el.name==='amount'){editingAmount=true;error('amount','');updateAmount();}
    if(['sale','paidNow'].includes(el.name))updateSale();
    if(el.name==='corrected'){const value=parseVND(el.value);text('[data-correction-difference]',value===null?'—':money(value-150000));}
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
  document.addEventListener('visibilitychange',()=>{if(document.hidden){hideMoney();if(screen==='w02')renderHistory(false);if(screen==='w08')show('w02',{replace:true});}});
  const requested=location.hash.slice(1);show(manifest.some(s=>s.code===requested)?requested:'w01',{replace:true});
})();
