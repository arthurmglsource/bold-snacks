const $ = selector => document.querySelector(selector);
const official = 'https://www.boldsnacks.com.br';
const flavors = [
  {name:'Doce de Leite', slug:'doce-de-leite-60g', color:'#edac63', food:'Recheio de doce de leite e cobertura sabor chocolate ao leite.', nutrition:['229','20','3,8','0','21','8,3','5,9','0','3,4','91']},
  {name:'Cookies & Cream',slug:'cookies-cream',color:'#79aaf0',food:'Biscoito, cobertura sabor chocolate branco e recheio cremoso.',nutrition:['228','18','2,6','0','21','9,2','6,5','0','4,1','87']},
  {name:'Bombom Crocante',slug:'bombom-crocante',color:'#ed7780',food:'Recheio cremoso, cobertura de chocolate e uma mordida crocante.',nutrition:['232','18','2,4','0','21','9,5','6,8','0','4,1','78']},
  {name:'Trufa de Chocolate',slug:'trufa-de-chocolate',color:'#d7b597',food:'Uma barra macia com recheio sabor trufa de chocolate.',nutrition:['230','18','2,6','0','21','9,3','6,6','0','4,4','74']},
  {name:'Pistache',slug:'pistache',color:'#bccb6f',food:'Recheio de pistache com pedacinhos e cobertura sabor chocolate branco.',nutrition:['251',null,null,'0','21']}
];
const nutritionLabels = ['Energia (kcal)','Carboidratos (g)','Açúcares totais (g)','Açúcares adicionados (g)','Proteínas (g)','Gorduras totais (g)','Gorduras saturadas (g)','Gorduras trans (g)','Fibras alimentares (g)','Sódio (mg)'];
const barAspects=[274/801,234/686,574/1717,454/1224,469/1229];
const bar=i=>'assets/bar'+i+'.webp?v=5', bite=i=>'assets/bite'+i+'.webp';
const product=i=>official+'/products/bold-'+flavors[i].slug;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(hover: hover) and (pointer: fine)');
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)), mix=(a,b,t)=>a+(b-a)*t;
const mod=n=>(n%5+5)%5, sine=t=>(1-Math.cos(Math.PI*t))/2;
const cubic=(x,x1,y1,x2,y2)=>{
  const point=(t,a,b)=>3*(1-t)**2*t*a+3*(1-t)*t*t*b+t**3;
  let lo=0,hi=1;
  for(let i=0;i<12;i++){
    const t=(lo+hi)/2;
    if(point(t,x1,x2)<x)lo=t;else hi=t;
  }
  return x<=0?0:x>=1?1:point((lo+hi)/2,y1,y2);
};
const glide=t=>cubic(t,.25,.75,.2,1);
const img=(src,alt='')=>{const node=new Image();node.src=src;node.alt=alt;node.draggable=false;return node};
const animate=(el,frames,options)=>reduce.matches?null:el.animate(frames,options);
const hero=$('#flavors'), arc=$('#arc'), inside=$('#inside'), front=$('#inFront'), shop=$('#shop'), range=$('#range');
const title=$('#title'), count=$('#count'), panel=$('#inside-caption'), cards=$('#cards'), nav=$('#nav');
const choiceBox=$('#choices'), packBox=$('#pack'), buy=$('#buy'), basket=$('#basket'), dialog=$('#cart');
let pos=1,target=1,active=1,slide,swap,overlay,step=0,angle=0,flip,pendingStep,entered=false;
let autoplay=!reduce.matches,lastInput=performance.now(),w=0,h=0,heroHeight=0,mobile=false,pinHeight=0,scene;
let currentStates=[], drag, scrollTarget=null, scrollPosition=0, lastTime=performance.now(), centeredCard=false;
const tilt=flavors.map(()=>({x:0,y:0,poke:0}));
const bitPositions=[[.14,.22,-14],[.86,.18,22],[.07,.74,12],[.655,.15,-10],[.205,.885,30]];
bitPositions.forEach(([x,y,r],i)=>{
  const item=img(bite(i));item.className='bit';
  Object.assign(item.style,{left:x*100+'%',top:y*100+'%',rotate:r+'deg',animationDelay:(i*.55)+'s'});
  $('#bits').append(item);
});
const icons=[
  '<path d="M4 19c1-9 6-13 16-15-1 10-5 15-14 15m-2 2 10-10"/>',
  '<path d="M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h5"/>',
  '<path d="M12 21 3.8 12.8a4.8 4.8 0 0 1 6.8-6.8L12 7.4l1.4-1.4a4.8 4.8 0 0 1 6.8 6.8z"/>',
  '<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>'
];
const stepNames=['Proteína real','Informação nutricional','Uma mordida','Seu sabor'];
icons.forEach((path,i)=>{
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',stepNames[i]);
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">'+path+'</svg>';
  b.onclick=()=>scrollToY(inside.offsetTop+(inside.offsetHeight-pinHeight)*(.19*i+.095));
  $('#steps').append(b);
});
const storm=Array.from({length:20},(_,i)=>{
  const item=img(i%4===0?'assets/crumb.webp':bite(i%5));$('#storm').append(item);
  const seed=Math.sin((i+5)*47.885)*10000;
  return {item,phase:i/20,angle:i*2.39996,spin:(seed%1)*370,size:.7+Math.abs(seed%1)*.7};
});
function updateStep(i){
  $('#step-number').textContent=String(i+1).padStart(2,'0');
  const headlines=['Proteína<br>real.', 'Por<br>dentro.', 'Mordida<br>surreal.', flavors[active].name.split(' ').join('<br>')];
  const caps=['Blend de proteínas do leite.','Porção de 60 g. <a href="'+product(active)+'">Ver rótulo oficial ↗</a>',flavors[active].food,'Linha BOLD 60 g · 21 g de proteína na fórmula atual.'];
  $('#inside-title').innerHTML=mobile?headlines[i].replaceAll('<br>',' '):headlines[i];panel.innerHTML=caps[i];
  $('#inside-title').style.fontSize=i===3?(mobile?'42px':'82px'):'';
  [...$('#steps').children].forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
}
const storeValue=(key,fallback)=>{
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
};
let cart=storeValue('bold-concept-cart',[]);
if(!Array.isArray(cart))cart=[];
let pack=Array(3).fill(null), packTouched=false, prefilled=false, adding=false;
const notify=message=>{$('#status').textContent=message};
function renderCart(){
  $('#badge').textContent=cart.length;
  $('#cart-items').replaceChildren();
  if(!cart.length)$('#cart-items').textContent='Sua sacola está vazia.';
  cart.forEach((item,index)=>{
    const row=document.createElement('div');row.className='cart-row';
    const name=document.createElement(item.length===1?'a':'span');
    name.textContent=item.map(i=>flavors[i].name).join(' + ');
    if(item.length===1)name.href=product(item[0]);
    const remove=document.createElement('button');remove.textContent='×';remove.setAttribute('aria-label','Remover '+name.textContent);
    remove.onclick=()=>{cart.splice(index,1);persistCart();renderCart()};
    row.append(name,remove);$('#cart-items').append(row);
  });
}
function persistCart(){
  try{localStorage.setItem('bold-concept-cart',JSON.stringify(cart))}catch{}
}
basket.onclick=()=>dialog.showModal();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
function fly(source,i,delay=0){
  if(reduce.matches)return Promise.resolve();
  const r=source.getBoundingClientRect(), b=basket.getBoundingClientRect();
  const dx=b.x+b.width/2-r.x-r.width/2,dy=b.y+b.height/2-r.y-r.height/2,k=Math.min(.2,30/r.height);
  const item=img(bar(i));item.className='fly';
  Object.assign(item.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});
  document.body.append(item);
  return item.animate([
    {transform:'none',opacity:1},
    {offset:.45,transform:'translate('+dx*.4+'px,'+(dy*.4-Math.min(160,.35*Math.abs(dy)+60))+'px) scale('+(.45+k)+') rotate(-10deg)',opacity:1},
    {transform:'translate('+dx+'px,'+dy+'px) scale('+k+') rotate(-18deg)',opacity:.15}
  ],{duration:900,delay,easing:'cubic-bezier(.5,0,.2,1)',fill:'both'}).finished.then(()=>{
    item.remove();animate(basket,[{scale:1},{scale:1.18},{scale:1}],320);
  });
}
function addCart(values){
  cart.push(values);persistCart();renderCart();
  animate($('#badge'),[{scale:0},{scale:1.5},{scale:1}],350);
  notify(values.length===3?'Trio adicionado à sacola':flavors[values[0]].name+' adicionado à sacola');
}
flavors.forEach((f,i)=>{
  const card=document.createElement('article');card.className='card';card.style.setProperty('--card',f.color);
  const name=document.createElement('h3');name.textContent=f.name;
  const preview=document.createElement('button');preview.className='pk';preview.setAttribute('aria-label','Animar embalagem de '+f.name);preview.append(img(bar(i)));
  preview.onclick=()=>{
    tilt[i].poke=performance.now();
    if(!card.classList.contains('live'))animate(preview.firstChild,[{scale:'1'},{scale:'1.06 .93',offset:.3},{scale:'.97 1.04',offset:.6},{scale:'1'}],500);
  };
  const add=document.createElement('button');add.className='add';add.textContent='+';add.setAttribute('aria-label','Adicionar '+f.name+' à sacola');
  add.onclick=async()=>{await fly(preview,i);addCart([i])};
  const link=document.createElement('a');link.className='detail';link.textContent='Detalhes ↗';link.href=product(i);
  card.append(name,preview,link,add);cards.append(card);
  card.onpointermove=e=>{
    if(!fine.matches||reduce.matches)return;
    const r=card.getBoundingClientRect();
    tilt[i].x=clamp((e.clientX-r.left)/r.width-.5,-.5,.5);
    tilt[i].y=clamp((e.clientY-r.top)/r.height-.5,-.5,.5);
    card.style.transform='perspective(1000px) translateY(-8px) rotateX('+(-12*tilt[i].y)+'deg) rotateY('+(12*tilt[i].x)+'deg)';
    card.style.boxShadow='0 24px 40px -18px #281e2359';
  };
  card.onpointerleave=()=>{tilt[i].x=tilt[i].y=0;card.style.transform='';card.style.boxShadow=''};
  const choice=document.createElement('button');choice.className='choice';choice.style.setProperty('--card',f.color);
  const tile=document.createElement('span');tile.className='tile';tile.append(img(bar(i)));
  const label=document.createElement('span');label.className='label';label.textContent=f.name;
  const number=document.createElement('b');number.setAttribute('aria-hidden','true');
  choice.append(tile,label,number);
  choice.onclick=()=>{
    packTouched=true;
    if(adding)return;
    const slot=pack.indexOf(null);
    if(slot<0){notify('Remova uma barrinha para escolher outro sabor.');return}
    pack[slot]=i;renderPack(i);
  };
  choiceBox.append(choice);
});
const slots=Array.from({length:3},(_,i)=>{
  const slot=document.createElement('div');slot.className='slot';
  const button=document.createElement('button');button.textContent='×';
  button.onclick=()=>{if(adding)return;packTouched=true;pack[i]=null;renderPack();choiceBox.firstElementChild.focus()};
  slot.append(button);packBox.append(slot);return slot;
});
function renderPack(glow){
  if(glow!==undefined){
    packBox.style.setProperty('--glow',flavors[glow].color);
    animate(packBox,[{opacity:.65},{opacity:1}],{duration:600,easing:'ease-out'});
  }
  slots.forEach((slot,i)=>{
    const value=pack[i], button=slot.firstElementChild;
    slot.classList.toggle('filled',value!==null);slot.classList.toggle('empty',value===null);
    button.disabled=value===null;
    button.setAttribute('aria-label',value===null?'Posição '+(i+1)+' vazia':'Remover '+flavors[value].name+' do trio');
    const existing=slot.querySelector('img');
    if(existing&&existing.dataset.index===String(value))return;
    existing?.remove();
    if(value!==null){const image=img(bar(value),flavors[value].name);image.dataset.index=value;slot.append(image)}
  });
  [...choiceBox.children].forEach((b,i)=>{
    const count=pack.filter(n=>n===i).length;
    b.lastElementChild.textContent=count===1?'✓':count||'+';
    b.setAttribute('aria-label','Escolher '+flavors[i].name+' ('+count+' no trio)');
  });
  const remaining=pack.filter(n=>n===null).length;
  buy.disabled=!!remaining||adding;
  buy.textContent=remaining?'Escolha '+remaining+(remaining===1?' barrinha':' barrinhas'):'Adicionar trio à sacola';
}
buy.onclick=async()=>{
  adding=true;packTouched=true;buy.disabled=true;
  const values=[...pack];
  await Promise.all(values.map((i,n)=>fly(slots[n].querySelector('img'),i,n*120)));
  addCart(values);pack.fill(null);renderPack();buy.textContent='Adicionado à sacola';buy.classList.add('added');
  setTimeout(()=>{adding=false;buy.classList.remove('added');renderPack()},1600);
};
renderCart();renderPack();
const categories=[
  ['BOLD 21g','bold','21 g / barra',0],['BOLD 14g','bold-14g','14 g / barra',3],
  ['Crunch','bold-crunch','18 g / barra',2],['Wafer','wafer','10 g / unidade',4],
  ['Tube','tube','10 g / unidade',0],['Whey','bold-whey','22 g / dose',1],
  ['Combos','combos','Veja os kits',2]
];
categories.forEach(([label,slug,description,i])=>{
  const a=document.createElement('a');a.className='category';a.href=official+'/collections/'+slug;a.style.setProperty('--card',flavors[i].color);
  a.innerHTML='<h3>'+label+'</h3><span>'+description+' <b aria-hidden="true">↗</b></span>';
  $('#categories').append(a);
});
function scrollToY(y){
  scrollTarget=null;
  window.scrollTo({top:y,behavior:reduce.matches?'instant':'smooth'});
}
nav.querySelectorAll('a[href^="#"]').forEach(link=>link.onclick=e=>{
  const section=$(link.hash);
  if(!section)return;
  e.preventDefault();
  history.replaceState(null,'',link.hash);
  scrollToY(section.offsetTop);
});
const navSections=[hero,inside,shop,range], navLinks=[...nav.querySelectorAll('nav a')];
let navIndex=-1;
function updateNav(i){
  if(i===navIndex)return;
  navIndex=i;
  navLinks.forEach((a,k)=>i===k?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  const link=navLinks[i], marker=nav.querySelector('nav i');
  marker.style.left=link.offsetLeft+'px';marker.style.width=link.offsetWidth+'px';
  nav.classList.toggle('light',i===2);nav.classList.toggle('dark',i===3);
}
const pickAuto=$('#auto');
function updateAuto(){
  pickAuto.setAttribute('aria-pressed',autoplay);
  pickAuto.firstElementChild.textContent=autoplay?'Ⅱ':'▷';
  pickAuto.setAttribute('aria-label',autoplay?'Pausar reprodução automática':'Ativar reprodução automática');
}
pickAuto.onclick=()=>{autoplay=!autoplay&&!reduce.matches;lastInput=performance.now();updateAuto()};
reduce.addEventListener('change',()=>{
  if(reduce.matches){autoplay=false;finishIntro();updateAuto()}
});
updateAuto();
let titleMeasure=document.createElement('canvas').getContext('2d');
function fitTitle(){
  titleMeasure.font='800 100px Urbane';
  const name=flavors[active].name.toUpperCase();
  const size=(mobile?Math.max(...name.split(' ').map(word=>titleMeasure.measureText(word).width)):titleMeasure.measureText(name).width);
  const u=Math.min(w/1440,heroHeight/900);
  const max=mobile?(w>h?38:clamp(w*.12,39,73)):106*u;
  title.style.fontSize=Math.min(max,(mobile?w-29:820*u)*100/size)+'px';
}
function setTitle(index,direction,withMotion){
  title.replaceChildren();
  let letterIndex=0;
  flavors[index].name.toUpperCase().split(' ').forEach((word,i)=>{
    if(i)title.append(' ');
    const group=document.createElement('span');group.className='word';
    for(const c of word){
      const s=document.createElement('span');s.className='letter';s.textContent=c;group.append(s);
      if(withMotion)animate(s,[{translate:'0 '+(direction*110)+'%',opacity:0},{translate:'0 0',opacity:1}],{duration:620,delay:105+letterIndex++*19,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
    }
    title.append(group);
  });
  title.setAttribute('aria-label',flavors[index].name);fitTitle();
}
const root=document.documentElement;
function baseColor(i){root.style.setProperty('--flav',flavors[i].color)}
function setFlavor(index,direction,t){
  const previous=active;
  if(index===active)return;
  if(overlay)baseColor(previous);
  active=index;centeredCard=false;
  if(reduce.matches){
    baseColor(index);setTitle(index,direction,false);count.textContent='0'+(index+1);
  }else{
    overlay={start:t};
    $('#reveal').style.background=flavors[index].color;
    [...title.querySelectorAll('.letter')].forEach((s,i)=>animate(s,[{translate:'0 0',opacity:1},{translate:'0 '+(-direction*110)+'%',opacity:0}],{duration:270,delay:i*8,easing:'cubic-bezier(.45,0,.75,.3)',fill:'forwards'}));
    animate(count,[{translate:'0 0',opacity:1},{translate:'0 -10px',opacity:0}],{duration:210,fill:'forwards'});
    swap={due:t+260,direction};
  }
  storm.forEach(({item},i)=>{item.src=i%4===0?'assets/crumb.webp':bite(i%10<7?index:(index+i)%5)});
  updateStep(step);
}
function goTo(to,fromDrag=false){
  lastInput=performance.now();
  const direction=Math.sign(to-pos)||1, distance=Math.abs(to-pos);
  target=to;
  if(reduce.matches){pos=to;setFlavor(mod(to),direction,lastInput);return}
  slide={to,from:pos,start:lastInput,duration:fromDrag?Math.max(380,650*Math.min(1,distance+.35)):650+160*Math.max(0,distance-1),ease:glide,trigger:true,direction};
}
$('#next').onclick=()=>goTo(target+1);
window.addEventListener('keydown',e=>{
  scrollTarget=null;
  if(!dialog.open&&entered&&hero.getBoundingClientRect().bottom>h*.5&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();goTo(target+(e.key==='ArrowRight'?1:-1));
  }
});
function heroUnit(){return mobile?Math.min(w/560,heroHeight/980):Math.min(w/1440,heroHeight/900)}
function hit(x,y){
  if(scene)return scene.hit(x,y);
  return currentStates.filter(s=>s.op>.25&&Math.abs(s.x-x)<s.h*.19&&Math.abs(s.y-y)<s.h*.51).sort((a,b)=>b.z-a.z)[0]?.j;
}
arc.onpointerdown=e=>{
  if(!entered||e.button!==0||drag)return;
  drag={id:e.pointerId,x:e.clientX,t:performance.now(),last:pos,v:0,from:pos,moved:false};
  lastInput=drag.t;
};
arc.onpointermove=e=>{
  if(!drag){arc.style.cursor=hit(e.clientX,e.clientY)===undefined?'grab':'pointer';return}
  if(e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x;
  if(!drag.moved&&Math.abs(dx)>6){
    drag.moved=true;drag.from=pos;drag.last=pos;slide=null;
    arc.setPointerCapture(e.pointerId);arc.classList.add('dragging');arc.style.cursor='grabbing';
  }
  if(!drag.moved)return;
  const now=performance.now();
  pos=drag.from-dx/(245*heroUnit()*(mobile?1.02:1));
  drag.v=mix(drag.v,(pos-drag.last)/Math.max(1,now-drag.t),.4);
  drag.t=lastInput=now;drag.last=pos;
};
function release(e,cancelled){
  if(!drag||e.pointerId!==drag.id)return;
  if(drag.moved){
    const velocity=performance.now()-drag.t>115?0:drag.v;
    goTo(Math.round(pos+clamp(velocity*220,-2,2)),true);
  }else if(!cancelled){
    const j=hit(e.clientX,e.clientY);
    if(j!==undefined)goTo(j);
  }
  drag=null;arc.classList.remove('dragging');arc.style.cursor='';
}
arc.onpointerup=e=>release(e,false);
arc.onpointercancel=e=>release(e,true);
arc.onlostpointercapture=e=>release(e,true);
window.addEventListener('pointerup',e=>release(e,false));
window.addEventListener('pointerdown',()=>{scrollTarget=null},{passive:true});
window.addEventListener('wheel',e=>{
  if(!entered||mobile||!fine.matches||reduce.matches||e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||dialog.open)return;
  e.preventDefault();
  if(scrollTarget===null)scrollPosition=scrollY;
  scrollTarget=clamp((scrollTarget??scrollPosition)+e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?h:1),0,document.documentElement.scrollHeight-h);
},{passive:false});

const slotData=[[0,0,430,0,0],[245,24,330,4,16],[452,44,312,8,26],[660,80,296,12,34],[860,118,280,15,40]];
function arcState(j,t,top){
  const k=j-pos, a=Math.abs(k), s=clamp(a,0,3.9999), lo=Math.floor(s), f=s-lo;
  const [dx,dy,height,rz,ry]=slotData[lo].map((v,i)=>mix(v,slotData[lo+1][i],f));
  const u=heroUnit(), sign=Math.sign(k);
  const bob=reduce.matches?0:Math.sin(t/4600*Math.PI*2+1.37*j);
  return {j,i:mod(j),x:w*.5+dx*u*sign*(mobile?1.02:1),y:top+(mobile?heroHeight*.4:heroHeight*.5-78*u)+dy*u-(.5*bob+.5)*9*u,h:height*u,rz:sign*rz+.4*bob,ry:sign*ry,rx:0,z:-a*34*u,op:1-clamp((a-3.3)/.6),sx:1,sy:1,shadow:1};
}
const blend=(a,b,p)=>Object.fromEntries(Object.entries(a).map(([key,value])=>[key,key==='j'||key==='i'?value:mix(value,b[key]??value,p)]));
const fallback=$('#fallback');
const fallbackPieces=Array.from({length:12},()=>{
  const el=document.createElement('div'), face=img(bar(1)), back=img(bar(1));
  el.append(face,back);fallback.append(el);return {el,face,back,index:-1};
});
let fallbackOutlines;
async function prepareFoilEdges(){
  const {default:meshes}=await import('./pack-meshes.js');
  fallbackOutlines=meshes.map(({points,outline,w,h})=>{
    // Keep seal detail while limiting the number of CSS surfaces on low-end devices.
    const ring=[];
    for(const vertex of outline){
      const x=points[3*vertex]+.5,y=points[3*vertex+1]+.5,last=ring.at(-1);
      if(!last||Math.hypot(x-last.x,y-last.y)>h/120)ring.push({x,y});
    }
    return ring.map((point,i)=>{
      const next=ring[(i+1)%ring.length],dx=next.x-point.x,dy=next.y-point.y;
      return {x:100*(point.x+next.x)/(2*w),y:100*(point.y+next.y)/(2*h),length:100*Math.hypot(dx,dy)/w,angle:Math.atan2(dy,dx)};
    });
  });
  fallbackPieces.forEach(piece=>{piece.index=-1});
}
function setFoilEdges(element,i){
  element.querySelectorAll('.foil-edge').forEach(edge=>edge.remove());
  if(!fallbackOutlines)return;
  for(const segment of fallbackOutlines[i]){
    const edge=document.createElement('i');
    edge.className='foil-edge';
    Object.assign(edge.style,{left:segment.x+'%',top:segment.y+'%',width:segment.length+'%',backgroundColor:flavors[i].color,transform:'translate(-50%,-50%) rotateZ('+segment.angle+'rad) rotateX(90deg)'});
    element.append(edge);
  }
}
function renderFallback(states){
  fallbackPieces.forEach((piece,i)=>{
    const s=states[i];
    piece.el.hidden=!s||s.op<.015;
    if(piece.el.hidden)return;
    if(piece.index!==s.i){piece.face.src=bar(s.i);piece.back.src=backUrls[s.i]||bar(s.i);piece.index=s.i;setFoilEdges(piece.el,s.i)}
    const bw=s.h*barAspects[s.i];
    piece.el.style.setProperty('--half-depth',s.h*.012+'px');
    Object.assign(piece.el.style,{left:s.x-bw/2+'px',top:s.y-s.h/2+'px',width:bw+'px',height:s.h+'px',opacity:s.op,zIndex:Math.round(s.z+200),transform:'perspective(1200px) rotateZ('+s.rz+'deg) rotateY('+s.ry+'deg) rotateX('+s.rx+'deg) scale('+s.sx+','+s.sy+')'});
  });
}
function loadImage(src){
  return new Promise((resolve,reject)=>{const node=img(src);node.onload=()=>resolve(node);node.onerror=reject});
}
const backUrls=[];
function makeBack(image,i){
  const canvas=document.createElement('canvas');canvas.width=390;canvas.height=Math.round(390/barAspects[i]);
  const g=canvas.getContext('2d'), f=flavors[i], width=canvas.width,height=canvas.height;
  g.translate(width,0);g.scale(-1,1);g.drawImage(image,0,0,width,height);g.resetTransform();
  g.globalCompositeOperation='source-atop';
  g.fillStyle=f.color;g.globalAlpha=.95;g.fillRect(0,height*.065,width,height*.87);g.globalAlpha=1;
  const sheen=g.createLinearGradient(0,0,width,0);
  sheen.addColorStop(0,'#22112540');sheen.addColorStop(.28,'#ffffff4d');sheen.addColorStop(.8,'#ffffff00');sheen.addColorStop(1,'#22112555');
  g.fillStyle=sheen;g.fillRect(0,0,width,height);
  g.scale(1,height/1084);
  g.textAlign='center';g.fillStyle='#19151e';g.font='800 78px Urbane';g.fillText('BOLD',195,179);
  g.font='800 24px Urbane';g.fillText(f.name.toUpperCase()+' · 60 G',195,220);
  g.fillStyle='#fff9ed';g.beginPath();g.roundRect(39,260,312,416,17);g.fill();
  g.fillStyle='#19151e';g.font='800 25px Urbane';g.fillText('INFORMAÇÃO NUTRICIONAL',195,305,268);
  g.font='15px monospace';g.fillText('Porção de 60 g (1 barra)',195,336);
  let y=372;
  f.nutrition.forEach((value,index)=>{
    if(value==null)return;
    g.strokeStyle='#20142444';g.beginPath();g.moveTo(55,y+7);g.lineTo(335,y+7);g.stroke();
    g.textAlign='left';g.fillText(nutritionLabels[index],56,y);
    g.textAlign='right';g.fillText(value,333,y);
    y+=27;
  });
  g.textAlign='center';g.font='17px monospace';g.fillText('Proteína real. Sabor surreal.',195,746);
  g.font='14px monospace';g.fillText('Dados do catálogo oficial BOLD',195,778);
  return canvas;
}
Promise.all([Promise.all(flavors.map((_,i)=>loadImage(bar(i)))),document.fonts.ready]).then(async ([images])=>{
  const backs=images.map(makeBack);
  backs.forEach((c,i)=>{backUrls[i]=c.toDataURL('image/webp')});
  fallbackPieces.forEach(piece=>{piece.index=-1});
  const {createScene}=await import('./scene.js?v=5');
  scene=createScene($('#gl'),images,backs,12);
  fallback.hidden=true;
}).catch(()=>prepareFoilEdges());
$('#gl').addEventListener('webglcontextlost',e=>{e.preventDefault();scene=null;fallback.hidden=false;prepareFoilEdges()});
const intro=$('#intro');
let introStamp,introEnd;
function finishIntro(){
  if(entered)return;
  clearTimeout(introStamp);clearTimeout(introEnd);
  entered=true;intro.hidden=true;document.body.classList.remove('locked');
  lastInput=performance.now();
  setTitle(active,1,!reduce.matches);
  if(!reduce.matches){
    pos=-2.6;
    slide={from:pos,to:target,start:lastInput,duration:1700,ease:t=>cubic(t,.16,1,.3,1)};
    (mobile?[nav.querySelector('.brand'),nav.querySelector('.navright')]:[nav]).forEach(el=>animate(el,[{translate:'0 -110px'},{translate:'0 0'}],{duration:900,easing:'cubic-bezier(.22,.9,.24,1)'}));
    animate($('.rings'),[{opacity:0,scale:.85},{opacity:1,scale:1}],1100);
    ['#next','#count','#auto'].forEach((s,i)=>animate($(s),[{opacity:0},{opacity:1}],{duration:600,delay:500+i*120,fill:'both'}));
  }
}
$('#skip').onclick=finishIntro;
function beginIntro(){
  if(reduce.matches){finishIntro();return}
  document.body.classList.add('locked');
  const pieces=$('#intro-pieces');
  for(let i=0;i<19;i++){
    const node=img(i%4===0?'assets/crumb.webp':bite(i%10<7?1:i%5));
    pieces.append(node);
    const a=i*2.39996, dx=Math.cos(a)*(.44+i*.045)*w,dy=Math.sin(a)*(.36+i*.035)*h;
    node.animate([
      {transform:'translate(-50%,-50%) rotate(-30deg) scale(.07)',opacity:0},
      {offset:.24,transform:'translate(calc(-50% + '+dx*.14+'px),calc(-50% + '+dy*.14+'px)) rotate('+(i*13-95)+'deg) scale(.65)',opacity:1},
      {transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) rotate('+(i*39-230)+'deg) scale(2.7)',opacity:.94}
    ],{duration:3650+(i%4)*120,delay:i*35,easing:'cubic-bezier(.15,.62,.32,1)',fill:'both'});
  }
  introStamp=setTimeout(()=>intro.classList.add('stamped'),4050);
  introEnd=setTimeout(finishIntro,4700);
}
function resize(){
  scrollTarget=null;
  w=document.documentElement.clientWidth;h=window.innerHeight;mobile=w<820;
  heroHeight=hero.clientHeight;pinHeight=$('.pin').clientHeight;
  root.style.setProperty('--k',Math.min(w/(mobile?390:1440),pinHeight/(mobile?780:900)));
  navIndex=-1;fitTitle();updateStep(step);
}
window.addEventListener('resize',resize,{passive:true});
document.fonts.ready.then(()=>{fitTitle();navIndex=-1});
resize();updateStep(0);beginIntro();
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    observer.unobserve(entry.target);
    if(entry.target===range&&!prefilled){
      prefilled=true;
      const first=active;
      [0,1,2].forEach((n)=>setTimeout(()=>{
        if(packTouched)return;
        pack[n]=(first+n)%5;renderPack(pack[n]);
      },reduce.matches?0:250+n*160));
    }
    const animated=entry.target===shop?[...shop.querySelectorAll('.shop-head h2,.shop-head p,.card')]:[entry.target.querySelector('h2')];
    animated.filter(Boolean).forEach((el,i)=>animate(el,[{translate:'0 28px',opacity:0},{translate:'0 0',opacity:1}],{duration:850,delay:i*80,easing:'cubic-bezier(.22,.8,.24,1)',fill:'both'}));
  }
},{threshold:.22});
[shop,range,$('#linhas'),$('#mista'),$('#marca')].forEach(section=>observer.observe(section));
const cardNodes=[...cards.children];
const cardButtons=cardNodes.map(card=>card.querySelector('.pk'));
const insideTitle=$('#inside-title'), stepNumber=$('#step-number'), insideBar=$('#inBar'), stormDark=$('#storm-dark');
const frontFrame=front.querySelector('.frame');
function frame(t){
  const dt=Math.min(50,t-lastTime);lastTime=t;
  if(scrollTarget!==null){
    // Keep fractional progress even when the browser rounds scrollY to a pixel.
    scrollPosition=mix(scrollPosition,scrollTarget,1-Math.exp(-dt/120));
    if(Math.abs(scrollTarget-scrollPosition)<1){
      window.scrollTo(0,scrollTarget);
      scrollTarget=null;
    }else window.scrollTo(0,scrollPosition);
  }
  const ht=hero.getBoundingClientRect(), sec=inside.getBoundingClientRect(), st=shop.getBoundingClientRect();
  if(entered&&autoplay&&!drag&&!document.hidden&&ht.bottom>heroHeight*.6&&t-lastInput>=3200)goTo(target+1);
  if(slide){
    const p=clamp((t-slide.start)/slide.duration);
    pos=mix(slide.from,slide.to,slide.ease(p));
    if(slide.trigger&&p>=.12){setFlavor(mod(slide.to),slide.direction,t);slide.trigger=false}
    if(p>=1)slide=null;
  }
  if(overlay){
    const p=clamp((t-overlay.start)/420), cy=mobile?heroHeight*.4:heroHeight*.5-78*heroUnit();
    const r=1.45*Math.hypot(w*.5,Math.max(cy,heroHeight-cy))*glide(p), feather=Math.max(60,r*.35);
    $('#reveal').style.maskImage='radial-gradient(circle at 50% '+cy+'px,#000 '+Math.max(0,r-feather)+'px,transparent '+r+'px)';
    if(p>=1){baseColor(active);$('#reveal').style.background='transparent';overlay=null}
  }
  if(swap&&t>=swap.due){
    setTitle(active,swap.direction,true);count.textContent='0'+(active+1);
    count.getAnimations().forEach(a=>a.cancel());
    animate(count,[{translate:'0 14px',opacity:0},{translate:'0 0',opacity:1}],{duration:380,easing:'cubic-bezier(.22,1,.36,1)'});
    swap=null;
  }
  let index=0;
  for(let i=1;i<navSections.length;i++)if(navSections[i].getBoundingClientRect().top<h*.35)index=i;
  if(range.getBoundingClientRect().bottom<h*.35)index=2;
  updateNav(index);
  const progress=clamp(-sec.top/Math.max(1,sec.height-pinHeight));
  const nextStep=Math.floor(Math.min(progress,.759)/.19);
  if(nextStep!==step){
    step=nextStep;
    const to=[0,180,360,720][step];
    const duration=720*clamp(Math.abs(to-angle)/180,.4,2);
    if(reduce.matches){angle=to;updateStep(step)}
    else{
      flip={from:angle,to,start:t,duration};
      pendingStep={at:t+.38*Math.min(duration,720),updated:false};
    }
  }
  if(flip){
    const p=clamp((t-flip.start)/flip.duration);
    angle=mix(flip.from,flip.to,sine(p));
    if(p===1)flip=null;
  }
  if(pendingStep&&t>=pendingStep.at){
    if(!pendingStep.updated){
      [insideTitle,panel,stepNumber].forEach(el=>animate(el,[{translate:'0 0',opacity:1},{translate:'0 -10px',opacity:0}],{duration:240,fill:'forwards'}));
      pendingStep.at=t+265;pendingStep.updated=true;
    }else{
      updateStep(step);
      [insideTitle,panel,stepNumber].forEach(el=>{
        el.getAnimations().forEach(a=>a.cancel());
        animate(el,[{translate:'0 14px',opacity:0},{translate:'0 0',opacity:1}],{duration:460,easing:'cubic-bezier(.22,1,.36,1)'});
      });
      pendingStep=null;
    }
  }
  const q=clamp((progress-.76)/.24), visible=sec.bottom>0&&sec.top<h;
  const pinY=sec.top>0?sec.top:Math.min(0,sec.bottom-pinHeight);
  front.style.visibility=visible?'visible':'hidden';
  front.style.transform='translateY('+pinY+'px)';
  frontFrame.style.opacity=String(1-clamp(4*q));stepNumber.parentNode.style.opacity=String(1-clamp(4*q));
  stormDark.style.opacity=String(clamp(3.5*q)*.42);
  const r=insideBar.getBoundingClientRect();
  const p1=clamp(1-sec.top/h), p3=clamp((h-st.top)/(.7*h));
  const j=target;
  const a=arcState(j,t,ht.top);
  const restAngle=angle+(reduce.matches?0:720*q);
  const b={x:r.x+r.width/2,y:r.y+r.height/2+(reduce.matches?0:Math.sin(t/2600*Math.PI*2)*6),h:Math.min(r.height*.96,r.width/barAspects[mod(target)]),rz:14,ry:restAngle,rx:0,z:0,op:1,sx:1,sy:1,shadow:1};
  const i=mod(target);
  if(p3>0&&mobile&&!centeredCard){
    const card=cardNodes[i];
    cards.scrollTo({left:card.offsetLeft-cards.offsetLeft-(cards.clientWidth-card.offsetWidth)/2,behavior:reduce.matches?'instant':'smooth'});
    centeredCard=true;
  }
  const cardButton=cardButtons[i], cRect=cardButton.getBoundingClientRect(), tv=tilt[i];
  const cardHeight=Math.min(cardButton.clientHeight,cardButton.clientWidth/barAspects[i]);
  const poke=reduce.matches||!tv.poke?1:clamp((t-tv.poke)/500);
  const c={x:cRect.x+cRect.width/2,y:cRect.y+cRect.height/2,h:cardHeight,rz:0,ry:360*Math.round(restAngle/360)+tv.x*14,rx:-tv.y*14,z:24,op:cRect.bottom>0&&cRect.top<h&&cRect.right>0&&cRect.left<w?1:0,sx:1+Math.sin(poke*Math.PI*2)*.06,sy:1-Math.sin(poke*Math.PI*2)*.075,shadow:.7};
  const states=[];
  const onJourney=entered&&st.bottom>0&&p3<1;
  if(onJourney){
    if(p1<1){
      const mid=Math.floor(pos);
      for(let k=-5;k<=5;k++){
        const n=mid+k;
        if(n===j)continue;
        const s=arcState(n,t,ht.top);
        s.op*=1-clamp(1.6*p1);
        states.push(s);
      }
    }
    let traveller=p3>0?blend({...a,...b},c,sine(p3)):blend(a,b,sine(p1));
    if(sec.bottom<0&&st.bottom<0)traveller.op=0;
    states.push(traveller);
  }
  const flightInCard=onJourney&&p3>.52&&c.op>0;
  cardNodes.forEach((card,k)=>card.classList.toggle('live',k===i&&flightInCard));
  const needsRender=states.length>0||currentStates.length>0;
  currentStates=states;
  if(needsRender){
    if(scene)scene.render(states,w,h,mobile);
    else renderFallback(states);
  }
  storm.forEach(({item,phase,angle:theta,spin,size})=>{
    const s=clamp((q-.45*phase)/.55);
    const shown=visible&&!reduce.matches&&q>0&&q<1&&s>0&&s<1;
    item.hidden=!shown;
    if(!shown)return;
    const radius=(.06+.95*s**1.5)*.55*Math.hypot(w,h);
    item.style.opacity=String(Math.sin(Math.PI*s)*clamp(5*q)*clamp(6*(1-q)));
    item.style.transform='translate('+ (b.x+Math.cos(theta)*radius)+'px,'+(b.y-pinY+Math.sin(theta)*radius*.8)+'px) translate(-50%,-50%) rotate('+spin*s+'deg) scale('+((.2+1.7*s)*size)+')';
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
