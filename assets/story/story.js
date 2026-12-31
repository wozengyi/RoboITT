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
    all('main video').forEach(v=>v.pause());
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
    css.textContent=['video[src*="/media/lab/"]','video[src*="/media/pnp/"]','video[src*="/media/platform/"][src$="-detail.mp4"]','video[src*="/media/platform/"][src$="-stereo.mp4"]'].join(',')+'{filter:url("#mat-green")!important;}';
    doc.head.append(css);
  }
  matchMat(document);


  const allTasks={peg:'Peg insertion',guaerji:'Headphones',jimu:'Building blocks',retrieve:'Drawer retrieval',cidaiji:'Cassette player'};
  const shortNames={handover_mic:'Mic handover',place_bread_skillet:'Bread in pan',rotate_qrcode:'QR rotation'};
  const taskName=k=>allTasks[k]||shortNames[k]||sims[k]?.name;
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


  // Every comparison reel is a single synchronized two-panel recording.
  // Each side uses the same scene seed, parent episode and takeover step.
  const sims=window.robotsInSim, sim=$('#sim-video'),simSelect=$('#sim-select');
  const simPlayer=$('#sim-player'),simModal=$('#sim-modal');
  const canvases=all('.compare-view canvas'),views=canvases.map(c=>c.getContext('2d',{alpha:false}));
  const simToggle=$('#sim-toggle'),simSeek=$('#sim-seek'),simSides=all('[data-side]');
  const round=$('#round-video'),roundSelect=$('#round-select'),roundButtons=all('[data-round]');
  let simKey='',simSide=1,meta,simFrame=0,simVersion=0,simPoster;
  let roundKey='',roundView=0;
  // Film cuts and evaluation aggregates have separate provenance. The five-
  // task view follows the film clock, and clips only carry observed outcomes.
  const measured=JSON.parse($('#training-data').textContent);
  const aggregateSeries=measured.series,realFolder='assets/story/real-updates/';
  const policyPair=$('.training-pair'),ratePanel=$('#policy-rates'),roundNames=$('#real-names');
  const realOpts=document.createElement('optgroup'),simOpts=document.createElement('optgroup');
  realOpts.label='Real robot';simOpts.label='RoboTwin';
  const filmedTasks=new Map(measured.items.map(item=>['real-'+item.key,item]));
  realOpts.append(new Option('Five real tasks','five'));
  for(const [key,item]of filmedTasks)realOpts.append(new Option(item.name,key));
  roundSelect.append(realOpts,simOpts);
  // Each row has its own baseline and the same 0–100% scale.
  // Point positions and their labels come from the same recorded values.
  const trainingStages=['Base','Round 1','Round 2'];
  function mountTrend(host){
    const doc=host.ownerDocument;
    const element=(tag,style,text)=>{
      const el=doc.createElement(tag);
      el.className=style;
      if(text!==undefined)el.textContent=text;
      return el;
    };
    const top=element('div','rate-stages');
    top.append(element('span','rate-scale','0–100%'),...trainingStages.map(name=>element('span','',name)));
    host.replaceChildren(top);
    const lanes=[];
    let selected=null;
    function highlight(target){
      for(const lane of lanes){
        lane.classList.toggle('subdued',!!target&&target!==lane);
        lane.querySelector('button').setAttribute('aria-pressed',String(lane===selected));
      }
    }
    for(const row of aggregateSeries){
      const lane=element('div','rate-lane');
      lane.dataset.series=row.key;
      const key=element('button','rate-key',row.label);
      key.type='button';
      const gain=(row.values[2]-row.values[0]).toFixed(row.key==='real'?0:2);
      key.append(element('span','rate-change',(gain>0?'+':'')+gain+' pp'));
      key.setAttribute('aria-label','Highlight '+row.label+', change of '+gain+' percentage points');
      key.title='Change from base to round 2 in percentage points';
      key.onclick=()=>{selected=selected===lane?null:lane;highlight(selected);};
      key.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(lane);};
      key.onpointerleave=()=>highlight(selected);
      key.onkeydown=e=>{if(e.key==='Escape'&&selected){e.preventDefault();selected=null;highlight(null);}};
      const plot=element('div','rate-plot');
      plot.setAttribute('role','img');
      plot.setAttribute('aria-label',row.label+'. '+trainingStages.map((name,i)=>name+' '+row.values[i]+'%').join(', '));
      const ns='http://www.w3.org/2000/svg';
      const svg=doc.createElementNS(ns,'svg'),line=doc.createElementNS(ns,'polyline');
      const points=row.values.map((v,i)=>(100+200*i)+','+(100-v)).join(' ');
      const trace=element('div','rate-trace');
      if(host===ratePanel){
        for(const pct of row.key==='real'?[0,50,100]:[0,100]){
          const tick=element('span','rate-guide',pct+'%');
          tick.style.bottom=pct+'%';
          tick.setAttribute('aria-hidden','true');
          plot.append(tick);
        }
        if(row.key==='real'){
          const area=element('div','rate-area');
          area.style.clipPath='polygon(16.6667% 100%,'+row.values.map((v,i)=>((i+.5)*100/3)+'% '+(100-v)+'%').join(',')+',83.3333% 100%)';
          trace.append(area);
        }
      }
      svg.setAttribute('viewBox','0 0 600 100');
      svg.setAttribute('preserveAspectRatio','none');
      svg.setAttribute('aria-hidden','true');
      line.setAttribute('vector-effect','non-scaling-stroke');
      line.setAttribute('points',points);
      svg.append(line);
      trace.append(svg);plot.append(trace);
      row.values.forEach((v,i)=>{
        const point=element('span','rate-value',v+'%');
        point.style.left=(i+.5)*100/trainingStages.length+'%';
        point.style.bottom=v+'%';
        point.dataset.roundPoint=i+1;
        plot.append(point);
      });
      lane.append(key,plot);host.append(lane);lanes.push(lane);
    }
    highlight(null);
    if(host===ratePanel)animateRates(host);
  }

  // All settings arrive at the same measured round together. The film's
  // selected round stays independent of the chart's one-time reveal.
  function animateRates(host){
    const replay=document.createElement('button');
    replay.type='button';
    replay.className='rate-replay';
    replay.setAttribute('aria-label','Replay success rates by training round');
    replay.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4 10a8 8 0 1 1 .8 6"/></svg>Replay';
    host.querySelector('.rate-scale').replaceWith(replay);
    const leg=900,hold=340,duration=leg*2+hold,delay=180,steps=[];
    const animate=(node,frames,options)=>{
      const effect=node.animate(frames,{fill:'backwards',...options});
      effect.pause();
      steps.push(effect);
    };
    for(const plot of host.querySelectorAll('.rate-plot')){
      const dots=[...plot.querySelectorAll('.rate-value')];
      const frames=dots.map((dot,i)=>({
        left:dot.style.left,bottom:dot.style.bottom,offset:[0,leg/duration,1][i],easing:'cubic-bezier(.32,0,.26,1)'
      }));
      frames.splice(2,0,{...frames[1],offset:(leg+hold)/duration});
      animate(plot.querySelector('.rate-trace'),frames.map(({left,offset,easing})=>({
        clipPath:'inset(-4px calc(100% - '+left+') -4px -4px)',offset,easing
      })),{delay,duration});
      const bead=document.createElement('i');
      bead.className='rate-bead';
      plot.append(bead);
      animate(bead,frames.map(frame=>({...frame,opacity:1})),{fill:'none',delay,duration});
      dots.slice(1).forEach((dot,i)=>{
        animate(dot,[{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0'}],
          {delay:delay+(i===0?leg:duration)-170,duration:300,easing:'ease-out'});
      });
      animate(plot.parentElement.querySelector('.rate-change'),
        [{opacity:0,translate:'0 4px'},{opacity:1,translate:'0 0'}],
        {delay:delay+duration-50,duration:360,easing:'ease-out'});
    }
    function play(){
      observer.disconnect();
      for(const effect of steps){effect.currentTime=0;effect.play();}
    }
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.intersectionRatio>=.55))play();
    },{threshold:.55});
    replay.onclick=play;
    if(reduced.matches)steps.forEach(effect=>effect.finish());
    else observer.observe(host);
  }
  mountTrend(ratePanel);

  function rateFocus(i){
    const active=String(i);
    if(ratePanel.dataset.focus===active)return;
    ratePanel.dataset.focus=active;
    policyPair.dataset.focus=active;
  }
  function realFilmClock(t){
    if(roundKey!=='five')return;
    if(t*30<measured.starts[0]){rateFocus(0);return;}
    const n=Math.floor(30*t+.001);
    rateFocus(n>=measured.starts[2]?3:n>=measured.starts[1]?2:1);
  }
  function realNames(item){
    const bars=$('#task-counts .trial-bars');
    bars.replaceChildren();roundNames.replaceChildren();
    if(!item){
      for(const task of measured.items){
        const button=document.createElement('button');
        button.textContent=task.label;
        button.setAttribute('aria-label','Show '+task.name);
        button.onclick=()=>updateRounds('real-'+task.key,0,!round.paused);
        roundNames.append(button);
      }
      return;
    }
    // The outcome describes this clip only. The ticks count all trials,
    // grouped by result, without implying the order in which they ran.
    trainingStages.forEach((stage,i)=>{
      const name=document.createElement('div'),result=document.createElement('span');
      result.className=item.outcomes[i].toLowerCase();
      result.textContent=item.outcomes[i];
      name.append(stage,result);roundNames.append(name);
      const cell=document.createElement('div'),value=document.createElement('strong');
      const percent=item.rates[i],hits=Math.round(percent*measured.trials/100);
      const ticks=document.createElement('div');
      value.textContent=percent+'%';
      ticks.className='trial-ticks';
      ticks.style.setProperty('--rate',percent+'%');
      ticks.style.setProperty('--trials',measured.trials);
      cell.setAttribute('aria-label',stage+' '+hits+' of '+measured.trials+' successful trials');
      cell.setAttribute('role','img');
      cell.append(value,hits+' / '+measured.trials,ticks);
      bars.append(cell);
    });
  }
  function setTrainingView(mode){
    const overview=mode==='five',simulated=mode==='sim';
    policyPair.dataset.view=mode;
    $('.policy-row').hidden=!simulated;
    roundNames.hidden=simulated;
    $('#task-counts').hidden=mode!=='task';
    roundButtons[0].hidden=overview;
    $('#round-condition').hidden=mode==='task';
    if(!overview){
      roundButtons[0].lastChild.textContent=simulated?'All runs':'All tasks';
      roundButtons[0].title=simulated?'View all three rounds':'Show five real tasks';
    }
    rateFocus(0);
  }
  function playGallery(k,resume){
    const item=filmedTasks.get(k),version=++runVersion;
    const key=item?.key||'five';
    round.pause();resumeRound=false;
    roundKey=k;roundView=0;roundSelect.value=k;
    setTrainingView(item?'task':'five');realNames(item);
    const take=(key==='blocks'||key==='five')?'?v=tree-14':'';
    round.poster=realFolder+key+'.jpg'+take;
    round.onloadedmetadata=()=>{if(version===runVersion)showClock();};
    round.classList.remove('solo');
    round.preload='metadata';
    round.src=realFolder+key+'.mp4'+take;
    round.setAttribute('aria-label',item?item.name+', three robot runs':'Five tasks per row, from top to bottom: base, round one, round two');
    pressed(roundButtons,-1);
    $('#round-condition').textContent=measured.items.length*measured.trials+' trials per round';
    $('#round-condition').removeAttribute('title');
    $('#round-foot').textContent='';
    roundNames.setAttribute('aria-label',item?'Recorded outcomes':'Real robot tasks');
    roundPosition.value=0;roundPosition.style.setProperty('--at','0%');
    roundClock.textContent=time(0);
    if(resume)playRound();
  }
  let galleryStarted=false;
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting||entry.intersectionRatio<.52||galleryStarted||!filmedTasks.has(roundKey))return;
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
    setTrainingView('sim');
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
    rateFocus(view);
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
  simSides.forEach((b,i)=>b.onclick=()=>{if(i!==simSide)showSim(simKey,i,true);});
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
  all('[data-sim]').forEach(b=>b.onclick=()=>{
    openDialog(simModal);
    showSim(b.dataset.sim,defaultSide(b.dataset.sim),true);
  });
  simModal.onclose=()=>sim.pause();

  roundSelect.onchange=()=>updateRounds(roundSelect.value,0,true);
  roundButtons.forEach((b,i)=>b.onclick=()=>{
    if(filmedTasks.has(roundKey)){updateRounds('five',0,!round.paused);return;}
    if(roundView!==i)updateRounds(roundKey,i,!round.paused);
  });
  updateRounds('real-peg');
  new IntersectionObserver(([e])=>{if(!e.isIntersecting)round.pause();}).observe(round);
  document.addEventListener('play',e=>{
    if(e.target.id==='atlas')return;
    for(const v of [sim,round,$('#demo')])if(e.target!==v&&!v.paused)v.pause();
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){sim.pause();round.pause();}
  });

  // Enlarge the peg example without leaving the walkthrough.
  const mapModal=$('#map-modal'),figureZoom=$('#map-zoom');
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
  let book=null,chapter='',contextKey='',initialRecord='',benchTrial='',benchTask='';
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
        const point=241;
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
    updateNote();
    labFrame.style.visibility='visible';
    win.dispatchEvent(new win.Event('resize'));
    win.scrollTo({top:0,behavior:'instant'});
    $('.modal-content',lab).scrollTop=0;
  }
  function openLab(id){
    initialRecord='recover37';
    contextKey='task4';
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
      book.head.append($('#rates-style').cloneNode());
      // The details panel already lists gains separately.
      const gains=detailPlot.parentElement.querySelector('.result-deltas');
      const realGain=gains?.querySelector('.real-gain');
      if(realGain)gains.prepend(realGain);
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

  all('[data-lab]').forEach(b=>b.onclick=()=>openLab(b.dataset.lab));
  function resumeBookmark(){
    const id=location.hash.slice(1);
    if(id==='overview'){history.replaceState(null,'','#method');$('#method').scrollIntoView({behavior:'instant'});return;}
    if(id==='robotwin'){openLab('robotwin');return;}
    if(['attribution','replay','takeover','cleaning','abstract','bibtex'].includes(id)){
      const landing=id==='abstract'||id==='bibtex'?'#paper':'#method';
      $(landing).scrollIntoView({behavior:'instant'});
      openLab(id==='bibtex'?'paper':id);
    }
  }
  addEventListener('hashchange',resumeBookmark);
  resumeBookmark();
})();

