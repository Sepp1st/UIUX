"""Build the SenaHiHi HTML/Figma handoff. Python standard library only."""
from pathlib import Path
import base64
import html
import json
import re

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'screens'
OUT.mkdir(exist_ok=True)


def icon(name, extra=''):
    name = {'circle-help':'circle-question-mark'}.get(name,name)
    text = (ROOT / 'assets' / 'icons' / f'ui-{name}.svg').read_text()
    text = re.sub(r'class="[^"]*"', f'class="ic {extra}"', text, count=1)
    text = re.sub(r'role="img" aria-label="[^"]*"', 'aria-hidden="true" focusable="false"', text, count=1)
    return text


def btn(label, action='', style='primary', glyph='', attrs=''):
    return f'<button type="button" class="btn btn--{style}" data-action="{action}" {attrs}>{icon(glyph) if glyph else ""}<span>{label}</span></button>'


def navbtn(label, target, style='primary', glyph=''):
    return btn(label, f'go:{target}', style, glyph)


def tag(label, kind='', glyph=''):
    return f'<span class="tag {kind}">{icon(glyph) if glyph else ""}{label}</span>'


def note(text, kind='', glyph='shield-check'):
    return f'<div class="note-box {kind}">{icon(glyph)}<p>{text}</p></div>'


def field(label, name, value='', hint='', kind='text', attrs=''):
    label = f'<label for="FIELD_{name}">{label}</label>'
    if kind == 'textarea':
        control = f'<textarea id="FIELD_{name}" name="{name}" {attrs}>{value}</textarea>'
    else:
        control = f'<input id="FIELD_{name}" name="{name}" type="{kind}" value="{value}" {attrs}>'
    return f'<div class="field">{label}{control}{f"<span class=help>{hint}</span>" if hint else ""}<span class="field-error" data-error="{name}" hidden></span></div>'


def customer_chip(name='Bà Tư', text='Giỏ đỏ · Cả nhà mua chung', initials='Tư'):
    return f'<div class="customer-chip"><span class="avatar sand" data-customer-initials>{initials}</span><div class="fill"><div class="customer-name" data-customer-name>{name}</div><div class="customer-note" data-customer-note>{text}</div></div>{icon("user-round")}</div>'


def row(label, target, glyph='', sub='', badge=''):
    return f'<button class="menu-row" type="button" data-action="go:{target}">{icon(glyph) if glyph else ""}<span class="fill">{label}{f"<span class=customer-note style=display:block>{sub}</span>" if sub else ""}</span>{badge}{icon("chevron-right", "chevron")}</button>'


# The static handoff illustrates the same purchase as the payment scenario.
sample_goods = 'Cà chua · 2 sọt'
sample_details = f'<div class="sale-goods">{sample_goods}</div><div class="sale-prices"><span>Tiền hàng 180.000 ₫</span><span>Trả ngay 80.000 ₫</span></div>'


def transaction(kind='debt', amount='100.000', when='06:12 · Chị Thảo', after='300.000', status='', action=''):
    positive = kind == 'payment'
    title = 'Khách trả nợ' if positive else 'Mua nợ'
    return f'''<div class="transaction" {f'data-action="{action}" role="button" tabindex="0"' if action else ''}>
    <span class="row-icon {'amber' if not positive else ''}">{icon('arrow-down-left' if positive else 'plus')}</span>
    <div class="fill"><div class="between"><span class="type">{title}</span><span class="amount {'positive' if positive else ''}">{'−' if positive else '+'}{amount} ₫</span></div>{'' if positive else sample_details}<div class="sub">{when}</div><div class="balance-after">Còn nợ {after} ₫</div>{tag(status,'amber','clock-3') if status else ''}</div></div>'''


def data_row(label, value, cls=''):
    return f'<div class="data-row {cls}"><span>{label}</span><strong>{value}</strong></div>'


def amount_input(kind='debt', amount='100.000', before='200.000', after='300.000'):
    label = 'Tiền mua nợ lần này' if kind == 'debt' else 'Tiền khách trả lần này'
    chips = [('50.000','50.000'),('100.000','100.000'),('200.000','200.000')] if kind == 'debt' else [('50.000','50.000'),('100.000','100.000'),('Trả hết','all')]
    quick = ''.join(f'<button type="button" data-action="amount:{v}">{t}</button>' for t,v in chips)
    keys = ''.join(f'<button type="button" data-action="key:{k}" aria-label="{k}">{k}</button>' for k in '123456789')
    keys += '<button type="button" class="key-zeroes" data-action="key:000">000</button><button type="button" data-action="key:0">0</button><button type="button" class="key-special" data-action="key:delete" aria-label="Xóa chữ số cuối">'+icon('delete')+'</button>'
    detail = f'<button class="details-link" type="button" aria-label="Chi tiết hàng bán" data-action="go:w04">{icon("file-text")}<span class="fill">Chi tiết<span class="detail-subject"> hàng bán</span></span>{icon("chevron-right")}</button>' if kind == 'debt' else ''
    return f'''{customer_chip()}<div class="amount-entry"><label for="FIELD_amount">{label}</label><div class="amount-field"><input id="FIELD_amount" name="amount" type="text" inputmode="none" autocomplete="off" value="{amount}"><span>₫</span></div><p class="field-error" id="amount-error" data-error="amount" hidden></p></div>
    <div class="quick-amounts">{quick}</div><div class="balance-preview"><div><span class="small muted">Nợ trước đó</span><strong data-balance-before>{before} ₫</strong></div>{icon('chevron-right')}<div class="result"><span class="small">{'Nợ sau khi ghi' if kind=='debt' else 'Còn nợ sau khi trả'}</span><strong data-balance-after>{after} ₫</strong></div></div>{detail}<div class="keypad" aria-label="Bàn phím số">{keys}</div>'''


SCREENS = []


def screen(code, title, body, actions='', group=0, subtitle='', nav='customers', back='', actor='Chị Thảo', role='Chủ sạp', stall='Sạp chị Thảo', synced=False, entry=False, scenario=''):
    SCREENS.append(dict(code=code, title=title, body=body, actions=actions, group=group, subtitle=subtitle, nav=nav, back=back, actor=actor, role=role, stall=stall, synced=synced, entry=entry, scenario=scenario))


