Object.assign(records,{"retrieve-policy": {"n": 742, "parts": [[0, 78, "takeover"], [78, 180, "paused"], [180, 742, "model"]]}, "jimu-policy": {"n": 886, "parts": [[0, 136, "takeover"], [136, 180, "paused"], [180, 886, "model"]]}, "cidaiji-policy": {"n": 737, "parts": [[0, 51, "takeover"], [51, 180, "paused"], [180, 737, "model"]]}, "guaerji-policy": {"n": 445, "parts": [[0, 445, "model"]]}});
const pegBranches={prevent36:controlLog.prevent36,recover37:controlLog.recover37};
Object.assign(records,pegBranches);
const $=id=>document.getElementById(id),video=document.querySelector('video'),ds=$('dataset'),mode=$('handoffMode'),pauseAt=$('pauseAfter'),cam=$('camera');
const takeover=location.hash==='#takeover';
const narrow=matchMedia('(max-width:619px)');
const settings=$('frameSettings');
let key,stop=null,guide=false,count,frame=0,animation,pendingTime=null;
let pegTrial='prevent36';
const beforeFrame=193,missFrame=241;
const tell=o=>{if(parent!==window)parent.postMessage({panel:takeover?'takeover':'replay',...o},'*')};
new ResizeObserver(()=>tell({height:document.querySelector('main').offsetHeight+2})).observe(document.querySelector('main'));

function fitControls(){
 settings.open=!narrow.matches;
 if(cam.options[0].value==='stereo')cam.options[0].textContent=narrow.matches?'Head pair':'Left + right head cameras';
 const verify=narrow.matches?settings:$('manualReplay');
 verify.append($('checkTrajectory'),$('trajectoryResult'));
 (narrow.matches?settings:$('webReplayControls')).append($('handoffState'));
}
fitControls();
narrow.addEventListener('change',fitControls);
function markStop(){
 const frame=limit();
 $('frameSummary').textContent=frame+' · '+mode.selectedOptions[0].textContent;
 if(!takeover){
  $('next').textContent=mode.value==='model'?'Open policy example ↓':mode.value==='manual'?'Open Takeover ↓':'Open human takeover ↓';
  $('next').title='Skip replay and open the selected example';
 }
 for(const preset of $('presets').children)preset.setAttribute('aria-pressed',Number(preset.dataset.frame)===frame);
}
pauseAt.oninput=()=>{if(stop!==null)stop=limit();markStop()};
function limit(){return Math.max(0,Math.min(count-1,Math.round(Number(pauseAt.value)||0)))}

