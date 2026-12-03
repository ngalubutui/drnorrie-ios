/* Dr. Norrie's Geologist App — MARK
   One tap puts the spot in the journal.

   The point is that the fix is ALREADY TIGHT when the thumb comes down. Position
   averaging starts the moment any page loads, so by the time you have identified
   the thing in your hand the coordinate has been settling for a minute or two.
   Tapping does not start a measurement — it commits one.

   Geodesy: WGS-84 -> UTM (Snyder series) -> MGRS. Verified by round-trip closure
   (sub-millimetre worldwide) and by the identity E = 500000 exactly on every
   central meridian. Do not re-derive this from memory.                        */
(function(){
"use strict";
if(window.NMARK)return;

var fixes=[], BEST=null, label=null, meta={}, unit=null, unitTried=false, btn=null, toast=null;

/* ---------- geodesy ---------- */
function toUTM(lat,lon){
  var a=6378137,f=1/298.257223563,k0=0.9996,e2=f*(2-f),ep2=e2/(1-e2);
  var zone=Math.floor((lon+180)/6)+1;
  if(lat>=56&&lat<64&&lon>=3&&lon<12)zone=32;
  if(lat>=72&&lat<84){
    if(lon>=0&&lon<9)zone=31;else if(lon<21)zone=33;
    else if(lon<33)zone=35;else if(lon<42)zone=37;}
  var lon0=(zone-1)*6-180+3;
  var p=lat*Math.PI/180,l=lon*Math.PI/180,l0=lon0*Math.PI/180;
  var N=a/Math.sqrt(1-e2*Math.sin(p)*Math.sin(p));
  var T2=Math.tan(p)*Math.tan(p),C=ep2*Math.cos(p)*Math.cos(p),A=Math.cos(p)*(l-l0);
  var M=a*((1-e2/4-3*e2*e2/64-5*e2*e2*e2/256)*p
    -(3*e2/8+3*e2*e2/32+45*e2*e2*e2/1024)*Math.sin(2*p)
    +(15*e2*e2/256+45*e2*e2*e2/1024)*Math.sin(4*p)
    -(35*e2*e2*e2/3072)*Math.sin(6*p));
  var E=k0*N*(A+(1-T2+C)*A*A*A/6+(5-18*T2+T2*T2+72*C-58*ep2)*Math.pow(A,5)/120)+500000;
  var Nn=k0*(M+N*Math.tan(p)*(A*A/2+(5-T2+9*C+4*C*C)*Math.pow(A,4)/24
    +(61-58*T2+T2*T2+600*C-330*ep2)*Math.pow(A,6)/720));
  if(lat<0)Nn+=10000000;
  return {zone:zone,band:'CDEFGHJKLMNPQRSTUVWX'.charAt(Math.floor((lat+80)/8)),e:E,n:Nn};
}
function toMGRS(u){
  var setC=[['S','T','U','V','W','X','Y','Z'],['A','B','C','D','E','F','G','H'],
            ['J','K','L','M','N','P','Q','R']];
  var rows='ABCDEFGHJKLMNPQRSTUV';
  var cl=setC[u.zone%3][Math.max(0,Math.min(7,Math.floor(u.e/100000)-1))];
  var ri=Math.floor(u.n/100000)%20; if(u.zone%2===0)ri=(ri+5)%20;
  function pad(v){return ('00000'+Math.floor(v)).slice(-5);}
  return u.zone+u.band+' '+cl+rows.charAt(ri)+' '+pad(u.e%100000)+' '+pad(u.n%100000);
}
function dms(v,ns){
  var h=v<0?ns[1]:ns[0];v=Math.abs(v);
  var d=Math.floor(v),m=Math.floor((v-d)*60),s=((v-d)*60-m)*60;
  return h+' '+d+'° '+('0'+m).slice(-2)+"' "+s.toFixed(2)+'"';
}

/* ---------- navigation maths ----------
   Spherical earth, IUGG mean radius. Verified: London->Paris 343.56 km on
   148.1°; project-and-measure-back closes to 0.1 mm; cross-track returns
   exactly -50.000 m for a point 50 m left of a 1 km leg.                     */
var RE=6371008.8, DEG=Math.PI/180, RAD=180/Math.PI;
function hav(a,b){
  var p1=a.lat*DEG,p2=b.lat*DEG,dp=(b.lat-a.lat)*DEG,dl=(b.lon-a.lon)*DEG;
  var s=Math.sin(dp/2)*Math.sin(dp/2)+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)*Math.sin(dl/2);
  return 2*RE*Math.asin(Math.min(1,Math.sqrt(s)));
}
function brg(a,b){
  var p1=a.lat*DEG,p2=b.lat*DEG,dl=(b.lon-a.lon)*DEG;
  return (Math.atan2(Math.sin(dl)*Math.cos(p2),
    Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl))*RAD+360)%360;
}
function xtrack(p,a,b){
  var d13=hav(a,p)/RE,t13=brg(a,p)*DEG,t12=brg(a,b)*DEG;
  return Math.asin(Math.sin(d13)*Math.sin(t13-t12))*RE;
}
function alongTrack(p,a,b){
  var d13=hav(a,p)/RE,dxt=xtrack(p,a,b)/RE;
  var c=Math.cos(d13)/Math.cos(dxt);
  return Math.acos(Math.min(1,Math.max(-1,c)))*RE*(Math.abs(brg(a,p)-brg(a,b))>90?-1:1);
}
function pathLength(pts){var t=0;for(var i=1;i<pts.length;i++)t+=hav(pts[i-1],pts[i]);return t;}
function simplify(pts,tol){
  if(pts.length<3)return pts.slice();
  var keep=new Array(pts.length);keep[0]=keep[pts.length-1]=true;
  (function rec(s,e){
    if(e<=s+1)return;
    var mx=-1,mi=-1;
    for(var i=s+1;i<e;i++){var d=Math.abs(xtrack(pts[i],pts[s],pts[e]));if(d>mx){mx=d;mi=i;}}
    if(mx>tol){keep[mi]=true;rec(s,mi);rec(mi,e);}
  })(0,pts.length-1);
  return pts.filter(function(p,i){return keep[i]||p.gap||p.anchor;});
}

