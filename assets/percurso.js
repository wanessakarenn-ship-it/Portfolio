// O índice funciona com âncoras. O destaque acompanha a leitura, inclusive ao voltar.
(() => {
  const links = Array.from(document.querySelectorAll('.study-nav a'));
  if (!links.length) return;
  const cards = links.map(link => document.getElementById(link.hash.slice(1)));
  const header = document.querySelector('header.sticky');
  let pending = false;
  let current = -1;
  function sync() {
    pending = false;
    const guide = header.offsetHeight + Math.min(150, innerHeight * .2);
    let active = 0;
    cards.forEach((card, index) => {
      if (card.getBoundingClientRect().top <= guide) active = index;
    });
    if (document.documentElement.scrollHeight - scrollY - innerHeight <= 2) active = cards.length - 1;
    if (current === active) return;
    links[current]?.removeAttribute('aria-current');
    links[active].setAttribute('aria-current', 'location');
    current = active;
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(sync);
  }
  sync();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  if ('ResizeObserver' in window) {
    new ResizeObserver(schedule).observe(document.querySelector('.wk-education-timeline'));
  }
})();

// A pesquisa é local e preserva o histórico vencido fora da lista de cursos.
(() => {
  const input = document.getElementById('busca-curso');
  if (!input) return;
  const filters = Array.from(document.querySelectorAll('[data-filter]'));
  const status = document.querySelector('.course-total');
  const empty = document.querySelector('.course-empty');
  const groups = document.querySelector('.credential-groups');
  const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const catalog = Array.from(groups.children, group => ({
    group,
    courses: Array.from(group.querySelectorAll('.credential-record'), item => ({
      item,
      validate: !!item.querySelector('a'),
      content: normalize(group.dataset.area + ' ' + item.innerText)
    }))
  }));
  let selected = 'todos';
  function update() {
    const terms = normalize(input.value.trim()).split(/\s+/);
    let count = 0;
    for (const {group, courses} of catalog) {
      const start = count;
      for (const {item, content, validate} of courses) {
        const match = selected === 'todos' || group.dataset.area === selected || (selected === 'validar' && validate);
        item.hidden = !match || !terms.every(term => content.includes(term));
        if (!item.hidden) count++;
      }
      group.hidden = count === start;
    }
    status.textContent = count === 0 ? 'Nenhum curso encontrado' : count === 1 ? '1 curso' : count + ' cursos';
    empty.hidden = count !== 0;
    groups.hidden = count === 0;
  }
  function select(area) {
    selected = area;
    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter.dataset.filter === area));
    update();
  }
  for (const filter of filters) filter.addEventListener('click', () => select(filter.dataset.filter));
  empty.querySelector('button').addEventListener('click', () => {
    input.value = '';
    select('todos');
    input.focus();
  });
  input.addEventListener('input', update);
  window.addEventListener('pageshow', update);
  input.closest('label').hidden = false;
  document.querySelector('.course-tools').hidden = false;
  update();
})();
