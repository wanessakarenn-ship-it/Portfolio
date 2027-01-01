(() => {
  'use strict';
  // Only the personal workspace loads this script. The native login keeps its own session.
  if (!location.pathname.startsWith('/studio-visual/pessoal/') || window !== window.top) return;
  let identity = '', bar, checking = false, pending = false, exiting = false;
  const root = document.getElementById('root');
  const portal = '/membros/#projetos';
  function leave() {
    if (exiting) return;
    exiting = true;
    if (root) root.hidden = true;
    bar?.remove();
    location.replace(portal);
  }
  function display(account) {
    if (bar) return;
    bar = document.createElement('nav');
    bar.id = 'cdl-mos-nav';
    bar.setAttribute('aria-label', 'Área de membros');
    const name = document.createElement('span');
    name.textContent = account.organization + (account.trial ? ' · Teste' : ' · Marketing OS');
    bar.append(name);
    // Plain same-origin links preserve the editor's own save and leave handlers.
    for (const [href, label] of [[portal,'Trocar de projeto'],['/membros/#seguranca','Segurança e sessões']]) {
      const link = document.createElement('a');
      link.href = href;
      link.textContent = label;
      bar.append(link);
    }
    document.body.prepend(bar);
  }
  async function check() {
    if (exiting || document.hidden) return;
    if (checking) { pending = true; return; }
    checking = true;
    try {
      const result = await fetch('./conta.php', {
        method:'POST', credentials:'same-origin', cache:'no-store', redirect:'error',
        headers:{'Content-Type':'application/json','X-MOS-Client':'pessoal'},
        body:JSON.stringify({action:'cdlContext'}),referrerPolicy:'no-referrer'
      });
      if (!result.ok) {
        if (identity && [401,403,410].includes(result.status)) leave();
        return;
      }
      const account = await result.json();
      const valid = account.linked === true && typeof account.context === 'string' && account.context.length === 64;
      if (identity && (!valid || account.context !== identity)) return leave();
      if (valid) {
        identity = account.context;
        display(account);
        if (root) root.hidden = false;
      }
    } catch {
      // A transient outage must not discard edits or change any authentication state.
    } finally {
      checking = false;
      if (pending) { pending = false; void check(); }
    }
  }
  try {
    const bus = new BroadcastChannel('cdl-access');
    bus.onmessage = () => { if (identity && root) root.hidden=true; void check(); };
  } catch {}
  addEventListener('pagehide', () => { if (identity && root) root.hidden = true; });
  addEventListener('pageshow', e => { if (e.persisted) void check(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void check(); });
  setInterval(() => { if (identity) void check(); }, 30000);
  void check();
})();
