/* Dr. Norrie's Geologist App — SENSE
   The part that pays attention.

   Three things, none of which need a model or a network beyond the geological
   map we already fetch:

     1. CONTEXT   what is mapped under her feet, turned into priors, so the
                  identification key starts from where she is standing instead
                  of from nowhere.
     2. THE WATCH  notices worth saying out loud — a structural outlier, a
                  girdle that means a fold axis, the walk home against the
                  daylight. Every notice carries its evidence and can be
                  dismissed. A companion that is confidently wrong is worse
                  than a calculator that is right.
     3. THE DAY    one thread through the twenty-three instruments.
                                                                             */
(function(){
"use strict";
if(window.NSENSE)return;
var D=Math.PI/180, R2D=180/Math.PI;

/* ---------------- small maths ---------------- */
function nrm(v){var m=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/m,v[1]/m,v[2]/m];}
function dt(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function poleOf(st,dp){var dd=(st+90)*D,d=dp*D;
  return [Math.sin(dd)*Math.sin(d),Math.cos(dd)*Math.sin(d),Math.cos(d)];}
function tpOf(v){var w=v.slice(); if(w[2]>0)w=[-w[0],-w[1],-w[2]];
  return {trend:(Math.atan2(w[0],w[1])*R2D+360)%360,
          plunge:Math.asin(Math.min(1,-w[2]))*R2D};}
function jacobi(A){
  var a=[[A[0][0],A[0][1],A[0][2]],[A[1][0],A[1][1],A[1][2]],[A[2][0],A[2][1],A[2][2]]];
  var v=[[1,0,0],[0,1,0],[0,0,1]];
  for(var sw=0;sw<64;sw++){
    if(Math.abs(a[0][1])+Math.abs(a[0][2])+Math.abs(a[1][2])<1e-14)break;
    [[0,1],[0,2],[1,2]].forEach(function(pq){
      var p=pq[0],q=pq[1];
      if(Math.abs(a[p][q])<1e-18)return;
      var th=(a[q][q]-a[p][p])/(2*a[p][q]);
      var t=(th>=0?1:-1)/(Math.abs(th)+Math.sqrt(th*th+1));
      var c=1/Math.sqrt(t*t+1), s=t*c, k;
      for(k=0;k<3;k++){var kp=a[k][p],kq=a[k][q];a[k][p]=c*kp-s*kq;a[k][q]=s*kp+c*kq;}
      for(k=0;k<3;k++){var pk=a[p][k],qk=a[q][k];a[p][k]=c*pk-s*qk;a[q][k]=s*pk+c*qk;}
      for(k=0;k<3;k++){var vp=v[k][p],vq=v[k][q];v[k][p]=c*vp-s*vq;v[k][q]=s*vp+c*vq;}
    });
  }
  var e=[{val:a[0][0],vec:[v[0][0],v[1][0],v[2][0]]},
         {val:a[1][1],vec:[v[0][1],v[1][1],v[2][1]]},
         {val:a[2][2],vec:[v[0][2],v[1][2],v[2][2]]}];
  e.sort(function(x,y){return y.val-x.val;});
  return e;
}
function tensor(vs){
  var T=[[0,0,0],[0,0,0],[0,0,0]];
  vs.forEach(function(v){var u=nrm(v);
    for(var i=0;i<3;i++)for(var j=0;j<3;j++)T[i][j]+=u[i]*u[j];});
  for(var i=0;i<3;i++)for(var j=0;j<3;j++)T[i][j]/=vs.length;
  return T;
}
function meanPole(vs){
  var s=[0,0,0];
  vs.forEach(function(v){
    var u=nrm(v);
    if(dt(u,vs[0])<0)u=[-u[0],-u[1],-u[2]];   /* poles are axes, not vectors */
    s[0]+=u[0];s[1]+=u[1];s[2]+=u[2];});
  var R=Math.hypot(s[0],s[1],s[2]);
  return R<1e-9?null:{mean:[s[0]/R,s[1]/R,s[2]/R],R:R,N:vs.length};
}
function angleBetween(a,b){
  return Math.acos(Math.min(1,Math.abs(dt(nrm(a),nrm(b)))))*R2D;   /* acute, axial */
}

/* ---------------- sunset ----------------
   The sunrise equation (NOAA). Used only for "can she get back before dark",
   which is a safety question, so it must not be hand-waved.                 */
function sunEvents(lat,lon,when){
  var d=when||new Date();
  var JD=d.getTime()/86400000 + 2440587.5;
  var n=Math.round(JD - 2451545.0 + 0.0008);
  var Jstar=n - lon/360;
  var M=(357.5291 + 0.98560028*Jstar)%360;
  var C=1.9148*Math.sin(M*D)+0.0200*Math.sin(2*M*D)+0.0003*Math.sin(3*M*D);
  var lam=(M + C + 180 + 102.9372)%360;
  var Jtr=2451545.0 + Jstar + 0.0053*Math.sin(M*D) - 0.0069*Math.sin(2*lam*D);
  var dec=Math.asin(Math.sin(lam*D)*Math.sin(23.4397*D));
  var cosw=(Math.sin(-0.833*D)-Math.sin(lat*D)*Math.sin(dec))/(Math.cos(lat*D)*Math.cos(dec));
  if(cosw>1)return {polar:'night'};        /* sun never rises */
  if(cosw<-1)return {polar:'day'};         /* sun never sets */
  var w=Math.acos(cosw)*R2D;
  function toDate(J){return new Date((J-2440587.5)*86400000);}
  return {sunset:toDate(Jtr+w/360), sunrise:toDate(Jtr-w/360), transit:toDate(Jtr),
          declination:dec*R2D};
}

/* ---------------- 1. CONTEXT ----------------
   What is mapped under her feet, and what that should make more likely.     */
var CTX=null, ctxTried={};
function cellKey(lat,lon){return lat.toFixed(2)+','+lon.toFixed(2);}
function loadCtx(){
  try{
    var c=JSON.parse(localStorage.getItem('norrie.ctx')||'null');
    if(c&&Date.now()-c.t<30*86400000)CTX=c;
  }catch(e){}
}
loadCtx();
function fetchCtx(){
  if(!window.NMARK)return;
  var p=NMARK.pos(); if(!p)return;
  var k=cellKey(p.lat,p.lon);
  if(ctxTried[k])return;
  if(CTX&&CTX.cell===k)return;
  ctxTried[k]=1;
  fetch('https://macrostrat.org/api/v2/geologic_units/map?lat='+p.lat.toFixed(4)+
        '&lng='+p.lon.toFixed(4))
    .then(function(r){return r.json();})
    .then(function(j){
      var d=j&&j.success&&j.success.data&&j.success.data[0];
      if(!d)return;
      CTX={cell:k, t:Date.now(),
        name:d.name||d.strat_name||'unnamed unit',
        lith:(d.lith||'')+'', descrip:(d.descrip||'')+'',
        bAge:d.b_age, tAge:d.t_age, age:d.age||''};
      try{localStorage.setItem('norrie.ctx',JSON.stringify(CTX));}catch(e){}
      paint();
    }).catch(function(){});
}

/* lithology in the published map -> what to expect in the hand.
   Matched by substring against candidate names, so it does not depend on how
   any one module spells its entries. */
var LITH=[
 {k:['limestone','carbonate','calcareous'],
  boost:[['limestone',7],['dolostone',3],['dolomite',3],['calcite',7],['marble',2],
         ['aragonite',2],['chert',2],['fossil',2],['gypsum',1.5]],
  damp:[['granite',0.3],['basalt',0.3],['schist',0.4],['gneiss',0.4]]},
 {k:['dolomite','dolostone'],
  boost:[['dolostone',7],['dolomite',7],['limestone',3],['calcite',2]],
  damp:[['granite',0.3],['basalt',0.3]]},
 {k:['sandstone','arenite','greywacke','wacke'],
  boost:[['sandstone',7],['quartz',5],['conglomerate',2.5],['siltstone',2.5],
         ['feldspar',2],['mica',1.5]],
  damp:[['basalt',0.4],['granite',0.6]]},
 {k:['shale','mudstone','claystone','argillite','siltstone'],
  boost:[['shale',7],['mudstone',5],['siltstone',4],['slate',2],['clay',3],['pyrite',2]],
  damp:[['granite',0.3],['basalt',0.4]]},
 {k:['granite','granodiorite','tonalite','granitoid','pegmatite'],
  boost:[['granite',7],['granodiorite',4],['pegmatite',3],['quartz',6],
         ['feldspar',6],['orthoclase',5],['microcline',4],['plagioclase',4],
         ['biotite',4],['muscovite',4],['hornblende',2],['tourmaline',2],['beryl',1.5]],
  damp:[['limestone',0.3],['basalt',0.4]]},
 {k:['basalt','gabbro','diabase','dolerite','mafic'],
  boost:[['basalt',7],['gabbro',4],['olivine',5],['pyroxene',5],['augite',4],
         ['plagioclase',4],['magnetite',3],['zeolite',2.5],['calcite',1.5]],
  damp:[['granite',0.3],['limestone',0.4],['quartz',0.6]]},
 {k:['andesite','rhyolite','dacite','tuff','volcanic','pyroclastic','ignimbrite'],
  boost:[['andesite',5],['rhyolite',5],['tuff',5],['obsidian',3],['pumice',3],
         ['quartz',3],['feldspar',3],['biotite',2],['hornblende',2],['agate',2]],
  damp:[['limestone',0.4]]},
 {k:['schist','phyllite','metapelite'],
  boost:[['schist',7],['phyllite',4],['gneiss',3],['muscovite',5],['biotite',5],
         ['garnet',4],['staurolite',3],['kyanite',3],['chlorite',3]],
  damp:[['limestone',0.4],['sandstone',0.5]]},
 {k:['gneiss','migmatite','granulite'],
  boost:[['gneiss',7],['schist',3],['feldspar',4],['quartz',4],['garnet',3],
         ['biotite',3],['hornblende',2],['sillimanite',2]],
  damp:[['limestone',0.4]]},
 {k:['serpentin','ultramafic','peridotite','dunite','ophiolite'],
  boost:[['serpentin',8],['talc',4],['chromite',4],['olivine',4],['magnetite',3],
         ['magnesite',2],['jade',2],['nephrite',2]],
  damp:[['granite',0.2],['limestone',0.3],['quartz',0.5]]},
 {k:['quartzite'],
  boost:[['quartzite',7],['quartz',6],['sandstone',2]],
  damp:[['limestone',0.4],['basalt',0.4]]},
 {k:['marble'],
  boost:[['marble',7],['calcite',6],['dolomite',3],['limestone',2],['graphite',2]],
  damp:[['granite',0.4],['basalt',0.4]]},
 {k:['slate'],
  boost:[['slate',7],['shale',3],['phyllite',3],['pyrite',2]],
  damp:[['granite',0.4]]},
 {k:['chert','flint','jasper'],
  boost:[['chert',7],['jasper',5],['agate',4],['quartz',4],['flint',5]],
  damp:[['granite',0.4]]},
 {k:['evaporite','gypsum','halite','anhydrite'],
  boost:[['gypsum',7],['halite',6],['anhydrite',5],['calcite',2],['sulfur',2]],
  damp:[['granite',0.3],['basalt',0.3]]},
 {k:['coal','lignite'],
  boost:[['coal',8],['shale',3],['pyrite',2],['amber',1.5]],
  damp:[['granite',0.2],['basalt',0.2]]},
 {k:['alluvium','gravel','sand','till','colluvium','loess','glacial','fluvial','terrace'],
  /* surficial cover: the mapped unit says nothing about the clast in her hand */
  surficial:true, boost:[], damp:[]}
];
function priors(){
  if(!CTX||!CTX.lith)return null;
  var lith=(CTX.lith+' '+CTX.name+' '+CTX.descrip).toLowerCase();
  var hit=null;
  for(var i=0;i<LITH.length;i++){
    if(LITH[i].k.some(function(w){return lith.indexOf(w)>=0;})){hit=LITH[i];break;}
  }
  if(!hit)return null;
  return {unit:CTX.name, lith:CTX.lith, surficial:!!hit.surficial,
          boost:hit.boost, damp:hit.damp,
          age:(CTX.bAge!=null&&CTX.tAge!=null)?(CTX.bAge+'–'+CTX.tAge+' Ma'):CTX.age};
}
/* multiplier for one candidate name */
function weightFor(name){
  var p=priors();
  if(!p||p.surficial)return 1;
  var n=String(name||'').toLowerCase(), w=1;
  p.boost.forEach(function(b){ if(n.indexOf(b[0])>=0)w=Math.max(w,b[1]); });
  p.damp.forEach(function(b){ if(n.indexOf(b[0])>=0)w=Math.min(w,b[1]); });
  return w;
}

/* ---------------- 2. THE WATCH ---------------- */
function store(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function dismissed(){return store('norrie.dismissed')||{};}
function dismiss(id){
  var d=dismissed(); d[id]=Date.now();
  try{localStorage.setItem('norrie.dismissed',JSON.stringify(d));}catch(e){}
  paint();
}
function isDismissed(id,hours){
  var d=dismissed()[id];
  return d && (Date.now()-d) < (hours||8)*3600000;
}
function fmtD(m){
  if(m==null)return '—';
  return m<1000?Math.round(m)+' m':(m/1000).toFixed(m<10000?2:1)+' km';
}

function notices(){
  var out=[];
  if(!window.NMARK)return out;
  var pos=NMARK.pos(), track=NMARK.track(), anchors=NMARK.anchors();
  var planes=store('norrie_planes')||[];
  var walked=track&&track.length>1?NMARK.trackLength():0;

  /* --- no anchor after a real walk --- */
  if(walked>400 && (!anchors||!anchors.length) && !isDismissed('anchor',6)){
    out.push({id:'anchor',level:'warn',
      text:'You have walked '+fmtD(walked)+' with no anchor set.',
      evidence:'The trail can still take you back to where recording began, but an anchor at the vehicle is one tap and it is the thing you will want.',
      action:{label:'Set one now',href:'/navigate/'}});
  }

  /* --- the walk home against the daylight --- */
  if(pos && anchors && anchors.length){
    var near=anchors.map(function(a){return {a:a,d:NMARK.hav(pos,a)};})
                    .sort(function(x,y){return x.d-y.d;})[0];
    var s=sunEvents(pos.lat,pos.lon);
    if(s.sunset && near.d>600){
      var mins=(s.sunset-Date.now())/60000;
      /* 1.1 m/s is a fair pace over rough ground with a pack */
      var need=near.d/1.1/60;
      if(mins>0 && mins < need*1.4 && !isDismissed('dark',2)){
        out.push({id:'dark',level:mins<need?'bad':'warn',
          text:'You are '+fmtD(near.d)+' from '+near.a.name+' and the sun sets in '+
               Math.round(mins)+' minutes.',
          evidence:'At a fair pace over rough ground that walk takes about '+
               Math.round(need)+' minutes. Sunset computed for '+pos.lat.toFixed(3)+', '+
               pos.lon.toFixed(3)+' today.',
          action:{label:'Take me back',href:'/navigate/'}});
      }
    }
  }

  /* --- structural outlier --- */
  var withPos=planes.filter(function(r){return r.dip!=null;});
  if(withPos.length>=8 && !isDismissed('outlier',8)){
    var vecs=withPos.map(function(r){return poleOf(r.strike,r.dip);});
    var older=vecs.slice(0,-3), recent=vecs.slice(-3);
    var m=meanPole(older);
    if(m){
      var offs=recent.map(function(v){return angleBetween(v,m.mean);});
      var spread=Math.max.apply(null,recent.map(function(v,i){
        return Math.max.apply(null,recent.map(function(w){return angleBetween(v,w);}));}));
      var minOff=Math.min.apply(null,offs);
      if(minOff>35 && spread<25){
        out.push({id:'outlier',level:'info',
          text:'The last three readings sit '+Math.round(minOff)+'° off the previous '+
               older.length+'.',
          evidence:'They agree with each other to within '+Math.round(spread)+
               '°, so this is a change in the rock rather than a shaky hand. A fault, a fold limb, a slump — or a bedding surface you have mistaken for cleavage.',
          action:{label:'Look at the stereonet',href:'/structure/'}});
      }
    }
  }

  /* --- a girdle means a fold axis --- */
  if(withPos.length>=8 && !isDismissed('girdle',12)){
    var vs=withPos.map(function(r){return poleOf(r.strike,r.dip);});
    var e=jacobi(tensor(vs));
    var EPS=1e-12;
    var t1=Math.max(e[0].val,EPS),t2=Math.max(e[1].val,EPS),t3=Math.max(e[2].val,EPS);
    var den=Math.log(t2/t3);
    var K=den>1e-9?Math.log(t1/t2)/den:Infinity;
    var C=Math.log(t1/t3);
    if(K<0.8 && C>0.9){
      var ax=tpOf(e[2].vec);
      out.push({id:'girdle',level:'good',
        text:'Your '+vs.length+' readings form a girdle about '+
             String(Math.round(ax.trend)).padStart(3,'0')+'/'+Math.round(ax.plunge)+'.',
        evidence:'Woodcock K = '+K.toFixed(2)+' (below 1 is a girdle, not a cluster), '+
             'C = '+C.toFixed(2)+'. That axis is the fold axis. A section drawn perpendicular '+
             'to it will show the fold in true profile.',
        action:{label:'Build that section',href:'/crosssection/'}});
    }
  }

  /* --- gaps in the trail --- */
  var gaps=(track||[]).filter(function(p){return p.gap;}).length;
  if(gaps && !isDismissed('gap',6)){
    out.push({id:'gap',level:'warn',
      text:gaps+' break'+(gaps>1?'s':'')+' in the trail where recording stopped.',
      evidence:'A phone browser stops recording when the screen sleeps. The map shows the breaks as orange rings rather than joining the ends together — do not trust the straight line across a gap.',
      action:{label:'Keep the screen awake',href:'/navigate/'}});
  }

  /* --- the map disagrees with the hand --- */
  var last=store('norrie.lastId');
  var p=priors();
  if(last && p && !p.surficial && !isDismissed('mismatch:'+last.name,12)){
    var w=weightFor(last.name);
    if(w<0.5){
      out.push({id:'mismatch:'+last.name,level:'info',
        text:'You identified '+last.name+', but the map here shows '+(p.lith||p.unit)+'.',
        evidence:'That is not necessarily wrong — a map is an interpretation at a scale, and float, dykes, veins and misplotted contacts are all ordinary. But it is worth a line in the notebook either way.',
        action:{label:'Write it down',href:'/journal/'}});
    }
  }
  return out;
}

/* ---------------- 3. THE DAY ---------------- */
function day(){
  if(!window.NMARK)return null;
  var track=NMARK.track()||[], anchors=NMARK.anchors()||[], marks=NMARK.list()||[];
  var planes=store('norrie_planes')||[], lines=store('norrie_lines')||[];
  var lab=store('norrie.labbook')||[], drawn=store('norrie.mapdraw')||[];
  var since=track.length?track[0].t:null;
  var today=new Date(); today.setHours(0,0,0,0);
  function todayOnly(arr,key){
    return arr.filter(function(x){
      var t=key?Date.parse(x[key]):x.t;
      return t && t>=today.getTime();
    });
  }
  var alt=track.filter(function(p){return p.alt!=null;});
  var climb=0;
  for(var i=1;i<alt.length;i++){var d=alt[i].alt-alt[i-1].alt; if(d>0)climb+=d;}
  var pos=NMARK.pos();
  var sun=pos?sunEvents(pos.lat,pos.lon):null;
  return {
    started:since, walked:track.length>1?NMARK.trackLength():0,
    points:track.length, gaps:track.filter(function(p){return p.gap;}).length,
    climb:climb,
    anchors:anchors, marks:marks, planes:planes, lines:lines,
    labEntries:todayOnly(lab,'t').length, drawn:drawn.length,
    marksToday:todayOnly(marks,'when').length,
    planesToday:todayOnly(planes,'when').length,
    context:CTX, priors:priors(), sun:sun, pos:pos
  };
}

/* ---------------- the chip ---------------- */
var chip=null, panel=null;
function build(){
  if(chip)return;
  var css=document.createElement('style');
  css.textContent=
  '#nsChip{direction:ltr;text-align:left;position:fixed;left:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:8990;'+
  'border:0;border-radius:999px;padding:12px 16px;font-family:system-ui,-apple-system,sans-serif;'+
  'font-size:13.5px;cursor:pointer;display:none;align-items:center;gap:8px;max-width:66vw;'+
  'box-shadow:0 6px 22px rgba(0,0,0,.5);background:#1E272B;color:#ECE9DE;'+
  'border:1px solid #2A3438;text-align:left;line-height:1.3}'+
  '#nsChip.on{display:flex}'+
  '#nsChip.warn{border-color:#E58B4E}#nsChip.bad{border-color:#E4553A}'+
  '#nsChip.good{border-color:#5CAA86}'+
  '#nsChip .d{width:7px;height:7px;border-radius:50%;flex:none;background:#98A29C}'+
  '#nsChip.warn .d{background:#E58B4E}#nsChip.bad .d{background:#E4553A}'+
  '#nsChip.good .d{background:#5CAA86}'+
  '#nsChip .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '#nsChip .n{font-family:ui-monospace,monospace;font-size:10px;opacity:.6;flex:none}'+
  '#nsPanel{position:fixed;inset:0;z-index:8991;background:rgba(6,9,10,.72);'+
  'display:none;align-items:flex-end;justify-content:center}'+
  '#nsPanel.on{display:flex}'+
  '#nsSheet{direction:ltr;text-align:left;width:100%;max-width:600px;background:#151B1E;border:1px solid #2A3438;'+
  'border-bottom:0;border-radius:18px 18px 0 0;padding:18px 16px calc(20px + env(safe-area-inset-bottom));'+
  'max-height:82vh;overflow-y:auto;font-family:system-ui,sans-serif;color:#ECE9DE}'+
  '#nsSheet h3{font-family:Bahnschrift,"Arial Narrow",sans-serif;font-size:20px;margin:0 0 4px}'+
  '.nsItem{border-left:3px solid #2A3438;padding:0 0 0 12px;margin:14px 0}'+
  '.nsItem.warn{border-color:#E58B4E}.nsItem.bad{border-color:#E4553A}'+
  '.nsItem.good{border-color:#5CAA86}.nsItem.info{border-color:#7BA9D6}'+
  '.nsItem .h{font-size:15.5px;line-height:1.4}'+
  '.nsItem .e{font-size:13px;color:#98A29C;line-height:1.5;margin-top:5px}'+
  '.nsItem .b{display:flex;gap:8px;margin-top:9px}'+
  '.nsItem button,.nsItem a{font-family:inherit;font-size:12.5px;padding:8px 12px;border-radius:8px;'+
  'border:1px solid #2A3438;background:transparent;color:#ECE9DE;cursor:pointer;text-decoration:none}'+
  '.nsItem a{background:#5CAA86;color:#08120D;border-color:#5CAA86}'+
  '#nsClose{width:100%;margin-top:6px;padding:12px;border-radius:10px;border:1px solid #2A3438;'+
  'background:transparent;color:#98A29C;font-family:inherit;font-size:14px;cursor:pointer}'+
  '#nsCtx{font-size:12.5px;color:#69736E;line-height:1.5;border-top:1px solid #2A3438;'+
  'padding-top:11px;margin-top:6px}'+
  '#nsCtx b{color:#98A29C}'+
  '@media print{#nsChip,#nsPanel{display:none!important}}';
  document.head.appendChild(css);

  chip=document.createElement('button');
  chip.id='nsChip';
  chip.innerHTML='<span class="d"></span><span class="t"></span><span class="n"></span>';
  chip.onclick=open;
  document.body.appendChild(chip);

  panel=document.createElement('div');
  panel.id='nsPanel';
  panel.innerHTML='<div id="nsSheet"></div>';
  panel.onclick=function(e){ if(e.target===panel)close(); };
  document.body.appendChild(panel);
}
function esc(s){return String(s==null?'':s).replace(/[<>&]/g,function(c){
  return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c];});}
function rank(l){return l==='bad'?3:l==='warn'?2:l==='good'?1:0;}
function paint(){
  if(!chip)return;
  var ns=notices();
  if(!ns.length){chip.className='';return;}
  ns.sort(function(a,b){return rank(b.level)-rank(a.level);});
  var top=ns[0];
  chip.className='on '+(top.level==='info'?'':top.level);
  chip.querySelector('.t').textContent=top.text;
  chip.querySelector('.n').textContent=ns.length>1?('+'+(ns.length-1)):'';
}
function open(){
  var ns=notices();
  ns.sort(function(a,b){return rank(b.level)-rank(a.level);});
  var p=priors();
  var sheet=panel.querySelector('#nsSheet');
  sheet.innerHTML='<h3>Worth saying</h3>'+
    '<p style="font-size:12.5px;color:#69736E;margin:0 0 4px">Everything here is worked out from what '+
    'you have already recorded. <b style="color:#98A29C">Each one shows its evidence</b> — take it or leave it.</p>'+
    ns.map(function(n,i){
      return '<div class="nsItem '+n.level+'">'+
        '<div class="h">'+esc(n.text)+'</div>'+
        '<div class="e">'+esc(n.evidence)+'</div>'+
        '<div class="b">'+
          (n.action?'<a href="'+n.action.href+'">'+esc(n.action.label)+'</a>':'')+
          '<button data-x="'+esc(n.id)+'">Not now</button>'+
        '</div></div>';
    }).join('')+
    (p?'<div id="nsCtx"><b>Where you are standing:</b> '+esc(p.unit)+
       (p.lith?' — '+esc(p.lith):'')+(p.age?' · '+esc(p.age):'')+'. '+
       (p.surficial
         ? 'That is surficial cover, so it says nothing about the clast in your hand — the identification key is <b>not</b> being weighted here.'
         : 'The identification key is weighted toward what this unit actually contains.')+
       '</div>':'')+
    '<button id="nsClose">Close</button>';
  sheet.querySelectorAll('[data-x]').forEach(function(b){
    b.onclick=function(){dismiss(b.dataset.x);open();};
  });
  sheet.querySelector('#nsClose').onclick=close;
  panel.classList.add('on');
}
function close(){panel.classList.remove('on');}

/* ---------------- exports ---------------- */
window.NSENSE={
  context:function(){return CTX;},
  priors:priors, weightFor:weightFor,
  notices:notices, dismiss:dismiss, refresh:function(){fetchCtx();paint();},
  day:day, sunEvents:sunEvents,
  noteIdentification:function(name,extra){
    try{localStorage.setItem('norrie.lastId',
      JSON.stringify({name:name,when:new Date().toISOString(),extra:extra||null}));}catch(e){}
    paint();
  }
};

function boot(){
  build();
  fetchCtx();
  paint();
  setInterval(function(){fetchCtx();paint();},45000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden){fetchCtx();paint();}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();
})();
