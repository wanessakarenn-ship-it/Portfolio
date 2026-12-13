(() => {
  const header = document.querySelector('header.sticky');
  const toggle = document.querySelector('#menu-toggle');
  const menu = document.querySelector('#mobile-menu');
  toggle.hidden = false;

  function setMenu(open, restore = false) {
    menu.hidden = !open;
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (open) menu.scrollTop = 0;
    if (restore) toggle.focus({ preventScroll: true });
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
    if (!menu.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', () => {
    if (!menu.hidden) setMenu(false, true);
  });
  // A URL já indica a página ativa. A capa é o único lugar com cabeçalho translúcido.
  function sync() {
    header.classList.toggle('obsidian-scrolled', window.scrollY > 16);
  }
  if (document.body.classList.contains('home')) {
    window.addEventListener('scroll', sync, { passive: true });
    sync();
  }
  window.addEventListener('pageshow', () => {
    setMenu(false);
    sync();
  });
})();
