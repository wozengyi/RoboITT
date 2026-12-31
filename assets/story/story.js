(() => {
  'use strict';
  const $=(selector,scope=document)=>scope.querySelector(selector);
  const all=(selector,scope=document)=>Array.from(scope.querySelectorAll(selector));
  const media='assets/home-5/media/', file='assets/story/';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
  const go=top=>scrollTo({top:Math.round(top),behavior:reduced.matches?'instant':'smooth'});
  const pressed=(elements,chosen)=>elements.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
  const icon=(button,isPaused,which)=>{
    $('use',button).setAttribute('href',isPaused?'#play':'#pause');
    button.title=(isPaused?'Play ':'Pause ')+which;
    button.setAttribute('aria-label',button.title);
  };
  const openDialog=el=>{
    if(el.open)return;
    pauseTrace();pauseGuide();all('main video').forEach(v=>v.pause());
    el.showModal();
  };
  for(const dlg of all('#sim-modal,#lab-modal,#map-modal')){
    $('.close',dlg).onclick=()=>dlg.close();
    dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
  }

  // The PnP mat is green. In particular, the two left wrist recordings
  // render the same squares as cyan. Correct only this color range on display.
  // RGB neutrals and warm objects bypass the chroma key. The color projection
  // targets the head camera's measured green while preserving the grid detail.
  function matchMat(doc){
    if(!doc || !doc.body || doc.getElementById('mat-green'))return;
    const root=doc.createElementNS('http://www.w3.org/2000/svg','svg');
    root.setAttribute('aria-hidden','true');
    root.setAttribute('width','0');root.setAttribute('height','0');
    root.style.cssText='position:absolute;overflow:hidden;pointer-events:none';
    root.innerHTML='<defs><filter id="mat-green" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%">'
      +'<feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -18 18 0 0 -0.63" result="green"/>'
      +'<feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -12 -6 18 0 0.22" result="cyan"/>'
      +'<feComposite in="green" in2="cyan" operator="in" result="mat"/>'
      +'<feColorMatrix in="SourceGraphic" values=".7032 -.1484 .4452 0 0  .0566 1.0283 -.0849 0 0  .4866 .2433 .2701 0 0  0 0 0 1 0" result="balanced"/>'
      +'<feComposite in="balanced" in2="mat" operator="in" result="keyed"/>'
      +'<feComposite in="keyed" in2="SourceGraphic" operator="over"/></filter></defs>';
    doc.body.append(root);
    const css=doc.createElement('style');
    css.textContent=['.method:not(.virtual-task) #trace-video','video[src*="/media/lab/"]','video[src*="/media/pnp/"]','video[src*="/media/platform/"][src$="-detail.mp4"]','video[src*="/media/platform/"][src$="-stereo.mp4"]'].join(',')+'{filter:url("#mat-green")!important;}';
    doc.head.append(css);
  }
  matchMat(document);


  // The five task choices are also the five allowed sources in the walkthrough.
  // All indices below are relative to each of the synchronized 30 fps clips.
  // Only the displayed source frame is offset. Review points are visual cues,
  // never used to infer the training mask or to change the recorded handoff.
  const trials=window.realTrials;
  const directory={peg:'recover37',guaerji:'guaerji',jimu:'jimu',retrieve:'retrieve',cidaiji:'cidaiji'};
  const scenes={
    recover37:{
      intro:15, points:[114,180,301,402,485,552,600],
      titles:['Empty grasp','Regrasp and insert'],
      marks:[{at:114,box:[.735,.50,.114,.295],reason:'Empty grasp',note:'The fingers lift. The peg stays on the mat.'}],
      cues:['The fingers lift. The peg stays on the mat.','The operator takes over after the empty grasp.','Reopen the fingers above the peg.','Center the peg between the fingers.','Carry the peg over the socket.','Seat the peg and release it.']
    },
    guaerji:{
      intro:37,points:[130,180,264,349,446,542,625],
      titles:['Failed lift','Lift the headband'],
      marks:[{at:130,box:[.342,.29,.145,.419],reason:'Failed lift',note:'The gripper rises. The ear cups stay on the mat.'}],
      cues:['The gripper rises. The ear cups stay on the mat.','The operator takes control by the headband.','Open the fingers and line up the band.','Close around the headband.','Lift both ear cups clear of the mat.','Lower the band onto the stand.']
    },
    jimu:{
      intro:84,points:[180,159,197,321,1433,2355,2415],
      titles:['Unstable grip','Rebuild the stack'],
      marks:[{at:180,box:[.767,.803,.127,.335],reason:'Unstable grip',note:'The block slips out as the fingers close.'}],
      cues:['The block slips out as the fingers close.','Rewind to the first of four handoffs.','Reopen the gripper and withdraw.','Return to the base block.','Align the roof on the house.','Stand the tree beside the house.']
    },
    retrieve:{
      intro:523,points:[620,156,372,713,928,1023,1623],
      titles:['Off-center grasp','Lift the rack'],
      marks:[{at:620,box:[.742,.742,.137,.40],reason:'Off-center grasp',note:'The fingers close beside the rack. It stays put.'}],
      cues:['The fingers close beside the rack. It stays put.','Rewind to the handoff before the drawer opens.','Pull the drawer open.','Approach the rack from a new angle.','Lift the rack clear of the drawer.','Release the rack on the mat.']
    },
    cidaiji:{
      intro:206,points:[256,179,309,514,710,886,948],
      titles:['Slot misalignment','Reseat and press'],
      marks:[
        {at:256,box:[.767,.624,.116,.458],reason:'Slot misalignment',note:'The cassette needs realignment in the slot.'},
        {at:419,box:[.766,.598,.144,.433],reason:'Unstable grip',note:'The grip fails to secure the cassette.'},
        {at:782,box:[.774,.65,.094,.36],reason:'Play not confirmed',note:'The first press is inconclusive. A second follows.'}
      ],
      cues:['The cassette needs realignment in the slot.','Rewind to the handoff above the slot.','Reposition the fingers around the cassette.','Guide the cassette back into the slot.','Move to the Play button.','Press Play again.']
    }
  };
  const stages=[0,1,1,2,2,2,3],firstBeat=[0,1,3,6];
  const method=$('#method'),pin=$('.pin'),stage=$('.stage'),chapters=all('[data-stage]');
  const picker=$('#trial-picker'),arm=$('#arm'),signal=$('#signal'),interval=$('#interval');
  const clip=$('#trace-video'),seek=$('#trace-seek'),wave=$('#wave'),toggle=$('#trace-toggle');
  const next=$('.next-step'),marker=$('#focus-region'),pathCanvas=$('#path-canvas');
  const rate=$('#trace-rate'),inspect=$('#inspect-stage'),track=$('.trace-track'),ruler=$('#axis-times');
  const graph=wave.getContext('2d'),space=pathCanvas.getContext('2d');
  const labels=all('.read-channel'),dots=all('.head-cursor i'),head=$('.head-cursor'),hover=$('.hover-guide');
  const num=n=>n.toLocaleString('en-US');
  const stamp=n=>time(n/fps())+'.'+String(Math.floor((n%fps())*100/fps())).padStart(2,'0');
  const sum=ranges=>ranges.reduce((s,[a,b])=>s+b-a,0);
  const contains=(ranges,n)=>ranges.find(([a,b])=>a<=n && n<b);
  const partNames={model:'Policy',paused:'Paused',takeover:'Human',estimate:'Approach',estimated:'Human · est.'};
  const formatRange=([a,b])=>'F'+(record.offset+a)+'–'+(record.offset+b-1);
  const accents=['#376a88','#bc632e','#28745e'];
  const groups={motion:['gap','z','speed'],position:['x','y','z'],velocity:['vx','vy','vz']};
  const channelNames={gap:'Gripper',z:'Height',speed:'Speed',x:'X',y:'Y',vx:'X speed',vy:'Y speed',vz:'Z speed'};
  const unit=k=>k==='gap'&&record?.task?'%':k==='speed'||k[0]==='v'?'mm/s':'mm';
  let inSimulation=false;
  let active='',record,scene,frame=0,beat=0,step=0,view='3d',zoom=1,first=0,last=1;
  let inView=false,inspecting=false,viewRanges=[],sample={},bands=[],audit=[],pathBounds=[];
  let selectedMarker=-1,rotation=-.78,tilt=.50;
  let graphWidth=0,graphHeight=0,pathWidth=0,pathHeight=0,settled=true;
  // Each sim selection identifies one source, a handoff and two continuations.
  // Camera clips use native 15 Hz simulation steps or 30 Hz hardware frames.
  const sources=window.replayLibrary,simIndex=window.robotsInSim;
  const allTasks={peg:'Peg insertion',guaerji:'Headphones',jimu:'Building blocks',retrieve:'Drawer retrieval',cidaiji:'Cassette player'};
  const shortNames={handover_mic:'Mic handover',place_bread_skillet:'Bread in pan',rotate_qrcode:'QR rotation'};
  const taskName=k=>allTasks[k]||shortNames[k]||simIndex[k]?.name;
  const timeline=[0,7,7,1,2,3,4,5,6];
  const routePosition=n=>(timeline.indexOf(n)+(n===7?.90:.45))/timeline.length;
  const nextPoint=n=>n===0?7:n===7?1:n+1;
  const isVirtual=()=>Object.hasOwn(simIndex,taskKey);
  const currentKey=(n)=>isVirtual()?taskKey+'-'+trackSide:
    taskKey!=='peg'?directory[taskKey]:[0,7,1].includes(n)?'source46':trackSide?'recover37':'prevent36';
  const errorMap={
    stack_blocks_three:[
      ['Unstable stack','The green block slides off the red block.',.55,.65,.24,.31],
      ['Stack collapse','The green block tips as the fingers open.',.52,.66,.27,.33]],
    place_bread_basket:[
      ['Bread slips','The roll stays outside the basket.',.90,.68,.18,.32],
      ['Unstable grip','Watch the bread move as the gripper closes.',.26,.55,.21,.37]],
    handover_mic:[
      ['Lost handoff','The receiving gripper lets the microphone fall.',.56,.32,.25,.40],
      ['Handoff timing','Check the gap between the microphone and the receiving hand.',.52,.33,.28,.39]],
    hanging_mug:[
      ['Hook contact','Check the handle against the hook before release.',.69,.38,.31,.43],
      ['Handle slips','The mug slips away from the hook.',.68,.25,.26,.44]],
    stack_bowls_two:[
      ['Bowl slips','The bowl tips out of the closed gripper.',.46,.50,.25,.36],
      ['Off-center bowl','The upper bowl lands beside the lower one.',.90,.60,.19,.40]],
    click_bell:[
      ['Bell contact','Check the fingertip against the bell button.',.67,.74,.20,.28],
      ['Bell contact','The press does not trigger the bell.',.69,.71,.21,.32]],
    stamp_seal:[
      ['Stamp contact','Check the stamp as the gripper lifts.',.36,.45,.20,.30],
      ['Stamp position','Check the stamp against the marked square.',.66,.53,.20,.32]],
    place_bread_skillet:[
      ['Bread slips','The bread slips free before reaching the skillet.',.86,.59,.27,.36],
      ['Lost grip','The bread moves out from between the fingers.',.13,.81,.23,.33]],
    place_phone_stand:[
      ['Phone grip','The gripper closes at the edge of the phone.',.81,.77,.32,.36],
      ['Phone alignment','Check the phone angle during pickup.',.91,.78,.17,.4]],
    rotate_qrcode:[
      ['Sign tilts','The sign turns away from its target pose.',.23,.52,.34,.43],
      ['Sign rotation','Check the sign orientation at the end of the turn.',.86,.55,.26,.45]],
    scan_object:[
      ['Failed lift','The fingers close but the object stays on the table.',.37,.73,.26,.36],
      ['Scan angle','Check the face of the object against the scanner.',.79,.44,.28,.42]],
    turn_switch:[
      ['Switch contact','Check the gripper contact as the arm presses forward.',.46,.37,.28,.36],
      ['Switch contact','Check the wrist angle at the switch.',.55,.33,.27,.36]]
  };
  const pegRaw=sources.source46;
  for(const [id,r] of Object.entries(sources)){
    const virt=!!r.task;
    const [title,note,x,y,w,h]=virt?errorMap[r.task][r.which]:
      ['Empty grasp','The fingers close beside the peg.',.49,.48,.31,.43];
    const uncertain=virt&&['candidate','medium'].includes(r.confidence);
    const mark={at:r.error,box:[x/2+(virt?0:.5),y,w/2,h],reason:title,note};
    Object.assign(r,{offset:0,keep:[],cut:[],parts:[[0,r.n,'model']],estimated:false,origin:true,
      endpoint:r.take,poster:file+'replays/'+id+'.jpg',sourceURL:virt?file+'replays/'+id+'.mp4':media+'lab/replay.mp4'});
    trials[id]=r;
    scenes[id]={intro:Math.max(0,r.error-(virt?27:53)),points:[r.error,r.take,r.take,r.take,r.take,r.take,r.take],marks:[mark],
      titles:[title,virt?'Policy / planner':'Regrasp and insert'],uncertain,
      cues:[note,'Replay stops at the selected step.','Start from the recorded state.','','','']};
  }
  scenes.prevent36={intro:35,points:[90,180,215,252,392,465,548],marks:[],
    titles:['Empty grasp','Guide the peg'],
    cues:['Check the approach.','Take over before the grasp.','Adjust the approach.',
      'Center the peg.','Carry the peg to the socket.','Lower it into the opening.']};
  scenes.recover37.cues[3]='Regrasp the peg.';
  scenes.recover37.cues[2]='Reopen the gripper.';
  let taskKey='peg',trackSide=1,moment=0,readyForRouting=false;
  const agentPoint=n=>n===7?0:stages[n];
  const fps=()=>record?.fps||30;
  const sourceURL=()=>record.sourceURL||media+record.src+'.mp4';
  const unitName=()=>record?.task?'Step':'Frame';
  const idxLabel=(id,n)=> (id.task?'Step ':'F')+n;
  const modeName=()=>trackSide?'Reactive':'Proactive';
  function updatePeg(){
    const target=trackSide?241:193;
    pegRaw.take=target;pegRaw.endpoint=target;scenes.source46.points[1]=target;
    scenes.source46.cues[1]=trackSide?'Stop as the fingers close beside the peg.':'Stop 1.6 s before the failed grasp.';
  }
  function taskRoute(k,side,n=moment){
    if(!Object.hasOwn(allTasks,k)&&!Object.hasOwn(simIndex,k))return;
    taskKey=k;trackSide=side===0?0:1;updatePeg();
    if(isVirtual())momentSide.set(k,trackSide);
    else if(k==='peg')momentSide.set('peg',trackSide);
    setBeat(n,{repeat:true,immediate:true});
  }
  const momentSide=new Map();
  const defaultTrack=k=>momentSide.has(k)?momentSide.get(k):Object.hasOwn(simIndex,k)?defaultSide(k):1;
  function nextRoute(){
    if(moment===6){go($('#iterations').offsetTop);return;}
    goBeat(isVirtual()&&moment===1?3:isVirtual()&&moment===3?6:nextPoint(moment));
  }
  function markProgress(n){
    const simMode=isVirtual(),agent=agentPoint(n),atGuide=n===7,peg=taskKey==='peg';
    const src=simMode?trials[currentKey(n)]:peg?pegRaw:record;
    const basis=simMode?scenes[currentKey(n)]:peg?scenes.source46:scene;
    const target=simMode||peg?src.take:src.offset+basis.points[1];
    const dest=peg?trials[trackSide?'recover37':'prevent36']:record;
    const repair=simMode?'Policy + planner':peg?scenes[trackSide?'recover37':'prevent36'].titles[1]:scene.titles[1];
    const labels=[basis.titles[0],simMode||peg?modeName():idxLabel(src,target),repair,simMode?'Action mask':num(sum(dest.keep))+' frames kept'];
    if(!simMode&&!peg&&selectedMarker>0)labels[0]=scene.marks[selectedMarker].reason;
    $('#agent-id').textContent=atGuide?'Replay':inspecting?'Inspect':'Agent 0'+(agent+1);
    $('#trial-name').textContent=taskName(taskKey);picker.value=taskKey;
    chapters.forEach((button,i)=>{
      if(!atGuide&&agent===i)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
      $('small',button).textContent=labels[i];
      button.classList.toggle('complete',i<agent||atGuide&&i===0);
    });
    const rp=$('#replay-step');
    if(atGuide)rp.setAttribute('aria-current','step');else rp.removeAttribute('aria-current');
    $('small',rp).textContent=simMode?'Reset scene':peg?'Align objects':'Align scene';
    const progress=atGuide?.373:[.222,.574,.753,1][agent];
    $('.steps').style.setProperty('--progress',progress);
    method.dataset.agent=atGuide?'replay':String(agent);
    method.dataset.moment=String(n);
    method.dataset.task=taskKey;
    method.dataset.record=active;
    method.dataset.branch=modeName().toLowerCase();
    method.classList.toggle('virtual-task',simMode);
    method.classList.toggle('source-run',!!record.origin);
    $('#trace-track-label').textContent=modeName();
    $('#trace-role').value=String(trackSide);
    $('#branch-in-trace').title=simMode?'Change timing and source recording':'Change takeover timing';
    $('#guide-branch').title=$('#branch-in-trace').title;
    $('#branch-in-trace').hidden=!(simMode||peg);
    $('#guide-branch').hidden=!(simMode||peg);
    all('[data-track]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.track)===trackSide)));
    $('.trace-kicker').title=atGuide?'Reproduce the selected state':agent===1?'Takeover selection':'';
    const strip=$('#trace-stops');
    const keys=simMode?[0,7,1,3,6]:[0,7,1,2,3,4,5,6];
    if(strip.dataset.kind!==String(simMode)||strip.children.length!==keys.length){
      strip.dataset.kind=String(simMode);strip.replaceChildren();
      keys.forEach(j=>{
        const b=document.createElement('button');b.type='button';b.dataset.point=j;
        b.onclick=()=>goBeat(j,{repeat:true});strip.append(b);
      });
    }
    const captions=['Locate the error','Take over','Begin correction','Repair','Continue repair','Finish the task','Inspect training actions','Replay to the handoff'];
    all('button',strip).forEach((b,i)=>{
      const m=keys[i];
      b.title=captions[m];b.setAttribute('aria-label',b.title);
      b.classList.toggle('past',timeline.indexOf(m)<timeline.indexOf(n));
      if(n===m)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
    });
    $('span',next).textContent=n===6?'Results':n===0?'Replay':'Next';
    next.setAttribute('aria-label',n===6?'Show training results':n===0?'Replay the recorded actions':'Next recorded moment');
    $('#sim-next-label').textContent=n===6?'Results':'Cleaning';
  }

  function complement(ranges,n){
    let cursor=0;const rest=[];
    for(const [a,b] of ranges){if(a>cursor)rest.push([cursor,a]);cursor=b;}
    if(cursor<n)rest.push([cursor,n]);
    return rest;
  }
  function quantity(key,row){
    const n=sample[key][row];
    return (unit(key)==='mm'?n.toFixed(1):String(Math.round(n)))+' '+unit(key);
  }
  function collectData(){
    const n=record.n,hand=arm.value;
    const values=k=>Float64Array.from(record.raw[k+'_'+hand],v=>v*(record.task&&k==='gripper'?100:1000));
    const x=values('Tx'),y=values('Ty'),z=values('Tz'),gap=values('gripper');
    // Estimate velocity over a centered 4-frame window, shortening at endpoints.
    function change(data){
      return Float64Array.from(data,(_,i)=>{
        const a=Math.max(i-2,0),b=Math.min(i+2,n-1);
        return (data[b]-data[a])*fps()/(b-a);
      });
    }
    const vx=change(x),vy=change(y),vz=change(z);
    const speed=Float64Array.from(x,(_,i)=>Math.hypot(vx[i],vy[i],vz[i]));
    sample={x,y,z,gap,vx,vy,vz,speed};
    pathBounds=[x,y,z].map(data=>[Math.min(...data),Math.max(...data)]);
    $('#path-name').textContent=(hand==='left'?'Left':'Right')+' arm';
    channelSetup();
  }
  function channelSetup(){
    const hand=arm.value;
    bands=groups[signal.value].map((key,i)=>{
      const data=sample[key],min=Math.min(...data),max=Math.max(...data);
      const low=key==='speed'||key==='gap'?Math.min(0,min):key[0]==='v'?Math.min(0,min):min;
      const high=key[0]==='v'?Math.max(0,max):max;
      const span=Math.max(key==='gap'?20:key[0]==='v'?50:8,high-low);
      const base=low-(span-high+low)/2;
      const label=labels[i];
      $('span',label).textContent=key==='z' && signal.value==='position'?'Z':channelNames[key];
      label.style.setProperty('--stroke',accents[i]);
      dots[i].style.background=accents[i];
      label.title=unit(key)==='mm/s'?'Derived from the recorded positions over four frames':hand+' arm · Recorded '+channelNames[key].toLowerCase()+' in '+unit(key);
      return {key,data,base,span,color:accents[i]};
    });
  }
  function configureSegments(){
    const keep=record.keep,cut=record.cut,excluded=complement(keep,record.n);
    const other=complement([...keep,...cut].sort((a,b)=>a[0]-b[0]),record.n);
    const human=record.parts.filter(p=>['takeover','estimated'].includes(p[2])).map(x=>x.slice(0,2));
    // Subdivide only the operator-controlled frames. The review annotations and
    // the training index are separate sources, including when no cut is marked.
    const trim=human.flatMap(([l,r])=>other.map(([a,b])=>[Math.max(a,l),Math.min(b,r)]).filter(([a,b])=>a<b));
    const outside=complement(human,record.n);
    audit={keep,cut,excluded,other,human,trim,outside};
    viewRanges={all:[[0,record.n]],kept:keep,excluded,cut,human,other,trim,outside};
    interval.replaceChildren();
    function add(title,key,parts,parent=interval){
      if(!parts.length)return;
      viewRanges[key]=parts;
      const o=new Option(title,key);parent.append(o);
    }
    // The selector describes the recording in words. Raw frame numbers and
    // counts stay on the time ruler and in the cleaning inspector.
    add('Full recording','all',viewRanges.all);
    if(human.length||keep.length||cut.length){
      add(record.estimated?'Estimated takeover':'Human takeover','human',human);
      add('Kept for training','kept',keep);
      add('Excluded frames','excluded',excluded);
      add('Flagged errors','cut',cut);
      add('Trimmed frames','trim',trim);
      add('Outside takeover','outside',outside);
      const labels={
        recover37:{
          Kept:['Pull back','Adjust position','Regrasp and insert'],
          Trimmed:['Takeover start','Before adjustment','Before regrasp']
        },
        task4:{
          Kept:['Before adjustment','After adjustment'],
          Trimmed:['Takeover start','Adjustment','Takeover end']
        },
        guaerji:{Outside:['Before takeover','After takeover']},
        retrieve:{
          Kept:['Open drawer','Lift and release'],
          Trimmed:['Takeover start','Takeover end'],
          Outside:['Before takeover','After takeover']
        },
        jimu:{
          Kept:['Return to block','Release block','Align blocks','Position roof','Place tree'],
          Handoff:['Block recovery','Block placement','Roof placement','Tree placement'],
          Trimmed:['Before regrasp','Adjust block','Roof in place'],
          Outside:['Initial approach','Between blocks','Before roof','Before tree','Final pause']
        },
        cidaiji:{
          Kept:['Approach slot','Align cassette','Adjust grip','Insert cassette','Press Play'],
          Flagged:['Misalignment','Unstable grip','Press unverified'],
          Trimmed:['Takeover start','Before alignment','Takeover end'],
          Outside:['Before takeover','After takeover']
        }
      }[active]||{};
      // A complete handoff can coincide with a retained action. Offer the
      // action just once, even if two different annotations identify it.
      const listed=new Set(Array.from(interval.options,o=>JSON.stringify(viewRanges[o.value])));
      for(const [name,parts,heading] of [
        ['Kept',keep,'Kept actions'],['Flagged',cut,'Detected errors'],
        ['Handoff',human,'Human takeovers'],['Trimmed',trim,'Trimmed segments'],
        ['Outside',outside,'Outside actions']
      ]){
        // A single range already has an equivalent option above.
        if(parts.length<2)continue;
        const names=labels[name];
        if(!names||names.length!==parts.length)continue;
        const group=document.createElement('optgroup');group.label=heading;
        parts.forEach((range,i)=>{
          const code=JSON.stringify([range]);
          if(listed.has(code))return;
          add(names[i],name+i,[range],group);
          listed.add(code);
        });
        if(group.childElementCount){
          if(name==='Handoff'&&group.childElementCount<parts.length)group.label='Other takeovers';
          interval.append(group);
        }
      }
    }
    interval.disabled=interval.options.length<2;
    for(const b of all('[data-view-range]')){
      const k=b.dataset.viewRange,c=sum(viewRanges[k]);
      b.hidden=!c;
      if(b.previousElementSibling?.tagName==='I')b.previousElementSibling.hidden=!c;
      $('output',b).textContent=(k==='human'&&record.estimated?'≈':'')+num(c);
      const names={all:'source frames',human:(record.estimated?'estimated ':'')+'operator frames',cut:'frames flagged during review',trim:'other operator frames outside the training index',kept:'frames retained for training'};
      b.title='Replay '+num(c)+' '+names[k];
      b.setAttribute('aria-label',b.title);
    }
    $('#clean-flow').title=num(record.n)+' source frames, '+num(sum(outside))+' outside human control, '+num(sum(cut))+' flagged, '+num(sum(trim))+' otherwise trimmed, '+num(sum(keep))+' retained for training';
  }
  // Adapt the original workbench labels in the embedded view only. Selectors,
  // control logs, PDFs and the separate research page stay untouched.
  function labelEvents(doc){
    const root=doc?.body;
    if(!root||root.dataset.descriptiveLabels)return;
    root.dataset.descriptiveLabels='true';
    const refine=s=>s
      .replace(/(?:\s*[·|/]\s*)?\b(?:Trial|Episode|Scene seed|Seed)\s*[#.:]?\s*\d+\b(?:\s*[·|/]\s*(?=(?:Trial|Episode|Scene seed|Seed|Step|Frame)\b))?/gi,' ')
      .replace(/\bSmooth(?: execution)?\b/g,'Proactive').replace(/select Before or Miss to see how the timing changes the correction/gi,'compare the approach with the empty grasp to choose where to intervene')
      .replace(/the moment the miss becomes visible/gi,'the first sign of a failed pickup')
      .replace(/After the miss, the gripper reopens/gi,'After the block slips free, the gripper reopens')
      .replace(/The gripper missed the peg/gi,'The peg stayed on the mat').replace(/Inspect miss/gi,'Inspect grasp').replace(/a missed grasp/gi,'a grasp error').replace(/the missed grasp/gi,'the failed pickup')
      .replace(/missed pickup/gi,'Peg left behind').replace(/missed block/gi,'Unstable grip')
      .replace(/misses the block/gi,'closes without securing the block')
      .replace(/misses on its second attempt/gi,'loses its grip on the second attempt')
      .replace(/Before the miss/g,'Before contact').replace(/At the miss/g,'At grasp failure')
      .replace(/the miss\b/g,'the grasp error').replace(/\bBefore miss\b/g,'Before contact')
      .replace(/\bMiss\b/g,'Grasp error').replace(/\bmissed grasp\b/gi,'failed grasp')
      .replace(/\bmiss\b/g,'grasp error');
    function revise(n){
      if(n.nodeType===3){
        if(n.parentElement?.closest('script,style,code,pre'))return;
        const value=refine(n.nodeValue);
        if(value!==n.nodeValue)n.nodeValue=value;
      }else if(n.nodeType===1){
        if(n.matches('script,style,code,pre'))return;
        for(const k of ['aria-label','title','alt','data-note'])if(n.hasAttribute(k)){
          const old=n.getAttribute(k),value=refine(old);
          if(value!==old)n.setAttribute(k,value);
        }
        n.childNodes.forEach(revise);
      }
    }
    revise(root);
    new MutationObserver(changes=>{
      for(const c of changes){
        if(c.type==='childList')c.addedNodes.forEach(revise);
        else if(c.type==='characterData')revise(c.target);
      }
    }).observe(root,{subtree:true,childList:true,characterData:true});
  }


  // Every mark, curve and video frame uses the same integer index.
  function resizeCanvas(c,ctx){
    const width=c.clientWidth,height=c.clientHeight;
    if(width<2||height<2)return [0,0];
    const ratio=Math.min(devicePixelRatio||1,2.3);
    const w=Math.round(width*ratio),h=Math.round(height*ratio);
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
    ctx.setTransform(w/width,0,0,h/height,0,0);
    return [width,height];
  }
  const portion=i=>(i-first)/(last-first),percent=i=>portion(i)*100+'%';
  let ticks=[];
  const onScale=i=>i>=first&&i<=last;
  function timeWindow(center){
    const span=Math.min(record.n-1,Math.max(23,Math.round((record.n-1)/zoom)));
    first=clamp(center-Math.round(span/2),0,record.n-span-1);last=first+span;
    const parts=graphWidth<420?4:graphWidth<820?6:10;
    const scale=[1/fps(),2/fps(),.1,.2,.25,.5,1,2,2.5,5,10,15,20,30].find(j=>j*fps()>=span/parts)||30;
    ticks=[];
    for(let i=Math.ceil(first/(scale*fps()))*scale*fps();i<=last+.01;i+=scale*fps())ticks.push(Math.round(i));
  }
  function renderBars(){
    const bar=(id,ranges,training)=>{
      const panel=$(id);panel.replaceChildren();
      for(const [a,b,type] of ranges){
        if(a>last||b<=first)continue;
        const node=document.createElement('i');
        const left=clamp(portion(a),0,1),right=clamp(portion(b),0,1);
        node.className=type;
        node.style.left=100*left+'%';node.style.width=(right-left)*100+'%';
        node.title=(training?type:partNames[type])+' · '+formatRange([a,b]);
        panel.append(node);
      }
    };
    bar('#control-band',record.parts,false);
    bar('#frame-mask',[...record.keep.map(([a,b])=>[a,b,'kept']),...record.cut.map(([a,b])=>[a,b,'cut']),...audit.trim.map(([a,b])=>[a,b,'trimmed'])],true);
    ruler.replaceChildren();
    const timeLabel=(i,x)=>{
      const el=document.createElement('span');el.style.left=x*100+'%';
      const seconds=i/fps();
      el.textContent=(seconds%1===0?String(seconds):seconds.toFixed(zoom>2?2:1))+'s';
      if(x<.01)el.style.transform='none';
      if(x>.99)el.style.transform='translateX(-100%)';
      ruler.append(el);
    };
    timeLabel(first,0);
    const space=graphWidth<500?48:58;
    for(const tick of ticks)if(Math.min(portion(tick),1-portion(tick))*graphWidth>space)timeLabel(tick,portion(tick));
    timeLabel(last,1);
    const pins=$('.event-pins');pins.replaceChildren();
    function pinAt(n,kind,label,index){
      if(!onScale(n))return;
      const btn=document.createElement('button');
      btn.type='button';btn.dataset.pin=kind;btn.dataset.at=n;
      btn.style.left=percent(n);
      btn.title=label+' · '+unitName()+' '+(n+record.offset);
      btn.setAttribute('aria-label',btn.title);
      btn.onclick=()=>selectMark(n,kind,index);
      pins.append(btn);
    }
    scene.marks.forEach((m,i)=>pinAt(m.at,'error',m.reason,i));
    const n=scene.points[1];
    pinAt(n,'handoff',record.origin?'Selected stop':record.estimated?'Estimated handoff':'Recorded handoff',0);
    const inputMin=first,inputMax=last;
    seek.min=inputMin;seek.max=inputMax;seek.value=frame;
    $('#scale-reset').textContent=zoom===1?'Fit':zoom+'×';
    $('#zoom-out').disabled=zoom===1;$('#zoom-in').disabled=zoom>=8;
    $('#trace-unit').textContent=zoom>1?zoom+'× zoom':fps()+' fps';
  }
  function curveY(ch,i){
    const b=bands[ch],row=graphHeight/3;
    return (ch+1)*row-5-(b.data[i]-b.base)/b.span*Math.max(1,row-10);
  }
  function drawCurves(){
    if(!graphWidth||!graphHeight)return;
    const g=graph,W=graphWidth,H=graphHeight;
    g.clearRect(0,0,W,H);
    function shade(ranges,color){
      g.fillStyle=color;
      for(const [a,b] of ranges){
        if(b<=first||a>last)continue;
        g.fillRect(portion(a)*W,0,Math.max(2,(b-a)*W/(last-first)),H);
      }
    }
    if(step===3||inspecting){
      shade(record.keep,'rgba(35,112,79,.080)');
      shade(record.cut,'rgba(179,67,38,.17)');
    }else if(step===1){
      shade(audit.human,'rgba(206,116,64,.078)');
    }else if(step===0){
      const ranges=record.cut.length?record.cut:scene.marks.map(m=>[m.at-5,m.at+6]);
      shade(ranges,'rgba(198,95,43,.14)');
    }
    const ranges=viewRanges[interval.value];
    if(ranges && interval.value!=='all'){
      shade(complement(ranges,record.n),'#c7c0b622');
      shade(ranges,interval.value==='cut'?'#ce593632':interval.value==='kept'?'#438c7230':'#c0954b35');
    }
    g.strokeStyle='#6b63481e';g.lineWidth=1;
    g.beginPath();
    for(const tick of ticks){const x=portion(tick)*W;g.moveTo(x,0);g.lineTo(x,H);}
    for(const j of [1,2]){g.moveTo(0,j*H/3);g.lineTo(W,j*H/3);}
    g.stroke();
    g.lineCap='round';g.lineJoin='round';
    bands.forEach((b,j)=>{
      g.beginPath();
      for(let n=first;n<=last;n++){
        const x=portion(n)*W,y=curveY(j,n);
        if(n===first)g.moveTo(x,y);else g.lineTo(x,y);
      }
      g.strokeStyle=b.color;g.globalAlpha=.94;g.lineWidth=W<520?1.45:1.85;g.stroke();g.globalAlpha=1;
      g.lineTo(W,(j+1)*H/3-1);g.lineTo(0,(j+1)*H/3-1);g.closePath();
      const wash=g.createLinearGradient(0,j*H/3,0,(j+1)*H/3);
      wash.addColorStop(0,b.color+'22');wash.addColorStop(1,b.color+'02');g.fillStyle=wash;g.fill();
    });
    function flag(x,color){
      g.setLineDash([3,4]);g.strokeStyle=color;g.lineWidth=1.4;
      g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();g.setLineDash([]);
    }
    if(onScale(scene.points[1]))flag(portion(scene.points[1])*W,'#3c66818c');
    scene.marks.forEach(m=>{if(onScale(m.at))flag(portion(m.at)*W,'#b45229ca');});
  }
  function repaintPlot(center=frame,force=true){
    if(!record)return;
    if(force||frame<first||frame>last){
      timeWindow(center);renderBars();drawCurves();
    }
  }

  // Orthographic projections of the recorded XYZ samples. The scales on all
  // three axes are identical, including when rotating with the pointer.
  let projected=[],show3D=true,floorPoint,unitSize=0,dimension=0;
  let pathBase=document.createElement('canvas'),back=pathBase.getContext('2d');
  function strokePath(g,points,from,to,color,width,dash=[]){
    if(to<=from||from<0||to>=points.length)return;
    g.beginPath();g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=width;
    g.moveTo(...points[from]);
    for(let i=from+1;i<=to;i++)g.lineTo(...points[i]);
    g.stroke();g.setLineDash([]);
  }
  function disk(g,p,r,c,border=null,width=1){
    g.beginPath();g.arc(p[0],p[1],r,0,Math.PI*2);
    g.fillStyle=c;g.fill();
    if(border){g.lineWidth=width;g.strokeStyle=border;g.stroke();}
  }
  function updatePath(){
    if(!record||!pathWidth||!pathHeight)return;
    const w=pathWidth,h=pathHeight;
    pathBase.width=pathCanvas.width;pathBase.height=pathCanvas.height;
    back.setTransform(pathBase.width/w,0,0,pathBase.height/h,0,0);
    back.lineJoin='round';back.lineCap='round';
    const lo=pathBounds.map(r=>r[0]),hi=pathBounds.map(r=>r[1]);
    const center=lo.map((v,j)=>(v+hi[j])/2);
    const extent=Math.max(...lo.map((v,j)=>hi[j]-v),36);
    const c=Math.cos(rotation),s=Math.sin(rotation),a=Math.cos(tilt),b=Math.sin(tilt);
    show3D=view==='3d';
    const raw=(x,y,z)=>{
      const u=x-center[0],v=y-center[1],k=z-center[2];
      if(view==='xy')return [u,-v];
      if(view==='xz')return [u,-k];
      return [u*c-v*s,(u*s+v*c)*b-k*a];
    };
    const rawPoints=Array.from(sample.x,(x,i)=>raw(x,sample.y[i],sample.z[i]));
    const baseZ=lo[2]-extent*.042;
    const bx=lo[0]-.08*extent,by=lo[1]-.08*extent,ex=hi[0]+.08*extent,ey=hi[1]+.08*extent;
    const footprint=[[bx,by],[bx,ey],[ex,by],[ex,ey]].map(([x,y])=>raw(x,y,baseZ));
    const bounds=show3D?rawPoints.concat(footprint):rawPoints;
    const xx=bounds.map(p=>p[0]),yy=bounds.map(p=>p[1]);
    const x0=Math.min(...xx),y0=Math.min(...yy),x1=Math.max(...xx),y1=Math.max(...yy);
    const topPad=h>170?Math.min(65,h*.188):30,lowPad=h>165?19:11;
    unitSize=Math.min((w-34)/Math.max(x1-x0,36),Math.max(12,h-topPad-lowPad)/Math.max(y1-y0,36));
    const screen=([x,y])=>[w*.5+(x-(x0+x1)/2)*unitSize,topPad+(h-topPad-lowPad)*.5+(y-(y0+y1)/2)*unitSize];
    projected=rawPoints.map(screen);
    const flat=(x,y)=>screen(raw(x,y,baseZ));
    floorPoint=i=>flat(sample.x[i],sample.y[i]);
    if(show3D){
      for(let j=0;j<=9;j++){
        const x=bx+(ex-bx)*j/9,y=by+(ey-by)*j/9;
        const tint=j%3===0?'#a49c8a6b':'#a49c8a3a';
        strokePath(back,[flat(x,by),flat(x,ey)],0,1,tint,.85);
        strokePath(back,[flat(bx,y),flat(ex,y)],0,1,tint,.85);
      }
    }else{
      for(let j=1;j<10;j++){
        const x=w*j/10,y=topPad+(h-topPad)*j/10;
        strokePath(back,[[x,topPad],[x,h]],0,1,'#a49c8a33',.8);
        strokePath(back,[[0,y],[w,y]],0,1,'#a49c8a33',.8);
      }
    }
    // A faint overview never vanishes when zooming the channel plots.
    strokePath(back,projected,0,projected.length-1,'#f7f6ef',4.7);
    strokePath(back,projected,0,projected.length-1,'#ada89e',1.55);
    const axes=show3D?[[c,s*b,'x'],[-s,c*b,'y'],[0,-a,'z']]:[[1,0,'x'],[0,-1,view==='xy'?'y':'z']];
    if(w>198&&h>168){
      const origin=[34,h-30];
      back.font='11px Instrument, sans-serif';back.textAlign='center';back.textBaseline='middle';
      for(const [dx,dy,t]of axes){
        strokePath(back,[origin,[origin[0]+dx*18,origin[1]+dy*18]],0,1,'#928b7e',1);
        back.fillStyle='#635e54';back.fillText(t,origin[0]+dx*26,origin[1]+dy*26);
      }
    }
    const measure=$('.path-measure');
    dimension=[1,2,5,10,15,20,25,50,100,200].filter(mm=>mm*unitSize<=Math.min(w*.19,78)).at(-1)||1;
    measure.style.width=dimension*unitSize+'px';measure.textContent=dimension+' mm';
    measure.hidden=h<156||w<230;
    $('#reset-path').hidden=view!=='3d'||(rotation===-.78&&tilt===.50);
    drawPath();
  }
  function drawPath(){
    const width=pathWidth,height=pathHeight;
    if(!projected[frame]||!width||!height)return;
    const g=space;
    g.clearRect(0,0,width,height);g.drawImage(pathBase,0,0,width,height);
    g.lineJoin='round';g.lineCap='round';
    const density=height<150?1.9:2.8;
    if(step===3){
      for(const [a,b] of record.keep)strokePath(g,projected,a,b-1,'#27765a',density);
      for(const [a,b] of record.cut)strokePath(g,projected,a,b-1,'#be562a',density+.65);
    }else{
      for(const [a,b,mode] of record.parts){
        if(a>frame)break;
        const color=mode==='paused'?'#837e75':(mode==='takeover'||mode==='estimated')?'#b85c2c':'#376b89';
        strokePath(g,projected,a,Math.min(frame,b,projected.length-1),color,density);
      }
    }
    if(show3D)strokePath(g,[floorPoint(frame),projected[frame]],0,1,'#595548a8',1,[3,3]);
    const p=projected[frame];
    const color=step===3?(contains(record.keep,frame)?'#27765a':contains(record.cut,frame)?'#b64f22':'#777165'):
      contains(audit.human,frame)?'#b75c2e':'#356988';
    disk(g,projected[0],3.2,'#f9f6ee','#386682',1.3);
    if(step===0||inspecting)for(const mark of scene.marks)disk(g,projected[mark.at],3.5,'#ba5927','#f9f7f1',1.3);
    if(step===1)disk(g,projected[scene.points[1]],4,'#f9f7f1','#b85c2c',1.6);
    disk(g,p,11,color+'32');disk(g,p,5.4,color,'#fffaf1',2.1);
  }
  function sizePlots(){
    if(!record)return;
    [graphWidth,graphHeight]=resizeCanvas(wave,graph);
    track.style.setProperty('--mc',graphHeight+'px');
    [pathWidth,pathHeight]=resizeCanvas(pathCanvas,space);
    if(graphWidth>0&&graphHeight>0){repaintPlot();updatePath();paintFrame(frame);}
  }
  function paintFrame(i){
    frame=clamp(Math.round(i),0,record.n-1);
    if(frame>last||frame<first)repaintPlot(frame);
    seek.value=frame;
    const absolute=frame+record.offset;
    seek.setAttribute('aria-valuetext',unitName()+' '+absolute);
    head.style.left=percent(frame);
    $('#source-frame').textContent=unitName()+' '+absolute;
    $('#trace-time span').textContent=stamp(frame);
    const ctrl=contains(record.parts,frame);
    $('#frame-state').textContent=partNames[ctrl?.[2]]||'';
    const keep=contains(record.keep,frame),error=contains(record.cut,frame);
    const verdict=keep?'Kept':error?'Flagged':contains(audit.trim,frame)?'Trimmed':'Excluded';
    const output=$('#keep-state');
    output.textContent=verdict;output.dataset.state=verdict;
    bands.forEach((b,j)=>{
      $('output',labels[j]).textContent=quantity(b.key,frame);
      dots[j].style.top=curveY(j,frame)+'px';
    });
    const where=scene.marks.find(m=>m.at===frame);
    if(where&&settled&&clip.paused){
      const [x,y,w,h]=where.box;
      Object.assign(marker.style,{left:(x-w/2)*100+'%',top:(y-h/2)*100+'%',width:w*100+'%',height:h*100+'%'});
      marker.classList.toggle('below',y-h/2<.24);
      $('span',marker).textContent=(step===3||inspecting?where.reason+' · ':'')+idxLabel(record,absolute);
      marker.hidden=false;marker.title=where.reason;
    }else marker.hidden=true;
    $('#frame-prev').disabled=frame<=0;
    $('#frame-next').disabled=frame>=record.n-1;
    for(const b of all('[data-pin]'))b.classList.toggle('is-here',+b.dataset.at===frame);
    if(exploring&&!inspecting&&step!==3)displayContext(frameContext());
    drawPath();
  }


  // Scroll requests moments, not frames. Play short transitions natively,
  // and coalesce long traversals and reverse replays to one outstanding seek.
  let loaded=false,version=0,pending=0,pendingAction=null,started=false;
  let ticket=0,raf=0,decoded=0,queue=[],moving=false,exploring=false;
  const clockFrame=()=>clamp(Math.floor(clip.currentTime*fps()+.0005),0,record.n-1);
  function playerIcon(playing){
    icon(toggle,!playing,'recording');
    toggle.title=(playing?'Pause':'Play')+' recording (Space)';
    method.classList.toggle('trace-playing',playing);
  }
  function pauseTrace(){
    ticket++;queue=[];moving=false;pendingAction=null;
    cancelAnimationFrame(raf);raf=0;
    if(decoded)clip.cancelVideoFrameCallback?.(decoded);
    decoded=0;
    clip.pause();
    playerIcon(false);
    settled=true;
  }
  function seekFrame(index,immediate=true){
    const n=clamp(Math.round(index),0,record.n-1);
    pending=n;
    if(immediate)paintFrame(n);
    if(!loaded||!clip.readyState)return;
    if(n===clockFrame()&&!clip.seeking){if(!immediate)paintFrame(n);return;}
    clip.currentTime=(n+.1)/fps();
  }
  function stopAt(n){
    pauseTrace();seekFrame(n);
  }
  function loadClip(){
    const url=sourceURL();
    if(clip.getAttribute('src')===url&&!clip.error&&(loaded||clip.dataset.version===String(version)))return;
    clip.dataset.version=String(version);
    const expected=version;
    loaded=false;
    clip.onloadedmetadata=()=>{
      if(version!==expected)return;
      loaded=true;
      const run=pendingAction;pendingAction=null;
      if(run&&inView)run();
      else seekFrame(pending);
    };
    clip.onloadeddata=()=>{
      if(version!==expected)return;
      if(inView&&!started&&stage.getBoundingClientRect().top<innerHeight*.55)startIntro();
    };
    clip.src=url;clip.preload='auto';clip.load();
  }
  function awaitClip(action){
    if(loaded)return false;
    pendingAction=action;loadClip();return true;
  }
  function tickPlayback(serial,shown){
    if(ticket!==serial||!moving||!loaded||!queue.length)return;
    const [start,end]=queue[0];
    if(clip.seeking||shown<start)return;
    if(shown>=end-1){
      queue.shift();
      if(queue.length){
        clip.playbackRate=useRate(queue[0]);
        seekFrame(queue[0][0]);
      }else stopAt(end-1);
    }else if(shown!==frame)paintFrame(shown);
  }
  function useRate([a,b]){
    const speed=+rate.value;
    return b-a<=18&&interval.value!=='all'?Math.min(.25,speed):speed;
  }
  function playRanges(ranges,animated=false,speed=null){
    if(!ranges?.length)return;
    if(awaitClip(()=>playRanges(ranges,animated,speed)))return;
    pauseTrace();
    const serial=ticket;
    settled=false;moving=true;exploring=!animated;
    queue=ranges.map(([a,b])=>[Math.max(0,a),Math.min(record.n,b)]).filter(([a,b])=>b>a);
    if(!queue.length){pauseTrace();return;}
    seekFrame(queue[0][0]);
    clip.playbackRate=speed??useRate(queue[0]);
    const lastTarget=queue.at(-1)[1]-1;
    playerIcon(true);
    function render(t,meta){
      if(serial!==ticket||!moving)return;
      const n=meta?Math.round(meta.mediaTime*fps()):clockFrame();
      tickPlayback(serial,n);
      if(serial!==ticket)return;
      if(clip.requestVideoFrameCallback)decoded=clip.requestVideoFrameCallback(render);
      else raf=requestAnimationFrame(render);
    }
    clip.play().then(()=>{
      if(serial!==ticket)return;
      render();
    }).catch(()=>{
      if(serial!==ticket)return;
      if(animated)stopAt(lastTarget);else pauseTrace();
    });
  }
  function travel(target,direct=false,start=frame){
    pauseTrace();
    if(direct||!inView||!loaded||reduced.matches||document.hidden||$('dialog[open]')||navigator.connection?.saveData){
      seekFrame(target);return;
    }
    const distance=target-start;
    if(Math.abs(distance)<2){seekFrame(target);return;}
    const duration=clamp(.5+Math.sqrt(Math.abs(distance))*.092,.72,1.85);
    if(distance>0&&distance<256){
      playRanges([[start,target+1]],true,clamp(distance/(fps()*duration),.65,5.0));
      return;
    }
    settled=false;moving=true;
    const serial=ticket,now=performance.now();
    playerIcon(true);
    function traverse(t){
      if(ticket!==serial)return;
      const progress=clamp((t-now)/1000/duration,0,1);
      const u=progress*progress*(3-2*progress);
      const desired=Math.round(start+distance*u);
      if(progress>=1){stopAt(target);return;}
      if(!clip.seeking && desired!==pending)seekFrame(desired,false);
      raf=requestAnimationFrame(traverse);
    }
    raf=requestAnimationFrame(traverse);
  }
  function startIntro(){
    if(started||!inView||!loaded||!record||inSimulation||moment===7)return;
    if(document.hidden||$('dialog[open]'))return;
    started=true;
    if(!beat&&!inspecting&&selectedMarker<=0)travel(scene.points[0],false,scene.intro);
  }
  function resumeManual(){
    started=true;
    const ranges=viewRanges[interval.value]||[[0,record.n]];
    const pos=ranges.findIndex(([a,b])=>a<=frame&&frame<b-1);
    const tail=pos<0?ranges:ranges.slice(pos).map(([a,b],i)=>[i===0?frame:a,b]);
    playRanges(tail);
  }
  function manualSeek(n){
    started=true;exploring=true;
    if(interval.value!=='all'&&!contains(viewRanges[interval.value],n)){
      interval.value='all';all('[data-view-range]').forEach(b=>b.removeAttribute('aria-pressed'));
      drawCurves();
    }
    pauseTrace();seekFrame(n);
    if(inView&&!loaded)loadClip();
    updateContext();
  }
  clip.onseeked=()=>{
    if(!loaded||clip.seeking)return;
    if(clip.paused&&clockFrame()!==frame)paintFrame(clockFrame());
    if(clip.paused&&settled)updateContext();
  };
  clip.onended=()=>{
    if(moving)stopAt(record.n-1);
  };
  clip.onpause=()=>{
    if(moving&&!clip.ended&&queue.length&&clip.paused){pauseTrace();paintFrame(clockFrame());}
  };
  clip.onerror=()=>{
    if(!clip.error)return;
    pauseTrace();loaded=false;
    $('#scene-title').textContent='Recording unavailable. Press play to retry.';
  };
  function displayContext(text){
    const el=$('#scene-title');
    if(el.textContent===text)return;
    el.textContent=text;
    if(inView&&!reduced.matches)el.animate([{opacity:.38,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'});
  }
  function frameContext(){
    const mark=scene.marks.find(m=>m.at===frame);
    if(mark&&clip.paused)return mark.note;
    const failure=contains(record.cut,frame);
    if(failure){
      const issue=scene.marks.find(m=>m.at>=failure[0]&&m.at<failure[1]);
      return (issue?.reason||'Flagged')+' · '+formatRange(failure);
    }
    const kept=contains(record.keep,frame);
    if(kept)return 'Training segment '+(1+record.keep.indexOf(kept))+' · '+formatRange(kept);
    const trimmed=contains(audit.trim,frame);
    if(trimmed)return 'Trimmed from training · '+formatRange(trimmed);
    const part=contains(record.parts,frame);
    return partNames[part[2]]+' · '+formatRange(part);
  }
  function updateContext(){
    const end=step===3&&!inspecting;
    $('.scene-line').hidden=end;
    $('#clean-flow').hidden=!end;
    if(end)return;
    if(inspecting){
      const where=scene.marks.find(m=>m.at===frame);
      if(where)displayContext(where.reason+' · '+idxLabel(record,frame+record.offset));
      else if(interval.value==='all')displayContext('Scrub the curves or step through frames.');
      else{
        const selected=viewRanges[interval.value];
        displayContext(num(sum(selected))+' frames · '+selected.length+(selected.length===1?' segment':' segments'));
      }
    }else if(exploring)displayContext(frameContext());
    else displayContext(selectedMarker>=0?scene.marks[selectedMarker].note:scene.cues[beat]||'');
  }
  function renderChapter(){
    if(readyForRouting)markProgress(moment);
    $('#replay-beat').title='Replay '+['failure attribution','takeover','repair','data cleaning'][step];
    clip.setAttribute('aria-describedby',step===3&&!inspecting?'clean-flow':'scene-title');
    updateContext();drawCurves();drawPath();
  }
  function showAdvanced(value){
    inspecting=value;
    $('#agent-id').textContent=value?'Inspect':'Agent 0'+(step+1);
    clip.setAttribute('aria-describedby',step===3&&!value?'clean-flow':'scene-title');
    method.classList.toggle('inspecting',value);
    $('#trace-inspector').hidden=!value;$('.steps').hidden=value;
    inspect.setAttribute('aria-expanded',String(value));
    inspect.setAttribute('aria-label',value?'Close trajectory tools':'Inspect this recording');
    $('span',inspect).textContent=value?'Done':'Inspect';
    $('use',inspect).setAttribute('href',value?'#close':'#sliders');
    if(!value){
      all('[data-view-range]').forEach(b=>b.removeAttribute('aria-pressed'));
      interval.value='all';arm.value=record.hand;signal.value='motion';collectData();updatePath();
    }
    updateContext();drawCurves();paintFrame(frame);
    requestAnimationFrame(sizePlots);
  }
  function selectInterval(key,autoplay=true){
    if(!viewRanges[key]?.length)return;
    started=true;
    interval.value=key;
    const data=viewRanges[key];
    zoom=1;
    repaintPlot(data[0][0]);updateContext();
    if(autoplay)playRanges(data);
    else stopAt(data[0][0]);
    for(const b of all('[data-view-range]'))b.setAttribute('aria-pressed',String(b.dataset.viewRange===key));
  }
  function setNativeBeat(n,{immediate=false,repeat=false,error=-1}={}){
    n=clamp(n,0,6);
    if(!repeat&&n===beat&&error===selectedMarker)return;
    const from=frame;
    started=true;
    pauseTrace();hover.hidden=true;
    if(inspecting)showAdvanced(false);
    exploring=false;beat=n;step=stages[n];selectedMarker=error;
    interval.value='all';
    all('[data-view-range]').forEach(b=>b.removeAttribute('aria-pressed'));
    const target=error>=0?scene.marks[error].at:scene.points[n];
    if(!n&&scene.marks.length)selectLens(scene.marks[Math.max(0,error)].box[0]<.5?'head':'wrist');
    if(zoom!==1){zoom=1;repaintPlot(target);}
    renderChapter();
    travel(target,immediate,from);
  }
  function selectMark(n,kind,index){
    if(kind==='error')selectLens(scene.marks[index].box[0]<.5?'head':'wrist');
    if(inspecting||step===3){
      interval.value='all';all('[data-view-range]').forEach(b=>b.removeAttribute('aria-pressed'));
      manualSeek(n);updateContext();drawCurves();return;
    }
    goBeat(kind==='error'?0:1,{immediate:true,repeat:true,error:kind==='error'?index:-1});
  }
  function chooseRecord(key,keepMoment=true){
    if(!trials[key]||!scenes[key])return;
    const same=key===active;
    if(same&&keepMoment)return;
    const was=active;
    pauseTrace();version+=1;loaded=false;
    started=!!was;
    active=key;record=trials[key];scene=scenes[key];
    if(!keepMoment){beat=0;step=0;}
    selectedMarker=-1;projected=[];hover.hidden=true;exploring=false;
    all('[data-view-range]').forEach(b=>b.removeAttribute('aria-pressed'));
    picker.value=taskKey;
    $('#trial-name').textContent=picker.selectedOptions[0].text;
    $('#wrist').textContent=record.hand==='left'?'Left wrist':'Right wrist';
    $('#trace-duration').textContent=' / '+stamp(record.n);
    $('#trace-duration').title=record.n+' frames at '+fps()+' fps';
    clip.setAttribute('aria-label',$('#trial-name').textContent+', head and '+record.hand+' wrist cameras');
    clip.poster=record.poster||file+active+'.jpg';
    arm.value=record.hand;
    zoom=1;first=0;last=record.n-1;frame=scene.points[beat];pending=frame;
    configureSegments();collectData();
    selectLens(evidenceLens());
    renderChapter();sizePlots();paintFrame(frame);
    if(inView&&!inSimulation&&moment!==7){
      if(same&&clip.readyState&&clip.getAttribute('src')===sourceURL()){loaded=true;seekFrame(frame);}
      else loadClip();
    }
  }
  picker.onchange=()=>taskRoute(picker.value,defaultTrack(picker.value));
  function playToggle(){
    if(moving||!clip.paused){exploring=true;pauseTrace();if(loaded)paintFrame(clockFrame());updateContext();}
    else resumeManual();
  }
  toggle.onclick=playToggle;
  clip.onclick=playToggle;
  $('#frame-prev').onclick=()=>manualSeek(frame-1);
  $('#frame-next').onclick=()=>manualSeek(frame+1);
  $('#trace-rate').onchange=()=>{
    if(moving&&queue.length)clip.playbackRate=useRate(queue[0]);
  };
  const phone=matchMedia('(max-width:700px)');
  function selectLens(lens){
    const focus=method.classList.contains('camera-focus');
    method.dataset.lens=lens;
    const sw=$('#lens-switch'),other=lens==='head'?$('#wrist').textContent:'Head';
    sw.hidden=!(phone.matches&&focus);
    sw.textContent='Switch to '+other.toLowerCase();
    sw.setAttribute('aria-label',sw.textContent+' camera');
    const b=$('#camera-fit');
    b.title=focus?'Show both cameras and tool path':phone.matches?'Inspect one camera':'Enlarge both cameras';
    b.setAttribute('aria-label',b.title);
  }
  function evidenceLens(){
    const m=scene?.marks.find(m=>m.at===frame)||scene?.marks[0];
    return m?.box[0]<.5?'head':'wrist';
  }
  $('#lens-switch').onclick=()=>selectLens(method.dataset.lens==='head'?'wrist':'head');
  phone.addEventListener('change',()=>selectLens(method.dataset.lens||'head'));
  $('#camera-fit').onclick=()=>{
    const expanded=method.classList.toggle('camera-focus'),b=$('#camera-fit');
    b.setAttribute('aria-pressed',String(expanded));
    selectLens(evidenceLens());
    $('use',b).setAttribute('href',expanded?'#collapse':'#expand');
    requestAnimationFrame(sizePlots);
  };
  inspect.onclick=()=>{started=true;pauseTrace();showAdvanced(!inspecting);};
  arm.onchange=()=>{collectData();sizePlots();};
  signal.onchange=()=>{channelSetup();sizePlots();};
  interval.onchange=()=>selectInterval(interval.value);
  all('[data-view-range]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.viewRange;
    if(moving&&interval.value===k){pauseTrace();paintFrame(clockFrame());}else selectInterval(k);
  });
  function scaleBy(change){
    zoom=clamp(zoom*change,1,8);
    hover.hidden=true;repaintPlot(frame);paintFrame(frame);
  }
  $('#zoom-out').onclick=()=>scaleBy(.5);
  $('#zoom-in').onclick=()=>scaleBy(2);
  $('#scale-reset').onclick=()=>scaleBy(1/zoom);
  seek.oninput=()=>manualSeek(+seek.value);
  seek.onpointerdown=()=>{started=true;pauseTrace();};
  seek.onpointermove=e=>{
    if(e.pointerType==='touch')return;
    const box=seek.getBoundingClientRect();
    const x=clamp(e.clientX-box.left,0,box.width);
    const n=first+Math.round((last-first)*x/box.width);
    hover.hidden=false;hover.style.left=percent(n);
    const actual=record.offset+n;
    const k=contains(record.cut,n)?'Flagged':contains(record.keep,n)?'Kept':contains(audit.trim,n)?'Trimmed':'Excluded';
    const status=(partNames[contains(record.parts,n)?.[2]]||'')+' · '+k;
    const tip=$('span',hover);
    tip.textContent=idxLabel(record,actual)+' · '+status;
    tip.style.left='0';
    const pad=tip.offsetWidth/2;
    tip.style.left=(clamp(x,pad,box.width-pad)-x)+'px';
  };
  seek.onpointerleave=()=>{hover.hidden=true;};
  $('#replay-beat').onclick=()=>{
    if(inspecting){selectInterval(interval.value);return;}
    exploring=false;updateContext();
    const target=selectedMarker>=0?scene.marks[selectedMarker].at:scene.points[beat];
    const from=selectedMarker>0?Math.max(0,target-71):beat===0?scene.intro:beat===1?Math.max(0,target-fps()*2):scene.points[beat-1];
    if(from>=target)travel(target,false,from);
    else playRanges([[from,target+1]],true,clamp((target-from)/95,.65,4));
  };


  function projection(nextView){
    view=nextView;
    pressed(all('[data-projection]'),['3d','xy','xz'].indexOf(view));updatePath();
  }
  all('[data-projection]').forEach(b=>b.onclick=()=>projection(b.dataset.projection));
  function resetOrbit(){rotation=-.78;tilt=.5;projection('3d');}
  let drag=null;
  pathCanvas.onpointerdown=e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,r:rotation,t:tilt};
    pathCanvas.setPointerCapture(e.pointerId);
  };
  pathCanvas.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(view!=='3d'&&Math.abs(dx)+Math.abs(dy)>4)projection('3d');
    rotation=drag.r+dx*.013;tilt=clamp(drag.t+dy*.01,.08,1.46);updatePath();
  };
  pathCanvas.onlostpointercapture=()=>{drag=null;};
  pathCanvas.ondblclick=$('#reset-path').onclick=resetOrbit;
  pathCanvas.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='Home'){resetOrbit();return;}
    rotation+=(e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'? .15:0);
    tilt=clamp(tilt+(e.key==='ArrowDown'? .1:e.key==='ArrowUp'?-.1:0),.08,1.46);
    projection('3d');
  };

  // The source images and command clock are logged. The placement arrows
  // illustrate the workbench UI. They are not a live detector or a command.
  const guide=$('#replay-guide'),guideFooter=$('#guide-footer'),guideVideo=$('#guide-video');
  const guideCanvases=all('.guide-pane canvas'),guideCtx=guideCanvases.map(v=>v.getContext('2d',{alpha:false}));
  const guideNames=all('#replay-guide figcaption span'),guideNotes=all('#replay-guide figcaption small');
  const guideButtons=all('[data-guide]'),guidePlay=$('#guide-play'),guideSeek=$('#guide-pos');
  const hardwareGuides={
    peg:{file:'replay',unit:'Peg and socket',items:[
      ['Peg',465,432,198,37,47,69,-89],['Socket',380,345,259,48,57,-108,58]]},
    guaerji:{file:'guaerji',unit:'Headphone stand',items:[
      ['Stand',412,377,177,104,140,-123,63]]},
    jimu:{file:'jimu',unit:'Building blocks',items:[
      ['Tree',428,395,212,44,54,75,-72],['Block',395,363,285,39,49,-104,46]]},
    retrieve:{file:'retrieve',unit:'Drawer unit',items:[
      ['Drawer',423,379,97,210,193,-98,87]]},
    cidaiji:{file:'cidaiji',unit:'Player and tape',items:[
      ['Player',398,365,109,215,203,70,61],['Cassette',384,349,334,93,101,-118,7]]}
  };
  let guideState=null,guideRAF=0,guideToken=0;
  const easeGuide=x=>{const u=clamp(x,0,1);return u*u*(3-2*u);};
  const setGuideTime=(g,t)=>Math.max(0,Math.min(g.end,Math.floor(t*g.fps+.0001)));
  function guideStatus(stageIndex){
    const g=guideState;
    if(!g||g.phase===stageIndex)return;
    g.phase=stageIndex;
    guideButtons.forEach((b,j)=>{
      if(j===stageIndex)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
      b.classList.toggle('complete',j<stageIndex);
    });
    all('.guide-meter span').forEach((v,j)=>v.classList.toggle('lit',j<=stageIndex));
    const phaseText=g.sim?[
      'Start from the first frame.',
      'Restore the scene using its recorded seed.',
      'Replay the recorded actions.',
      'The policy and planner start from this state.']:
      ['Locate the objects in the first frame.',
       taskKey==='peg'?'Align the peg and socket with the YOLO boxes.':'Match the scene to the outlines from the first frame.',
       'Replay the recorded actions.',
       taskKey==='peg'?(trackSide?'At the failed grasp.':'1.6 s before the failed grasp.'):'Replay stops at the handoff.'];
    $('#guide-explain').textContent=phaseText[stageIndex];
    guide.dataset.phase=stageIndex;
    const names=g.sim?['Head camera',record.hand==='left'?'Left wrist':'Right wrist']:['Left camera','Right camera'];
    names.forEach((name,j)=>{
      guideNames[j].textContent=name;
      guideCanvases[j].setAttribute('aria-label',name+' · '+phaseText[stageIndex]);
    });
    guideNotes[0].textContent=g.sim?['Source','Scene reset','Recorded actions','Handoff state'][stageIndex]:
      ['Reference','Placement guide','Recorded actions','Handoff state'][stageIndex];
    guideNotes[1].textContent=g.sim?['Initial state','Same seed','Replay','Handoff pose'][stageIndex]:
      ['Reference','Target boxes','Replay','Handoff pose'][stageIndex];
    if(stageIndex===1&&!g.sim)guideNames[1].textContent=taskKey==='peg'?'YOLO alignment':'Object alignment';
  }
  function guideBox(ctx,x,y,w,h,col,progress=1,label='',dashed=false){
    ctx.save();ctx.globalAlpha=progress;ctx.strokeStyle=col;ctx.lineWidth=2.5;
    ctx.shadowColor='rgba(15,30,22,.36)';ctx.shadowBlur=2;
    const l=x-w/2,r=x+w/2,t=y-h/2,b=y+h/2,z=Math.min(16,w*.35,h*.35);
    if(dashed){ctx.setLineDash([7,5]);ctx.strokeRect(l,t,w,h);ctx.setLineDash([]);}
    else{
      ctx.beginPath();
      for(const [dx,dy]of [[1,1],[-1,1],[1,-1],[-1,-1]]){
        const a=dx===1?l:r,c=dy===1?t:b;
        ctx.moveTo(a,c+dy*z);ctx.lineTo(a,c);ctx.lineTo(a+dx*z,c);
      }
      ctx.stroke();
    }
    ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x+6,y);ctx.moveTo(x,y-6);ctx.lineTo(x,y+6);ctx.stroke();
    if(label){
      ctx.font='600 19px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      const width=ctx.measureText(label).width+22;
      const cy=(t<40||['Socket','Block','Cassette'].includes(label))?b+22:t-22;
      ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(x-width/2,cy-15,width,30,5);ctx.fill();
      ctx.shadowBlur=0;ctx.fillStyle='#1d241d';ctx.fillText(label,x,cy+1);
    }
    ctx.restore();
  }
  function guideArrow(c,x,y,X,Y,col){
    const r=Math.hypot(X-x,Y-y);
    if(r<30)return;
    c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));c.strokeStyle=col;c.fillStyle=col;
    c.lineWidth=2.8;c.lineCap='round';c.shadowBlur=3;c.shadowColor='#172d21';
    c.beginPath();c.moveTo(10,0);c.lineTo(r-11,0);c.stroke();
    c.beginPath();c.moveTo(r-8,0);c.lineTo(r-19,-5.3);c.lineTo(r-19,5.3);c.fill();c.restore();
  }
  function paintGuide(){
    const g=guideState;
    if(!g||guide.hidden||guideVideo.readyState<2||guideVideo.seeking)return;
    const W=guideVideo.videoWidth/2,H=guideVideo.videoHeight;
    if(!W||!H)return;
    const now=g.phase<=1?0:setGuideTime(g,guideVideo.currentTime);
    if(g.phase<2&&guideVideo.currentTime>1/g.fps)return;
    guideCtx.forEach((ctx,i)=>{
      ctx.setTransform(1.5,0,0,1.5,0,0);
      ctx.drawImage(guideVideo,W*i,0,W,H,0,0,640,480);
      if(g.phase<=1&&!g.sim){
        const phase=g.phase,start=phase===0?g.fraction:1;
        const diagram=phase===1&&i===1;
        if(diagram){
          ctx.fillStyle='rgba(10,34,28,.45)';ctx.fillRect(0,0,640,480);
        }
        g.plan.items.forEach(([title,a,b,y,w,h,dx,dy],j)=>{
          const x=i?b:a;
          const hue=j===0?'#ffdf7e':'#8cf3e6';
          const t=easeGuide((start-.1*j)*1.6);
          const u=easeGuide((g.fraction-.18*j-.05)*1.75);
          if(diagram){
            const hx=x+dx*(1-u),hy=y+dy*(1-u);
            guideBox(ctx,x,y,w,h,hue,.95,'',true);
            if(u<.99){
              const sc=Math.min(1,Math.hypot(hx-x,hy-y)/31);
              guideBox(ctx,hx,hy,w,h,'#ff9976',sc);
              guideArrow(ctx,hx,hy,x,y,'#fff9db');
            }else guideBox(ctx,x,y,w,h,'#abf5b1',1,'✓');
          }else guideBox(ctx,x,y,w+24*(1-t),h+19*(1-t),hue,t,title);
        });
      }else if(g.phase===1&&g.sim){
        const f=easeGuide(g.fraction),l=160*(1-f)+18;
        ctx.save();ctx.lineWidth=2.5;ctx.strokeStyle='#45846c';ctx.globalAlpha=.58;
        for(let dx of [-1,1])for(let dy of [-1,1]){
          const x=dx===1?l:640-l,y=dy===1?l*.75:480-l*.75;
          ctx.beginPath();ctx.moveTo(x+24*dx,y);ctx.lineTo(x,y);ctx.lineTo(x,y+24*dy);ctx.stroke();
        }
        ctx.restore();
      }
    });
    setGuideClock(now);
  }
  function setGuideClock(n){
    const g=guideState;if(!g)return;
    const tag=g.sim?'Step ':'F';
    const value=Math.min(g.end,n);
    guideSeek.value=value;
    guideSeek.style.setProperty('--done',value/g.max*100+'%');
    guideSeek.setAttribute('aria-valuetext',tag+value+' of '+g.end);
    $('#guide-clock').textContent=tag+value;
    guide.dataset.index=value;
  }
  function pauseGuide(){
    cancelAnimationFrame(guideRAF);guideRAF=0;
    if(guideState)guideState.playing=false;
    guideVideo.pause();
    icon(guidePlay,true,'replay');
  }
  function closeGuide(){
    if(!guideState)return;
    pauseGuide();guideToken++;guideState=null;
    guideVideo.onloadeddata=guideVideo.onseeked=guideVideo.onerror=null;
    guide.hidden=true;guideFooter.hidden=true;method.classList.remove('show-guide');
  }
  function seekGuide(n,stageNo){
    const g=guideState;if(!g)return;
    pauseGuide();n=clamp(Math.round(n),0,g.end);
    guideStatus(stageNo??(n===g.end?3:2));g.fraction=1;
    if(guideVideo.readyState>=1){g.request=null;guideVideo.currentTime=(n+.08)/g.fps;}
    else g.request={stage:g.phase,index:n};
    setGuideClock(n);paintGuide();
  }
  function advanceGuide(t){
    const g=guideState;
    if(!g||!g.playing||guide.hidden)return;
    if(document.hidden||$('dialog[open]')){pauseGuide();return;}
    if(g.phase<2){
      const duration=g.phase===0?(g.sim?670:1420):(g.sim?1030:2410);
      g.fraction=clamp((t-g.origin)/duration,0,1);paintGuide();
      if(g.fraction>=1){playGuide(g.phase+1);return;}
    }else{
      const n=setGuideTime(g,guideVideo.currentTime);
      if(n>=g.end||guideVideo.ended){seekGuide(g.end,3);return;}
      if(!guideVideo.seeking)paintGuide();
    }
    guideRAF=requestAnimationFrame(advanceGuide);
  }
  function playGuide(part=0,resume=false){
    const g=guideState;
    if(!g)return;
    if(guideVideo.readyState<2&&!guideVideo.seeking){g.request={play:part};return;}
    pauseGuide();
    g.request=null;
    if(part===3){seekGuide(g.end,3);return;}
    const f=resume?g.fraction:0;
    guideStatus(part);g.playing=true;g.fraction=f;
    icon(guidePlay,false,'replay');
    if(part<2){
      if(guideVideo.currentTime>.001)guideVideo.currentTime=0;
      g.origin=performance.now()-f*(part===0?(g.sim?670:1420):(g.sim?1030:2410));
      setGuideClock(0);
    }else{
      if(!resume||guideVideo.currentTime>=g.end/g.fps)guideVideo.currentTime=0;
      guideVideo.playbackRate=clamp(g.end/g.fps/4.8,1,13);
      const run=guideVideo.play();
      run?.catch(e=>{if(guideState===g&&g.phase===2&&e.name!=='AbortError'){pauseGuide();paintGuide();}});
    }
    paintGuide();guideRAF=requestAnimationFrame(advanceGuide);
  }
  function openGuide(auto=true,part=0){
    const sim=isVirtual(),plan=hardwareGuides[taskKey],ticket=++guideToken;
    const url=sim?sourceURL():file+'replays/'+plan.file+'.mp4';
    const end=record.origin?record.take:record.offset+scene.points[1];
    const max=taskKey==='peg'?241:end;
    const g=guideState={phase:-1,sim,plan,end,max,fps:fps(),fraction:1,playing:false,request:null};
    method.classList.add('show-guide');guide.hidden=guideFooter.hidden=false;
    guide.dataset.type=sim?'simulation':'hardware';
    guide.dataset.end=end;guide.dataset.key=taskKey;
    guideButtons[1].textContent=sim?'Restore':'Align';
    guideButtons[0].textContent=sim?'Initial state':'First frame';
    guideSeek.max=max;guideSeek.value=0;guideSeek.style.setProperty('--done','0%');
    $('.guide-track').style.setProperty('--stop',end/max*100+'%');
    $('#guide-end').firstChild.nodeValue=idxLabel(record,end)+' ';
    $('#guide-end').title='Show handoff at '+idxLabel(record,end);
    guideStatus(0);setGuideClock(0);icon(guidePlay,true,'replay');
    for(const c of guideCtx){c.setTransform(1,0,0,1,0,0);c.fillStyle='#eeeae2';c.fillRect(0,0,c.canvas.width,c.canvas.height);}
    guideVideo.onseeked=()=>{if(ticket===guideToken)paintGuide();};
    guideVideo.onerror=()=>{if(ticket===guideToken){pauseGuide();$('#guide-explain').textContent='Recording unavailable. Restart to retry.';}};
    const ready=()=>{
      if(ticket!==guideToken)return;
      const req=g.request;g.request=null;
      if(req&&Object.hasOwn(req,'index'))seekGuide(req.index,req.stage);
      else if(req)playGuide(req.play);
      else if(auto&&!reduced.matches&&!document.hidden)playGuide(part);
      else seekGuide(0,0);
    };
    if(guideVideo.getAttribute('src')===url&&guideVideo.readyState>=2&&!guideVideo.error)ready();
    else{
      guideVideo.onloadeddata=()=>{guideVideo.onloadeddata=null;ready();};
      guideVideo.preload='auto';guideVideo.src=url;guideVideo.load();
    }
  }
  guideButtons.forEach((b,i)=>b.onclick=()=>playGuide(i));
  guidePlay.onclick=()=>{
    const g=guideState;if(!g)return;
    if(g.playing)pauseGuide();
    else if(g.phase===3||guideVideo.error)guideVideo.error?openGuide():playGuide(0);
    else playGuide(g.phase,g.phase===2||g.fraction<1);
  };
  $('#guide-restart').onclick=()=>playGuide(0);
  $('#guide-end').onclick=()=>{if(guideState)seekGuide(guideState.end,3);};
  $('#guide-next').onclick=()=>goBeat(1,{repeat:true,immediate:true});
  guideSeek.oninput=()=>{if(guideState)seekGuide(+guideSeek.value);};
  guideCanvases.forEach(c=>c.onclick=()=>guidePlay.click());

  const range=()=>Math.max(0,method.offsetHeight-pin.offsetHeight);
  let scroller=0,navLock=null,navTimer=0,scrollMoment=-1;
  const momentAtScroll=()=>normalizeMoment(timeline[clamp(Math.floor((-method.getBoundingClientRect().top/Math.max(1,range()))*timeline.length),0,timeline.length-1)]);
  function releaseNav(){clearTimeout(navTimer);navLock=null;}
  function readScroll(){
    scroller=0;
    if(range()<2)return;
    if(navLock!==null){
      if(Math.abs(scrollY-navLock)>2)return;
      releaseNav();
    }
    const n=momentAtScroll();
    if(scrollMoment===n)return;
    scrollMoment=n;
    if(moment!==n)setBeat(n,{immediate:!inView});
  }
  function follow(){
    if(!scroller)scroller=requestAnimationFrame(readScroll);
  }
  function goBeat(n,opts={}){
    if(n>7){go($('#iterations').offsetTop);return;}
    n=normalizeMoment(clamp(n,0,7));releaseNav();
    setBeat(n,{repeat:true,...opts});
    scrollMoment=n;
    if(range()<2){
      const box=method.getBoundingClientRect();
      if(box.top>=innerHeight||box.bottom<1)go(method.offsetTop);
      return;
    }
    const y=Math.round(method.offsetTop+range()*routePosition(n));
    navLock=y;
    navTimer=setTimeout(()=>{releaseNav();follow();},1450);
    go(y);
  }
  function jump(i){
    if(i>3){go($('#iterations').offsetTop);return;}
    goBeat(firstBeat[i],{repeat:true});
  }
  chapters.forEach((b,i)=>b.onclick=()=>jump(i));
  $('.steps').onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const buttons=all('.steps button');
    const i=clamp(buttons.indexOf(e.target)+(e.key==='ArrowLeft'?-1:1),0,buttons.length-1);
    buttons[i].focus({preventScroll:true});buttons[i].click();
  };
  $('#replay-step').onclick=()=>goBeat(7,{repeat:true});
  next.onclick=nextRoute;
  addEventListener('scroll',follow,{passive:true});
  // An orientation change alters the height of each scroll interval.
  // Keep the current pair on screen while the Repair viewer is in use.
  let lastWidth=innerWidth,lastRange=range();
  addEventListener('resize',()=>{
    const nextRange=range(),changed=lastWidth!==innerWidth||lastRange!==nextRange;
    lastWidth=innerWidth;lastRange=nextRange;
    if(changed&&inView&&range()>1&&method.getBoundingClientRect().top<=1&&method.getBoundingClientRect().bottom>=pin.offsetHeight-1)moveToMoment(moment);
    else follow();
  });
  for(const name of ['wheel','touchstart'])addEventListener(name,()=>{if(navLock!==null)releaseNav();},{passive:true});
  addEventListener('keydown',e=>{
    if(!inView||$('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented)return;
    if(moment===7){
      if(e.code==='Space'&&!e.target.closest('button,select,a,input,textarea')){
        e.preventDefault();guidePlay.click();
      }
      return;
    }
    if(inSimulation){
      if(e.key==='Escape'){e.preventDefault();goBeat(1);}
      else if(e.code==='Space'&&!e.target.closest('button,select,a,input,textarea')){
        e.preventDefault();simToggle.click();
      }
      return;
    }
    if(e.target.matches('select,input,textarea,[contenteditable],a'))return;
    if(e.code==='Space'&&!e.target.closest('button')){
      e.preventDefault();playToggle();
    }else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();manualSeek(frame+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?10:1));
    }else if(e.key==='Escape'&&inspecting){pauseTrace();showAdvanced(false);}
    else if(e.key==='Escape'&&method.classList.contains('camera-focus'))$('#camera-fit').click();
  });
  new ResizeObserver(sizePlots).observe(wave);
  new ResizeObserver(sizePlots).observe(pathCanvas);
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting&&entry.intersectionRatio>.055;
    if(!inView){pauseTrace();if(guideState)pauseGuide();return;}
    if(inSimulation||moment===7)return;
    loadClip();
    if(entry.intersectionRatio>.52)startIntro();
  },{threshold:[0,.06,.55,.94]}).observe(pin);
  follow();


  // Every comparison reel is a single synchronized two-panel recording.
  // Each side uses the same scene seed, parent episode and takeover step.
  const sims=window.robotsInSim, sim=$('#sim-video'),simSelect=$('#sim-select');
  const simPlayer=$('#sim-player'),simModal=$('#sim-modal'),simHome=$('#sim-home');
  const canvases=all('.compare-view canvas'),views=canvases.map(c=>c.getContext('2d',{alpha:false}));
  const simToggle=$('#sim-toggle'),simSeek=$('#sim-seek'),simSides=all('[data-side]');
  const round=$('#round-video'),roundSelect=$('#round-select'),roundButtons=all('[data-round]');
  let simKey='',simSide=1,meta,simFrame=0,simVersion=0,simPoster;
  let roundKey='',roundView=0;
  // Film cuts and evaluation aggregates have separate provenance. The five-
  // task view follows the film clock, and clips only carry observed outcomes.
  const measured={"mean": [14, 67, 84], "items": [{"key": "peg", "name": "Peg insertion", "label": "Peg", "rates": [5, 55, 85], "outcomes": ["Failure", "Success", "Success"]}, {"key": "headphones", "name": "Headphones", "label": "Headphones", "rates": [35, 85, 90], "outcomes": ["Failure", "Success", "Success"]}, {"key": "blocks", "name": "Building blocks", "label": "Blocks", "rates": [10, 60, 80], "outcomes": ["Failure", "Failure", "Success"]}, {"key": "drawer", "name": "Drawer retrieval", "label": "Drawer", "rates": [10, 65, 80], "outcomes": ["Failure", "Failure", "Success"]}, {"key": "cassette", "name": "Cassette player", "label": "Cassette", "rates": [10, 70, 85], "outcomes": ["Failure", "Success", "Success"]}], "starts": [10, 90, 172]},realFolder='assets/story/real-updates/';
  const policyPair=$('.training-pair'),ratePanel=$('#policy-rates'),roundNames=$('#real-names');
  const realOpts=document.createElement('optgroup'),simOpts=document.createElement('optgroup');
  realOpts.label='Real robot';simOpts.label='RoboTwin';
  const filmedTasks=new Map(measured.items.map(item=>['real-'+item.key,item]));
  realOpts.append(new Option('Five real tasks','five'));
  for(const [key,item]of filmedTasks)realOpts.append(new Option(item.name,key));
  roundSelect.append(realOpts,simOpts);
  // Keep all observations on one percentage scale. The two final averages
  // nearly coincide, so the smaller mark sits inside the open comparison mark.
  const aggregateSeries=[{"key": "real", "label": "Real robot", "values": [14, 67, 84], "ink": "#1b6852"}, {"key": "clean", "label": "Sim \u00b7 Clean", "values": [70.68, 80.16, 83.28], "ink": "#345e8d"}, {"key": "random", "label": "Sim \u00b7 Random", "values": [43.74, 53.08, 57.14], "ink": "#a45228"}];
  function mountTrend(host){
    const doc=host.ownerDocument,ns='http://www.w3.org/2000/svg';
    const make=(name,attrs={},label)=>{
      const node=doc.createElementNS(ns,name);
      for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val);
      if(label!=null)node.textContent=label;
      return node;
    };
    const legend=doc.createElement('div'),chart=make('svg',{class:'trend-graphic',role:'img'});
    legend.className='trend-legend';legend.setAttribute('role','group');legend.setAttribute('aria-label','Highlight a series');
    host.replaceChildren(legend,chart);
    const stages=['Base','Round 1','Round 2'];
    let series,choice='',lastWidth=0;
    function emphasize(code){
      for(const n of host.querySelectorAll('.trend-stroke,.trend-values,.trend-key')){
        n.classList.toggle('subdued',!!code&&code!==n.dataset.line);
        if(n.matches('button'))n.setAttribute('aria-pressed',String(choice===n.dataset.line));
      }
    }
    function plot(force=false){
      const w=Math.round(host.getBoundingClientRect().width);
      if(!w||!series||(!force&&w===lastWidth))return;
      lastWidth=w;
      const k=clamp(w/535,.84,1.18),h=Math.max(209,Math.min(348,Math.round(w*.535)));
      const a=68*k,z=w-43*k,centers=[a,(a+z)/2,z];
      const top=18*k,bottom=h-34*k,map=v=>bottom-(bottom-top)*v/100;
      const grid=make('g',{class:'trend-ticks'}),glow=make('g',{class:'trend-focus'});
      chart.setAttribute('viewBox',[0,0,w,h].join(' '));
      chart.setAttribute('width',w);chart.setAttribute('height',h);
      chart.replaceChildren(grid,glow);
      for(const pct of [0,25,50,75,100]){
        const y=map(pct);
        grid.append(make('line',{x1:36*k,x2:w-3,y1:y,y2:y,stroke:'#d8d2c6','stroke-opacity':pct===0?1:.67,'stroke-width':1}),
          make('text',{x:28*k,y:y+4.6*k,'text-anchor':'end','font-size':13.5*k},pct));
      }
      centers.forEach((x,i)=>{
        const idx=i+1;
        grid.append(make('text',{x,y:h-7*k,'text-anchor':'middle','font-size':15*k,class:'phase phase-'+idx},stages[i]));
        glow.append(make('line',{class:'beat beat-'+idx,x1:x,x2:x,y1:top,y2:bottom,stroke:'#658170','stroke-width':1.3,'stroke-dasharray':'2 4'}));
      });
      const labelGroups=[];
      for(const row of [...series].reverse()){
        const groupAttrs={'data-line':row.key,style:'--path-color:'+row.ink};
        const g=make('g',{class:'trend-stroke',...groupAttrs});
        const titles=make('g',{class:'trend-values',...groupAttrs});
        const main=row.key==='real',random=row.key==='random';
        g.append(make('polyline',{points:row.values.map((v,i)=>centers[i]+','+map(v)).join(' '),fill:'none',stroke:row.ink,'stroke-width':(main?3.8:2.65)*k,'stroke-linejoin':'round','stroke-linecap':'round','stroke-dasharray':random?'6 6':'none'}));
        row.values.forEach((v,i)=>{
          const x=centers[i],y=map(v),idx=i+1;
          const near=series.some(other=>other!==row&&Math.abs(map(other.values[i])-y)<13*k);
          const ring=!main&&!random, radius=(near&&ring?8.6:main?5.9:4.8)*k;
          const mark=make('g',{'data-round-point':idx,'data-rate':v});
          mark.append(make('circle',{class:'beat beat-'+idx,cx:x,cy:y,r:12*k,fill:row.ink,opacity:.14}));
          const outline={fill:ring?'#fbfaf7':row.ink,stroke:ring?row.ink:'#fbfaf7','stroke-width':(ring?2.4:1.7)*k};
          mark.append(random?make('rect',{x:x-radius,y:y-radius,width:2*radius,height:2*radius,rx:k,...outline}):make('circle',{cx:x,cy:y,r:radius,...outline}));
          g.append(mark);
          const upper=series.length===2? v>=series[main?1:0].values[i]:main||(!random&&i!==2);
          let tx=x,ty=upper?y-(near?15:13)*k:y+(near?26:24)*k,anchor='middle';
          if(series.length===3&&main&&i===1){tx=x+10*k;ty=y+17.4*k;anchor='start';}
          if(!upper&&v<=17){tx=x+15*k;ty=y+6.2*k;anchor='start';}
          titles.append(make('text',{x:tx,y:ty,'text-anchor':anchor,fill:row.ink,'font-size':(main?19:15.5)*k,'font-weight':main?675:570},v+'%'));
        });
        chart.append(g);labelGroups.push(titles);
      }
      chart.append(...labelGroups);emphasize(choice);
    }
    function setData(item=null){
      choice='';
      series=item?[{...aggregateSeries[0],label:item.name,values:item.rates},{...aggregateSeries[1],label:'Five-task mean',values:aggregateSeries[0].values}]:aggregateSeries;
      const desc=series.map(s=>s.label+'. '+stages.map((p,i)=>p+' '+s.values[i]+'%').join(', ')+'.').join(' ');
      chart.setAttribute('aria-label',desc);
      legend.replaceChildren();
      for(const row of series){
        const b=doc.createElement('button');
        b.type='button';b.className='trend-key';b.dataset.line=row.key;
        b.style.setProperty('--path-color',row.ink);
        b.textContent=row.label;b.setAttribute('aria-pressed','false');
        b.title=row.label+' · '+row.values.map(n=>n+'%').join(' → ');
        b.addEventListener('click',()=>{choice=choice===row.key?'':row.key;emphasize(choice);});
        b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')emphasize(row.key);});
        b.addEventListener('pointerleave',()=>emphasize(choice));
        b.addEventListener('keydown',e=>{if(e.key==='Escape'&&choice){e.preventDefault();choice='';emphasize('');}});
        legend.append(b);
      }
      plot(true);
    }
    new ResizeObserver(()=>plot()).observe(host);
    setData();
    return setData;
  }
  const setTrend=mountTrend(ratePanel);

  function rateFocus(i){
    const active=String(i);
    if(ratePanel.dataset.focus!==active)ratePanel.dataset.focus=active;
  }
  function realFilmClock(t){
    if(roundKey!=='five')return;
    if(t*30<measured.starts[0]){rateFocus(0);return;}
    const n=Math.floor(30*t+.001);
    rateFocus(n>=measured.starts[2]?3:n>=measured.starts[1]?2:1);
  }
  function realNames(item){
    const names=item?item.outcomes:measured.items.map(a=>a.label);
    roundNames.replaceChildren(...names.map((label,i)=>{
      const el=document.createElement(item?'span':'button');
      el.textContent=label;
      if(item)el.className=label.toLowerCase();
      else{
        const data=measured.items[i];
        el.setAttribute('aria-label','Show '+data.name);
        el.onclick=()=>updateRounds('real-'+data.key,0,!round.paused);
      }
      return el;
    }));
  }
  function setTrainingView(mode,item){
    const overview=mode==='five',simulated=mode==='sim';
    policyPair.dataset.view=mode;
    $('.policy-row').hidden=!simulated;
    roundNames.hidden=simulated;
    roundButtons[0].hidden=overview;
    setTrend(item);
    $('#policy-context').textContent=item?'20 trials per policy per task':'5 real tasks · 20 trials per policy per task';
    $('#sim-context').hidden=!!item;
    $('#mean-rate').textContent=item?'Success rate':'Mean success rate';
    $('#round-condition').hidden=!!item;
    if(!overview){
      roundButtons[0].lastChild.textContent=simulated?'All runs':'All tasks';
      roundButtons[0].setAttribute('title',simulated?'View all three rounds':'Show five real tasks');
    }
    rateFocus(0);
  }
  function playGallery(k,resume){
    const item=filmedTasks.get(k),version=++runVersion;
    const key=item?.key||'five';
    round.pause();resumeRound=false;
    roundKey=k;roundView=0;roundSelect.value=k;
    setTrainingView(item?'task':'five',item);realNames(item);
    const take=(key==='blocks'||key==='five')?'?v=tree-14':'';
    round.poster=realFolder+key+'.jpg'+take;
    round.onloadedmetadata=()=>{if(version===runVersion)showClock();};
    round.classList.remove('solo');
    round.preload='metadata';
    round.src=realFolder+key+'.mp4'+take;
    round.setAttribute('aria-label',item?item.name+', three robot runs':'Five real tasks, in the order shown in the film');
    pressed(roundButtons,-1);
    $('#round-condition').textContent='100 trials per round';
    $('#round-condition').removeAttribute('title');
    $('#round-foot').textContent='';
    roundNames.setAttribute('aria-label',item?'Recorded outcomes':'Real robot tasks');
    roundPosition.value=0;roundPosition.style.setProperty('--at','0%');
    roundClock.textContent=time(0);
    if(resume)playRound();
  }
  let galleryStarted=false;
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting||entry.intersectionRatio<.52||galleryStarted||roundKey!=='five')return;
    galleryStarted=true;
    if(!reduced.matches&&!navigator.connection?.saveData&&!document.hidden&&!document.querySelector('dialog[open]')&&round.paused&&round.currentTime<.04&&!all('main video').some(v=>v!==round&&v.id!=='atlas'&&!v.paused))playRound();
  },{threshold:[.52]}).observe(round);
  for(const [k,item] of Object.entries(sims)){
    simSelect.add(new Option(item.name,k));
    if(roundTrials[k])simOpts.append(new Option(item.name,k));
  }
  function drawComparison(image){
    if(!image || image===sim && sim.readyState<2)return;
    views.forEach((ctx,i)=>ctx.drawImage(image,i*590,0,590,442,0,0,590,442));
  }
  function clockSim(t){
    trainingClock(t);
    const position=clamp(t*15,0,meta.n-1);
    const elapsed=Math.max(0,Math.floor(position)-30);
    const frac=position/(meta.n-1);
    simSeek.value=Math.round(frac*1000);
    simSeek.style.setProperty('--sim-progress',frac*100+'%');
    simSeek.setAttribute('aria-valuetext',time(t)+' of '+time(meta.n/15));
    $('#sim-time').textContent=time(t)+' / '+time(meta.n/15);
    all('.result-label').forEach((label,i)=>{
      label.textContent=position<30?'Replay':elapsed>=meta.steps[i]?'Success':'';
      label.classList.toggle('complete',elapsed>=meta.steps[i]);
    });
  }
  function simLoop(){
    cancelAnimationFrame(simFrame);
    if(sim.readyState>=2 && !sim.seeking){drawComparison(sim);clockSim(sim.currentTime);}
    if(!sim.paused)simFrame=requestAnimationFrame(simLoop);
  }
  function startSim(){
    if(sim.ended || sim.currentTime>=meta.n/15-.08)sim.currentTime=0;
    sim.play().catch(()=>icon(simToggle,true,'simulations'));
  }
  // The controls never cover any pixels in the camera views.
  const roundToggle=$('#round-toggle'),roundPosition=$('#round-position');
  const roundStage=$('#round-stage'),roundExpand=$('#round-expand');
  const roundClock=$('#round-clock');
  let resumeRound=false,runVersion=0,roundFrame=0;
  function showClock(){
    const t=round.currentTime||0,d=round.duration||0;
    const ratio=d?clamp(t/d,0,1):0;
    realFilmClock(t);
    roundClock.textContent=time(t)+(d?' / '+time(d):'');
    roundPosition.value=Math.round(ratio*1000);
    roundPosition.setAttribute('aria-valuetext',roundClock.textContent);
    roundPosition.style.setProperty('--at',100*ratio+'%');
  }
  function roundProgress(){
    cancelAnimationFrame(roundFrame);
    showClock();
    if(!round.paused)roundFrame=requestAnimationFrame(roundProgress);
  }
  function playRound(){
    if(round.ended||round.currentTime>=round.duration-.02)round.currentTime=0;
    round.play().catch(()=>icon(roundToggle,true,'policy comparison'));
  }
  roundToggle.onclick=round.onclick=()=>round.paused?playRound():round.pause();
  round.onplay=()=>{icon(roundToggle,false,'policy comparison');roundProgress();};
  round.onpause=round.onended=()=>{icon(roundToggle,true,'policy comparison');roundProgress();};
  round.onloadeddata=round.onseeked=round.ondurationchange=showClock;
  roundPosition.onpointerdown=()=>{resumeRound=!round.paused;round.pause();};
  roundPosition.oninput=()=>{
    if(!Number.isFinite(round.duration))return;
    round.currentTime=Math.min(round.duration-.016,+roundPosition.value/1000*round.duration);
    showClock();
  };
  function releaseRound(){if(resumeRound){resumeRound=false;playRound();}}
  addEventListener('pointerup',releaseRound);
  addEventListener('pointercancel',releaseRound);
  roundExpand.hidden=!(document.fullscreenEnabled||round.webkitEnterFullscreen);
  roundExpand.onclick=async()=>{
    try{
      if(document.fullscreenElement===roundStage)await document.exitFullscreen();
      else if(roundStage.requestFullscreen)await roundStage.requestFullscreen();
      else round.webkitEnterFullscreen?.();
    }catch{round.webkitEnterFullscreen?.();}
  };
  document.addEventListener('fullscreenchange',()=>{
    const big=document.fullscreenElement===roundStage;
    roundExpand.title=big?'Exit full screen':'Full screen';
    roundExpand.setAttribute('aria-label',roundExpand.title);
    $('use',roundExpand).setAttribute('href',big?'#collapse':'#expand');
  });
  function updateRounds(k,view=0,resume=false){
    if(k==='five'||filmedTasks.has(k)){playGallery(k,resume);return;}
    if(!roundTrials[k])return;
    setTrainingView('sim',null);
    const item=roundTrials[k],clock=k===roundKey&&view!==roundView?round.currentTime:0;
    const version=++runVersion;
    roundKey=k;roundView=view;roundSelect.value=k;
    const code=view?'solo/'+k+'-'+(view-1):k;
    round.pause();resumeRound=false;
    round.poster=view?'assets/rounds/'+code+'.webp':file+'rounds/'+code+'.jpg';
    round.onloadedmetadata=()=>{
      if(version!==runVersion)return;
      if(clock)round.currentTime=Math.min(clock,round.duration-.02);
      showClock();
    };
    round.preload=clock?'auto':'metadata';
    round.src=(view?media:file)+'rounds/'+code+'.mp4';
    round.classList.toggle('solo',!!view);
    round.setAttribute('aria-label',sims[k].name+', '+['all rounds','base policy','round one','round two'][view]);
    pressed(roundButtons,view);
    $('#policy-rates').dataset.focus=String(view);
    roundButtons.slice(1).forEach((b,i)=>{
      const ok=item.outcomes[i]==='1';
      $('span',b).textContent=ok?'Success':'Failure';
      b.classList.toggle('passed',ok);
    });
    $('#round-condition').textContent=(item.setting==='demo_clean'?'Clean':'Random')+' · 2×';
    const context='The runs share a scene and align by control step. '+(item.same_instruction?'The instruction is the same across rounds.':'The instruction wording differs across rounds.');
    $('#round-condition').title=context;
    $('#round-foot').textContent=context;
    if(resume)playRound();
    else{roundPosition.value=0;roundPosition.style.setProperty('--at','0%');roundClock.textContent=time(clock);}
  }

  function showSim(k,side,play=false){
    if(!sims[k])return;
    const ticket=++simVersion;
    sim.pause();cancelAnimationFrame(simFrame);
    simKey=k;simSide=side;
    meta=sims[k].a[side];simSelect.value=k;
    pressed(simSides,side);
    $('#sim-record').textContent='Step '+meta.start;
    $('#sim-caption').textContent=meta.start===meta.error?'Both take over at the error.':'Both take over '+(meta.error-meta.start)+' steps before the error.';
    $('#sim-cue').title='Jump to the takeover at step '+meta.start;
    $('.sim-ruler').style.setProperty('--cue',3000/(meta.n-1)+'%');
    $('#inspect-retry').hidden=sims[k].review!==meta.run;
    $('#inspect-qc').hidden=sims[k].qc===undefined;
    simPlayer.dataset.task=k;
    simPlayer.dataset.episode=meta.run;
    simPlayer.dataset.seed=meta.seed;
    simPlayer.dataset.step=meta.start;
    const url=file+k+'-'+side;
    simPoster=new Image();
    simPoster.onload=()=>{if(ticket===simVersion&&sim.readyState<2)drawComparison(simPoster);};
    simPoster.src=url+'.jpg';
    sim.src=url+'.mp4';
    icon(simToggle,true,'simulations');
    clockSim(0);
    // Method selections leave the independent results viewer unchanged.
    syncSimLabel();
    if(play)startSim();
  }
  function defaultSide(k){
    const idx=sims[k].a.findIndex(a=>a.run===sims[k].review);
    return idx<0?0:idx;
  }
  sim.onplay=()=>{icon(simToggle,false,'simulations');simLoop();};
  sim.onpause=()=>{icon(simToggle,true,'simulations');simLoop();};
  sim.onended=()=>{icon(simToggle,true,'simulations');simLoop();};
  sim.onseeked=sim.onloadeddata=simLoop;
  simToggle.onclick=()=>{if(sim.paused)startSim();else sim.pause();};
  simSelect.onchange=()=>showSim(simSelect.value,defaultSide(simSelect.value),true);
  simSides.forEach((b,i)=>b.onclick=()=>{if(inSimulation)changeTiming(i);else if(i!==simSide)showSim(simKey,i,true);});
  let resumeSim=false;
  simSeek.onpointerdown=()=>{resumeSim=!sim.paused;sim.pause();};
  simSeek.oninput=()=>{
    const t=+simSeek.value/1000*(meta.n-1)/15;
    sim.currentTime=t;clockSim(t);
    if(sim.readyState===0)sim.preload='auto';
  };
  const finishSimSeek=()=>{if(resumeSim){resumeSim=false;startSim();}};
  addEventListener('pointerup',finishSimSeek);
  addEventListener('pointercancel',finishSimSeek);
  $('#sim-cue').onclick=()=>{sim.currentTime=2;startSim();};
  simPlayer.querySelector('.compare-view').onclick=()=>simToggle.click();
  // The same task picker, recording clock and navigation survive all five stops.
  const simLayer=$('#repair-simulation'),simFoot=$('#sim-footer'),storyFoot=$('.story-foot');
  const modalPicker=$('#sim-modal-picker'),simNav=$('.sim-nav',simPlayer);
  const simInfo=$('.sim-info',simPlayer),simRecord=$('#sim-record');
  const qc=$('#qc-comparison'),qcLanes=all('.qc-lane',qc);
  function syncSimLabel(){
    simRecord.title=$('#sim-caption').textContent;
    simRecord.textContent='Step '+meta.start+(meta.start===meta.error?' · At error':' · '+(meta.error-meta.start)+' steps early');
  }
  function updateTraining(){
    const masks=record.mask;
    if(!masks||!inSimulation||moment!==6)return;
    const max=Math.max(...masks.map(m=>m.end)),prefix=record.take;
    const heights=masks.flatMap(m=>m.z);
    const floor=Math.min(...heights),span=Math.max(1,Math.max(...heights)-floor);
    const axisX=n=>Math.round(n/max*10000)/10;
    qc.style.setProperty('--handoff',100*prefix/max+'%');
    $('#prefix-count').textContent=num(prefix)+' prefix actions excluded';
    qcLanes.forEach((lane,i)=>{
      const m=masks[i],label=i?'Planner':'Policy';
      const d=m.z.map((z,j)=>(j?'L':'M')+axisX(m.start+j)+','+(29-26*(z-floor)/span).toFixed(1)).join('');
      $('path',lane).setAttribute('d',d);
      $('output',lane).textContent=num(m.count)+' kept';
      lane.title=label+' · '+m.count+' training actions from step '+m.start+' to '+(m.end-1)+' · Tool height in mm';
      lane.setAttribute('aria-label',lane.title);
      $('.qc-band',lane).style.setProperty('--end',100*m.end/max+'%');
    });
    trainingClock(sim.currentTime);
  }
  function trainingClock(t){
    if(qc.hidden||!record.mask)return;
    const t0=record.take,end=Math.max(...record.mask.map(r=>r.end));
    const now=clamp(t0+Math.floor(15*t+.0001)-30,0,end);
    qc.style.setProperty('--cursor',100*now/end+'%');
    qcLanes.forEach((lane,i)=>lane.classList.toggle('now-kept',now>=t0&&now<record.mask[i].end));
  }
  function moveToMoment(n){
    releaseNav();scrollMoment=n;
    const top=method.offsetTop+range()*routePosition(n);
    scrollTo({top:Math.round(top),behavior:'instant'});
  }
  function normalizeMoment(n){
    if(isVirtual())return n===2?1:n===4||n===5?3:n;
    return n;
  }
  function setBeat(n,opts={}){
    n=normalizeMoment(n);
    const isGuide=n===7,compare=isVirtual()&&(n===3||n===6);
    const at=moment,previous=active,oldCompare=inSimulation,wasGuide=!!guideState;
    const key=currentKey(n),changed=key!==previous;
    const restoreFocus=document.activeElement?.closest('#replay-guide,#guide-footer,#repair-simulation,#sim-footer,.story-foot,.stage');
    if(inspecting)showAdvanced(false);
    pauseTrace();
    if(wasGuide)closeGuide();
    if(!compare&&oldCompare){
      sim.pause();simInfo.prepend(simRecord);simInfo.hidden=false;modalPicker.hidden=false;
    }
    moment=n;inSimulation=compare;
    method.classList.toggle('in-simulation',compare);
    stage.hidden=storyFoot.hidden=compare||isGuide;
    simLayer.hidden=simFoot.hidden=!compare;
    qc.hidden=!compare||n!==6;
    if(changed)chooseRecord(key,false);
    started=true;
    if(isGuide){
      markProgress(n);
      openGuide(opts.play!==false,opts.guidePart||0);
    }else if(compare){
      returnSim();simNav.prepend(simRecord);modalPicker.hidden=true;simInfo.hidden=true;
      step=stages[n];beat=n;selectedMarker=-1;
      markProgress(n);
      sim.preload='auto';
      const changePair=simKey!==taskKey||simSide!==trackSide;
      if(changePair)showSim(taskKey,trackSide,false);
      else if(sim.readyState>=2)drawComparison(sim);
      if(n===6){
        sim.pause();
        if(!oldCompare||changePair||sim.currentTime<2)sim.currentTime=2;
        updateTraining();
      }else if(opts.play!==false&&!reduced.matches&&!document.hidden&&!$('dialog[open]'))startSim();
      syncSimLabel();
    }else{
      if(inView&&!loaded)loadClip();
      setNativeBeat(n,{...opts,repeat:true,immediate:opts.immediate||changed||wasGuide||oldCompare});
      if(changed||wasGuide||oldCompare||opts.remap||taskKey==='peg'){
        sizePlots();requestAnimationFrame(sizePlots);
      }
    }
    if(restoreFocus&&restoreFocus.hidden)(n===7?$('#replay-step'):chapters[stages[n]]).focus({preventScroll:true});
    if(!changed&&at===n&&taskKey==='peg'&&!isGuide)repaintPlot(frame);
  }
  function changeTiming(i){
    if(i===trackSide)return;
    const before=guideState?.phase;
    taskRoute(taskKey,i);
    if(guideState&&taskKey==='peg'){
      if(before===3||reduced.matches&&before===2)seekGuide(guideState.end,3);
      else if(before===2)playGuide(2);
    }
  }
  $('#trace-role').onchange=e=>changeTiming(+e.target.value);
  all('[data-track]').forEach((b,i)=>b.onclick=()=>changeTiming(i));
  $('#sim-next').onclick=nextRoute;
  function enterSimulation(move=true,play=true,k='stack_blocks_three',side=defaultTrack(k)){
    taskKey=k;trackSide=side;momentSide.set(k,side);
    if(move)moveToMoment(3);
    setBeat(3,{repeat:true,immediate:true,play});
  }
  function returnSim(){
    if(simPlayer.parentElement!==simHome)simHome.append(simPlayer);
  }
  function openSim(key){
    if(inSimulation)setBeat(0,{immediate:true});
    $('#sim-portal').append(simPlayer);
    openDialog(simModal);
    showSim(key,defaultTrack(key),true);
  }
  simModal.onclose=()=>{
    if(simModal.open||inSimulation)return;
    sim.pause();returnSim();
  };
  $('#sim-more').onclick=()=>{
    const playing=!sim.paused,clock=sim.currentTime;
    simModal.close();returnSim();
    enterSimulation(true,false,simKey,simSide);
    if(sim.readyState&&Math.abs(sim.currentTime-clock)>.06)sim.currentTime=clock;
    if(playing)startSim();
  };
  all('[data-sim]').forEach(b=>b.onclick=()=>openSim(b.dataset.sim));
  function openAgentLink(id){
    const [group,task,agent,point]=id.split('/');
    const keys={peg:'peg',headphones:'guaerji',blocks:'jimu',drawer:'retrieve',cassette:'cidaiji'};
    if(group!=='method')return false;
    const k=Object.hasOwn(keys,task)?keys[task]:task;
    if(!Object.hasOwn(allTasks,k)&&!Object.hasOwn(simIndex,k))return false;
    const n=({attribution:0,replay:7,takeover:1,repair:3,cleaning:6})[agent]??0;
    if(!Number.isInteger(n))return false;
    const side=point==='proactive'?0:point==='reactive'?1:defaultTrack(k);
    taskRoute(k,side,n);
    if(n===0&&scene.marks[Number(point)-1])setBeat(0,{repeat:true,immediate:true,error:Number(point)-1});
    moveToMoment(n);return true;
  }
  readyForRouting=true;updatePeg();chooseRecord('source46',false);

  roundSelect.onchange=()=>updateRounds(roundSelect.value,0,true);
  roundButtons.forEach((b,i)=>b.onclick=()=>{
    if(filmedTasks.has(roundKey)){updateRounds('five',0,!round.paused);return;}
    if(roundView!==i)updateRounds(roundKey,i,!round.paused);
  });
  updateRounds('five');
  showSim('stack_blocks_three',1);
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting&&!simModal.open&&inSimulation)sim.pause();
  }).observe(pin);
  new IntersectionObserver(([e])=>{if(!e.isIntersecting)round.pause();}).observe(round);
  document.addEventListener('play',e=>{
    if(e.target.id==='atlas')return;
    for(const v of [clip,sim,round,$('#demo')])if(e.target!==v&&!v.paused)v.pause();
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pauseTrace();pauseGuide();sim.pause();round.pause();}
  });

  // Enlarge the peg example without leaving the walkthrough.
  const mapModal=$('#map-modal'),figureZoom=$('#map-zoom');
  all('[data-follow]').forEach(b=>b.onclick=()=>{
    const side=b.dataset.follow==='prevent36'?0:1;
    taskRoute('peg',side,0);
    goBeat(0,{immediate:true});
    history.replaceState(null,'','#method/peg/attribution/'+modeName().toLowerCase());
    if(range()<2)method.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  });
  all('button[data-jump]').forEach(b=>b.onclick=()=>{
    if(mapModal.open)mapModal.close();
    jump(+b.dataset.jump);
    const anchor=['attribution','takeover','repair','cleaning'][+b.dataset.jump];
    if(anchor)history.replaceState(null,'','#method/'+taskKey+'/'+anchor+'/'+(trackSide===0?'proactive':'reactive'));
    if(range()<2)method.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  });
  $('.down').onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    history.pushState(null,'','#paper-credits');
    go($('#paper-credits').offsetTop);
  };
  function zoomFigure(value){
    $('.map-scroll').classList.toggle('zoomed',value);
    figureZoom.setAttribute('aria-pressed',String(value));
    figureZoom.textContent=value?'Fit figure':'Zoom in';
    if(!value)$('.map-scroll').scrollTo(0,0);
  }
  for(const b of all('#view-first')){
    b.onclick=()=>{
      const large=$('.map-scroll img'),figure=$('img',b);
      large.src=figure.src;large.alt=figure.alt;
      $('#map-caption').textContent=$('figcaption > span',b.closest('figure')).textContent;
      setFigureSwitch(false);
      openDialog(mapModal);zoomFigure(false);
    };
  }
  const figureSwitch=$('#map-other');
  function setFigureSwitch(second){
    figureSwitch.dataset.current=second?'2':'1';
    figureSwitch.textContent=second?'Figure 1':'Figure 2';
    figureSwitch.setAttribute('aria-label',second?'Show the rollout diagram':'Show the four-agent diagram');
  }
  figureSwitch.onclick=()=>{
    const second=figureSwitch.dataset.current==='1';
    const image=$('.map-scroll img'),first=$('#view-first img');
    image.src=second?'assets/method-overview.webp':first.src;
    image.alt=second?'Failure attribution, takeover selection, repair and data cleaning':first.alt;
    $('#map-caption').textContent=second?'Figure 2 · One round of RoboITT':$('#annotated-rollout figcaption > span').textContent;
    setFigureSwitch(second);zoomFigure(false);
  };
  figureZoom.onclick=()=>zoomFigure(figureZoom.getAttribute('aria-pressed')!=='true');
  $('.map-scroll img').onclick=()=>figureZoom.click();


  // The original experiments stay intact. They load on demand in an isolated
  // document so changing a task in the workbench cannot change the walkthrough.
  const lab=$('#lab-modal'),labFrame=$('#lab-frame'),labChoice=$('#lab-chapter');
  const labPages=Array.from(labChoice.options,o=>o.value),labNote=$('#lab-source');
  const labPrev=$('#lab-prev'),labNext=$('#lab-next'),labLink=$('#lab-original');
  let attachTrial='';
  let book=null,chapter='',contextKey='',initialRecord='',benchTrial='',benchTask='',sourceType='';
  const pegKey=k=>['source46','recover37','prevent36','task4'].includes(k)?'task4':k;
  function pauseBook(){
    if(!book)return;
    all('video',book).forEach(v=>v.pause());
    all('iframe[src]',book).forEach(f=>f.contentWindow?.postMessage({pause:true},'*'));
  }
  function updateNote(){
    if(!book || !lab.open)return;
    const current=book.getElementById(chapter);
    if(!current)return;
    const isBench=chapter==='replay'||chapter==='takeover';
    const isQuality=chapter==='cleaning';
    const k=isBench?($('iframe',current)?.contentDocument?.querySelector('#dataset')?.value||benchTask):chapter==='method'?$('#training-task',book)?.value:
      chapter==='robotwin'?current.dataset.task:$('.task-head select',current)?.value;
    let actor=chapter==='robotwin'?current.dataset.actor:benchTrial;
    if(isBench){
      const sub=$('iframe',current)?.contentDocument;
      if(sub?.querySelector('#dataset')?.value==='task4' && chapter==='takeover'){
        const isManual=$('#switcher [aria-pressed=true]',sub)?.value==='manual';
        actor=isManual?$('#pegTrials [aria-pressed=true]',sub)?.value:'policy';
      }
    }
    const taskLabel=k==='task4'?allTasks.peg:taskName(k);
    const action={prevent36:'Proactive',recover37:'Reactive',model:'Policy',policy:'Policy',planner:'Planner'}[actor];
    const note=taskLabel&& !['paper','abstract','results','iterations'].includes(chapter)?
      taskLabel+((chapter==='takeover'||chapter==='robotwin')&&action?' · '+action:''):'';
    labNote.hidden=!note;
    if(labNote.textContent!==note)labNote.textContent=note;
  }
  function switchLab(id,origin='menu'){
    if(!labPages.includes(id))return;
    chapter=id;
    labChoice.value=id;
    labPrev.disabled=id===labPages[0];labNext.disabled=id===labPages.at(-1);
    labLink.href='research.html#'+id;
    if(!book || !lab.open)return;
    const win=labFrame.contentWindow;
    const target=book.getElementById(id);
    pauseBook();
    all('main > .focused',book).forEach(n=>n.classList.remove('focused'));
    target.classList.add('focused');
    win.history.replaceState(null,'',win.location.pathname+win.location.search);
    attachTrial='';
    if(origin==='open'){
      const repair=book.getElementById('robotwin');
      repair.dispatchEvent(new win.CustomEvent('training-task',{detail:contextKey}));
      const actor=sims[contextKey]?'planner':contextKey==='task4'?initialRecord:'manual';
      if(id==='robotwin'&&actor){
        const b=$('[data-actor="'+actor+'"]',repair);
        if(b&&b.getAttribute('aria-pressed')!=='true')b.click();
        $('video',repair)?.pause();
      }
      if(id==='takeover' || id==='replay'){
        benchTask=contextKey;benchTrial=initialRecord;
        attachTrial=id==='takeover'?initialRecord:'';
        const point=sims[contextKey]?undefined:contextKey!=='task4'?record.anchor[1]:
          initialRecord==='prevent36'?193:241;
        win.chooseWorkbench(id,contextKey,sims[contextKey]?'model':'manual',point);
      }
    }
    if(id==='replay'||id==='takeover'){
      const child=$('iframe[data-workbench]',target);
      if(!child.getAttribute('src'))child.src=child.dataset.workbench;
      try{
        const childDoc=child.contentDocument;
        const childTask=childDoc?.querySelector('#dataset')?.value;
        if(childTask&&origin!=='open')benchTask=childTask;
      }catch{}
    }
    if(id==='paper')$('details',target).open=true;
    if(id==='robotwin'&&origin==='open'&&sourceType==='sim'){
      $('#bell-program',target).open=true;
    }
    updateNote();
    labFrame.style.visibility='visible';
    if(origin==='open'&&sourceType==='failure'&&id==='attribution'){
      const watch=all('.tools button',target).find(b=>b.textContent.trim()==='Watch interaction');
      watch?.click();
    }
    win.dispatchEvent(new win.Event('resize'));
    const anchor=id==='robotwin' && origin==='open' && sourceType==='sim'?$('#repairs',target):null;
    win.scrollTo({top:anchor?anchor.getBoundingClientRect().top+win.scrollY-18:0,behavior:'instant'});
    $('.modal-content',lab).scrollTop=0;
  }
  function openLab(id,from='real'){
    if(from==='real'&&active==='source46')from=trackSide?'failure':'early';
    if(from==='real'&&isVirtual())from='sim';
    sourceType=from;
    initialRecord=from==='real'?active:from==='early'?'prevent36':'';
    contextKey=from==='sim'?(isVirtual()?taskKey:simKey):['failure','early'].includes(from)?'task4':pegKey(active);
    benchTask=contextKey;benchTrial=initialRecord;
    openDialog(lab);
    switchLab(id,'open');
    if(!labFrame.hasAttribute('src')){
      labFrame.style.visibility='hidden';
      labNote.hidden=false;
      labNote.textContent='Loading recorded experiments…';
      labFrame.src='research.html';
    }
  }
  labFrame.addEventListener('load',()=>{
    if(!labFrame.getAttribute('src'))return;
    const win=labFrame.contentWindow;
    try{book=labFrame.contentDocument;if(!book?.getElementById('robotwin'))throw Error('Research document unavailable');}
    catch{
      labNote.textContent='Open the original page below to explore these experiments.';
      labNote.hidden=false;book=null;return;
    }
    const style=book.createElement('style');
    style.textContent=[
      'html,body{margin:0!important;padding:0!important;scroll-behavior:auto!important;scroll-padding:0!important;background:#fbfaf7!important;}',
      'body > :is(nav,.footer,.skip),main > :not(section.focused),.method-position{display:none!important}',
      'body > main{display:block!important;margin:0!important;padding:0!important;}',
      'main > section.focused{margin-block:0!important;padding-block:clamp(20px,3vw,46px)!important;min-height:0!important;border:none!important;}',
      'main > section.focused>.column>h2{font-size:clamp(29px,3.3vw,55px)!important;}',
      'main > section.focused .kicker{display:none!important;}',
      'main > .station iframe{width:100%;max-width:100%;border:0;}',
      'main > section.focused .column,main > section.focused .bench{max-width:95%;}',
      'body > main > section.focused#paper details{display:block!important;}'
    ].join('\n');
    const detailPlot=book.querySelector('#results .result-plot');
    if(detailPlot){
      const chart=book.createElement('div');
      chart.id='policy-rates';
      chart.dataset.focus='0';
      detailPlot.classList.add('training-result');
      detailPlot.querySelector('svg.success-chart')?.replaceWith(chart);
      detailPlot.querySelector('table.compact-results')?.remove();
      mountTrend(chart);
      style.textContent+="\n#results .result-plot.training-result{container:trend / inline-size;min-width:0;--page:#fbfaf7;--rule:#d8d2c6;--muted:#615c55;--ink:#1d1b18;--cool:#386682;--sans:var(--font-body,system-ui),sans-serif;--serif:Newsreader,Georgia,serif}\n#policy-rates{display:block;width:100%;min-width:0;overflow:visible;font-family:var(--sans);font-variant-numeric:tabular-nums;color:var(--ink)}\n#policy-rates .trend-legend{\n  display:flex;align-items:center;justify-content:space-between;gap:7px;\n  min-height:clamp(48px,10.7cqw,74px);padding:3px 0 1px\n}\n#policy-rates .trend-key{\n  display:flex;align-items:center;gap:.52em;min-height:36px;padding:0;border:none;border-radius:0;\n  font:550 clamp(12px,3cqw,18px)/1.22 var(--sans);letter-spacing:-.017em;\n  color:var(--path-color);background:transparent;white-space:nowrap;cursor:pointer;position:relative\n}\n#policy-rates .trend-key::before{content:\"\";display:block;width:1.72em;border-top:2px solid}\n#policy-rates .trend-key::after{\n  content:\"\";position:absolute;left:.86em;top:50%;transform:translate(-50%,-50%);width:.57em;height:.57em;background:currentColor;border-radius:50%\n}\n#policy-rates .trend-key[data-line=clean]::after{border:2px solid;background:var(--page)}\n#policy-rates .trend-key[data-line=random]::after{border-radius:1px}\n#policy-rates .trend-key[data-line=random]::before{border-top-style:dashed}\n#policy-rates .trend-key:focus-visible{outline:2px solid var(--path-color);outline-offset:2px}\n#policy-rates .trend-graphic{\n  display:block;width:100%;height:auto;overflow:visible;\n  font-family:var(--sans);letter-spacing:-.016em;stroke:none;fill:none\n}\n#policy-rates .trend-ticks{fill:var(--muted);font-weight:440;letter-spacing:-.01em}\n#policy-rates .trend-values text{paint-order:stroke;stroke:var(--page,#fbfaf7);stroke-width:4px;stroke-linejoin:round}\n#policy-rates .beat{visibility:hidden}\n#policy-rates[data-focus=\"1\"] .beat-1,#policy-rates[data-focus=\"2\"] .beat-2,#policy-rates[data-focus=\"3\"] .beat-3{visibility:visible}\n#policy-rates[data-focus=\"1\"] .phase-1,#policy-rates[data-focus=\"2\"] .phase-2,#policy-rates[data-focus=\"3\"] .phase-3{fill:var(--pine,#205d49);font-weight:675}\n#policy-rates :is(.trend-key,.trend-values,.trend-stroke){transition:opacity .17s}\n#policy-rates .trend-stroke.subdued{opacity:.2}\n#policy-rates .trend-values.subdued{opacity:.25}\n#policy-rates .trend-key.subdued{opacity:.56}\n@container trend (max-width:390px){\n  #policy-rates .trend-key{font-size:clamp(11px,3.52cqw,13px);gap:.34em}\n  #policy-rates .trend-key::before{width:1.25em}\n  #policy-rates .trend-key::after{left:.625em}\n}\n@container trend (max-width:320px){\n  #policy-rates .trend-key::before{width:.65em;border-top:none}\n  #policy-rates .trend-key::after{left:.325em}\n}\n@media(prefers-reduced-motion:reduce){\n  #policy-rates :is(.trend-key,.trend-stroke,.trend-values){transition:none}\n}\n";
    }
    book.head.append(style);
    matchMat(book);labelEvents(book);
    for(const frame of all('iframe[data-workbench]',book)){
      frame.addEventListener('load',()=>{matchMat(frame.contentDocument);labelEvents(frame.contentDocument);});
      if(frame.contentDocument?.getElementById('imageStage')){matchMat(frame.contentDocument);labelEvents(frame.contentDocument);}
    }
    win.addEventListener('hashchange',()=>{
      const id=win.location.hash.slice(1);
      if(lab.open&&labPages.includes(id))switchLab(id,'internal');
    });
    book.addEventListener('click',e=>{
      const link=e.target.closest('a[href^="#"]');
      if(!link)return;
      const id=link.hash.slice(1);
      if(labPages.includes(id)){e.preventDefault();switchLab(id,'internal');}
      else if(['tasks','top','overview','film'].includes(id)){
        e.preventDefault();lab.close();
        if(id==='film')$('#play-deck-film').click();else $(id==='overview'?'#method':'#'+id).scrollIntoView();
      }
    },true);
    win.addEventListener('message',e=>{
      if(!lab.open || !['takeover','replay'].includes(chapter))return;
      const inner=$('#'+chapter+' iframe',book);
      if(inner?.contentWindow!==e.source)return;
      const {shown,selected,recording}=e.data||{};
      if(shown||selected)benchTask=shown||selected;
      if(recording)benchTrial=recording;
      if(attachTrial && shown===pegKey(attachTrial) && !['policy','model',shown+'-policy'].includes(recording)){
        const sub=inner.contentDocument,cam=sub.getElementById('camera');
        const trial=attachTrial;
        attachTrial='';
        if(trial==='task4'&&recording!=='task4')$('#pegTrials button[value="task4"]',sub)?.click();
        if(cam){
          const which=['recover37','prevent36'].includes(trial)?'wrist':'detail';
          if(cam.value!==which&&Array.from(cam.options).some(o=>o.value===which)){
            cam.value=which;
            cam.dispatchEvent(new inner.contentWindow.Event('change'));
          }
        }
      }
      updateNote();
    });
    for(const action of ['click','change','program-selected']){
      book.addEventListener(action,()=>queueMicrotask(updateNote),true);
    }
    book.addEventListener('play',e=>{if(!lab.open||!e.target.closest('.focused'))e.target.pause();},true);
    switchLab(chapter,'open');
  });
  labChoice.onchange=()=>switchLab(labChoice.value);
  labPrev.onclick=()=>switchLab(labPages[labPages.indexOf(chapter)-1]);
  labNext.onclick=()=>switchLab(labPages[labPages.indexOf(chapter)+1]);
  lab.onclose=()=>{if(!lab.open)pauseBook();};
  $('.brand',lab).onclick=e=>{e.preventDefault();lab.close();};

  all('[data-lab]').forEach(b=>b.onclick=()=>openLab(b.dataset.lab,b.closest('.sim-links')?'sim':'real'));
  function resumeBookmark(){
    const id=location.hash.slice(1);
    if(id==='overview'){history.replaceState(null,'','#method');method.scrollIntoView({behavior:'instant'});return;}
    if(id==='robotwin'){enterSimulation(true);return;}
    if(openAgentLink(id))return;
    if(['attribution','replay','takeover','cleaning','abstract','bibtex'].includes(id)){
      const landing=id==='abstract'||id==='bibtex'?'#paper':'#method';
      $(landing).scrollIntoView({behavior:'instant'});
      openLab(id==='bibtex'?'paper':id);
    }
  }
  addEventListener('hashchange',resumeBookmark);
  resumeBookmark();
})();

