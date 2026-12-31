const contactDetails = document.querySelector('.contact-details');
const narrowScreen = matchMedia('(max-width:650px)');
function syncContacts() { contactDetails.open = !narrowScreen.matches; }
syncContacts();
narrowScreen.addEventListener('change', syncContacts);

const mainFilm = document.querySelector('#film-video');
const filmCover = document.querySelector('.film-cover');
mainFilm.controls = false;
filmCover.hidden = false;
mainFilm.addEventListener('play', () => { filmCover.hidden = true; mainFilm.controls = true; });
filmCover.onclick = () => {
  mainFilm.controls = true;
  filmCover.hidden = true;
  mainFilm.play().catch(() => { mainFilm.controls = true; });
};
mainFilm.onended = () => {
  mainFilm.controls = false;
  mainFilm.load();
  filmCover.hidden = false;
};
const copyCitation = document.querySelector('#copy-citation');
const bibtex = document.querySelector('#bibtex');
const copyStatus = document.querySelector('.copy-status');
copyCitation.hidden = !navigator.clipboard;
copyCitation.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(bibtex.textContent);
    copyStatus.textContent = 'BibTeX copied.';
  } catch {
    bibtex.closest('details').open = true;
    copyStatus.textContent = 'Select the BibTeX below to copy it.';
  }
});

// Each trial has its own clock. Camera changes keep that trial's time.
const tasks = [
  ['peg', 'Peg insertion', 'Right wrist', [4, 4.1],
    'The gripper picks up the peg on the first try and seats it in the socket.',
    'The gripper misses the peg, reopens and realigns. It then picks up the peg and inserts it into the socket.'],
  ['headphones', 'Headphones', 'Left wrist', [4.7, 3.5],
    'The robot lifts the headphones over the stand and lowers the headband onto the hook.',
    'The headphones slip back onto the table. The gripper adjusts its position and lifts them again.'],
  ['blocks', 'Building blocks', 'Head camera', [15.5, 38],
    'The robot fits the roof, straightens the house and places the tree beside it.',
    'The tree tips over when the gripper lets go. The gripper turns, picks it up and sets it upright.'],
  ['drawer', 'Drawer retrieval', 'Right wrist', [13.5, 57.5],
    'The robot opens the drawer, lifts out the black rack and slides the drawer shut.',
    'After several attempts, the gripper catches the right edge of the rack and lifts it clear.'],
  ['cassette', 'Cassette player', 'Right wrist', [11, 19.2],
    'The cassette goes straight into the slot. The robot closes the cassette door and presses Play.',
    'The cassette leans against the opening. The gripper nudges it upright so it slides in.']
];
const gallery = document.querySelector('#tasks');
const demoPlayer = gallery.querySelector('.demo-player');
const demoVideo = gallery.querySelector('#demo-video');
const taskSelect = gallery.querySelector('#demo-task');
const cameraSelect = gallery.querySelector('#demo-camera');
const modeButtons = [...gallery.querySelectorAll('.env-tabs button')];
const cueButton = gallery.querySelector('#demo-cue');
const pathTools = gallery.querySelector('.demo-path');
const pathControl = gallery.querySelector('#demo-path-toggle');
const pathKey = gallery.querySelector('.demo-legend');
const trace = gallery.querySelector('canvas');
const cameraNames = ['All views', 'Insta360', 'Phone', 'ZED left', 'Head left', 'Head right', 'Left wrist', 'Right wrist'];
tasks.forEach(([id, title]) => taskSelect.add(new Option(title, id)));
cameraNames.forEach((name, index) => cameraSelect.add(new Option(name, index)));
let currentTask, angle = 0, trialMode = 0, showPath = true;
const playheads = [0, 0];

