document.addEventListener('DOMContentLoaded',()=>{
const issues={
stack_blocks_three:'The green block slips off the red block after the robot stacks them.',
handover_mic:'After the handoff, the microphone drops below the required holding height of 0.92 m.',
place_bread_basket:'The bread falls below its initial support height before it reaches the basket.',
hanging_mug:'The right gripper releases the mug while the handle is still out of position. This may be the first sign of the error.'
};
const targets=new Map();
const compare=document.getElementById('robotwin'),picker=compare.querySelector('select'),film=compare.querySelector('video');
const bar=compare.querySelector('.task-head'),options=compare.querySelector('.actor-options'),details=compare.querySelector('.source');
const extra=picker.querySelector('optgroup:last-child');
const paintProgram=taskMenu(picker,bar,k=>switchAll(k,'robotwin'));
for(const o of extra.children)o.textContent='Sim · '+o.textContent;
picker.append(extra);
let actor='planner',realActor='policy',sharedTask='task4';
function updateProgram(k=picker.value){
 const real=!!realNames[k],peg=k==='task4';
 paintProgram(k);
 const choices=real?(peg?[['prevent36','Proactive'],['recover37','Reactive'],['task4','Training'],['policy','Policy']]:[['manual','Human takeover'],['policy',k==='guaerji'?'Policy execution':'Policy switch']]):[['planner','Expert planner'],['policy','Frozen π₀.₅'],['pair','Play both']];
 if(real&&!choices.some(([key])=>key===realActor))realActor=choices[0][0];
 const selected=real?realActor:actor;
 options.replaceChildren();
 for(const [key,label] of choices){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.actor=key;
  b.setAttribute('aria-pressed',key===selected);
  b.onclick=()=>{if(real)realActor=key;else actor=key;updateProgram();if(key!=='pair')film.play().catch(()=>{})};
  options.append(b)
 }
 let url,poster;
 if(real){
  url=peg?'assets/pnp/'+selected:selected==='policy'?'assets/platform/'+k+'-policy-detail':'assets/pnp/'+k;
  details.textContent=peg&&selected==='task4'?'Training example · The head and right wrist cameras show the two corrections retained for training.':peg?({
   prevent36:'Proactive takeover · The operator adjusts the approach before the gripper closes and guides the peg into the socket.',
   recover37:'Reactive takeover · After the missed grasp, the operator picks up the peg and inserts it into the socket.',
   policy:'Policy execution · The trained policy seats the peg in a separate real-robot trial.'
  })[selected]+' The close-up shows the same head camera view in more detail.':selected==='manual'?'Human takeover · The head and right wrist cameras show the same intervention.':k==='guaerji'?'Policy execution · The policy hangs the headphones without human intervention.':'Policy switch · At 6.00 s, the operator returns control to the policy.';
 }else{
  const [l,r]=simTrials[k];
  const base='assets/'+(caseNames[k]?'cases/':'platform/')+k;
  url=actor==='pair'?'assets/cases/'+k+'-pair':base+'-'+actor;
  poster=base+'-'+(actor==='pair'?'planner':actor);
  details.textContent='RoboTwin · Proactive takeover at step '+l[1]+' and reactive takeover at step '+r[1]+'. For each takeover, the planner and frozen policy start from the same state. The two takeover points may come from different trials.'+(actor==='pair'?' The shorter video holds its final frame.':'')+(caseNames[k]?'':' See the training rounds below for this task.');
 }
 film.pause();film.poster=(poster||url)+'.webp';film.src=('assets/home-5/media/' + (url).slice(7) + '.mp4');
 film.classList.toggle('joint',selected==='pair');film.classList.toggle('recorded',real);
 film.setAttribute('aria-label',picker.selectedOptions[0].textContent+' · '+choices.find(([a])=>a===selected)[1]);
 Object.assign(compare.dataset,{task:k,actor:selected,environment:real?'real':'sim'});
 compare.dispatchEvent(new CustomEvent('program-selected',{bubbles:true,detail:{task:k,actor:selected,real}}));
 if(selected==='pair'){film.currentTime=2;film.play().catch(()=>{})}
}
updateProgram('task4');
compare.addEventListener('training-task',e=>switchAll(e.detail));
function switchAll(k,origin){
 // Only four simulations have traces, cleaning intervals and replay data.
 // The extra controller comparisons must stay local to the program panel.
 if(!realNames[k]&&!simTrials[k])return;
 if((caseNames[k]||realNames[k])&&sharedTask!==k){
  sharedTask=k;
  if(realNames[k]){
   document.getElementById('method')?.dispatchEvent(new CustomEvent('show-trial',{detail:k}));
  }
  for(const [id,load] of targets)if(id!==origin)load(k);
 }
 if(compare.dataset.task!==k){
  if(actor==='pair')actor='planner';
  updateProgram(k);
 }
}
for(const id of ['attribution','cleaning']){
 const section=document.getElementById(id),box=section.querySelector('.bench'),source=section.querySelector('.source'),initial=source.textContent;
 const choices=[...box.querySelectorAll('.options button')],head=document.createElement('div');
 head.className='task-head';head.innerHTML='<div></div><select></select><small></small>';box.prepend(head);
 const realButtons=new Map(choices.map(button=>[button.dataset.task,button]));
 const paint=taskMenu(head.querySelector('select'),head.firstChild,switchAll);
 const desc=head.querySelector('small');
 function mark(k){paint(k);box.classList.toggle('is-sim',!!caseNames[k]);desc.textContent=caseNames[k]?'RoboTwin':'Green PnP board'}
 for(const [task,button] of realButtons)button.addEventListener('click',()=>{mark(task);source.textContent=initial});
 mark(sharedTask);
 targets.set(id,k=>{
  if(realButtons.has(k)){realButtons.get(k).click();return}
  for(const button of choices)button.setAttribute('aria-pressed','false');
  mark(k);
  const d=simCases[k],raw=id==='attribution',path='assets/cases/'+k+(raw?'-review':'-qc');
  const v=box.querySelector('video'),tools=box.querySelector('.tools'),notes=section.querySelector('.evidence');
  v.pause();v.playbackRate=1;v.poster=path+'.webp';v.src=('assets/home-5/media/' + (path).slice(7) + '.mp4');
  v.setAttribute('aria-label','Sim · '+caseNames[k]+' · '+id);
  box.querySelector('.feed').firstElementChild.textContent=raw?'Head camera':'Before cleaning';
  box.querySelector('.feed').lastElementChild.textContent=raw?'15 fps':'After cleaning';
  tools.replaceChildren();notes.replaceChildren();
  function note(title,content){const a=document.createElement('strong'),b=document.createElement('p');a.textContent=title;b.textContent=content;notes.append(a,b)}
  function btn(name,fn){const b=document.createElement('button');b.textContent=name;b.onclick=fn;tools.append(b)}
  function jump(n,play){v.pause();v.currentTime=n/15;if(play)v.play().catch(()=>{})}
  if(raw){
   jump(d.error-30,false);
   note((k==='hanging_mug'?'Candidate · ':'Error · ')+'step '+d.error,issues[k]);
   note('Replay point','The retry starts at step '+d.stop+'. Open Replay to compare both attempts.');
   btn('Watch approach',()=>jump(d.error-45,true));btn('Inspect step '+d.error,()=>jump(d.error,false));btn('Full trial',()=>jump(0,true));
   source.textContent='RoboTwin · The marker shows the step identified during review of the failed trial.'
  }else{
   const [a,b]=d.cut,n=d.keep.reduce((s,[x,y])=>s+y-x,0);
   note('Cut · '+(b-a)+' actions',d.reason+' · steps '+a+'–'+(b-1)+'.');
   note('Keep · '+n+' actions','Steps '+d.keep.map(([x,y])=>x+'–'+(y-1)).join(' and ')+'.');
   note('Read the tracks','Red marks removed actions. Green marks the intervals used for training.');
   btn('Play comparison',()=>jump(0,true));btn('½ speed',()=>{v.playbackRate=.5;v.play().catch(()=>{})});btn('Normal speed',()=>{v.playbackRate=1});
   source.textContent='RoboTwin · Both views show the same correction before and after filtering. It may come from a different trial than the failure shown above.'
  }
 })
}
for(const id of ['replay','takeover']){
 const panel=document.getElementById(id),frame=panel.querySelector('iframe'),source=panel.querySelector('.source'),initial=source.textContent;
 function caption(k){source.textContent=!caseNames[k]?initial:id==='replay'?'RoboTwin · Both views show the same recording up to the retry. The last two seconds show how each attempt ended.':'RoboTwin · Proactive and reactive takeovers may come from different trials. Switching controllers keeps the starting state fixed for each trial.'}
 targets.set(id,k=>{caption(k);window.chooseWorkbench(id,k,k==='task4'||caseNames[k]?'model':'manual')});
 window.addEventListener('message',event=>{
  if(event.source!==frame.contentWindow)return;
  const k=event.data?.selected;
  if(k){caption(k);switchAll(k,id)}
  if(event.data?.shown)caption(event.data.shown);
  // Match the correction in Repair to the takeover that is being inspected.
  // Standalone simulation comparisons keep their own task and controller.
  const {shown,recording}=event.data||{};
  if(id!=='takeover'||!recording||compare.dataset.task!==shown)return;
  if(realNames[shown]){
   if(shown==='task4' && !['prevent36','recover37','task4','policy'].includes(recording))return;
   const run=shown==='task4'?recording:recording===shown?'manual':'policy';
   if(run===realActor)return;
   realActor=run;
  }else{
   if(!caseNames[shown]||!['planner','policy'].includes(recording)||recording===actor)return;
   actor=recording;
  }
  updateProgram(shown);
 })
}
// The workbench iframes exchange their own pause messages through platform.js.
document.addEventListener('play',e=>{
 const active=e.target;
 if(active.tagName!=='VIDEO')return;
 for(const other of document.querySelectorAll('video')){
  if(other!==active&&!other.paused)other.pause();
 }
},true);
});
