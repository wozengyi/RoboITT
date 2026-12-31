(() => {
  const section = document.getElementById('method');
  const player = section?.querySelector('.trial-view video');
  if (!player) return;
  const choices = [...section.querySelectorAll('[data-trial]')];
  const menu = section.querySelector('#training-task');
  const controls = section.querySelector('.training-controls');
  const action = section.querySelector('.trial-play');
  const caption = section.querySelector('.trial-view figcaption');
  const compact = matchMedia('(max-width: 650px)');
  const arrangeControls = () => {
    if (compact.matches) controls.append(action);
    else caption.prepend(action);
  };
  choices.forEach(b => menu.add(new Option(b.textContent.trim(), b.dataset.trial)));
  menu.onchange = () => choices[menu.selectedIndex].click();
  compact.addEventListener('change', arrangeControls);
  arrangeControls();
  let selected;

  function showTrial(id) {
    const button = choices.find(b => b.dataset.trial === id);
    if (!button || selected === button) return;
    selected = button;
    menu.value = id;
    choices.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    const path = 'assets/pnp/' + id;
    player.pause();
    player.poster = path + '.webp';
    player.src = ('assets/home-5/media/' + (path).slice(7) + '.mp4');
    player.setAttribute('aria-label', button.textContent.trim() + ' · head and right wrist');
    section.querySelector('.trial-caption').textContent = button.dataset.note;
  }

  // The training library is real-only. Simulation choices leave its last real clip in place.
  section.addEventListener('show-trial', event => showTrial(event.detail));
  for (const button of choices) {
    button.onclick = () => {
      showTrial(button.dataset.trial);
      document.getElementById('robotwin')?.dispatchEvent(new CustomEvent('training-task', {
        detail: button.dataset.trial
      }));
    };
  }
  showTrial('task4');
  action.onclick = () => {
    player.currentTime = Number(selected.dataset.start) / 30;
    player.play().catch(() => player.focus());
  };
  for (const link of section.querySelectorAll('.chapters a')) {
    link.addEventListener('click', () => player.pause());
  }
})();
