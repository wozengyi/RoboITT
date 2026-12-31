const simTrials={"stack_bowls_two": [[19, 270, 275], [2, 263, 263]], "stack_blocks_three": [[10, 301, 321], [7, 323, 323]], "click_bell": [[19, 45, 50], [3, 42, 42]], "stamp_seal": [[41, 60, 70], [68, 144, 144]], "place_bread_skillet": [[50, 54, 74], [82, 40, 40]], "place_phone_stand": [[24, 40, 50], [20, 33, 33]], "handover_mic": [[22, 297, 322], [51, 225, 225]], "rotate_qrcode": [[42, 95, 100], [20, 150, 150]], "scan_object": [[118, 44, 64], [75, 88, 88]], "turn_switch": [[60, 307, 312], [65, 50, 50]]};
(() => {
const frames=[...document.querySelectorAll('.station iframe')];
const pending=new Map();
function send(f,body){f.contentWindow.postMessage(body,'*')}
window.chooseWorkbench=(id,task,mode,replayFrame)=>{
 const f=document.querySelector('#'+id+' iframe');
 const msg={task,mode,replayFrame};pending.set(f,msg);send(f,msg);
};
function quiet(active){frames.forEach(f=>{if(f!==active)send(f,{pause:true})})}
window.addEventListener('message',e=>{
 const f=frames.find(x=>x.contentWindow===e.source);if(!f)return;
 const d=e.data||{};
 if(d.height>100&&d.height<2200)f.style.height=Math.ceil(d.height)+'px';
 if(d.ready&&pending.has(f))send(f,pending.get(f));
 if(d.playing){document.querySelectorAll('video').forEach(v=>v.pause());quiet(f)}
 if(d.open&&f.closest('.station').id==='replay'){
  window.chooseWorkbench('takeover',d.open,d.mode,d.replayFrame);
  if(location.hash==='#takeover')document.getElementById('takeover').scrollIntoView();
  else location.hash='takeover';
 }
});
document.addEventListener('play',()=>quiet(null),true);
simTrials["place_bread_basket"]=[[9, 320, 325], [31, 40, 40]];
simTrials["handover_mic"]=[[22, 297, 322], [51, 225, 225]];
simTrials["hanging_mug"]=[[51, 286, 306], [41, 343, 343]];
simTrials["stack_blocks_three"]=[[10, 301, 321], [7, 323, 323]];
})();
