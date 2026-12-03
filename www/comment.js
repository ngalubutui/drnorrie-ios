/* Dr. Norrie's Geologist App — SAY SOMETHING
   A note attached to the instrument it is about.

   Reviewing should cost a tap, not an evening. Writing "the streak test on the
   third screen of the mineral key is wrong" in an e-mail is work; pressing a
   button while looking at that screen is not.

   It carries the page, the version and the language automatically, so nobody has
   to describe where they were. Position is NOT sent unless the writer ticks the
   box, because position is field data and field data stays on the phone.

   If there is no signal the note waits on the phone and goes when there is.   */
(function(){
"use strict";
if(window.NSAY)return;

var Q='norrie.comments.queue', WHO='norrie.comments.who';
function queue(){try{return JSON.parse(localStorage.getItem(Q)||'[]');}catch(e){return [];}}
function setQueue(a){try{localStorage.setItem(Q,JSON.stringify(a.slice(-50)));}catch(e){}}
function who(){try{return JSON.parse(localStorage.getItem(WHO)||'null');}catch(e){return null;}}
function setWho(w){try{localStorage.setItem(WHO,JSON.stringify(w));}catch(e){}}

function context(includePos){
  var c={
    page:(location.pathname||'/'),
    title:(document.title||'').slice(0,80),
    lang:(navigator.language||''),
    standalone:(window.matchMedia('(display-mode: standalone)').matches||
                window.navigator.standalone===true)?1:0,
    when:new Date().toISOString()
  };
  try{c.id=localStorage.getItem('norrie.iid')||'';}catch(e){}
  try{
    var v=document.querySelector('meta[name=app-version]');
    c.version=v?v.content:'';
  }catch(e){}
  /* a little of what was on screen, so a note is actionable without a screenshot */
  try{
    if(window.NSENSE){
      var d=NSENSE.day();
      if(d)c.state={marks:d.marksToday,readings:d.planesToday,
                    walked:Math.round(d.walked||0),anchors:(d.anchors||[]).length};
      var p=NSENSE.priors();
      if(p)c.unit=(p.unit||'')+(p.lith?' · '+p.lith:'');
    }
    var last=JSON.parse(localStorage.getItem('norrie.lastId')||'null');
    if(last)c.lastIdentified=last.name;
  }catch(e){}
  if(includePos&&window.NMARK){
    var pos=NMARK.pos();
    if(pos)c.pos={lat:+pos.lat.toFixed(5),lon:+pos.lon.toFixed(5),acc:+pos.acc.toFixed(1)};
  }
  return c;
}

function send(entry){
  return fetch('/api/comment',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(entry),keepalive:true})
    .then(function(r){ if(!r.ok)throw new Error('http '+r.status); return r.json(); });
}
function flush(){
  var q=queue();
  if(!q.length)return Promise.resolve(0);
  var sent=0;
  return q.reduce(function(chain,e){
    return chain.then(function(){
      return send(e).then(function(){sent++;}).catch(function(){throw new Error('stop');});
    });
  },Promise.resolve()).then(function(){
    setQueue([]); return sent;
  }).catch(function(){
    setQueue(q.slice(sent)); return sent;
  });
}

/* ---------------- the sheet ---------------- */
var btn=null, sheet=null;
function build(){
  if(btn)return;
  var css=document.createElement('style');
  css.textContent=
  '#nsayBtn{direction:ltr;text-align:left;position:fixed;right:16px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:8985;'+
  'width:44px;height:44px;border-radius:50%;border:1px solid #2A3438;background:rgba(21,27,30,.94);'+
  'color:#98A29C;cursor:pointer;display:flex;align-items:center;justify-content:center;'+
  'box-shadow:0 4px 16px rgba(0,0,0,.45);padding:0}'+
  '#nsayBtn:active{border-color:#5CAA86;color:#5CAA86}'+
  '#nsayBtn svg{width:20px;height:20px}'+
  '#nsayWrap{position:fixed;inset:0;z-index:8986;background:rgba(6,9,10,.74);display:none;'+
  'align-items:flex-end;justify-content:center}'+
  '#nsayWrap.on{display:flex}'+
  '#nsaySheet{direction:ltr;text-align:left;width:100%;max-width:600px;background:#151B1E;border:1px solid #2A3438;border-bottom:0;'+
  'border-radius:18px 18px 0 0;padding:18px 16px calc(20px + env(safe-area-inset-bottom));'+
  'max-height:88vh;overflow-y:auto;font-family:system-ui,-apple-system,sans-serif;color:#ECE9DE}'+
  '#nsaySheet h3{font-family:Bahnschrift,"Arial Narrow",sans-serif;font-size:21px;margin:0 0 3px}'+
  '#nsaySheet .sub{font-size:13px;color:#69736E;line-height:1.5;margin-bottom:13px}'+
  '#nsaySheet label{display:flex;flex-direction:column;gap:4px;margin-bottom:11px}'+
  '#nsaySheet label span{font-family:ui-monospace,monospace;font-size:9.5px;letter-spacing:.1em;'+
  'text-transform:uppercase;color:#69736E}'+
  '#nsaySheet input,#nsaySheet textarea,#nsaySheet select{width:100%;background:#1E272B;'+
  'border:1px solid #2A3438;border-radius:9px;color:#ECE9DE;font-family:inherit;font-size:15px;padding:11px}'+
  '#nsaySheet textarea{min-height:120px;resize:vertical;line-height:1.5}'+
  '.nsayKind{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:12px}'+
  '.nsayKind button{padding:11px 8px;border-radius:9px;border:1px solid #2A3438;background:transparent;'+
  'color:#98A29C;font-family:inherit;font-size:13px;cursor:pointer;text-align:left;line-height:1.3}'+
  '.nsayKind button.on{border-color:#5CAA86;background:rgba(92,170,134,.12);color:#ECE9DE}'+
  '#nsaySend{width:100%;padding:14px;border-radius:11px;border:0;background:#5CAA86;color:#08120D;'+
  'font-family:Bahnschrift,"Arial Narrow",sans-serif;font-size:16px;cursor:pointer;margin-top:2px}'+
  '#nsayCancel{width:100%;padding:11px;border-radius:10px;border:1px solid #2A3438;background:transparent;'+
  'color:#69736E;font-family:inherit;font-size:14px;cursor:pointer;margin-top:8px}'+
  '.nsayCtx{font-size:12px;color:#69736E;line-height:1.55;border-top:1px solid #2A3438;'+
  'padding-top:11px;margin-top:4px}'+
  '.nsayCtx b{color:#98A29C}'+
  '.nsayTick{display:flex;gap:9px;align-items:flex-start;font-size:13px;color:#98A29C;'+
  'line-height:1.45;margin:2px 0 12px;cursor:pointer}'+
  '.nsayTick input{width:auto;flex:none;margin-top:2px}'+
  '@media print{#nsayBtn,#nsayWrap{display:none!important}}';
  document.head.appendChild(css);

  btn=document.createElement('button');
  btn.id='nsayBtn';
  btn.title='Say something about this screen';
  btn.setAttribute('aria-label','Say something about this screen');
  btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" '+
    'stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 '+
    '9.9 9.9 0 0 1-4-.9L3 21l1.9-4.6A8.4 8.4 0 0 1 4 11.5a8.4 8.4 0 0 1 8.5-8.4h.5a8.4 8.4 0 0 1 8 8z"/>'+
    '<path d="M12 8v4M12 15.5h.01"/></svg>';
  btn.onclick=open;
  document.body.appendChild(btn);

  sheet=document.createElement('div');
  sheet.id='nsayWrap';
  sheet.innerHTML='<div id="nsaySheet"></div>';
  sheet.onclick=function(e){ if(e.target===sheet)close(); };
  document.body.appendChild(sheet);
}
function esc(s){return String(s==null?'':s).replace(/[<>&"]/g,function(c){
  return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c];});}

