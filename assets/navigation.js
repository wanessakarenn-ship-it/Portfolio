const header = document.querySelector('header');
const toggle = document.querySelector('#menu-toggle');
const menu = document.querySelector('#mobile-menu');
const navLinks = [...header.querySelectorAll('.nav-link')];
const destinations = new Set(navLinks.map(link => link.hash));
const sections = [...document.querySelectorAll('main section[id]')]
  .filter(section => destinations.has('#' + section.id));
const desktop = window.matchMedia('(min-width: 1024px)');

function setMenu(open) {
  menu.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}

toggle.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  setMenu(false);
  if (!link.hash) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  target.tabIndex = -1;
  requestAnimationFrame(() => target.focus({ preventScroll: true }));
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || menu.hidden) return;
  setMenu(false);
  toggle.focus();
});
desktop.addEventListener('change', () => setMenu(false));

function syncNavigation() {
  header.classList.toggle('obsidian-scrolled', window.scrollY > 16);
  const activationLine = header.firstElementChild.offsetHeight + 32;
  let current = sections[0];

  for (const section of sections) {
    if (section.getBoundingClientRect().top > activationLine) break;
    current = section;
  }

  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (atBottom && window.scrollY > 0) current = sections.at(-1);

  for (const link of navLinks) {
    if (link.hash === '#' + current?.id) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

let pending = false;
function scheduleNavigationUpdate() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    syncNavigation();
  });
}

window.addEventListener('scroll', scheduleNavigationUpdate, { passive: true });
window.addEventListener('resize', scheduleNavigationUpdate);
window.addEventListener('load', syncNavigation);
syncNavigation();
