import json,base64,sys,io,time,urllib.request,concurrent.futures as cf
sys.path.insert(0,'/tmp/nbench'); import vision2
KEY=open('/srv/norrie-data/anthropic.key').read().strip()
model=sys.argv[1]; mode=sys.argv[2] if len(sys.argv)>2 else ''
truth=json.load(open('/tmp/nbench/truth.json'))
def call(fn):
    b=base64.b64encode(open('/tmp/nbench/'+fn,'rb').read()).decode()
    d={'images':[{'media':'image/jpeg','data':b}],'mode':mode}
    p=vision2.payload(d,model)
    req=urllib.request.Request('https://api.anthropic.com/v1/messages',json.dumps(p).encode(),{'x-api-key':KEY,'anthropic-version':'2023-06-01','content-type':'application/json'})
    t0=time.time()
    try: o=json.load(urllib.request.urlopen(req,timeout=180))
    except urllib.error.HTTPError as e: return fn,{'err':e.read()[:300].decode()},0
    r=vision2.parse(vision2.text_of(o)) or {}
    return fn,r,round(time.time()-t0,1),o.get('usage',{})
with cf.ThreadPoolExecutor(5) as ex:
    res=list(ex.map(call,truth))
out={}
for x in res:
    fn,r,s=x[0],x[1],x[2]
    out[fn]={'truth':truth[fn]['truth'],'name':r.get('plain_name'),'kind':r.get('kind'),'conf':r.get('confidence_word'),'cands':[c.get('name') for c in r.get('candidates') or []],'secs':s,'err':r.get('err'),'usage':x[3] if len(x)>3 else None}
    print(fn,'|',r.get('plain_name') or r.get('err'),'|',r.get('kind'),'|',out[fn]['cands'][:3],'|',s,'s')
json.dump(out,open('/tmp/nbench/out_%s.json'%model,'w'),indent=1)
