// Preencha apenas com os endereços HTTPS definitivos das plataformas.
const projectUrls = {
  lead: "https://creativedigitallab.com.br/lead-intelligence/",
  studio: "https://creativedigitallab.com.br/studio-visual/",
  cda: "https://creativedigitallab.com.br/cda/"
};

for (const button of document.querySelectorAll('button[data-platform]')) {
  const value = projectUrls[button.dataset.platform];
  if (!value) continue;

  let url;
  try {
    url = new URL(value);
  } catch {
    continue;
  }
  if (url.protocol !== 'https:' || url.username || url.password) continue;

  const link = document.createElement('a');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.dataset.platform = button.dataset.platform;
  link.append(...button.childNodes);
  button.replaceWith(link);
  document.querySelector(`[data-platform-status="${link.dataset.platform}"]`)?.remove();
}
