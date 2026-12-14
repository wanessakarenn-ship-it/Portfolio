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
  if (isolated) {
    if (window === window.top || !Object.hasOwn(demos, page)) return;
    document.title = demos[page];
    // A origem opaca recusa até leituras. Informe ausência de cookies, sem persistência.
    try { void document.cookie; } catch {
      Object.defineProperty(document, "cookie", { get: () => "", set: () => {} });
    }
  } else {
    if (window !== window.top) return;
    if (Object.hasOwn(demos, page)) {
      const frame = document.createElement('iframe');
      frame.hidden = true;
      frame.title = 'Medição da visita à demonstração';
      frame.setAttribute('sandbox','allow-scripts');
      frame.referrerPolicy = 'no-referrer';
      frame.src = framePath + '#' + page;
      document.body.append(frame);
      return;
    }
    if (/^\/(?:cda|lead-intelligence|studio-visual)\//i.test(pathname)) return;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'
  });
  if (isolated) window.gtag('set', {cookie_domain: 'none', page_location: origin + page, page_title: demos[page], page_referrer: ''});
  window.gtag('js', new Date());
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
  document.head.append(script);
})();
