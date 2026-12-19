// Mantenha os valores visíveis no nome nativo dos botões.
// As instruções complementares são descrições, inclusive ao trocar o ciclo.
(() => {
  const root = document.getElementById('root');
  if (!root) return;
  function describe() {
    for (const button of root.querySelectorAll(
      'button.matrix-cell[aria-label],button[aria-label^="Desempenho "][aria-label*=", potencial "],button.rp-card[aria-label],button.rp-point[aria-label],button[aria-label="Visualizar Avaliações"],button[aria-label="Visualizar Metas"],button[aria-label="Visualizar Nine Box"]'
    )) {
      const action = button.getAttribute('aria-label').replace(/, 1 pessoas$/, ', 1 pessoa');
      if (!button.textContent.trim()) continue;
      button.setAttribute('aria-description', action);
      if (button.matches('.rp-card')) button.removeAttribute('aria-describedby');
      button.removeAttribute('aria-label');
    }
  }
  new MutationObserver(describe).observe(root, {subtree:true, childList:true, attributes:true, attributeFilter:['aria-label']});
  describe();
})();