# W01–W08: the routine counter sequence and its recovery.
customers = [('Tư','Bà Tư','Giỏ đỏ · Cả nhà mua chung','sand','tu'),('Tư','Bà Tư','Bán ở sạp 12','blue','tu12'),('Hai','Chị Hai','Áo xanh · Lấy hàng buổi sáng','','hai'),('Mai','Cô Mai','Giỏ tre · Quán bún đầu chợ','rose','mai')]
customer_rows = ''.join(f'<button class="customer-row" type="button" data-action="customer:{cid}" data-search="{name} {description}"><span class="avatar {color}">{initial}</span><span class="fill"><span class="customer-name">{name}</span><span class="customer-note" style="display:block">{description}</span></span>{icon("chevron-right")}</button>' for initial,name,description,color,cid in customers)
screen('w01','Khách hàng',f'''<div class="search-box">{icon('search')}<input id="FIELD_search" name="search" placeholder="Tìm tên hoặc ghi chú" aria-label="Tìm khách" autocomplete="off"></div>
<div class="filters" aria-label="Lọc khách hàng"><button type="button" class="filter selected" data-action="filter:all" aria-pressed="true">Tất cả <span class="filter-count">4</span></button><button type="button" class="filter" data-action="filter:recent" aria-pressed="false">Gần đây</button><button type="button" class="filter" data-action="filter:due" aria-pressed="false">Đến hẹn trả</button></div>
<div class="section-label"><h2>Danh sách khách</h2></div><div data-customer-list>{customer_rows}</div><div data-search-empty class="empty-state" hidden>{icon('search')}<h2 data-empty-label>Không tìm thấy khách</h2></div>
''',navbtn('Thêm khách mới','w21','secondary','plus'),subtitle='Tìm đúng người trước khi ghi',scenario='T01 · SC01 / UF01')

screen('w02','Sổ khách',f'''<div class="customer-identity"><span class="avatar sand big" data-customer-initials>Tư</span><div><h2 data-customer-name>Bà Tư</h2><p class="customer-note" data-customer-note>Giỏ đỏ · Cả nhà mua chung</p></div></div>
<div class="balance-card hidden-balance"><div class="card-top"><span>Khách này còn nợ</span><button type="button" class="icon-button" data-action="reveal" aria-label="Hiện số tiền" aria-pressed="false">{icon('eye-off')}<span data-reveal-label>Hiện</span></button></div><div class="balance-value"><span data-balance-private>••••••</span><span class="unit">₫</span></div></div>
<div class="action-grid"><button class="action-tile primary" type="button" data-action="new-debt">{icon('plus')}Ghi thêm nợ</button><button class="action-tile" type="button" data-action="new-payment">{icon('banknote')}Khách trả nợ</button></div>
{row('Xem sổ cùng khách','w08','shield-check')}
<div class="section-label"><h2>Các khoản đã ghi</h2></div><div data-account-history><div class="data-row"><span>Nợ từ hôm trước</span><strong>•••• ₫</strong></div><div class="transaction"><span class="row-icon amber">{icon('plus')}</span><div class="fill"><div class="between"><span class="type">Mua nợ</span><span class="amount">•••• ₫</span></div><div class="sale-goods">{sample_goods}</div><div class="sub">06:12 · Chị Thảo</div></div></div></div>''',back='w01',scenario='T01 · W02 / T04')

screen('w03','Ghi thêm nợ',amount_input(),btn('Lưu khoản nợ','save-debt',glyph='plus'),group=0,back='w02',nav='',entry=True,scenario='T02 · SC02 / UF02')

screen('w04','Chi tiết hàng bán',customer_chip()+f'''
{field('Tên hàng và số lượng','goods',sample_goods,attrs='placeholder="Ví dụ: Rau cải · 2 sọt"')}
{field('Tổng tiền hàng (₫)','sale','180.000',attrs='inputmode="numeric"')}
{field('Khách trả ngay (₫)','paidNow','80.000',attrs='inputmode="numeric"')}
<div class="balance-preview"><span class="small muted">Nợ lần này</span><strong data-sale-debt>100.000 ₫</strong></div>''',btn('Dùng số tiền này','use-details'),group=1,back='w03',nav='',scenario='T02 · Nhánh chi tiết tùy chọn')

screen('w05','Phiếu ghi sổ',f'''<div class="receipt-icon">{icon('check')}</div><h2 class="receipt-title">Đã lưu</h2>
<div class="receipt">{customer_chip()}{data_row('Khoản vừa ghi','<span data-receipt-type>Mua nợ</span>')}<div data-receipt-details>{sample_details}</div>{data_row('<span data-receipt-label>Nợ lần này</span>','<span data-receipt-amount>100.000 ₫</span>')}{data_row('Người ghi','<span data-receipt-actor>Chị Thảo · 06:12</span>')}{data_row('Khách còn nợ','<span data-receipt-balance>300.000 ₫</span>','total')}</div>''',btn('Về danh sách khách','finish')+navbtn('Xem sổ khách','w02','text'),group=1,nav='',scenario='T02 / T03 · Biên nhận cục bộ')

screen('w06','Lỗi khi lưu',f'''<div class="receipt-icon error">{icon('circle-alert')}</div><h2 class="receipt-title">Chưa ghi vào sổ</h2><div class="receipt">{customer_chip()}{data_row('Khoản ghi nợ','100.000 ₫')}{data_row('Người ghi','<span data-failed-actor>Chị Thảo</span>')}</div>''',btn('Lưu lại','retry-save',glyph='refresh-cw')+btn('Để ghi tiếp sau','keep-draft','secondary')+btn('Bỏ bản nháp','discard-draft','text'),group=1,nav='',scenario='T02 / T03 · Lỗi lưu dữ liệu')

screen('w07','Khách trả nợ',amount_input('payment','50.000','300.000','250.000'),btn('Ghi tiền khách trả','save-payment',glyph='banknote'),group=2,back='w02',nav='',entry=True,actor='Hiếu',role='Phụ bán',synced=True,scenario='T03 · SC03 / UF03')

