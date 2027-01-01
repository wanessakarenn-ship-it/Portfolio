// Complementos para a navegação do Marketing OS e do editor de artigos.
(() => {
  // Ao desmontar o diálogo, o navegador não devolve o foco automaticamente.
  let opener;
  // As ações de baixar e conectar também abrem o pedido de login.
  window.addEventListener('mos:request-login', () => {
    const trigger = document.activeElement;
    if (trigger instanceof HTMLElement && trigger !== document.body) opener = trigger;
  }, true);
  document.addEventListener('click', event => {
    const trigger = event.target.closest('button.mos-request');
    if (trigger && !trigger.closest('dialog')) opener = trigger;
  }, true);

  // Ao refinar o termo, a seleção volta ao primeiro item da lista.
  document.addEventListener('input', event => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.matches('.app header .search input[role="combobox"]')) return;
    const results = document.getElementById('suggestions');
    if (results) results.scrollTop = 0;
  }, true);
  document.addEventListener('focusin', event => {
    const dialog = event.target.closest('dialog.mos-request-box');
    if (!dialog || !opener) return;
    const trigger = opener;
    opener = null;
    const observer = new MutationObserver(() => {
      if (dialog.isConnected && dialog.open) return;
      observer.disconnect();
      if (trigger.isConnected && document.activeElement === document.body) {
        trigger.focus({ preventScroll: true });
      }
    });
    observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    observer.observe(document.body, { childList: true, subtree: true });
  });

  if (!location.pathname.endsWith('/dashboard.html')) return;
  const root = document.getElementById('root');
  if (!root) return;
  const small = matchMedia('(max-width: 800px)');

  function enhance() {
    const aside = root.querySelector('.shell > aside');
    const first = aside?.querySelector(':scope > a');
    if (!first || !aside.querySelector('button[aria-pressed]')) return false;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'mos-nav-toggle';
    toggle.textContent = 'Menu do editor';
    first.after(toggle);

    function expand(open) {
      toggle.setAttribute('aria-expanded', String(open));
    }
    expand(false);
    toggle.addEventListener('click', () => expand(toggle.getAttribute('aria-expanded') !== 'true'));
    aside.addEventListener('keydown', event => {
      if (small.matches && event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        expand(false);
        toggle.focus();
      }
    });
    aside.addEventListener('click', event => {
      if (!small.matches || !event.target.closest('button[aria-pressed]')) return;
      requestAnimationFrame(() => {
        const heading = root.querySelector('.shell > main > h2');
        if (!heading || !aside.isConnected || !small.matches) return;
        expand(false);
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({block:'nearest'});
      });
    });
    small.addEventListener('change', () => {
      const current = document.activeElement;
      if (small.matches && aside.contains(current)) expand(true);
      if (!small.matches && current === toggle) first.focus();
    });
    return true;
  }

  if (!enhance()) {
    const ready = new MutationObserver(() => {
      if (enhance()) ready.disconnect();
    });
    ready.observe(root, {childList:true, subtree:true});
  }
})();
