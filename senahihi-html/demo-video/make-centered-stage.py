from pathlib import Path

root=Path(__file__).resolve().parent
source=(root/'stage-edited.html').read_text()
overrides='''<style>
.device{left:765px;top:32px;width:390px;height:844px;border-radius:25px}
.device iframe{transform:scale(1)}
.brand{left:70px;top:42px;font-size:24px}.brand-mark{width:42px;height:42px}.brand-mark img{width:25px;height:25px}
.edition{right:70px;top:36px;font-size:12px}
.copy{left:140px;top:917px;width:1640px;text-align:center}
.eyebrow{font-size:12px;line-height:1.4;letter-spacing:1.5px;margin:0 0 5px}
.headline{font-size:34px;line-height:1.1;letter-spacing:-.9px;max-width:none;margin:0}
.headline .title-line{display:inline-block;white-space:nowrap}.headline .title-line+.title-line{margin-left:.25em}
.explanation{font-size:20px;line-height:1.35;letter-spacing:-.15px;max-width:1580px;margin:8px auto 0}
.proof{font-size:16px;line-height:1.4;max-width:1580px;min-height:0;margin:5px auto 0;border:0;padding:0;color:#40585c}
.chapters{display:none}.timeline{left:760px;bottom:12px;width:400px;height:3px}
.foot{left:70px;bottom:16px;font-size:11px;max-width:620px}
.chapterfx.active{justify-content:center;gap:70px}.chapterfx .fx-number{margin-left:0}.chapterfx .fx-label{margin-left:0}
@keyframes phoneIn{from{opacity:.4;translate:0 24px}to{opacity:1;translate:0 0}}
@keyframes panelCircle{0%{clip-path:circle(0% at 50% 45%)}34%,64%{clip-path:circle(160% at 50% 45%)}100%{clip-path:circle(0% at 50% 45%)}}
</style>'''
(root/'stage-centered.html').write_text(source.replace('</body>',overrides+'\n</body>'))
print('Built centered phone layout with English captions below the app.')
