// Catalogue records, share links, projects and packing logic stay metric.
// A rounded display value must never replace the original filter threshold.
(function(root){
  const factors={length:2.54,area:0.09290304,thickness:25.4};
  const filters={minSlabLength:'length',minSlabWidth:'length',minArea:'area',maxArea:'area',minFitArea:'area'};
  const requirementTypes=['length','length',null,null,'area','area','thickness','area'];
  // Area alone accepts digit groups. Keep decimal commas for measurements
  // and use the buyer's language to resolve a single ambiguous separator.
  function parseArea(value,turkish=false){
    const raw=value.trim();
    if(/^[1-9]\d{0,2}(?:,\d{3}){1,2}(?:\.\d+)?$/.test(raw)&&(!turkish||raw.includes('.')||raw.split(',').length>2))return raw.replaceAll(',','');
    if(/^[1-9]\d{0,2}(?:\.\d{3}){1,2}(?:,\d+)?$/.test(raw)&&(turkish||raw.includes(',')||raw.split('.').length>2))return raw.replaceAll('.','').replace(',','.');
    if(/^[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3}){1,2}(?:[.,]\d+)?$/.test(raw))return raw.replace(/\s/g,'').replace(',','.');
    return raw.replace(',','.');
  }
  function measurements(imperial=false,tr=false){
    const stored=new WeakMap();
    const length=imperial?'in':'cm',area=imperial?'ft²':'m²',thickness=imperial?'in':'mm';
    const rounded=(n,digits)=>Number(n.toFixed(digits));
    const toMetric=(v,kind)=>imperial&&kind&&v!=null?rounded(Number(v)*factors[kind],10):v;
    const fromMetric=(v,kind)=>imperial&&kind&&v!=null?Number(v)/factors[kind]:v;
    function readable(n,places){
      const shown=rounded(n,places);
      // Tiny positive thresholds must not appear as zero or use exponent notation.
      return shown===0&&n>0?n.toFixed(10).replace(/0+$/,''):String(shown);
    }
    const display=(v,kind,places=kind==='thickness'?3:2)=>{
      if(v==null||v==='')return '';
      if(!imperial||!kind){
        // Preserve typed trailing zeroes, but keep converted area fields readable.
        if(kind==='area'&&/\.\d{2}\d*[1-9]/.test(String(v)))return readable(Number(v),2);
        return String(v);
      }
      const converted=fromMetric(v,kind);
      // Keep any exact inch threshold the buyer originally entered.
      if(kind==='length'&&toMetric(rounded(converted,6),kind)===Number(v))return readable(converted,6);
      return readable(converted,places);
    };
    const localized=v=>(typeof tr==='function'?tr():tr)?String(v).replace('.',','):String(v);
    const areaLimit=v=>localized(display(v,'area'));
    // A net value with two decimals plus a percentage may need four.
    const targetArea=v=>localized(readable(fromMetric(Number(v),'area'),4));
    const distance=v=>localized(display(v,'length'));
    const gauge=v=>localized(display(v,'thickness'))+' '+thickness;
    const average=(a,b)=>[a,b].map(v=>imperial?distance(v):Math.round(v)).join(' × ')+' '+length;
    function listed(text,inches=imperial){
      if(!inches)return text;
      // Leave unrecognized supplier annotations intact, including their units.
      return String(text).replace(/^([\d.,\s×xX–-]+)\s*cm$/i,(_,size)=>
        size.trim().replace(/\d+(?:[.,]\d+)?/g,n=>localized(rounded(Number(n.replace(',','.'))/2.54,2)))+' in');
    }
    const areaInput=value=>parseArea(value,typeof tr==='function'?tr():tr);
    function read(el){
      if(!el)return '';
      const raw=(el.value||'').trim(),original=stored.get(el);
      if(original&&original.text===raw)return original.metric;
      const text=filters[el.id]==='area'?areaInput(raw):raw;
      if(el.id==='dimensionFilter'&&imperial&&text&&!/(?:cm|in)$/i.test(text))return text+' in';
      const kind=filters[el.id];
      if(!imperial||!kind||!text||!Number.isFinite(+text))return text;
      return String(toMetric(text,kind));
    }
    function write(el,value){
      const raw=String(value??''),kind=filters[el.id];
      if(el.id==='dimensionFilter'){
        const inches=/\s*in$/i.test(raw);
        el.value=raw&&imperial&&!inches&&!/cm$/i.test(raw)?raw+' cm':raw;
      }else el.value=kind?display(raw,kind):raw;
      // A converted value can need more decimals than a buyer can type.
      // Permit just that value until the user starts a new edit.
      if(kind&&el.dataset?.inputPattern){
        const precise=/^\d+\.\d+$/.test(el.value)?'|'+el.value.replace('.','[.]'):'';
        el.pattern=el.dataset.inputPattern+precise;
      }
      if(kind||el.id==='dimensionFilter')stored.set(el,{text:el.value,metric:raw});
    }
    // Editing a different field must not round a previously saved requirement.
    function edit(value,original,i,stockMm=null){
      const kind=requirementTypes[i];
      if(value!=null&&original!=null&&value===Number(display(original,kind)))return original;
      // A buyer re-entering a displayed 0.787 in slab means its listed 20 mm.
      if(imperial&&kind==='thickness'&&stockMm!=null&&value===Number(display(stockMm,kind)))return stockMm;
      return toMetric(value,kind);
    }
    const initial=(value,i)=>display(value,requirementTypes[i]);
    const units=text=>text.replace(/\bcm\b/g,length).replace(/m²/g,area).replace(/\bmm\b/g,thickness);
    return {imperial,areaInput,length,area,thickness,display,areaLimit,targetArea,distance,gauge,average,listed,read,write,edit,initial,units,
      forget:el=>stored.delete(el),
      areaValue:v=>fromMetric(v,'area'),lengthValue:v=>fromMetric(v,'length')};
  }
  if(typeof module!=='undefined'&&module.exports){measurements.parseArea=parseArea;module.exports=measurements;return}
  const key='lucraBuyerUnits.v1:'+location.pathname.replace(/(?:index|classic)\.html$/,'');
  let imperial=false;
  try{imperial=!salesUnlocked&&localStorage.getItem(key)==='imperial'}catch{}
  root.LucraUnits=measurements(imperial,()=>language==='tr');
  document.addEventListener('DOMContentLoaded',()=>{
    const select=document.getElementById('buyerUnits');
    if(!select||salesUnlocked)return;
    const tr=language==='tr';
    const names=tr?{metric:'Metrik',imperial:'İnç'}:{metric:'Metric',imperial:'Imperial'};
    const unitLabel=document.getElementById('buyerUnitLabel');
    select.value=imperial?'imperial':'metric';
    select.setAttribute('aria-label',tr?'Ölçü birimleri':'Measurement units');
    select.options[0].textContent=names.metric+' (cm, m²)';
    select.options[1].textContent=names.imperial+' (in, ft²)';
    select.closest('.unit-picker').hidden=false;
    function labels(){
      const u=root.LucraUnits;
      unitLabel.textContent=names[select.value];
      for(const el of [minArea,maxArea,minFitArea]){
        el.closest('label').querySelector('span').textContent=u.units(t(el.id));
      }
      for(const option of thicknessFilter.options)if(option.value!=='all')option.textContent=u.gauge(option.value);
      const group=document.querySelector('.preview-dimension-fields');
      if(group){
        group.querySelector('legend').textContent=u.units(tr?'Minimum plaka ölçüleri (cm)':'Minimum slab dimensions (cm)');
        group.querySelector('#minSlabLength').placeholder=u.imperial?'115':'290';
        group.querySelector('#minSlabWidth').placeholder=u.imperial?'70':'190';
      }
      dimensionFilter.placeholder=(tr?'örn. ':'e.g. ')+(u.imperial?'118.11 × 70.87 in':'300 × 180 cm');
    }
    labels();
    document.addEventListener('input',event=>root.LucraUnits.forget(event.target),true);
    select.addEventListener('change',()=>{
      const fields=[...Object.keys(filters).map(id=>document.getElementById(id)),dimensionFilter].filter(Boolean);
      const values=fields.map(root.LucraUnits.read);
      imperial=select.value==='imperial';
      root.LucraUnits=measurements(imperial,tr);
      fields.forEach((field,i)=>root.LucraUnits.write(field,values[i]));
      try{localStorage.setItem(key,select.value)}catch{}
      labels();
      render();
    });
  },{once:true});
})(typeof window!=='undefined'?window:this);
