const concepts = [
  [
    "kedr",
    "Кедр",
    142,
    2,
    "Спальни наверху, на первом этаже — общая зона и выход на террасу.",
    "Два этажа",
    "Вы хотите отделить спальни от общей зоны."
  ],
  [
    "tihaya",
    "Тихая гавань",
    92,
    1,
    "Две спальни и кухня-столовая на одном этаже. Из гостиной виден сад.",
    "Сад рядом",
    "Важны две спальни и выход в сад без лестниц."
  ],
  [
    "bereg",
    "Берег",
    118,
    1,
    "Длинный фасад вдоль открытой стороны участка и терраса у гостиной.",
    "Широкий участок",
    "Планируете вытянуть дом вдоль открытой границы участка."
  ],
  [
    "ugol",
    "Уголь",
    48,
    1,
    "Отдельная баня с парной, моечной и комнатой отдыха.",
    "Отдельная баня",
    "Нужна отдельная постройка для отдыха."
  ]
];
(() => {
  'use strict';
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let keyboard = false;
  addEventListener('keydown', () => keyboard = true);
  addEventListener('pointerdown', () => keyboard = false);
  const ease = 'cubic-bezier(.23,1,.32,1)';
  function reveal(el, from, ms=240) {
    if (!el || !el.animate || reduced.matches || keyboard) return;
    el.getAnimations().filter(a => a.id === 'arrival').forEach(a => a.cancel());
    el.animate([from, {opacity:1,transform:'none',clipPath:'inset(0)'}], {duration:ms,easing:ease,id:'arrival'});
  }
  reduced.addEventListener('change', () => {
    if (reduced.matches) document.getAnimations().forEach(a => a.cancel());
  });
  const nav = one('#nav'), toggle = one('.menu-toggle');
  toggle.addEventListener('click', () => {
    if(nav.classList.contains('is-open')) reveal(nav,{opacity:0,transform:'translateY(-10px)'},190);
  });
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target)) {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded','false');
    }
  });
  const hero = one('.panorama');
  function swipe(el, move) {
    let point;
    el.addEventListener('pointerdown', e => {
      if(e.pointerType==='mouse' || !e.isPrimary || e.target.closest('button,a')) return;
      point = e;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointercancel',()=>point=null);
    el.addEventListener('pointerup', e=>{
      if(point?.pointerId!==e.pointerId) return;
      const dx=e.clientX-point.clientX, dy=e.clientY-point.clientY;
      point=null;
      if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.3) move(dx<0?1:-1);
    });
  }
  if(hero){
    const images=all('.views img');
    let index=0;
    function move(step){
      const outgoing=images[index];
      index=(index+step+images.length)%images.length;
      hero.classList.toggle('instant',keyboard);
      outgoing.style.transform=getComputedStyle(outgoing).transform;
      outgoing.classList.remove('visible');
      const target=images[index];
      target.style.transform='';
      target.classList.add('visible');
      one('.pager span').textContent=(index+1)+' / '+images.length;
    }
    all('.pager button').forEach((btn,i)=>btn.onclick=()=>move(i?1:-1));
    hero.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key))move(e.key==='ArrowRight'?1:-1);
    };
    swipe(hero,move);
  }
  const photos=all('.preview-grid .project-image img, .detail>img');
  if(photos.length){
    const viewer=document.createElement('dialog');
    viewer.className='viewer';
    viewer.setAttribute('aria-label','Просмотр визуализации');
    viewer.innerHTML='<img alt=""><div><button aria-label="Предыдущий кадр">←</button><span aria-live="polite"></span><button aria-label="Следующий кадр">→</button></div><button class="dismiss" aria-label="Закрыть" autofocus>×</button>';
    document.body.append(viewer);
    const image=viewer.querySelector('img');
    let pos=0;
    const move=delta=>{
      pos=(pos+delta+photos.length)%photos.length;
      image.src=photos[pos].src;
      image.alt=photos[pos].alt;
      viewer.querySelector('span').textContent=image.alt;
      reveal(image,{opacity:.4,transform:'translateX('+delta*8+'%)'},250);
    };
    const [back,next,close]=viewer.querySelectorAll('button');
    if(photos.length===1)next.hidden=back.hidden=true;
    back.onclick=()=>move(-1);
    next.onclick=()=>move(1);
    close.onclick=()=>viewer.close();
    viewer.onkeydown=e=>{
      if(e.key==='ArrowRight')move(1);
      if(e.key==='ArrowLeft')move(-1);
    };
    viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
    swipe(image,move);
    photos.forEach((pic,i)=>{
      const trigger=document.createElement('button');
      trigger.className='zoom';
      trigger.setAttribute('aria-label','Увеличить. '+pic.alt);
      pic.replaceWith(trigger);
      trigger.append(pic);
      trigger.onclick=()=>{
        pos=i;
        move(0);
        viewer.showModal();
        reveal(viewer,{transform:'scale(.95)',opacity:0},250);
      };
    });
  }
  const screen=one('[data-screen]');
  if(screen){
    swipe(screen,step=>one('[data-slide="'+step+'"]').click());
    new MutationObserver(()=>reveal(screen.querySelector('img'),{opacity:.3,transform:'scale(1.025)'},280))
      .observe(screen.querySelector('img'),{attributes:true,attributeFilter:['src']});
  }
  const compare=one('#compare');
  function projectInfo(i, compact=false){
    const [id,name,area,floors,description,,reason]=concepts[i];
    const url='index.html?type='+(id==='ugol'?'bath':'house')+'&area='+area+'&floors='+floors+'#calculator';
    return '<a class="portrait" href="project-'+id+'.html"><img src="assets/'+id+'.jpg" alt="Проект '+name+'"></a>'+
      '<h3>'+name+'</h3><div class="dimensions">'+area+' м² · '+floors+(floors===1?' этаж':' этажа')+'</div>'+
      '<p>'+(compact?description:reason)+'</p><div class="actions"><a class="btn solid" href="'+url+'">Рассчитать ↗</a>'+
      '<a class="text-link" href="project-'+id+'.html">О проекте</a></div>';
  }
  if(compare){
    const selectors=all('#compare select');
    function update(){
      selectors.forEach((s,i)=>{
        [...s.options].forEach(o=>o.disabled=o.value===selectors[1-i].value);
        const facts=s.parentNode.nextElementSibling;
        if(facts.dataset.id!==s.value){
          facts.innerHTML=projectInfo(+s.value,true);
          facts.dataset.id=s.value;
          reveal(facts,{opacity:.2,transform:'translateY(8px)'});
        }
      });
    }
    selectors.forEach(s=>s.onchange=update);
    one('[data-compare]').onclick=()=>{
      compare.showModal();
      update();
      reveal(compare,{transform:'scale(.96)',opacity:0},250);
    };
    one('[data-close]').onclick=()=>compare.close();
    compare.onclick=e=>{
      if(e.target!==compare) return;
      const r=compare.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)compare.close();
    };
  }
  all('.filters button').forEach(btn=>btn.addEventListener('click',()=>{
    all('.project:not([hidden]) .project-image').forEach(image=>reveal(image,{opacity:.45,transform:'translateY(9px)'}));
  }));
  const choices=all('.choices button');
  function recommend(index){
    choices.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
    one('.advice').innerHTML=projectInfo(index);
    reveal(one('.advice img'),{clipPath:'inset(0 100% 0 0)',transform:'scale(1.04)'},520);
  }
  choices.forEach((button,i)=>button.onclick=()=>recommend(i));
  if(choices.length)recommend(1);
  const drawing=one('.drawing');
  if(drawing){
    const rows=all('.plan dl>div');
    const points=[[36,61,0],[34,30,1],[81,29,2],[77,65,2],[58,30,3]];
    const selectRoom=index=>{
      rows.forEach((row,i)=>row.classList.toggle('selected',i===index));
      all('.pin').forEach(pin=>pin.setAttribute('aria-pressed',String(+pin.dataset.room===index)));
      note.textContent=rows[index].querySelector('dt').textContent+' · '+rows[index].querySelector('dd').textContent;
    };
    const note=document.createElement('p');
    note.className='plan-info';
    note.setAttribute('role','status');
    drawing.after(note);
    points.forEach(([x,y,i])=>{
      const pin=document.createElement('button');
      pin.className='pin';
      pin.style.left=x+'%';pin.style.top=y+'%';
      pin.dataset.room=i;
      pin.textContent='+';
      pin.setAttribute('aria-label',rows[i].innerText.replace(/\s+/g,' '));
      pin.onclick=()=>selectRoom(i);
      drawing.append(pin);
    });
    selectRoom(0);
    const control=document.createElement('div');
    control.className='mode';
    control.innerHTML='<button aria-pressed="true">Планировка</button><button aria-pressed="false">Фасад</button>';
    drawing.before(control);
    const exterior=document.createElement('img');
    exterior.alt='Фасад дома «Тихая гавань» со стороны сада';
    exterior.src='assets/tihaya.jpg';
    exterior.loading='lazy';
    exterior.className='facade';
    exterior.hidden=true;
    drawing.after(exterior);
    const caption=drawing.parentNode.querySelector('figcaption');
    const originalCaption=caption.innerHTML;
    const buttons=[...control.children];
    buttons.forEach((button,i)=>button.onclick=()=>{
      if(button.getAttribute('aria-pressed')==='true')return;
      buttons.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
      drawing.hidden=!!i;
      exterior.hidden=!i;
      note.hidden=!!i;
      caption.innerHTML=i?'<a href="assets/tihaya.jpg">Открыть визуализацию ↗</a>':originalCaption;
      reveal(i?exterior:drawing,{clipPath:i?'inset(0 100% 0 0)':'inset(0 0 0 100%)'},480);
    });
  }
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        const el=entry.target;
        observer.unobserve(el);
        reveal(el,{clipPath:'inset(0 0 20% 0)',transform:'translateY(18px)',opacity:.45},580);
      }
    },{threshold:.12});
    all('.scene,.drawing,.collection .project-image,.next-project strong,.ending h2').forEach(el=>observer.observe(el));
  }
})();
