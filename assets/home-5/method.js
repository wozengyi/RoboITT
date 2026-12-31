(() => {
const audit = {"retrieve": {"parts": [[0, 100, "model"], [100, 156, "paused"], [156, 1047, "takeover"], [1047, 1149, "paused"], [1149, 1711, "model"], [1711, 1735, "paused"]], "n": 1735, "offset": 1605, "keep": [[180, 609], [646, 1025]], "errors": [[609, 646]]}, "jimu": {"parts": [[0, 102, "model"], [102, 159, "paused"], [159, 391, "takeover"], [391, 451, "paused"], [451, 644, "model"], [644, 695, "paused"], [695, 823, "takeover"], [823, 874, "paused"], [874, 1070, "model"], [1070, 1104, "paused"], [1104, 1446, "takeover"], [1446, 1486, "paused"], [1486, 2060, "model"], [2060, 2101, "paused"], [2101, 2416, "takeover"], [2416, 2499, "paused"]], "n": 2499, "offset": 380, "keep": [[186, 391], [695, 710], [717, 823], [1104, 1445], [2101, 2416]], "errors": [[180, 186]]}, "guaerji": {"parts": [[0, 130, "model"], [130, 180, "paused"], [180, 651, "takeover"], [651, 669, "paused"]], "n": 669, "offset": 491, "keep": [[180, 647]], "errors": []}, "cidaiji": {"parts": [[0, 123, "model"], [123, 179, "paused"], [179, 954, "takeover"], [954, 970, "paused"]], "n": 970, "offset": 692, "keep": [[180, 247], [248, 253], [289, 410], [435, 764], [798, 953]], "errors": [[253, 289], [410, 435], [764, 798]]}, "task4": {"parts": [[0, 180, "estimate"], [180, 508, "estimated"]], "n": 508, "offset": 250, "keep": [[182, 245], [305, 472]], "errors": []}};
Object.assign(controlLog,audit);
const examples=[
 ['Peg insertion','replay',153,193,241,273,'Missed pickup','The peg remains on the board as the fingers close.','Compare the approach just before the gripper closes with the moment the miss becomes visible.','The peg must stay in the socket after release.'],
 ['Headphones','guaerji',113,180,488,669,'Headphones off the stand','The headphones rest beside the tilted stand instead of hanging from it.','The operator opens the gripper, centers it on the headband and lifts the headphones over the stand.','Both ear cups remain off the board after release.'],
 ['Building blocks','jimu',144,180,352,2499,'Missed block','The gripper nearly closes without catching the block.','After the miss, the gripper reopens and moves back to the base.','Once both grippers move away, check that the roof stays in place and the tree stands upright.'],
 ['Drawer retrieval','retrieve',522,609,851,1735,'Empty grasp','The fingers close beside the rack. The rack stays inside the drawer.','In the wrist view, watch the gripper reopen, approach from a new angle and lift the rack.','Check the head camera view at the end. The rack should be outside the cabinet and the drawer closed.'],
 ['Cassette player','cidaiji',208,253,514,970,'Cassette alignment','It is unclear whether the cassette is fully seated after the first attempt.','The gripper misses on its second attempt and realigns. Later, it tries pressing Play again.','Check that the cassette is fully seated and the door is closed. Watch the Play button as the gripper pulls away.']
];
const records=[["Peg insertion", "task4"], ["Headphones", "guaerji"], ["Building blocks", "jimu"], ["Drawer retrieval", "retrieve"], ["Cassette player", "cidaiji"]];
const names = {paused:'Paused',model:'Policy',takeover:'Human control',estimate:'Before handoff',estimated:'Human · estimated'};
function board(id,inputs,show) {
 const section = document.getElementById(id);
 const get = x => section.querySelector(x);
 const video = get('video'), tools = get('.tools'), rail = get('.meter div');
 let stop = null, animation, data, frameCount, custom;
 function display() {
   if(section.querySelector(".bench").classList.contains("is-sim"))return;
   const f = Math.min(frameCount-1,Math.floor(video.currentTime*30+.001));
   const segment = data?.parts.find(([a,b]) => f>=a && f<b);
   get('.meter i').style.left = 100*f/frameCount+'%';
   get('output').textContent = (f/30).toFixed(2)+' s  ·  '+(video.playbackRate===1?'1×':video.playbackRate===.25?'¼×':'½×');
   get('.readout span').textContent = segment ? names[segment[2]] : custom(f);
 }
 function loop(){
   cancelAnimationFrame(animation);
   if(section.querySelector(".bench").classList.contains("is-sim")){stop=null;return}
   if(stop!==null && video.currentTime*30>=stop){
     const target=stop; stop=null; video.pause(); video.currentTime=target/30;
   }
   display();
   if(!video.paused)animation=requestAnimationFrame(loop);
 }
 function seek(f){stop=null;video.pause();video.currentTime=f/30;display()}
 function play(a,b=null){
   stop=b;video.currentTime=a/30;
   video.play().catch(e=>{if(e.name!=='AbortError')get('output').textContent='Use the video controls to play.'});
 }
 function button(title,fn,host=tools){
   const b=document.createElement('button');b.textContent=title;b.onclick=fn;host.append(b);return b;
 }
 function link(title,href){
   const a=document.createElement('a');a.href=href;a.textContent=title;tools.append(a);
 }
 function load(key,left,right,n,describe=()=>'',parts=[]){
   video.pause();stop=null;data=id==='attribution'?null:controlLog[key];frameCount=data?.n||n;custom=describe;
   if(audit[key]) right="Right wrist";
   const path=(['repair','loc'].includes(key)?'assets/lab/':'assets/pnp/')+key;
   video.poster=path+'.webp';video.src=('assets/home-5/media/' + (id==='attribution'?'assets/pnp/faults/'+key:path).slice(7) + '.mp4');
   video.playbackRate=1;video.setAttribute('aria-label',id+' · '+left+' · '+right);
   get('.feed').firstElementChild.textContent=left;get('.feed').lastElementChild.textContent=right;
   rail.replaceChildren();
   for(const [a,b,kind] of data?.parts||parts){
     const seg=document.createElement('span');seg.className=kind;
     seg.style.left=100*a/frameCount+'%';seg.style.width=100*(b-a)/frameCount+'%';rail.append(seg);
   }
   tools.replaceChildren();display();
 }
 function notes(items){
   const box=get('.evidence');box.replaceChildren();
   for(const [heading,copy] of items){
     const h=document.createElement('strong'),p=document.createElement('p');
     h.textContent=heading;p.textContent=copy;box.append(h,p);
   }
 }
 video.addEventListener('pipeline-seek',()=>{stop=null});
 video.onplay=loop;
 video.onpause=video.onseeked=video.onloadedmetadata=video.onratechange=display;
 const buttons=inputs.map(([label],j)=>button(label,()=>{
   section.querySelector(".bench").classList.remove("is-sim");
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===j)));
   show({load,notes,play,seek,button,link,video},inputs[j],j);
 },get('.options')));
 buttons.forEach((b,i)=>{
   const key=inputs[i][1];
   b.dataset.task=key==='replay'?'task4':key;
 });
 buttons.find(b=>b.dataset.task==='task4').click();
}
board('attribution',examples,({load,notes,play,seek,video,button},[name,key,a,b,c,n,issue,cue,review,check],i)=>{
 const cues={
   cidaiji:[[253,289,'01 Seating'],[410,435,'02 Regrasp'],[764,798,'03 Play button']],
   retrieve:[[609,646,'Empty grasp']],jimu:[[180,186,'Missed block']],
   guaerji:[[127,257,'Off the stand']],replay:[[241,269,'Missed pickup']]
 }[key];
 load(key,name+' · Head','2× crop',n,f=>cues.find(([l,r])=>l<=f && f<r)?.[2] || (f<cues[0][0]?'Approach':f<cues.at(-1)[1]?'Review contact':'Inspect result'),
 [[a,cues[0][0],'model'],...cues.map(([l,r])=>[l,r,'fault'])]);
 button('Watch interaction',()=>play(a,Math.min(c+30,n-1)));
 button('Check outcome',()=>play(Math.max(0,n-135)));
 const speed=button('½ speed',()=>{video.playbackRate=video.playbackRate===1 ? .5 : 1;speed.textContent=video.playbackRate===1?'½ speed':'Normal speed'});
 notes([[issue,cue],['Review',review],['Acceptance check',check]]);
});
board('cleaning',records,({load,notes,play,seek,button,video},[name,key])=>{
 const d=audit[key], total=d.keep.reduce((s,[a,b])=>s+b-a,0);
 const descriptions={
   retrieve:'The gripper closes beside the rack. The agent removes these 37 frames and keeps the next grasp as a separate segment.',
   cidaiji:'The agent removes three attempts with uncertain outcomes and keeps the subsequent corrections as separate segments.',
   jimu:'The agent removes six frames in which the gripper closes on empty space. It keeps the withdrawal and repositioning as separate segments.',
   guaerji:'The agent keeps the grasp, alignment, release and withdrawal together. It excludes the final four frames of human control.',
   task4:'The agent keeps two separate corrections. The controller log provides an estimate of when the operator took over.'
 };
 const reasons={retrieve:['Empty grasp'],cidaiji:['Placement','Regrasp','Play button'],jimu:['Empty grasp']};
 load(key,name+' · Head','Right wrist',d.n);
 const tools=video.closest('.monitor').querySelector('.tools');
 const rail=video.closest('.monitor').querySelector('.meter');
 rail.nextElementSibling.closest('.monitor').querySelector('.auditline')?.remove();
 const view=document.createElement('div');view.className='auditline';
 view.innerHTML='<div class="auditbar"></div><div class="readout"><span>Training index</span><span>Green · retained &nbsp; Orange · error</span></div>';
 rail.nextElementSibling.after(view);
 const bar=view.firstElementChild;
 function mark(a,b,keep){
   const el=document.createElement('span');el.className=keep?'retain':'discard';
   el.style.left=100*a/d.n+'%';el.style.width=100*(b-a)/d.n+'%';bar.append(el);
 }
 const selected=document.createElement('output');selected.className='auditstatus';
 const choose=(a,b,action)=>{
   selected.textContent=action+' · source frames '+(a+d.offset)+'–'+(b-1+d.offset)+' · '+(b-a)+' frames';
   video.playbackRate=b-a<35?.25:1;
   play(a,b-1);
 };
 button('Raw clip',()=>{video.playbackRate=1;selected.textContent='Full excerpt · '+d.n+' frames';play(0)});
 d.errors.forEach(([a,b],i)=>{mark(a,b,false);button('Cut · '+reasons[key][i],()=>choose(a,b,'Excluded')).className='removed'});
 d.keep.forEach(([a,b],i)=>{mark(a,b,true);button('Keep '+(i+1)+' · '+(b-a)+'f',()=>choose(a,b,'Retained')).className='retained'});
 tools.append(selected);selected.textContent='Select an interval to replay its source frames.';
 notes([['Retained · '+total+' / '+d.n+' frames',d.keep.length===1?'This clip contributes one training segment.':'This clip contributes '+d.keep.length+' training segments.'],['Review decision',descriptions[key]],['Read the tracks','The upper track shows who controls the robot. The lower track marks segments kept for training. Gray areas are excluded.']]);
});
})();
