// Only these ten reviewed public covers are eligible. Coordinates were marked
// on a 400 × 240 reference grid. The source keeps its actual aspect ratio.
(() => {
  const samples=[
    ['K6584','14dJpRUJBRbn-XNBjGl4AWvMZLs27j60U',432,0.6,[[28,6],[370,14],[359,210],[53,228]]],
    ['K6392','1e1lso4jlakXpe-SBb7D8hJCaizcuPmZb',394,1.5,[[18,37],[368,29],[366,227],[20,239]]],
    ['K6596','1DUIOF9szZ8TmzWCeQbXG73-QH8GrWjGc',525,1.5,[[6,62],[373,48],[365,211],[323,217],[34,221]]],
    ['K6131','1UEVMMWc1bmOeZZHTn_lc7T6gKJ1HCQ9P',502,-0.2,[[7,19],[392,17],[385,233],[11,229]]],
    ['K1442','1WcAkuLWT6ALiWpkjS7mALf8EuUDCNO2B',412,-0.5,[[9,18],[398,23],[389,230],[24,225],[18,207],[6,60]]],
    ['K5080','1HAOH4g6xFyyW5NfK9k7IkCyJcew4_bPW',467,0.3,[[2,9],[72,16],[205,13],[397,5],[386,232],[12,231]]],
    ['K3619','1Y-E407g8OlYalC6zofho6kuqoca1lOSl',440,-0.4,[[9,3],[391,6],[387,219],[379,231],[14,228]]],
    ['K6127','1AZ_ChdnpNSYrJqJuZc8rDm31cyJb61oS',451,0.4,[[17,18],[382,24],[376,214],[32,226]]],
    ['K6443','1BU7itx7KLR4jeNtiWi7JDkZg9aLgEVnu',474,-0.6,[[35,23],[150,23],[380,35],[372,205],[307,223],[37,224]]],
    ['K6457','1GkIZblyjK4J33ZhzIeTByf3WGJ4_Tl5g',394,-0.2,[[35,16],[349,24],[334,231],[47,234]]]
  ];
  const $=selector=>document.querySelector(selector);
  const el=(tag,label)=>{
    const node=document.createElement(tag);
    if(label)node.textContent=label;
    return node;
  };
  const lang=new URLSearchParams(location.search).get('lang');
  let turkish=lang==='tr',choice=1,rows;
  if(!lang)try{turkish=localStorage.getItem('lucraLanguage')==='tr'}catch{}
  const say=(en,tr)=>turkish?tr:en;
  const modes=()=>[say('Original','Orijinal'),say('Framed','Kadrajlı'),say('Neutral','Nötr fon')];
  const dialog=$('dialog');

  function place(image,mode,height,angle,vertices){
    const ratio=700/height;
    // Contain the complete slab including its corners after rotation.
    const radians=angle*Math.PI/180;
    const sin=Math.abs(Math.sin(radians)),cos=Math.abs(Math.cos(radians));
    const xs=vertices.map(([x])=>x/400),ys=vertices.map(([,y])=>y/240);
    const w=(Math.max(...xs)-Math.min(...xs))*ratio,h=Math.max(...ys)-Math.min(...ys);
    const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2;
    const scale=mode===0?Math.min(1.5/ratio,1):0.97*Math.min(1.5/(w*cos+h*sin),1/(h*cos+w*sin));
    const width=100*scale*ratio/1.5;
    Object.assign(image.style,{width:width+'%',height:scale*100+'%',
      left:50-width*(mode?cx:0.5)+'%',top:50-scale*100*(mode?cy:0.5)+'%'});
    if(mode){
      image.style.transformOrigin=cx*100+'% '+cy*100+'%';
      image.style.transform='rotate('+angle+'deg)';
    }
    if(mode===2)image.style.clipPath='polygon('+vertices.map(([x,y])=>x/4+'% '+y/2.4+'%').join(',')+')';
  }

  function choose(index){
    choice=index;
    $('#switcher').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===choice)));
    document.querySelectorAll('figure').forEach(f=>f.classList.toggle('chosen',Number(f.dataset.mode)===choice));
  }
  function renderLot([code,id,height,angle,vertices]){
    const lot=rows.find(l=>l.code===code && l.images?.some(i=>i.number===5 && i.fileId===id));
    const card=el('article'),heading=el('div'),info=el('div'),views=el('div');
    heading.className='heading';
    views.className='views';
    info.append(el('h2',lot?.name||code),el('small',lot?code+' · '+say('Slab 5','Plaka 5'):''));
    heading.append(info);
    card.append(heading,views);
    $('#lots').append(card);
    const unavailable=()=>{
      views.replaceChildren(el('small',say('Cover unavailable or changed.','Kapak fotoğrafı eksik veya değişmiş.')));
    };
    if(!lot)return unavailable();
    const source=new Image();
    source.alt=lot.name+' · '+code;
    source.onload=()=>{
      if(Math.abs(source.naturalWidth/source.naturalHeight-700/height)>0.005)return unavailable();
      const open=el('button',say('View original','Orijinali aç'));
      open.setAttribute('aria-label',open.textContent+' · '+code);
      open.onclick=()=>{
        $('#caption').textContent=source.alt+' · '+say('Original','Orijinal');
        $('dialog img').src=source.src;
        $('dialog img').alt=source.alt;
        dialog.showModal();
      };
      heading.append(open);
      modes().forEach((label,i)=>{
        const figure=el('figure'),frame=el('div'),image=source.cloneNode();
        frame.className='frame';
        figure.dataset.mode=i;
        figure.classList.toggle('chosen',i===choice);
        image.alt=source.alt+' · '+label;
        place(image,i,height,angle,vertices);
        frame.append(image);
        figure.append(frame,el('figcaption',label));
        views.append(figure);
      });
    };
    source.onerror=unavailable;
    source.referrerPolicy='no-referrer';
    source.src='https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w700';
  }
  function render(){
    document.documentElement.lang=turkish?'tr':'en';
    document.title='Lucra Marble · '+say('Cover review','Kapak incelemesi');
    $('#language').lang=turkish?'en':'tr';
    $('#language').textContent=say('Türkçe','English');
    $('#pilot').textContent=say('Cover study · 10 lots','Kapak çalışması · 10 lot');
    $('h1').textContent=say('Compare slab covers','Kapak fotoğraflarını karşılaştırın');
    $('#intro').textContent=say('Compare the original photo with a tighter crop and a neutral background. Open the original to inspect the edges. Colour and veining are unchanged.','Aynı fotoğrafı düzeltilmiş kadrajla ve nötr fonda karşılaştırın. Kenarları kontrol etmek için orijinali açın. Taşın rengi ve damarları korunmuştur.');
    $('form button').setAttribute('aria-label',say('Close','Kapat'));
    $('#switcher').setAttribute('aria-label',say('Cover style','Kapak stili'));
    $('#switcher').replaceChildren(...modes().map((label,i)=>{
      const b=el('button',label);
      b.onclick=()=>choose(i);
      return b;
    }));
    $('#lots').replaceChildren();
    choose(choice);
    $('#status').textContent=rows===null?say('Catalogue unavailable. Reload to try again.','Katalog yüklenemedi. Sayfayı yenileyin.'):
      rows?'':say('Loading…','Yükleniyor…');
    if(rows)samples.forEach(renderLot);
  }
  $('#language').onclick=()=>{turkish=!turkish;render()};
  render();
  (async()=>{
    try{
      const data=await fetch('data/catalogue.json',{cache:'no-store'}).then(r=>r.json());
      rows=Array.isArray(data.products)?data.products:null;
    }catch{rows=null}
    render();
  })();
})();
