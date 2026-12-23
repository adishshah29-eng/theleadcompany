(() => {
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=$('#motion-toggle');
  const statement=$('.statement'),steps=$('.steps'),model=$('.rotor'),crm=$('.crm');
  const posters=all('.poster'),bar=$('.progress');
  const original=statement.textContent;
  statement.setAttribute('aria-label',original);
  const words=original.split(' ').map(word=>{
    const span=document.createElement('span');
    span.textContent=word+' ';span.setAttribute('aria-hidden','true');return span;
  });
  statement.replaceChildren(...words);
  const clamp=n=>Math.min(1,Math.max(0,n));
  let enabled=!media.matches,queued=false;
  
  function schedule(){if(!queued){queued=true;requestAnimationFrame(render)}}
  function render(){
    queued=false;
    const y=window.scrollY,h=innerHeight,range=document.documentElement.scrollHeight-h;
    const bounds=[document.body,statement,model.parentElement,steps,crm.parentElement,...posters].map(el=>el.getBoundingClientRect());
    const [,heading,sculpture,path,demo]=bounds;
    const fraction=(r,start=.9,end=.2)=>clamp((h*start-r.top)/(h*(start-end)+r.height));
    const onscreen=r=>r.bottom>-20&&r.top<h+20;
    bar.style.transform='scaleX('+clamp(y/range)+')';
    if(!enabled)return;
    if(onscreen(heading)){
      const read=clamp((h*.87-heading.top)/(h*.39+heading.height*.42))*words.length;
      words.forEach((word,i)=>word.style.opacity=.24+.76*clamp(read-i+1));
    }
    if(onscreen(sculpture)){
      const turn=(sculpture.top/h-.4)*46-20+Math.sin(y*.005)*32;
      model.style.setProperty('--turn',turn+'deg');
    }
    if(onscreen(path)){
      const draw=fraction(path,1,.68);
      steps.style.setProperty('--draw',1-draw);steps.style.setProperty('--fraction',draw);
      steps.querySelectorAll('article').forEach((article,i,list)=>article.classList.toggle('lit', draw>i/list.length));
    }
    if(onscreen(demo))crm.style.setProperty('--angle',(1-clamp(fraction(demo)*2))*21+'deg');
    posters.forEach((poster,i)=>{
      const r=bounds[5+i];
      if(onscreen(r))poster.style.setProperty('--pan',(fraction(r,1,0)-.5)*11+'%');
    });
  }
  const reveals=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){e.target.classList.add('in');reveals.unobserve(e.target)}
  },{rootMargin:'0px 0px 4% 0px'});
  all('section:not(.hero) h2:not(.statement),.client-site,.product-link,.project,.steps article,.intro p,.groups,.demo>div:first-child,.faq>div,.contact .direct').forEach(el=>{
    el.classList.add('reveal');
    if(el.matches('.steps article,.project'))el.style.setProperty('--delay',el.matches('.project:nth-child(2),article:nth-child(3)')?'95ms':el.matches('article:nth-child(4)')?'180ms':'0ms');
    reveals.observe(el);
  });
  root.classList.add('js');
  new ResizeObserver(schedule).observe(document.body);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  function motion(on){
    enabled=on;root.classList.toggle('quiet',!on);
    root.classList.toggle('optin',on&&media.matches);
    toggle.textContent=on?'Motion on':'Motion off';toggle.setAttribute('aria-pressed',String(on));
    if(!on)[model,steps,crm,...posters].forEach(el=>el.removeAttribute('style'));
    schedule();
    document.dispatchEvent(new Event('leadmotion'));
  }
  toggle.onclick=()=>motion(!enabled);media.onchange=e=>motion(!e.matches);
  motion(enabled);

  // The reel is user-initiated. Use a single clock for playback, pausing and seeking.
  const reel=$('#reel'),seek=$('#seek'),pause=$('#pause'),clock=$('#time');
  const frames=all('.frame'),length=18000;
  let position=0,start=0,raf=0,playing=false,last=-1;
  function paint(){
    const n=Math.min(4,Math.floor(position/3600)),t=(position-n*3600)/3600;
    if(last!==n){
      frames.forEach((f,i)=>f.classList.toggle('current',i===n));last=n;
    }
    const [photo,words]=frames[n].children;
    photo.style.transform=enabled?'scale('+(1.02+t*.16)+')':'none';
    words.style.transform=enabled?'translateY('+(Math.pow(1-clamp(t*4),3)*75-6*t)+'px)':'none';
    words.style.opacity=enabled?clamp(t*8+.13)*(n===4?1:clamp((1-t)*7)):1;
    seek.value=position;
    const label='0:'+String(Math.floor(position/1000)).padStart(2,'0')+' / 0:18';
    if(clock.textContent!==label)clock.textContent=label;
  }
  function stop(){
    cancelAnimationFrame(raf);playing=false;
    pause.textContent=position>=length?'Replay':'Play';
  }
  function tick(now){
    position=Math.min(length,Math.max(0,now-start));paint();
    if(position>=length)stop();else raf=requestAnimationFrame(tick);
  }
  function play(){
    if(position>=length)position=0;
    playing=true;start=performance.now()-position;pause.textContent='Pause';raf=requestAnimationFrame(tick);
  }
  $('#play').onclick=()=>{position=0;paint();reel.showModal();play()};
  pause.onclick=()=>playing?stop():play();
  seek.oninput=()=>{position=Number(seek.value);start=performance.now()-position;paint();if(!playing)stop()};
  reel.onclose=stop;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop()});
})();
