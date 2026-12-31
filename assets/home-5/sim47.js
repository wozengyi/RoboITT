const main47=document.querySelector('main'),rail47=document.querySelector('.rail'),simRail=document.createElement('section');
simRail.className='panel sim-tools';rail47.append(simRail);
const header47=document.querySelector('.stage-actions');header47.replaceChildren();
const paint47=taskMenu(ds,header47,k=>{tell({selected:k});switch47(k)});
let executor47='policy';
// The paired clips have a two-second lead-in and use their own 15 fps clock.
const simHandoffFrame=30;
function switch47(k,replayFrame){
 video.pause();cancelAnimationFrame(animation);guide=false;stop=null;pendingTime=null;
 paint47(k);
 const sim=!!caseNames[k];
 main47.classList.toggle('sim-mode',sim);
 document.querySelector('.viewer h2').textContent=sim?'RoboTwin':'Stereo feed';

 if(!sim){
  if(takeover&&!mode.value)mode.value='model';
  video.setAttribute('aria-label','Recorded robot cameras');
  setup(replayFrame);return
 }
 tell({shown:k,recording:takeover?executor47:'failure'});
 const d=simCases[k],path='assets/cases/'+k+'-'+(takeover?executor47:'failure');
 $('imageStage').classList.remove('guide');
 video.setAttribute('aria-label','Sim · '+caseNames[k]);video.style.visibility='visible';
 video.poster=path+'.webp';video.src=('assets/home-5/media/' + (path).slice(7) + '.mp4');video.load();
 $('cameraState').textContent=takeover?(executor47==='policy'?'Frozen policy':'Planner'):'Replay';
 $('note').textContent=takeover?'Left · Proactive takeover     /     Right · Reactive takeover':'Left · Failed trial     /     Right · Retry with frozen policy';
 simRail.replaceChildren();
 function label(tag,text){let a=document.createElement(tag);a.textContent=text;simRail.append(a)}
 function action(name,fn,active){const b=document.createElement('button');b.textContent=name;b.onclick=fn;if(active!==undefined)b.setAttribute('aria-pressed',active);simRail.append(b)}
 function jump(n,run){video.pause();video.currentTime=n/15;if(run)video.play().catch(()=>{})}
 if(takeover){
  label('h2','Takeover');label('p','Proactive · step '+d.early+'\nReactive · step '+d.late);
  for(const [value,name]of [['policy','Frozen π₀.₅'],['planner','Expert planner']])
   action(name,()=>{if(executor47!==value){executor47=value;switch47(k)}},executor47===value);
  action('Play from takeover',()=>jump(simHandoffFrame,true));
  if(replayFrame===simHandoffFrame)jump(simHandoffFrame,false);
 }else{
  label('h2','Replay');label('p','Retry · step '+d.stop+'\n'+(k==='hanging_mug'?'Candidate':'Error')+' · step '+d.error);
  action('Play from start',()=>jump(0,true));action('Inspect retry',()=>jump(d.stop-d.start,false));action('Final states',()=>jump(d.end,false));
  action('Open Takeover ↓',()=>{video.pause();tell({open:k,mode:'model',replayFrame:simHandoffFrame})})
 }
 draw()
}
window.onmessage=e=>{
 if(e.source!==parent)return;
 if(e.data?.pause)video.pause();
 const k=e.data?.task;
 if(caseNames[k]||realNames[k]){
  mode.value=takeover&&e.data.mode==='model'?'model':takeover?'manual':'';
  switch47(k,e.data.replayFrame)
 }
};
switch47('task4');tell({ready:true});
