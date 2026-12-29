'use strict';
const $=q=>document.querySelector(q);
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const cats=['Todas',...new Set(productos.map(p=>p[2]))];
const types=['Presentación','Contenido','Beneficios'];
const paths=p=>types.map((title,n)=>({
  title,url:'./fotos/'+p[0]+'-'+(n+1)+'.jpg',
  name:p[0]+'_'+p[4]+'_0'+(n+1)+'_'+(n?title:'Presentacion')+'.jpg'
}));
const key='11m.favoritos.v1';
const read=(name,fallback)=>{try{return JSON.parse(localStorage.getItem(name))??fallback}catch{return fallback}};
function write(name,value){try{localStorage.setItem(name,JSON.stringify(value))}catch{notify('La preferencia se guardará solo en esta pestaña.')}}
let favorites=new Set(read(key,[])),onlySaved=false,category=0,page=1,list=read('11m.lista',false);
const featured=[25,115,15,79,114,94,38,8,105,53,9,72,100,42,3,133,81,109,41,116];
const rank=id=>featured.includes(+id)?featured.indexOf(+id):1000+Number(id);
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const index=productos.map(p=>norm(p.join(' ')));
const detail=$('#detail'),zoom=$('#zoom'),items=$('#items'),query=$('#query');
let noticeTimer;
function notify(msg){
  const notice=$('#notice');
  (detail.open?detail:document.body).append(notice);
  clearTimeout(noticeTimer);notice.hidden=false;notice.textContent=msg;
  noticeTimer=setTimeout(()=>notice.hidden=true,3500);
}
function setLayout(){
  items.classList.toggle('list',list);
  $('#tiles').setAttribute('aria-pressed',!list);
  $('#rows').setAttribute('aria-pressed',list);
}
$('#categories').innerHTML=cats.map((c,i)=>'<button data-id="'+i+'">'+c+'</button>').join('');
function card(p){
  const [id,name,cat]=p, v=Number(id)-1;
  const bg='background-image:url(./vistas/'+Math.floor(v/16)+'.webp);background-position:'+(v%4*100/3)+'% '+(Math.floor(v%16/4)*100/3)+'%';
  return '<article data-id="'+id+'"><button class="open" aria-label="Ver fotos de '+name+'">'+
    '<span class="num">#'+id+'</span><span class="preview" style="'+bg+'"></span>'+
    '<span class="info"><span class="tag">'+cat+'</span><span class="name">'+name+'</span></span></button>'+
    '<button class="save" aria-pressed="'+favorites.has(id)+'" aria-label="Favorito · '+name+'" title="Favorito">'+icon('heart')+'</button>'+
    '<div class="actions"><button class="primary pack" aria-label="Descargar 3 fotos de '+name+' en ZIP">'+icon('download')+'Descargar 3 fotos <b>ZIP</b></button>'+
    '<button class="view" aria-label="Ampliar '+name+'" title="Ver fotos">'+icon('expand')+'</button></div></article>';
}
function draw(reset=true){
  if(reset)page=1;
  const terms=query.value.trim().split(/\s+/).map(norm).filter(Boolean);
  let data=productos.filter(([id,name,cat],i)=>(!onlySaved||favorites.has(id))&&(!category||cat===cats[category])&&terms.every(t=>index[i].includes(t)));
  const order=$('#order').value;
  if(order==='featured')data.sort((a,b)=>rank(a[0])-rank(b[0]));
  if(order==='name'||order==='reverse')data.sort((a,b)=>a[1].localeCompare(b[1],'es',{numeric:true})*(order==='name'?1:-1));
  const size=20, total=Math.ceil(data.length/size);
  page=Math.min(page,total||1);
  items.innerHTML=data.slice(size*(page-1),size*page).map(card).join('');
  $('#categories').querySelectorAll('button').forEach((btn,i)=>btn.setAttribute('aria-pressed',category===i));
  $('#favs').setAttribute('aria-pressed',onlySaved);
  $('#saved').textContent=favorites.size;
  $('#count').textContent=data.length+(onlySaved?' favorito':' producto')+(data.length===1?'':'s');
  $('#none').hidden=data.length!==0;
  const noFavs=onlySaved&&!favorites.size;
  $('#none h3').textContent=noFavs?'Aún no tienes favoritos':'Sin resultados';
  $('#none p').textContent=noFavs?'Toca el corazón de un producto para guardarlo en este navegador.':'Prueba con otra palabra o cambia de categoría.';
  $('#pages').innerHTML=total<2?'':'<button class="prev" aria-label="Anterior" data-page="'+(page-1)+'" '+(page===1?'disabled':'')+'>'+icon('right')+'</button>'+
    Array.from({length:total},(_,i)=>'<button data-page="'+(i+1)+'" '+(page===i+1?'aria-current="page"':'')+'>'+(i+1)+'</button>').join('')+
    '<button aria-label="Siguiente" data-page="'+(page+1)+'" '+(page===total?'disabled':'')+'>'+icon('right')+'</button>';
}
query.oninput=()=>draw();
$('#order').onchange=()=>draw();
$('#reset').onclick=()=>{category=0;onlySaved=false;query.value='';draw();$('#categories').scrollLeft=0;query.focus()};
$('#categories').onclick=e=>{let b=e.target.closest('button');if(b){category=+b.dataset.id;draw();b.scrollIntoView({inline:'nearest',block:'nearest'})}};
$('#favs').onclick=()=>{onlySaved=!onlySaved;category=0;query.value='';$('#categories').scrollLeft=0;draw()};
$('#layout').onclick=e=>{let b=e.target.closest('button');if(b){list=b.id==='rows';write('11m.lista',list);setLayout()}};
$('#pages').onclick=e=>{let b=e.target.closest('button');if(!b||b.disabled)return;page=+b.dataset.page;draw(false);$('.tools').scrollIntoView({block:'start'});$('.open')?.focus({preventScroll:true})};
function show(p){
  $('#meta').textContent='#'+p[0]+' · '+p[2];
  $('#title').textContent=p[1];
  $('.slides').innerHTML=paths(p).map(({title,url,name})=>'<div class="slide"><button aria-label="Ampliar '+title+'"><img src="'+url+'" alt="'+title+' · '+p[1]+'"></button><div class="caption"><strong>'+title+'</strong><a class="link" href="'+url+'" download="'+name+'">'+icon('download')+'Descargar</a></div></div>').join('');
  const pack=$('#detail .pack');
  pack.disabled=false;pack.onclick=()=>download(p,pack);
  detail.showModal();detail.scrollTop=0;
}
items.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const id=b.closest('article').dataset.id,p=productos[Number(id)-1];
  if(b.classList.contains('save')){
    if(favorites.has(id))favorites.delete(id);else favorites.add(id);
    write(key,[...favorites]);$('#saved').textContent=favorites.size;
    b.setAttribute('aria-pressed',favorites.has(id));if(onlySaved)draw(false);
  }else if(b.classList.contains('pack'))download(p,b);else show(p);
};
$('.slides').onclick=e=>{
  const im=e.target.closest('button')?.querySelector('img');if(!im)return;
  const z=$('#zoom img');z.src=im.src;z.alt=im.alt;zoom.classList.remove('large');zoom.showModal();
};
$('#zoom img').onclick=()=>{zoom.classList.toggle('large');zoom.scrollLeft=(zoom.scrollWidth-zoom.clientWidth)/2;zoom.scrollTop=(zoom.scrollHeight-zoom.clientHeight)/2};
for(const d of [detail,zoom]){
  d.querySelector('.close').onclick=()=>d.close();
  d.onclick=e=>{if(e.target===d)d.close()};
}
detail.onclose=()=>{$('.slides').replaceChildren();$('#notice').hidden=true};
setLayout();draw();

