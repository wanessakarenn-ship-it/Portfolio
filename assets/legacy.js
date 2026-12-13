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
    "bc-exp": "/experiencia/#bc-exp",
    "bc-areas": "/experiencia/#bc-areas",
    "bc-area-0": "/experiencia/#bc-area-0",
    "bc-area-1": "/experiencia/#bc-area-1",
    "bc-area-2": "/experiencia/#bc-area-2",
    "bc-area-3": "/experiencia/#bc-area-3",
    "bc-area-4": "/experiencia/#bc-area-4",
    "bc-area-5": "/experiencia/#bc-area-5",
    "bc-area-6": "/experiencia/#bc-area-6",
    "bc-area-7": "/experiencia/#bc-area-7",
    "bc-area-8": "/experiencia/#bc-area-8",
    "bc-cases": "/experiencia/#bc-cases",
    "bc-tech": "/experiencia/#bc-tech",
    "experiencia-box-comunicacao": "/experiencia/box-comunicacao/#experiencia-box-comunicacao",
    "box-0": "/experiencia/box-comunicacao/#box-0",
    "box-1": "/experiencia/box-comunicacao/#box-1",
    "box-competencias": "/experiencia/box-comunicacao/#box-competencias",
    "cia-exp": "/experiencia/ciag3/#cia-exp",
    "soub-exp": "/experiencia/soub-digital/#soub-exp",
    "soub-responsabilidades": "/experiencia/soub-digital/#soub-responsabilidades",
    "soub-group-0": "/experiencia/soub-digital/#soub-group-0",
    "soub-group-1": "/experiencia/soub-digital/#soub-group-1",
    "soub-group-2": "/experiencia/soub-digital/#soub-group-2",
    "soub-competencias": "/experiencia/soub-digital/#soub-competencias",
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
    target.search = location.search;
    location.replace(target.href);
  }
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    openChapter();
    addEventListener('hashchange', openChapter);
  }
})();