screen('w08','Xem sổ cùng khách',f'''<div class="private-balance"><h2 data-customer-name>Bà Tư</h2><p class="small muted" data-customer-note>Giỏ đỏ · Cả nhà mua chung</p><div class="value" data-review-balance>250.000 ₫</div><p class="small muted">Khách còn nợ</p></div>
<div class="section-label"><h2>Các khoản đã ghi</h2></div><div data-review-history><div class="data-row" style="padding:12px 0;border-bottom:1px solid var(--line)"><span>Nợ từ hôm trước</span><strong>200.000 ₫</strong></div>{transaction('debt','100.000','06:12 · Chị Thảo','300.000')}{transaction('payment','50.000','06:14 · Hiếu','250.000')}</div>
<button type="button" class="details-link" data-action="dispute">{icon('circle-alert')}<span class="fill">Báo khoản ghi sai</span>{icon('chevron-right')}</button>''',btn('Đóng','close-private'),group=2,nav='',back='w02',actor='Hiếu',role='Phụ bán',synced=True,scenario='T04 · SC04 / UF04')

# W09–W13: attribution, corrections and owner decisions.
screen('w09','Sửa khoản ghi',customer_chip('Chị Hai','Áo xanh · Lấy hàng buổi sáng','Hai')+f'''<div class="audit-box"><div class="between"><span class="small muted">Đã ghi</span>{tag('Ghi nợ','gray')}</div><div style="font-size:29px;font-weight:600;letter-spacing:-1px;margin-top:8px">150.000 ₫</div><p class="micro muted top8">Hôm nay, 06:10 · Hiếu</p></div><div class="top24">
{field('Số tiền đúng (₫)','corrected','100.000',attrs='inputmode="numeric"')}{field('Lý do sửa','reason','Ghi thừa 50.000 đồng.',kind='textarea')}
<div class="balance-preview"><span class="small muted">Tiền nợ thay đổi</span><strong class="teal" data-correction-difference>Giảm 50.000 ₫</strong></div></div><div class="top16">{tag('Cần chủ sạp duyệt','amber')}</div>''',btn('Gửi chủ sạp duyệt','propose-correction'),group=3,back='w02',nav='',actor='Hiếu',role='Phụ bán',synced=True,scenario='T05 · SC05 / UF05A')

screen('w10','Duyệt chỉnh sửa',f'''{customer_chip('Chị Hai','Áo xanh · Lấy hàng buổi sáng','Hai')}<div class="comparison"><div><span class="small muted">Đã ghi</span><strong>150.000 ₫</strong></div><div class="revised"><span class="small teal">Muốn sửa thành</span><strong class="teal" data-proposal-amount>100.000 ₫</strong></div></div><div class="data-row top8"><span>Tiền nợ thay đổi</span><strong class="teal" data-proposal-difference>Giảm 50.000 ₫</strong></div>
<div class="section-label"><h2>Lý do</h2></div><p class="reason" data-proposal-reason>Ghi thừa 50.000 đồng.</p><div class="row top16"><span class="avatar" style="width:36px;height:36px;border-radius:12px;font-size:14px">H</span><div><p class="small strong">Hiếu đề nghị sửa</p><p class="micro muted">Hôm nay, 06:12</p></div></div><div class="top16">{tag('Chờ duyệt','amber','clock-3')}</div>''',btn('Đồng ý sửa','approve-correction',glyph='check')+btn('Từ chối','reject-correction','secondary')+btn('Để sau','defer-correction','text'),group=3,back='w19',nav='',synced=True,scenario='T05 · SC05 / UF05B')

screen('w11','Đổi người ghi',f'''<div class="note-box">{icon('user-round')}<p>Đang dùng: <strong data-current-operator>Chị Thảo · Chủ sạp</strong></p></div><div data-handover-draft hidden class="top16">{note('Còn khoản chưa lưu.','amber','file-text')}</div><div class="section-label"><h2>Ai sẽ ghi sổ?</h2></div><button type="button" class="profile-choice selected" data-action="select-operator:hieu"><span class="avatar">H</span><span class="fill"><span class="strong" style="font-size:18px">Hiếu</span><span class="customer-note" style="display:block">Phụ bán</span></span><span class="radio"></span></button><button type="button" class="profile-choice" data-action="select-operator:thao"><span class="avatar rose">Th</span><span class="fill"><span class="strong" style="font-size:18px">Chị Thảo</span><span class="customer-note" style="display:block">Chủ sạp</span></span><span class="radio"></span></button><div class="top24">{field('Mã PIN của người vừa chọn (4 số)','pin','',kind='password',attrs='inputmode="numeric" maxlength="4" autocomplete="off"')}</div>''',btn('Đổi người ghi','switch-operator',glyph='shield-check'),group=3,back='w19',nav='',scenario='T06 · SC06 / UF06')

screen('w12','Cập nhật sổ',f'''<div class="sync-hero">{icon('smartphone')}<div><h2>Đã lưu</h2><p><span data-queue-count>2</span> khoản chưa gửi lên mạng</p></div></div><div class="between"><h2>Khoản chưa gửi</h2><span class="tag amber" data-queue-network>Không có mạng</span></div><div data-queue-list><div class="queue-item"><span class="row-icon amber">{icon('plus')}</span><div class="fill"><div class="customer-name">Hùng rau</div><div class="customer-note">Ghi nợ · 06:20</div></div><span class="small strong">100.000 ₫</span></div><div class="queue-item"><span class="row-icon">{icon('banknote')}</span><div class="fill"><div class="customer-name">Hùng rau</div><div class="customer-note">Trả nợ · 06:23</div></div><span class="small strong">50.000 ₫</span></div></div><div class="top24"><div class="between"><h2>Cần kiểm tra</h2><span class="tag amber" data-conflict-count>1</span></div>{row('Hai khoản có thể trùng','w13','circle-alert')}</div>''',btn('Gửi các khoản đã lưu','sync',glyph='refresh-cw'),group=4,back='w19',nav='more',actor='Chú Bảy',stall='Sạp hải sản Bảy',scenario='T07 · SC07 / UF07A')

conflict_cards = ''.join(f'''<div class="conflict-card"><div class="small strong">{device}</div><div class="top8">{tag(code,'gray')}</div><div class="amount">100.000 ₫</div><p class="small strong" data-conflict-actor="{i}">{actor}</p><p class="micro muted top8">{time} · Hôm nay</p><p class="micro muted top8">Cá nục · 1 sọt</p></div>''' for i,(device,code,actor,time) in enumerate([('Máy của chủ sạp','A-041','Chú Bảy','06:20'),('Máy người phụ bán','B-019','Hậu','06:21')]))
screen('w13','Có ghi trùng không?',f'''{customer_chip('Hùng rau','Khách lấy cá buổi sáng','H')}<p class="body-copy muted">Khách mua một lần hay hai lần?</p><div class="conflict-comparison">{conflict_cards}</div>''',btn('Mua hai lần, giữ cả hai','keep-both')+btn('Mua một lần, bỏ khoản trùng','mark-duplicate','secondary')+btn('Để sau','defer-conflict','text'),group=4,back='w12',nav='',actor='Chú Bảy',stall='Sạp hải sản Bảy',scenario='T07 · SC07 / UF07B')

