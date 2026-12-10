(()=>{
 let overlay=null,startPlayback=null;
 function prepare(){
  if(overlay)return;document.documentElement.classList.add('intro-active');
  overlay=document.createElement('div');overlay.className='altac-intro';overlay.setAttribute('aria-label','Altac introduction');
  const video=document.createElement('video');video.src='../../assets/altac-intro.mp4';video.preload='auto';video.playsInline=true;video.volume=.65;overlay.append(video);document.body.append(overlay);
  let closing=false;const close=()=>{if(closing)return;closing=true;document.documentElement.classList.remove('intro-active');const current=overlay;current.classList.add('intro-fading');setTimeout(()=>{video.pause();video.removeAttribute('src');video.load();current.remove();if(overlay===current){overlay=null;startPlayback=null;}},850);};
  video.addEventListener('ended',close,{once:true});video.addEventListener('error',close,{once:true});
  startPlayback=()=>video.play().catch(()=>{video.muted=true;return video.play();}).catch(close);
 }
 function init(){prepare();window.alt.onLauncherShown(()=>{prepare();startPlayback?.();});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
