(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (selector, base=document) => base.querySelector(selector);
  const $$ = (selector, base=document) => Array.from(base.querySelectorAll(selector));
  const win = window;
  const g = win.gsap, ST = win.ScrollTrigger;
  if (g && ST) g.registerPlugin(ST);
  const read = key => { try {return localStorage.getItem(key)} catch{return null} };
  const write = (key,value) => {try{localStorage.setItem(key,value)}catch{}};
  const themeBtn = $('#theme-toggle'), motionBtn = $('#motion-toggle');
  const menuButton = $('#menu-button'), nav = $('#nav'), header = $('.header');
  const work = $('#work'), stage = $('.work-stage'), viewport = $('#project-viewport'), track = $('.work-track');
  const projects = $$('.project'), filters = $$('.filters button'), prev = $('#prev-project'), next = $('#next-project');
  const reduce = win.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = win.matchMedia('(min-width: 900px) and (min-height: 690px)');
  let motion = read('ak-motion-v2') ? read('ak-motion-v2')==='on' : !reduce.matches;
  let pin = null, effects = null, cleanup = [], raf = 0, initialized = false, index = 0;
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  const visibleProjects = () => projects.filter(p => !p.hidden);
  const distance = () => Math.max(0, track.offsetWidth - viewport.clientWidth + 2);
  const setTheme = value => {
    root.dataset.theme = value;
    themeBtn.textContent = value==='dark' ? '☼' : '☾';
    themeBtn.setAttribute('aria-label', value==='dark' ? 'Switch to light mode' : 'Switch to dark mode');
    $('meta[name="theme-color"]').content=value==='dark'?'#17171c':'#f6f4ed';
  };
  setTheme(read('ak-theme-v2')==='dark'?'dark':'light');
  themeBtn.addEventListener('click',()=>{const value=root.dataset.theme==='dark'?'light':'dark';setTheme(value);write('ak-theme-v2',value)});
  const closeMenu = () => {nav.classList.remove('open');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Open navigation')};
  menuButton.addEventListener('click',()=>{const open=nav.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Close navigation':'Open navigation')});
  $$('a',nav).forEach(link => link.addEventListener('click',closeMenu));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
  $('#copy-email').addEventListener('click', async () => {
    const status=$('#copy-status');
    try {await navigator.clipboard.writeText('ashu9472.as@gmail.com');status.textContent='Email copied.'}
    catch{status.textContent='Select and copy the address above.'}
  });
  $('#year').textContent=new Date().getFullYear();

  // The project reel is a regular accessible scrolling region when motion is disabled or the screen is small.
  const updateRail = progress => {
    const n=visibleProjects().length;
    progress = n<=1 ? 0 : clamp(progress || 0,0,1);
    index = n>1 ? Math.round(progress*(n-1)) : 0;
    $('#current-project').textContent=String(n ? index+1 : 0);
    $('#total-projects').textContent=String(n);
    $('#rail-progress-fill').style.transform='scaleX('+(n ? (1+(n-1)*progress)/n : 0)+')';
    prev.disabled=index<=0 || n<2 || distance()<2;
    next.disabled=index>=n-1 || n<2 || distance()<2;
  };
  const updateNative = () => {if(!pin)updateRail(distance()>0?viewport.scrollLeft/distance():0)};
  const killPin = () => {
    if(pin){pin.scrollTrigger?.kill(true);pin.kill();pin=null}
    viewport.classList.remove('is-pinned');
    if(g)g.set(track,{clearProps:'transform'}); else track.style.transform='';
    $('#rail-hint').textContent='Swipe or use the controls to explore';
    updateNative();
  };
  const pinEligible = () => Boolean(g && ST && motion && desktop.matches && visibleProjects().length>1 && distance()>4 && stage.offsetHeight<=win.innerHeight-header.offsetHeight+4);
  const createPin = () => {
    if (!pinEligible() || pin) {updateNative();return;}
    viewport.scrollLeft=0;
    viewport.classList.add('is-pinned');
    $('#rail-hint').textContent='Scroll down to travel through projects';
    pin = g.to(track,{
      x:()=>-distance(),ease:'none',invalidateOnRefresh:true,
      scrollTrigger:{
        trigger:stage,start:()=> 'top top+='+header.offsetHeight,
        end:()=> '+='+Math.max(distance(),60),pin:true,pinSpacing:true,scrub:.65,
        invalidateOnRefresh:true,anticipatePin:1,
        onUpdate:self=>updateRail(self.progress),
        onRefresh:self=>updateRail(self.progress)
      }
    });
  };
  const goToRatio = (ratio, instant=false) => {
    ratio=clamp(ratio,0,1);
    if(pin && pin.scrollTrigger) {
      const st=pin.scrollTrigger;
      const y=st.start+(st.end-st.start)*ratio;
      win.scrollTo({top:y,behavior:(!motion||instant)?'instant':'smooth'});
    } else {
      viewport.scrollTo({left:distance()*ratio,behavior:(!motion||instant)?'instant':'smooth'});
    }
  };
  const goToIndex = i => {
    const count=visibleProjects().length;
    if(count<2)return;
    goToRatio(clamp(i,0,count-1)/(count-1));
  };
  prev.addEventListener('click',()=>goToIndex(index-1));
  next.addEventListener('click',()=>goToIndex(index+1));
  viewport.addEventListener('scroll',updateNative,{passive:true});
  viewport.addEventListener('keydown',e=> {
    if(e.target!==viewport)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();goToIndex(index+(e.key==='ArrowLeft'?-1:1))}
    if(e.key==='Home'){e.preventDefault();goToIndex(0)}
    if(e.key==='End'){e.preventDefault();goToIndex(visibleProjects().length-1)}
  });
  track.addEventListener('focusin', e => {
    const card=e.target.closest('.project');
    if(!card)return;
    const r=card.getBoundingClientRect(), v=viewport.getBoundingClientRect();
    if(r.right>v.right+6 || r.left<v.left-6) {
      const offset=clamp(card.offsetLeft,0,distance());
      goToRatio(distance()?offset/distance():0,true);
    }
  });
  filters.forEach(btn => btn.addEventListener('click',() => {
    let active=pin?.scrollTrigger?.isActive;
    if(pin)killPin();
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    projects.forEach(p=>p.hidden=btn.dataset.filter!=='all'&&!p.dataset.category.split(' ').includes(btn.dataset.filter));
    viewport.scrollLeft=0;
    const n=visibleProjects().length;
    $('#filter-status').textContent=n+' project'+(n===1?'':'s')+' shown';
    if(active)win.scrollTo({top:Math.max(0,work.getBoundingClientRect().top+win.scrollY-header.offsetHeight),behavior:'instant'});
    if(motion)createPin();
    ST?.refresh();
    updateRail(0);
    if(g && motion)g.fromTo(visibleProjects(),{opacity:.4,y:8},{opacity:1,y:0,duration:.28,stagger:.035,clearProps:'opacity,transform',overwrite:'auto'});
  }));

  const setMotionButton = () => {
    root.dataset.motion=motion?'on':'off';
    $('.motion-label').textContent=motion?'Motion on':'Motion off';
    $('.motion-symbol').style.color=motion?'#6da624':'#aaa';
    motionBtn.setAttribute('aria-pressed',String(motion));
    motionBtn.setAttribute('aria-label',motion?'Turn off animations':'Turn on animations');
  };
  const listen = (element,event,cb,options) => {
    element.addEventListener(event,cb,options);
    cleanup.push(()=>element.removeEventListener(event,cb,options));
  };
  const stopEffects = () => {
    cleanup.forEach(fn=>fn());cleanup=[];
    effects?.revert();effects=null;
    killPin();
    $('.cursor-ring').style.display='none';
    if(g)g.set('.poster,.floating-chip,.magnetic,.skill,.cursor-ring',{clearProps:'transform,opacity'});
  };
  const startEffects = withIntro => {
    if(!g||!ST||!motion)return;
    // Build the reel before downstream ScrollTriggers so their measurements include its pin space.
    createPin();
    effects=g.context(()=>{
      if(withIntro){
        g.timeline({defaults:{ease:'power4.out'}})
          .from('.hero-kicker',{opacity:0,y:12,duration:.45},0)
          .from('.name-line span',{yPercent:124,rotation:9,duration:.88,stagger:.046},.08)
          .from('.hero-bottom',{opacity:0,y:28,duration:.65},.45)
          .from('.poster',{scale:.65,rotation:17,y:60,opacity:0,duration:.95,ease:'back.out(1.1)'},.12)
          .from('.sticker,.floating-chip',{scale:.2,opacity:0,rotation:-35,duration:.72,stagger:.12,ease:'back.out(1.8)'},.54)
          .from('.visual-note',{opacity:0,duration:.4},.72);
      }
      g.to('.sticker-spin',{rotation:360,duration:15,ease:'none',repeat:-1});
      g.to('.chip-1',{y:-10,duration:2.1,ease:'sine.inOut',repeat:-1,yoyo:true});
      g.to('.chip-2',{y:-8,duration:2.75,ease:'sine.inOut',repeat:-1,yoyo:true});
      g.to('.marquee-track',{xPercent:-50,duration:21,ease:'none',repeat:-1});
      g.to('.about-icon',{rotation:110,ease:'none',scrollTrigger:{trigger:'.about-intro',start:'top bottom',end:'bottom top',scrub:1}});
      $$('.reveal').forEach(el=>{
        g.from(el,{y:34,opacity:0,duration:.72,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 93%',once:true}});
      });
      g.from('.skill',{y:45,opacity:0,rotation:3,duration:.72,stagger:.095,ease:'back.out(1.18)',scrollTrigger:{trigger:'.skills-grid',start:'top 88%',once:true}});
      g.from('.contact-mask>span',{yPercent:120,duration:1.08,stagger:.16,ease:'power4.out',scrollTrigger:{trigger:'.contact-title',start:'top 88%',once:true}});
      g.to('.contact-star',{rotation:100,scale:1.15,ease:'none',scrollTrigger:{trigger:'.contact-section',start:'top bottom',end:'bottom top',scrub:1}});
      g.to('.hero-visual',{yPercent:12,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.8}});
      if(win.matchMedia('(hover:hover) and (pointer:fine)').matches) {
        const ring=$('.cursor-ring');ring.style.display='block';
        g.set(ring,{xPercent:-50,yPercent:-50,opacity:0});
        const rx=g.quickTo(ring,'x',{duration:.25,ease:'power3.out'}),ry=g.quickTo(ring,'y',{duration:.25,ease:'power3.out'});
        listen(document,'pointermove',e=>{if(e.pointerType==='touch')return;rx(e.clientX);ry(e.clientY);g.to(ring,{opacity:.88,duration:.18,overwrite:'auto'})},{passive:true});
        listen(document,'pointerleave',()=>g.to(ring,{opacity:0,duration:.15,overwrite:'auto'}));
        $$('a,button').forEach(el=>{listen(el,'pointerenter',()=>g.to(ring,{scale:1.7,duration:.26,overwrite:'auto'}));listen(el,'pointerleave',()=>g.to(ring,{scale:1,duration:.26,overwrite:'auto'}))});
        $$('.magnetic').forEach(el=>{
          const tx=g.quickTo(el,'x',{duration:.38,ease:'power3.out'}),ty=g.quickTo(el,'y',{duration:.38,ease:'power3.out'});
          listen(el,'pointermove',e=>{const b=el.getBoundingClientRect();tx((e.clientX-b.left-b.width/2)*.18);ty((e.clientY-b.top-b.height/2)*.21)},{passive:true});
          listen(el,'pointerleave',()=>{tx(0);ty(0)});
        });
        const visual=$('.hero-visual'),poster=$('.poster');
        const tiltX=g.quickTo(poster,'rotationX',{duration:.55,ease:'power3.out'}),tiltY=g.quickTo(poster,'rotationY',{duration:.55,ease:'power3.out'});
        listen(visual,'pointermove',e=>{const b=visual.getBoundingClientRect();tiltX((.5-(e.clientY-b.top)/b.height)*12);tiltY(((e.clientX-b.left)/b.width-.5)*12)},{passive:true});
        listen(visual,'pointerleave',()=>{tiltX(0);tiltY(0)});
      }
    },document.body);
    ST.refresh();
  };
  const toggleMotion = value => {
    motion=value;setMotionButton();
    if(!motion) stopEffects();
    else startEffects(false);
    ST?.refresh();
  };
  motionBtn.addEventListener('click',()=>{const value=!motion;write('ak-motion-v2',value?'on':'off');toggleMotion(value)});
  reduce.addEventListener?.('change',e=>{if(read('ak-motion-v2')===null)toggleMotion(!e.matches)});
  const onResize=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(pin&&!pinEligible())killPin();if(!pin&&pinEligible())createPin();ST?.refresh();updateNative()})};
  win.addEventListener('resize',onResize,{passive:true});
  const onScroll=()=>{const max=document.documentElement.scrollHeight-win.innerHeight;$('.scroll-progress').style.transform='scaleX('+(max>0?clamp(win.scrollY/max,0,1):0)+')'};
  win.addEventListener('scroll',onScroll,{passive:true});
  if('IntersectionObserver' in win){const links=$$('a',nav),sections=$$('main section[id]');const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)links.forEach(a=>a.classList.toggle('active',a.hash==='#'+entry.target.id))}),{rootMargin:'-22% 0px -55% 0px'});sections.forEach(s=>observer.observe(s))}
  setMotionButton();
  // Start with static, readable content; progressive enhancement adds motion when fonts have settled.
  const init=()=>{if(initialized)return;initialized=true;if(motion)startEffects(true);else updateNative();onScroll()};
  if(document.fonts?.ready)document.fonts.ready.then(init,init);else init();
})();
