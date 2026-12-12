(() => {
  const header = document.querySelector('header');
  const toggle = document.querySelector('#menu-toggle');
  const menu = document.querySelector('#mobile-menu');
  const links = [...header.querySelectorAll('.nav-link')];
  const chapters = [...document.querySelectorAll('main > section[id], #especialidades')];
  const parents = { 'perfil-detalhado': 'sobre', especialidades: 'inicio' };
  let previous = '', queued = false;

  function setMenu(open, restore = false) {
    menu.hidden = !open;
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (open) menu.scrollTop = 0;
    if (restore) toggle.focus({preventScroll: true});
  }
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) setMenu(false, true);
  });
  document.addEventListener('focusin', event => {
    if (!menu.hidden && !menu.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
  });
  document.addEventListener('click', event => {
    if (menu.hidden || toggle.contains(event.target)) return;
    const link = event.target.closest('a');
    if (menu.contains(event.target) && !link) return;
    const destination = link?.getAttribute('href')?.startsWith('#') && document.getElementById(link.hash.slice(1));
    setMenu(false, !destination && menu.contains(event.target));
    if (destination) destination.focus({preventScroll: true});
  });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', () => {
    if (!menu.hidden) setMenu(false, true);
  });

  function sync() {
    queued = false;
    const marker = header.firstElementChild.offsetHeight + 36;
    let active = chapters[0].id;
    for (const section of chapters) {
      if (section.getBoundingClientRect().top > marker) break;
      active = section.id;
    }
    if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = 'contato';
    active = parents[active] || active;
    header.classList.toggle('obsidian-scrolled', window.scrollY > 16);
    if (active === previous) return;
    previous = active;
    for (const link of links) {
      if (link.hash === '#' + active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    const indexed = !links.some(a => a.hash === '#' + active && !menu.contains(a));
    toggle.classList.toggle('indexed', indexed);
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(sync);
  }
  for (const event of ['scroll', 'resize', 'load', 'pageshow']) window.addEventListener(event, schedule, {passive: true});
  document.addEventListener('toggle', schedule, true);
  sync();
})();
