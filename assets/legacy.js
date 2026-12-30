// Endereços compartilhados antes da divisão do portfólio. Só aceita rotas internas conhecidas.
(() => {
  const pages = {
    "projetos": "/projetos/",
    "titulo-projetos": "/projetos/#titulo-projetos",
    "lead-card-title": "/projetos/#lead-card-title",
    "lead-platform-status": "/projetos/#lead-platform-status",
    "studio-card-title": "/projetos/#studio-card-title",
    "wk-studio-examples-heading": "/projetos/#wk-studio-examples-heading",
    "studio-platform-status": "/projetos/#studio-platform-status",
    "projeto-cda": "/projetos/#projeto-cda",
    "cda-title": "/projetos/#cda-title",
    "cda-platform-status": "/projetos/#cda-platform-status",
    "sobre": "/sobre/",
    "intro-title": "/sobre/#intro-title",
    "perfil-detalhado": "/sobre/#perfil-detalhado",
    "titulo-perfil-detalhado": "/sobre/#titulo-perfil-detalhado",
    "experiencia": "/experiencia/",
    "titulo-experiencia": "/experiencia/#titulo-experiencia",
    "softex-exp": "/experiencia/desenvolvimento-de-software/#desenvolvimento",
    "ifg-exp": "/experiencia/mobilidade-urbana/#mobilidade",
    "bc-exp": "/experiencia/#growth",
    "bc-areas": "/experiencia/#captacao",
    "bc-area-0": "/experiencia/#growth-1",
    "bc-area-1": "/experiencia/#growth-2",
    "bc-area-2": "/experiencia/#growth-7",
    "bc-area-3": "/experiencia/#growth-5",
    "bc-area-4": "/experiencia/#growth-3",
    "bc-area-5": "/experiencia/#growth-6",
    "bc-area-6": "/experiencia/#growth-8",
    "bc-area-7": "/experiencia/#growth-4",
    "bc-area-8": "/experiencia/#growth-9",
    "bc-cases": "/experiencia/#integracoes",
    "bc-tech": "/experiencia/#validacao",
    "experiencia-box-comunicacao": "/experiencia/marketing-imobiliario/#imobiliario",
    "box-0": "/experiencia/marketing-imobiliario/#lancamento",
    "box-1": "/experiencia/marketing-imobiliario/#comercial",
    "box-competencias": "/experiencia/marketing-imobiliario/#comercial",
    "cia-exp": "/experiencia/midia-paga/#midia",
    "soub-exp": "/experiencia/gestao-de-marketing/#gestao",
    "soub-responsabilidades": "/experiencia/gestao-de-marketing/#jornada",
    "soub-group-0": "/experiencia/gestao-de-marketing/#jornada",
    "soub-group-1": "/experiencia/gestao-de-marketing/#indicadores",
    "soub-group-2": "/experiencia/gestao-de-marketing/#indicadores",
    "soub-competencias": "/experiencia/gestao-de-marketing/#indicadores",
    "competencias": "/competencias/",
    "titulo-competencias": "/competencias/#titulo-competencias",
    "atuacao": "/servicos/",
    "titulo-atuacao": "/servicos/#titulo-atuacao",
    "creative-digital-lab": "/estudio/",
    "obsidian-lab-title": "/estudio/#obsidian-lab-title",
    "formacao": "/formacao/",
    "titulo-formacao": "/formacao/#titulo-formacao",
    "certificacoes": "/certificacoes/",
    "titulo-certificacoes": "/certificacoes/#titulo-certificacoes",
    "contato": "/contato/",
    "titulo-contato": "/contato/#titulo-contato"
  };
  function openChapter() {
    const key = location.hash.slice(1);
    if (!Object.hasOwn(pages, key)) return;
    const target = new URL(pages[key], location.origin);
    // Após o redirecionamento de uma ficha antiga, abra a atividade correspondente.
    if (location.pathname.startsWith('/experiencia/')) {
      if (target.pathname !== location.pathname.replace(/\/index\.html$/, '/') || !target.hash || location.hash === target.hash) return;
      const section = document.getElementById(target.hash.slice(1));
      if (!section) return;
      const panel = section.closest('details');
      if (panel) panel.open = true;
      history.replaceState(history.state, '', location.pathname + location.search + target.hash);
      section.scrollIntoView();
      return;
    }
    target.search = location.search;
    location.replace(target.href);
  }
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    openChapter();
    addEventListener('hashchange', openChapter);
  }
})();
