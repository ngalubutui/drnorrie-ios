/* Dr. Norrie's Geologist App — GRAIN SIZE FROM A PHOTOGRAPH, TO A SCALE

   A photograph with nothing of known size in it cannot be measured, and a field
   of view typed in from memory is a guess wearing a number's clothes. So the
   scale comes from an object in the frame whose size is defined somewhere other
   than this app: a coin, a credit card cut to ISO/IEC 7810 ID-1, an AA cell.
   Drag across it, say what it is, and every pixel in the picture has a length.

   What is measured is the APPARENT diameter of what can be seen — the equivalent
   circle of each resolved area. That is not the true grain size and the module
   says so rather than quietly correcting it:

   - on a broken or weathered surface, grains stand proud and the apparent
     diameter is close to the real one;
   - on a CUT or sawn surface you are looking at random sections through grains,
     which are smaller than the grains. For spheres of diameter D the mean random
     section has diameter (pi/4)D, so the true size is the measured one times
     4/pi = 1.2732. That correction is offered, never applied silently.

   Grains touching the border of the frame are truncated by the frame itself and
   are excluded, because including them biases every statistic small.

   Nothing here uses Math.random: the same photograph must give the same numbers
   twice, or it is not a measurement. */
(function(){
"use strict";
if(window.NGRAIN)return;

/* ---------- things whose size is defined elsewhere ----------
   Diameters in millimetres, from the issuing authority's own specification.
   Deliberately not a Western list: a geologist in Arusha or Chennai has a coin
   in her pocket too. */
var SCALES=[
 {id:'card',   n:'Bank or ID card (long edge)', mm:85.60, note:'ISO/IEC 7810 ID-1 — the same everywhere on earth'},
 {id:'cardw',  n:'Bank or ID card (short edge)',mm:53.98, note:'ISO/IEC 7810 ID-1'},
 {id:'aa',     n:'AA cell (length)',            mm:50.50, note:'IEC R6 — 14.5 mm across'},
 {id:'aad',    n:'AA cell (diameter)',          mm:14.50, note:'IEC R6'},
 {id:'us25',   n:'US quarter',                  mm:24.26},
 {id:'us05',   n:'US nickel',                   mm:21.21},
 {id:'us01',   n:'US cent',                     mm:19.05},
 {id:'us10',   n:'US dime',                     mm:17.91},
 {id:'eu2',    n:'2 euro',                      mm:25.75},
 {id:'eu1',    n:'1 euro',                      mm:23.25},
 {id:'eu50c',  n:'50 euro cent',                mm:24.25},
 {id:'gb2',    n:'UK two pounds',               mm:28.40},
 {id:'gb1',    n:'UK one pound',                mm:23.43},
 {id:'gb10p',  n:'UK ten pence',                mm:24.50},
 {id:'tz100',  n:'Tanzania 100 shilling',       mm:24.00},
 {id:'ke10',   n:'Kenya 10 shilling',           mm:23.00},
 {id:'za5',    n:'South Africa 5 rand',         mm:26.00},
 {id:'in10',   n:'India 10 rupee',              mm:27.00},
 {id:'in5',    n:'India 5 rupee',               mm:23.00},
 {id:'cn1',    n:'China 1 yuan',                mm:25.00},
 {id:'jp100',  n:'Japan 100 yen',               mm:22.60},
 {id:'au2',    n:'Australia 2 dollar',          mm:20.50},
 {id:'au1',    n:'Australia 1 dollar',          mm:25.00},
 {id:'ca1',    n:'Canada 1 dollar',             mm:26.50},
 {id:'br1',    n:'Brazil 1 real',               mm:27.00},
 {id:'mx10',   n:'Mexico 10 peso',              mm:28.00}
];

/* millimetres per pixel from a span dragged across something of known size */
function scaleFromSpan(x0,y0,x1,y1,mm){
  var px=Math.hypot(x1-x0,y1-y0);
  if(!(px>0)||!(mm>0))return null;
  return mm/px;
}

/* ---------- luminance, and a deterministic threshold ---------- */
function lumaOf(px,N){
  var L=new Float32Array(N);
  for(var i=0;i<N;i++){var o=i*4;L[i]=0.299*px[o]+0.587*px[o+1]+0.114*px[o+2];}
  return L;
}
/* Otsu 1979: the threshold that maximises between-class variance. Chosen
   because it depends on the picture and not on a number somebody picked. */
function otsu(L,N){
  var h=new Float64Array(256),i;
  for(i=0;i<N;i++)h[Math.max(0,Math.min(255,L[i]|0))]++;
  var tot=N,sum=0;
  for(i=0;i<256;i++)sum+=i*h[i];
  var sumB=0,wB=0,best=0,bestT=127;
  for(i=0;i<256;i++){
    wB+=h[i]; if(!wB)continue;
    var wF=tot-wB; if(!wF)break;
    sumB+=i*h[i];
    var mB=sumB/wB, mF=(sum-sumB)/wF, between=wB*wF*(mB-mF)*(mB-mF);
    if(between>best){best=between;bestT=i;}
  }
  return bestT;
}

/* ---------- connected areas ---------- */
function components(mask,W,H,minPx){
  var N=W*H,seen=new Uint8Array(N),stack=new Int32Array(N),out=[];
  for(var s=0;s<N;s++){
    if(seen[s]||!mask[s])continue;
    var sp=0,area=0,touches=false;
    stack[sp++]=s;seen[s]=1;
    while(sp){
      var p=stack[--sp];area++;
      var x=p%W,y=(p-x)/W;
      if(x===0||y===0||x===W-1||y===H-1)touches=true;
      if(x>0   &&!seen[p-1]&&mask[p-1]){seen[p-1]=1;stack[sp++]=p-1;}
      if(x<W-1 &&!seen[p+1]&&mask[p+1]){seen[p+1]=1;stack[sp++]=p+1;}
      if(y>0   &&!seen[p-W]&&mask[p-W]){seen[p-W]=1;stack[sp++]=p-W;}
      if(y<H-1 &&!seen[p+W]&&mask[p+W]){seen[p+W]=1;stack[sp++]=p+W;}
    }
    if(area>=minPx)out.push({area:area,edge:touches});
  }
  return out;
}

/* ---------- the classification everybody uses ---------- */
function wentworth(mm){
  if(!(mm>0))return null;
  if(mm<1/256)return 'clay';
  if(mm<1/16)return 'silt';
  if(mm<0.125)return 'very fine sand';
  if(mm<0.25)return 'fine sand';
  if(mm<0.5)return 'medium sand';
  if(mm<1)return 'coarse sand';
  if(mm<2)return 'very coarse sand';
  if(mm<4)return 'granule';
  if(mm<64)return 'pebble';
  if(mm<256)return 'cobble';
  return 'boulder';
}
function phi(mm){return -Math.log(mm)/Math.LN2;}
/* Random plane sections through a sphere of diameter D have mean diameter
   (pi/4)D, so a measurement made on a cut surface is short by that factor. */
var SECTION_FACTOR=4/Math.PI;

function pct(sorted,f){
  if(!sorted.length)return null;
  var i=(sorted.length-1)*f, lo=Math.floor(i), hi=Math.ceil(i);
  return lo===hi?sorted[lo]:sorted[lo]+(sorted[hi]-sorted[lo])*(i-lo);
}

/* ---------- the measurement ----------
   px      RGBA bytes, W*H*4
   mmPerPx from scaleFromSpan
   opts    {span:[x0,y0,x1,y1] the line dragged across the scale object, whose
            whole connected region is removed from the statistics; dark:true to
            measure dark grains rather than pale; minPx smallest resolved area} */
function measure(px,W,H,mmPerPx,opts){
  opts=opts||{};
  var N=W*H,L=lumaOf(px,N),t=otsu(L,N),i;
  /* Otsu's threshold defines the classes as [0..t] and [t+1..255], so the pale
     class is L > t. Writing L >= t instead makes a two-tone picture come back as
     one object covering the whole frame — which is exactly what it did. */
  var dark=!!opts.dark, mask=new Uint8Array(N);
  for(i=0;i<N;i++)mask[i]=(dark?(L[i]<=t):(L[i]>t))?1:0;
  /* The scale object is not a grain. The line was dragged ACROSS it, so the
     object is the connected region that line lies in — flood-fill from the
     dragged pixels and take exactly that away, however big it is. A padded box
     cannot do this: a coin is taller than the line drawn across it, and its top
     and bottom came back as two crescent-shaped "grains". */
  var scalePx=0;
  if(opts.span){
    var sx0=opts.span[0],sy0=opts.span[1],sx1=opts.span[2],sy1=opts.span[3];
    var steps=Math.ceil(Math.hypot(sx1-sx0,sy1-sy0))+1;
    for(var st=0;st<=steps;st++){
      var fx=Math.round(sx0+(sx1-sx0)*st/steps),fy=Math.round(sy0+(sy1-sy0)*st/steps);
      if(fx<0||fy<0||fx>=W||fy>=H)continue;
      var seed=fy*W+fx;
      if(!mask[seed])continue;
      var stk=new Int32Array(N),sp=0;
      stk[sp++]=seed;mask[seed]=0;
      while(sp){
        var q=stk[--sp];scalePx++;
        var qx=q%W,qy=(q-qx)/W;
        if(qx>0   &&mask[q-1]){mask[q-1]=0;stk[sp++]=q-1;}
        if(qx<W-1 &&mask[q+1]){mask[q+1]=0;stk[sp++]=q+1;}
        if(qy>0   &&mask[q-W]){mask[q-W]=0;stk[sp++]=q-W;}
        if(qy<H-1 &&mask[q+W]){mask[q+W]=0;stk[sp++]=q+W;}
      }
    }
  }
  var minPx=opts.minPx||12;
  var comps=components(mask,W,H,minPx);
  var kept=comps.filter(function(c){return !c.edge;});
  var dropped=comps.length-kept.length;
  if(kept.length<8){
    return {ok:false, n:kept.length, droppedAtEdge:dropped,
      why:'Too few whole grains are resolved to measure — '+kept.length+
          ' complete, '+dropped+' cut by the edge of the frame. Fill more of the '+
          'frame with the specimen, or photograph it closer.'};
  }
  var d=kept.map(function(c){return 2*Math.sqrt(c.area/Math.PI)*mmPerPx;})
            .sort(function(a,b){return a-b;});
  var d16=pct(d,0.16),d50=pct(d,0.50),d84=pct(d,0.84);
  var sorting=(d16>0&&d84>0)?Math.sqrt(d84/d16):null;
  return {
    ok:true, n:d.length, droppedAtEdge:dropped, scalePx:scalePx,
    mmPerPx:mmPerPx,
    d10:pct(d,0.10), d16:d16, d50:d50, d84:d84, d90:pct(d,0.90),
    smallest:d[0], largest:d[d.length-1],
    sorting:sorting,
    sortingWord:sorting==null?null:(sorting<1.5?'well sorted':sorting<3?'moderately sorted':'poorly sorted'),
    phi50:phi(d50),
    wentworth:wentworth(d50),
    /* what the number would become if this face is a cut section */
    ifCutSurface:{d50:d50*SECTION_FACTOR, wentworth:wentworth(d50*SECTION_FACTOR),
                  factor:SECTION_FACTOR},
    limits:'Apparent diameters of what is resolved in one view, as equivalent '+
      'circles. Grains cut by the frame are excluded ('+dropped+' of them). '+
      'On a sawn face these are sections through grains and read small by 4/pi; '+
      'on a broken face they are close to true. Anything finer than about '+
      (2*Math.sqrt(minPx/Math.PI)*mmPerPx).toFixed(3)+' mm cannot be resolved at '+
      'this scale and is not in the count.'
  };
}

window.NGRAIN={
  SCALES:SCALES, scaleFromSpan:scaleFromSpan, measure:measure,
  wentworth:wentworth, phi:phi, otsu:otsu, components:components,
  SECTION_FACTOR:SECTION_FACTOR, percentile:pct
};
})();