// Hand-marked image points (seconds, x, y at 288 px width). Stop at occlusion.
const recoveryMarks = {
  peg: {camera:2, end:11.7, labels:['Realign','Lift & insert']},
  headphones: {camera:1, end:13.5, split:10.8, labels:['Reposition','Regrasp & lift'],
    points:[[3.5,85,83],[4.4,73,70],[5.3,73,52],[6.2,89,49],[7.1,77,55],[8,67,56],[9,72,65],[10,73,70],[10.8,68,69],[11.7,38,50],[12.6,36,41],[13.5,59,40]]},
  drawer: {camera:2, end:68.5, split:64.5, labels:['Retry at edge','Lift rack'],
    points:[[57.5,130,48],[58.5,130,48],[59.5,132,38],[60.5,134,34],[61.5,131,47],[62.5,132,49],[63.5,131,49],[64.5,132,46],[65.5,139,30],[66.5,142,14]]},
  cassette: {camera:2, end:30, split:28, labels:['Realign with slot','Seat cassette'],
    points:[[19.2,122,94],[20.2,120,98],[21.2,126,105],[22.1,125,99],[23.1,126,97],[24.1,126,96],[25.1,125,98],[26.1,125,99],[27,124,100],[28,126,100],[29,132,111],[30,136,98]]},
  blocks: {camera:2, fullHeight:true, end:50.6, split:45, labels:['Turn & regrasp','Set upright'],
    points:[[38,152,66],[39.15,151,73],[40.3,151,40],[41.44,163,57],[42.58,146,69],[43.73,144,88],[44.87,145,86],[45,146,83],[46,155,58],[47.16,157,58],[48.31,161,69],[49.45,161,71],[50.6,158,51]]}
};
let traceFrame;
function paintRecovery() {
  cancelAnimationFrame(traceFrame);
  trace.hidden = true;
  const mark = recoveryMarks[tasks[currentTask][0]];
  const v = demoVideo;
  if (trialMode !== 1 || !showPath || !mark.points || (angle && angle !== mark.camera) || !v.videoWidth) return;
  if (!v.paused) traceFrame = requestAnimationFrame(paintRecovery);
  const t = v.currentTime;
  if (t < mark.points[0][0] || t > mark.end) return;
  const scale = Math.min(v.clientWidth/v.videoWidth, v.clientHeight/v.videoHeight);
  const w = scale*v.videoWidth, h = scale*v.videoHeight;
  const width = angle ? w : w/3;
  const height = angle ? h : (mark.camera === 1 || mark.fullHeight) ? h/3 : width*123/288;
  if (!width || !height) return;
  const left = v.offsetLeft+(v.clientWidth-w)/2+(!angle && mark.camera===2 ? width : 0);
  const top = v.offsetTop+(v.clientHeight-h)/2+(angle ? 0 : h/3-height/2);
  Object.assign(trace.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
  trace.hidden = false;
  const size = Math.round(width*devicePixelRatio);
  if (trace.width !== size || trace.height !== Math.round(height*devicePixelRatio)) {
    trace.width = size;
    trace.height = Math.round(height*devicePixelRatio);
  }
  const ctx = trace.getContext('2d');
  const unit = Math.max(1,288/width);
  ctx.setTransform(size/288,0,0,size/288,0,0);
  ctx.clearRect(0,0,290,300);
  ctx.lineCap = 'round';
  let [start,x,y] = mark.points[0];
  for (const [end,u,v] of mark.points.slice(1)) {
    if (t <= start) break;
    const f = Math.min(1,(t-start)/(end-start));
    ctx.beginPath();
    ctx.moveTo(x,y);
    x += f*(u-x);
    y += f*(v-y);
    ctx.lineTo(x,y);
    ctx.strokeStyle = '#14201dcc';
    ctx.lineWidth = 3.4*unit;
    ctx.stroke();
    ctx.strokeStyle = start < mark.split ? '#ff9422' : '#2ceeae';
    ctx.lineWidth = 1.9*unit;
    ctx.stroke();
    start = end;
  }
  if (t <= start) {
    ctx.beginPath();
    ctx.arc(x,y,3*unit,0,2*Math.PI);
    ctx.strokeStyle = '#14201d';
    ctx.lineWidth = 2*unit;
    ctx.stroke();
    ctx.strokeStyle = 'white';
    ctx.lineWidth = unit;
    ctx.stroke();
  }
}
for (const event of ['playing','pause','seeked','loadeddata','emptied']) demoVideo.addEventListener(event, paintRecovery);
new ResizeObserver(paintRecovery).observe(demoVideo);

function demoClock(t) {
  return Math.floor(t/60) + ':' + (t%60).toFixed(1).padStart(4,'0');
}
// Limit only an explicitly selected recovery. The native player remains
// available for the full trial, including after a clip has stopped.
let cueEnd = null, cueFrame;
function checkCue() {
  cancelAnimationFrame(cueFrame);
  if (cueEnd === null || demoVideo.paused || demoVideo.seeking) return;
  if (demoVideo.currentTime < cueEnd) {
    cueFrame = requestAnimationFrame(checkCue);
    return;
  }
  const end = cueEnd;
  cueEnd = null;
  demoVideo.pause();
  demoVideo.currentTime = end;
}
for (const event of ['playing', 'seeked', 'timeupdate']) demoVideo.addEventListener(event, checkCue);
demoVideo.addEventListener('seeking', () => {
  if (cueEnd === null) return;
  const t = demoVideo.currentTime;
  if (t < tasks[currentTask][3][1] - .05 || t > cueEnd + .05) cueEnd = null;
});
function selectTrial(i, nextAngle, mode = trialMode) {
  const sameTask = i === currentTask;
  if (!sameTask || mode !== trialMode) cueEnd = null;
  const resume = sameTask && !demoVideo.paused;
  if (sameTask) playheads[trialMode] = demoVideo.ended ? 0 : demoVideo.currentTime;
  else playheads.fill(0);
  currentTask = i;
  angle = nextAngle;
  trialMode = mode;

  const [id, title, , times, ...notes] = tasks[i];
  const mark = recoveryMarks[id];
  const isRecovery = mode === 1;
  const hasPath = angle === 0 || angle === mark.camera;
  const drawPath = isRecovery && hasPath && showPath;
  const time = playheads[mode];
  taskSelect.value = id;
  gallery.querySelectorAll('[data-demo]').forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset.demo === id)));
  cameraSelect.value = String(angle);
  modeButtons.forEach((b, j) => b.setAttribute('aria-pressed', String(mode === j)));
  demoPlayer.classList.toggle('recovery', isRecovery);
  gallery.querySelector('#demo-caption').textContent = notes[mode];
  cueButton.textContent = isRecovery
    ? '▶ ' + demoClock(times[1]) + '–' + demoClock(mark.end)
    : '▶ Key moment ' + demoClock(times[0]);
  cueButton.title = 'Play from ' + demoClock(times[mode]) + (isRecovery ? ' to ' + demoClock(mark.end) : '');
  cueButton.setAttribute('aria-label', cueButton.title + ' · ' + modeButtons[mode].textContent);
  pathTools.hidden = !isRecovery;
  pathControl.textContent = !hasPath ? 'View path · ' + cameraNames[mark.camera] : drawPath ? 'Hide path' : 'Show path';
  pathControl.title = 'Approximate 2D gripper path · ' + cameraNames[mark.camera];
  pathKey.replaceChildren();
  if (drawPath) mark.labels.forEach(label => {
    const item = document.createElement('span');
    item.textContent = '● ' + label;
    pathKey.append(item);
  });

  // Peg paths are embedded in two videos. Other paths are drawn over the active frame.
  const variant = !isRecovery ? 'smooth' : (drawPath && id === 'peg' ? 'path' : 'recovery');
  const path = 'assets/views/' + id + '-' + variant + '-' + angle;
  demoVideo.setAttribute('aria-label', [title, modeButtons[mode].textContent, cameraNames[angle]].join(' · '));
  const clip = ('assets/home-5/media/' + (path).slice(7) + '.mp4');
  if (demoVideo.getAttribute('src') === clip) {
    paintRecovery();
    return;
  }
  trace.hidden = true;
  cancelAnimationFrame(traceFrame);
  demoVideo.pause();
  demoVideo.preload = time || resume ? 'auto' : 'none';
  demoVideo.poster = path + '.webp';
  demoVideo.src = clip;
  if (time > 0) demoVideo.currentTime = time;
  if (resume) demoVideo.play().catch(() => {});
}
gallery.querySelector('.task-strip').addEventListener('click', event => {
  const button = event.target.closest('[data-demo]');
  if (!button || button.dataset.demo === taskSelect.value) return;
  taskSelect.value = button.dataset.demo;
  taskSelect.dispatchEvent(new Event('change', {bubbles:true}));
});
taskSelect.addEventListener('change', () => {
  selectTrial(taskSelect.selectedIndex, angle);
  history.replaceState(null, '', '#task-' + taskSelect.value);
});
cameraSelect.onchange = () => selectTrial(currentTask, cameraSelect.selectedIndex);
modeButtons.forEach((b, mode) => b.onclick = () => {
  if (mode !== trialMode) selectTrial(currentTask, angle, mode);
});
cueButton.onclick = () => {
  cueEnd = trialMode === 1 ? recoveryMarks[tasks[currentTask][0]].end : null;
  demoVideo.currentTime = tasks[currentTask][3][trialMode];
  demoVideo.play().catch(() => demoVideo.focus());
};
pathControl.onclick = () => {
  const camera = recoveryMarks[tasks[currentTask][0]].camera;
  if (angle && angle !== camera) {
    showPath = true;
    selectTrial(currentTask, camera);
  } else {
    showPath = !showPath;
    selectTrial(currentTask, angle);
  }
};
function routeTask() {
  const i = tasks.findIndex(([id]) => location.hash === '#task-' + id);
  if (i >= 0) {
    selectTrial(i, recoveryMarks[tasks[i][0]].camera);
    gallery.scrollIntoView({behavior:'instant'});
  } else if (currentTask === undefined) selectTrial(0, 2);
}
routeTask();
addEventListener('hashchange', routeTask);
