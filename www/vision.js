/* Dr. Norrie's Geologist App — THE CAMERA ANSWER

   Photograph the specimen and get candidates back, with the features actually
   visible and — the useful part — the one physical test that would settle it.

   The camera is simply part of the app. It is not metered at the person using
   it, it never asks anybody for a key of their own, and when the allowance is
   spent it says so in plain words — the twenty-question determinative key goes
   on working, free and unlimited, because it is the more defensible method.

   A photograph cannot settle an identification and this never pretends it can. */
(function(){
"use strict";
if(window.NVISION)return;

var MAXPX=1092;                 /* images are billed by area; this is plenty */
var KEYSTORE='norrie.ownkey';

function iid(){try{return localStorage.getItem('norrie.iid')||'';}catch(e){return '';}}
function ownKey(){try{return localStorage.getItem(KEYSTORE)||'';}catch(e){return '';}}
function setOwnKey(k){try{k?localStorage.setItem(KEYSTORE,k):localStorage.removeItem(KEYSTORE);}catch(e){}}

/* ---------- shrink before sending: cheaper, faster, no worse ---------- */
function prepare(file){
  return new Promise(function(res,rej){
    var url=URL.createObjectURL(file), im=new Image();
    im.onload=function(){
      var s=Math.min(1,MAXPX/Math.max(im.width,im.height));
      var w=Math.round(im.width*s), h=Math.round(im.height*s);
      var c=document.createElement('canvas');c.width=w;c.height=h;
      c.getContext('2d').drawImage(im,0,0,w,h);
      URL.revokeObjectURL(url);
      var data=c.toDataURL('image/jpeg',0.85);
      res({b64:data.split(',')[1], media:'image/jpeg', w:w, h:h, preview:data});
    };
    im.onerror=function(){URL.revokeObjectURL(url);rej(new Error('that file is not a photograph'));};
    im.src=url;
  });
}

var SYSTEM=
 'You are helping a geologist identify a specimen from a photograph, inside an app '+
 'whose whole character is honest uncertainty.\n\n'+
 'RULES, which matter more than being helpful:\n'+
 '- A photograph cannot settle an identification. Never claim it can.\n'+
 '- Give two to four candidates with a percentage each, summing to about 100.\n'+
 '- For each, name the FEATURES YOU CAN ACTUALLY SEE that support it. If you cannot see a '+
 'feature, do not assert it.\n'+
 '- Name the ONE physical test that would best discriminate between your top two, and what '+
 'each result would mean. This is the most useful thing you can say.\n'+
 '- If the photograph is too poor to work from, say so plainly and say what a better one '+
 'would show. Do not guess to be pleasant.\n'+
 '- Scale is usually absent. Say so if it matters.\n'+
 '- Never mention being an AI, a model, or your own limitations beyond the specimen.\n\n'+
 'Reply as strict JSON, no prose outside it:\n'+
 '{"usable": true|false, "why_not": "...",\n'+
 ' "candidates": [{"name": "...", "percent": 55, "seen": "features visible in the photograph"}],\n'+
 ' "discriminating_test": {"test": "...", "if_yes": "...", "if_no": "..."},\n'+
 ' "note": "one short sentence, or empty"}';

function contextLine(mode){
  var unit='',lith='';
  if(window.NSENSE){
    var p=NSENSE.priors(), c=NSENSE.context();
    if(c){unit=c.name||'';lith=c.lith||'';}
    if(p&&p.surficial)unit='';        /* cover says nothing about the specimen */
  }
  var kind={min:'a mineral specimen',rock:'a rock specimen',gem:'a gemstone or cut stone',
            beach:'a beach or river find',met:'a suspected meteorite'}[mode]||'a geological specimen';
  var t='This is '+kind+'.';
  if(unit)t+='\n\nThe published geological map here shows: '+unit+(lith?' ('+lith+')':'')+
    '. Weight your candidates accordingly, but say so if the specimen plainly disagrees with '+
    'the map — float, veins, dykes and misplotted contacts are all ordinary.';
  return {text:t, unit:unit, lith:lith};
}

/* ---------- their own key: straight to Anthropic, never via our server ---------- */
function askDirect(img,mode,key){
  var ctx=contextLine(mode);
  return fetch('https://api.anthropic.com/v1/messages',{
    method:'POST',
    headers:{'content-type':'application/json','x-api-key':key,
             'anthropic-version':'2023-06-01',
             'anthropic-dangerous-direct-browser-access':'true'},
    body:JSON.stringify({model:'claude-sonnet-5',max_tokens:700,system:SYSTEM,
      messages:[{role:'user',content:[
        {type:'image',source:{type:'base64',media_type:img.media,data:img.b64}},
        {type:'text',text:ctx.text}]}]})
  }).then(function(r){
    return r.json().then(function(j){
      if(!r.ok)throw new Error((j.error&&j.error.message)||('http '+r.status));
      return j;
    });
  }).then(function(j){
    var txt='';
    try{txt=j.content[0].text;}catch(e){}
    return {result:parseJSON(txt), raw:txt, own:true};
  });
}
/* ---------- the gift: through our server, metered ---------- */
function askServer(img,mode){
  var ctx=contextLine(mode);
  return fetch('/api/vision',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:iid(),image:img.b64,media:img.media,mode:mode,
                         unit:ctx.unit,lith:ctx.lith})})
    .then(function(r){
      return r.json().then(function(j){
        if(r.status===429){var e=new Error(j.message||'resting');e.allowance=j;throw e;}
        if(!r.ok)throw new Error(j.detail||j.error||('http '+r.status));
        return j;
      });
    });
}
function parseJSON(t){
  if(!t)return null;
  try{
    var a=t.indexOf('{'), b=t.lastIndexOf('}');
    return (a>=0&&b>a)?JSON.parse(t.slice(a,b+1)):null;
  }catch(e){return null;}
}
function status(){
  return fetch('/api/ai/status?id='+encodeURIComponent(iid()))
    .then(function(r){return r.json();}).catch(function(){return {available:false};});
}
function ask(file,mode){
  return prepare(file).then(function(img){
    return askServer(img,mode).then(function(r){
      r.preview=img.preview;r.px=img.w+'×'+img.h;return r;});
  });
}

