// Uma instalação por documento público. Pré-visualizações locais não geram tráfego.
(() => {
  'use strict';
  const tag = document.currentScript;
  const id = tag.dataset.gtm;
  const {origin, pathname, hash} = location;
  if (id !== 'GTM-5GL9ZX7W' || !['https://creativedigitallab.com.br','https://www.creativedigitallab.com.br'].includes(origin)) return;
  if (document.querySelector('script[data-cdl-container]')) return;
  tag.dataset.cdlContainer = id;

  // O contêiner das demonstrações não pode ler as telas, planilhas ou dados do aplicativo.
  const demos = {
    '/lead-intelligence/': 'Lead Intelligence AI · Demonstração',
    '/cda/': 'CDA · Demonstração',
    '/studio-visual/': 'Marketing OS · Demonstração',
    '/studio-visual/showcase.html': 'Marketing OS · Apresentação',
    '/studio-visual/dashboard.html': 'Marketing OS · Conteúdo e Editorial',
    '/studio-visual/legacy.html': 'Marketing OS · Editor legado',
    '/studio-visual/studio-v2.html': 'Marketing OS · Estúdio Visual'
  };
  const framePath = '/assets/gtm-demo.html';
  const isolated = pathname === framePath;
  const page = isolated ? hash.slice(1) : pathname.replace(/\/index\.html$/, '/');
  const fields = ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization'];
  const key = 'cdl.consent.v1';
  const ttl = 180 * 86400000;
  const valid = bits => typeof bits === 'string' && /^[01]{4}$/.test(bits);
  const signals = bits => Object.fromEntries(fields.map((name,i) => [name, bits?.[i] === '1' ? 'granted' : 'denied']));
  const update = bits => window.gtag('consent', 'update', signals(bits));

  function start(bits) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', signals(null));
    window.gtag('set', 'ads_data_redaction', true);
    if (bits) update(bits);
    if (isolated) window.gtag('set', {cookie_domain: 'none', page_location: origin + page, page_title: demos[page], page_referrer: ''});
    window.gtag('js', new Date());
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
    document.head.append(script);
  }

  if (isolated) {
    if (window === window.top || !Object.hasOwn(demos, page)) return;
    document.title = demos[page];
    // A origem opaca continua sem acesso aos cookies e ao aplicativo.
    try { void document.cookie; } catch {
      Object.defineProperty(document, 'cookie', { get: () => '', set: () => {} });
    }
    let ready = false;
    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.origin !== origin) return;
      const bits = event.data?.cdlConsent;
      if (bits !== null && !valid(bits)) return;
      if (ready) update(bits);
      else { ready = true; start(bits); }
    });
    return;
  }
  if (window !== window.top) return;
  const demo = Object.hasOwn(demos, page);
  if (!demo && /^\/(?:cda|lead-intelligence|studio-visual)\//i.test(pathname)) return;

  function read() {
    try {
      const record = JSON.parse(localStorage.getItem(key));
      const age = Date.now() - record?.at;
      if (valid(record?.bits) && Number.isSafeInteger(record.at) && age >= 0 && age < ttl) return record.bits;
    } catch { /* Sem armazenamento, a decisão vale só nesta página. */ }
    return null;
  }

  function removeDeclined(bits) {
    if (demo) return;
    try {
      for (const entry of document.cookie.split(';')) {
        const name = entry.trim().split('=')[0];
        if (!(bits?.[0] !== '1' && /^_(?:ga(?:_[\w-]+)?|gid|gat(?:_[\w-]+)?)$/.test(name)) &&
            !(bits?.[1] !== '1' && /^_(?:gcl|gac)_[\w-]+$/.test(name))) continue;
        for (const suffix of ['', '; Domain=creativedigitallab.com.br']) {
          document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax' + suffix;
        }
      }
    } catch { /* Cookies indisponíveis. */ }
  }

  let choice = read();
  let notify = update;
  removeDeclined(choice);
  if (demo) {
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Medição da visita à demonstração';
    frame.setAttribute('sandbox','allow-scripts');
    frame.referrerPolicy = 'no-referrer';
    frame.src = framePath + '#' + page;
    // O destino tem origem opaca. Enviar só os quatro bits ao quadro criado aqui.
    notify = bits => frame.contentWindow?.postMessage({cdlConsent:bits}, '*');
    frame.addEventListener('load', () => notify(choice));
    document.body.append(frame);
  } else {
    start(choice);
    // Só intenções públicas. Nunca enviar o destino, o texto ou os parâmetros do link.
    const track = (name, params = {}) => {
      if (choice?.[0] !== '1') return;
      window.gtag('event', name, {page_location: origin + page, ...params});
    };
    document.addEventListener('click', event => {
      const link = event.target.closest?.('a[href^="https://wa.me/"],a[href^="mailto:"]');
      if (!link || event.defaultPrevented) return;
      const service = link.closest('.service-guide article')?.id;
      const params = {channel: link.protocol === 'mailto:' ? 'email' : 'whatsapp'};
      if (['web','automacoes','campanhas','dados','produtos','ia'].includes(service)) params.service = service;
      track('contact_intent', params);
    });
    document.addEventListener('cdl:email-copied', () => track('copy_email'));
    document.addEventListener('cdl:article-saved', event => {
      const slug = event.target.dataset?.save;
      if (slug && /^[a-z0-9-]{1,100}$/.test(slug)) track('save_article', {article_id: slug});
    });
  }

  const host = document.createElement('div');
  host.id = 'cdl-consent';
  const ui = host.attachShadow({mode:'open'});
  const privacy = '<a href="/privacidade/" target="_blank" rel="noopener noreferrer">Política de privacidade</a>';
  ui.innerHTML = [
    '<link rel="stylesheet" href="/assets/consent.css?v=3">',
    '<aside hidden aria-label="Consentimento de cookies">',
      '<h2>Suas escolhas de privacidade</h2>',
      '<p>Você escolhe se permite cookies do Google para análise e anúncios. Sem cookies, o Google ainda pode receber sinais de medição. ', privacy, '.</p>',
      '<div class="actions"><button data-value="0000">Recusar todos</button><button data-value="1111">Aceitar todos</button><button class="subtle" data-open>Personalizar</button></div>',
    '</aside>',
    '<button hidden data-open class="reopen">Cookies</button>',
    '<dialog aria-labelledby="preferences-title">',
      '<div class="heading"><h2 id="preferences-title">Preferências de cookies</h2><button class="close" aria-label="Fechar" type="button">×</button></div>',
      '<p>Escolha o que permite ao Google. Guardamos sua decisão neste navegador por até 180 dias. Você pode mudá-la a qualquer momento.</p>',
      '<label><input type="checkbox" name="analytics_storage"><span><b>Análise de visitas</b>Usar cookies para entender quais páginas você visita.</span></label>',
      '<label><input type="checkbox" name="ad_storage"><span><b>Cookies de publicidade</b>Armazenar ou ler cookies para medir campanhas.</span></label>',
      '<label><input type="checkbox" name="ad_user_data"><span><b>Dados para anúncios</b>Enviar dados de uso ao Google para medir resultados de anúncios.</span></label>',
      '<label><input type="checkbox" name="ad_personalization"><span><b>Anúncios personalizados</b>Usar sua atividade para selecionar anúncios de acordo com seus interesses.</span></label>',
      '<p>', privacy, '</p>',
      '<div class="actions"><button data-value="0000">Recusar todos</button><button data-value="1111">Aceitar todos</button><button class="save">Salvar escolhas</button></div>',
    '</dialog>',
    '<div role="status" hidden></div>'
  ].join('');
  // Mantenha o salto para o conteúdo como primeira parada do teclado.
  const skip = document.body.querySelector(':scope > .skip-link, :scope > a.skip');
  if (skip) skip.after(host);
  else document.body.prepend(host);
  const banner = ui.querySelector('aside');
  const dialog = ui.querySelector('dialog');
  const floating = ui.querySelector('.reopen');
  const triggers = document.querySelectorAll('[data-cdl-cookies]');
  const status = ui.querySelector('[role="status"]');
  const controls = fields.map(field => ui.querySelector('input[name="' + field + '"]'));
  // Deixe espaço para alcançar inclusive o último link do rodapé com o aviso aberto.
  const root = document.documentElement;
  const padding = root.style.scrollPaddingBottom;
  const tail = document.body.style.paddingBottom;
  function reserveSpace() {
    const visible = !banner.hidden;
    const gap = Math.ceil(banner.getBoundingClientRect().height +
      (parseFloat(getComputedStyle(banner).bottom) || 14) + 12) + 'px';
    root.style.scrollPaddingBottom = visible ? gap : padding;
    if (!demo) root.style.setProperty('--cdl-consent-gap', visible ? gap : '0px');
    if (!demo) document.body.style.paddingBottom = visible ? gap : tail;
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(reserveSpace).observe(banner);
  window.addEventListener('resize', reserveSpace);
  document.addEventListener('focusin', event => {
    if (event.target === host || dialog.open) return;
    status.hidden = true;
    const bar = banner.hidden ? floating : banner;
    if (bar.hidden) return;
    const target = event.target;
    const overlaps = (r, b) => r.bottom > b.top && r.top < b.bottom && r.left < b.right && r.right > b.left;
    const rect = target.getBoundingClientRect();
    const box = bar.getBoundingClientRect();
    if (!overlaps(rect, box)) return;
    // Os aplicativos e menus fixos podem ter sua própria área de rolagem.
    if (!bar.classList.contains('above') && !target.closest('dialog,[aria-modal="true"]')) {
      window.scrollBy({top:rect.bottom - box.top + 12, behavior:'instant'});
    }
    if (overlaps(target.getBoundingClientRect(), box)) bar.classList.toggle('above');
  });
  const sync = () => {
    banner.hidden = choice !== null || dialog.open;
    banner.classList.remove('above');
    floating.classList.remove('above');
    reserveSpace();
    floating.hidden = !triggers.length ? !banner.hidden || dialog.open : true;
    controls.forEach((box,i) => { box.checked = choice?.[i] === '1'; });
  };
  let opener;
  function openSettings(event) {
    opener = event.currentTarget;
    status.hidden = true;
    dialog.showModal();
    sync();
  }
  function apply(bits) {
    choice = bits;
    notify(bits);
    removeDeclined(bits);
    sync();
  }
  let hideStatus;
  function save(bits) {
    let saved = false;
    try {
      localStorage.setItem(key, JSON.stringify({bits, at:Date.now()}));
      saved = true;
    } catch {
      try { localStorage.removeItem(key); } catch { /* Bloqueado. */ }
    }
    apply(bits);
    if (dialog.open) dialog.close();
    status.textContent = saved ? 'Preferências salvas.' : 'Armazenamento indisponível. Escolha válida só nesta página.';
    status.hidden = false;
    clearTimeout(hideStatus);
    hideStatus = setTimeout(() => { status.hidden = true; }, 3500);
  }
  for (const el of [...triggers, ...ui.querySelectorAll('[data-open]')]) {
    el.addEventListener('click', openSettings);
    if (el !== floating) el.hidden = false;
  }
  for (const el of ui.querySelectorAll('[data-value]')) el.addEventListener('click', () => save(el.dataset.value));
  ui.querySelector('.save').addEventListener('click', () => save(controls.map(box => Number(box.checked)).join('')));
  ui.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    sync();
    if (opener?.getClientRects().length) opener.focus({preventScroll:true});
    opener = null;
  });
  const refresh = () => {
    const current = read();
    if (choice !== current) apply(current);
  };
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) refresh(); });
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  sync();
})();
