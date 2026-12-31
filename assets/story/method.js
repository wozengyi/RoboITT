import { createScene } from './cylinder-scene.js';

const el = id => document.getElementById('peg-'+id);
const story = document.getElementById('method');
const timeline = el('clock'), end = Number(timeline.max);
const chapters = [...story.querySelectorAll('[data-chapter]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clips = {
  miss: ['peg-recovery', 0, 'The cylinder stays on the table'],
  reactive: ['peg-recovery', 1.4, 'Reactive takeover · Regrasp'],
  proactive: ['peg-smooth', 0, 'Proactive takeover · Realign']
};
const buttons = [...story.querySelectorAll('[data-clip]')];
const camera = el('camera'), video = camera.querySelector('video');
const clamp = (n,a=0,b=1) => Math.min(b,Math.max(a,n));
const ramp = (t,a,b) => clamp((t-a)/(b-a));
const set = (element,name,value) => element.setAttribute(name,value);
const clock = n => '0:' + String(Math.floor(n)).padStart(2,'0');
const canvas = el('scene');
const scene = createScene(canvas);
const leaders=[...el('guides').querySelectorAll('path')];
const cues = [
  [0,0,'robot','The robot must fit the wooden cylinder into the round hole.'],
  [2.75,0,'miss','The fingers close to one side. The cylinder stays on the table.'],
  [5.65,1,'miss','Replay to the moment the gripper closes.'],
  [7,2,'expert','Reactive takeover. The operator reopens the fingers and grasps the cylinder.'],
  [10.2,2,'expert','The gripper lifts the cylinder and lowers it into the hole.'],
  [14.85,1,'robot','Rewind to the fork, before the gripper drifts off course.'],
  [17,2,'expert','Proactive takeover. The operator centers the gripper before it closes.'],
  [19.65,2,'expert','The cylinder lifts on the first try.'],
  [23.65,3,'expert','Two different takeovers lead to a successful insertion.'],
  [25.55,3,'expert','Keep the verified corrections. Exclude the robot’s approach and miss.'],
  [29.3,3,'expert','Both corrections join the original demonstrations for training.']
];
const starts=[0,5.65,7,23.65];
let currentCue;
function caption(t){
  const cue=cues.findLast(c=>t>=c[0]);
  if(cue===currentCue)return;
  currentCue=cue;
  canvas.style.cursor=t>=23.65?'default':'';
  el('caption').textContent=cue[3];
  story.style.setProperty('--accent','var(--'+cue[2]+')');
  chapters.forEach((b,i)=>{
    if(i===cue[1])set(b,'aria-current','step');
    else b.removeAttribute('aria-current');
  });
}
function markers(t,points) {
  const final=t>=27;
  const dim=1-ramp(t,24.5,25.45);
  el('key').style.opacity=dim;
  el('export').style.opacity=ramp(t,27.1,28.4);
  el('guides').style.opacity=dim;
  buttons.forEach((b,i)=>{
    const [px,py]=points[i];
    const showAt=[3.72,13.15,16.25][i];
    const opacity=final?(i?ramp(t,27.22,28.08):0):dim*ramp(t,showAt,showAt+.33);
    const leader=leaders[i];
    leader.style.opacity=final?0:opacity;
    b.hidden=opacity===0;
    if(b.hidden)return;
    let [x,y]=[[.845,.892],[.462,.083],[.873,.195]][i];
    if(final){x=canvas.clientWidth<400 ? .145 : .131;y=i===1 ? .347 : .74;}
    if(!final && i===1 && t>15.85 && t<20.8)x-=.18*ramp(t,15.85,16.7)*(1-ramp(t,19.04,20.8));
    if(!final && i===2){
      if(canvas.clientWidth<530)x=.85;
      y=.5-.3*ramp(t,17.2,18.45);
    }
    b.style.opacity=opacity;
    b.style.setProperty('--x',x*100+'%');
    b.style.setProperty('--y',y*100+'%');
    const sign=py>y?1:-1;
    const elbow=y+sign*Math.min(.063,Math.abs(py-y)*.5);
    set(leader,'d','M'+x*900+' '+y*480+' L'+px*900+' '+elbow*480+' V'+py*480);
  });
}
function draw(t) {
  markers(t,scene.render(t));
  caption(t);
  timeline.value=t;
  timeline.style.setProperty('--elapsed',t/end*100+'%');
  const display=clock(t)+' / '+clock(end);
  if(el('seconds').textContent!==display){
    set(timeline,'aria-valuetext',clock(t)+' of '+clock(end));
    el('seconds').textContent=display;
  }
}
let time=0, running=true, visible=false, frame=0, last=0, replayTimer=0;
const play=el('play');
function tick(now) {
  const dt=clamp(now-last,0,100);
  time=Math.min(end,time+dt/1000);
  last=now;
  const restore=Math.exp(-dt/350);
  scene.offset.x*=restore;scene.offset.y*=restore;
  draw(time);
  if(time>=end)sync();
  else frame=requestAnimationFrame(tick);
}
function sync(){
  cancelAnimationFrame(frame);
  clearTimeout(replayTimer);
  const active=running && visible && !document.hidden && !document.querySelector('dialog[open]');
  set(play.querySelector('use'),'href',active?'#pause':'#play');
  set(play,'aria-label',(active?'Pause':time>=end?'Replay':'Play')+' illustration');
  if(!active)return;
  if(time>=end){
    // Leave the training examples readable before the next pass.
    replayTimer=setTimeout(()=>seek(0,true),3000);
    return;
  }
  last=performance.now();
  frame=requestAnimationFrame(tick);
}
function seek(t,run){
  time=t;running=run;draw(t);sync();
}
let drag;
canvas.onpointerdown=e=>{
  if(time>=23.65||!e.isPrimary||e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,az:scene.offset.x,alt:scene.offset.y};
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
  const dx=(e.clientX-drag.x)/canvas.clientWidth,dy=(e.clientY-drag.y)/canvas.clientHeight;
  if(Math.abs(dx)+Math.abs(dy)<.008)return;
  scene.offset.x=clamp(drag.az-dx*3,-1.05,1.05);
  scene.offset.y=clamp(drag.alt+dy,-.29,.50);
  seek(time,false);
};
canvas.onlostpointercapture=()=>{drag=null;};
canvas.ondblclick=()=>{scene.offset.x=scene.offset.y=0;draw(time);};
play.onclick=()=>seek(!running&&time>=end?0:time,!running);
el('again').onclick=()=>{scene.offset.x=scene.offset.y=0;seek(0,true);};
timeline.oninput=()=>seek(Number(timeline.value),false);
chapters.forEach((b,i)=>b.onclick=()=>seek(starts[i],true));
for(const b of document.querySelectorAll('[data-follow],button[data-jump]')){
  b.onclick=()=>{
    b.closest('dialog')?.close();
    const jump=b.dataset.follow?(b.dataset.follow==='prevent36'?14.85:5.65):starts[+b.dataset.jump];
    history.replaceState(null,'','#method');
    seek(jump,true);
    story.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
  };
}
for(const b of buttons)b.onclick=()=>{
  const [file,start,title]=clips[b.dataset.clip];
  el('camera-title').textContent=title;
  camera.showModal();
  video.src='assets/pairs/'+file+'.mp4';
  video.currentTime=start;
  video.play().catch(()=>{});
};
camera.querySelector('.close').onclick=()=>camera.close();
camera.onclick=e=>{if(e.target===camera)camera.close();};
camera.onclose=()=>{video.pause();video.removeAttribute('src');video.load();};
const dialogs=new MutationObserver(sync);
document.querySelectorAll('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}));
document.addEventListener('visibilitychange',sync);
new IntersectionObserver(([entry])=>{
  const available=Math.min(entry.boundingClientRect.height,entry.rootBounds?.height ?? innerHeight);
  visible=available>0 && entry.intersectionRect.height>=available*.45;
  sync();
},{threshold:[0,.1,.2,.3,.4,.45]}).observe(story.querySelector('.peg-board'));
new ResizeObserver(()=>{scene.resize();draw(time);}).observe(canvas);
seek(time,running);

// Reloading a deep link can restore a saved scroll position above the scene.
if(location.hash==='#method'){
  addEventListener('pageshow',()=>{
    requestAnimationFrame(()=>{
      if(!scrollY && location.hash==='#method')story.scrollIntoView({behavior:'instant'});
    });
  },{once:true});
}
