// Adapted from data-pipeline/dashboard/index.html (drawSignalChart).
document.addEventListener('DOMContentLoaded',()=>{
 for(const root of document.querySelectorAll('#attribution,#cleaning'))mount(root)
});
function mount(root){
 const fault=root.id==='attribution';
 const bench=root.querySelector('.bench'),video=bench.querySelector('video');
 const layout=document.createElement('div'),panel=document.createElement('aside');
 layout.className='qc-layout';panel.className='pipeline';panel.setAttribute('aria-label','Data Pipeline');
 bench.before(layout);layout.append(bench);
 const evidence=bench.querySelector('.evidence'),more=document.createElement('details');
 more.innerHTML='<summary>Review notes</summary>';
 more.append(evidence);layout.append(more);bench.append(panel);
 panel.innerHTML=`<header><strong>Data pipeline</strong><span class="origin"></span></header>
 <div class="counts"><div><b></b>Retained</div><div><b></b>Cut</div><div><b></b>Other</div></div>
 <div class="parts" aria-hidden="true"></div>
 <div class="signal-row"><select aria-label="Action signal"></select><output></output></div>
 <canvas aria-label="Action signal. Select a position to seek the clip."></canvas>
 <input type="range" min="0" step="1" value="0" aria-label="Seek by source index">
 <div class="status-row"><strong></strong><span></span></div><p></p>`;
 if(fault){
  panel.setAttribute('aria-label','Data pipeline · Failure attribution');
  panel.querySelector('.counts').outerHTML='<div class="markers"></div>';
  panel.querySelector('.parts').remove();
  panel.querySelector('canvas').setAttribute('aria-label','Signal with red error markers. Click a marker to inspect the video.');
 }
 const get=q=>panel.querySelector(q),canvas=get('canvas'),slider=get('input'),select=get('select');
 const state={},elements={signalChart:canvas,video};
 let key,d,idx=0,raf,dim,marks=[],fps=30;
 const reviewed={
  task4:[[241,242,'Missed pickup']],
  retrieve:[[609,646,'Empty grasp']],
  jimu:[[180,186,'Missed block']],
  guaerji:[[180,181,'Off the stand']],
  cidaiji:[[253,289,'Seating'],[410,435,'Regrasp'],[764,798,'Play button']]
 };
 const simLabels={stack_blocks_three:'Stack shifts',handover_mic:'Mic drops',place_bread_basket:'Bread falls',hanging_mug:'Release · candidate'};
 function renderMarks(){
  const group=get('.markers');group.replaceChildren();
  marks.forEach(([a,b,name],i)=>{
   const btn=document.createElement('button');btn.type='button';btn.textContent=(i+1)+'  '+name;
   btn.title='Jump to '+(a/fps).toFixed(2)+' s';btn.onclick=()=>seek(a);group.append(btn)
  });
 }

 const inside=(arr,i)=>arr.find(([a,b])=>i>=a&&i<b);
 function axis(){
  dim=select.value;state.signalAnalysis={frame_count:d.n,series:{raw:d.raw[dim],index:d.raw[dim].map((_,i)=>i)},spans:[...d.keep.map(([a,b])=>({start_index:a,stop_index:b,disposition:'keep'})),...d.cut.map(([a,b])=>({start_index:a,stop_index:b,disposition:'confirmed_bad'}))]};
  refresh()
 }
 function update(){
  key=bench.querySelector('.task-head select').value;d=(fault&&failureSignals[key])||pipelineSignals[key];if(!d)return;
  if(fault){
   fps=d.fps||30;
   marks=reviewed[key]||[[d.error,d.error+1,simLabels[key]]];
   d={...d,keep:[],cut:marks};
   renderMarks();
   get('.origin').textContent=fps+' fps';
  }else{
  let retained=d.keep.reduce((x,[a,b])=>x+b-a,0),cut=d.cut.reduce((x,[a,b])=>x+b-a,0);
  panel.querySelectorAll('.counts b').forEach((el,i)=>el.textContent=[retained,cut,d.n-cut-retained][i].toLocaleString('en'));
  get('.origin').textContent=d.n.toLocaleString('en')+(d.pos?' actions':' frames');
  const strip=get('.parts');strip.replaceChildren();
  for(const [name,arr]of [['keep',d.keep],['cut',d.cut]])for(const [a,b]of arr){const tick=document.createElement('span');tick.className=name;tick.style.left=a/d.n*100+'%';tick.style.width=(b-a)/d.n*100+'%';strip.append(tick)}
  }
  select.replaceChildren();const names=Object.keys(d.raw);
  for(const name of names){
   const [term,side]=name.split('_');
   const label=side?(side==='left'?'Left':'Right')+' · '+(term==='gripper'?'Gripper':term.slice(1)+' position'):name;
   select.add(new Option(label,name))
  }
  select.value=names.includes(dim)?dim:(d.pos||d.error!==undefined)?names.reduce((a,b)=>range(a)>range(b)?a:b):'gripper_right';
  function range(k){return Math.max(...d.raw[k])-Math.min(...d.raw[k])}
  slider.max=d.n-1;
  get('p').textContent=d.pos?(key==='handover_mic'?'Simulator commands':'Sampled state')+' · Video timing is approximate. Action counts are exact.':'30 fps · Select a point on the curve to inspect its source frame.';
  if(fault){
   get('p').textContent=key==='task4'?'At frame 193, the gripper is still open. At frame 241, it closes without the peg.':root.querySelector('.evidence p').textContent;
   canvas.title='Click a red marker to inspect the error, or select a point on the signal to seek.';
  }
  axis()
 }
 function refresh(){
  if(!d)return;
  const f=d.pos?d.pos[Math.min(d.pos.length-1,Math.floor(video.currentTime*24+.001))]:Math.floor(video.currentTime*fps+.001);
  idx=Math.max(0,Math.min(d.n-1,f));slider.value=idx;
  const keep=inside(d.keep,idx),cut=inside(d.cut,idx),part=keep||cut;
  get('output').textContent=d.raw[dim][idx].toFixed(4);
  const status=get('.status-row strong');status.textContent=keep?'Retained':cut?'Cut':'Other';
  status.className=keep?'keep':cut?'cut':'';
  get('.status-row span').textContent=(d.pos?'Action ≈ ':'Frame ')+(d.offset+idx)+(part?'  ·  '+(part[0]+d.offset)+'–'+(part[1]-1+d.offset):'');
  if(fault){
   if(key==='cidaiji')get('p').textContent=idx<289?'It is unclear whether the cassette is fully seated after the first attempt.':idx<435?'The gripper closes again without securing the cassette.':'It is unclear whether playback starts after the first press. Watch the robot try again.';
   const tag=d.error!==undefined?'Step ':'Frame ';
   status.textContent=tag+(d.offset+idx);
   const next=marks.find(m=>idx<m[1])||marks.at(-1);
   get('.status-row span').textContent=(key==='hanging_mug'?'Candidate':key==='guaerji'?'Review':'Error')+' · '+(next[0]+d.offset);
   for(const [j,btn] of Array.from(get('.markers').children).entries())btn.setAttribute('aria-pressed',idx>=marks[j][0]&&idx<marks[j][1]);
  }
  drawSignalChart()
 }
 function seek(i){
  video.pause();video.dispatchEvent(new Event("pipeline-seek"));i=Math.min(d.n-1,Math.max(0,Math.round(i)));
  if(d.pos){const j=d.pos.findIndex(x=>x>=i);video.currentTime=(j<0?d.pos.length-1:j)/24}
  else video.currentTime=i/fps;
  refresh()
 }
 select.onchange=axis;slider.oninput=()=>seek(+slider.value);
 canvas.onclick=e=>{
  const i=(e.offsetX-39)/(canvas.clientWidth-47)*d.n;
  const hit=marks.find(([a])=>Math.abs(a-i)*(canvas.clientWidth-47)/d.n<7);
  seek(hit?hit[0]:i)
 };
 const follow=()=>{cancelAnimationFrame(raf);refresh();if(!video.paused)raf=requestAnimationFrame(follow)};
 video.addEventListener('play',follow);
 for(const ev of ['pause','loadedmetadata','seeked','timeupdate'])video.addEventListener(ev,refresh);
 new MutationObserver(update).observe(video,{attributes:true,attributeFilter:['src']});
 new ResizeObserver(refresh).observe(canvas);update();
    function drawSignalChart() {
      const analysis = state.signalAnalysis;
      const canvas = elements.signalChart;
      const rect = canvas.getBoundingClientRect();
      if (!analysis || rect.width < 20 || rect.height < 20) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      const width = rect.width;
      const height = rect.height;
      const pad = {left: 39, right: 8, top: 10, bottom: 20};
      const plotWidth = Math.max(1, width - pad.left - pad.right);
      const plotHeight = Math.max(1, height - pad.top - pad.bottom);
      const duration = Math.max(1, analysis.frame_count);
      const series = analysis.series;
      const traces = [{values: series.raw, color: "#2563eb", width: 1.5}];
      const values = series.raw.filter(Number.isFinite);
      let minimum = Math.min(...values);
      let maximum = Math.max(...values);
      if (!Number.isFinite(minimum) || !Number.isFinite(maximum)) { minimum = -1; maximum = 1; }
      const margin = Math.max((maximum - minimum) * .08, 1e-8);
      minimum -= margin;
      maximum += margin;
      const x = (time) => pad.left + Math.max(0, Math.min(1, Number(time) / duration)) * plotWidth;
      const y = (value) => pad.top + (maximum - Number(value)) / Math.max(1e-12, maximum - minimum) * plotHeight;

      ctx.clearRect(0, 0, width, height);
      analysis.spans.forEach((span) => {
        ctx.fillStyle = span.disposition === "confirmed_bad" ? "rgba(208,99,45,.19)" : span.disposition === "unavailable" ? "rgba(120,130,145,.2)" : "rgba(31,133,101,.13)";
        ctx.fillRect(x(span.start_index), pad.top, Math.max(2, x(span.stop_index) - x(span.start_index)), plotHeight);
      });
      ctx.strokeStyle = "#e3e8ee";
      ctx.lineWidth = 1;
      ctx.fillStyle = "#7b8795";
      ctx.font = '10px Inter, "PingFang SC", sans-serif';
      for (let index = 0; index <= 4; index += 1) {
        const yy = pad.top + plotHeight * index / 4;
        ctx.beginPath(); ctx.moveTo(pad.left, yy); ctx.lineTo(width - pad.right, yy); ctx.stroke();
        const value = maximum - (maximum - minimum) * index / 4;
        ctx.fillText(Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(3), 4, yy + 3);
      }
      traces.forEach((trace) => {
        ctx.beginPath();
        let connected = false;
        trace.values.forEach((value, index) => {
          if (!Number.isFinite(value)) { connected = false; return; }
          const xx = x(series.index[index]);
          const yy = y(value);
          if (!connected) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
          connected = true;
        });
        ctx.strokeStyle = trace.color; ctx.lineWidth = trace.width; ctx.stroke();
      });
      ctx.fillStyle = "#7b8795";
      ctx.fillText(String(d.offset), pad.left, height - 4);
      const endLabel = String(d.offset+duration-1);
      ctx.fillText(endLabel, width - pad.right - ctx.measureText(endLabel).width, height - 4);
      if(fault)marks.forEach(([a,b,label],i)=>{
       const px=x(a),py=y(series.raw[a]);
       ctx.strokeStyle='#bc402f';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(px,pad.top);ctx.lineTo(px,pad.top+plotHeight);ctx.stroke();
       ctx.fillStyle='#bc402f';ctx.beginPath();ctx.arc(px,py,4,0,2*Math.PI);ctx.fill();
       const by=py<pad.top+24?pad.top+plotHeight-10:pad.top+9;
       ctx.beginPath();ctx.arc(px,by,8,0,Math.PI*2);ctx.fill();
       ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 10px system-ui';ctx.fillText(String(i+1),px,by+3.5);ctx.textAlign='left';
      });
      const current = idx;
      ctx.strokeStyle = fault?"#173c86":"#2563eb"; ctx.lineWidth = fault?2:1.5;
      if(fault&&marks.some(([a])=>Math.abs(x(a)-x(idx))<2))ctx.setLineDash([3,4]);
      ctx.beginPath(); ctx.moveTo(x(current), pad.top); ctx.lineTo(x(current), pad.top + plotHeight); ctx.stroke();
    }
}
