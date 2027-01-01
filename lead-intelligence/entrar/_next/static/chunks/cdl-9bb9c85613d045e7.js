(() => {
  if (window.cdlApi) return;
  let pending;
  async function json(res) {
    const object=await res.json().catch(()=>null);
    if (!res.ok||!object||object.error) {
      const e=new Error(object?.error||'Não foi possível concluir agora. Tente novamente.');
      e.status=res.status; throw e;
    }
    return object;
  }
  const post = (action,data,csrf='') => fetch('/cdl/api.php',{
    method:'POST',cache:'no-store',credentials:'same-origin',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json','X-CDL-CSRF':csrf},
    body:JSON.stringify({...data,action})
  });
  window.cdlApi=async (action,data={})=>{
    if (!pending) pending=post('session',{}).then(json).finally(()=>{pending=null});
    const session=await pending;
    if(action==='session') return session;
    if (action==='cdlLink'||action==='cdlEnter') {
      return json(await fetch('/studio-visual/pessoal/conta.php',{
        method:'POST',credentials:'same-origin',cache:'no-store',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json','X-MOS-Client':'pessoal'},
        body:JSON.stringify({action,cdlCsrf:session.csrf,confirm:data.confirm===true})
      }));
    }
    const res=await post(action,data,session.csrf);
    if (action==='admin.news.export'&&res.ok&&!res.headers.get('Content-Type')?.includes('json'))return res.blob();
    return json(res);
  };
})();

