// An image position is never a slab ID. Keep the file too, so a new photo at
// the same position cannot silently inherit a buyer's preference.
(function(root){
  function reference(image){
    const fileId=image?.fileId;
    if(typeof fileId!=='string'||!/^[-\w]+$/.test(fileId))return null;
    const slab=image.type==='slab' && /^[1-9]\d*$/.test(image.slabNumber) ? String(image.slabNumber) : '';
    return {id:slab?'slab-'+slab:'photo-'+fileId,fileId,slab,
      label:String((!slab && image.type==='slab' && image.name)||image.label||image.name||fileId).trim().slice(0,100)};
  }
  function resolve(lot,refs){
    const byFile=new Map((lot?.images||[]).map((im,i)=>[im.fileId,i]));
    const valid=[],stale=[];
    for(const ref of refs){
      const index=byFile.get(ref.fileId);
      const current=reference(lot?.images?.[index]);
      if(!lot?.sold && current && current.id===ref.id)valid.push({...current,index});
      else stale.push(ref);
    }
    return {valid,stale};
  }
  function restore(raw){
    const lots=new Map();
    try{
      for(const [key,value] of JSON.parse(raw||'[]')){
        if(typeof key!=='string'||!Array.isArray(value?.refs)||typeof value.name!=='string')continue;
        const unique=new Map();
        for(const ref of value.refs){
          if(typeof ref?.label!=='string'||typeof ref.slab!=='string')continue;
          const checked=reference({...ref,type:'slab',slabNumber:ref.slab});
          if(checked && checked.id===ref.id)unique.set(checked.id,checked);
        }
        if(unique.size)lots.set(key,{name:value.name,refs:[...unique.values()]});
      }
    }catch{} // Unavailable or malformed local data must not block the catalogue.
    return lots;
  }
  const api={reference,resolve,restore};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.LucraSlabPreferences=api;
})(typeof window!=='undefined'?window:this);
