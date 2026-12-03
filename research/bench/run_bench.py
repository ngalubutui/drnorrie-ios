import json,base64,sys,urllib.request,time,io
from PIL import Image
mode=sys.argv[1]; tag=sys.argv[2]; url=sys.argv[3] if len(sys.argv)>3 else 'https://drnorrie.org/api/vision'
truth=json.load(open('truth.json')); out={}
for fn,t in truth.items():
    im=Image.open(fn).convert('RGB'); im.thumbnail((1092,1092)); b=io.BytesIO(); im.save(b,'JPEG',quality=85)
    body={'id':'bench-claude-'+tag,'image':base64.b64encode(b.getvalue()).decode(),'media':'image/jpeg','mode':mode}
    t0=time.time()
    try:
        r=json.load(urllib.request.urlopen(urllib.request.Request(url,json.dumps(body).encode(),{'Content-Type':'application/json'}),timeout=120))
    except Exception as e: r={'error':str(e)}
    res=r.get('result') or {}
    c=res.get('candidates') or []
    top=(res.get('plain_name') or (c[0]['name'] if c else ''))
    names=' | '.join(x.get('name','')+' '+str(x.get('percent','')) for x in c)
    out[fn]={'truth':t['truth'],'top':top,'all':names,'secs':round(time.time()-t0,1),'kind':res.get('kind')}
    print(fn, '=>', top, '||', names[:120], out[fn]['secs'],'s', flush=True)
json.dump(out,open(f'result_{tag}.json','w'),indent=1)
