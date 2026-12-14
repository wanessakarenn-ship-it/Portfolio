// Ferramenta pública, somente leitura. Sem acesso a formulários, conta ou DOM.
(() => {
  'use strict';
  if (window.self !== window.top) return;
  const tool = {
    name: 'consultar_catalogo',
    description: 'Lista os serviços, os projetos, os contatos e os artigos públicos do Creative Digital Lab.',
    inputSchema: {type:'object', properties:{}, additionalProperties:false},
    annotations: {readOnlyHint:true},
    async execute() {
      const result = await fetch('/llms.txt', {credentials:'omit', redirect:'error'});
      if (!result.ok) throw new Error('Catálogo indisponível.');
      return {content:[{type:'text', text:await result.text()}]};
    }
  };
  // Versão atual do WebMCP e navegadores com a implementação anterior.
  // O formulário do rodapé também abre o índice com a API desativada.
  try {
    if (typeof document.modelContext?.registerTool === 'function') {
      document.modelContext.registerTool(tool);
    } else if (typeof navigator.modelContext?.registerTool === 'function') {
      navigator.modelContext.registerTool(tool);
    }
  } catch { /* A navegação normal independe da API experimental. */ }
})();