# W14–W16 and W22: relationship-sensitive contact and scoped reporting.
message = 'Bà Tư ơi, sổ bên sạp ghi mình còn nợ 250.000 đồng. Bà xem lại giúp nhé. Cảm ơn bà!'
screen('w14','Nhắc trả tiền',f'''{customer_chip()}<div class="audit-box">{data_row('Khách còn nợ','250.000 ₫')}{data_row('Hẹn trả ngày','02/12/2026')}{data_row('Liên hệ','Tin nhắn riêng')}</div><div class="section-label"><h2>Chọn cách nhắc</h2></div><label class="radio-option selected"><input type="radio" name="reminderChannel" value="message" checked>{icon('message-square')}<span>Soạn tin nhắn</span></label><label class="radio-option"><input type="radio" name="reminderChannel" value="person">{icon('users-round')}<span>Nhắc khi gặp</span></label><label class="radio-option"><input type="radio" name="reminderChannel" value="later">{icon('clock-3')}<span>Để sau</span></label>''',btn('Tiếp tục','reminder-choice')+btn('Bỏ qua lần này','dismiss-reminder','text'),group=5,back='w19',nav='',synced=True,scenario='T08 · SC08 / UF08A')

screen('w15','Tin nhắn chưa gửi',f'''<div class="receipt-icon" style="margin-top:12px">{icon('file-text')}</div><h2 class="receipt-title">Chưa có mạng</h2><div class="top24">{customer_chip()}</div><div class="message-card"><div class="message-channel">{icon('message-square')}Tin nhắn riêng</div><label for="FIELD_reminderDraft" class="micro muted">Nội dung</label><textarea id="FIELD_reminderDraft" name="reminderDraft">{message}</textarea></div>''',btn('Lưu để gửi sau','keep-reminder-draft',glyph='file-text')+btn('Nhắc khi gặp','in-person-reminder','secondary'),group=5,back='w14',nav='',scenario='T08 · Nhánh ngoại tuyến')

screen('w16','Hôm nay',f'''<div class="day-label">{icon('calendar-days')}<span data-day>30/11/2026</span></div>
<section class="summary-primary"><h2>Tổng nợ của tất cả khách</h2><div class="value" data-total="balance">320.000 ₫</div>
<dl class="day-lines"><dt>Nợ từ hôm trước</dt><dd data-total="opening">100.000 ₫</dd><dt>Mua nợ hôm nay</dt><dd data-total="newDebt">+300.000 ₫</dd><dt>Khách trả nợ</dt><dd data-total="repaid">−80.000 ₫</dd><dt hidden data-adjust-label>Sửa khoản nợ</dt><dd hidden data-total="adjustment"></dd></dl></section>
<section class="day-block"><div class="day-head"><h2>Tiền bán hàng hôm nay</h2><strong data-total="sales">400.000 ₫</strong></div>
<dl class="day-lines"><dt>Khách trả ngay</dt><dd data-total="cash">100.000 ₫</dd><dt>Khách mua nợ</dt><dd data-total="credit">300.000 ₫</dd></dl></section>
<section class="day-block collected"><div class="day-head"><h2>Tiền đã thu hôm nay</h2><strong data-total="received">180.000 ₫</strong></div>
<dl class="day-lines"><dt>Khách trả ngay</dt><dd data-total="cash">100.000 ₫</dd><dt>Khách trả nợ</dt><dd data-total="payments">80.000 ₫</dd></dl></section>
<p class="day-warning" hidden>Chưa ghi đủ tiền hàng và tiền trả ngay.</p>
<button class="details-link" type="button" data-action="summary-entries">{icon('history')}<span class="fill">Xem từng khoản hôm nay<span data-day-goods>Đơn gần nhất · Rau cải · 4 bó</span></span>{icon('chevron-right')}</button>''',group=6,nav='today',synced=True,scenario='T09 · SC09 / UF09 · Ngày riêng')

# W17–W21: recovery, access and identity.
screen('w17','Sao lưu sổ',f'''<div class="backup-card"><div class="between"><span class="row-icon">{icon('hard-drive')}</span>{tag('Đã lưu','','check')}</div><h2>Bản sao gần nhất</h2><div class="time">18:00 <span style="font-size:16px;font-weight:400">· 30/11/2026</span></div><p class="small muted top8" data-backup-place>Chủ sạp giữ bản sao</p></div><h2>Có trong bản sao</h2><div class="check-list"><div>{icon('check')}Tên khách và số tiền còn nợ</div><div>{icon('check')}Các khoản nợ, khoản trả</div><div>{icon('check')}Lịch sử sửa và người ghi</div></div>{row('Cài đặt riêng tư','w20','lock-keyhole')}''',btn('Tạo bản sao','export-backup',glyph='download')+navbtn('Lấy lại sổ từ bản sao','w18','secondary','history'),group=7,back='w19',nav='',actor='Chú Bảy',stall='Sạp hải sản Bảy',scenario='T10 · SC10 / UF10A')

screen('w18','Khôi phục sổ',f'''<div class="backup-card"><p class="small muted">Bản sao đã chọn</p><h2 data-backup-stall>Sạp hải sản Bảy</h2><div class="time">18:00 <span style="font-size:16px;font-weight:400">· 30/11/2026</span></div><p class="small muted top8" data-backup-file>SoCho_Bay_30112026.json</p></div><div class="check-list" data-restore-checks><div>{icon('check')}Đúng sạp</div><div>{icon('check')}Có khách và giao dịch</div><div>{icon('check')}Giữ lại một bản sổ hiện tại</div></div><div class="top24">{note('Bản sao có thể thiếu các khoản ghi sau giờ trên.','amber','circle-alert')}</div><label class="radio-option top16"><input type="checkbox" name="restoreConsent">Tôi đã kiểm tra sạp và ngày lưu.</label><label class="text-link full top8" for="FIELD_backupFile">{icon('file-text')}Chọn bản sao khác</label><input id="FIELD_backupFile" name="backupFile" type="file" accept=".json,application/json" hidden>''',btn('Khôi phục','restore-backup',glyph='history')+navbtn('Hủy','w17','text'),group=7,back='w17',nav='',actor='Chú Bảy',stall='Sạp hải sản Bảy',scenario='T10 · SC10 / UF10B')

