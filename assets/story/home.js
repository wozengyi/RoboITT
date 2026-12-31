(() => {
  'use strict';
  const $ = (q, el = document) => el.querySelector(q);
  const all = (q, el = document) => Array.from(el.querySelectorAll(q));
  const prefix = 'assets/pairs/';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, a=0, b=1) => Math.max(a, Math.min(b, n));
  const clock = n => Math.floor(n/60) + ':' + String(Math.floor(n%60)).padStart(2,'0');
  const go = top => scrollTo({top:Math.round(top),behavior:motion.matches ? 'instant':'smooth'});
  const icon = (button, paused, name) => {
    $('use',button).setAttribute('href',paused ? '#play':'#pause');
    button.title = (paused ? 'Play ' : 'Pause ')+name;
    button.setAttribute('aria-label',button.title);
  };
  const tasks = [
    {id:'peg',name:'Peg insertion',camera:2,cues:[4,4.1],
     notes:['The gripper picks up the wooden cylinder and lowers it into the hole.',
            'The cylinder stays on the table. The gripper reopens, realigns and inserts it.'],
     pair:['The first grasp lifts the cylinder.','The fingers close on air, then realign and try again.']},
    {id:'headphones',name:'Headphones',camera:2,recoveryCamera:1,cues:[4.7,3.5],
     notes:['The robot lifts the headphones and lowers the headband onto the stand.',
            'The headphones slip back onto the table. The robot adjusts its grip and lifts them again.'],
     pair:['One lift carries the headphones to the stand.','The headphones slip. The gripper finds a new hold.']},
    {id:'blocks',name:'Building blocks',camera:2,cues:[15.5,38],
     notes:['The robot fits the roof onto the house and stands the tree beside it.',
            'The tree tips over. The gripper turns, picks it up and sets it upright.'],
     pair:['The tree stays upright on release.','The tree tips over. The robot picks it up and resets it.']},
    {id:'drawer',name:'Drawer retrieval',camera:1,cues:[13.5,57.5],
     notes:['The robot opens the drawer, lifts out the rack and slides the drawer shut.',
            'After several attempts the gripper catches the right edge of the rack and lifts it clear.'],
     pair:['The gripper takes hold and lifts the rack.','The gripper shifts to the edge for a firmer hold.']},
    {id:'cassette',name:'Cassette player',camera:1,cues:[11,19.2],
     notes:['The robot inserts the cassette, closes the door and presses Play.',
            'The cassette leans against the opening. The gripper nudges it upright so it slides in.'],
     pair:['The cassette slides straight into the slot.','The gripper straightens the tilted cassette.']}
  ];
  const modes = ['Proactive','Reactive'], modeFiles = ['smooth','recovery'];
  const preferredView = (i,mode)=>mode && tasks[i].recoveryCamera || tasks[i].camera;
  const pair = $('#pair-modal'), film = $('#film');
  const obstructed = () => document.hidden || !!document.querySelector("dialog[open]");
  const playQuietly = v => { if (v.paused) v.play().catch(()=>{}); };

  // One silent loop supplies every moving tile. Each simulation opens the
  // paired trial from the same task, seed and handoff as its preview.
  const hero=$('#top'),poster=$('#poster'),atlas=$('#atlas'),wall=$('#mosaic');
  const ctx=wall.getContext('2d',{alpha:false}),wallToggle=$('#wall-toggle');
  const spots=all('.spotlights button');
  const tiles=spots.map(b=>$('canvas',b).getContext('2d',{alpha:false}));
  const cell=id=>[(id%10)*192,Math.floor(id/10)*120,192,120];
  // The last two rows of wall-tasks contain six 320 × 240 previews each.
  const simSlots=[
    'stack_blocks_three','place_bread_basket','handover_mic',
    'hanging_mug','stack_bowls_two','click_bell',
    'stamp_seal','place_bread_skillet','place_phone_stand',
    'rotate_qrcode','scan_object','turn_switch'
  ];
  const featured=spots.map(b=>b.dataset.sim||tasks[Number(b.dataset.pair)].id);
  // Keep the contact point in view when the tile is wider than the film.
  const focalY={stack_blocks_three:.73,stack_bowls_two:.63,click_bell:.86,
    place_bread_basket:.8,rotate_qrcode:.75,handover_mic:.24};
  const tileY=spots.map(b=>focalY[b.dataset.sim]??(b.dataset.cell==='40' ? .85 : .5));
  const cropRects=spots.map(b=>{
    if(b.dataset.sim){
      const slot=simSlots.indexOf(b.dataset.sim);
      return [(slot%6)*320,1440+Math.floor(slot/6)*240,320,240];
    }
    if(b.hasAttribute('data-cell'))return cell(Number(b.dataset.cell));
    return [384*Number(b.dataset.pair),1200,384,240];
  });
  // Background cell IDs, grouped by task so neighboring angles stay distinct.
  const wallGroups={
    peg:[1,4,18,20,22,26,40,42,44,46,48,62,64,66,70,86,88,90],
    headphones:[9,12,14,15,29,38,54,57,60,76,82,84,98,99],
    blocks:[2,16,17,19,21,23,37,43,45,63,65,79,81,85],
    drawer:[3,7,11,25,27,31,47,49,55,69,71,89,91,93,95],
    cassette:[5,8,10,13,28,30,32,34,36,53,72,74,77,94,97],
    stack_blocks_three:[0,59],
    place_bread_basket:[39,75],
    handover_mic:[56,92],
    hanging_mug:[33,68],
    stack_bowls_two:[51,83],
    click_bell:[6,61],
    stamp_seal:[41,78],
    place_bread_skillet:[58,96],
    place_phone_stand:[35,73],
    rotate_qrcode:[52,87],
    scan_object:[24,67],
    turn_switch:[50,80]
  };
  const buffer=document.createElement('canvas');
  buffer.width=1920;buffer.height=1920;
  const source=buffer.getContext('2d',{alpha:false});
  let rects=[],onWall=false,pauseWall=motion.matches||!!navigator.connection?.saveData;
  let hasFrame=false,wallPending=false,drawRequest=0;
  function composition(w,h){
    const ratio=w/h,phone=matchMedia("(max-width:600px), (max-width:760px) and (max-aspect-ratio:11/10)").matches;
    const landscape=!phone&&h<=560;
    const portrait=!phone&&!landscape&&ratio<1.22;
    const frames=[];
    const slot=(x,y,width,height)=>{
      const W=w*width/100,H=h*height/100;
      frames.push([Math.round(w*x/100-W/2),Math.round(h*y/100-H/2),Math.round(W),Math.round(H)]);
    };
    const pair=(x,y,width,height)=>{slot(x,y,width,height);slot(100-x,y,width,height);};
    // Keep the five named tasks in their larger slots on every layout.
    if(phone){
      // Leave a clear band for the paper title immediately below the player.
      pair(17.2,16.1,29.6,9.9);
      pair(17.2,85.1,29.6,10.1);
      slot(50,16.1,29.6,9.9);
      for(const x of [9.6,25.8,42])pair(x,25.2,14.45,6.4);
      pair(42,85.1,14.45,8.25);
      pair(19.5,95,14.25,7.4);
      pair(35.5,95,14.25,7.4);
    }else if(portrait){
      pair(15.1,25.5,25.3,12.6);
      pair(15.1,82.9,24.2,11.3);
      slot(50,20,23.2,13.4);
      pair(10.2,39.1,15.2,9.6);
      pair(12,13.4,13.9,7.3);
      pair(31,14,11.6,7.1);
      pair(10.4,52.5,16.8,10.2);
      pair(9.6,66.2,14.8,8.7);
      pair(35.8,86.8,12.8,7.8);
    }else{
      pair(14.6,31.4,16.6,16.2);
      pair(landscape?13.4:14.6,landscape?75.5:74.9,16.6,landscape?14.3:16.2);
      slot(50,19.9,16.1,15);
      pair(6.9,47.6,11.65,12.2);
      pair(6.6,16.3,9.7,9.6);
      pair(31.2,19.4,11.3,12.1);
      pair(18.7,52.8,9.7,11.6);
      pair(5.8,60.3,8.85,9.4);
      pair(25,89.8,10.6,10.6);
    }
    hero.dataset.layout=phone?'phone':portrait?'portrait':landscape?'landscape':'wide';
    return frames;
  }
  function layoutWall(){
    const box=hero.getBoundingClientRect(),w=box.width,h=box.height;
    if(w<1||h<1)return;
    const slots=composition(w,h),layout=hero.dataset.layout;
    const [cols,rows]=({wide:[21,14],portrait:[15,18],phone:[10,19],landscape:[18,12]})[layout];
    const scale=Math.min(devicePixelRatio||1,1.7,Math.max(.6,2350/w));
    wall.width=Math.round(w*scale);wall.height=Math.round(h*scale);
    const cw=w/cols,ch=h/rows,gutter=w<=700?1.4:2;
    // Balance all 100 angles at layout time. Each task gets a turn in
    // proportion to its clip count, including 24 clips from RoboTwin.
    const groups=Object.entries(wallGroups).map(([key,cells])=>({key,cells,credit:0,used:0}));
    const grid=[];
    rects=[];
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const x=c*cw,y=r*ch,p=r*cols+c;
      if(slots.some(([l,t,a,b])=>x>=l&&y>=t&&x+cw<=l+a&&y+ch<=t+b))continue;
      const avoid=new Set([grid[p-cols]]);
      if(c>0){avoid.add(grid[p-1]);avoid.add(grid[p-cols-1]);}
      if(c+1<cols)avoid.add(grid[p-cols+1]);
      slots.forEach(([l,t,a,b],i)=>{
        if(x+cw*1.5>l&&x<l+a+cw*.5&&y+ch*1.5>t&&y<t+b+ch*.5)avoid.add(featured[i]);
      });
      let chosen;
      for(const group of groups){
        group.credit+=group.cells.length;
        if(!avoid.has(group.key)&&(!chosen||group.credit>chosen.credit))chosen=group;
      }
      chosen.credit-=100;
      grid[p]=chosen.key;
      const id=chosen.cells[chosen.used++%chosen.cells.length];
      const x0=Math.round(x*scale),y0=Math.round(y*scale);
      rects.push([...cell(id),x0,y0,Math.round((x+cw-gutter)*scale)-x0,Math.round((y+ch-gutter)*scale)-y0]);
    }
    slots.forEach(([left,top,width,height],i)=>{
      Object.assign(spots[i].style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      tiles[i].canvas.width=Math.round(width*scale);tiles[i].canvas.height=Math.round(height*scale);
    });
    paintWall();
  }
  function cover(context,sx,sy,sw,sh,dx,dy,dw,dh,alignY=.5){
    if(dw<1||dh<1)return;
    const factor=Math.min(sw/dw,sh/dh);
    const rw=dw*factor,rh=dh*factor;
    context.drawImage(buffer,sx+(sw-rw)*.5,sy+(sh-rh)*alignY,rw,rh,dx,dy,dw,dh);
  }
  function paintWall(){
    const image=hasFrame&&atlas.readyState>=2?atlas:poster;
    if(image===poster&&!poster.naturalWidth)return;
    source.drawImage(image,0,0,buffer.width,buffer.height);
    ctx.fillStyle='#faf8f3';ctx.fillRect(0,0,wall.width,wall.height);
    for(const box of rects)cover(ctx,...box);
    tiles.forEach((t,i)=>cover(t,...cropRects[i],0,0,t.canvas.width,t.canvas.height,tileY[i]));
  }

  function followWall(){
    if(wallPending || atlas.paused || !onWall || pauseWall || obstructed())return;
    wallPending=true;
    const advance=()=>{
      wallPending=false;
      if(!onWall || obstructed() || pauseWall)return;
      hasFrame=true; paintWall(); followWall();
    };
    if(atlas.requestVideoFrameCallback)atlas.requestVideoFrameCallback(advance);
    else drawRequest=requestAnimationFrame(advance);
  }
  function syncWall() {
    hero.classList.toggle('is-playing',onWall && !pauseWall && !obstructed());
    icon(wallToggle,pauseWall,'video wall');
    if(!onWall || pauseWall || obstructed()){
      atlas.pause();
      if(drawRequest){cancelAnimationFrame(drawRequest);drawRequest=0;wallPending=false;}
      return;
    }
    if(!atlas.getAttribute('src'))atlas.src='assets/story/wall-tasks.mp4';
    if(!atlas.paused)return;
    atlas.play().then(followWall).catch(e=>{
      if(e.name==='NotAllowedError'){
        pauseWall=true; syncWall();
      }
    });
  }
  wallToggle.onclick=()=>{pauseWall=!pauseWall;syncWall();};
  atlas.onplaying=followWall;
  poster.addEventListener('load',paintWall);
  new ResizeObserver(layoutWall).observe(hero);
  new IntersectionObserver(([entry])=>{
    onWall=entry.intersectionRatio>=.01;syncWall();
  },{threshold:.01}).observe(hero);
  layoutWall();

  motion.addEventListener('change',()=>{pauseWall=motion.matches;syncWall();});
  const dialogObserver=new MutationObserver(syncWall);
  all('dialog').forEach(el=>dialogObserver.observe(el,{attributes:true,attributeFilter:['open']}));

  // Full demos. Each trial has its own clock; switching cameras seeks
  // to the same instant in that trial. New tasks start at their first frame.
  const demo=$('#demo'), demoButtons=$('.task-list'), camera=$('#camera'), startDemo=$('.start-demo');
  const shots=all('.modes button'), moment=$('#moment');
  let taskIndex=-1, modeIndex=0, savedTimes=[0,0], wantedTime=0, demoVersion=0;
  let chosenView=null;
  const shortNames=['Peg','Headset','Blocks','Drawer','Cassette'];
  tasks.forEach(({name,id},i)=>{
    const b=document.createElement('button');
    b.innerHTML='<img loading="lazy" src="'+prefix+id+'.jpg" width="448" height="252" alt=""><span class="full-label">'+name+'</span><span class="short-label">'+shortNames[i]+'</span><svg aria-hidden="true"><use href="#right"/></svg>';
    b.setAttribute('aria-label',name);
    b.setAttribute('aria-controls','demo'); b.dataset.demo=id;
    b.onclick=()=>{
      if(i===taskIndex)return;
      selectDemo(i,modeIndex,preferredView(i,modeIndex),true);
      history.replaceState(null,'','#task-'+id);
    };
    demoButtons.append(b);
  });
  function startTrial(at) {
    if(at!=null){wantedTime=at;demo.currentTime=at;}
    startDemo.hidden=true;demo.controls=true;
    const version=demoVersion;
    demo.play().catch(e=>{
      if(version===demoVersion && e.name!=='AbortError')startDemo.hidden=false;
    });
  }
  function selectDemo(i,mode,angle,resume=false) {
    const task=tasks[i];
    const sameTask=taskIndex===i;
    if(sameTask) savedTimes[modeIndex]=demo.ended?0:demo.readyState?demo.currentTime:wantedTime;
    else { savedTimes=[0,0]; chosenView=null; }
    taskIndex=i; modeIndex=mode;
    const version=++demoVersion;
    wantedTime=savedTimes[modeIndex];
    const file=task.id+'-'+modeFiles[mode]+'-'+angle;
    const pick=demoButtons.children[i];
    for(const button of demoButtons.children)button.setAttribute('aria-pressed',String(button===pick));
    shots.forEach((s,j)=>s.setAttribute('aria-pressed',String(j===mode)));
    camera.value=String(angle);
    const description=[task.name,modes[mode],camera.selectedOptions[0].textContent].join(', ');
    demo.setAttribute('aria-label',description);
    startDemo.setAttribute('aria-label','Play '+description);
    $('.demo-screen').classList.toggle('wide',angle===2 && (i===0 || i===3 || (i===4 && mode===1)));
    const vertical=angle===2 && ((i===1 && mode===1)||(i===4 && !mode));
    $('.demo-screen').classList.toggle('vertical',vertical);
    $('#demo-note').textContent=task.notes[mode];
    $('time',moment).textContent=clock(task.cues[mode]);
    demo.pause();
    demo.controls=resume || wantedTime>0;
    startDemo.hidden=demo.controls;
    demo.preload=resume || wantedTime>0?'auto':'none';
    demo.poster='assets/views/'+file+'.webp';
    demo.onloadedmetadata=()=>{
      if(version!==demoVersion)return;
      if(wantedTime>0)demo.currentTime=Math.min(wantedTime,demo.duration-.09);
    };
    demo.src='assets/home-5/media/views/'+file+'.mp4';
    if(resume)startTrial();
  }
  demo.addEventListener('play',()=>{demo.controls=true;startDemo.hidden=true;});
  demo.addEventListener('error',()=>{
    $('#demo-note').textContent='This recording could not be loaded. Try a different camera view.';
    startDemo.hidden=true;
  });
  startDemo.onclick=()=>startTrial();
  demo.addEventListener('click',()=>{if(!demo.controls)startTrial();});
  camera.onchange=()=>{
    chosenView=Number(camera.value);
    selectDemo(taskIndex,modeIndex,chosenView,!demo.paused);
  };
  shots.forEach((s,i)=>s.onclick=()=>{
    if(modeIndex!==i)selectDemo(taskIndex,i,chosenView??preferredView(taskIndex,i),!demo.paused || !startDemo.hidden);
  });
  moment.onclick=()=>startTrial(tasks[taskIndex].cues[modeIndex]);
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)demo.pause();}).observe(demo);

  // Native dialogs provide focus containment, Escape and focus restoration.
  const filmVideo=$('#film-video');
  function present(dialog) {
    if(dialog!==film)filmVideo.pause();
    demo.pause(); dialog.showModal(); syncWall();
  }
  for(const dialog of [film,pair]){
    $('.close',dialog).onclick=()=>dialog.close();
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{syncWall();});
  }
  // One media element keeps the playhead, volume and chosen stream when
  // the viewer moves between the abstract and the hero's film dialog.
  const inlinePlayer=$('#inline-player'), popupPlayer=$('#popup-player');
  const filmStart=$('#play-project');
  function putFilmIn(container) {
    if(filmVideo.parentElement===container)return;
    if(container.moveBefore)container.moveBefore(filmVideo,null);
    else container.append(filmVideo);
  }
  function playFilm() {
    filmStart.hidden=true;
    filmVideo.controls=true;
    if(!filmVideo.getAttribute('src')){
      const desktop=matchMedia('(min-width: 961px) and (pointer:fine)').matches;
      filmVideo.src=desktop && !navigator.connection?.saveData
        ? filmVideo.dataset.desktop : filmVideo.dataset.mobile;
    }
    // The native controls remain available if a browser blocks playback.
    filmVideo.play().catch(()=>{});
  }
  function watch() {
    putFilmIn(popupPlayer);
    if(!film.open)present(film);
    playFilm();
  }
  filmStart.onclick=()=>{
    playFilm();
    filmVideo.focus({preventScroll:true});
  };
  $('#play-deck-film').onclick=watch;
  film.onclose=()=>{
    if(film.open)return;
    filmVideo.pause();
    putFilmIn(inlinePlayer);
    if(location.hash==='#film')history.replaceState(null,'','#top');
  };
  filmVideo.addEventListener('error',()=>{
    const mobile=new URL(filmVideo.dataset.mobile,document.baseURI).href;
    if(filmVideo.src && filmVideo.src!==mobile){
      filmVideo.src=mobile;
      filmVideo.play().catch(()=>{});
    }
  });
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting && !film.open && !document.fullscreenElement &&
       !filmVideo.webkitDisplayingFullscreen && document.pictureInPictureElement!==filmVideo)filmVideo.pause();
  }).observe(inlinePlayer);
  document.addEventListener('play',e=>{
    if(e.target!==filmVideo && e.target!==atlas && !filmVideo.paused)filmVideo.pause();
  },true);
  const clips=all('.pair-grid video'), compareToggle=$('#pair-toggle'), seek=$('#pair-seek'), status=$('.status',pair);
  let pairIndex=0, wantsPair=false, dragging=false, animation=0, generation=0, duration=0;
  function setTime(t) {
    for(const clip of clips){
      if(clip.readyState>0)clip.currentTime=clamp(t,0,Math.max(0,clip.duration-.04));
    }
    updatePosition(t);
  }
  function updatePosition(t) {
    const progress=duration?clamp(t/duration):0;
    seek.value=Math.round(progress*1000);
    seek.style.setProperty('--played',progress*100+'%');
    $('#pair-time').textContent=clock(t)+' / '+clock(Math.round(duration));
    seek.setAttribute('aria-valuetext',clock(t)+' of '+clock(Math.round(duration)));
  }
  function pauseClips() {
    cancelAnimationFrame(animation);
    clips.forEach(v=>v.pause());
  }
  function pairFrame() {
    if(!wantsPair || !pair.open || document.hidden || dragging)return;
    const [a,b]=clips;
    if(duration && !a.seeking && !b.seeking){
      if(a.ended || b.ended || a.currentTime>=duration-.035){
        setTime(0);
        for(const v of clips)playQuietly(v);
      } else if(Math.abs(a.currentTime-b.currentTime)>.11 && a.readyState>=3 && b.readyState>=3){
        b.currentTime=a.currentTime;
      }
      updatePosition(a.currentTime);
    }
    animation=requestAnimationFrame(pairFrame);
  }
  function runPair() {
    cancelAnimationFrame(animation);
    icon(compareToggle,!wantsPair,'both videos');
    if(!wantsPair || dragging || !pair.open || document.hidden){pauseClips();return;}
    if(!duration)return;
    const ticket=generation;
    Promise.all(clips.map(v=>v.play())).catch(e=>{
      if(ticket===generation && e.name!=='AbortError'){
        wantsPair=false; pauseClips(); icon(compareToggle,true,'both videos');
      }
    });
    pairFrame();
  }
  function openPair(index) {
    generation++; pauseClips(); dragging=false;
    pairIndex=(index+tasks.length)%tasks.length;
    const task=tasks[pairIndex],ticket=generation;
    if(!pair.open)present(pair);
    $('#pair-title').textContent=task.name;
    $('#counter').textContent='0'+(pairIndex+1)+' / 05';
    status.textContent='';
    wantsPair=true;
    seek.disabled=true;
    duration=0; updatePosition(0);
    icon(compareToggle,false,'both videos');
    let loaded=0;
    clips.forEach((v,i)=>{
      const path=prefix+task.id+'-'+modeFiles[i];
      v.setAttribute('aria-label',task.name+', '+modes[i]+' excerpt');
      v.nextElementSibling.textContent=task.pair[i];
      v.poster=path+'.jpg';
      v.onloadedmetadata=()=>{
        if(ticket!==generation || ++loaded!==2)return;
        duration=Math.min(...clips.map(el=>el.duration));
        seek.disabled=false; updatePosition(0);runPair();
      };
      v.onerror=()=>{
        if(ticket!==generation)return;
        wantsPair=false;runPair();status.textContent='Could not load the comparison. Open the full demo to watch the original trials.';
      };
      v.preload='auto'; v.src=path+'.mp4';
    });
  }
  compareToggle.onclick=()=>{wantsPair=!wantsPair;runPair();};
  seek.onpointerdown=()=>{dragging=true;pauseClips();};
  seek.oninput=()=>{if(duration)setTime(duration*Number(seek.value)/1000);};
  function releaseSeek(){
    if(!dragging)return;
    dragging=false;runPair();
  }
  window.addEventListener('pointerup',releaseSeek);
  window.addEventListener('pointercancel',releaseSeek);
  seek.addEventListener('blur',releaseSeek);
  all('[data-pair]').forEach(b=>b.onclick=()=>openPair(Number(b.dataset.pair)));
  $('#compare-task').onclick=()=>openPair(taskIndex);
  all('[data-move]').forEach(b=>b.onclick=()=>openPair(pairIndex+Number(b.dataset.move)));
  pair.onclose=()=>{if(pair.open)return;generation++;wantsPair=false;dragging=false;pauseClips();};
  pair.onkeydown=e=>{
    if(e.target===seek)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();openPair(pairIndex+(e.key==='ArrowLeft'?-1:1));
    }
  };
  $('#full-trial').onclick=()=>{
    const nextTask=tasks[pairIndex];
    pair.close();
    const fromWall=scrollY<hero.offsetHeight;
    const target='#task-'+nextTask.id;
    if(location.hash!==target){
      if(fromWall)history.pushState(null,'',target);
      else history.replaceState(null,'',target);
    }
    $('#tasks').scrollIntoView({behavior:'instant'});
    selectDemo(pairIndex,0,chosenView!==null && taskIndex===pairIndex ? chosenView : nextTask.camera,true);
    demoButtons.children[pairIndex].focus({preventScroll:true});
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){demo.pause();filmVideo.pause();}
    syncWall();runPair();
  });

  // Full recording and film bookmarks.
  function route() {
    const id=location.hash.slice(1);
    const index=tasks.findIndex(t=>id==='task-'+t.id);
    if(index>=0){
      chosenView=null;
      selectDemo(index,0,tasks[index].camera);
      $('#tasks').scrollIntoView({behavior:'instant'});
    } else if(id==='film'){
      watch();
    }
  }
  selectDemo(0,0,tasks[0].camera);
  route();
  addEventListener('hashchange',route);
  all('a[href="#top"],a[href="#method"],a[href="#tasks"]').forEach(a=>a.onclick=e=>{
    if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    if(location.hash!==a.hash)history.pushState(null,'',a.hash);
    if(!e.detail){
      const first=a.hash==='#top'?$('.bar .brand'):a.hash==='#method'?$('#method [data-chapter]'):demoButtons.children[taskIndex];
      first.focus({preventScroll:true});
    }
    go($(a.hash).offsetTop);
  });
})();

