// A tab keeps its original key bindings until navigation. Switching another
// tab must never redirect an in-flight edit to a different customer's plan.
(function(root){
  const indexKey='lucraProjects.v1', recoveryKey='lucraProjectRecovery.v1';
  const initial='original';
  const scoped=(key,id)=>id===initial?key:key+':'+id;
  const names=path=>({
    list:'lucraCustomerCollection', title:'lucraCustomerCollectionTitle',
    needs:'lucraLotRequirements', amounts:'lucraQuoteAmounts.v1', status:'lucraResponsiveSavedStatus',
    photos:'lucraPhotoPreferences.v1:'+path, plan:'lucra-container-plan-v1',
    searches:'lucraSavedSearches.v1', recent:'lucraRecentLots.v1:'+path,
    filters:'lucraCustomerFilters', browsing:'lucraResponsiveBrowsing', category:'lucraMaterialCategory', size:'lucraSlabDimensions'
  });
  const portable=['list','title','needs','amounts','status','photos','plan','searches'];
  function check(ok){if(!ok)throw new Error('Invalid project')}
  function label(name){
    check(typeof name==='string' && name.trim() && name.length<=64 && !/[\p{Cc}]/u.test(name));
    return name.trim();
  }
  function index(raw){
    if(raw===null)return {version:1,active:initial,items:[{id:initial,name:''}]};
    const data=JSON.parse(raw);
    check(data.version===1 && data.items.some(item=>item.id===data.active));
    const all=data.removed?[...data.items,data.removed]:data.items;
    check(new Set(all.map(item=>item.id)).size===all.length);
    for(const {id,name} of all){
      check(id===initial || typeof id==='string' && /^[a-f0-9-]{36}$/.test(id));
      if(id!==initial || name!=='')label(name);
    }
    return data;
  }

  function open(storage,path,uuid,notify=()=>{},migrate=true){
    const bases=names(path), keysFor=id=>Object.fromEntries(
      Object.entries(bases).map(([field,key])=>[field,scoped(key,id)]));
    let raw=null, data=index(null), blocked=false, bound=initial;
    function fail(){blocked=true;notify()}
    function put(key,value){
      storage.setItem(key,value);
      check(storage.getItem(key)===value);
    }
    function collect(id){
      const keys=keysFor(id), payload={};
      for(const field of portable){
        const value=storage.getItem(keys[field]);
        if(value!==null)payload[field]=value;
      }
      return payload;
    }
    function current(){
      const latest=storage.getItem(indexKey);
      // Another tab may have registered the same original, unnamed project
      // after this tab's first save. No keys or active project changed.
      if(raw===null && latest===JSON.stringify(data))raw=latest;
      if(blocked || bound!==data.active || latest!==raw){fail();throw new Error('Reload before editing projects')}
    }
    function commit(next){
      current();
      const text=JSON.stringify(next);
      put(indexKey,text);
      raw=text;data=next;
    }
    try{
      raw=storage.getItem(indexKey);
      data=index(raw);
      if(raw===null && migrate){
        const original=collect(initial);
        if(Object.values(original).some(v=>v && v!=='[]' && v!=='{}')){
          // Copy before registering the existing keys. A partially completed
          // migration is safe to retry and never replaces the first backup.
          if(storage.getItem(recoveryKey)===null)put(recoveryKey,JSON.stringify({version:1,payload:original}));
          check(JSON.parse(storage.getItem(recoveryKey)).version===1);
          commit(data);
        }
      }
    }catch{fail()}
    bound=data.active;
    const keys=keysFor(bound);
    function setItem(key,value){
      current();
      try{put(key,value)}catch(error){fail();throw error}
    }
    function create(name,payload={}){
      current();
      const item={id:uuid(),name:label(name)}, dest=keysFor(item.id);
      check(![...data.items,data.removed].some(other=>other?.id===item.id));
      const touched=[];
      try{
        for(const field of portable){
          if(payload[field]==null)continue;
          check(typeof payload[field]==='string' && storage.getItem(dest[field])===null);
          touched.push(dest[field]);
          put(dest[field],payload[field]);
        }
        commit({...data,items:[...data.items,item],active:item.id});
      }catch(error){
        for(const key of touched)storage.removeItem(key);
        throw error;
      }
    }
    function remove(){
      const removed=data.items.find(item=>item.id===bound);
      const items=data.items.filter(item=>item!==removed);
      check(items.length>0);
      const previous=data.removed;
      commit({...data,items,removed,active:items[0].id});
      // Only the last deletion is undoable. The migration backup is separate.
      if(previous)for(const key of Object.values(keysFor(previous.id)))storage.removeItem(key);
    }
    const recover=()=>{
      const copy=JSON.parse(storage.getItem(recoveryKey));
      check(copy?.version===1 && copy.payload && typeof copy.payload==='object');
      return copy.payload;
    };
    return {
      keys,setItem,create,remove,recover,collect:()=>collect(bound),
      removeItem(key){current();storage.removeItem(key)},
      get blocked(){return blocked}, get data(){return data},
      get backup(){try{return !!storage.getItem(recoveryKey)}catch{return false}},
      get item(){return data.items.find(item=>item.id===bound)},
      rename(name){
        const items=data.items.map(item=>item.id===bound?{...item,name:label(name)}:item);
        commit({...data,items});
      },
      switchTo(id){
        check(data.items.some(item=>item.id===id));
        commit({...data,active:id});
      },
      undo(){
        const {removed,...rest}=data;
        check(removed);
        commit({...rest,items:[...data.items,removed],active:removed.id});
      }
    };
  }

  // A refresh may add, update or remove matches. Only opening that search
  // acknowledges its new baseline. Ignore older snapshots and failed loads.
  function changes(before,now){
    if(!before || !now || !Number.isFinite(Date.parse(now.at)) || Date.parse(now.at)<Date.parse(before.at))return null;
    const old=new Map(before.rows), next=new Map(now.rows);
    const added=[],updated=[],gone=[];
    for(const [id,stamp] of next){
      if(!old.has(id))added.push(id);
      else if(old.get(id)!==stamp)updated.push(id);
    }
    for(const id of old.keys())if(!next.has(id))gone.push(id);
    return {added,updated,gone};
  }
  const api={open,changes,check,label};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else if(!salesUnlocked){
    let storage;
    try{storage=root.localStorage}catch{}
    const url=new URL(location.href);
    const privatePage=(!url.hash||url.hash==='#catalog') &&
      !['collection','results','photo','stone','block','fit','view','plan','add'].some(k=>url.searchParams.has(k));
    root.LucraProjects=Object.assign(open(storage,url.pathname.replace(/index\.html$/,''),
      ()=>crypto.randomUUID(),()=>root.dispatchEvent(new Event('project-storage-error')),privatePage),
      {changes,check,label,privatePage});
  }
})(typeof window==='undefined'?null:window);