screen('w19','Thêm',f'''<div class="profile-panel"><div class="row"><span class="avatar rose" data-operator-initials>Th</span><div class="fill"><h2 data-operator-name>Chị Thảo</h2><p class="customer-note" data-operator-role>Chủ sạp</p></div>{tag('Đang dùng','', 'check')}</div><div class="rule"></div><div class="row small muted">{icon('store')}<span data-stall>Sạp chị Thảo</span></div></div>
{row('Đổi người ghi','w11','users-round')}{row('Cập nhật sổ','w12','cloud-upload',badge=tag('2 chưa gửi','amber'))}{row('Đề nghị sửa sổ','w10','file-text',badge=tag('1','amber'))}{row('Nhắc khách trả nợ','w14','bell')}{row('Sao lưu và lấy lại sổ','w17','hard-drive')}{row('Quyền riêng tư','w20','shield-check')}
<div class="setting-row"><span>Ngôn ngữ</span><span class="small muted">Tiếng Việt</span></div><button class="menu-row" type="button" data-action="lock">{icon('lock-keyhole')}<span>Khóa bằng mã PIN</span></button>''',group=8,nav='more',scenario='T06–T10 · Điều hướng và quyền')

screen('w20','Quyền riêng tư',f'''<div class="section-label"><h2>Hiển thị</h2></div><div class="setting-row"><div><span>Ẩn số nợ ở danh sách khách</span></div><button class="switch on" type="button" role="switch" aria-checked="true" aria-label="Ẩn số nợ ở danh sách khách" data-action="privacy:list"></button></div><div class="setting-row"><div><span>Ẩn số nợ khi rời sổ khách</span></div><button class="switch on" type="button" role="switch" aria-checked="true" aria-label="Ẩn số nợ khi rời sổ khách" data-action="privacy:exit"></button></div><div class="setting-row"><div><span>Ẩn nội dung thông báo</span></div><button class="switch on" type="button" role="switch" aria-checked="true" aria-label="Ẩn nội dung thông báo" data-action="privacy:notifications"></button></div><div class="section-label top24"><h2>Chia sẻ</h2></div><div class="audit-box"><div class="between"><span class="small strong">Chia sẻ sổ nợ</span>{tag('Tắt','gray','lock-keyhole')}</div></div>''',navbtn('Xong','w19','secondary'),group=8,back='w19',nav='',scenario='T04 / T08 · US-10 / FR-05')

screen('w21','Thêm khách',f'''{field('Tên khách','alias','Bà Tư')}{field('Dấu hiệu để nhận ra khách','customerNote','Đội nón tím')}{field('Số điện thoại (tùy chọn)','phone','',kind='tel',attrs='autocomplete="tel"')}<div class="note-box amber" data-name-match>{icon('users-round')}<div><p class="strong">Đã có khách cùng tên</p><p class="top8 small" data-match-info>Bà Tư · Bán ở sạp 12</p><button type="button" class="text-link" data-action="go:w01">Kiểm tra trước khi thêm</button></div></div>''',btn('Thêm khách','create-customer',glyph='plus'),group=0,back='w01',nav='',scenario='T01 · Nhánh chưa có khách')

screen('w22','Xem trước tin nhắn',f'''<div class="audit-box"><div class="between"><div class="row"><span class="avatar sand" style="width:38px;height:38px;font-size:14px">Tư</span><div><div class="strong" style="font-size:17px"><span data-reminder-recipient>Bà Tư · Giỏ đỏ</span></div></div></div>{icon('check')}</div><div class="rule"></div>{data_row('Khách còn nợ','250.000 ₫')}{data_row('Hẹn trả ngày','02/12/2026')}</div><div class="section-label"><h2>Nội dung</h2><button type="button" class="text-link" data-action="edit-message">Sửa tin</button></div><div class="message-card"><div class="message-channel">{icon('message-square')}Tin nhắn riêng</div><p data-message-preview>{message}</p></div>''',btn('Gửi tin nhắn','send-reminder',glyph='send')+navbtn('Quay lại','w14','text'),group=5,back='w14',nav='',synced=True,scenario='T08 · SC08 / UF08B')


