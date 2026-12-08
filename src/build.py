import io
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
t=io.open('base.html',encoding='utf-8').read()
js=io.open('script.js',encoding='utf-8').read()
a=t.index('<script>')+len('<script>'); b=t.rindex('</script>')
t=t[:a]+"\n"+js+t[b:]
css='''.tip{margin:14px 0 4px;padding:12px 14px;border-radius:12px;background:var(--soft);font-size:15px;border-left:4px solid var(--rc)}
.okc{color:var(--ok)}.ngc{color:var(--ng)}.mid{color:#b06d00}
h2 small{font-size:13px;font-weight:400;color:var(--mut);margin-left:6px}
.ans{border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:10px 0}
.ans b{display:block;color:var(--rc);font-size:14px;margin-bottom:2px}
.ans p{margin:0;font-size:16px;font-weight:600}
.gloss{margin:12px 0;padding:12px 14px;border-radius:12px;background:var(--hl)}
.gloss p{margin:4px 0;font-size:14px}.gloss span{font-weight:700;margin-right:6px}
.prepbox{margin:12px 0;border:1px solid var(--line);border-radius:12px;padding:0 14px}
.prepbox>summary{padding:12px 0;font-weight:700;cursor:pointer}
.jump{position:sticky;top:calc(env(safe-area-inset-top,0px) + var(--hh,104px));z-index:4;background:var(--bg);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:8px 0}
.jump button{border:1px solid var(--line);background:var(--soft);border-radius:10px;padding:6px 4px;font-weight:700;min-height:44px}
.jump small{display:block;font-weight:400;font-size:12px;color:var(--mut)}
.stg2{scroll-margin-top:calc(var(--hh,104px) + 72px)}
.qc{border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:10px 0}
.opt{margin:8px 0}.opt>summary{cursor:pointer;color:var(--mut);font-size:14px;padding:6px 0}
.passbar{margin:10px 0;font-size:14px;color:var(--mut)}
.rec .row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);font-size:15px}
.sn{display:block;font-size:12px;color:var(--mut)}
.bs{display:flex;gap:4px}
.rb{width:42px;height:42px;border-radius:10px;border:1px solid var(--line);background:var(--bg);font-weight:700;font-size:17px}
.rb.o.on{background:var(--good);color:var(--ok);border-color:var(--ok)}
.rb.t.on{background:var(--hl);color:#b06d00;border-color:#b06d00}
.rb.x.on{background:var(--bad);color:var(--ng);border-color:var(--ng)}
.fbbox{border:2px solid var(--rc);border-radius:14px;padding:6px 14px 10px}
.fbline{padding:10px 0 4px;font-size:17px;font-weight:700}
.fbline small{display:block;font-size:12px;font-weight:600;color:var(--mut)}
.fq{display:block;font-size:15px;font-weight:600;margin-top:2px}
#rounds{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
#rounds::-webkit-scrollbar{display:none}
#rounds .chip{flex:none;white-space:nowrap;font-size:13px;padding:5px 11px;min-height:36px}
.steps{list-style:none;margin:14px 0 4px;padding:0;display:grid;gap:6px}
.steps li{display:flex;gap:10px;align-items:center;font-size:15px;font-weight:600}
.steps b{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--rc);color:var(--bg);font-size:14px}
.big{margin:14px 0 4px;padding:12px 14px;border-radius:12px;background:var(--hl);font-size:18px;font-weight:700;text-align:center}
.ban{margin:10px 0;padding:10px 12px;border-radius:10px;background:var(--bad);color:var(--ng);font-size:14px;font-weight:700}
.next{display:block;width:100%;margin:28px 0 8px;padding:16px;border-radius:14px;border:0;background:var(--rc);color:#fff;font-size:17px;font-weight:700;text-align:center}
.next.done{background:var(--soft);color:var(--mut)}
.sendbox{margin-top:28px;padding:4px 14px 12px;border:2px dashed var(--line);border-radius:14px}
.sendbox .next{margin:12px 0 6px;background:#0f2a5c}
.next:disabled{opacity:.45}
.sendok{margin:6px 0;color:var(--ok);font-weight:700}
.senderr{margin:6px 0;color:var(--ng);font-weight:700;font-size:14px}
.hint{font-size:14px;font-weight:400;color:var(--mut)}
.pchips{display:flex;gap:6px;flex-wrap:wrap;padding-bottom:6px}
.pchips button{border:1px solid var(--line);background:var(--soft);border-radius:10px;padding:6px 10px;font-size:13px;min-height:34px;text-align:left}
.pchips button.on{border-color:var(--rc);color:var(--rc);font-weight:700}
.pick{margin-top:24px}.pick button{display:flex;justify-content:space-between;align-items:center;width:100%;margin:10px 0;padding:18px;border-radius:14px;border:1px solid var(--line);background:var(--soft);font-size:20px}
.pick span{font-size:14px;color:var(--mut)}
'''
t=t.replace('</style>',css+'</style>',1)
d=io.open('data.json',encoding='utf-8').read()
s=t.replace('/*DATA*/null',d); io.open('../index.html','w',encoding='utf-8').write(s)
