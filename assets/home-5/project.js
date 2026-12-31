(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  // Set the arXiv identifier here once the paper is public.
  const arxivId = '';
  function paperLink(link, page = link.dataset.paper) {
    if (!arxivId) return;
    const path = page ? `pdf/${arxivId}#page=${page}` : `abs/${arxivId}`;
    link.href = 'https://arxiv.org/' + path;
    link.removeAttribute('aria-disabled');
    link.removeAttribute('title');
  }
  $$('a[data-paper]').forEach(link => paperLink(link));
  function mark(buttons, index) {
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed', String(index === i)));
  }
  function tabs(host, labels, select) {
    host.replaceChildren(...labels.map((name,i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = name;
      b.onclick = () => select(i);
      return b;
    }));
  }

  const movie = $('#film-video');
  document.addEventListener('click',e=>{
    if(e.target.closest('main>section:not(#film) button,main>section:not(#film) select,main>section:not(#film) canvas,main>section:not(#film) input,nav a')&&!movie.paused)movie.pause();
  });
  const index = $('.film-index'), filmButtons = $$('.trajectory-links button');
  for (const button of filmButtons) button.onclick = () => {
    index.open = false;
    movie.controls = true;
    $('.film-cover').hidden = true;
    movie.currentTime = Number(button.dataset.sec);
    movie.play().catch(()=>movie.focus());
    movie.scrollIntoView({block:'center'});
  };
  movie.addEventListener('timeupdate',()=>{
    const selected = filmButtons.filter(button=>Number(button.dataset.sec)<=movie.currentTime).pop();
    for(const button of filmButtons) button.setAttribute('aria-current',String(selected===button));
  });

  const linked = {peg:'task4', headphones:'guaerji', drawer:'retrieve', cassette:'cidaiji', blocks:'jimu'};
  function chooseReal(task) {
    const key=linked[task];
    if(key) $('#robotwin').dispatchEvent(new CustomEvent('training-task',{detail:key}));
  }
  $('#demo-task').addEventListener('change', e => chooseReal(e.target.value));
  function taskFromURL() { if (location.hash.startsWith('#task-')) chooseReal(location.hash.slice(6)); }
  window.addEventListener('hashchange',taskFromURL);
  // The method panels initialize with peg insertion before reading the requested task.
  let taskLinksReady = false;
  document.addEventListener('DOMContentLoaded', () => {
    taskLinksReady = true;
    taskFromURL();
  });

  const zoom = $('#zoom'), modal = $('#large-figure');
  const viewer = $('div',modal), image = $('img',modal);
  function setZoom(large, event) {
    const rect = image.getBoundingClientRect();
    const x = event ? (event.clientX - rect.left) / rect.width : .5;
    const y = event ? (event.clientY - rect.top) / rect.height : .5;
    modal.classList.toggle('zoomed',large);
    zoom.textContent = large ? 'Fit to window' : 'Zoom in';
    zoom.setAttribute('aria-pressed', String(large));
    viewer.scrollTo(large ? x * image.clientWidth - viewer.clientWidth / 2 : 0,
                    large ? y * image.clientHeight - viewer.clientHeight / 2 : 0);
  }
  function viewFigure(button) {
    const original = $('img',button);
    image.src = original.currentSrc || original.src;
    image.alt = original.alt;
    image.width = original.naturalWidth || original.getAttribute('width');
    image.height = original.naturalHeight || original.getAttribute('height');
    $('#figure-name').textContent = button.closest('.method-map') ? 'Figure 2' : 'Figure 1';
    modal.classList.remove('zoomed');
    modal.showModal();
    setZoom(false);
  }
  $$('#overview .open-figure').forEach(button => {
    button.addEventListener('click',event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      viewFigure(button);
    });
  });
  $('#enlarge').onclick = () => viewFigure($('.method-map .open-figure'));
  zoom.onclick = () => setZoom(!modal.classList.contains('zoomed'));
  image.onclick = event => setZoom(!modal.classList.contains('zoomed'), event);
  modal.addEventListener('click',event=>{if(event.target === modal) modal.close()});

  const repairTabs=$('#repair-tabs'), moments=$('#repair-steps');
  function showCase(i) {
    const c=repairCases[i];
    mark([...repairTabs.children],i);
    $('#r-problem').textContent = c.problem;
    $('#r-rule').textContent = c.rule;
    paperLink($('#r-fig'), ({7:14,8:14,9:15}[c.figure] || c.page));
    $('#r-fig').textContent='Figure '+({7:9,8:10,9:11}[c.figure] || c.figure);
    function showFrame(n) {
      mark([...moments.children],n);
      $$('.repair-pair figure').forEach((figure,j)=>{
        const image = $('img',figure);
        image.src = 'assets/repair/'+c.id+'-'+(j ? 'expert' : 'policy')+'-'+n+'.png';
        image.alt = c.label+' · '+c.steps[n][j+1];
        $('figcaption',figure).textContent = c.steps[n][j+1];
      });
    }
    tabs(moments,c.steps.map(v=>v[0]),showFrame);
    showFrame(2);
  }
  tabs(repairTabs,repairCases.map(c=>c.label),showCase);
  let caseLoaded=false;
  const program=$('#robotwin'), examples=$('#repairs'), openRepair=$('#open-repair');
  const bell=$('#bell-program');
  function chooseBell() {
    const selection=$('.task-head select',program);
    selection.value='click_bell';
    selection.dispatchEvent(new Event('change',{bubbles:true}));
    const planner=$('[data-actor="planner"]', $('.actor-options',program));
    if(planner.getAttribute('aria-pressed')!=='true') planner.click();
    bell.open=true;
  }
  openRepair.onclick=()=>{
    chooseBell();
    $('video',program).pause();
    examples.scrollIntoView({block:'start'});
  };
  $('#play-bell').onclick=()=>{
    chooseBell();
    const example=$('video',program);
    example.currentTime=0;
    example.play().catch(()=>example.focus());
    $('.planner-box',program).scrollIntoView({block:'start'});
  };
  program.addEventListener('program-selected', event=>{
    const {task,real}=event.detail;
    examples.hidden=real;
    if(task!==bell.dataset.task) {
      bell.open=task==='click_bell';
      bell.dataset.task=task;
    }
    openRepair.hidden=!real;
    if(!real && !caseLoaded){showCase(0);caseLoaded=true}
    if(!real && roundTrials[task] && $('#round-task').value!==task) showRound(task);
    if(real && taskLinksReady) {
      const id=Object.keys(linked).find(key=>linked[key]===task);
      const i=tasks.findIndex(t=>t[0]===id);
      if(i>=0 && currentTask!==i) selectTrial(i,angle);
      if(location.hash.startsWith('#task-') && id && location.hash!=='#task-'+id) history.replaceState(null,'','#task-'+id);
    }
  });

  const roundMenu=$('#round-task'), roundVideo=$('#iterations video');
  const names=Object.fromEntries($$('#robotwin select option').map(o=>[o.value,o.textContent.replace(/^Sim · /,'')]));
  const roundOrder=[...Object.keys(caseNames), ...Object.keys(roundTrials).filter(k=>!caseNames[k])];
  roundOrder.forEach(k=>roundMenu.add(new Option(names[k],k)));
  function showRound(k) {
    const sample=roundTrials[k];
    roundMenu.value=k;
    $('#round-setting').textContent=(sample.setting==='demo_clean'?'Clean':'Random')+' · 2× playback';
    const group=$('.round-outcomes');
    const labels=['Compare all','Base','Round 1','Round 2'];
    function focusRun(i,reset=false) {
      const cursor=reset?0:roundVideo.currentTime, resume=!reset&&!roundVideo.paused;
      if(!reset && group.children[i].getAttribute('aria-pressed')==='true')return;
      const key=i?'solo/'+k+'-'+(i-1):k;
      const path='assets/rounds/'+key;
      roundVideo.pause();
      roundVideo.classList.toggle('focused-run',i>0);
      roundVideo.poster=path+'.webp';
      roundVideo.src=('assets/home-5/media/' + (path).slice(7) + '.mp4');
      roundVideo.setAttribute('aria-label',names[k]+' · '+(i?labels[i]:'Base, Round 1 and Round 2'));
      if(cursor>0)roundVideo.currentTime=cursor;
      if(resume)roundVideo.play().catch(()=>roundVideo.focus());
      mark([...group.children],i);
    }
    tabs(group,labels,focusRun);
    [...sample.outcomes].forEach((s,i)=>{
      const label=document.createElement('strong');
      label.textContent=s==='1'?'Success':'Failure';
      label.className=s==='1'?'improved':'declined';
      group.children[i+1].setAttribute('aria-label',labels[i+1]+' · '+label.textContent);
      group.children[i+1].append(label);
    });
    focusRun(0,true);
    $('#round-notes').textContent='All three runs start from the same scene. Playback is synchronized by control step. '+(sample.same_instruction?'The instruction is identical in all three runs.':'The goal is the same, but the wording of the instructions varies.');
  }
  showRound('stack_blocks_three');
  roundMenu.onchange=()=>showRound(roundMenu.value);

  const menu=$('#contents'), toggle=$('#chapters-toggle'), panel=$('#chapters-panel');
  const links=$$('a',panel);
  function expand(open) {
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
  }
  function locate() {
    menu.hidden=scrollY < $('#film').offsetTop+$('#film').offsetHeight-100;
    if(menu.hidden) expand(false);
    const last=scrollY+innerHeight>=document.documentElement.scrollHeight-3;
    const selected=last?links.at(-1):links.filter(a=>$(a.hash).getBoundingClientRect().top<=innerHeight*0.3).pop();
    if(selected!==currentSection){
      currentSection=selected;
      $('#section-name').textContent=selected?.textContent||'';
      for(const link of links) link.setAttribute('aria-current', link===selected?'location':'false');
    }
  }
  toggle.onclick=()=>expand(panel.hidden);
  document.addEventListener('click',event=>{
    if(!toggle.contains(event.target)) expand(false);
    if(!index.contains(event.target)) index.open=false;
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape') {
      if(!panel.hidden){expand(false);toggle.focus()}
      if(index.open){index.open=false;$('summary',index).focus()}
    }
  });
  let queued=false, currentSection;
  function updateMenu() {
    if(!queued) requestAnimationFrame(()=>{queued=false;locate()});
    queued=true;
  }
  addEventListener('scroll',updateMenu,{passive:true});
  addEventListener('resize',updateMenu);
  locate();
})();