(() => {
  const root=document.getElementById('citation');
  const formats=[...root.querySelectorAll('.cite-formats button')];
  const copy=root.querySelector('#copy-reference'),label=copy.querySelector('span');
  let selected=formats[0],reset;
  const source=btn=>document.getElementById(btn.getAttribute('aria-controls'));
  function show(btn){
    selected=btn;
    clearTimeout(reset);
    for(const format of formats){
      format.setAttribute('aria-pressed',String(format===btn));
      source(format).hidden=format!==btn;
    }
    label.textContent=btn===formats[0]?'Copy BibTeX':'Copy citation';
  }
  for(const btn of formats)btn.onclick=()=>show(btn);
  copy.onclick=async()=>{
    const btn=selected,entry=source(btn);
    clearTimeout(reset);
    let message='Copied';
    try{await navigator.clipboard.writeText(entry.textContent.trim());}
    catch{
      if(selected!==btn)return;
      const range=document.createRange(),selection=getSelection();
      range.selectNodeContents(entry);
      selection.removeAllRanges();selection.addRange(range);
      let ok=false;
      try{ok=document.execCommand('copy');}catch{}
      if(ok)selection.removeAllRanges();
      else message='Select & copy';
    }
    if(selected!==btn)return;
    label.textContent=message;
    reset=setTimeout(()=>show(selected),2100);
  };
})();
