(() => {
  const link = document.getElementById('studio-email');
  const button = document.querySelector('.copy-email');
  const status = document.querySelector('.copy-message');
  const address = link.textContent.trim();
  let timer;

  // Se o navegador bloquear a área de transferência, deixa o endereço selecionado.
  function selectAddress() {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(link);
    selection.removeAllRanges();
    selection.addRange(range);
    try {
      if (document.execCommand('copy')) {
        selection.removeAllRanges();
        return true;
      }
    } catch {
      // A seleção também permite copiar pelo menu do navegador.
    }
    return false;
  }

  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    let copied = false;
    try {
      await navigator.clipboard.writeText(address);
      copied = true;
    } catch {
      copied = selectAddress();
    }
    if (copied) button.dispatchEvent(new Event('cdl:email-copied', {bubbles:true}));
    button.classList.toggle('copied', copied);
    status.textContent = copied ? 'E-mail copiado.' : 'Endereço selecionado. Use a opção Copiar.';
    timer = setTimeout(() => {
      status.textContent = '';
      button.classList.remove('copied');
    }, copied ? 3000 : 8000);
  });
})();
