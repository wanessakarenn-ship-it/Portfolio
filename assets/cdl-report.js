(()=>{
  'use strict';
  const labels={active:'Ativa',cancelled:'Cancelada',pending:'Pendente',email:'E-mail',whatsapp:'WhatsApp',mos:'Marketing OS',lead:'Lead Intelligence AI',cda:'CDA',home:'Início',projects:'Projetos',footer:'Rodapé',signup:'Inscrição',blog:'Blog',preferences:'Preferências',link:'Link',admin:'Administração'};
  const interests=['Marketing digital e performance','Inteligência artificial e automação','Tecnologia e desenvolvimento','Dados e Business Intelligence','Gestão de pessoas e desempenho','Vendas e gestão de leads','SEO e produção de conteúdo','Novas ferramentas e projetos'];
  const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const label=key=>Object.hasOwn(labels,key)?labels[key]:key;
  const fmt = date => date ? new Date(date.replace(' ','T')+'Z').toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}) : '—';
  const number = v => Number(v).toLocaleString('pt-BR',{maximumFractionDigits:2});
  function select(key, title, data){
    return `<label class="nl-input">${title}<select name="${key}"><option value="">Todos</option>${data.map(id=>`<option value="${esc(id)}">${esc(key==='interest'?interests[id-1]:label(id))}</option>`).join('')}</select></label>`;
  }
  const filters=`<form class="nl-form" data-report-search>
    <div class="rp-filters"><label class="nl-input">Buscar contato<input name="q" type="search" placeholder="Nome ou e-mail" maxlength="120"></label>
      ${select('status','Situação',['active','pending','cancelled'])}${select('interest','Tema',interests.map((_,i)=>i+1))}
      ${select('product','Projeto',['mos','lead','cda'])}${select('source','Origem',['home','projects','blog','signup','footer'])}
      <label class="nl-input">Campanha<input name="campaign" maxlength="80"></label>
      <label class="nl-input">Inscrição a partir de<input name="from" type="date"></label>
      <label class="nl-input">Até<input name="to" type="date"></label>
    </div>
    <div class="nl-actions"><button class="button primary">Aplicar filtros</button><button type="reset">Limpar filtros</button></div>
    </form>`;
  function bars(title, rows) {
    const max = Math.max(1,...(rows||[]).map(x=>Number(x.value)));
    const list = (rows || []).map(x=>`<li><span>${esc(label(x.label)||'Sem classificação')}</span><b>${number(x.value)}</b>
      <meter min="0" max="${max}" value="${Number(x.value)}" aria-label="${esc(title)}"></meter></li>`).join('');
    return `<div class="rp-series"><h4>${title}</h4>${list?`<ul>${list}</ul>`:`<p>${rows===null?'Integração indisponível.':'Sem registros.'}</p>`}</div>`;
  }
  function metrics(data) {
    const s=data.stats;
    const values = [
      ['Inscritos',number(s.total)],['Ativas',number(s.active)],['Confirmadas',number(s.confirmed)],
      ['Pendentes',number(s.pending)],['Canceladas',number(s.cancelled)],['Taxa de confirmação',Number(s.total)?`${number(s.rate)}%`:'—'],
      ['Variação mensal',s.growth==null?'—':`${s.growth>0?'+':''}${number(s.growth)}`]
    ];
    return `<div class="rp-counts">${values.map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>
      <p class="nl-help">As datas filtram as novas inscrições no período, no horário de Brasília. A taxa compara confirmações com o total de inscrições. A variação é a diferença entre as inscrições deste mês e as do mês anterior.</p>
      <div class="rp-grid">${bars('Inscrições por mês',data.months)}${bars('Interesses',data.interests)}${bars('Origem',data.sources)}${bars('Campanhas',data.campaigns)}${bars('Projetos de interesse',data.products)}${bars('Testes ativados',data.conversions)}</div>`;
  }
  function timeline(title, rows, content){
    return `<details class="rp-history"><summary>${title} (${rows.length})</summary>
      ${rows.length?`<ul>${rows.map(r=>`<li><time>${esc(fmt(r.created_at))}</time><span>${esc(content(r))}</span></li>`).join('')}</ul>`:'<p>Sem registros.</p>'}</details>`;
  }
  function detail(data){
    const p=data.profile;
    return `<div class="rp-detail"><button data-back>← Voltar aos inscritos</button>
      <h3>${esc(p.name||'Contato sem nome')}</h3>
      <p>${esc(p.email)} · ${esc(label(p.status))} · Cadastro em ${esc(fmt(p.created_at))}</p>
      <p>Projetos de interesse · ${esc(data.products.map(label).join(', ')||'Sem registros')}</p>
      ${p.status==='pending'?'<p>Aguarde a confirmação para editar este perfil.</p>':''}<form class="nl-form" data-contact="${Number(p.id)}">
        <div class="nl-fields">${Object.entries({name:'Nome',whatsapp:'WhatsApp',company:'Empresa',job:'Cargo',area:'Área de atuação',segment:'Segmento de mercado'}).map(([key,name])=>`<label class="nl-input">${name}<input name="${key}" value="${esc(p[key])}" maxlength="${key==='whatsapp'?22:120}" ${key==='whatsapp'?'type="tel"':''}></label>`).join('')}</div>
        <fieldset><legend>Interesses</legend><div class="nl-topics">${interests.map((name,i)=>`<label class="nl-check"><input type="checkbox" name="interests" value="${i+1}" ${p.interests.includes(i+1)?'checked':''}><span>${name}</span></label>`).join('')}</div></fieldset>
        <p>E-mail · ${p.email_consent?'autorizado':'sem autorização'}<br>WhatsApp · ${p.whatsapp_consent?'autorizado':'sem autorização'}</p>
        <label class="nl-input">Motivo da alteração (sem dados pessoais)<input name="reason" required minlength="3" maxlength="180"></label>
        <div class="nl-actions"><button class="button primary" value="save" ${p.status==='pending'?'disabled':''}>Salvar alterações</button>
          ${p.email_consent?'<button value="email">Revogar e-mail</button>':''}
          ${p.whatsapp_consent?'<button value="whatsapp">Revogar WhatsApp</button>':''}</div>
        <p class="nl-help">Revogar uma autorização só altera o canal escolhido. Apenas o contato pode conceder novas autorizações.</p>
      </form>
      ${timeline('Interações',data.events,r=>[r.event.replaceAll('_',' '),label(r.detail)].filter(Boolean).join(' · '))}
      ${timeline('Consentimentos',data.consents,r=>[label(r.channel),Number(r.granted)?'Autorizado':'Sem autorização',r.version,label(r.source)].filter(Boolean).join(' · '))}
      ${timeline('Origem e parâmetros UTM',data.sources,r=>[label(r.source),...['source','medium','campaign','term','content'].filter(k=>r['utm_'+k]).map(k=>'utm_'+k+' = '+r['utm_'+k])].join(' · '))}
      ${timeline('Testes ativados',data.conversions,r=>label(r.product))}
      ${timeline('Cancelamentos',data.unsubscribes||[],r=>label(r.source))}</div>`;
  }
  function contacts(data) {
    const list=data.rows.map(r=>`<li><button data-open="${Number(r.id)}">
      <span><b>${esc(r.name||'Completar perfil')}</b><small>${esc(r.email)}</small></span>
      <span>${esc(label(r.status))}<small>${esc(fmt(r.created_at))}</small></span>
      <span>${esc(label(r.source)||'Sem origem')}<small>${esc(r.utm_campaign||'')}</small></span>
      <span aria-hidden="true">→</span></button></li>`).join('');
    return `${metrics(data)}
      <div class="nl-actions"><h3>${number(data.total)} ${Number(data.total)===1?'contato':'contatos'}</h3>
      ${list?'<button data-export="csv">Exportar CSV</button><button data-export="xlsx">Exportar Excel</button>':''}</div>
      ${list?`<ul class="rp-list">${list}</ul>`:'<p>Nenhum contato encontrado. Confira os filtros ou aguarde uma nova inscrição.</p>'}
      ${data.pages>1?`<div class="nl-actions"><button data-page="${Number(data.page)-1}" ${data.page<=1?'disabled':''}>Anterior</button>${number(data.page)} de ${number(data.pages)}<button data-page="${Number(data.page)+1}" ${data.page>=data.pages?'disabled':''}>Próxima</button></div>`:''}
      ${timeline('Histórico administrativo',data.audit,r=>[r.actor_id?'Operador '+r.actor_id:'',r.action,r.target,r.reason].filter(Boolean).join(' · '))}`;
  }
  window.cdlReport = async container => {
    const host=document.createElement('div');
    host.className='cdl-report';
    host.innerHTML=`<h2>Inscritos e Relacionamento</h2>${filters}<p role="status" tabindex="-1"></p><div class="rp-view" tabindex="-1"></div>`;
    container.replaceChildren(host);
    const form=host.querySelector('[data-report-search]');
    const msg=host.querySelector('[role=status]');
    const view=host.querySelector('.rp-view');
    let args={},busy=false;
    const api=(name,body)=>window.cdlApi('admin.news.'+name,body);
    async function run(task){
      if(busy)return;
      busy=true;
      host.setAttribute('aria-busy','true');
      form.inert=view.inert=true;
      msg.textContent='Processando…';
      try {
        const text=await task();
        msg.textContent=text || '';
      }catch(error){
        msg.textContent=error.message||'Falha ao carregar o painel.';
        msg.focus();
      }finally{
        form.inert=view.inert=false;
        host.removeAttribute('aria-busy');
        busy=false;
      }
    }
    function render(html,contact=false,focus=true){
      if(!host.isConnected)return;
      form.hidden=contact;
      view.innerHTML=html;
      if(focus) requestAnimationFrame(()=>view.focus());
    }
    async function list(next,focus=true){
      if(next.from && next.to && next.from>next.to) throw new Error('A data inicial deve ser anterior ou igual à data final.');
      const data=await api('list',next);
      render(contacts(data),false,focus);
      args=next;
    }
    host.addEventListener('submit',event=>{
      event.preventDefault();
      const data=new FormData(event.target);
      if(event.target===form) {
        const filter=Object.fromEntries([...data].filter(([,v])=>v));
        return run(()=>list({...filter,page:1}));
      }
      const id=Number(event.target.dataset.contact);
      const channel=event.submitter?.value;
      const reason=data.get('reason');
      if(!id || !channel)return;
      if(channel!=='save'&&!window.confirm(`Revogar a autorização de ${label(channel)} deste contato?`))return;
      run(async()=>{
        const result=channel==='save'
          ?await api('update',{...Object.fromEntries(data),id,interests:data.getAll('interests').map(Number)})
          :await api('revoke',{id,channel,reason});
        render(detail(result),true);
        return 'Alteração registrada.';
      });
    });
    form.addEventListener('reset',()=>run(()=>list({page:1})));
    host.addEventListener('click',event=>{
      const el=event.target.closest('button');
      if(!el || el.form)return;
      const data=el.dataset;
      if(data.open)return run(async()=>render(detail(await api('detail',{id:Number(data.open)})),true));
      if(data.page)return run(()=>list({...args,page:Number(data.page)}));
      if('back' in data)return run(()=>list(args));
      if(data.export)return run(async()=>{
        const blob=await api('export',{...args,format:data.export});
        if(!(blob instanceof Blob))throw new Error('A exportação não foi concluída.');
        const a=document.createElement('a');
        a.download='inscritos.'+data.export;
        a.href=URL.createObjectURL(blob);
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        return 'Arquivo preparado com os filtros aplicados.';
      });
    });
    await run(()=>list({page:1},false));
  };
})();
