// Altac / Studio: the launcher's motion and its PS5-style home (styles in studio.css).
// Home: a row of event tiles; choosing one fills the screen with its art and shows its title, description, Play and a
// preview panel. Optional per-event extras, found by the event's id:
//   assets/trailers/<id>.mp4      a trailer: fades in over the background after 3 seconds (it replaces the preview panel)
//   assets/backgrounds/<id>.jpg   a full-screen background, in place of the event's artwork
(()=>{
 const root=document.documentElement;
 const $=id=>document.getElementById(id);
 const exists=new Map();
 function probe(url,kind){                                   // does a bundled extra exist? (cached; resolves true/false)
  if(!exists.has(url))exists.set(url,new Promise(done=>{
   const el=kind==='video'?document.createElement('video'):new Image();
   el.onerror=()=>done(false);
   if(kind==='video'){el.preload='metadata';el.onloadedmetadata=()=>done(true);}else el.onload=()=>done(true);
   el.src=url;}));
  return exists.get(url);
 }
 function allEvents(){try{return [...(state.upcoming||[]),...(state.events||[])];}catch{return [];}}

 // a soft click as the selection moves (synthesised, very quiet)
 let audio=null;
 function tick(){
  try{audio??=new AudioContext();const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain(),f=audio.createBiquadFilter();
   o.type='triangle';o.frequency.setValueAtTime(2300,t);o.frequency.exponentialRampToValueAtTime(900,t+.05);
   f.type='lowpass';f.frequency.value=3200;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.09);
   o.connect(f).connect(g).connect(audio.destination);o.start(t);o.stop(t+.1);}catch{}
 }
 // the section under Play: About and Details for the chosen event
 const words={about:['About','Acerca de'],details:['Details','Detalles'],version:['Pack version','Versión del pack'],minecraft:['Minecraft','Minecraft'],loader:['Mod loader','Cargador de mods'],memory:['Recommended memory','Memoria recomendada'],play:['How you play','Cómo se juega'],server:['Online, on the event server','En línea, en el servidor del evento'],solo:['Singleplayer','Un jugador'],status:['Status','Estado'],soon:['Coming soon','Próximamente'],soonShort:['Soon','Pronto'],ready:['Ready to play','Listo para jugar']};
 const w=k=>words[k][typeof language!=='undefined'&&language==='es'?1:0];
 function info(event,hero){
  const box=document.getElementById('ps-info');if(!box)return;
  const about=(event&&typeof eventDescription==='function'?eventDescription(event):event?.description)||hero.querySelector('.hero-content p')?.textContent||'';
  const rows=[];
  rows.push([w('status'),event?.comingSoon?(event.soonLabel?w('soonShort'):w('soon')):w('ready')]);
  if(event?.version)rows.push([w('version'),event.version]);
  if(event?.minecraft)rows.push([w('minecraft'),event.minecraft]);
  if(event?.loader?.type)rows.push([w('loader'),event.loader.type[0].toUpperCase()+event.loader.type.slice(1)+(event.loader.version?' '+event.loader.version:'')]);
  if(event?.memory)rows.push([w('memory'),event.memory+' GB']);
  if(event&&!event.comingSoon)rows.push([w('play'),event.server||event.id==='slime-out'?w('server'):w('solo')]);
  const card=(title,body)=>{const c=document.createElement('section');c.className='ps-card';const h=document.createElement('h4');h.textContent=title;c.append(h,body);return c;};
  const p=document.createElement('p');p.textContent=about;
  const dl=document.createElement('dl');for(const [k,v] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd);}
  box.replaceChildren(card(w('about'),p),card(w('details'),dl));
  box.classList.remove('ps-swap');void box.offsetWidth;box.classList.add('ps-swap');
 }

 function init(){
  // the drifting light, and the home stage's background (two layers that crossfade)
  const ambient=document.createElement('div');ambient.className='altac-ambient';ambient.setAttribute('aria-hidden','true');
  ambient.append(document.createElement('i'),document.createElement('i'));
  const bg=document.createElement('div');bg.className='ps-bg';bg.setAttribute('aria-hidden','true');
  bg.append(document.createElement('b'),document.createElement('b'));
  document.body.prepend(bg,ambient);

  // the tile row: the library's cards and the "+" (join event) at the top of the home page
  const view=$('events-view'),grid=$('event-grid'),add=$('add-event'),hero=$('featured');
  const row=document.createElement('div');row.className='ps-row';
  const more=document.createElement('div');more.id='ps-info';more.className='ps-info';hero?.after(more);
  if(view&&grid){view.prepend(row);row.append(grid);if(add){add.title=add.textContent.trim();add.setAttribute('aria-label',add.title);row.append(add);}}

  // choosing a tile: a click anywhere on it (not on its own buttons) picks it, as clicking its name always did
  grid?.addEventListener('click',e=>{
   const card=e.target.closest('.event-card');if(!card||e.target.closest('button,summary,details,a,input'))return;
   pick(card);
  });

  // picking a tile: the tile answers at once, the old details fade out while the new ones rise in their place
  function pick(card){
   if(!card||card.classList.contains('is-selected'))return;
   for(const c of grid.querySelectorAll('.event-card'))c.classList.toggle('is-selected',c===card);
   if(hero&&view&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    view.querySelectorAll('.ps-ghost').forEach(g=>g.remove());
    const ghost=document.createElement('div');ghost.className='ps-ghost';ghost.setAttribute('aria-hidden','true');
    ghost.style.cssText='top:'+hero.offsetTop+'px;left:'+hero.offsetLeft+'px;width:'+hero.offsetWidth+'px;height:'+hero.offsetHeight+'px';
    for(const part of hero.querySelectorAll(':scope>.hero-content,:scope>.arena-art')){const copy=part.cloneNode(true);copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));ghost.append(copy);}
    view.append(ghost);ghost.addEventListener('animationend',()=>ghost.remove(),{once:true});setTimeout(()=>ghost.remove(),900);
   }
   card.querySelector('h3')?.click();
  }

  // keyboard: left / right move along the row, Enter plays
  document.addEventListener('keydown',e=>{
   if(!root.classList.contains('on-home')||document.querySelector('dialog[open]'))return;
   if(e.target.closest?.('input,select,textarea'))return;
   const cards=[...(grid?.querySelectorAll('.event-card')||[])];if(!cards.length)return;
   const at=cards.findIndex(c=>c.classList.contains('is-selected'));
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();const next=cards[Math.max(0,Math.min(cards.length-1,(at<0?0:at)+(e.key==='ArrowRight'?1:-1)))];
    pick(next);next.scrollIntoView({behavior:'smooth',inline:'nearest',block:'nearest'});next.focus({preventScroll:true});
   }else if(e.key==='Enter'&&!e.target.closest?.('button,summary')){
    const play=hero?.querySelector('.hero-actions>.primary');if(play&&!play.disabled){e.preventDefault();play.click();}
   }
  });

  // the trailer, like on a PS5: the event's background shows first, and after three calm seconds its trailer fades in over
  // the whole window, with sound. It plays once, then the background returns. Leave the mouse still and the page steps aside.
  const film=document.createElement('div');film.className='ps-trailer';film.setAttribute('aria-hidden','true');bg.after(film);
  const sound=document.createElement('button');sound.type='button';sound.className='ps-trailer-sound';sound.hidden=true;document.body.append(sound);
  const WAIT=3000,STEP=50,SWELL=3000,VOLUME=.7;   // the sound swells in slowly, over SWELL ms
  let reel=null,reelUrl=null,calm=0,still=0,swell=0,focused=true,quiet=localStorage.getItem('altac-trailer-muted')==='1';
  const soundLabel=()=>{sound.textContent=quiet?'🔇':'🔊';sound.title=language==='es'?(quiet?'Activar sonido':'Silenciar'):(quiet?'Turn sound on':'Mute');sound.setAttribute('aria-label',sound.title);};
  sound.onclick=()=>{quiet=!quiet;localStorage.setItem('altac-trailer-muted',quiet?'1':'0');if(reel)reel.muted=quiet;soundLabel();};
  function endTrailer(){
   root.classList.remove('trailer-on','trailer-still');sound.hidden=true;
   const old=reel;reel=null;if(!old)return;
   const from=old.volume,start=performance.now();
   const fade=setInterval(()=>{const k=Math.min(1,(performance.now()-start)/700);old.volume=from*(1-k);if(k===1){clearInterval(fade);old.pause();old.removeAttribute('src');old.load();old.remove();}},40);
  }
  function setTrailer(url){endTrailer();reelUrl=url;calm=0;}   // also with Windows animations off: many players have that, and a trailer is content, not decoration
  function startTrailer(){
   const video=document.createElement('video');video.src=reelUrl;video.playsInline=true;video.volume=0;video.muted=quiet;swell=0;reelUrl=null;reel=video;film.append(video);
   video.addEventListener('ended',()=>{if(reel===video)endTrailer();},{once:true});
   video.addEventListener('error',()=>{if(reel===video)endTrailer();},{once:true});
   video.addEventListener('playing',()=>{if(reel!==video)return;still=0;root.classList.add('trailer-on');soundLabel();sound.hidden=false;},{once:true});
   video.play().catch(()=>{});
  }
  // it only runs while the home page is really being looked at: not under the intro, a dialog, a download or another window
  const watched=()=>root.classList.contains('on-home')&&!root.classList.contains('intro-active')&&focused&&!document.hidden&&!document.querySelector('dialog[open]')&&!(typeof working!=='undefined'&&working)&&window.scrollY<120;
  setInterval(()=>{
   const ok=watched();
   if(!reel){calm=ok&&reelUrl?calm+STEP:0;if(calm>=WAIT)startTrailer();return;}
   if(!ok){if(!reel.paused)reel.pause();reel.volume=0;swell=0;root.classList.remove('trailer-on','trailer-still');sound.hidden=true;return;}
   if(reel.paused&&!reel.ended)reel.play().catch(()=>{});
   if(reel.currentTime>0&&!root.classList.contains('trailer-on')){root.classList.add('trailer-on');sound.hidden=false;still=0;}
   if(!reel.paused&&reel.currentTime>0)swell=Math.min(1,swell+STEP/SWELL);
   reel.volume=VOLUME*swell*swell;
   still+=STEP;root.classList.toggle('trailer-still',still>=2500&&root.classList.contains('trailer-on'));
  },STEP);
  const awake=()=>{still=0;root.classList.remove('trailer-still');};
  // (the browser also sends mousemove when the page changes under a resting mouse: only a real move counts)
  let mouseAt='';window.addEventListener('mousemove',e=>{const at=e.screenX+','+e.screenY;if(at!==mouseAt){mouseAt=at;awake();}},{passive:true});
  for(const type of ['mousedown','keydown','wheel'])window.addEventListener(type,awake,{passive:true});
  window.addEventListener('blur',()=>{focused=false;});window.addEventListener('focus',()=>{focused=true;});

  // whenever the chosen event changes: background, trailer, preview panel, tile highlight
  let shown=null,pending=0;
  let shownLang=null;
  async function stage(){
   pending=0;if(!hero)return;
   const id=hero.dataset.eventId||'';
   const event=allEvents().find(e=>e.id===id);
   for(const card of grid?.querySelectorAll('.event-card')||[]){card.classList.toggle('is-selected',card.dataset.eventId===id);card.tabIndex=0;}
   const art=hero.querySelector('.arena-art');
   const pic=hero.querySelector('.featured-event-thumbnail,.upcoming-preview,.smp-hero-logo');
   // the About/Details boxes follow the language too
   const lang=typeof language!=='undefined'?language:'en';
   if(id===shown&&lang!==shownLang)info(event,hero);
   shownLang=lang;
   if(id!==shown){
    if(shown!==null)tick();
    shown=id;info(event,hero);
    const film=id;
    setTrailer(null);const trailer='../../assets/trailers/'+film+'.mp4';
    const filmed=Boolean(id)&&await probe(trailer,'video');if(shown!==id)return;
    hero.classList.toggle('has-trailer',filmed);if(filmed)setTrailer(trailer);
    hero.classList.remove('ps-swap');void hero.offsetWidth;hero.classList.add('ps-swap');
    // the background: a bundled one if there is, else Altac SMP's cabin, else the event's own art (softened if it's
    // a logo-style preview rather than a picture)
    let src=null,soft=false;
    const own='../../assets/backgrounds/'+film+'.jpg';
    if(id&&await probe(own,'image'))src=own;
    else if(id==='altac-smp')src='../../assets/altac-smp-cabin.png';
    else if(event?.thumbnailPreview)src=event.thumbnailPreview;
    else if(pic?.src&&!pic.classList.contains('smp-hero-logo')){src=pic.src;soft=true;}
    if(shown!==id)return;
    const [a,b]=bg.children,next=a.classList.contains('on')?b:a,prev=next===a?b:a;
    next.style.setProperty('--img',src?'url("'+src.replace(/"/g,'%22')+'")':'none');
    next.classList.toggle('soft',soft);next.classList.add('on');prev.classList.remove('on');
   }
   // the preview panel: the event's art
   if(art&&!art.dataset.staged){
    art.dataset.staged='1';
    art.dataset.label=pic&&/\.gif($|\?)/i.test(pic.src)?'Preview':'';
   }
  }
  const restage=()=>{if(!pending)pending=requestAnimationFrame(stage);};
  if(hero)new MutationObserver(restage).observe(hero,{childList:true,subtree:true,attributes:true,attributeFilter:['src','data-event-id']});
  if(grid)new MutationObserver(()=>{[...grid.children].forEach((card,i)=>card.style.setProperty('--i',i));restage();}).observe(grid,{childList:true});
  restage();

  // the PS5 touches: a clock in the top bar, the stage drifting a little with the mouse
  const bar=document.querySelector('.topbar>div');
  if(bar){const clock=document.createElement('time');clock.className='ps-clock';bar.prepend(clock);
   const now=()=>{clock.textContent=new Date().toLocaleTimeString(language==='es'?'es':'en',{hour:'numeric',minute:'2-digit'});};now();setInterval(now,15000);}
  // (eased frame by frame toward the mouse, so it glides instead of jumping)
  let tx=0,ty=0,cx=0,cy=0,gliding=0;
  const glide=()=>{cx+=(tx-cx)*.06;cy+=(ty-cy)*.06;bg.style.setProperty('--px',cx.toFixed(4));bg.style.setProperty('--py',cy.toFixed(4));
   gliding=Math.abs(tx-cx)+Math.abs(ty-cy)>.0005?requestAnimationFrame(glide):0;};
  window.addEventListener('mousemove',e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5;if(!gliding)gliding=requestAnimationFrame(glide);},{passive:true});

  // the top bar: clear over the home stage, frosted once the page scrolls or on other pages
  const onScroll=()=>root.classList.toggle('scrolled',window.scrollY>24);
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();
  const onView=()=>root.classList.toggle('on-home',Boolean(view&&!view.classList.contains('hidden')));
  if(view){new MutationObserver(onView).observe(view,{attributes:true,attributeFilter:['class']});onView();}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
