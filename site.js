const contactDetails = document.querySelector('.contact-details');
const narrowScreen = matchMedia('(max-width:650px)');
function syncContacts() { contactDetails.open = !narrowScreen.matches; }
syncContacts();
narrowScreen.addEventListener('change', syncContacts);

const mainFilm = document.querySelector('#film-video');
const filmCover = document.querySelector('.film-cover');
filmCover.hidden = false;
mainFilm.addEventListener('play', () => { filmCover.hidden = true; });
filmCover.addEventListener('click', () => {
  filmCover.hidden = true;
  mainFilm.focus();
  mainFilm.play().catch(() => mainFilm.focus());
});
document.querySelector('[data-watch]').addEventListener('click', event => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  mainFilm.play().catch(() => { /* Native controls remain available if autoplay is denied. */ });
});

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('[data-motion-group]').forEach(group => {
  const button = group.querySelector('[data-motion-toggle]');
  const scene = group.querySelector('[data-motion-scene]');
  const images = Array.from(scene.querySelectorAll('[data-loop]'), image => ({
    image,
    still: image.getAttribute('src'),
    loop: image.dataset.loop,
  }));
  const playLabel = button.textContent;
  const stillLabel = images.length === 1 ? 'Show still' : 'Show stills';
  let visible = false;
  let playing = false;
  let preference = null;

  function updateMotion() {
    const next = preference ?? (visible && !reducedMotion.matches);
    if (next === playing) return;
    playing = next;
    images.forEach(({image, still, loop}) => { image.src = playing ? loop : still; });
    group.toggleAttribute('data-playing', playing);
    button.textContent = playing ? stillLabel : playLabel;
    button.setAttribute('aria-pressed', String(playing));
  }

  button.hidden = false;
  button.addEventListener('click', () => {
    preference = !playing;
    updateMotion();
  });

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateMotion();
  }, {threshold: 0.12});
  observer.observe(scene);
  reducedMotion.addEventListener('change', updateMotion);
});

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
