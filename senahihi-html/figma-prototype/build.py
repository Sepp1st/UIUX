"""Generate a standalone script usable in Scripter or as a development plugin."""
from pathlib import Path
import html
import json

ROOT=Path(__file__).resolve().parent
def js_json(value):
    # Use plain hex for the pasted payload. LZW codes fit in four digits.
    # The decoded ASCII is JSON data, never executable code.
    raw=json.dumps(value,ensure_ascii=True,separators=(',',':'))
    table={chr(i):i for i in range(128)}
    codes=[]
    word=''
    for char in raw:
        pair=word+char
        if pair in table:
            word=pair
            continue
        codes.append(f'{table[word]:04x}')
        if len(table)<65536:
            table[pair]=len(table)
        word=char
    if word:
        codes.append(f'{table[word]:04x}')
    data=''.join(codes)
    lines=[json.dumps(data[i:i+512]) for i in range(0,len(data),512)]
    return 'JSON.parse(soChoUnpack([\n'+',\n'.join(lines)+f'\n].join(""),{len(raw)}))'

unpack="""function soChoUnpack(hex, expectedLength) {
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
"""
controls=json.loads((ROOT/'screen-controls.json').read_text())
import_state=json.loads((ROOT.parent/'html-to-design-import.json').read_text())
# These are fixed-state demonstration transitions, not browser data processing.
routes={
    'customer:tu':'w02', 'new-debt':'w03', 'new-payment':'w07',
    'save-debt':'w05', 'save-payment':'w08', 'use-details':'w03',
    'finish':'w01', 'retry-save':'w05', 'keep-draft':'w01',
    'discard-draft':'w02', 'close-private':'w02',
    'propose-correction':'w19', 'approve-correction':'w19',
    'reject-correction':'w19', 'defer-correction':'w19',
    'switch-operator':'w01', 'keep-both':'w12', 'mark-duplicate':'w12',
    'defer-conflict':'w12', 'reminder-choice':'w22',
    'dismiss-reminder':'w19', 'keep-reminder-draft':'w19',
    'in-person-reminder':'w19', 'edit-message':'w15', 'create-customer':'w02',
}
screens=[]
unwired=[]
self_links=[]
for screen in controls:
    links=[]
    nav_index=0
    for control in screen['controls']:
        action=control['action']
        dest=action[3:] if action.startswith('go:') else routes.get(action)
        if dest:
            assert dest in {s['code'] for s in controls},dest
            link={**control,'to':dest,'key':f"{screen['code']}:{nav_index}"}
            nav_index+=1
            if dest==screen['code']:
                self_links.append({'screen':screen['code'],**link})
            else:
                links.append(link)
        else:
            unwired.append({'screen':screen['code'],**control})
    screens.append({'code':screen['code'],'title':screen['title'],'links':links})
config={'importNodeId':import_state['figma_node']['id'],'screens':screens,'starts':[
    {'code':'w01','name':'Bắt đầu'}, {'code':'w06','name':'Thử lại khi lỗi lưu'},
    {'code':'w09','name':'Sửa khoản ghi'}, {'code':'w11','name':'Đổi người ghi'},
    {'code':'w12','name':'Đồng bộ'}, {'code':'w14','name':'Nhắc trả tiền'},
    {'code':'w16','name':'Hôm nay'}, {'code':'w17','name':'Sao lưu'},
]}
(ROOT/'navigation-map.json').write_text(json.dumps(config,ensure_ascii=False,indent=2)+'\n')
(ROOT/'controls-without-navigation.json').write_text(json.dumps(unwired,ensure_ascii=False,indent=2)+'\n')
(ROOT/'inactive-self-links.json').write_text(json.dumps(self_links,ensure_ascii=False,indent=2)+'\n')
core=(ROOT/'connect-core.js').read_text()
common=core+'\nconst senaHiHiConfig='+json.dumps(config,ensure_ascii=False,separators=(',',':'))+';\n'
script=common+'connectSenaHiHi(figma,senaHiHiConfig).then(()=>figma.closePlugin()).catch(error=>{console.error(error);figma.closePlugin(error.message);});\n'
(ROOT/'connect.js').write_text(script)
# Scripter wraps its editor content in an async function. Await the work so its
# script completion/cleanup happens after the last native Figma reaction is set.
scripter=common+'await connectSenaHiHi(figma,senaHiHiConfig);\n'
(ROOT/'scripter-legacy.js').write_text(scripter)
# A direct native drawing path repairs imports whose phone frames look empty.
# It takes its content from measured HTML, not from the existing Figma frame.
scenes=json.loads((ROOT/'native-scenes.json').read_text())
def validate_layer_names(node, location):
    if not isinstance(node.get('name'),str) or not node['name'].strip():
        raise TypeError(f'{location}: layer name must be a nonempty string')
    for index,child in enumerate(node.get('children',[])):
        validate_layer_names(child,f'{location}/{index}')
