// Ferramenta pública, somente leitura. Sem acesso a formulários, conta ou DOM.
(() => {
  'use strict';
  const context = document.modelContext || navigator.modelContext;
  if (typeof context?.registerTool !== 'function' || window.self !== window.top) return;
  try {
    context.registerTool({
      name: 'consultar_catalogo',
      description: 'Lista os serviços, os projetos, os contatos e os artigos públicos do Creative Digital Lab.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      async execute() {
        const result = await fetch('/llms.txt', {credentials:'omit', redirect:'error'});
        if (!result.ok) throw new Error('Catálogo indisponível.');
        return {content:[{type:'text', text:await result.text()}]};
      }
    });
  } catch { /* A navegação normal independe da API experimental. */ }
})();