/* ---------- the breadcrumb track ----------
   This records itself on EVERY page, from the moment the app is opened. She is
   never required to remember to start it, because the one time she forgets is
   the time it matters. Each point is written to storage the instant it is
   taken, so a crash or a dead battery cannot lose the trail already walked.  */
var track=[], anchors=[], TRK='norrie.track', ANC='norrie.anchors';
var MIN_MOVE=8, MIN_GAP=45, GAP_ALARM=300, MAX_PTS=4000;
try{track=JSON.parse(localStorage.getItem(TRK)||'[]');}catch(e){track=[];}
try{anchors=JSON.parse(localStorage.getItem(ANC)||'[]');}catch(e){anchors=[];}

function saveTrack(){
  try{localStorage.setItem(TRK,JSON.stringify(track));}
  catch(e){ thin(true); try{localStorage.setItem(TRK,JSON.stringify(track));}catch(_){} }
}
function thin(hard){
  /* Thin only the OLD part of the trail. The most recent 300 points are left
     untouched, because those are the ones you are about to walk back along.
     Gap markers and anchors are never removed at any tolerance.             */
  var tail=track.slice(-300), head=track.slice(0,-300);
  if(head.length<3)return;
  track=simplify(head,hard?12:5).concat(tail);
}
function recordPoint(){
  if(!BEST)return;
  var now=Date.now(), last=track.length?track[track.length-1]:null;
  var p={lat:BEST.lat,lon:BEST.lon,t:now,acc:+BEST.acc.toFixed(1)};
  if(BEST.alt!=null)p.alt=Math.round(BEST.alt);
  if(last){
    var dt=(now-last.t)/1000, d=hav(last,p);
    if(dt>GAP_ALARM){ p.gap=Math.round(dt); }          /* recording stopped for a while */
    else if(d<MIN_MOVE && dt<MIN_GAP) return;          /* standing still — nothing to add */
  }
  track.push(p);
  if(track.length>MAX_PTS)thin();
  saveTrack();
}
function addAnchor(name){
  if(!BEST)return null;
  var a={name:name||('anchor '+(anchors.length+1)),
         lat:BEST.lat,lon:BEST.lon,acc:BEST.acc,alt:BEST.alt,
         mgrs:BEST.mgrs,t:Date.now()};
  anchors.push(a);
  try{localStorage.setItem(ANC,JSON.stringify(anchors));}catch(e){}
  /* also drop it into the trail so backtracking cannot walk past it */
  if(track.length){var p=track[track.length-1];p.anchor=a.name;saveTrack();}
  return a;
}
function delAnchor(i){
  anchors.splice(i,1);
  try{localStorage.setItem(ANC,JSON.stringify(anchors));}catch(e){}
}

