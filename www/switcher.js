/* Dr. Norrie's Geologist App — THE INSTRUMENT SWITCHER

   Twenty-six instruments, and until now the only way between any two of them was
   back to the hub and down the list. That is not how anything with a lot of tools
   works: the tool's own name is the control, and pressing it shows you the others
   — their proper names, and one line each on what they do.

   So the title of every instrument becomes a dropdown. It carries the whole list,
   grouped as the hub groups them, with search over everything the app says (the
   index in find.json — 4,000 terms lifted out of the instruments themselves, so
   "jarosite", "Atterberg" and "erethism" find their instrument even though nobody
   wrote a phrase for them), and the five you used last.

   It loads on every page beside mark.js, weighs nothing until it is opened, and
   works with no signal. */
(function(){
"use strict";
if(window.NSWITCH)return;

var IDX=null, idxWait=null, sheet=null, listEl=null, inputEl=null;

/* ---------- the index, fetched once and only when first needed ---------- */
function index(){
  if(IDX)return Promise.resolve(IDX);
  if(!idxWait)idxWait=fetch('/find.json').then(function(r){return r.json();})
    .then(function(j){IDX=j;return j;})
    .catch(function(){IDX={docs:[],t:{},n:0};return IDX;});
  return idxWait;
}

/* ---------- matching ----------
   Exact term, then anything the query is the start of, then a near-miss by
   shared letter pairs so a typed "atterburg" still lands on Atterberg. */
function bigrams(s){var o=[],i;for(i=0;i<s.length-1;i++)o.push(s.substr(i,2));return o;}
function dice(a,b){
  if(a===b)return 1;
  var A=bigrams(a),B=bigrams(b);
  if(!A.length||!B.length)return 0;
  var seen={},hit=0,i;
  for(i=0;i<B.length;i++)seen[B[i]]=(seen[B[i]]||0)+1;
  for(i=0;i<A.length;i++)if(seen[A[i]]>0){seen[A[i]]--;hit++;}
  return 2*hit/(A.length+B.length);
}
var STOPQ={the:1,a:1,an:1,of:1,to:1,in:1,is:1,it:1,for:1,and:1,how:1,do:1,i:1,my:1,
  what:1,which:1,this:1,that:1,me:1,can:1,with:1,on:1,at:1,be:1,am:1,are:1,want:1,need:1,
  'if':1,not:1,no:1,does:1,did:1,when:1,where:1,who:1,why:1,from:1,will:1,would:1,
  should:1,could:1,have:1,has:1,had:1,get:1,got:1,make:1,made:1,use:1,using:1,
  please:1,just:1,then:1,than:1,there:1,here:1,now:1,you:1,your:1,we:1,us:1,they:1};
function tokens(q){
  var w=String(q||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);
  var k=w.filter(function(x){return !STOPQ[x]&&x.length>1;});
  return k.length?k:w;
}
function search(q,idx){
  var qt=tokens(q); if(!qt.length)return [];
  var terms=Object.keys(idx.t||{}), N=idx.n||idx.docs.length||1, acc={};
  qt.forEach(function(tok){
    var cands=[];
    if(idx.t[tok])cands.push([tok,1]);
    else {
      var i,t;
      for(i=0;i<terms.length;i++){
        t=terms[i];
        if(t.length>=tok.length&&t.indexOf(tok)===0)cands.push([t,0.85]);
      }
      if(!cands.length&&tok.length>=4){
        var best=null,bs=0;
        for(i=0;i<terms.length;i++){
          t=terms[i];
          if(Math.abs(t.length-tok.length)>3)continue;
          var s=dice(tok,t);
          if(s>bs){bs=s;best=t;}
        }
        if(best&&bs>=0.55)cands.push([best,bs*0.8]);
      }
      cands.sort(function(a,b){return b[1]-a[1];});
      cands=cands.slice(0,12);
    }
    cands.forEach(function(c){
      var post=idx.t[c[0]]||[], idf=Math.log(1+N/Math.max(1,post.length));
      post.forEach(function(p){
        var id=p[0],fieldW=p[1];
        acc[id]=acc[id]||{s:0,why:{}};
        /* divide by how much the instrument holds, or the 511 KB notebook wins
           every query simply by containing every word */
        var tc=(idx.docs[id]&&idx.docs[id].tc)||300;
        /* a gentle correction: a square root over-corrected so hard that an
           instrument merely MENTIONING palynology beat Palynology */
        acc[id].s+=c[1]*idf*(1+fieldW/2)/Math.pow(tc/300,0.3);
        if(!acc[id].why[c[0]])acc[id].why[c[0]]=1;
      });
    });
  });
  /* Somebody who types the name of a thing, or the whole of a phrase describing
     what they want, is not making a word-frequency query — they are naming it.
     Word scores alone put Geotechnical above "What is this rock?". */
  var whole=String(q||'').toLowerCase().trim();
  if(whole.length>2)idx.docs.forEach(function(d,id){
    /* a name typed with a slip in it is still somebody naming the thing */
    var lname=(d.n||'').toLowerCase();
    var named=lname.indexOf(whole)>=0||(whole.length>=5&&dice(whole,lname)>0.8);
    var wanted=(d.p||[]).some(function(ph){return ph.indexOf(whole)>=0;});
    if(named||wanted){
      acc[id]=acc[id]||{s:0,why:{}};
      acc[id].s+=named?16:12;   /* naming the thing is not a word-frequency query */
    }
  });
  return Object.keys(acc).map(function(id){
    return {doc:idx.docs[id], s:acc[id].s, why:Object.keys(acc[id].why).slice(0,3)};
  }).sort(function(a,b){return b.s-a.s;}).slice(0,8);
}

/* ---------- where you were ---------- */
function recent(){
  try{return JSON.parse(localStorage.getItem('norrie.recent')||'[]');}catch(e){return [];}
}
function remember(href){
  try{
    var r=recent().filter(function(h){return h!==href;});
    r.unshift(href);
    localStorage.setItem('norrie.recent',JSON.stringify(r.slice(0,5)));
  }catch(e){}
}

/* ---------- the sheet ---------- */
var CSS=
'.nsw-back{position:fixed;inset:0;background:rgba(6,9,10,.72);z-index:9998;opacity:0;'+
 'transition:opacity .14s;backdrop-filter:blur(2px)}'+
'.nsw-back.on{opacity:1}'+
'.nsw{position:fixed;left:0;right:0;bottom:0;top:0;z-index:9999;display:flex;flex-direction:column;'+
 'background:var(--bg,#0C1012);color:var(--ink,#ECE9DE);transform:translateY(14px);opacity:0;'+
 'transition:transform .16s,opacity .16s;padding:env(safe-area-inset-top) 0 0}'+
'.nsw.on{transform:none;opacity:1}'+
'.nsw-top{display:flex;align-items:center;gap:10px;padding:12px 14px 9px;flex:none;'+
 'border-bottom:1px solid var(--line,#2A3438)}'+
'.nsw-top .k{font-family:var(--mono,monospace);font-size:9.5px;letter-spacing:.14em;'+
 'text-transform:uppercase;color:var(--ink3,#69736E);flex:1}'+
'.nsw-x{background:none;border:0;color:var(--ink2,#98A29C);font-size:26px;line-height:1;cursor:pointer;padding:0 4px}'+
'.nsw-find{margin:11px 14px 4px;display:flex;align-items:center;gap:9px;background:var(--surf,#151B1E);'+
 'border:1px solid var(--line,#2A3438);border-radius:11px;padding:10px 12px;flex:none}'+
'.nsw-find input{flex:1;background:none;border:0;outline:none;color:inherit;font:inherit;font-size:16px}'+
'.nsw-body{flex:1;overflow-y:auto;padding:6px 14px 30px}'+
'.nsw-g{font-family:var(--mono,monospace);font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;'+
 'color:var(--ink3,#69736E);margin:14px 2px 7px}'+
'.nsw-i{display:block;text-decoration:none;color:inherit;padding:10px 12px;border-radius:10px;'+
 'border:1px solid var(--line,#2A3438);background:var(--surf,#151B1E);margin-bottom:7px}'+
'.nsw-i.here{border-color:var(--gold,#D9B65A)}'+
'.nsw-i .n{font-family:var(--disp,sans-serif);font-size:16.5px}'+
'.nsw-i .d{font-size:12.5px;color:var(--ink3,#69736E);line-height:1.45;margin-top:2px}'+
'.nsw-i .w{font-family:var(--mono,monospace);font-size:10px;color:var(--gold,#D9B65A);margin-top:4px}'+
'.nsw-chips{display:flex;gap:7px;flex-wrap:wrap;margin:4px 0 2px}'+
'.nsw-chips a{text-decoration:none;color:var(--ink2,#98A29C);font-size:12.5px;'+
 'background:var(--surf,#151B1E);border:1px solid var(--line,#2A3438);border-radius:99px;padding:6px 12px}'+
'.nsw-open{display:inline-flex;align-items:center;gap:6px;background:none;border:0;color:inherit;'+
 'font:inherit;cursor:pointer;padding:0;text-align:left}'+
'.nsw-open svg{flex:none;opacity:.6}';

function css(){
  if(document.getElementById('nsw-css'))return;
  var st=document.createElement('style');st.id='nsw-css';st.textContent=CSS;
  document.head.appendChild(st);
}

function here(){return location.pathname.replace(/[^/]*$/,'');}

function row(d,why){
  return '<a class="nsw-i'+(d.h===here()?' here':'')+'" href="'+d.h+'" data-h="'+d.h+'">'+
    '<div class="n">'+esc(d.n)+'</div>'+
    (d.d?'<div class="d">'+esc(d.d)+'</div>':'')+
    (why&&why.length?'<div class="w">'+esc(why.join(' · '))+'</div>':'')+
    '</a>';
}
function esc(s){return String(s==null?'':s).replace(/[<>&]/g,function(c){
  return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c];});}

function paint(q){
  index().then(function(idx){
    var html='';
    if(q&&q.trim()){
      var hits=search(q,idx);
      html = hits.length
        ? hits.map(function(h){return row(h.doc,h.why);}).join('')
        : '<p style="color:var(--ink3);font-size:13px;padding:14px 2px">Nothing in any instrument '+
          'matches that. Try a word you would find in the work itself — a mineral, a method, '+
          'a measurement.</p>';
    } else {
      var r=recent().filter(function(h){return idx.docs.some(function(d){return d.h===h;});});
      if(r.length){
        html+='<div class="nsw-g">where you were</div><div class="nsw-chips">'+
          r.map(function(h){
            var d=idx.docs.filter(function(x){return x.h===h;})[0];
            return '<a href="'+h+'" data-h="'+h+'">'+esc(d.n)+'</a>';}).join('')+'</div>';
      }
      /* the hub's order is the considered one; the index records it */
      var groups=[];
      idx.docs.slice().sort(function(a,b){return (a.gi||0)-(b.gi||0);})
        .forEach(function(d){if(groups.indexOf(d.g)<0)groups.push(d.g);});
      groups.forEach(function(g){
        html+='<div class="nsw-g">'+esc(g)+'</div>'+
          idx.docs.filter(function(d){return d.g===g;}).map(function(d){return row(d);}).join('');
      });
    }
    listEl.innerHTML=html;
    [].forEach.call(listEl.querySelectorAll('[data-h]'),function(a){
      a.addEventListener('click',function(){remember(a.getAttribute('data-h'));});
    });
  });
}

function open(){
  css();
  if(sheet){sheet.style.display='flex';requestAnimationFrame(function(){
    sheet.classList.add('on');sheet.previousSibling.classList.add('on');});paint('');return;}
  var back=document.createElement('div');back.className='nsw-back';
  sheet=document.createElement('div');sheet.className='nsw';
  sheet.innerHTML=
    '<div class="nsw-top"><span class="k">the instruments</span>'+
    '<button class="nsw-x" aria-label="close">&times;</button></div>'+
    '<div class="nsw-find">'+
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">'+
      '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'+
      '<input type="search" placeholder="Search everything the app knows" '+
      'autocomplete="off" autocorrect="off" spellcheck="false"></div>'+
    '<div class="nsw-body"></div>';
  document.body.appendChild(back);document.body.appendChild(sheet);
  listEl=sheet.querySelector('.nsw-body');
  inputEl=sheet.querySelector('input');
  sheet.querySelector('.nsw-x').onclick=close;
  back.onclick=close;
  inputEl.addEventListener('input',function(){paint(this.value);});
  inputEl.addEventListener('keydown',function(e){
    if(e.key==='Escape')close();
    if(e.key==='Enter'){var f=listEl.querySelector('.nsw-i');if(f)f.click();}
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&sheet&&sheet.classList.contains('on'))close();});
  requestAnimationFrame(function(){sheet.classList.add('on');back.classList.add('on');});
  paint('');
}
function close(){
  if(!sheet)return;
  sheet.classList.remove('on');
  if(sheet.previousSibling&&sheet.previousSibling.classList)
    sheet.previousSibling.classList.remove('on');
  setTimeout(function(){if(sheet)sheet.style.display='none';},160);
}

/* ---------- attach to the instrument's own name ---------- */
function attach(){
  var h=document.querySelector('#top h1')||document.querySelector('h1');
  if(!h||h.dataset.nsw)return;
  h.dataset.nsw='1';
  var label=h.textContent;
  h.textContent='';
  var b=document.createElement('button');
  b.className='nsw-open';
  b.setAttribute('aria-label','Choose an instrument');
  b.innerHTML='<span>'+esc(label)+'</span>'+
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">'+
    '<path d="M6 9l6 6 6-6"/></svg>';
  b.onclick=open;
  h.appendChild(b);
  remember(here());
}
if(document.readyState==='loading')
  document.addEventListener('DOMContentLoaded',attach);
else attach();

window.NSWITCH={open:open,close:close,search:search,index:index,tokens:tokens,dice:dice};
})();
