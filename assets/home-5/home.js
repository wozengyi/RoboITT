(() => {
  'use strict';
  // The large workbenches are independent documents. Their message handlers
  // in platform.js keep the latest task pending until the document is ready.
  const frames = document.querySelectorAll('iframe[data-workbench]');
  const attach = frame => { if (!frame.hasAttribute('src')) frame.src = frame.dataset.workbench; };
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) if (isIntersecting) {
        attach(target);
        watch.unobserve(target);
      }
    }, {rootMargin:'240px 0px'});
    frames.forEach(frame => watch.observe(frame));
  } else frames.forEach(attach);

  const cover = document.querySelector('#film .film-cover');
  document.getElementById('film-video').addEventListener('click', () => {
    if (!cover.hidden) cover.click();
  });

  // Pin the existing navigation only while reading the method demonstrations.
  const slot = document.querySelector('#method .method-position');
  const nav = slot.querySelector('nav');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(a => document.querySelector(a.hash));
  const menu = document.querySelector('#contents');
  let pending = false;
  function update() {
    pending = false;
    const top = matchMedia('(max-width:1260px)').matches ? menu.offsetHeight : 0;
    const edge = top + slot.offsetHeight;
    const pinned = slot.getBoundingClientRect().top <= top &&
      sections[sections.length-1].getBoundingClientRect().bottom > edge + 30;
    const line = edge + Math.min(136,innerHeight * .18);
    let current = pinned ? 0 : -1;
    if (pinned) sections.forEach((s,i) => {if (s.getBoundingClientRect().top <= line) current = i;});
    nav.classList.toggle('is-pinned', pinned);
    links.forEach((a,i) => {
      if (i === current) a.setAttribute('aria-current','step');
      else a.removeAttribute('aria-current');
    });
  }
  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  window.addEventListener('pageshow',schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.querySelector('main'));
  update();
})();