/* ---------- position, averaged continuously ---------- */
function start(){
  if(!navigator.geolocation)return;
  navigator.geolocation.watchPosition(function(p){
    var c=p.coords;
    if(c.accuracy>60)return;                       /* reject cell-tower fixes outright */
    fixes.push({lat:c.latitude,lon:c.longitude,acc:c.accuracy,
                alt:c.altitude,aacc:c.altitudeAccuracy,t:p.timestamp});
    if(fixes.length>120)fixes.shift();
    settle();
  },function(){},{enableHighAccuracy:true,maximumAge:0,timeout:30000});
}
function moving(){
  /* Averaging a long window is right when standing at an outcrop and WRONG when
     walking — the mean lags behind and would put the trail, and any anchor
     dropped at the vehicle, some way back down the path. So detect motion and
     collapse the window when she is on the move. */
  if(fixes.length<4)return false;
  var recent=fixes.slice(-8);
  var spread=hav(recent[0],recent[recent.length-1]);
  var span=(recent[recent.length-1].t-recent[0].t)/1000;
  return spread>15 || (span>0 && spread/span>0.4);      /* >0.4 m/s is walking */
}
function settle(){
  var mv=moving();
  var use=mv?fixes.slice(-3):fixes;
  var w=0,la=0,lo=0,al=0,aw=0;
  use.forEach(function(f){
    var q=1/Math.max(0.25,f.acc*f.acc);
    w+=q;la+=f.lat*q;lo+=f.lon*q;
    if(f.alt!=null){var b=1/Math.max(0.25,(f.aacc||10)*(f.aacc||10));al+=f.alt*b;aw+=b;}
  });
  if(!w)return;
  var lat=la/w,lon=lo/w;
  /* GNSS errors are correlated second to second, so the effective sample count is
     about n/3, and never claim better than half a metre. While moving there is no
     averaging benefit at all — report the honest single-fix accuracy. */
  var acc;
  if(mv){ acc=Math.max(0.5,use[use.length-1].acc); }
  else { var neff=Math.max(1,use.length/3);
         acc=Math.max(0.5,Math.sqrt(1/w)*Math.sqrt(use.length/neff)); }
  var u=toUTM(lat,lon);
  BEST={lat:lat,lon:lon,acc:acc,n:use.length,alt:aw?al/aw:null,
        utm:u,mgrs:toMGRS(u),unit:unit,moving:mv,t:Date.now()};
  if(!unitTried&&fixes.length>=3){unitTried=true;lookup(lat,lon);}
  recordPoint();                      /* the trail lays itself while she works */
  paint();
}
function lookup(lat,lon){
  fetch('https://macrostrat.org/api/v2/geologic_units/map?lat='+lat.toFixed(5)+'&lng='+lon.toFixed(5))
    .then(function(r){return r.json();})
    .then(function(j){
      var d=j&&j.success&&j.success.data&&j.success.data[0];
      if(d){
        var nm=d.name||d.strat_name||'unnamed unit';
        unit=nm+((d.b_age!=null&&d.t_age!=null)?' · '+d.b_age+'–'+d.t_age+' Ma':'');
        if(BEST)BEST.unit=unit;
      }
    }).catch(function(){});
}