def render(s, unique=False):
    code = s['code']
    body = s['body']
    body = re.sub(r'(<button[^>]+class="switch on"[^>]*>)(</button>)',r'\1<span class="switch-track" aria-hidden="true"></span><span class="switch-knob" aria-hidden="true"></span>\2',body)
    if unique:
        body = body.replace('FIELD_', code+'_')
        body = body.replace('id="amount-error"', f'id="{code}_amount-error"').replace('id="amount-words"',f'id="{code}_amount-words"').replace('aria-describedby="amount-error amount-words"',f'aria-describedby="{code}_amount-error {code}_amount-words"')
        # Radio groups are independent between frames on the all-screen board.
        body = re.sub(r'name="([^"]+)"', lambda m:f'name="{code}_{m.group(1)}"', body)
    status = '<span>6:15</span><span class="status-icons"><svg aria-hidden="true" viewBox="0 0 18 12" fill="currentColor" stroke="none"><rect x="0" y="8" width="3" height="4" rx=".7"/><rect x="5" y="5" width="3" height="7" rx=".7"/><rect x="10" y="2" width="3" height="10" rx=".7"/></svg><svg aria-hidden="true" viewBox="0 0 22 12" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1" y="1" width="17" height="10" rx="2"/><path d="M20 4v4"/><rect x="3" y="3" width="12" height="6" rx=".8" fill="currentColor" stroke="none"/></svg></span>'
    sync_label = 'Sổ đã cập nhật' if s['synced'] else ('Mất mạng · 2 khoản chưa gửi' if code in ['w12','w13','w19'] else 'Mất mạng · 1 khoản chưa gửi' if code=='w05' else 'Không có mạng')
    ctx=f'''<div class="statusbar">{status}</div><header class="app-context"><span class="brand-mark">{icon('book-open')}</span><div class="fill"><div class="context-title" data-stall>{s['stall']}</div><div class="context-operator"><span data-context-actor>{s['actor']}</span> · <span data-context-role>{s['role']}</span></div></div><button type="button" class="context-action" data-action="go:w11" aria-label="Đổi người ghi sổ">{icon('users-round')}</button></header><button type="button" class="sync-line {'synced' if s['synced'] else ''}" data-action="go:w12">{icon('cloud-check' if s['synced'] else 'wifi-off')}<span data-sync-label>{sync_label}</span>{icon('chevron-right')}</button>'''
    head = f'''<div class="screen-heading {'has-back' if s['back'] else ''}"><div class="heading-left">{f'<button class="icon-button" type="button" data-action="go:{s["back"]}" aria-label="Quay lại">'+icon('chevron-left')+'</button>' if s['back'] else ''}<h1>{s['title']}</h1></div>{tag('Riêng tư','','lock-keyhole') if code=='w08' else ''}{'<button type="button" class="icon-button" data-action="go:w21" aria-label="Thêm khách mới">'+icon('plus')+'</button>' if code=='w01' else ''}</div>'''
    nav=''
    if s['nav']:
        nav = '<nav class="bottom-nav" aria-label="Điều hướng chính">'+''.join(f'<button type="button" class="nav-item {"active" if s["nav"]==key else ""}" data-action="go:{to}" {"aria-current=page" if s["nav"]==key else ""}><span class="nav-symbol">{icon(glyph)}</span><span>{text}</span></button>' for key,text,to,glyph in [('customers','Khách hàng','w01','users-round'),('today','Hôm nay','w16','book-open'),('more','Thêm','w19','settings-2')])+'</nav>'
    if unique:
        # Boards have one document title; individual frame titles use h3.
        head=head.replace('<h1>','<h3>').replace('</h1>','</h3>')
        body=body.replace('<h2','<h4').replace('</h2>','</h4>').replace('<h3','<h4').replace('</h3>','</h4>')
    return f'''<article class="phone {'entry-screen' if s['entry'] else ''}" data-screen="{code}" data-name="{code.upper()} · {s['title']}" aria-label="{code.upper()} · {s['title']}">{ctx}{head}<div class="screen-body">{body}</div>{'<footer class="screen-actions">'+s['actions']+'</footer>' if s['actions'] else ''}{nav}<div class="home-indicator" aria-hidden="true"></div></article>'''


# Bundle fonts into each HTML: the importer can work offline, without CORS or font CDN requests.
fonts=(ROOT/'fonts.css').read_text()
for path in (ROOT/'assets/fonts').glob('*.woff2'):
    fonts=fonts.replace('assets/fonts/'+path.name,'data:font/woff2;base64,'+base64.b64encode(path.read_bytes()).decode())
styles=fonts+'\n'+(ROOT/'styles.css').read_text()
motion=(ROOT/'assets/motion/motion.css').read_text()
sale_styles=(ROOT/'sale-details.css').read_text()
favicon='data:image/svg+xml,'+__import__('urllib.parse',fromlist=['quote']).quote('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="13" fill="#06525c"/><path d="M12 13h7a8 8 0 0 1 5 2 8 8 0 0 1 5-2h7v22h-7a8 8 0 0 0-5 2 8 8 0 0 0-5-2h-7zM24 16v20" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>')


def document(title,body,cls='',script='',is_screen=False):
    extra_css=sale_styles if any(mark in body for mark in ('data-account-history','data-review-history','data-receipt-details','data-day-goods')) else ''
    motion_link = '<link rel="stylesheet" href="assets/motion/motion.css">' if cls=='prototype-page' else ''
    return f'''<!doctype html>
<html lang="vi" data-type="software" data-radius="soft" data-buttons="solid" data-motion>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>{title} · Sổ Chợ</title><meta name="description" content="Sổ nợ tiếng Việt cho chủ sạp và người phụ bán: ghi nợ, nhận tiền, đối chiếu riêng tư và kiểm tra đồng bộ."><meta name="theme-color" content="#f7f9f8"><meta name="page-type" content="software"><meta name="site-kind" content="software"><meta property="og:title" content="Sổ Chợ · Nhóm SenaHiHi"><meta property="og:description" content="Bộ giao diện mobile từ 10 luồng nghiệp vụ SenaHiHi."><meta property="og:type" content="website"><meta property="og:image" content="share.jpg"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="{favicon}"><style>{styles}{extra_css}\n{motion}</style></head>
<body class="{cls}"><!-- Taste deal: teal-on-paper; app-specific layout. Vietnamese UI uses Be Vietnam Pro for complete glyph coverage. -->{motion_link}{body}{script}</body></html>'''


groups=[
 ('counter','Tại quầy','Tìm đúng khách, ghi khoản còn thiếu trong một màn hình.',['w01','w02','w03','w21'],'T01 / T02'),
 ('save','Ghi chép rõ ràng','Chi tiết khi cần, kết quả khi lưu và lối thử lại khi có lỗi.',['w04','w05','w06'],'T02 / T03'),
 ('payment','Nhận tiền & đối chiếu','Thấy đúng số còn lại, chỉ mở sổ của người đang đối chiếu.',['w07','w08'],'T03 / T04'),
 ('approval','Đúng người, đúng quyền','Sửa có lý do. Chủ sạp duyệt. Người nhận máy dùng tên riêng.',['w09','w10','w11'],'T05 / T06'),
 ('sync','Làm việc khi mất mạng','Phân biệt đã lưu và đã đồng bộ; không tự chọn khoản trùng.',['w12','w13'],'T07'),
 ('reminder','Nhắc hẹn kín đáo','Chọn cách nhắc, giữ bản nháp và xác nhận trước khi gửi.',['w14','w15','w22'],'T08'),
 ('summary','Chốt sổ trong ngày','Tách tiền hàng, tiền thực nhận và tổng số tiền khách còn nợ.',['w16'],'T09'),
 ('backup','Giữ sổ & lấy lại sổ','Biết rõ bản sao ở đâu, từ lúc nào và chứa những gì.',['w17','w18'],'T10'),
 ('settings','Quản lý & riêng tư','Tác vụ ít dùng ở mục Thêm; số tiền chỉ hiện khi cần.',['w19','w20'],'US-06 / US-10')]
bycode={s['code']:s for s in SCREENS}


def artboard(code):
    s=bycode[code]
    return f'''<div class="artboard" id="frame-{code}" data-name="{code.upper()} · {s['title']}"><div class="artboard-label"><span class="code">{code.upper()}</span><h3>{s['title']}</h3><a href="screens/{code.upper()}.html" target="_blank" rel="noopener" aria-label="Mở riêng {code.upper()} · {s['title']}">{icon('external-link')}</a></div>{render(s,True)}</div>'''


