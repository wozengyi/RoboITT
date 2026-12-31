const realNames={"task4": "Peg insertion", "guaerji": "Headphones", "jimu": "Building blocks", "retrieve": "Drawer retrieval", "cidaiji": "Cassette player"};
const caseNames={stack_blocks_three:'Stack blocks',handover_mic:'Pass microphone',place_bread_basket:'Bread in basket',hanging_mug:'Hang mug'};
function taskMenu(select,host,change){
 const tabs=document.createElement('div');tabs.className='env-tabs';host.append(tabs);
 select.setAttribute('aria-label','Task');select.replaceChildren();
 const saved={Real:'task4',Sim:'stack_blocks_three'};
 for(const [type,items] of [['Real',realNames],['Sim',caseNames]]){
  const b=document.createElement('button');b.type='button';b.textContent=type;tabs.append(b);
  const group=document.createElement('optgroup');group.label=type;select.append(group);
  for(const [k,name] of Object.entries(items))group.append(new Option(type+' · '+name,k));
  b.onclick=()=>{if(b.getAttribute('aria-pressed')!=='true'){select.value=saved[type];select.onchange()}}
 }
 function paint(k){
  const type=realNames[k]?'Real':'Sim';saved[type]=k;select.value=k;
  for(const b of tabs.children)b.setAttribute('aria-pressed',b.textContent===type)
 }
 select.onchange=()=>{paint(select.value);change(select.value)};
 return paint
}