var kind='wrong';
function open(){
  var w=who()||{};
  var c=context(false);
  var el=sheet.querySelector('#nsaySheet');
  el.innerHTML=
    '<h3>Say something about this screen</h3>'+
    '<p class="sub">You are on <b style="color:#98A29C">'+esc(c.title||c.page)+'</b>. '+
    'It carries that with your note, so you never have to describe where you were.</p>'+
    '<div class="nsayKind">'+
      '<button data-k="wrong">Something is <b>wrong</b><br><span style="font-size:11px;color:#69736E">'+
        'a value, a term, a symbol</span></button>'+
      '<button data-k="missing">Something is <b>missing</b><br><span style="font-size:11px;color:#69736E">'+
        'a test, a field, a unit</span></button>'+
      '<button data-k="unclear">It is <b>unclear</b><br><span style="font-size:11px;color:#69736E">'+
        'wording, layout, order</span></button>'+
      '<button data-k="good">This <b>works well</b><br><span style="font-size:11px;color:#69736E">'+
        'worth keeping as it is</span></button>'+
    '</div>'+
    '<label><span>What would you say?</span><textarea id="nsayText" '+
      'placeholder="In her own words. Short is fine."></textarea></label>'+
    '<label class="nsayTick"><input type="checkbox" id="nsayPos">'+
      '<span>Include where I am standing. <b style="color:#69736E">Only tick this if the note is about '+
      'the map or the geology — otherwise your position stays on the phone.</b></span></label>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
      '<label><span>Name, if you like</span><input id="nsayName" value="'+esc(w.name||'')+'" '+
        'placeholder="optional"></label>'+
      '<label><span>You are a…</span><select id="nsayRole">'+
        ['','geologist','student','teacher','engineer','enthusiast','other'].map(function(r){
          return '<option value="'+r+'"'+(w.role===r?' selected':'')+'>'+(r||'rather not say')+'</option>';
        }).join('')+'</select></label>'+
    '</div>'+
    '<button id="nsaySend">Send it</button>'+
    '<button id="nsayCancel">Not now</button>'+
    '<p class="nsayCtx">Sent with your note: the page, the app version, your language, and a count of '+
    'what you recorded today. <b>Not sent:</b> your journal, your trail, your photographs, your '+
    'measurements, or your position unless you tick the box above. '+
    '<span id="nsayQ"></span></p>';

  el.querySelectorAll('[data-k]').forEach(function(b){
    if(b.dataset.k===kind)b.classList.add('on');
    b.onclick=function(){
      el.querySelectorAll('[data-k]').forEach(function(x){x.classList.remove('on');});
      b.classList.add('on'); kind=b.dataset.k;
    };
  });
  var q=queue().length;
  if(q)el.querySelector('#nsayQ').innerHTML='<b style="color:#E58B4E">'+q+' earlier note'+
    (q>1?'s are':' is')+' still waiting for a signal.</b>';
  el.querySelector('#nsayCancel').onclick=close;
  el.querySelector('#nsaySend').onclick=submit;
  sheet.classList.add('on');
  setTimeout(function(){var t=el.querySelector('#nsayText'); if(t)t.focus();},120);
}
function close(){sheet.classList.remove('on');}