brand=f'<a class="row" href="index.html"><span class="brand-mark">{icon("book-open")}</span><span class="brand-name">Sổ <span>Chợ</span></span></a>'
board_header=f'''<header class="board-header"><div class="board-brand"><div class="row">{brand}<span class="small">Sổ nợ tiểu thương</span></div><nav class="board-links" aria-label="Tài liệu thiết kế"><a href="figma-all.html">{icon('layout-grid')}<span>Bản nhập Figma</span></a><a href="prototype.html">{icon('smartphone')}<span>Mở prototype</span></a></nav></div><div class="board-intro"><div><div class="board-eyebrow">SenaHiHi / Mobile UI</div><h1>Sổ rõ từng khoản.<br>Buôn bán nhẹ lòng.</h1><p>Giao diện cho chủ sạp và người phụ bán. Tìm khách bằng tên quen, ghi khoản còn thiếu và đối chiếu kín đáo ngay tại quầy.</p></div><div class="board-meta"><div><strong>22</strong><span>Màn hình & trạng thái</span></div><div><strong>10</strong><span>Luồng nghiệp vụ</span></div><div><strong>390 × 844</strong><span>Khung Android</span></div></div></div><nav class="board-tabs" aria-label="Nhóm màn hình"><a href="#counter">{icon('users-round')}Tại quầy</a><a href="#payment">Khách trả nợ</a><a href="#approval">Xét duyệt</a><a href="#sync">Đồng bộ</a><a href="#reminder">Nhắc hẹn</a><a href="#backup">Sao lưu</a><a href="#design-system">Hệ thiết kế</a></nav></header>'''
board_groups=''.join(f'''<section class="board-section" id="{slug}"><div class="group-heading"><div><h2>{title}</h2><p>{desc}</p></div>{tag(tasks,'outline')}</div><div class="screen-grid">{''.join(artboard(c) for c in codes)}</div></section>''' for slug,title,desc,codes,tasks in groups)
swatches=[('Teal chủ đạo','#06525c'),('Nền giao diện','#f7f9f8'),('Đã nhận / an toàn','#256346'),('Chờ / cần xem xét','#8d570a')]
design_system=f'''<section class="design-system" id="design-system"><div class="group-heading"><div><h2>Một hệ thiết kế cho cả cuốn sổ</h2><p>Chữ Việt rõ dấu, số tiền dễ đọc, trạng thái có biểu tượng và lời giải thích.</p></div>{tag('Tokens & components','outline')}</div><div class="token-grid">{''.join(f'<div class="token-card"><div class="token-swatch" style="background:{color}"></div><div class="token-description">{name}<code>{color.upper()}</code></div></div>' for name,color in swatches)}</div><div class="type-showcase"><div><div class="small muted">Be Vietnam Pro · Regular / Medium / Semibold</div><div class="sample top16">Ghi nợ, nhận tiền.<br>Rõ cả dấu, cả số.</div><p>Tiêu đề 23 px · Nội dung chính 18 px<br>Nhãn phụ 14 px · Chú thích 13 px</p></div><div><div class="small muted">Số tiền · Tabular numerals</div><div class="sample top16" style="font-size:40px">250.000 ₫</div><p>Số nguyên VND · Dấu chấm phân cách hàng nghìn<br>Nút chính 52 px · Khoảng cách theo thang 4 / 8 px</p></div></div><div class="component-strip">{btn('Lưu khoản nợ','','primary','plus')}{btn('Nhận tiền','','secondary','banknote')}{tag('Đã lưu','','smartphone')}{tag('Chưa gửi lên mạng','amber','clock-3')}{tag('Cần xem xét','red','circle-alert')}</div><p class="accessibility-line">Màu chỉ hỗ trợ nhận biết: mỗi trạng thái đều có chữ và biểu tượng. Số dư được ẩn mặc định; các quyết định sửa, gửi tin và khôi phục cần hành động rõ ràng.</p><div class="export-links"><a href="figma-all.html">{icon('layout-grid')}Mở đủ 22 khung để nhập Figma</a></div></section>'''
footer='<footer class="board-footer"><span>SenaHiHi · Bộ giao diện HCI · 12.12.2026</span><span>10 luồng / W01–W22 · <a href="HUONG-DAN.html">Cách dùng HTML trong Figma</a></span></footer>'
(ROOT/'index.html').write_text(document('Bộ giao diện mobile', '<a href="#counter" class="skip-link">Đến các màn hình</a>'+board_header+'<main id="top" class="board-main">'+board_groups+design_system+'</main>'+footer,'board'))
(ROOT/'figma-all.html').write_text(document('22 khung nhập Figma', '<main id="top"><h1 class="import-title">Sổ Chợ · 22 màn hình mobile</h1><p class="import-sub">390 × 844 px</p><div class="screen-grid">'+''.join(artboard(s['code']) for s in sorted(SCREENS,key=lambda x:x['code']))+'</div></main>','import-board'))

# Keep the optional HTML import payload in sync with the standalone gallery.
mcp_dir=ROOT/'mcp'
mcp_dir.mkdir(exist_ok=True)
(mcp_dir/'import.html').write_text((ROOT/'figma-all.html').read_text())

for s in SCREENS:
    (OUT/(s['code'].upper()+'.html')).write_text(document(s['title'],render(s), 'standalone'))