(() => {
  'use strict';
  const script=document.currentScript,project=script.dataset.cdlProduct;
  const read=k=>{try{return JSON.parse(sessionStorage.getItem('cdl.'+k))||{}}catch{return {}}};
  const intent=read('intent'),launch=read('launch');
  const same=r=>r.project===project&&['team','trial'].includes(r.mode)&&(project==='cda'||r.mode===script.dataset.cdlMode);
  const active=same(launch)&&Number.isSafeInteger(launch.id);
  const linking=!active&&same(intent)&&typeof intent.intent==='string'&&intent.until>Date.now();
  if(!active&&!linking)return;
  const mode=(active?launch:intent).mode;
  const remote='https://lead-intelligence-api-prod-1018731261.us-central1.run.app';
  const text=(node,value)=>{node.textContent=value;return node};
  const element=(tag,title)=>text(document.createElement(tag),title);
  const api=window.cdlApi;
  const ready=fn=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',fn,{once:true}):fn();
  const toMember='/membros/#projetos';
  let closing=false,offered=null,cached,refreshing,busy=false,panel,note,commands;
  const label=project==='cda'?'CDA':'Lead Intelligence AI';
  function reset(){
    closing=true;offered=null;cached=null;
    sessionStorage.removeItem('cdl.launch');sessionStorage.removeItem('cdl.intent');
    if(document.body)document.body.replaceChildren();
  }
  async function exit(){
    if(closing)return;
    reset();
    if(active)try{await api('sso.close',{project,id:launch.id})}catch{}
    location.replace(toMember);
  }
  function leave(){
    if(!closing){reset();location.replace('/membros/');}
  }
  async function identity(force=false){
    if(!active||closing)throw Error('Entre pela área de membros.');
    if(!force&&cached)return cached;
    if(!refreshing)refreshing=api('sso.identity',{project,id:launch.id}).then(data=>{
      if(closing||data.project!==project||data.mode!==mode||!data.uid||!data.email||
         (cached&&(cached.uid!==data.uid||cached.tenant_id!==data.tenant_id)))throw Error('Vínculo inválido.');
      if(note)text(note,label+' · '+data.organization);
      return cached=Object.freeze(data);
    }).catch(e=>{leave();throw e}).finally(()=>{refreshing=null});
    return refreshing;
  }
  async function relay(url,options={}){
    if(!active||closing)throw Error('Acesso encerrado.');
    const target=new URL(url);
    if(target.origin!==remote||target.username||target.password||target.hash||!target.pathname.startsWith('/api/'))throw Error('Destino inválido.');
    const auth=await identity(),session=await api('session');
    if(session.member?.email!==auth.email||closing){leave();throw Error('Sessão encerrada.');}
    const headers={'X-CDL-CSRF':session.csrf,'X-CDL-Product':project,'X-CDL-Launch':String(launch.id),
      'X-CDL-Verb':String(options.method||'GET').toUpperCase(),
      'X-CDL-Path':encodeURIComponent(target.pathname.slice(4)+target.search)};
    const persona=new Headers(options.headers).get('X-CDL-Persona');
    if(persona)headers['X-CDL-Persona']=persona;
    if(!(options.body instanceof FormData))headers['Content-Type']='application/json';
    const r=await fetch('/cdl/product.php',{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
      referrerPolicy:'no-referrer',headers,body:options.body,signal:options.signal});
    if(r.headers.get('X-CDL-Session')==='check'&&[401,403].includes(r.status))leave();
    if(closing)throw Error('A sessão foi encerrada.');
    return r;
  }
  function action(title,fn){
    const b=element('button',title);b.type='button';
    b.addEventListener('click',fn);commands.append(b);
  }
  function confirmOffer(){
    if(!panel||!offered||closing||busy)return;
    text(note,'Permitir que a Creative Digital Lab acesse esta conta do '+label+' ('+(mode==='team'?'equipe':'teste')+') por até 30 dias? A autorização ficará criptografada no servidor e poderá ser removida em Meus projetos. O prazo do teste não muda.');
    commands.replaceChildren();
    action('Confirmar vínculo',async()=>{
      if(busy||closing)return;
      busy=true;commands.replaceChildren();text(note,'Conferindo a conta e as permissões no produto…');
      try{
        if(Date.now()>=intent.until)throw Error('O pedido expirou. Inicie novamente na área de membros.');
        const credentials=await offered();offered=null;
        if(!credentials||!credentials.refresh||credentials.mode!==mode)throw Error('Este acesso é de outro tipo. Selecione equipe ou teste na área de membros.');
        const result=await api('sso.link',{project,mode,intent:intent.intent,confirm:true,
          refresh:credentials.refresh,persona:credentials.persona||''});
        sessionStorage.setItem('cdl.selectedOrg',String(result.org_id));
        reset();location.replace(toMember);
      }catch(e){
        offered=null;sessionStorage.removeItem('cdl.intent');
        text(note,e.message||'Não foi possível confirmar o vínculo.');
        action('Voltar à área de membros',exit);
      }
    });
    action('Agora não',exit);
  }
  window.cdlProduct=Object.freeze({active,linking,identity,fetch:relay,exit,
    offer:fn=>{if(linking&&typeof fn==='function'&&!busy){offered=fn;confirmOffer();}}});
  const style=document.createElement('link');style.rel='stylesheet';style.href='/assets/cdl-product.css?v=1';
  document.head.append(style);
  ready(()=>{
    if(closing)return;
    panel=document.createElement('aside');panel.id='cdl-project-tools';
    panel.setAttribute('aria-label','Área de membros da Creative Digital Lab');
    note=element('span',linking?'Entre com o mesmo e-mail da área de membros. Use uma conta de '+(mode==='team'?'equipe.':'teste já ativa.'):label+' · Área de membros');
    note.setAttribute('role','status');
    commands=document.createElement('div');panel.append(note,commands);document.body.prepend(panel);
    action(active?'Trocar de projeto':'Cancelar vínculo',exit);
    if(linking){confirmOffer();return;}
    action('Sair de todos',async()=>{
      if(closing||busy)return;busy=true;
      try{await api('logout');try{new BroadcastChannel('cdl-access').postMessage('check')}catch{}leave();}
      catch{busy=false;text(note,'Falha ao encerrar. Tente novamente.');}
    });
    const check=()=>{if(!closing&&!document.hidden)identity(true).catch(()=>{});};
    try{const bus=new BroadcastChannel('cdl-access');bus.onmessage=check;}catch{}
    document.addEventListener('visibilitychange',check);
    addEventListener('pageshow',e=>{if(e.persisted)check();});
    setInterval(check,30000);check();
  });
  addEventListener('pageshow',e=>{if(e.persisted&&closing)location.replace('/membros/');});
})();
