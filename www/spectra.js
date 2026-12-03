/* Dr. Norrie's Geologist App — THE SPECTRAL LIBRARY

   A grating over a phone camera is a hand spectroscope. It works in the visible,
   roughly 400 to 700 nm, and it sees ABSORPTION BANDS — the wavelengths a stone
   swallows on the way through. So the right reference is the gemmological set
   that a hand spectroscope has always been read against, not the Raman or
   infrared libraries, which measure a different thing entirely.

   HONEST LIMITS, stated once and carried through every answer:
   - A phone grating resolves perhaps 5 to 10 nm at best. Quoting a band to a
     tenth of a nanometre would be false precision, so tolerances are generous
     and the matching says so.
   - Bands are caused by an ION, not by a mineral. Chromium looks like chromium
     in a ruby and in an emerald. A spectrum narrows the field; it does not name
     the stone by itself.
   - Absence of a band is weak evidence. A dark stone, a thick stone, or a poor
     light source hides bands that are really there.

   The library is therefore built around CAUSE first — which ion is doing it —
   and then the stones that ion is usually found in.                          */
(function(){
"use strict";
if(window.NSPEC)return;

/* nm, and how strongly diagnostic each band is: 3 = would settle it,
   2 = strong support, 1 = consistent but common                              */
var LIB=[
 {name:'Almandine garnet', ion:'Fe2+', colour:'red to brownish red',
  bands:[[505,3],[527,3],[576,3],[617,1],[689,1]],
  note:'The three bands at 505, 527 and 576 are the classic almandine picture, and '+
       'they are strong enough to be seen in almost any red garnet. Nothing else red '+
       'shows exactly this trio.'},
 {name:'Peridot', ion:'Fe2+', colour:'yellow-green to olive',
  bands:[[453,3],[473,3],[493,3]],
  note:'Three bands crowded in the blue. In a pale stone only the middle one may show.'},
 {name:'Ruby', ion:'Cr3+', colour:'red',
  bands:[[694,3],[692,2],[476,2],[475,2],[468,1]],
  emission:[694],
  note:'A bright doublet right at the red end, which is fluorescence rather than '+
       'absorption — it looks like a line switched on, not a line missing. With a '+
       'broad swallowed region through the yellow-green.'},
 {name:'Emerald', ion:'Cr3+', colour:'green',
  bands:[[683,3],[680,2],[637,1],[477,2]],
  emission:[683,680],
  note:'Chromium again, but in beryl the red lines sit near 680 rather than 694. '+
       'The difference between ruby and emerald here is about ten nanometres, which '+
       'is at the edge of what a phone can resolve.'},
 {name:'Blue sapphire', ion:'Fe3+ / Fe2+-Ti4+', colour:'blue',
  bands:[[450,3],[460,2],[470,2]],
  note:'The 450 band is the one that matters. Seeing it says iron, and iron in a blue '+
       'sapphire is a strong argument for natural rather than synthetic — though not a proof.'},
 {name:'Zircon', ion:'U', colour:'any, often brown, green or colourless',
  bands:[[653,3],[659,2],[621,1],[589,1]],
  note:'A sharp narrow line near 653 from uranium. Very few things give a line that '+
       'narrow, so it is close to diagnostic when you see it.'},
 {name:'Spessartine garnet', ion:'Mn2+ / Fe2+', colour:'orange',
  bands:[[432,3],[424,2],[485,2],[460,1]],
  note:'Manganese pushes the bands further into the violet than almandine does.'},
 {name:'Synthetic blue spinel', ion:'Co2+', colour:'strong blue',
  bands:[[540,3],[580,3],[635,3]],
  note:'Three broad bands evenly spaced. <b>Cobalt is nearly always a synthetic or a '+
       'glass</b> — natural cobalt-blue stones are rare, so this pattern is a warning '+
       'as much as an identification.'},
 {name:'Blue glass or paste', ion:'Co2+', colour:'blue',
  bands:[[535,2],[580,3],[655,2]],
  note:'The same cobalt picture. Check for bubbles and a warm feel against the cheek.'},
 {name:'Amethyst', ion:'Fe', colour:'purple',
  bands:[[545,2]],
  note:'One broad shallow region and little else. A weak spectrum on a purple stone '+
       'is itself mildly informative.'},
 {name:'Jadeite (green)', ion:'Cr3+ / Fe', colour:'green',
  bands:[[437,3],[630,2],[655,2],[690,2]],
  note:'The 437 line is the jadeite signature and survives even in poor light. The '+
       'chromium trio in the red appears in the better green material.'},
 {name:'Nephrite', ion:'Fe2+', colour:'green',
  bands:[[498,2],[460,1],[509,1]],
  note:'Weaker and less tidy than jadeite, and no 437 line.'},
 {name:'Malachite', ion:'Cu2+', colour:'green',
  bands:[[460,1]],
  broad:[[600,700,3]],
  note:'Copper swallows the whole red end, which is why it is green. Broad, not banded.'},
 {name:'Turquoise', ion:'Cu2+', colour:'blue-green',
  bands:[[432,2],[420,2]],
  broad:[[600,700,2]],
  note:'Two bands in the violet, and copper taking the red.'},
 {name:'Chrysoberyl / alexandrite', ion:'Cr3+ / Fe3+', colour:'green to yellow',
  bands:[[680,3],[678,2],[665,1],[645,1],[444,2]],
  note:'The 444 band is chrysoberyl. If it changes colour under different lights, '+
       'the chromium lines near 680 will be there too.'},
 {name:'Red spinel', ion:'Cr3+', colour:'red',
  bands:[[685,3],[675,2],[665,2],[656,1],[540,1]],
  emission:[685,675,665],
  note:'Chromium once more, but spinel fluoresces as a group of several lines — the '+
       '"organ pipes" — where ruby gives one strong doublet. That is how the two are told apart.'},
 {name:'Yellow or green sapphire', ion:'Fe3+', colour:'yellow to green',
  bands:[[450,3],[460,2],[470,2]],
  note:'Same iron bands as blue sapphire. The spectrum does not know the colour.'},
 {name:'Idocrase / vesuvianite', ion:'Fe', colour:'green to brown',
  bands:[[461,2]],
  note:'A single band, easily missed.'},
 {name:'Enstatite', ion:'Fe2+', colour:'green to brown',
  bands:[[506,3],[548,1],[459,1]],
  note:'The 506 band is narrow and characteristic.'},
 {name:'Diamond (Cape series)', ion:'N', colour:'colourless to yellow',
  bands:[[415,3],[478,1],[465,1]],
  note:'The 415 line, right at the violet edge, is the Cape series. Hard to see with '+
       'a phone because it sits where the sensor is least sensitive — <b>not seeing it '+
       'proves nothing at all.</b>'}
];

/* how close counts as a match, given what a phone grating can actually resolve */
var TOL=8;          /* nm */
var TOL_WIDE=14;    /* still worth mentioning */

function matchOne(ref, obs){
  var hit=[], miss=[], stray=obs.slice();
  var score=0, possible=0;
  (ref.bands||[]).forEach(function(b){
    var nm=b[0], w=b[1];
    possible+=w;
    var best=null, bestD=1e9;
    obs.forEach(function(o){
      var d=Math.abs(o-nm);
      if(d<bestD){bestD=d;best=o;}
    });
    if(best!=null && bestD<=TOL){
      score+=w*(1-bestD/(TOL*2));      /* closer counts for more */
      hit.push({nm:nm,seen:best,off:bestD,w:w});
      var i=stray.indexOf(best); if(i>=0)stray.splice(i,1);
    } else if(best!=null && bestD<=TOL_WIDE){
      score+=w*0.25;
      hit.push({nm:nm,seen:best,off:bestD,w:w,loose:true});
      var j=stray.indexOf(best); if(j>=0)stray.splice(j,1);
    } else {
      miss.push({nm:nm,w:w});
    }
  });
  /* a broad swallowed region, if the reference has one */
  (ref.broad||[]).forEach(function(b){
    possible+=b[2];
    var inside=obs.filter(function(o){return o>=b[0]&&o<=b[1];}).length;
    if(inside){ score+=b[2]*0.6;
      hit.push({nm:Math.round((b[0]+b[1])/2),seen:null,broad:true,w:b[2]}); }
  });
  /* A reference with one band could otherwise score full marks off a single lucky
     hit — idocrase has exactly one line and would steal a peridot reading. So the
     score is also multiplied by COVERAGE: how much of what she actually saw this
     reference explains. An explanation that ignores two of three bands is a poor
     explanation, however well it fits the third. */
  var explained=obs.length-stray.length;
  var coverage=obs.length?explained/obs.length:0;
  var fit=possible?score/possible:0;
  return {ref:ref, score:fit*coverage, fit:fit, coverage:coverage,
          hit:hit, miss:miss, stray:stray,
          strongMissed:miss.filter(function(m){return m.w>=3;}).length};
}

function match(obs){
  if(!obs||!obs.length)return [];
  var out=LIB.map(function(r){return matchOne(r,obs);});
  out.sort(function(a,b){return b.score-a.score;});
  return out.filter(function(r){return r.score>0.05;});
}

/* what the spectrum says about an ion, which is the honest unit of evidence */
function ions(obs){
  var m={};
  match(obs).slice(0,6).forEach(function(r){
    if(r.score<0.3)return;
    (r.ref.ion||'').split(' / ').forEach(function(i){
      m[i]=Math.max(m[i]||0, r.score);
    });
  });
  return Object.keys(m).map(function(k){return {ion:k,score:m[k]};})
    .sort(function(a,b){return b.score-a.score;});
}

/* hand the result to the identification key as one more observation */
function record(obs, best){
  try{
    localStorage.setItem('norrie.spectrum', JSON.stringify({
      bands:obs, when:new Date().toISOString(),
      top:(best||[]).slice(0,4).map(function(r){
        return {name:r.ref.name, score:+r.score.toFixed(3), ion:r.ref.ion};})
    }));
  }catch(e){}
}
function stored(){
  try{
    var s=JSON.parse(localStorage.getItem('norrie.spectrum')||'null');
    if(!s)return null;
    /* a spectrum from three days ago is not evidence about this rock */
    if(Date.now()-Date.parse(s.when) > 6*3600000)return null;
    return s;
  }catch(e){return null;}
}
function clear(){try{localStorage.removeItem('norrie.spectrum');}catch(e){}}

/* the weight the key should give a candidate, from the spectrum alone */
function weightFor(name){
  var s=stored();
  if(!s||!s.top||!s.top.length)return 1;
  var n=String(name||'').toLowerCase();
  var w=1;
  s.top.forEach(function(t){
    if(t.score<0.35)return;
    var ref=String(t.name).toLowerCase();
    /* match on the distinctive word, so "Almandine garnet" lifts "Garnet group" */
    var words=ref.split(/[^a-z]+/).filter(function(x){return x.length>3;});
    var hit=words.some(function(x){return n.indexOf(x)>=0;}) || ref.indexOf(n)>=0;
    if(hit)w=Math.max(w, 1 + t.score*3);      /* up to 4x for a confident match */
  });
  return w;
}

window.NSPEC={
  library:LIB, match:match, ions:ions, record:record, stored:stored, clear:clear,
  weightFor:weightFor, tolerance:TOL,
  count:LIB.length
};
})();