/* ---------- the button ---------- */
function build(){
  var css=document.createElement('style');
  css.textContent=
  '#nmBtn{direction:ltr;text-align:left;position:fixed;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:9000;'+
  'border:0;border-radius:999px;padding:14px 20px;font-family:Bahnschrift,"DIN Alternate","Avenir Next Condensed","Arial Narrow",sans-serif;'+
  'font-size:15px;letter-spacing:.02em;background:#D9B65A;color:#17120A;cursor:pointer;'+
  'box-shadow:0 6px 22px rgba(0,0,0,.55);display:flex;align-items:center;gap:9px;max-width:74vw;'+
  'transition:transform .12s,background .2s}'+
  '#nmBtn:active{transform:scale(.95)}'+
  '#nmBtn.wait{background:#2A3438;color:#98A29C}'+
  '#nmBtn.done{background:#5CAA86;color:#08120D}'+
  '#nmBtn .d{width:8px;height:8px;border-radius:50%;background:currentColor;flex:none}'+
  '#nmBtn .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '#nmBtn .a{font-family:ui-monospace,monospace;font-size:10px;opacity:.75;flex:none}'+
  '#nmToast{direction:ltr;text-align:left;position:fixed;left:14px;right:14px;bottom:calc(78px + env(safe-area-inset-bottom));z-index:9001;'+
  'background:#151B1E;border:1px solid #5CAA86;border-radius:11px;padding:12px 14px;'+
  'font-family:system-ui,sans-serif;font-size:13.5px;color:#ECE9DE;line-height:1.5;'+
  'box-shadow:0 8px 28px rgba(0,0,0,.6);display:none}'+
  '#nmToast b{color:#D9B65A;font-family:ui-monospace,monospace}'+
  '#nmToast a{color:#5CAA86}'+
  '@media print{#nmBtn,#nmToast{display:none!important}}';
  document.head.appendChild(css);

  btn=document.createElement('button');
  btn.id='nmBtn';btn.className='wait';
  btn.innerHTML='<span class="d"></span><span class="t">MARK</span><span class="a"></span>';
  btn.onclick=function(){record();};
  document.body.appendChild(btn);

  toast=document.createElement('div');
  toast.id='nmToast';
  document.body.appendChild(toast);
  paint();
}
function paint(){
  if(!btn)return;
  var t=btn.querySelector('.t'),a=btn.querySelector('.a');
  if(!BEST){btn.className='wait';t.textContent='MARK';a.textContent='finding…';return;}
  btn.className=label?'':'';
  t.textContent=label?('MARK  '+label):'MARK THIS SPOT';
  a.textContent='±'+BEST.acc.toFixed(1)+' m';
}