// A camera change replaces the media element's resource. Keep the target until
// the latest resource has metadata, including on successive quick changes.
function position(){return pendingTime??video.currentTime}
function setTime(time){
 if(!video.readyState){pendingTime=time;return}
 pendingTime=null;
 video.currentTime=time;
}
function seek(n){stop=null;video.pause();setTime(n/30);draw()}
function openTakeover(n){tell({open:ds.value,mode:mode.value||'manual',replayFrame:n})}
function draw(){
 if(caseNames[ds.value])return;
 frame=Math.min(count-1,Math.floor(position()*30+.001));
 $('time').textContent=(frame/30).toFixed(2)+' s';
 $('bar').max=count;$('bar').value=frame+1;
 $('progress').textContent='Frame '+frame+' / '+(count-1);
 const part=records[key]?.parts.find(([a,b])=>frame>=a&&frame<b);
 $('cameraState').textContent=guide?'Placement':part?({paused:'Paused',model:'Policy',takeover:'Human',estimate:'Approach',estimated:'Human · estimated'})[part[2]]:key==='policy'?'Policy':frame<beforeFrame?'Approach':frame<missFrame?'Before miss':'Miss';
 $('runPhase').textContent=video.ended?'End':video.paused?'Paused':'Playing';
}
function tick(){
 cancelAnimationFrame(animation);
 if(caseNames[ds.value])return;
 if(stop!==null&&pendingTime===null&&video.readyState&&video.currentTime>=stop/30){
  const target=stop;
  seek(target);
  if(!takeover&&mode.value)openTakeover(target);
  return
 }
 draw();if(!video.paused)animation=requestAnimationFrame(tick)
}
video.onplay=()=>{if(!video.paused){tell({playing:true});tick()}};
video.onpause=draw;
video.onseeked=video.ontimeupdate=video.onended=tick;
video.onloadedmetadata=()=>{
 if(pendingTime!==null)setTime(pendingTime);
 tick();
};
function source(time=null,resume=false,keepStop=false){
 cancelAnimationFrame(animation);
 video.pause();
 if(!keepStop)stop=null;
 const stereo=cam.value==='stereo',wrist=cam.value==='wrist';
 const path=guide?'assets/lab/loc':stereo?'assets/platform/'+key+'-stereo':wrist?'assets/lab/'+key:key.endsWith('-policy')?'assets/platform/'+key+'-detail':'assets/pnp/'+key;
 count=guide?178:records[key]?.n||(key==='policy'?493:273);
 $('imageStage').classList.toggle('guide',guide);
 document.querySelector('.viewer h2').textContent=guide?'Placement guide':stereo?'Stereo feed':wrist||(!pegBranches[key]&&key!=='policy'&&key!=='replay')?'Camera views':'Head view and detail';
 $('right').textContent=guide||stereo?'Right camera':wrist?(pegBranches[key]?.side==='left'?'Left wrist':'Right wrist'):key==='policy'||key==='replay'||pegBranches[key]?'2× head crop':'Right wrist';
 document.querySelector('.stereo-strip span').textContent=guide||stereo?'Left camera':'Head camera';
 pendingTime=time;
 video.poster=path+'.webp';video.src=('assets/home-5/media/' + (path).slice(7) + '.mp4');video.load();
 if(resume)video.play().catch(()=>{});
 draw();
}
function setup(replayFrame){
 guide=false;
 const peg=ds.value==='task4',policy=takeover&&mode.value==='model',humanPeg=takeover&&peg&&!policy;
 const fromReplay=takeover&&Number.isInteger(replayFrame);
 // The failed grasp and the two corrections are separate recordings. Match
 // the event, then seek to the handoff in the destination's own time base.
 if(fromReplay&&peg)pegTrial=replayFrame<missFrame?'prevent36':'recover37';
 const keepWrist=pegBranches[key]&&cam.value==='wrist';
 key=policy?(peg?'policy':ds.value+'-policy'):humanPeg?pegTrial:peg?'replay':ds.value;
 $('pegTrials').hidden=!humanPeg;
 for(const b of $('pegTrials').children)b.setAttribute('aria-pressed',b.value===key);
 $('replayPreparation').textContent=humanPeg?'Human recordings':'Frame markers';
 cam.replaceChildren();
 if(!pegBranches[key]&&key!=='policy')cam.add(new Option(narrow.matches?'Head pair':'Left + right head cameras','stereo'));
 cam.add(new Option(pegBranches[key]||key==='replay'||key==='policy'?'Head + detail':'Head + wrist','detail'));
 if(pegBranches[key]||key==='policy'||key==='replay'){
  cam.add(new Option(pegBranches[key]?.side==='left'?'Head + left wrist':'Head + right wrist','wrist'));
  if((keepWrist&&pegBranches[key])||key==='policy')cam.value='wrist';
 }
 cam.disabled=cam.options.length===1;
 mode.querySelector('[value=model]').textContent=ds.value==='guaerji'?'Policy run':'Policy switch';
 if(takeover){
  $('switcher').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.value===mode.value));
  $('switcher').firstChild.textContent=mode.querySelector('[value=model]').textContent;
 }
 $('trajectoryResult').textContent='';
 $('loadEpisode').hidden=!peg||takeover;$('loadEpisode').textContent='Placement guide';
 $('presets').replaceChildren();
 source();
 let presets;
 if(key==='replay')presets=[[beforeFrame,'Before · 6.43 s'],[missFrame,'Miss · 8.03 s']];
 else if(key==='policy')presets=[[90,'Approach'],[170,'Grasp'],[295,'Socket'],[348,'Alignment'],[413,'Release']];
 else if(policy)presets=ds.value==='guaerji'?[[0,'Start'],[222,'Midpoint'],[400,'Result']]:[[180,'Policy · 6.00 s'],[0,'Human'],[count-30,'Result']];
 else presets=records[key].parts.filter(p=>['takeover','estimated'].includes(p[2]))
  .map(([a,,kind],i)=>[a,(kind==='estimated'?'Est. handoff':'Handoff '+(i+1))+' · '+(a/30).toFixed(2)+' s']);
 pauseAt.max=count-1;
 pauseAt.value=presets[0][0];
 if(fromReplay&&!peg&&!policy)pauseAt.value=Math.max(0,Math.min(count-1,replayFrame));
 if(key==='policy')pauseAt.value=presets[pegTrial==='recover37'?1:0][0];
 for(const [n,name] of presets){const b=document.createElement('button');b.textContent=presets.length>3?name.replace('Handoff ','#'):name;b.title=name;b.setAttribute('aria-label',name);b.dataset.frame=n;b.onclick=()=>{leaveGuide();pauseAt.value=n;markStop();seek(n)};$('presets').append(b)}
 markStop();
 if(fromReplay||humanPeg||(key==='policy'&&pegTrial==='recover37'))seek(limit());
 const note=$('note');
 if(key==='replay')note.textContent='Before the miss → proactive. At the miss → reactive. Human examples are separate trials.';
 else if(key==='policy')note.textContent='Both replay points lead to the same policy trial. Compare the approach and the successful grasp.';
 else if(policy)note.textContent=ds.value==='guaerji'?'Policy run · no human intervention.':'Human → pause → policy · control returns at 6.00 s.';
 else if(humanPeg){
  const timing={prevent36:'Before the miss',recover37:'At the miss',task4:'Training example'};
  note.textContent=timing[key]+' · separate trial. Estimated takeover at '+(presets[0][0]/30).toFixed(2)+' s.';
 }else note.textContent='Control log · '+presets.length+' human takeover'+(presets.length>1?'s':'')+' in this clip.';
 $('handoffState').textContent=takeover?'Choose a marker or enter a frame number.':'Choose a frame and what happens when replay reaches it.';
 if(takeover)$('next').textContent='Play from selected frame';
 $('transportTitle').textContent=takeover?'Takeover':'Replay controls';
 tell({shown:ds.value,recording:key});
}
function leaveGuide(){if(guide){guide=false;source();$('loadEpisode').textContent='Placement guide'}}
$('loadEpisode').onclick=()=>{
 if(guide){leaveGuide();return}
 guide=true;source(0,true);$('loadEpisode').textContent='Return to replay'
};
$('checkTrajectory').onclick=()=>{leaveGuide();$('trajectoryResult').textContent=Math.abs(video.duration-count/30)<.04?count+' frames · 30 fps · recording length verified.':'Wait for the recording to load, then try again.'};
$('playEpisode').onclick=()=>{
 leaveGuide();
 const n=limit();pauseAt.value=n;markStop();seek(0);
 if(n){stop=n;video.play().catch(()=>{})}
 else if(!takeover&&mode.value)openTakeover(0);
};
$('next').onclick=()=>{
 leaveGuide();
 const n=limit();pauseAt.value=n;markStop();seek(n);
 if(takeover)video.play().catch(()=>{});
 else openTakeover(n);
};
cam.onchange=()=>{if(guide){leaveGuide();return}source(position(),!video.paused,true)};
for(const b of $('pegTrials').children)b.onclick=()=>{
 if(pegTrial===b.value)return;
 pegTrial=b.value;
 setup();
};

mode.options[0].disabled=takeover;mode.value=takeover?'model':'';
mode.onchange=()=>{if(takeover)setup();else markStop()};
if(takeover){
 const group=document.createElement('div');group.id='switcher';
 for(const [value,label] of [['model','Policy switch'],['manual','Human takeover']]){
  const button=document.createElement('button');button.value=value;button.textContent=label;
  button.onclick=()=>{if(mode.value!==value){mode.value=value;setup()}};
  group.append(button)
 }
 document.querySelector('.context-bar').append(group);
 mode.closest('label').remove();
 pauseAt.closest('label').style.gridColumn='1/-1';
}