function submit(){
  var el=sheet.querySelector('#nsaySheet');
  var text=(el.querySelector('#nsayText').value||'').trim();
  var b=el.querySelector('#nsaySend');
  if(!text){b.textContent='Write a line first';setTimeout(function(){b.textContent='Send it';},1600);return;}
  var name=(el.querySelector('#nsayName').value||'').trim().slice(0,60);
  var role=el.querySelector('#nsayRole').value;
  setWho({name:name,role:role});
  var entry=Object.assign({kind:kind,text:text.slice(0,4000),name:name,role:role},
                          context(el.querySelector('#nsayPos').checked));
  b.textContent='Sending…';
  send(entry).then(function(){
    b.textContent='Thank you ✓';
    flush();
    setTimeout(function(){close();b.textContent='Send it';},1100);
  }).catch(function(){
    var q=queue(); q.push(entry); setQueue(q);
    b.textContent='Saved — it will go when you have signal';
    setTimeout(function(){close();b.textContent='Send it';},1900);
  });
}

window.NSAY={open:open, flush:flush, queued:function(){return queue().length;}};

function boot(){
  build();
  if(navigator.onLine)flush();
  window.addEventListener('online',flush);
  document.addEventListener('visibilitychange',function(){
    if(!document.hidden&&navigator.onLine)flush();
  });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();
})();
