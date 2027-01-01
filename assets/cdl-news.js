(() => {
  'use strict';
  const route = location.pathname.replace(/\/index\.html$/, '/');
  const signup = route === '/inscricao/';
  const source = signup ? 'signup' : route === '/' ? 'home' : route === '/projetos/' ? 'projects' : /^\/blog\/[a-z0-9-]+\/$/.test(route) ? 'blog' : 'footer';
  const compact = source === 'footer';
  let hash = signup ? location.hash : '';
  const params = new URLSearchParams(location.search);
  // Só a página de inscrição recebe links de confirmação. O fragmento não vai para logs nem para o GTM.
  if (signup && (hash || location.search)) history.replaceState(null, '', route);
  if (signup) window.addEventListener('hashchange', event=>{
    if (!/^#(?:confirm=|preferences=|unsubscribe=|preferencias$)/.test(location.hash)) return;
    event.stopImmediatePropagation();
    hash = location.hash;
    history.replaceState(null, '', route);
    if(panel && !processing) openScreen();
  }, true);
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/assets/cdl-news.css?v=1';
  document.head.append(style);

  const topics = ['Marketing digital e performance','Inteligência artificial e automação','Tecnologia e desenvolvimento','Dados e Business Intelligence','Gestão de pessoas e desempenho','Vendas e gestão de leads','SEO e produção de conteúdo','Novas ferramentas e projetos'];
  const productLinks = {
    mos: ['Marketing OS','/projetos/#studio-card-title'],
    lead: ['Lead Intelligence AI','/projetos/#lead-card-title'],
    cda: ['CDA','/projetos/#cda-title']
  };
  let root, panel, context, token = '';
  const api = (action, data) => window.cdlApi('news.' + action, data);
  function consentAt() {
    // O consentimento do canal nunca substitui as escolhas de análise do navegador.
    try {
      const consent = JSON.parse(localStorage.getItem('cdl.consent.v1'));
      const age = Date.now() - consent.at;
      return typeof consent.bits === 'string' && /^1[01]{3}$/.test(consent.bits) &&
        Number.isSafeInteger(consent.at) && age >= 0 && age < 180 * 86400000 ? consent.at : 0;
    } catch { return 0; }
  }
  function track(event, product) {
    if (context.stage || typeof window.gtag !== 'function' || !consentAt()) return;
    const fields = {page_location:location.origin + route, page_referrer:'', form_location:source};
    if (product && Object.hasOwn(productLinks, product)) fields.product = product;
    try { window.gtag('event', event, fields); return true; }
    catch { return false; }
  }
  function campaign() {
    const data = {};
    if (consentAt()) {
      for (const key of ['utm_source','utm_medium','utm_campaign','utm_term','utm_content']) {
        const value = params.get(key);
        if (value && /^[a-z0-9][a-z0-9_.-]{0,79}$/i.test(value) && !/\d{9}/.test(value)) data[key] = value;
      }
    }
    return data;
  }
  const field = (name, label, type = 'text', required = false, auto = 'off') =>
    `<label class="nl-input">${label}<input type="${type}" name="${name}" autocomplete="${auto}" maxlength="${type === 'email' ? 254 : type === 'tel' ? 22 : 120}" ${required?'required':''} aria-describedby="nl-${name}-error"><span id="nl-${name}-error" class="nl-error"></span></label>`;
  const check = (name, title, required = false) =>
    `<label class="nl-check"><input type="checkbox" name="${name}" ${required?'required':''}><span>${title}</span></label>`;
  const legal = '<p class="nl-help">Você pode cancelar a inscrição a qualquer momento. <a href="/privacidade/">Política de Privacidade</a></p>';
  const email = field('email','E-mail','email',true,'email');
  const emailOpt = check('email_consent','Quero receber conteúdos, novidades e comunicações da Creative Digital Lab por e-mail.',true);
  const whatsappOpt = check('whatsapp_consent','Quero receber comunicações da Creative Digital Lab pelo WhatsApp.');
  const honeypot = '<label class="nl-honey" aria-hidden="true">Site<input name="website" tabindex="-1" autocomplete="off"></label>';
  const options = `<fieldset><legend>Quais temas interessam a você?</legend><div class="nl-topics">${topics.map((item,i) => `<label class="nl-check"><input type="checkbox" name="interests" value="${i+1}"><span>${item}</span></label>`).join('')}</div></fieldset>`;
  const additional = `<div class="nl-fields">${field('company','Empresa','text',false,'organization')}${field('job','Cargo','text',false,'organization-title')}${field('area','Área de atuação')}${field('segment','Segmento de mercado')}</div>`;
  const phone = field('whatsapp','WhatsApp com DDD (opcional)','tel',false,'tel');
  const submit = text => `<button type="submit" class="button primary">${text}</button>`;
  const action = (id,text,primary=false) => `<button type="button" data-news="${id}" class="${primary?'button primary':'nl-link'}">${text}</button>`;
  const message = '<p role="status" aria-live="polite" class="nl-notice nl-message" tabindex="-1"></p>';
  function announce(msg, error=false) {
    const node=panel.querySelector('.nl-message');
    node.textContent = msg || '';
    node.classList.toggle('nl-error', error);
    if(error) node.focus();
  }
  let stopView;
  function screen(markup, msg = '', focus = true) {
    stopView?.();
    stopView = undefined;
    // Apenas fragmentos locais. Valores retornados pela API entram por textContent/value.
    panel.innerHTML = message + markup;
    announce(msg);
    panel.tabIndex = -1;
    if (focus) panel.focus();
  }
  function mask(value) {
    const n=value.replace(/\D/g,'').slice(0,15);
    if (!n) return '';
    if (n.length > 11 || value.trim().startsWith('+')) return '+'+n;
    if (n.length <= 2) return '('+n;
    if(n.length<=6) return `(${n.slice(0,2)}) ${n.slice(2)}`;
    const split=n.length>10?7:6;
    return `(${n.slice(0,2)}) ${n.slice(2,split)}-${n.slice(split)}`;
  }
  function validate(input) {
    if (!input || !input.name || input.type==='checkbox') return true;
    let msg = '';
    const value = input.value.trim();
    if (input.required && !value) msg = 'Preencha este campo.';
    else if (input.type === 'email' && (input.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) msg = 'Informe um e-mail válido.';
    else if (input.name==='name' && value && value.length<2) msg = 'Informe seu nome.';
    else if (input.name==='whatsapp' && (value || input.form.elements.whatsapp_consent?.checked) && !/^\d{10,15}$/.test(value.replace(/\D/g,''))) msg = 'Informe um número válido com DDD para usar o WhatsApp.';
    const error=input.closest('label')?.querySelector('.nl-error');
    if(error) error.textContent=msg;
    input.setAttribute('aria-invalid',String(!!msg));
    return !msg;
  }
  function register() {
    token = "";
    const basics=compact ? email : `<div class="nl-fields">${field('name','Nome','text',true,'name')}${email}</div>
      <details><summary>Dados profissionais (opcional)</summary>${additional}</details>${options}${phone}`;
    screen(`<form class="nl-form ${compact?'nl-compact':''}" data-flow="subscribe" novalidate>
      ${basics}${honeypot}<div>${emailOpt}${compact?'':whatsappOpt}</div>${legal}${submit('Quero me inscrever gratuitamente')}</form>
      <div class="nl-actions">${action('manage','Gerenciar minha inscrição')}${compact?'':'<a href="/membros/#criar">Criar conta de membro</a>'}</div>`, '', false);
    const form=panel.querySelector('form');
    let viewed = false, started = false;
    let observer;
    const view = () => {
      if (viewed || !form.isConnected || document.hidden || !consentAt()) return;
      const box = form.getBoundingClientRect();
      if (!box.height || box.top >= innerHeight || box.bottom <= 0) return;
      viewed = !!track('newsletter_view');
      if (viewed) stopView?.();
    };
    // O banner atualiza o armazenamento na mesma aba sem lançar um evento storage.
    // Aguarde a escolha ser salva. Não reproduza interações feitas antes do aceite.
    const consentChoice = event => {
      if (event.target?.id === 'cdl-consent') queueMicrotask(view);
    };
    const changed = event => {
      if (event.key === 'cdl.consent.v1' || event.key === null) view();
    };
    stopView = () => {
      observer?.disconnect();
      window.removeEventListener('click',consentChoice);
      window.removeEventListener('storage',changed);
      window.removeEventListener('pageshow',view);
      document.removeEventListener('visibilitychange',view);
      window.removeEventListener('scroll',view);
    };
    window.addEventListener('click',consentChoice);
    window.addEventListener('storage',changed);
    window.addEventListener('pageshow',view);
    document.addEventListener('visibilitychange',view);
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(e=>e.isIntersecting)) view();
      });
      observer.observe(form);
    } else {
      window.addEventListener('scroll',view,{passive:true});
      view();
    }
    form.addEventListener('input',()=>{
      if (started || !consentAt()) return;
      view();
      started = !!track('newsletter_start');
    });
  }
  function manage() {
    token = "";
    screen(`<h3>Gerencie sua inscrição</h3><p class="nl-notice">Peça um link pessoal para alterar seus interesses ou sair da lista. Não é preciso criar uma conta.</p>
      <form class="nl-form" data-flow="request" novalidate>${email}${submit('Receber link por e-mail')}</form>${action('register','Voltar à inscrição')}`);
  }
  function profile(result) {
    const p = result.profile;
    if (!p) { manage(); announce(result.message); return; }
    const products = (result.products || []).filter(key => Object.hasOwn(productLinks,key));
    const recommend = products.length ? `<div class="nl-recommend"><p class="kicker">Projetos para conhecer</p>${products.map(key=>`<a href="${productLinks[key][1]}" data-product="${key}">${productLinks[key][0]}</a>`).join('')}</div>` : '';
    screen(`<h3>Minhas preferências</h3><p class="nl-help"><strong data-address></strong> · ${p.email_consent?'Newsletter ativa':'Newsletter desativada'}</p>
      ${recommend}<form class="nl-form" data-flow="update" novalidate>
        <div class="nl-fields">${field('name','Nome','text',false,'name')}${phone}</div>${additional}${options}${whatsappOpt}${submit('Salvar preferências')}
      </form><div class="nl-actions">
        ${context.member && signup ? action(p.linked?'unlink':'link',p.linked?'Desvincular da minha conta':'Vincular à minha conta') : ''}
        ${action('export','Baixar meus dados')}${p.email_consent?action('ask-cancel','Cancelar newsletter'):action('register','Inscrever novamente')}
        ${action('ask-delete','Excluir dados da newsletter')}
      </div>${legal}`,result.message);
    panel.querySelector('[data-address]').textContent = p.email;
    const fields=panel.querySelector('form').elements;
    for (const key of ['name','whatsapp','company','job','area','segment']) fields[key].value=key==='whatsapp'?mask(p[key] || ''):p[key] || '';
    fields.whatsapp_consent.checked=!!p.whatsapp_consent;
    panel.querySelectorAll('[name=interests]').forEach(el=>{el.checked=p.interests?.map(String).includes(el.value)});
  }
  let processing=false;
  async function run(task, button) {
    if (processing) return;
    processing=true;
    const prev=button?.textContent;
    if(button){button.disabled=true;button.textContent='Aguarde…';}
    panel.setAttribute('aria-busy','true');
    try { await task(); }
    catch (error) { announce(error.message || 'Não foi possível concluir. Tente novamente.',true); }
    finally {
      panel.removeAttribute('aria-busy');
      if(button){button.disabled=false;button.textContent=prev;}
      processing=false;
      if(hash && hash!=='#newsletter') openScreen();
    }
  }
  function signupPayload(form) {
    const data = new FormData(form);
    const result=Object.fromEntries(data);
    result.interests = data.getAll('interests').map(Number);
    result.whatsapp_consent=data.has('whatsapp_consent');
    if(form.dataset.flow==='subscribe') Object.assign(result,campaign(),{email_consent:data.has('email_consent'),compact,source});
    return result;
  }
  function interactive() {
    let pendingEmail='';
    panel.addEventListener('input',event=>{
      const input=event.target;
      if(input.name==='whatsapp' && input.selectionStart===input.value.length) input.value=mask(input.value);
      validate(input);
      if(input.name==='whatsapp' && input.form.elements.whatsapp_consent?.checked){
        input.form.elements.whatsapp_consent.checked=false;
        announce('Confira o novo número e marque a opção de WhatsApp se quiser receber mensagens.');
      }
      if(input.name==='whatsapp_consent')validate(input.form.elements.whatsapp);
    });
    panel.addEventListener('submit',event=>{
      event.preventDefault();
      const form=event.target;
      const flow=form.dataset.flow;
      const invalid=Array.from(form.querySelectorAll('input')).filter(e=>!validate(e));
      if(invalid.length){invalid[0].focus();return;}
      if(form.elements.email_consent && !form.elements.email_consent.checked){
        announce('Marque a autorização para receber a newsletter por e-mail.',true);
        form.elements.email_consent.focus(); return;
      }
      const data=flow==='request'?{email:form.elements.email.value}:signupPayload(form);
      const measurement=consentAt();
      run(async()=>{
        const result=await api(flow,data);
        if(flow==='update')return profile(result);
        if(flow==='subscribe'){
          if (measurement && measurement===consentAt()) track('newsletter_submit');
          pendingEmail=data.email;
          screen(`<h3>Confira seu e-mail</h3><p class="nl-help">Verifique também a pasta de spam. Depois de confirmar, você pode completar seu perfil e escolher os assuntos da newsletter.</p>
            <div class="nl-actions">${action('resend','Reenviar confirmação')}${action('manage','Gerenciar inscrição')}</div>`,result.message);
        } else screen(`${action('register','Voltar à inscrição')}`,result.message);
      },event.submitter);
    });
    panel.addEventListener('click', event=>{
      const product = event.target.closest('[data-product]')?.dataset.product;
      if(product){
        const measurement=consentAt();
        if (!measurement || !Object.hasOwn(productLinks,product)) return;
        track('newsletter_product_click',product);
        // cdlApi aguarda a sessão antes de serializar o corpo. Reconfira a permissão.
        const saved=api('click',{product,analytics_consent:true,get analytics_at(){
          return measurement===consentAt()?measurement:0;
        }}).catch(()=>{});
        if(!event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey){
          event.preventDefault();
          const href=event.target.closest('[data-product]').href;
          Promise.race([saved,new Promise(resolve=>setTimeout(resolve,750))]).then(()=>location.assign(href));
        }
        return;
      }
      const button = event.target.closest('[data-news]');
      if(!button)return;
      const name=button.dataset.news;
      const measurement=consentAt();
      run(async()=>{
        if(name==='register') {token=''; register(); panel.focus();return;}
        if(name==='manage') return manage();
        if(name==='resend') return announce((await api(name,{email:pendingEmail})).message);
        if(name==='confirm'||name==='preferences'){
          const result = await api(name,{token});
          if (name==='confirm' && measurement && measurement===consentAt()) track('newsletter_confirmed');
          token='';
          return profile(result);
        }
        if(name==='link'||name==='unlink'||name==='me')return profile(await api(name));
        if(name==='ask-cancel')return screen(`<h3>Cancelar a newsletter?</h3><p class="nl-notice">Você deixará de receber os e-mails da newsletter. A conta e a escolha de WhatsApp continuam como estão.</p>${action('unsubscribe','Confirmar cancelamento',true)}${action('me','Voltar')}`);
        if(name==='unsubscribe'){
          const result=await api(name, token?{token}:{});
          if (measurement && measurement===consentAt()) track('newsletter_unsubscribe');
          token='';
          return screen(`<h3>Inscrição cancelada</h3><p class="nl-help">Para mudar a escolha de WhatsApp, abra suas preferências.</p>${action('manage','Gerenciar preferências')}${action('register','Inscrever novamente')}`,result.message);
        }
        if(name==='export'){
          const blob=new Blob([JSON.stringify(await api(name),null,2)],{type:'application/json'});
          const a=document.createElement('a');
          a.download='minha-inscricao.json';
          a.href=URL.createObjectURL(blob);
          a.click();
          setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        }
        if(name==='ask-delete')return screen(`<h3>Excluir os dados da newsletter?</h3><p>Esta ação não pode ser desfeita. Sua conta de membro continuará disponível.</p>${action('delete','Confirmar exclusão',true)}${action('me','Voltar')}`);
        if(name==='delete')return screen(`${action('register','Voltar')}`,(await api(name)).message);
      }, button);
    });

    openScreen();
  }
  function openScreen() {
    const fragment = hash;
    hash = '';
    token = '';
    if (signup && fragment==='#preferencias') {
      screen('<p>Consultando preferências…</p>', '', false);
      return run(async()=>{try {profile(await api('me'));}catch {manage();}});
    }
    if (signup && /^#(confirm|preferences|unsubscribe)=/.test(fragment)) {
      const [key,value] = fragment.substring(1).split('=');
      token=value;
      const titles = {confirm:'Confirmar minha inscrição',preferences:'Abrir minhas preferências',unsubscribe:'Confirmar cancelamento'};
      const notes = {confirm:'Confirme que deseja receber a newsletter neste endereço de e-mail.',preferences:'Use seu link pessoal para consultar e alterar suas escolhas.',unsubscribe:'O cancelamento afeta apenas a newsletter por e-mail. Seus outros acessos serão mantidos.'};
      if (!/^[a-f0-9]{64}$/.test(token)) return manage();
      return screen(`<h3>${key==='confirm'?'Só falta confirmar':key==='preferences'?'Minhas preferências':'Cancelar a newsletter?'}</h3><p>${notes[key]}</p>${action(key,titles[key],true)}${action('manage','Pedir outro link')}`, '', false);
    }
    register();
  }

  window.cdlStartNews = state => {
    if (context || !state?.enabled) return;
    context = state;
    const footer = document.querySelector('footer');
    if (!signup) {
      root=document.createElement('section');
      root.id='newsletter';
      root.className='cdl-news';
      root.setAttribute('aria-labelledby','cdl-invite');
      root.innerHTML=`<div class="site-container"><div class="nl-invite"><p class="lab-eyebrow">Newsletter gratuita</p>
        <h2 class="section-title" id="cdl-invite">Faça parte da <em>Creative Digital Lab</em></h2>
        ${compact ? '' : '<p>Receba conteúdos exclusivos sobre tecnologia, marketing, inteligência artificial, dados e gestão, além de novidades sobre nossos projetos e ferramentas.</p><img loading="lazy" src="/assets/aviao-de-vidro.webp" width="1200" height="800" alt="">'}</div><div class="nl-panel"></div></div>`;
      if (compact) footer.prepend(root);
      else document.querySelector('main .read-next').before(root);
    } else root=document.querySelector('#newsletter');
    panel=root.querySelector('.nl-panel');
    if (!compact) {
      const link=document.createElement('a');
      link.textContent='Newsletter';
      link.href='#newsletter';
      footer.querySelector('nav').append(link);
    }
    interactive();
    if (state.stage) {
      const notice=document.createElement('p');
      notice.className='nl-help';
      notice.textContent='Homologação · Use somente dados fictícios.';
      root.querySelector('.nl-invite').append(notice);
    }
    if(location.hash==='#newsletter')root.scrollIntoView();
    window.addEventListener('pageshow', event=>{
      if(event.persisted && panel.querySelector('[data-address]')) location.reload();
    });
  };
})();
