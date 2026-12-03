/* Dr. Norrie's Geologist App — SHARE
   Science is done alone and then handed to somebody else. This turns anything an
   instrument produces into a real file, and offers it to the phone's own share
   sheet — Mail, Messages, WhatsApp, Files, and AirDrop.

   AirDrop matters more than the rest: it needs no signal at all, so a day's data
   can pass from one geologist to another standing on the same outcrop.

   On a desktop, or where the share sheet cannot take files, it falls back to a
   plain download. Nothing here ever uploads anything.                        */
(function(){
"use strict";
if(window.NSHARE)return;

function stamp(){
  var d=new Date();
  function p(n){return ('0'+n).slice(-2);}
  return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes());
}
function safe(s){return String(s||'file').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^-|-$/g,'');}

function canShareFiles(f){
  try{ return !!(navigator.canShare && navigator.canShare({files:[f]})); }
  catch(e){ return false; }
}
function download(blob,name){
  var u=URL.createObjectURL(blob);
  var a=document.createElement('a');
  a.href=u; a.download=name; a.style.display='none';
  document.body.appendChild(a); a.click();
  setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(u);},1500);
}
/* offer one or more files: share sheet first, download second */
function offer(files,title,text){
  files=files.filter(Boolean);
  if(!files.length)return Promise.resolve('nothing');
  if(navigator.share && canShareFiles(files[0])){
    var payload={files:files};
    if(title)payload.title=title;
    if(text)payload.text=text;
    return navigator.share(payload).then(function(){return 'shared';})
      .catch(function(e){
        if(e && e.name==='AbortError')return 'cancelled';
        files.forEach(function(f){download(f,f.name);});
        return 'downloaded';
      });
  }
  files.forEach(function(f){download(f,f.name);});
  return Promise.resolve('downloaded');
}
function makeFile(name,mime,content){
  var blob=(content instanceof Blob)?content:new Blob([content],{type:mime});
  try{ return new File([blob],name,{type:mime}); }
  catch(e){ blob.name=name; return blob; }   /* very old browsers */
}

