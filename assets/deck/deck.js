(() => {
  'use strict';
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  const deck=$('#recorder'), audio=$('#stereo'), tape=$('#tape-card'), panel=$('#song-picker');
  const transport=$('#music'),mute=$('#mute-music'),volume=$('#vol'),cue=$('#cue');
  const display=$('.now-playing'),bars=$$('.scope i'),film=$('#film-video'),watch=$('#play-deck-film');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const tracks=[
    {name:'Groove',file:'Groove',duration:69,colors:['#a43b3a','#dd704b','#f0b75c','#713c4c']},
    {name:'Opening Theme',file:'Opening_62s',duration:62,colors:['#c55125','#f0ab56','#287567','#17473f']},
    {name:'Relay · Slow',file:'Relay_Slow',duration:63,colors:['#285469','#7d9caa','#d3ab67','#af7333']},
    {name:'Precision Pulse',file:'Precision_Pulse',duration:70,colors:['#47385c','#927791','#88abb1','#295d61']}
  ];
  const str=n=>String(n).padStart(2,'0');
  const clock=t=>Math.floor(t/60)+':'+str(Math.floor(t%60));
  const message=$('#key-message');
  let timer,idx=0,position=0,lastVolume=45,visible=true,frameRequest=0,ctx,analyser,freq,gain,changeAnimation;
  const clamp=(a,b,c)=>Math.min(c,Math.max(a,b));
  const css=(k,v)=>deck.style.setProperty('--'+k,v);
  function note(t){
    message.textContent=t;message.hidden=false;clearTimeout(timer);
    timer=setTimeout(()=>message.hidden=true,3100);
  }
  // The meter reads the playing audio locally. The page never requests microphone access.
  function startMeter(){
    if(location.protocol==='file:' || !window.AudioContext)return;
    if(!ctx)try{
      ctx=new AudioContext();
      if(ctx.state!=='running'&&!navigator.userActivation?.isActive){
        ctx.close().catch(()=>{});ctx=null;return;
      }
      analyser=ctx.createAnalyser();
      analyser.fftSize=512;analyser.smoothingTimeConstant=.77;analyser.minDecibels=-86;analyser.maxDecibels=-16;
      freq=new Uint8Array(analyser.frequencyBinCount);
      gain=ctx.createGain();
      const node=ctx.createMediaElementSource(audio);
      node.connect(analyser);analyser.connect(gain);gain.connect(ctx.destination);
      volumeUpdate();
    }catch(_){analyser=undefined;}
    if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  }
  function volumeUpdate(){
    const val=Number(volume.value);
    const off=!val||audio.muted;
    if(gain){gain.gain.setTargetAtTime(off?0:val/100,ctx.currentTime,.02);audio.volume=1;}
    else audio.volume=val/100;
    mute.setAttribute('aria-pressed',String(off));
    mute.title=off?'Unmute music':'Mute music';mute.setAttribute('aria-label',mute.title);
    css('angle',(val-50)*2.7+'deg');volume.setAttribute('aria-valuetext',val+'%');
  }
  function applyVol(v){
    volume.value=clamp(0,Math.round(v),100);audio.muted=false;
    if(+volume.value)lastVolume=+volume.value;
    volumeUpdate();
  }
  volume.addEventListener('input',()=>applyVol(+volume.value));
  mute.onclick=()=>{if(+volume.value===0)applyVol(lastVolume);else{audio.muted=!audio.muted;volumeUpdate();}};
  let gesture=null;
  function radial(e){
    const b=volume.getBoundingClientRect();
    const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
    if(Math.hypot(x,y)<b.width*.18)return;
    const angle=Math.atan2(x,-y)*180/Math.PI;
    applyVol(angle/2.7+50);
  }
  volume.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();volume.focus({preventScroll:true});volume.setPointerCapture(e.pointerId);
    gesture=[e.clientX,e.clientY,+volume.value]; 
  });
  volume.addEventListener('pointermove',e=>{
    if(!gesture)return;
    const [x,y,v]=gesture;
    if(Math.abs(e.clientX-x)+Math.abs(e.clientY-y)>2)gesture[3]=true;
    if(gesture[3])applyVol(v+(e.clientX-x+y-e.clientY)*.87);
  });
  volume.addEventListener('pointerup',e=>{if(gesture&&!gesture[3])radial(e);gesture=null;});
  volume.addEventListener('lostpointercapture',()=>gesture=null);
  volume.addEventListener('wheel',e=>{e.preventDefault();applyVol(+volume.value-3*Math.sign(e.deltaY));},{passive:false});
  volumeUpdate();
  function progress(){
    const duration=Number.isFinite(audio.duration)?audio.duration:tracks[idx].duration;
    position=clamp(0,audio.currentTime/duration,1);
    cue.value=position*100;
    cue.setAttribute('aria-valuetext',clock(audio.currentTime)+' of '+clock(duration));
    $('.clock').textContent=clock(audio.currentTime);
    css('progress',position*100+'%');
    css('reelA',54+position*34+'%');css('reelB',88-position*34+'%');
    if(!reduced.matches||audio.paused)css('spin',audio.currentTime*114+'deg');
  }
  cue.addEventListener('input',()=>{if(Number.isFinite(audio.duration))audio.currentTime=+cue.value/100*audio.duration;progress();});
  function animate(){
    frameRequest=0;
    if(audio.paused||document.hidden||!visible||reduced.matches)return;
    css('spin',audio.currentTime*114+'deg');
    if(analyser)analyser.getByteFrequencyData(freq);
    let bass=0;
    const bins=[1,2,3,5,7,11,17,26,40,70];
    bars.forEach((bar,i)=>{
      let k=0;
      if(analyser){
        for(let n=bins[i];n<bins[i+1];n++)k=Math.max(k,freq[n]/255);
      }else k=.47+.36*Math.sin(audio.currentTime*5+i*1.5);
      if(i<2)bass+=k/2;
      bar.style.height=(9+87*k)+'%';
    });
    css('power',bass);
    frameRequest=requestAnimationFrame(animate);
  }
  function transportState(){
    const play=!audio.paused;
    deck.classList.toggle('running',play);
    transport.title=play?'Pause music':'Play music';transport.setAttribute('aria-label',transport.title);
    transport.querySelector('use').setAttribute('href',play?'#pause':'#play');
    transport.querySelector('span').textContent=play?'Pause':'Music';
    if(frameRequest)cancelAnimationFrame(frameRequest);
    frameRequest=0;
    if(play)animate();
    else {
      css('power',0);
      bars.forEach(b=>b.style.removeProperty('height'));
    }
  }
  function play(){
    film.pause();startMeter();
    audio.play().catch(e=>{if(e.name!=='AbortError')note('Press Music to start playback.');});
  }
  function choose(next){
    const changed=idx!==next;
    idx=next;
    const song=tracks[idx];
    if(changed){
      audio.src='assets/deck/'+song.file+'.mp3';
      if(!reduced.matches){
        changeAnimation?.cancel();
        changeAnimation=tape.animate([
          {transform:'rotateX(0)'},{transform:'rotateX(-29deg)',offset:.4},
          {transform:'rotateX(-4deg)',offset:.8},{transform:'rotateX(0)'}
        ],{duration:530,easing:'ease-in-out'});
      }
    }
    updateTrackDisplay();
    play();
  }
  function updateTrackDisplay(){
    const song=tracks[idx];
    $('.tune').textContent=song.name;
    $('.stripes').style.background='linear-gradient('+song.colors.map((c,i)=>c+' '+[0,31,59,86][i]+'% '+[31,59,86,100][i]+'%').join(',')+')';
    display.setAttribute('aria-label','Select music, '+song.name);
    $$('.songs button').forEach((b,i)=>b.setAttribute('aria-current',String(i===idx)));
    progress();
  }
  tracks.forEach((s,i)=>{
    const b=document.createElement('button'),t=document.createElement('time');
    b.textContent=s.name;t.textContent=clock(s.duration);b.append(t);
    b.style.setProperty('--stripe',s.colors[0]);b.setAttribute('aria-current',String(i===0));
    b.onclick=()=>{panel.close();choose(i);};
    $('.songs').append(b);
  });
  $$('[data-choose]').forEach(b=>b.onclick=()=>{panel.showModal();$('.songs button[aria-current=true]').focus();});
  panel.querySelector('.round').onclick=()=>panel.close();
  panel.addEventListener('click',e=>{if(e.target===panel&&!(e.clientX>panel.getBoundingClientRect().left&&e.clientX<panel.getBoundingClientRect().right&&e.clientY>panel.getBoundingClientRect().top&&e.clientY<panel.getBoundingClientRect().bottom))panel.close();});
  $('#prev-song').onclick=()=>choose((idx+tracks.length-1)%tracks.length);
  $('#next-song').onclick=()=>choose((idx+1)%tracks.length);
  transport.onclick=()=>audio.paused?play():audio.pause();
  audio.addEventListener('play',transportState);
  audio.addEventListener('pause',transportState);
  audio.addEventListener('loadedmetadata',progress);
  audio.addEventListener('timeupdate',progress);
  audio.addEventListener('ended',()=>{if(idx<tracks.length-1)choose(idx+1);else{audio.currentTime=0;transportState();}});
  audio.addEventListener('error',()=>note('This track could not be loaded.'));
  document.addEventListener('visibilitychange',transportState);
  reduced.addEventListener('change',transportState);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;transportState();}).observe(deck);
  updateTrackDisplay();
  const welcome=new IntersectionObserver(([e])=>{
    if(e.intersectionRatio<.32)return;
    welcome.disconnect();
    if(reduced.matches||!audio.paused)return;
    bars.forEach((b,i)=>b.animate([{transform:'scaleY(.1)'},{transform:'scaleY(1.25)'},{transform:'scaleY(1)'}],{delay:80+i*56,duration:470,easing:'ease-out'}));
    $$('.hub').forEach(el=>el.animate([{rotate:'-85deg'},{rotate:'0deg'}],{duration:1200,easing:'cubic-bezier(.25,.7,.3,1)'}));
  },{threshold:.32});
  welcome.observe(deck);
  const sels=$$('.bookmarks select');
  function focusFilm(sec,fromDialog){
    audio.pause();
    if(fromDialog){if(!$('#film').open)watch.click();}
    else if(!$('#play-project').hidden)$('#play-project').click();
    const seek=()=>{
      film.currentTime=sec;film.play().catch(()=>{});
    };
    if(film.readyState>=1)seek();else film.addEventListener('loadedmetadata',seek,{once:true});
  }
  for(const s of sels)s.addEventListener('change',()=>{if(s.value!=='')focusFilm(+s.value,!!s.closest('dialog'));});
  film.addEventListener('timeupdate',()=>{
    for(const s of sels){
      if(document.activeElement===s)continue;
      let n=1;
      while(n+1<s.options.length&&+s.options[n+1].value<=film.currentTime+.0001)n++;
      if(s.selectedIndex!==n&&!film.paused)s.selectedIndex=n;
    }
  });
  $('.fullscreen-film').onclick=()=>watch.click();
  watch.addEventListener('click',()=>audio.pause(),true);
  document.addEventListener('play',e=>{if(e.target instanceof HTMLVideoElement&&!e.target.muted)audio.pause();},true);
  $$('.panel-keys .ivory:not(:disabled)').forEach(el=>el.addEventListener('click',()=>{
    el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),140);
  }));
  // Do not start a soundtrack on a deep link into a film or experiment.
  const entry=()=>!location.hash||['#top','#cassette'].includes(location.hash);
  let waiting=false;
  function cancelAutostart(){
    waiting=false;
    delete deck.dataset.autoplay;
    document.removeEventListener('click',unlock);
  }
  function unlock(e){
    if(!waiting||!e.isTrusted||!e.target.closest('#top')||e.target.closest('button,a,video,input,select,dialog'))return;
    cancelAutostart();
    if(audio.paused&&film.paused&&!$('dialog[open]'))play();
  }
  audio.addEventListener('playing',()=>{
    cancelAutostart();
    startMeter();
  });
  document.addEventListener('play',e=>{
    if(e.target instanceof HTMLVideoElement&&!e.target.muted)cancelAutostart();
  },true);
  if(entry()&&film.paused&&!$('#film').open){
    audio.play().catch(e=>{
      if(e.name!=='NotAllowedError'||!audio.paused||!film.paused||!entry())return;
      waiting=true;deck.dataset.autoplay='blocked';
      transportState();
      document.addEventListener('click',unlock);
    });
  }
})();
