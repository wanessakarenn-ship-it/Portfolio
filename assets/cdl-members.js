(() => {
'use strict';
const api=window.cdlApi, view=document.querySelector('#mb-view'), menu=document.querySelector('#mb-menu'),msg=document.querySelector('#mb-msg');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const products={
 mos:['Marketing OS','Planeje campanhas, publique conteúdo e acompanhe resultados.','/studio-visual/','/studio-visual/pessoal/'],
 lead:['Lead Intelligence AI','Analise oportunidades e acompanhe a evolução das vendas.','/lead-intelligence/','/lead-intelligence/entrar/'],
 cda:['CDA','Acompanhe avaliações, metas e desenvolvimento da equipe.','/cda/','/cda/login']
};
const labels={active:'Ativo',suspended:'Suspenso',revoked:'Revogado',requested:'Em análise',owner:'Titular',admin:'Administrador',editor:'Gestor de inscritos',member:'Membro'};
const fmt=n=>new Date(n*1000).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
let session, token, page=0, query='', busy=false, current=0, org='';
const route=()=>location.hash.slice(1);
function notice(text){msg.hidden=!text;msg.textContent=text||'';if(text)msg.focus();}
function go(path=''){history.replaceState(null,'','/membros/'+(path?'#'+path:''));return render();}
function readToken(){
 const match=route().match(/^(create|reset|invite)=([a-f0-9]{64})$/);
 if(match){
   token={purpose:match[1],token:match[2]};
   history.replaceState(null,'','/membros/');
 }
}
const email='<label>E-mail<input name="email" type="email" maxlength="254" required autocomplete="email" placeholder="seu@email.com"></label>';
const pass=(fresh=false)=>'<label>Senha<input type="password" name="password" autocomplete="'+(fresh?'new':'current')+'-password" minlength="12" maxlength="128" required placeholder="Pelo menos 12 caracteres"></label>';
const nameInput=(v='')=>'<label>Nome<input name="name" required maxlength="120" autocomplete="name" value="'+esc(v)+'"></label>';
const reason='<label>Motivo da alteração<input required name="reason" maxlength="300" placeholder="Sem dados pessoais"></label>';
const submit=t=>'<button class="mb-fill" type="submit">'+t+'</button>';
const form=(action,body,label)=>'<form data-action="'+action+'">'+body+submit(label)+'</form>';
const button=(action,t,cls='mb-button',data='')=>'<button type="button" class="'+cls+'" data-do="'+action+'" '+data+'>'+t+'</button>';
function auth(path){
 const finish=token&&token.purpose!=='invite';
 let title='Entrar',description='Use sua conta da Creative Digital Lab.',fields=form('login',email+pass(),'Entrar na minha área')+'<a class="mb-link" href="#recuperar">Esqueci minha senha</a>';
 let bottom='Ainda não tem conta? <a class="mb-link" href="#criar">Criar conta</a>';
 if(finish){
   const create=token.purpose==='create';
   title=create?'Concluir cadastro':'Criar nova senha';
   description=create?'Confirme seu nome e defina a senha da sua conta.':'A nova senha encerra as sessões da conta central.';
   fields=form('finish',(create?nameInput():'')+pass(true),create?'Confirmar e criar conta':'Atualizar senha');
   bottom=button('discard','Voltar para o login','mb-link');
 }else if(path==='criar'||path==='recuperar'){
   const create=path==='criar';
   title=create?'Criar conta':'Recuperar acesso';
   description=create?'Enviaremos um link para confirmar seu e-mail. Criar a conta não inicia testes nem inscreve você na newsletter.':'Informe o e-mail da sua conta para receber o link de recuperação.';
   fields=form(create?'create':'reset',email,create?'Enviar confirmação':'Enviar link de recuperação');
   bottom='Já tem acesso? <a class="mb-link" href="#entrar">Entrar</a>';
 }
 if(token?.purpose==='invite')description='Entre com o endereço de e-mail convidado para aceitar o convite.';
 view.innerHTML='<div class="mb-login"><div class="mb-intro"><p class="mb-kicker">Área de membros</p><h1>Seus projetos,<br><em>em um só lugar.</em></h1><p>Acesse suas ferramentas, acompanhe os períodos de teste e gerencie sua conta.</p><img src="/assets/elos-de-vidro.webp" alt=""></div><section class="mb-box"><h2>'+title+'</h2><p>'+description+'</p>'+fields+'<p class="mb-split">'+bottom+'</p></section></div>';
}
function card(key,data){
 const [title,desc,demo,login]=products[key];
 const expired=data?.expires&&data.expires*1000<=Date.now();
 const active=data?.status==='active';
 const linked=Number(data?.linked)===1&&active&&!expired;
 const external=key!=='mos';
 const ids='data-id="'+Number(data?.id||0)+'" data-project="'+key+'"';
 const trial=data?.mode==='trial'||data?.profile==='Teste';
 const direct=trial&&key==='lead'?'/lead-intelligence/teste/':login;
 const status=expired?'Teste encerrado':linked?'Conta vinculada':data?labels[data.status]:'Disponível para conhecer';
 const timing=data?.expires?'<p>Vencimento em '+fmt(data.expires)+' (Brasília)'+(expired?'':' · '+Math.ceil((data.expires*1000-Date.now())/86400000)+' dia(s) restante(s)')+'</p>':'';
 const personal=linked?button(external?'open-product':'enter',trial?'Acessar meu teste':'Acessar','mb-fill',ids):'<a class="mb-button" href="'+direct+'" target="_blank" rel="noopener">Entrar no produto</a>';
 const action=(!data?button('request','Solicitar acesso','mb-link','data-product="'+key+'"'):'');
 const link=key==='mos'&&(!data||active||data.status==='requested')?'<details><summary>'+(linked?'Atualizar vínculo':'Vincular conta existente')+'</summary><p>Entre primeiro no Marketing OS nesta janela, em outra aba, com o mesmo e-mail. Ao confirmar, você poderá abrir essa conta pela área de membros. A titular verificada pode habilitar a administração da CDL.</p><div class="mb-actions"><a class="mb-link" href="'+login+'" target="_blank" rel="noopener">Abrir Marketing OS</a>'+button('link','Confirmar vínculo','mb-mini')+'</div></details>':'';
 const connect=external&&(!data||active||data.status==='requested')?
    '<details><summary>'+(linked?'Gerenciar vínculo':'Vincular conta existente')+'</summary>'+
    (linked?'<p>Autorização até '+fmt(data.renewal)+' (Brasília). Desvincular encerra as sessões deste projeto abertas pelo portal e mantém a conta original.</p>'+
        button('unlink-product','Desvincular esta conta','mb-mini',ids):'')+
    '<p>Entre no produto com o mesmo e-mail verificado e confirme o vínculo. A autorização dura até 30 dias e respeita o vencimento original.</p>'+
    '<div class="mb-actions">'+button('connect-product',linked&&!trial?'Renovar vínculo de equipe':'Conta de equipe','mb-mini','data-project="'+key+'" data-mode="team"')+
    button('connect-product',linked&&trial?'Renovar vínculo do teste':'Teste já ativo','mb-mini','data-project="'+key+'" data-mode="trial"')+'</div></details>':'';
 const allowed=data&&!active&&data.status!=='requested'?'':personal;
 return '<article class="mb-box"><span class="mb-kicker">'+esc(status)+'</span><h2>'+title+'</h2><p>'+desc+'</p>'+(data?'<p>'+esc(data.organization)+' · '+esc(data.profile)+'</p>':'')+timing+'<div class="mb-actions">'+allowed+'<a class="mb-link" href="'+demo+'">Ver demonstração</a></div>'+link+connect+action+'</article>';
}
function projects(d){
 if(d.access.some(a=>Number(a.linked)===1&&a.profile==='Teste'&&a.status==='active'&&a.starts&&a.expires*1000>Date.now())){
   try{
     const choice=()=>JSON.parse(localStorage.getItem('cdl.consent.v1')||'null');
     const at=()=>{
       try{
         const c=choice(),age=Date.now()-c.at;
         return typeof c.bits==='string'&&/^1[01]{3}$/.test(c.bits)&&Number.isSafeInteger(c.at)&&age>=0&&age<180*86400000?c.at:0;
       }catch{return 0;}
     };
     const t=at();
     if(t)api('trial.attribution',{analytics_consent:true,get analytics_at(){return at()===t?t:0;}}).catch(()=>{});
   }catch{}
 }
 const m=session.member;
 const names=new Map(d.access.map(r=>[String(r.org_id),r.organization]));
 const orgs=Array.from(names.keys());
 try{
   const next=sessionStorage.getItem('cdl.selectedOrg');
   if(next){org=next;sessionStorage.removeItem('cdl.selectedOrg');}
   sessionStorage.removeItem('cdl.launch');sessionStorage.removeItem('cdl.intent');
 }catch{}
 if(!orgs.includes(org))org=orgs[0]||'';
 const rows=d.access.filter(r=>String(r.org_id)===org);
 const selector=orgs.length>1?'<label class="mb-stack">Organização<select id="mb-org">'+orgs.map(o=>'<option value="'+esc(o)+'" '+(o===org?'selected':'')+'>'+esc(names.get(o))+'</option>').join('')+'</select></label>':'';
 const renderCards=(items)=>'<div class="mb-grid">'+items.map(k=>card(k,rows.find(r=>r.project===k))).join('')+'</div>';
 const assigned=Object.keys(products).filter(k=>rows.some(r=>r.project===k));
 const other=Object.keys(products).filter(k=>!assigned.includes(k));
 view.innerHTML='<div class="mb-flex"><div><p class="mb-kicker">Minha área · '+esc(m.name)+'</p><h1>Meus projetos</h1></div>'+selector+'</div>'+
 (assigned.length?renderCards(assigned):'<p>Você ainda não tem projetos vinculados. Conheça as ferramentas ou vincule uma conta existente.</p>')+
 (other.length?(assigned.length?'<h2>Conheça outros projetos</h2>':'')+renderCards(other):'')+
 '<p class="mb-small">Escolha “Vincular conta existente” para usar seu login central. Se tiver vínculos diferentes, selecione a organização ou o ambiente de teste acima. As demonstrações são públicas e os testes mantêm o prazo original.</p>';
}
function profile(d){
 view.innerHTML='<h1>Meu perfil</h1><div class="mb-grid"><div class="mb-box"><h2>Minha conta</h2><p>'+esc(session.member.email)+'</p>'+form('profile',nameInput(session.member.name),'Salvar nome')+'<a class="mb-link" href="/inscricao/#preferencias">Preferências de comunicação</a></div><div class="mb-box"><h2>Meus dados</h2>'+button('export','Baixar meus dados')+'<a class="mb-link" href="/contato/">Solicitar correção de e-mail</a><details><summary>'+(d.deletion?'Cancelar pedido de exclusão':'Solicitar exclusão da conta')+'</summary><p>A solicitação vale para a conta central. Os produtos e a newsletter são independentes.</p>'+form('privacy',pass()+'<input type="hidden" name="cancel" value="'+(d.deletion?'1':'0')+'">',d.deletion?'Cancelar pedido':'Enviar pedido')+'</details></div></div>';
}
function security(d){
 view.innerHTML='<h1>Segurança</h1><div class="mb-grid"><div class="mb-box"><h2>Sessões ativas</h2>'+d.sessions.map(r=>'<div class="mb-row"><b>'+esc(r.device)+(r.current?' · Esta sessão':'')+'</b><p>Iniciada em '+fmt(r.started)+' (Brasília)</p>'+(!r.current?button('revoke','Encerrar','mb-mini','data-id="'+r.id+'"'):'')+'</div>').join('')+'</div><div class="mb-box"><h2>Acesso</h2>'+button('reset','Receber link para trocar a senha')+'<p>Ao sair, você encerra as sessões do portal e os acessos vinculados ao Marketing OS, CDA e Lead Intelligence AI em todos os dispositivos. Encerre os logins independentes no próprio produto.</p>'+button('logout','Sair de todos os projetos','mb-fill')+'</div></div>';
}
function updateForm(action,id,values){
 return form('admin.'+action,'<input type="hidden" name="id" value="'+id+'"><label>Alterar para<select name="status">'+values.map(x=>'<option value="'+x+'">'+labels[x]+'</option>').join('')+'</select></label>'+reason,'Confirmar alteração');
}
async function admin(){
 const result=await api('admin.list',{page,search:query});
 const owner=session.member.role==='owner';
 const entries=result.rows.map(r=>{
  const readonly=r.role==='owner'||r.id===session.member.id||(!owner&&r.role!=='member');
  return '<details class="mb-box"><summary>'+esc(r.name)+' · '+esc(r.email)+' · '+labels[r.role]+' · '+labels[r.status]+'</summary><div class="mb-stack">'+
  r.access.map(a=>'<div class="mb-row"><b>'+esc(a.name)+' · '+esc(a.organization)+'</b><p>'+esc(a.profile)+' · '+labels[a.status]+(a.expires?' · '+fmt(a.expires):'')+'</p>'+(readonly?'':updateForm('access',a.id,['active','suspended','revoked'].filter(v=>v!==a.status)))+'</div>').join('')+
  (!r.access.length?'<p>Sem vínculos.</p>':'')+(readonly?'':'<h3>Conta central</h3>'+updateForm('status',r.id,[r.status==='active'?'suspended':'active'])+(owner?'<h3>Perfil de administração</h3>'+updateForm('role',r.id,['member','editor','admin'].filter(v=>v!==r.role)):''))
  +'</div></details>';
 }).join('');
 view.innerHTML='<div class="mb-panel"><h1>Membros e acessos</h1><p>As liberações valem para a área central. Permissões internas e extensões de teste são gerenciadas no painel de cada produto.</p>'+
 '<details class="mb-box"><summary>Convidar para um projeto</summary>'+form('admin.invite',email+'<label>Organização<input required name="org" maxlength="150" value="Creative Digital Lab"></label><label>Projeto<select name="project"><option value="mos">Marketing OS</option><option value="lead">Lead Intelligence AI</option><option value="cda">CDA</option></select></label>'+reason,'Enviar convite')+'</details>'+
 '<div class="mb-box">'+form('search','<label>Pesquisar por nome ou e-mail<input name="q" type="search" value="'+esc(query)+'"></label>','Pesquisar')+'</div>'+
 (entries||'<p>Nenhum membro encontrado.</p>')+'<div class="mb-actions">'+(page?button('prev','Anterior'):'')+(result.more?button('next','Próxima'):'')+'</div>'+
 '<h2>Convites em aberto</h2>'+(result.invites.map(i=>'<p>'+esc(i.email)+' · '+esc(products[i.project]?.[0])+' · expira em '+esc(i.expires_at)+' UTC</p>').join('')||'<p>Nenhum convite pendente.</p>')+
 '<h2>Pedidos de exclusão</h2>'+(result.deletions.map(r=>'<div class="mb-box"><p>'+esc(r.email)+' · '+esc(r.created_at)+' UTC</p>'+(owner?form('admin.erase','<input type="hidden" name="id" value="'+r.id+'">'+reason+'<label><input type="checkbox" name="confirm" required>Conferi a solicitação e autorizo a exclusão definitiva da conta central.</label>','Excluir conta solicitada'):'')+'</div>').join('')||'<p>Nenhum pedido em aberto.</p>')+'</div>';
}
async function render(){
 readToken();notice('');
 try{
  session=await api('session');
  const path=route(), m=session.member;
  current=m?.id||0;
  menu.hidden=!m;
  if(!m||(token&&token.purpose!=='invite')){menu.hidden=true;auth(path);return;}
  const tabs={projetos:'Meus projetos',perfil:'Meu perfil',seguranca:'Segurança'};
  if(session.news_admin)tabs.inscritos='Inscritos e Relacionamento';
  if(session.members_admin)tabs.membros='Membros e Acessos';
  menu.innerHTML=Object.entries(tabs).map(([k,v])=>'<a href="#'+k+'" '+((path||'projetos')===k?'aria-current="page"':'')+'>'+v+'</a>').join('')+button('logout','Sair','mb-link');
  if(token){view.innerHTML='<section class="mb-box"><h1>Convite para projeto</h1><p>Aceitar o convite com '+esc(m.email)+' não inicia testes gratuitos.</p>'+form('finish','','Aceitar convite')+button('discard','Agora não','mb-link')+'</section>';return;}
  if(path==='inscritos'&&session.news_admin){await window.cdlReport(view);return;}
  if(path==='membros'&&session.members_admin){await admin();return;}
  const d=await api('dashboard');
  if(path==='perfil')profile(d);else if(path==='seguranca')security(d);else projects(d);
 }catch(e){view.innerHTML='<h1>Área de membros</h1><p>Não foi possível abrir esta página. <a class="mb-link" href="/membros/">Tentar de novo</a></p>';notice(e.message);}
}
function notifySessions(){
 try{const channel=new BroadcastChannel('cdl-access');channel.postMessage('check');channel.close();}catch{}
}
async function act(action,data,btn){
 if(busy)return;
 busy=true;notice('');if(btn)btn.disabled=true;
 try{
  if(action==='discard'){token=null;return await go();}
  if(action==='search'){query=data.q;page=0;return await admin();}
  if(action==='next'||action==='prev'){page+=action==='next'?1:-1;return await admin();}
  if(action==='connect-product'){
   const {project,mode}=data;
   const r=await api('sso.intent',{project,mode});
   sessionStorage.removeItem('cdl.launch');
   sessionStorage.setItem('cdl.intent',JSON.stringify({project,mode,intent:r.intent,until:Date.now()+600000}));
   location.assign(project==='lead'&&mode==='trial'?'/lead-intelligence/teste/':products[project][3]);return;
  }
  if(action==='open-product'){
   const {project}=data;
   const r=await api('sso.open',{project,id:Number(data.id)});
   const dest=project==='cda'?(r.persona==='rh'?'/cda/rh/pessoas':({ADMIN:'/cda/admin',GESTOR:'/cda/gestao',COLABORADOR:'/cda/meu-painel'})[r.role]):
       r.mode==='trial'?'/lead-intelligence/teste/':'/lead-intelligence/entrar/';
   if(!dest||project!==r.project)throw Error('Acesso inválido.');
   sessionStorage.removeItem('cdl.intent');
   sessionStorage.setItem('cdl.launch',JSON.stringify({project,id:r.id,mode:r.mode}));
   location.assign(dest);return;
  }
  if(action==='unlink-product'){
   if(!confirm('Encerrar o acesso pelo portal? Sua conta no produto será preservada.'))return;
   const r=await api('sso.unlink',{project:data.project,id:Number(data.id),confirm:true});
   notifySessions();await render();notice(r.message);return;
  }
  if(action==='link'){await api('cdlLink',{confirm:true});notifySessions();await render();notice('Conta do Marketing OS vinculada.');return;}
  if(action==='enter'){await api('cdlEnter');location.assign(products.mos[3]);return;}
  if(action==='export'){
   const reply=await api('export');
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(reply,null,2)],{type:'application/json'}));a.download='Meus-dados-CDL.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return;
  }
  if(action==='request')data.project=data.product;
  if(action==='finish')data={...data,...token};
  if(action==='privacy')data.cancel=data.cancel==='1';
  if(action==='reset'&&!data.email)data.email=session.member.email;
  if(action==='admin.erase')data.confirm=data.confirm==='on';
  const reply=await api(action,data);
  if(action==='finish') token=null;
  if(['logout','login','revoke','finish','admin.access','admin.status','admin.erase'].includes(action))notifySessions();
  if(action==='login'||action==='logout'||action==='finish'){query='';page=0;org='';await go();}
  else if(!['create','reset'].includes(action))await render();
  if(reply.message)notice(reply.message);
 }catch(e){notice(e.message);}
 finally{busy=false;if(btn)btn.disabled=false;}
}
document.addEventListener('submit',ev=>{
 const action=ev.target.dataset.action;if(!action)return;
 ev.preventDefault();act(action,Object.fromEntries(new FormData(ev.target)),ev.submitter);
});
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-do]');if(b)act(b.dataset.do,{...b.dataset},b);
});
view.addEventListener('change',e=>{if(e.target.id==='mb-org'){org=e.target.value;render();}});
addEventListener('hashchange',render);
async function check(){
 if(!current||busy||document.hidden)return;
 try{const s=await api('session');if(s.member?.id!==current||s.member?.role!==session.member?.role){view.replaceChildren();await render();}}catch{view.replaceChildren();menu.hidden=true;await render();}
}
document.addEventListener('visibilitychange',check);
addEventListener('pageshow',e=>{if(e.persisted)check();});
try{const channel=new BroadcastChannel('cdl-access');channel.onmessage=check;}catch{}
setInterval(check,30000);
render();
})();