/* ---------- the public API ---------- */
function shareText(title,body){
  if(navigator.share){
    return navigator.share({title:title,text:body}).then(function(){return 'shared';})
      .catch(function(e){
        if(e&&e.name==='AbortError')return 'cancelled';
        return shareFile(safe(title)+'-'+stamp()+'.txt','text/plain',body);
      });
  }
  return shareFile(safe(title)+'-'+stamp()+'.txt','text/plain',body);
}
function shareFile(name,mime,content,title){
  return offer([makeFile(name,mime,content)],title||name);
}
function shareFiles(list,title,text){
  return offer(list.map(function(f){return makeFile(f.name,f.mime,f.content);}),title,text);
}
/* a figure: canvas straight to PNG, SVG rasterised through one */
function shareFigure(el,name,title){
  name=safe(name)+'-'+stamp()+'.png';
  if(!el)return Promise.resolve('nothing');
  if(el.tagName==='CANVAS'){
    return new Promise(function(res){
      el.toBlob(function(b){
        if(!b)return res('nothing');
        offer([makeFile(name,'image/png',b)],title||name).then(res);
      },'image/png');
    });
  }
  /* SVG: serialise, draw onto a canvas at 2x, then PNG */
  var xml=new XMLSerializer().serializeToString(el);
  if(xml.indexOf('xmlns=')<0)xml=xml.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
  var r=el.getBoundingClientRect();
  var W=Math.max(320,Math.round(r.width||600)), H=Math.max(320,Math.round(r.height||600));
  return new Promise(function(res){
    var img=new Image();
    var url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
    img.onload=function(){
      var c=document.createElement('canvas');
      c.width=W*2;c.height=H*2;
      var g=c.getContext('2d');
      g.fillStyle='#0C1012';g.fillRect(0,0,c.width,c.height);   /* not transparent */
      g.drawImage(img,0,0,c.width,c.height);
      c.toBlob(function(b){
        if(!b)return res('nothing');
        offer([makeFile(name,'image/png',b)],title||name).then(res);
      },'image/png');
    };
    img.onerror=function(){res('nothing');};
    img.src=url;
  });
}
/* everything from the whole day, as a set of files a colleague can open */
function shareEverything(){
  var files=[], notes=[];
  function get(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
  function csvRow(v){v=(v==null?'':String(v));return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}

  if(window.NMARK){
    var j=NMARK.list();
    if(j&&j.length){
      files.push({name:'journal-'+stamp()+'.csv',mime:'text/csv',content:NMARK.csv(j)});
      files.push({name:'journal-'+stamp()+'.geojson',mime:'application/geo+json',content:NMARK.geojson(j)});
      notes.push(j.length+' journal marks');
    }
    var t=NMARK.track();
    if(t&&t.length>1){
      var x='<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Dr. Norrie\'s Geologist App" '+
        'xmlns="http://www.topografix.com/GPX/1/1">\n<trk><name>field trail</name><trkseg>\n';
      t.forEach(function(q){
        if(q.gap)x+='</trkseg><trkseg>\n';
        x+='<trkpt lat="'+q.lat.toFixed(7)+'" lon="'+q.lon.toFixed(7)+'">'+
           (q.alt!=null?'<ele>'+q.alt+'</ele>':'')+
           '<time>'+new Date(q.t).toISOString()+'</time></trkpt>\n';
      });
      x+='</trkseg></trk>\n';
      (NMARK.anchors()||[]).forEach(function(a){
        x+='<wpt lat="'+a.lat.toFixed(7)+'" lon="'+a.lon.toFixed(7)+'"><name>'+
           String(a.name).replace(/[<>&]/g,'')+'</name></wpt>\n';});
      x+='</gpx>\n';
      files.push({name:'trail-'+stamp()+'.gpx',mime:'application/gpx+xml',content:x});
      notes.push((NMARK.trackLength()/1000).toFixed(2)+' km of trail');
    }
  }
  var planes=get('norrie_planes');
  if(planes&&planes.length){
    files.push({name:'planes-'+stamp()+'.csv',mime:'text/csv',
      content:'strike_rhr,dip,dip_direction,n,kappa,alpha95,latitude,longitude,utc\n'+
        planes.map(function(r){
          return [r.strike.toFixed(1),r.dip.toFixed(1),(r.dipDir!=null?r.dipDir.toFixed(1):''),r.n,
            r.k?r.k.toFixed(0):'',r.a95!=null?r.a95.toFixed(2):'',
            r.pos?r.pos.lat.toFixed(6):'',r.pos?r.pos.lon.toFixed(6):'',r.when].join(',');}).join('\n')});
    notes.push(planes.length+' strike/dip readings');
  }
  var lines=get('norrie_lines');
  if(lines&&lines.length){
    files.push({name:'lineations-'+stamp()+'.csv',mime:'text/csv',
      content:'trend,plunge,n,kappa,alpha95,latitude,longitude,utc\n'+
        lines.map(function(r){
          return [r.trend.toFixed(1),r.plunge.toFixed(1),r.n,r.k?r.k.toFixed(0):'',
            r.a95!=null?r.a95.toFixed(2):'',r.pos?r.pos.lat.toFixed(6):'',
            r.pos?r.pos.lon.toFixed(6):'',r.when].join(',');}).join('\n')});
    notes.push(lines.length+' lineations');
  }
  var lab=get('norrie.labbook');
  if(lab&&lab.length){
    files.push({name:'lab-notebook-'+stamp()+'.csv',mime:'text/csv',
      content:'utc,sample,what,notes\n'+lab.map(function(e){
        return [e.t,csvRow(e.sample),csvRow(e.what),csvRow(e.body)].join(',');}).join('\n')});
    notes.push(lab.length+' notebook entries');
  }
  var drawn=get('norrie.mapdraw');
  if(drawn&&drawn.length){
    files.push({name:'mapping-'+stamp()+'.geojson',mime:'application/geo+json',
      content:JSON.stringify({type:'FeatureCollection',features:drawn.map(function(f){
        var g = f.type==='point'?{type:'Point',coordinates:[f.pts[0].lon,f.pts[0].lat]}
          : f.type==='line'?{type:'LineString',coordinates:f.pts.map(function(p){return [p.lon,p.lat];})}
          : {type:'Polygon',coordinates:[f.pts.map(function(p){return [p.lon,p.lat];})
              .concat([[f.pts[0].lon,f.pts[0].lat]])]};
        return {type:'Feature',geometry:g,properties:{name:f.name||'',colour:f.colour}};
      })},null,1)});
    notes.push(drawn.length+' mapped features');
  }
  /* one JSON that the Team sync module can absorb whole */
  var bundle={app:"Dr. Norrie's Geologist App",exported:new Date().toISOString(),
    journal:(window.NMARK?NMARK.list():[]), track:(window.NMARK?NMARK.track():[]),
    anchors:(window.NMARK?NMARK.anchors():[]),
    planes:planes||[], lineations:lines||[], labbook:lab||[], mapping:drawn||[]};
  files.push({name:'norrie-bundle-'+stamp()+'.json',mime:'application/json',
              content:JSON.stringify(bundle)});

  if(files.length<=1)return Promise.resolve({state:'nothing',notes:[]});
  return shareFiles(files,"Field data — Dr. Norrie's Geologist App", notes.join(' · '))
    .then(function(st){return {state:st,notes:notes,count:files.length};});
}

/* wire a button: give it a function returning {name,mime,content} or a canvas */
function attach(sel,make,label){
  var b=(typeof sel==='string')?document.querySelector(sel):sel;
  if(!b)return;
  var orig=label||b.textContent;
  b.onclick=function(){
    var r;
    try{ r=make(); }catch(e){ r=null; }
    if(!r){b.textContent='nothing to share';
      setTimeout(function(){b.textContent=orig;},1600);return;}
    b.textContent='Preparing…';
    var pr = (r.tagName==='CANVAS'||r.tagName==='svg')
      ? shareFigure(r,(r.getAttribute&&r.getAttribute('data-name'))||'figure')
      : shareFile(r.name,r.mime,r.content);
    pr.then(function(st){
      b.textContent = st==='shared'?'Shared ✓' : st==='downloaded'?'Saved ✓' :
                      st==='cancelled'?orig : 'nothing to share';
      setTimeout(function(){b.textContent=orig;},1900);
    });
  };
}

window.NSHARE={
  ok:function(){try{return !!(navigator.share);}catch(e){return false;}},
  filesOk:function(){
    try{return !!(navigator.canShare&&navigator.canShare({files:[new File([''],'a.txt',{type:'text/plain'})]}));}
    catch(e){return false;}
  },
  file:shareFile, files:shareFiles, text:shareText, figure:shareFigure,
  everything:shareEverything, attach:attach, stamp:stamp, safe:safe
};
})();
