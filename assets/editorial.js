// Creative Digital Lab · leitura, estudos e exercícios sem serviços externos.
(() => {
  'use strict';
  const all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const find = (sel, root = document) => root.querySelector(sel);
  const pressed = (el, flag) => el.setAttribute('aria-pressed', String(flag));
  const text = (el, value) => { if (el.textContent !== value) el.textContent = value; };
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  function dialogs() {
    for (const box of all('dialog')) {
      find('[data-close]', box).onclick = () => box.close();
      box.addEventListener('click', e => {
        const b = box.getBoundingClientRect();
        if (e.target === box && (e.clientX < b.left || e.clientX > b.right ||
            e.clientY < b.top || e.clientY > b.bottom)) box.close();
      });
    }
  }

  function galleries(box) {
    let current;
    const viewport = find('.ed-viewport',box);
    const zoom = find('[data-zoom]',box);
    function magnify(on) {
      pressed(zoom,on);
      text(zoom, on ? 'Ajustar' : 'Ampliar');
      viewport.classList.toggle('ed-magnified',on);
      viewport.tabIndex = on ? 0 : -1;
      viewport.scrollTo(0,0);
    }
    zoom.onclick = () => {
      const on = !viewport.classList.contains('ed-magnified');
      magnify(on);
      if (on) viewport.focus({ preventScroll:true });
    };
    box.addEventListener('close', () => magnify(false));
    for (const fig of all('.ed-gallery')) {
      const images = all('img', fig);
      let index = 0;
      const caption = find('[data-caption-text]', fig);
      const change = step => {
        index = (index + step + images.length) % images.length;
        const image = images[index];
        images.forEach(el => { el.hidden = el !== image; });
        text(caption, image.dataset.caption);
        if (box.open) {
          magnify(false);
          const preview = image.cloneNode();
          preview.removeAttribute('srcset');
          preview.removeAttribute('sizes');
          preview.loading = 'eager';
          preview.alt = fig.getAttribute('aria-label') + ' · ' + image.dataset.caption;
          viewport.replaceChildren(preview);
          text(find('strong', box), preview.alt);
        }
      };
      find('[data-prev]', fig).onclick = () => change(-1);
      find('[data-next]', fig).onclick = () => change(1);
      find('[data-expand]', fig).onclick = e => {
        current = change;
        e.currentTarget.focus({ preventScroll: true });
        box.showModal();
        change(0);
      };
    }
    find('[data-prev]', box).onclick = () => current(-1);
    find('[data-next]', box).onclick = () => current(1);
    box.addEventListener('keydown', e => {
      if (e.target === viewport || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      current(e.key === 'ArrowLeft' ? -1 : 1);
    });
    let start;
    box.addEventListener('touchstart', e => { start = !viewport.classList.contains('ed-magnified') && e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
    box.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) current(dx < 0 ? 1 : -1);
      start = null;
    }, { passive: true });
  }

  // O carrossel só muda de ferramenta por iniciativa de quem está lendo.
  function tools(deck) {
    const prints = all('.tool-print', deck);
    const stage = find('.tool-prints', deck);
    const status = find('[data-announcement]', deck);
    for (const link of prints) link.setAttribute('href',link.getAttribute('href')+'#pratica');
    let index = 0;
    function advance(step) {
      index = (index + step + prints.length) % prints.length;
      prints.forEach((item,i) => {
        item.dataset.place = i === index ? 'front' : i === (index+1)%prints.length ? 'right' : 'left';
        item.inert = i !== index;
      });
      text(status,prints[index].textContent.trim());
    }
    all('[data-step]',deck).forEach(b => b.onclick = () => advance(Number(b.dataset.step)));
    deck.onkeydown = e => {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const focusPrint = stage.contains(document.activeElement);
      advance(e.key === 'ArrowRight' ? 1 : -1);
      if (focusPrint) prints[index].focus({preventScroll:true});
    };
    let start;
    stage.addEventListener('touchstart',e => { start = e.touches[0]; },{passive:true});
    stage.addEventListener('touchend',e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) advance(dx<0 ? 1 : -1);
    },{passive:true});
  }

  function library() {
    const buttons = all('[data-save]');
    const search = find('.ed-search input');
    const filters = all('[data-filter]');
    const entries = all('[data-entry]');
    const index = entries.map(item => normalize(find('.ed-blurb',item).textContent + ' ' + item.dataset.terms));
    const prefix = 'cdl:leitura:';
    const saved = new Set();
    let type = 'Todos';
    // O histórico desta aba mantém a busca fora da URL e dos links compartilhados.
    function restoreFilters() {
      const previous = history.state?.cdlBlog;
      if (!search || !previous) return;
      type = filters.some(b => b.dataset.filter === previous.topic) ? previous.topic : 'Todos';
      search.value = typeof previous.query === 'string' ? previous.query.slice(0,100) : '';
    }
    function applyFilters() {
      render();
      try {
        history.replaceState({...history.state, cdlBlog:{topic:type,query:search.value}}, '');
      } catch { /* A busca continua funcionando sem acesso ao histórico. */ }
    }
    const live = document.createElement('p');
    live.className = 'ed-toast';
    live.setAttribute('role', 'status');
    document.body.append(live);
    let timer;
    function sync() {
      for (const button of buttons) {
        const key = button.dataset.save;
        try {
          if (localStorage.getItem(prefix + key) === '1') saved.add(key);
          else saved.delete(key);
        } catch { /* A seleção continua disponível na página. */ }
      }
      render();
    }
    function render() {
      for (const button of buttons) {
        const on = saved.has(button.dataset.save);
        pressed(button, on);
        text(find('span',button), on ? 'Salvo' : 'Salvar');
        button.setAttribute('aria-label', (on ? 'Salvo — ' : 'Salvar artigo — ') + button.dataset.title);
      }
      if (!search) return;
      const terms = normalize(search.value).split(/\s+/).filter(Boolean);
      const filtered = terms.length > 0 || type !== 'Todos';
      text(find('[data-count]'), String(saved.size));
      filters.forEach(btn => pressed(btn, type === btn.dataset.filter));
      let count = 0;
      entries.forEach((item,i) => {
        const included = type === 'Todos' || type === item.dataset.topic || (type === 'Salvos' && saved.has(item.dataset.entry));
        item.hidden = !included || !terms.every(term => index[i].includes(term));
        if (!item.hidden) count++;
      });
      find('[data-empty]').hidden = count !== 0;
      text(find('[data-empty] h3'), type === 'Salvos' && !saved.size ?
        'Você ainda não salvou artigos' : 'Nenhum artigo encontrado');
      text(find('[data-empty] p'), type === 'Salvos' && !saved.size ?
        'Use o botão Salvar na capa de um artigo para encontrá-lo aqui.' : 'Experimente outro termo ou retire o filtro de tema.');
      text(find('[data-results]'), count === 1 ? 'Um artigo encontrado.' : count + ' artigos encontrados.');
      find('[data-results]').classList.toggle('ed-sr',!filtered || count === 0);
      find('[data-reset-search]').hidden = !filtered || count === 0;
      find('.ed-entries').classList.toggle('ed-single', count === 1);
      find('.ed-entries').hidden = !count;
    }
    buttons.forEach(btn => btn.addEventListener('click', () => {
      const key = btn.dataset.save;
      const adding = !saved.has(key);
      if (adding) saved.add(key);
      else saved.delete(key);
      let message = adding ? 'Artigo salvo neste navegador.' : 'Artigo removido dos salvos.';
      try {
        if (adding) {
          localStorage.setItem(prefix + key, '1');
          btn.dispatchEvent(new Event('cdl:article-saved', {bubbles:true}));
        } else localStorage.removeItem(prefix + key);
      } catch { message = 'Armazenamento bloqueado. A alteração vale só nesta página.'; }
      render();
      if (btn.closest('[hidden]')) find('[data-filter="Salvos"]').focus({ preventScroll: true });
      text(live, message);
      clearTimeout(timer);
      timer = setTimeout(() => text(live,''), 3000);
    }));
    if (search) {
      restoreFilters();
      window.addEventListener('popstate', () => { restoreFilters(); render(); });
      search.addEventListener('input', applyFilters);
      filters.forEach(btn => btn.onclick = () => { type = btn.dataset.filter; applyFilters(); });
      const views = all('[data-view]');
      const view = mode => {
        find('.ed-entries').classList.toggle('ed-listing', mode === 'lista');
        views.forEach(b => pressed(b, mode === b.dataset.view));
      };
      views.forEach(button => button.onclick = () => {
        const mode = button.dataset.view;
        view(mode);
        try { localStorage.setItem('cdl:exibicao',mode); } catch { /* Preferência temporária. */ }
      });
      try { if (localStorage.getItem('cdl:exibicao') === 'lista') view('lista'); } catch { /* Usar a grade. */ }
      find('[data-show-saved]').onclick = () => {
        type = 'Salvos';
        search.value = '';
        applyFilters();
        find('#leituras').scrollIntoView({block:'start'});
        find('[data-filter="Salvos"]').focus({preventScroll:true});
      };
      find('[data-reset-search]').onclick = find('[data-clear]').onclick = () => {
        type = 'Todos'; search.value = ''; applyFilters(); search.focus();
      };
    }
    window.addEventListener('pageshow', sync);
    window.addEventListener('storage', sync);
    sync();
  }

  async function copy(root, value, done) {
    if (!value) return;
    const feedback = find('[data-feedback]', root);
    try {
      await navigator.clipboard.writeText(value);
      text(feedback, done);
    } catch {
      const fallback = find('[data-address], [data-url], [data-fallback]', root);
      fallback.value = value;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      text(feedback, 'Texto selecionado. Use a opção Copiar do dispositivo.');
    }
  }
  function reader(dialog) {
    const url = find('[data-address]', dialog).value;
    const native = find('[data-native]', dialog);
    const feedback = find('[data-feedback]', dialog);
    all('[data-share]').forEach(btn => {
      btn.onclick = () => {
        text(feedback,'');
        btn.focus({ preventScroll: true });
        dialog.showModal();
      };
    });
    find('[data-copy]', dialog).onclick = () => copy(dialog, url, 'Link copiado.');
    if (navigator.share) {
      native.hidden = false;
      native.onclick = async () => {
        try {
          await navigator.share({ title: document.title, url });
          dialog.close();
        } catch (err) {
          if (err.name !== 'AbortError') text(feedback,'Use Copiar link para compartilhar.');
        }
      };
    }
    find('[data-print]').onclick = () => window.print();
    // Ignore apenas os saltos no próprio artigo para voltar à lista de origem com os filtros.
    const back = find('.post-lead .back');
    if (back) back.addEventListener('click', e => {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const nav = window.navigation;
      if (!nav?.currentEntry) return;
      const entries = nav.entries();
      let index = nav.currentEntry.index - 1;
      while (entries[index]?.sameDocument) index--;
      const prev = entries[index];
      if (!prev?.url) return;
      const from = new URL(prev.url);
      if (from.origin === location.origin && from.pathname === '/blog/') {
        e.preventDefault();
        history.go(index - nav.currentEntry.index);
      }
    });
    const size = find('[data-size]');
    size.onclick = () => {
      const large = find('.reading').classList.toggle('ed-large');
      pressed(size, large);
      size.title = large ? 'Restaurar tamanho do texto' : 'Aumentar texto';
      size.setAttribute('aria-label',size.title);
    };
    const links = all('.ed-sidebar a');
    const sections = links.map(a => document.getElementById(a.hash.slice(1)));
    let scheduled = false;
    function mark() {
      const threshold = Math.min(innerHeight * .44, 270);
      let index = 0;
      sections.forEach((s,i) => { if (s.getBoundingClientRect().top < threshold) index = i; });
      links.forEach((a,i) => {
        if (i === index) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
      scheduled = false;
    }
    function update() {
      if (!scheduled) requestAnimationFrame(mark);
      scheduled = true;
    }
    window.addEventListener('scroll', update, { passive:true });
    window.addEventListener('resize', update);
    update();
  }
  function exercise(root) {
    const kind = root.dataset.lab;
    const inputs = all('input', root);
    const copyButton = find('[data-copy]', root);
    let payload = '';
    const answer = (title, note) => {
      text(find('.ed-answer strong', root), title);
      text(find('.ed-answer p', root), note);
    };
    function check() {
      const count = inputs.filter(item => item.checked).length;
      const next = inputs.findIndex(item => !item.checked);
      const tips = [
        'Procure a resposta do servidor e anote uma referência para acompanhar o teste.',
        'Abra a execução correspondente e confira quais campos chegaram à etapa seguinte.',
        'Consulte a resposta do CRM e procure o identificador que ele devolveu.',
        'Confira o responsável, os filtros e a fila da equipe de vendas.'
      ];
      const tip = next < 0 ? 'Percurso conferido. Repita o teste em ambiente controlado para verificar a regra de duplicidade.' : tips[next];
      answer(count + ' de ' + inputs.length + ' etapas verificadas', tip);
      payload = 'Do formulário ao CRM\n' + inputs.map(el => (el.checked ? '[x] ' : '[ ] ') + el.parentElement.textContent).join('\n') + '\n' + tip;
    }
    function decide() {
      const chosen = inputs.filter(item => item.checked);
      const yes = name => chosen.some(item => item.name === name && item.value === 'sim');
      if (chosen.length < 3) answer(chosen.length + ' de 3 respostas', 'Complete as três respostas para obter uma sugestão.');
      else if (yes('task') && yes('link')) answer('Crie uma página própria', 'Dê à tarefa um título claro, um endereço compartilhável e uma saída para a página de origem.');
      else if (yes('link')) answer('Use uma âncora', 'Mantenha a explicação na mesma página e crie um link para o título do trecho. Teste a chegada pelo celular.');
      else if (yes('extra')) answer('Use um detalhe expansível', 'Deixe a informação principal visível e use um título específico para abrir o complemento.');
      else answer('Mantenha o trecho à vista', 'Coloque a explicação junto da ação que ela orienta. Teste a sequência sem exigir outro clique.');
    }
    function buildUrl() {
      const [destination, ...params] = inputs;
      let message = '';
      payload = '';
      try {
        const raw = destination.value.trim();
        const url = new URL(raw);
        if (!/^https?:\/\/[^/]/i.test(raw) || !['https:', 'http:'].includes(url.protocol) || url.username || url.password || /\s/.test(raw)) throw Error();
        for (const field of params) {
          const value = field.value.trim();
          if (field.required && !value) message = 'Preencha origem, meio e campanha.';
          if (value) url.searchParams.set(field.name, value);
          else url.searchParams.delete(field.name);
        }
        if (!message) payload = url.href;
      } catch { message = 'Informe um endereço completo com https:// ou http://, sem espaços ou credenciais.'; }
      find('[data-url]', root).value = payload;
      text(find('[data-error]', root), message);
      copyButton.disabled = !payload;
    }
    function refresh() {
      find('[data-fallback]',root).hidden = true;
      text(find('[data-feedback]',root), '');
      ({ crm: check, navigation: decide, utm: buildUrl })[kind]();
    }
    if (copyButton) copyButton.onclick = () => copy(root, payload, kind === 'utm' ? 'Link copiado.' : 'Checklist copiado.');
    root.addEventListener('input', refresh);
    find('[data-reset]', root).onclick = () => {
      for (const input of inputs) {
        if (input.type === 'checkbox' || input.type === 'radio') input.checked = input.defaultChecked;
        else input.value = input.defaultValue;
      }
      refresh();
      inputs[0].focus();
    };
    window.addEventListener('pageshow', refresh);
    refresh();
  }
  dialogs();
  if (find('.ed-lightbox')) galleries(find('.ed-lightbox'));
  if (find('.tool-deck')) tools(find('.tool-deck'));
  if (find('[data-save]')) library();
  if (find('.ed-share')) reader(find('.ed-share'));
  const lab = find('[data-lab]:not([data-caderno]):not([data-tdd]):not([data-bdd])');
  if (lab) exercise(lab);
  all('[data-enhance]').forEach(el => { el.hidden = false; });
})();
