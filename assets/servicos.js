// Em telas estreitas ou sem JavaScript, o conteúdo usa as seções nativas.
(() => {
  const guide = document.querySelector('.service-register');
  for (const link of guide.querySelectorAll('[data-practice]')) {
    link.setAttribute('href',link.getAttribute('href')+'#pratica');
  }
  const desktop = matchMedia('(min-width: 900px)');
  const items = [...guide.querySelectorAll('article')];
  const menu = document.createElement('div');
  menu.setAttribute('role', 'tablist');
  menu.setAttribute('aria-label', guide.dataset.label || 'Serviços');
  menu.setAttribute('aria-orientation', 'vertical');

  const areas = items.map((item, index) => {
    const details = item.querySelector('details');
    const content = details.querySelector('.service-copy');
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = 'tab-' + item.id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', item.id);
    for (const node of details.querySelector('summary').children) tab.append(node.cloneNode(true));
    tab.onclick = () => { select(index); remember(index); };
    menu.append(tab);
    details.ontoggle = () => {
      if (desktop.matches) return;
      if (details.open) {
        active = index;
        remember(index);
      } else if (location.hash === '#' + item.id) {
        const other = areas.findIndex(area => area.details.open);
        active = Math.max(0,other);
        remember(other);
      }
    };
    return { item, tab, details, content };
  });
  let active = 0;
  // A cópia do endereço abre a área atual e as setas não enchem o histórico.
  function remember(index) {
    const hash = index < 0 ? '' : '#' + items[index].id;
    if (location.hash === hash) return;
    try {
      history.replaceState(history.state,'',location.pathname + location.search + hash);
    } catch { /* A navegação por abas independe da URL. */ }
  }
  function select(index) {
    active = index;
    areas.forEach(({item,tab}, i) => {
      item.hidden = i !== index;
      tab.tabIndex = i === index ? 0 : -1;
      tab.setAttribute('aria-selected', String(i === index));
    });
  }
  menu.onkeydown = e => {
    const n = areas.length;
    const next = { ArrowDown:(active + 1) % n, ArrowUp:(active + n - 1) % n, Home:0, End:n - 1 };
    if (!Object.hasOwn(next,e.key)) return;
    e.preventDefault();
    select(next[e.key]);
    areas[active].tab.focus();
    remember(active);
  };
  function layout() {
    if (desktop.matches) {
      guide.prepend(menu);
      for (const {item,tab,details,content} of areas) {
        details.replaceWith(content);
        item.setAttribute('role','tabpanel');
        item.setAttribute('aria-labelledby',tab.id);
        item.tabIndex = 0;
      }
      select(active);
    } else if (menu.isConnected) {
      menu.remove();
      areas.forEach(({item,details,content}, i) => {
        item.hidden = false;
        for (const attr of ['role','aria-labelledby','tabindex']) item.removeAttribute(attr);
        content.replaceWith(details);
        details.append(content);
        details.open = i === active;
      });
    }
  }
  function followLink() {
    const index = items.findIndex(item => '#' + item.id === location.hash);
    if (index === -1) return;
    if (desktop.matches) select(index);
    else { active = index; areas[index].details.open = true; }
    requestAnimationFrame(() => items[index].scrollIntoView({block:'start',behavior:'instant'}));
  }
  layout();
  followLink();
  desktop.addEventListener('change',layout);
  window.addEventListener('hashchange',followLink);
})();
