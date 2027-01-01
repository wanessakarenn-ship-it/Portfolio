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

// A vitrine não depende do serviço de contas para carregar ou navegar.
(async () => {
  // O serviço e seus cookies só existem na origem canônica e no servidor PHP local de homologação.
  if (!['https://creativedigitallab.com.br','http://127.0.0.1:8220'].includes(location.origin)) return;
  const route = location.pathname.replace(/\/index\.html$/, '/');
  const signup = route === '/inscricao/';
  if (route.startsWith('/membros/') || window !== window.top) return;

  function script(src) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = '/assets/' + src + '.js?v=' + (src === 'cdl-news' ? '2' : '1');
      el.onload = resolve;
      el.onerror = reject;
      document.head.append(el);
    });
  }

  try {
    const response = await fetch('/cdl/api.php', {cache:'no-store', referrerPolicy:'no-referrer',keepalive:true});
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return;
    const state = await response.json();
    if (!state.enabled) return;
    await Promise.all([window.cdlApi || script('cdl-core'), window.cdlStartNews || script('cdl-news')]);
    const login = document.createElement('a');
    login.className = 'nav-link cdl-access';
    login.href = '/membros/';
    login.textContent = state.member ? 'Minha área' : 'Entrar';
    document.querySelector('header .nav-tools')?.prepend(login);
    const copy = login.cloneNode(true);
    copy.classList.add('mobile-link');
    document.querySelector('#mobile-menu nav')?.prepend(copy);
    window.cdlStartNews(state);
  } catch {
    // A indisponibilidade desta seção não bloqueia os demais recursos da página.
  } finally {
    const msg = signup && document.getElementById('nl-loading');
    if (msg) msg.textContent = 'Inscrições temporariamente indisponíveis. Tente novamente mais tarde.';
  }
})();
