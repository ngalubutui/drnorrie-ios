/* Dr. Norrie's Geologist App — units for a scientific instrument
   Principle: ONE clearly labelled number in the working unit, with the
   conversion available quietly beside it. Never an unlabelled number, and
   never two competing primaries.

   Default is metres, everywhere. That is the scientific standard: SI is what
   journals require and what most of the world works in. Feet remain a real
   working unit in US wellsite and some mining practice, so the whole app can
   be switched — but the choice is explicit, recorded, and shown on the number.

   Fixed by convention, never converted:
     grain size  millimetres and phi
     orientation degrees
     assay       ppm / ppb / %
     gas         ppm / units                                                */
(function(){
  var stored=null; try{ stored=localStorage.getItem('norrie_units'); }catch(e){}
  var unit = stored || 'm';                       // SI default, worldwide
  var MODES=[['m','metres'],['ft','feet']];

  function set(u){ unit=u; try{ localStorage.setItem('norrie_units',u); }catch(e){}
    document.dispatchEvent(new Event('unitschange')); }
  function get(){ return unit; }

  /* primary value, always carrying its unit */
  function len(m,dp){
    if(m==null||isNaN(m)) return '—';
    dp=(dp==null)?1:dp;
    return unit==='ft' ? (m/0.3048).toFixed(dp===0?0:1)+' ft' : m.toFixed(dp)+' m';
  }
  /* the quiet conversion that sits beside it — never the headline */
  function alt(m,dp){
    if(m==null||isNaN(m)) return '';
    dp=(dp==null)?1:dp;
    return unit==='ft' ? '('+m.toFixed(dp)+' m)' : '('+(m/0.3048).toFixed(0)+' ft)';
  }
  /* both, for a written record where the reader is unknown */
  function both(m,dp){ var a=len(m,dp),b=alt(m,dp); return b? a+'  '+b : a; }

  function toM(v,u){ return (u||unit)==='ft' ? v*0.3048 : v; }
  function fromM(m,u){ return (u||unit)==='ft' ? m/0.3048 : m; }
  function symbol(){ return unit==='ft' ? 'ft' : 'm'; }

  window.NU={ len:len, alt:alt, both:both, toM:toM, fromM:fromM,
              unit:get, setUnit:set, symbol:symbol, modes:MODES };

  window.NUtoggle=function(el){
    if(!el)return;
    function paint(){ el.textContent='Working in '+(unit==='ft'?'feet':'metres'); }
    el.onclick=function(){ set(unit==='ft'?'m':'ft'); };
    paint(); document.addEventListener('unitschange',paint);
  };
})();