for scene in scenes:
    validate_layer_names(scene['root'],scene['code'])
native_core='// So Cho v3.2 | Scripter | start\n'+unpack+(ROOT/'native-core.js').read_text().split("if(typeof module!==")[0]
native=native_core+'\nconst senaHiHiConfig='+js_json(config)+';\n'
native+='const senaHiHiScenes='+js_json(scenes)+';\n'
scripter=native+'''try {
  const result=await rebuildSenaHiHi(figma,senaHiHiConfig,senaHiHiScenes);
  if(typeof print==='function')print('SenaHiHi đã hoàn tất',result);
} catch(error) {
  const detail=senaHiHiErrorText(error);
  figma.notify(detail,{error:true,timeout:20000});
  throw Error(detail);
}
'''
scripter+='// So Cho v3.2 | end of 22 screens\n'
(ROOT/'scripter.js').write_text(scripter)
rewire=native_core+'\nconst senaHiHiConfig='+js_json(config)+';\n'
rewire+='''try {
  const result=await rebuildSenaHiHi(figma,senaHiHiConfig,[],{onlyWire:true});
  if(typeof print==='function')print('SenaHiHi đã nối xong',result);
} catch(error) {
  const detail=senaHiHiErrorText(error);
  figma.notify(detail,{error:true,timeout:20000});
  throw Error(detail);
}
'''
rewire+='// So Cho v3.2 | end of links\n'
(ROOT/'scripter-rewire.js').write_text(rewire)
(ROOT/'connect.js').write_text(native+'rebuildSenaHiHi(figma,senaHiHiConfig,senaHiHiScenes).then(()=>figma.closePlugin()).catch(e=>figma.closePlugin(senaHiHiErrorText(e)));\n')
manifest={'name':'Sổ Chợ · Dựng 22 màn và nối nút','id':'senahihi-native-prototype-local',
          'api':'1.0.0','main':'connect.js','editorType':['figma'],
          'documentAccess':'dynamic-page','networkAccess':{'allowedDomains':['none']}}