/* An earlier build asked a heavy user to paste an Anthropic key of their own.
   That is not how an app should ever behave, and any key left behind by it is
   a credential sitting in a phone for no reason. Drop it on load. */
try{localStorage.removeItem(KEYSTORE);}catch(e){}

/* ---------- the record, beside the reading ----------
   The photograph proposes a name. The numbers come from the registry carried in
   the app — 6,363 species, offline — never from the model that read the picture.
   A name the registry does not hold shows nothing at all. */
var REG=null,regWait=null;
function registry(){
  if(REG)return Promise.resolve(REG);
  if(!regWait)regWait=fetch('/minerals.json').then(function(r){return r.json();})
    .then(function(j){REG={};j.minerals.forEach(function(m){REG[m.n.toLowerCase()]=m;});return REG;});
  return regWait;
}
function attachRegistry(root){
  if(!root)return;
  var slots=root.querySelectorAll('.fromreg');
  if(!slots.length)return;
  registry().then(function(reg){
    slots.forEach(function(el){
      var name=decodeURIComponent(el.dataset.n||'').trim();
      /* "Quartz (var. amethyst)" and "Quartz, milky" both mean quartz */
      var tries=[name, name.replace(/\s*\(.*$/,''), name.split(/[,\u2014-]/)[0]]
        .map(function(x){return String(x).trim().toLowerCase();});
      var m=null;
      for(var i=0;i<tries.length&&!m;i++)if(tries[i])m=reg[tries[i]];
      if(!m)return;
      var bits=[];
      if(m.h)bits.push('Mohs '+(m.h[0]===m.h[1]?m.h[0]:m.h[0]+'\u2013'+m.h[1]));
      if(m.x)bits.push(esc(m.x).toLowerCase());
      if(m.f)bits.push(m.f);
      if(!bits.length)return;
      el.innerHTML='<div class="hint" style="margin-top:4px;border-left:2px solid var(--line);'+
        'padding-left:8px">'+bits.join(' \u00b7 ')+
        '<br><b>from the registry</b>, not from the photograph</div>';
    });
  }).catch(function(){});
}

window.NVISION={
  ask:ask, status:status, prepare:prepare, attachRegistry:attachRegistry,
  ownKey:ownKey, setOwnKey:setOwnKey, parseJSON:parseJSON,
  render:function(r){
    /* one place that turns a result into honest HTML */
    var d=r.result;
    if(!d)return '<p class="hint">The answer came back in a shape I could not read. '+
      'Try once more, or use the questions below.</p>';
    if(d.usable===false)
      return '<div style="border-left:3px solid var(--oxide);padding-left:11px">'+
        '<div style="font-size:15px">This photograph is not enough to work from.</div>'+
        '<p class="hint" style="margin-top:5px">'+esc(d.why_not||'')+'</p></div>';
    var cs=(d.candidates||[]).slice(0,4);
    var out='<div class="k" style="margin-bottom:6px">From the photograph</div>';
    out+=cs.map(function(c){
      var pct=Math.max(0,Math.min(100,+c.percent||0));
      return '<div style="margin-bottom:10px">'+
        '<div style="display:flex;justify-content:space-between;gap:8px;font-size:15px">'+
          '<b>'+esc(c.name)+'</b><span style="font-family:var(--mono);font-size:13px">'+
          pct.toFixed(0)+'%</span></div>'+
        '<div style="height:5px;background:var(--lift);border-radius:3px;overflow:hidden;margin:3px 0 4px">'+
          '<i style="display:block;height:100%;width:'+pct+'%;background:var(--gold)"></i></div>'+
        '<div class="hint">'+esc(c.seen||'')+'</div>'+
        '<div class="fromreg" data-n="'+encodeURIComponent(c.name||'')+'"></div></div>';
    }).join('');
    if(d.discriminating_test&&d.discriminating_test.test){
      var t=d.discriminating_test;
      out+='<div style="border-left:3px solid var(--green);padding-left:11px;margin-top:12px">'+
        '<div class="k" style="color:var(--green)">The test that would settle it</div>'+
        '<div style="font-size:15px;margin-top:3px">'+esc(t.test)+'</div>'+
        '<p class="hint" style="margin-top:5px"><b>If it does:</b> '+esc(t.if_yes||'')+
        '<br><b>If it does not:</b> '+esc(t.if_no||'')+'</p></div>';
    }
    if(d.note)out+='<p class="hint" style="margin-top:9px">'+esc(d.note)+'</p>';
    out+='<p class="hint" style="margin-top:11px;border-top:1px solid var(--line);padding-top:9px">'+
      '<b>A photograph cannot settle an identification.</b> This is a reading of what is visible, '+
      'not a determination — the questions below, and the test above, are what actually decide it.'+
      (r.own?' Answered with your own key.':'')+'</p>';
    return out;
  }
};
function esc(s){return String(s==null?'':s).replace(/[<>&]/g,function(c){
  return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c];});}
})();
