(()=>{
const track=document.querySelector('.video-track');if(!track)return;
const videos=[...track.querySelectorAll('video')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const manuallyPaused=new WeakSet();
const visible=new Set();
function load(video){if(!video.src){video.src=video.dataset.src;video.preload='metadata';video.load();}}
function play(video){if(!reduced&&!document.hidden&&!manuallyPaused.has(video)){load(video);video.play().catch(()=>{});}}
videos.forEach(video=>{video.muted=true;video.addEventListener('pause',()=>{if(visible.has(video)&&!document.hidden&&!video.ended)manuallyPaused.add(video)});video.addEventListener('play',()=>{manuallyPaused.delete(video);if(!video.muted)videos.forEach(other=>{if(other!==video)other.muted=true})});video.addEventListener('volumechange',()=>{if(!video.muted)videos.forEach(other=>{if(other!==video)other.muted=true})});});
const loader=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){load(e.target);loader.unobserve(e.target)}}),{rootMargin:'250px'});
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting&&e.intersectionRatio>=.55){visible.add(e.target);play(e.target)}else{visible.delete(e.target);e.target.pause()}}),{threshold:[0,.55]});
videos.forEach(v=>{loader.observe(v);observer.observe(v)});
document.addEventListener('visibilitychange',()=>videos.forEach(v=>{if(document.hidden)v.pause();else if(visible.has(v))play(v)}));
function scroll(direction){track.scrollBy({left:direction*(track.querySelector('.video-card').getBoundingClientRect().width+20),behavior:reduced?'instant':'smooth'})}
document.querySelector('#videosPrevious').onclick=()=>scroll(-1);document.querySelector('#videosNext').onclick=()=>scroll(1);
track.addEventListener('keydown',e=>{if(e.target!==track)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();scroll(e.key==='ArrowRight'?1:-1)}});
})();