(ROOT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
handoff='''<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nhập Sổ Chợ vào Figma</title>
<style>*{box-sizing:border-box}body{margin:0;background:#f7f9f8;color:#172e32;font:17px/1.65 system-ui,sans-serif}main{max-width:760px;margin:56px auto;padding:0 24px 64px}a{color:#06525c;text-underline-offset:4px}h1{font-size:38px;line-height:1.2;letter-spacing:-1.3px;margin:12px 0 18px}h2{font-size:20px;margin:0 0 6px}p{margin:8px 0;color:#40585c}.brand{color:#06525c;font-weight:650}ol{list-style:none;padding:0;margin:36px 0;counter-reset:steps}li{counter-increment:steps;display:grid;grid-template-columns:40px 1fr;gap:16px;padding:22px 0;border-top:1px solid #dce5e3}li:before{content:"0" counter(steps);font-size:14px;color:#06525c;margin-top:3px}button{font:inherit;background:#06525c;color:white;border:0;border-radius:12px;padding:13px 22px;cursor:pointer;margin:12px 0}button:focus-visible,a:focus-visible,textarea:focus-visible{outline:3px solid #2a8290;outline-offset:4px}button:hover{background:#03434c}#status{min-height:28px;color:#06525c;font-size:15px}details{margin-top:32px}summary{cursor:pointer;color:#06525c}textarea{width:100%;min-height:260px;font:12px/1.6 ui-monospace,monospace;border:1px solid #bccdca;border-radius:8px;padding:16px;margin-top:12px;background:white}.finish{background:#e9f3ef;padding:18px 22px;border-radius:12px}.small{font-size:14px;margin-top:24px}strong{color:#172e32}@media(max-width:500px){main{margin-top:28px}h1{font-size:32px}}</style></head><body><main>
<div class="brand">Sổ Chợ · Nhóm SenaHiHi · v3.2</div><h1>Dựng lại nội dung.<br>Nối các nút chuyển màn.</h1><p>Mã tạo một bộ v3.2 riêng bên cạnh bản cũ. Chạy lại trên cùng trang sẽ mở lại bộ v3.2 hoặc nối tiếp các nút đang dở.</p>
<ol><li><div><h2>Mở Scripter trong file Figma</h2><p>Mở <a href="https://www.figma.com/community/plugin/757836922707087381/scripter" target="_blank" rel="noopener">plugin Scripter</a>, trong trang Figma muốn nhập. Bạn có thể dùng trang trống.</p></div></li>
<li><div><h2>Sao chép mã nhập Figma</h2><p>Mã có sẵn nội dung của 22 màn hình. Chạy trong file Figma đang mở, không cần chọn section nguồn.</p><button id="copy" type="button">Sao chép mã nhập Figma</button><div id="status" role="status"></div></div></li>
<li><div><h2>Thay mã cũ và chạy</h2><p>Tạo script trống bằng nút <strong>+</strong>. Dán mã từ nút sao chép ở trên. Kiểm tra dòng đầu có <strong>So Cho v3.2</strong> rồi bấm <strong>Run ▶</strong>.</p><p>Mã sẽ báo “Đã bắt đầu Sổ Chợ”, rồi hiện tiến độ từng bước. Khi xong sẽ báo “Đã dựng đủ nội dung và nối 119 nút”. Nếu tải font hoặc nối một nút chờ quá 15 giây, mã sẽ báo tên bước bị kẹt.</p></div></li></ol>
<div class="finish">Mã sẽ chọn sẵn <strong>W01 · Khách hàng</strong> trong section <strong>Sổ Chợ · 22 màn · v3.2</strong>. Đóng Scripter rồi bấm <strong>Present ▶</strong>.</div>
<p class="small">Bản Figma nối các màn dùng dữ liệu mẫu cố định. Để nhập số, tính nợ và thử lưu dữ liệu, mở <a href="prototype.html">prototype HTML</a>. Mã đã kiểm tra bằng mô phỏng API; chưa chạy trong file Figma của bạn.</p>
<details><summary>Xem mã</summary><textarea id="code" readonly aria-label="Mã nối Prototype Figma">SCRIPT_PLACEHOLDER</textarea></details>
<p class="small"><a href="index.html">Về bộ giao diện</a></p></main><script>document.querySelector('#copy').addEventListener('click',async()=>{const el=document.querySelector('#code'),status=document.querySelector('#status');try{await navigator.clipboard.writeText(el.value);status.textContent='Đã sao chép. Dán vào Scripter rồi bấm Run.';}catch{el.closest('details').open=true;el.focus();el.select();status.textContent='Nhấn Ctrl+C để chép đoạn mã đã chọn.';}});</script></body></html>'''
handoff=handoff.replace('SenaHiHi · 22 màn hình · Câu chữ rút gọn',html.escape(import_state['name']))
handoff=handoff.replace('nối 119 nút',f"nối {sum(len(s['links']) for s in screens)} nút")
(ROOT.parent/'SUA-FIGMA.html').write_text(handoff.replace('SCRIPT_PLACEHOLDER',html.escape(scripter)))
rewire_handoff=handoff.replace('<h1>Dựng lại nội dung.<br>Nối các nút chuyển màn.</h1>','<h1>Nối tiếp các nút.<br>Giữ nguyên 22 màn.</h1>')
rewire_handoff=rewire_handoff.replace('Mã tạo một bộ v3.2 riêng bên cạnh bản cũ. Chạy lại trên cùng trang sẽ mở lại bộ v3.2 hoặc nối tiếp các nút đang dở.','Chỉ dùng khi đã tạo đủ 22 màn v3.2. Để nhập giao diện mới, dùng <a href="SUA-FIGMA.html">mã đầy đủ</a>.')
rewire_handoff=rewire_handoff.replace('Mã có sẵn nội dung của 22 màn hình. Chạy trong file Figma đang mở, không cần chọn section nguồn.','Mở đúng file Figma đang có section Sổ Chợ · 22 màn · v3.2. Mã này chỉ nối nút trên các màn đã dựng.')
rewire_handoff=rewire_handoff.replace('Sao chép mã nhập Figma','Sao chép mã nối tiếp')

(ROOT.parent/'NOI-NUT-FIGMA.html').write_text(rewire_handoff.replace('SCRIPT_PLACEHOLDER',html.escape(rewire)))
print(f"Built 22 frames, {sum(len(s['links']) for s in screens)} navigation hotspots; {len(unwired)} controls require browser behavior.")