// ZIP sin recompresión. Se conservan los bytes originales de cada JPEG.
const crcTable=Uint32Array.from({length:256},(_,v)=>{
  for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0);
  return v;
});
function checksum(data){
  let crc=0xffffffff;
  for(const byte of data)crc=(crc>>>8)^crcTable[(crc^byte)&255];
  return (crc^0xffffffff)>>>0;
}
function zip(files){
  const local=[],central=[];
  let offset=0,cdSize=0;
  const date=new Date(),day=(date.getFullYear()-1980)*512+(date.getMonth()+1)*32+date.getDate(),time=date.getHours()*2048+date.getMinutes()*32+(date.getSeconds()>>1);
  const put=(data,at,n,wide=false)=>new DataView(data.buffer)[wide?'setUint32':'setUint16'](at,n,true);
  for(const {name,data} of files){
    const text=new TextEncoder().encode(name);
    const h=new Uint8Array(30+text.length);
    put(h,0,0x04034b50,true);put(h,4,20);put(h,6,2048);
    put(h,10,time);put(h,12,day);put(h,14,checksum(data),true);
    put(h,18,data.length,true);put(h,22,data.length,true);put(h,26,text.length);h.set(text,30);
    local.push(h,data);
    const c=new Uint8Array(46+text.length);
    put(c,0,0x02014b50,true);put(c,4,20);c.set(h.subarray(4,30),6);
    put(c,42,offset,true);c.set(text,46);central.push(c);
    offset+=h.length+data.length;cdSize+=c.length;
  }
  const end=new Uint8Array(22);put(end,0,0x06054b50,true);
  put(end,8,files.length);put(end,10,files.length);put(end,12,cdSize,true);put(end,16,offset,true);
  return new Blob([...local,...central,end],{type:'application/zip'});
}
async function download(product,button){
  if(button.disabled)return;
  const label=button.innerHTML;
  button.disabled=true;button.textContent='Preparando…';
  const control=new AbortController(),timeout=setTimeout(()=>control.abort(),45000);
  try{
    const files=await Promise.all(paths(product).map(async({url,name})=>{
      const r=await fetch(url,{signal:control.signal});
      if(!r.ok)throw Error();
      const data=new Uint8Array(await r.arrayBuffer());
      if(data[0]!==255||data[1]!==216||data.at(-2)!==255||data.at(-1)!==217)throw Error();
      return {name,data};
    }));
    const a=document.createElement('a');a.href=URL.createObjectURL(zip(files));
    a.download='11M_'+product[0]+'_'+product[4]+'.zip';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    notify('Descarga iniciada · '+product[1]+' · 3 fotos');
  }catch(err){
    control.abort();notify('No se completó el ZIP. Revisa tu conexión y vuelve a intentarlo.');
  }finally{clearTimeout(timeout);button.disabled=false;button.innerHTML=label}
}

const nav=$('#categories');
function updateEdge(){
  nav.style.maskImage=nav.scrollWidth-nav.clientWidth-nav.scrollLeft<3?'none':'';
}
nav.addEventListener('scroll',updateEdge,{passive:true});
window.addEventListener('resize',updateEdge);
updateEdge();