templates=''.join(f'<template id="template-{s["code"]}">{render(s)}</template>' for s in SCREENS)
scenario_buttons=[('01','Ghi nợ ở quầy','Tìm Bà Tư, ghi thêm 100.000 ₫','debt'),('02','Nhận tiền & đối chiếu','300.000 − 50.000 = 250.000 ₫','payment'),('03','Sửa một khoản ghi','Hiếu đề nghị, chủ sạp xem xét','correction'),('04','Hai máy sau mất mạng','Sổ của chú Bảy · Có ghi trùng không?','seafood'),('05','Nhắc hẹn riêng tư','Chọn cách nhắc, xem lại trước khi gửi','reminder'),('06','Tổng kết một ngày','Tiền bán, tiền đã thu và tổng nợ','summary')]
proto=f'''<a href="#app" class="skip-link">Đến ứng dụng</a><header class="proto-header">{brand}<span class="small">Bản mẫu tương tác · Dữ liệu hư cấu, chỉ lưu trên trình duyệt</span><a class="proto-back" href="index.html">{icon('layout-grid')}Bộ màn hình</a></header><main id="top" class="proto-shell"><aside class="proto-aside"><div class="board-eyebrow">SenaHiHi / Prototype</div><h1>Cuốn sổ quen.<br>Cách ghi mới.</h1><p>Chọn tình huống để thử.</p><div class="scenario-label">BẮT ĐẦU MỘT TÌNH HUỐNG</div>{''.join(f'<button class="scenario-button" type="button" data-scenario="{key}"><span class="scenario-number">{num}</span><span>{label}<span class="sub">{sub}</span></span></button>' for num,label,sub,key in scenario_buttons)}<div class="proto-settings"><div class="between"><span>Mạng mô phỏng</span><button type="button" id="toggle-network">Ngoại tuyến</button></div><div>PIN thử của Hiếu: <strong>1234</strong><br>PIN thử của chủ sạp: <strong>2468</strong></div><button type="button" id="reset-demo">Đặt lại dữ liệu tình huống</button></div></aside><div class="proto-stage"><div class="proto-frame-label"><span id="current-frame">W01 · Khách hàng</span><span>390 × 844</span></div><div id="app" aria-live="off">{render(bycode['w01'])}</div><p class="proto-disclaimer">Bản mẫu dùng để xem giao diện và thử luồng. Đồng bộ, quyền người dùng và gửi tin là minh họa; không kết nối dịch vụ thật.</p></div></main>{templates}<script id="screen-manifest" type="application/json">{json.dumps([{k:s[k] for k in ['code','title','scenario']} for s in SCREENS],ensure_ascii=False)}</script>'''
script='<script>'+ (ROOT/'prototype.js').read_text()+'</script>' if (ROOT/'prototype.js').exists() else ''
(ROOT/'prototype.html').write_text(document('Prototype sổ nợ',proto,'prototype-page',script))

guide='''<main style="max-width:860px;margin:auto;padding:48px 24px 80px"><a class="proto-back" href="index.html">Về bộ giao diện</a><h1 style="font-size:36px;color:var(--green);letter-spacing:-1.3px;margin:24px 0">Dùng HTML trong Figma</h1><p style="font-size:18px;line-height:1.8">Bộ này có 22 màn hình mobile, từ W01 đến W22. Mỗi màn là HTML, CSS và SVG thật; không phải ảnh chụp giao diện.</p><h2 style="margin:32px 0 16px">Chọn bản để nhập</h2><ol style="padding-left:24px;line-height:2"><li><strong>Nhập từng màn:</strong> mở thư mục <code>screens</code>, chọn tệp W01.html đến W22.html. Các tệp đã chứa CSS, font và icon.</li><li><strong>Nhập cả bộ để xem:</strong> dùng <a href="figma-all.html" style="text-decoration:underline">figma-all.html</a>. Không dùng frame bao cả bảng làm màn bắt đầu Prototype.</li><li><strong>Xem và chọn màn:</strong> mở <a href="index.html" style="text-decoration:underline">index.html</a>. Biểu tượng ở cạnh tên màn mở tệp riêng.</li></ol><h2 style="margin:32px 0 16px">Nếu Present đang hiện cả bảng trong điện thoại</h2><p style="line-height:1.9">Mở <a href="SUA-FIGMA.html" style="text-decoration:underline">tệp sửa bản Figma</a>, chép mã chạy trong Scripter. Mã tạo từng màn thành frame riêng, nối các nút chuyển màn và đặt W01 làm màn bắt đầu. JavaScript nhập số, tính nợ và lưu dữ liệu dùng trong <a href="prototype.html" style="text-decoration:underline">prototype HTML</a>.</p><h2 style="margin:32px 0 16px">Với công cụ HTML → Figma của bạn</h2><p style="line-height:1.9">Nếu công cụ nhận mã HTML, sao chép toàn bộ nội dung tệp của một màn. Nếu công cụ nhận tệp, chọn tệp HTML tương ứng. Nếu công cụ dùng tiện ích trình duyệt hoặc nhận URL, chạy máy chủ cục bộ rồi mở URL màn đó trong Chrome. Cách nhập cụ thể tùy công cụ và phiên bản bạn dùng.</p><pre style="background:#e7efea;padding:20px;border-radius:12px;overflow:auto;margin:20px 0;font-size:14px">cd &quot;/home/gyga/Project/Personal/UI UX/senahihi-html&quot;
python3 -m http.server 4173 --bind 127.0.0.1</pre><p style="line-height:1.9">Mở <a href="http://127.0.0.1:4173/figma-all.html" style="text-decoration:underline">http://127.0.0.1:4173/figma-all.html</a>. Để nhập một màn, mở ví dụ <code>http://127.0.0.1:4173/screens/W03.html</code>. Nếu công cụ không truy cập được localhost, dùng chế độ dán HTML hoặc tải tệp lên mà công cụ hỗ trợ.</p><h2 style="margin:32px 0 16px">Sau khi nhập</h2><p style="line-height:1.9">Đặt frame mobile 390 × 844. Cài font Be Vietnam Pro trên máy nếu Figma báo thiếu font. Kiểm tra ngắt dòng, icon và các vùng cuộn; từng công cụ có thể chuyển Auto Layout và các thuộc tính CSS khác nhau. Các liên kết prototype trong trình duyệt cần được nối lại bằng Figma Prototype nếu muốn thuyết trình trong Figma.</p><h2 style="margin:32px 0 16px">Phạm vi bản mẫu</h2><p style="line-height:1.9">Prototype có tìm khách, nhập tiền, ghi nợ và thu tiền bằng dữ liệu hư cấu lưu trên trình duyệt. Các màn khôi phục, đồng bộ, phân quyền và nhắc hẹn phục vụ đánh giá giao diện; không thay thế hệ thống Android hay dịch vụ máy chủ. Chưa có thử nghiệm người dùng để xác nhận mục tiêu 5 hoặc 8 giây.</p></main>'''
(ROOT/'HUONG-DAN.html').write_text(document('Hướng dẫn nhập Figma',guide))
(ROOT/'screen-manifest.json').write_text(json.dumps([{k:s[k] for k in ['code','title','scenario','actor','stall']} for s in SCREENS],ensure_ascii=False,indent=2))
print(f'Built {len(SCREENS)} self-contained screens + board + import sheet + prototype + guide.')