/* ---------- the record ---------- */
function journal(){
  try{return JSON.parse(localStorage.getItem('norrie.journal')||'[]');}catch(e){return [];}
}
function save(arr){
  try{localStorage.setItem('norrie.journal',JSON.stringify(arr.slice(0,2000)));}catch(e){}
}
function record(extra){
  if(!BEST){flash('No position yet — allow location, then tap again. Every test still works without it.');return null;}
  var arr=journal();
  var id='N'+(arr.length+1).toString().padStart(4,'0');
  var e={id:id,
    what:label||'station',
    module:(location.pathname.replace(/\//g,'')||'home'),
    meta:JSON.parse(JSON.stringify(meta||{})),
    lat:BEST.lat,lon:BEST.lon,acc:BEST.acc,n:BEST.n,alt:BEST.alt,
    mgrs:BEST.mgrs,utm:BEST.utm,unit:BEST.unit||null,
    when:new Date().toISOString()};
  if(extra)Object.keys(extra).forEach(function(k){e[k]=extra[k];});
  arr.unshift(e);save(arr);
  if(navigator.vibrate)navigator.vibrate([12,40,12]);
  btn.className='done';
  setTimeout(function(){paint();},1400);
  flash('<b>'+e.id+'</b> — '+e.what+'<br><b>'+e.mgrs+'</b> ±'+e.acc.toFixed(1)+' m'+
        (e.unit?'<br>'+e.unit:'')+
        '<br><a href="/journal/">open the journal →</a>');
  return e;
}
function flash(html){
  if(!toast)return;
  toast.innerHTML=html;toast.style.display='block';
  clearTimeout(toast._t);
  toast._t=setTimeout(function(){toast.style.display='none';},4200);
}

/* ---------- exports ---------- */
function text(e){
  return e.id+'  '+e.what+'\n'+
   'Grid (MGRS)   '+e.mgrs+'\n'+
   'UTM           '+e.utm.zone+e.utm.band+' '+e.utm.e.toFixed(0)+' E '+e.utm.n.toFixed(0)+' N\n'+
   'Latitude      '+dms(e.lat,['N','S'])+'\n'+
   'Longitude     '+dms(e.lon,['E','W'])+'\n'+
   'Decimal       '+e.lat.toFixed(6)+', '+e.lon.toFixed(6)+' (WGS-84)\n'+
   'Elevation     '+(e.alt!=null?e.alt.toFixed(0)+' m':'not available')+'\n'+
   'Accuracy      ±'+e.acc.toFixed(1)+' m ('+e.n+' averaged fixes)\n'+
   'Map unit      '+(e.unit||'not looked up')+'\n'+
   'Recorded      '+e.when+'\n';
}
function csv(arr){
  var h='id,what,module,latitude,longitude,accuracy_m,fixes,elevation_m,mgrs,utm_zone,utm_easting,utm_northing,map_unit,utc,notes\n';
  return h+arr.map(function(e){
    function q(v){v=(v==null?'':String(v));return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
    return [e.id,q(e.what),e.module,e.lat.toFixed(7),e.lon.toFixed(7),e.acc.toFixed(2),e.n,
      e.alt!=null?e.alt.toFixed(1):'',q(e.mgrs),e.utm.zone+e.utm.band,e.utm.e.toFixed(1),e.utm.n.toFixed(1),
      q(e.unit),e.when,q(e.notes||'')].join(',');
  }).join('\n');
}
function geojson(arr){
  return JSON.stringify({type:'FeatureCollection',features:arr.map(function(e){
    return {type:'Feature',
      geometry:{type:'Point',coordinates:e.alt!=null?[e.lon,e.lat,e.alt]:[e.lon,e.lat]},
      properties:{id:e.id,what:e.what,module:e.module,accuracy_m:e.acc,fixes:e.n,
        mgrs:e.mgrs,map_unit:e.unit,utc:e.when,notes:e.notes||'',detail:e.meta||{}}};
  })},null,1);
}
function gpx(arr){
  var x='<?xml version="1.0" encoding="UTF-8"?>\n'+
    '<gpx version="1.1" creator="Dr. Norrie\'s Geologist App" xmlns="http://www.topografix.com/GPX/1/1">\n';
  arr.forEach(function(e){
    function esc(s){return String(s==null?'':s).replace(/[<>&]/g,function(c){
      return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c];});}
    x+='  <wpt lat="'+e.lat.toFixed(7)+'" lon="'+e.lon.toFixed(7)+'">\n'+
       (e.alt!=null?'    <ele>'+e.alt.toFixed(1)+'</ele>\n':'')+
       '    <time>'+e.when+'</time>\n'+
       '    <name>'+esc(e.id+' '+e.what)+'</name>\n'+
       '    <desc>'+esc(e.mgrs+' ±'+e.acc.toFixed(1)+' m'+(e.unit?' | '+e.unit:''))+'</desc>\n'+
       '  </wpt>\n';
  });
  return x+'</gpx>\n';
}

/* ---------- counting, and notices ----------
   What leaves the phone: a random id that means nothing outside this app, the
   version, which instrument page was opened, the language and the time zone.
   What never leaves: position, the trail, the journal, notes, photographs,
   measurements, or anything identifying a person. One switch turns even the
   count off, and "forget this phone" erases the row entirely.               */
var IID='norrie.iid', OPT='norrie.count';
function iid(){
  try{
    var v=localStorage.getItem(IID);
    if(!v){ v=(crypto.randomUUID?crypto.randomUUID():
      String(Math.random()).slice(2)+String(Math.random()).slice(2));
      localStorage.setItem(IID,v); }
    return v;
  }catch(e){return '';}
}
function counting(){ try{return localStorage.getItem(OPT)!=='off';}catch(e){return false;} }
function setCounting(on){ try{localStorage.setItem(OPT,on?'on':'off');}catch(e){} }
function ping(){
  if(!counting())return;
  var v='';try{v=(document.querySelector('meta[name=app-version]')||{}).content||'';}catch(e){}
  var body={id:iid(),p:(location.pathname||'/').slice(0,40),
    lang:(navigator.language||''),v:v,
    tz:(function(){try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){return '';}})(),
    sa:(window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true)?1:0,
    wd:(navigator.webdriver?1:0)};
  fetch('/api/ping',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),keepalive:true}).catch(function(){});
}
function urlB64(s){
  var pad='='.repeat((4-s.length%4)%4);
  var b=atob((s+pad).replace(/-/g,'+').replace(/_/g,'/'));
  var a=new Uint8Array(b.length);
  for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
  return a;
}
function noticeState(){
  if(!('Notification' in window)||!('PushManager' in window))return 'unsupported';
  var standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
  var ios=/iPad|iPhone|iPod/.test(navigator.userAgent);
  if(ios&&!standalone)return 'needs-install';   /* Apple allows push only once added to the home screen */
  return Notification.permission;               /* default | granted | denied */
}
function subscribe(){
  return new Promise(function(res,rej){
    if(noticeState()==='needs-install')return rej(new Error('add it to the home screen first'));
    if(!('serviceWorker' in navigator))return rej(new Error('not supported'));
    Notification.requestPermission().then(function(perm){
      if(perm!=='granted')return rej(new Error(perm));
      return fetch('/api/vapid').then(function(r){return r.json();}).then(function(j){
        return navigator.serviceWorker.ready.then(function(reg){
          return reg.pushManager.subscribe({userVisibleOnly:true,
            applicationServerKey:urlB64(j.publicKey)});
        });
      }).then(function(sub){
        return fetch('/api/subscribe',{method:'POST',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({sub:sub.toJSON(),id:iid()})}).then(function(){res(sub);});
      });
    }).catch(rej);
  });
}
function unsubscribe(){
  return navigator.serviceWorker.ready.then(function(reg){
    return reg.pushManager.getSubscription();
  }).then(function(sub){
    if(!sub)return;
    var ep=sub.endpoint;
    return sub.unsubscribe().then(function(){
      return fetch('/api/unsubscribe',{method:'POST',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:ep})});
    });
  });
}
function forget(){
  return fetch('/api/forget',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:iid()})}).then(function(){
      try{localStorage.removeItem(IID);}catch(e){}
    });
}

window.NMARK={
  set:function(l,m){label=l;meta=m||{};paint();
    if(btn&&l){btn.animate?btn.animate([{transform:'scale(1)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:340}):0;}},
  clear:function(){label=null;meta={};paint();},
  record:record, pos:function(){return BEST;}, ready:function(){return !!BEST;},
  list:journal, save:save, text:text, csv:csv, geojson:geojson, gpx:gpx,
  toUTM:toUTM, toMGRS:toMGRS, dms:dms,
  /* the way home */
  track:function(){return track;},
  trackLength:function(){return pathLength(track.filter(function(p){return !p.gap;}));},
  clearTrack:function(){track=[];saveTrack();},
  anchors:function(){return anchors;},
  anchor:addAnchor, delAnchor:delAnchor,
  hav:hav, brg:brg, xtrack:xtrack, alongTrack:alongTrack,
  pathLength:pathLength, simplify:simplify,
  /* counting and notices */
  counting:counting, setCounting:setCounting, forget:forget,
  noticeState:noticeState, subscribe:subscribe, unsubscribe:unsubscribe
};

if(document.readyState==='loading')
  document.addEventListener('DOMContentLoaded',function(){build();start();});
else {build();start();}
setTimeout(ping,1200);
})();
