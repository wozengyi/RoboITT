(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const audio=$('#stereo'), deck=$('#recorder'), stage=$('#cassette'), byline=$('#paper-byline');
  const canvas=$('#staff'), ctx=canvas.getContext('2d');
  const authors=[...byline.querySelectorAll('.byline-row > span')];
  if(!authors.length||!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const colors=['#3c7298','#c0652f'],tau=Math.PI*2;
  const clamp=t=>Math.max(0,Math.min(1,t)),blend=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  const noise=i=>{const x=Math.sin(i*123.123+2.723)*9458.832;return x-Math.floor(x);};
  const chord=1.60,period=chord*authors.length;
  let W,H,edge,sy,sx,rad,base,gap,unit,viewport=false,activated=false,raf=0,previous=-1;
  let ready=false;
  // Keep screen reader names and affiliations as a single real line. Measure
  // the animated ink against that line, so wrapping and superscripts still match.
  byline.tabIndex=0;
  const rows=authors.map((container,id)=>{
    const ghost=document.createElement('span'),ink=document.createElement('span');
    ghost.className='ghost';ink.className='letters';ink.setAttribute('aria-hidden','true');
    const title=container.firstChild.textContent.trim(),sup=container.querySelector('sup');
    ghost.append(...container.childNodes);
    const glyphs=Array.from(title,(letter,i)=>{
      const item=document.createElement('i');item.textContent=letter;ink.append(item);
      item.style.opacity='0';
      return {item,index:i,space:letter===' ',side:i%2,seed:noise(id*41+i)};
    });
    if(sup){const s=sup.cloneNode(true);s.style.opacity='0';ink.append(s);}
    container.append(ghost,ink);
    return {container,ink,glyphs,id,sup:ink.querySelector('sup')};
  });
  function curve(a,b,c,d,p){
    const q=1-p;
    return a*q*q*q+3*b*q*q*p+3*c*q*p*p+d*p*p*p;
  }
  function makePath(g,side){
    const r=g.seed, sign=side?1:-1;
    const x=side?W-sx:sx;
    const wall=side?W-edge:edge;
    const dx=g.x,dy=g.y;
    // Three joined curves leave the cone, clear the case and approach
    // the live text baseline from the space between the keys and the authors.
    const y0=sy+rad*(r-.5)*.48;
    const x0=x+sign*rad*(.06+.32*noise(r));
    const apex=base-Math.min(rad*.41,38*unit);
    const outX=wall-sign*(8+18*r)*unit;
    const outY=base+gap*(.33+.26*r);
    const target=dx+sign*Math.min(Math.abs(dx-outX)*.23,(72+54*r)*unit);
    const landingY=base+gap*(.36+r*.33);
    const bend=rad*(.3+.53*r);
    const tail=side?W-outX:outX;
    const chain=[
      [x0,y0,x0+sign*rad*.64,y0-bend,wall,sy+rad*.02,wall,apex],
      [wall,apex,wall,outY-13*unit,outX-sign*tail*.18,outY,target,landingY],
      [target,landingY,dx+sign*25*unit,landingY,dx,dy-24*unit,dx,dy]
    ];
    const pts=[];let length=0;
    for(const a of chain)for(let j=0;j<=36;j++){
      const u=j/36;if(!j&&pts.length)continue;
      const x=curve(a[0],a[2],a[4],a[6],u),y=curve(a[1],a[3],a[5],a[7],u);
      const last=pts[pts.length-1];
      if(last)length+=Math.hypot(x-last.x,y-last.y);
      pts.push({x,y,length});
    }
    return u=>{
      if(u<=0)return pts[0];if(u>=1)return pts[pts.length-1];
      const v=length*u;let a=0,b=pts.length-1;
      while(b-a>1){const m=(a+b)>>1;if(pts[m].length<v)a=m;else b=m;}
      const l=pts[a],r=pts[b],t=(v-l.length)/(r.length-l.length||1);
      return {x:blend(l.x,r.x,t),y:blend(l.y,r.y,t)};
    };
  }
  function measure(){
    const a=stage.getBoundingClientRect(),b=deck.getBoundingClientRect(),s=$('.left-driver').getBoundingClientRect();
    if(a.width<1||b.width<1)return;
    W=a.width;H=Math.ceil(byline.getBoundingClientRect().bottom-a.top+28);
    unit=Math.max(.57,Math.min(1.28,b.width/910));
    edge=Math.max(17,b.left-a.left-Math.min(45,b.width*.047));
    sx=s.left-a.left+s.width/2;sy=s.top-a.top+s.height/2;rad=s.width/2;
    base=b.bottom-a.top;gap=byline.getBoundingClientRect().top-b.bottom;
    const ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
    canvas.style.height=H+'px';ctx.setTransform(ratio,0,0,ratio,0,0);
    for(const line of rows){
      const g=line.glyphs,live=g.filter(z=>!z.space);
      for(let i=0;i<live.length;i++){
        const l=live[i],box=l.item.getBoundingClientRect();
        l.x=box.left+box.width/2-a.left;l.y=box.top+box.height*.57-a.top;
        l.side=i%2;l.path=makePath(l,l.side);
        l.star=i>=4;
        l.beat=1.06+.4*i/(live.length-1);
        l.span=l.star ? .79+l.seed*.29 : 1.06-.074*Math.floor(i/2);
      }
    }
    ready=true;paint();
  }
  function note(x,y,size,angle,kind,ink,alpha){
    if(alpha<.015)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size/22,size/22);
    ctx.globalAlpha=alpha;ctx.fillStyle=ink;ctx.strokeStyle=ink;ctx.lineWidth=1.75;
    ctx.lineCap='round';
    function stem(a,b){
      ctx.beginPath();ctx.ellipse(a-3.18,b,4.45,3.15,-.5,0,tau);ctx.fill();
      ctx.beginPath();ctx.moveTo(a,b-.8);ctx.lineTo(a,b-16);ctx.stroke();
    }
    if(kind===0){
      stem(-4,9);stem(7,6.4);
      ctx.beginPath();ctx.moveTo(-4,-7.6);ctx.lineTo(7.75,-10.3);ctx.lineTo(7.75,-6.8);ctx.lineTo(-4,-4.1);ctx.closePath();ctx.fill();
    }else{
      stem(1,8);ctx.beginPath();ctx.moveTo(.3,-9);ctx.bezierCurveTo(2,-5,11,-4,6,3);ctx.bezierCurveTo(7,-2,3,-1,.3,-4);ctx.fill();
    }
    ctx.restore();
  }
  function trace(g,t,pulse){
    const side=g.side,ink=colors[side],seed=g.seed;
    const u=(t-g.beat)/g.span+1;
    if(u<=0||u>=1.19)return;
    if(u<1){
      const speed=.68*u+.32*smooth(u);
      const p=g.path(speed);
      const loud=1+pulse*.11;
      const alpha=smooth(u/.09)*(1-.95*smooth((u-.86)/.14));
      const cone=Math.hypot(p.x-(side?W-sx:sx),p.y-sy)<rad*.92;
      const color=cone?(side?'#ffcf84':'#c7e8ff'):ink;
      const amp=unit*(g.star?4:9)*Math.sin(Math.PI*u);
      const at=k=>{
        const n=g.path(speed-k);
        return {x:n.x,y:n.y+amp*Math.sin((u-k)*9+seed*8)};
      };
      ctx.save();
      const pos=at(0);
      if(!g.star){
        for(let j=1;j<=10;j++){
          const pt=at(j*.011);
          ctx.globalAlpha=alpha*.39*(1-j/11);ctx.fillStyle=color;
          ctx.beginPath();ctx.arc(pt.x,pt.y,unit*(2.25-j*.15),0,tau);ctx.fill();
        }
        const r=unit*(22+seed*7)*(.78+.24*Math.sin(u*Math.PI))*(1-.62*smooth((u-.89)/.11))*loud;
        note(pos.x,pos.y,r,(side?-.16:.23)+.23*Math.sin(9*u+seed),g.index<2?0:1,color,alpha);
      }else{
        ctx.globalAlpha=alpha*.83;ctx.fillStyle=color;ctx.beginPath();
        ctx.arc(pos.x,pos.y,(1.4+seed*1.5)*unit*loud,0,tau);ctx.fill();
      }
      ctx.restore();
    }else{
      const k=(u-1)/.19;
      ctx.save();ctx.globalAlpha=.84*(1-k);
      ctx.fillStyle=ink;
      for(let j=0;j<3;j++){
        const phase=seed*7+j*tau/3;
        const r=(4+12*k)*unit;
        ctx.beginPath();ctx.arc(g.x+Math.cos(phase)*r,g.y+Math.sin(phase)*r,(1.72-k*.98)*unit,0,tau);ctx.fill();
      }
      ctx.restore();
    }
  }
  function ink(g,age,already){
    const time=age-g.beat,lit=already||time>=.20;
    const value=lit?1:smooth((time+.075)/.25);
    const bright=time>-.06&&time<.56?Math.sin(Math.PI*(time+.06)/.62):0;
    const elem=g.item;
    if(!bright&&g.saved===value)return;
    g.saved=bright?-1:value;
    elem.style.opacity=value;
    elem.style.color=bright>.16?colors[g.side]:'';
    elem.style.textShadow=bright?'0 0 '+(bright*10)+'px '+(g.side?'#ef9b3b9e':'#709ac49e'):'';
  }
  function paint(){
    if(!ready)return;
    const clock=activated?audio.currentTime:0;
    const calm=reduced.matches;
    ctx.clearRect(0,0,W,H);
    const pulse=Number(deck.style.getPropertyValue('--power'))||0;
    let amount=0;
    for(const line of rows){
      // The first pass writes each name. Later passes retain all the ink
      // and send a new wave of notes without blanking any earlier names.
      const age=(clock%period)-line.id*chord;
      const passed=clock>=period || age>=1.54;
      const same=age<0&&clock>=period?age+period:age;
      if(passed)amount++;
      if(line.container.classList.contains('lit')!==passed)line.container.classList.toggle('lit',passed);
      if(line.sup)line.sup.style.opacity=passed?'1':String(smooth((age-1.33)/.2));
      for(const g of line.glyphs){
        if(g.space)continue;
        ink(g,same,passed);
        if(activated&&!calm&&same>=-.05&&same<1.7)trace(g,same,pulse);
      }
    }
    if(byline.dataset.lit!==String(amount))byline.dataset.lit=amount;
  }
  function loop(ms){
    raf=0;
    if(!viewport||document.hidden||audio.paused||reduced.matches)return;
    if(ms-previous>1000/48||previous<0){paint();previous=ms;}
    raf=requestAnimationFrame(loop);
  }
  function sync(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;
    if(viewport&&!document.hidden){
      paint();
      if(!audio.paused&&!reduced.matches)raf=requestAnimationFrame(loop);
    }
  }
  const resize=new ResizeObserver(measure);
  resize.observe(stage);resize.observe(byline);resize.observe(deck);
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)entry.target===stage?inStage=entry.isIntersecting:inNames=entry.isIntersecting;
    viewport=inStage||inNames;sync();
  });
  let inStage=false,inNames=false;
  observer.observe(stage);observer.observe(byline);
  audio.addEventListener('playing',()=>{activated=true;sync();});
  for(const event of ['pause','seeked','ended','loadedmetadata'])audio.addEventListener(event,sync);
  audio.addEventListener('timeupdate',()=>{if(reduced.matches||audio.paused)sync();});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  window.addEventListener('pageshow',measure);
  document.fonts.ready.then(measure);measure();
})();
