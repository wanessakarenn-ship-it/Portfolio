import { createJourney } from "./journey/journey.js";
(() => {
const $=q=>document.querySelector(q), main=$("#principal"), menu=$("#menu"), dialog=$("#dialog");
const {read,norm,category}=window.PlanilhaDemo;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const paths={
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  upload:'M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  users:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8.5 10a3.5 3.5 0 1 1 0-7 3.5 3.5 0 1 1 0 7M16 4a3.5 3.5 0 0 1 0 6.5M17 14a6 6 0 0 1 5 6',
  queue:'M8 5H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M9 3h6v4H9zM8 12h8M8 16h5',
  check:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M8 12l3 3 5-6',
  chats:'M9 18H6l-4 3V6a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v2M10 10h10a2 2 0 0 1 2 2v9l-4-3h-8a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2Z',
  draft:'M21 11a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.5-5A9 9 0 1 1 21 11M8 10h8M8 14h4',
  reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6', left:'M20 12H4m6-6-6 6 6 6', right:'M4 12h16m-6-6 6 6-6 6',
  menu:'M3 5h18M3 12h18M3 19h18',x:'M6 6l12 12M18 6 6 18',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 11v5M12 7v.5',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  spark:'M10 3c1 7 2 8 8 9-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-9M19 2v6m-3-3h6',
  file:'M14 2H5v20h14V7zM14 2v6h5M8 12h8m-8 4h6', download:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',
  filter:'M4 19v-4M10 19v-9M16 19V5M22 19V2', trail:'M9 5l7 7-7 7'
};
const icon=(name,size=18)=>`<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
for (const [id,key] of Object.entries({openNav:"menu",closeNav:"x",projects:"left",reset:"reset",signin:"lock"})) $("#"+id).insertAdjacentHTML("afterbegin",icon(key,id==="openNav"?23:16));
const seeds=[
 ["Beatriz Rocha","Estúdio Tangerina","Perdido","Sem orçamento","Gostei da proposta. Estou sem orçamento neste trimestre. Podemos falar em julho?","Indicação"],
 ["Mateus Costa","Nuvem Norte","Desqualificado","Fora da região","Estamos em Vitória e precisamos de atendimento remoto.","Pesquisa"],
 ["Lara Mota","Onda Gráfica","Negociação","Prazo longo","O prazo longo inviabiliza a implantação neste mês.","Evento"],
 ["Pedro Dias","Aroeira Solar","MQL","","","LinkedIn"],
 ["Bárbara Lima","Forma Clara","Perdido","Sem retorno","","Indicação"],
 ["João Marques","Cedro Digital","Em conexão","Sem interesse","Recebi o material ontem e preciso entender o contrato.","Evento"],
 ["Vitória Freire","Solna Arquitetura","Perdido","Preço alto","O preço alto está acima do que planejamos.","Pesquisa"],
 ["Lucas Santana","Ápice Design","Desqualificado","Fora de perfil","Atendemos somente pessoas físicas.","Indicação"],
 ["Júlia Santos","Azul Vento","Negociação","Prazo longo","É um prazo longo para o nosso time.","Pesquisa"],
 ["Rafaela Reis","Lótus Oficina","Em conexão","Sem orçamento","Este mês estamos sem orçamento para compras.","LinkedIn"],
 ["Felipe Cruz","Verde Norte","Ganho","","","Pesquisa"],
 ["Isabela Gomes","Nativa Digital","Ganho","","","Indicação"]
];
const columns=["Lead ID","Nome","Empresa","Status","Motivo de perda","Mensagem fictícia","Lead Source","E-mail","Owner","first_response_minutes","days_in_stage","utm_source","utm_medium","utm_campaign","utm_content","gclid","fbclid"];
const example=[
 ["EX-01","Luana Flores","Flor de Sal","Perdido","Preço alto","Vamos pausar pelo preço alto do projeto.","Pesquisa","luana@example.invalid","Time A","38","4","google","cpc","inverno","video","exemplo-01",""],
 ["EX-02","Ricardo Sá","Orla Papel","Negociação","Falta de prazo","Precisamos rever a proposta comercial.","Evento","ricardo@example.invalid","Time B","8","45","evento","offline","feira","","",""],
 ["EX-03","Marcela Faria","Papiro","Novo","","","LinkedIn","marcela@example.invalid","","","2","linkedin","social","conteudo","post","",""],
 ["EX-04","Hugo Luz","Prado Azul","Ganho","","","Evento","hugo@example.invalid","Time A","6","1","evento","offline","feira","stand","",""],
 ["EX-05","Ana Lima","Campo Claro","Perdido","Sem interesse","","Pesquisa","email-invalido","","","","","","","","",""],
 ["EX-06","Luana Flores","Flor de Sal","Perdido","Preço alto","","Pesquisa","luana@example.invalid","Time A","38","4","google","cpc","inverno","video","exemplo-01",""]
];
const sample=()=>new File(["\uFEFF"+[columns,...example].map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(";")).join("\r\n")],"leads-exemplo.csv",{type:"text/csv;charset=utf-8"});
const decisions=["Confirmado","Divergente","Inconclusivo","Não auditável"];
const sections={overview:["grid","Visão geral"],journey:["filter","Auditoria da jornada"],imports:["upload","Importação"],all:["users","Leads"],chats:["chats","Conversas"],audit:["queue","Fila de auditoria"],done:["check","Revisados"],drafts:["draft","Rascunhos"]};
let data,batches,batch,selection,serial,active,query="",page=0,version=0,notification,readId=0,busy=false,importError="";
const latest=l=>l.runs[0],closed=l=>!!latest(l)?.decision,pending=l=>l.stage!=="Ganho"&&!closed(l);
const draft=l=>["Negociação","Pesquisa","Em conexão","Nutrição","Levantada de mão","Qualificado perdido"].includes(l.stage);
const waiting=()=>data.filter(pending),finished=()=>data.filter(closed),contacts=()=>data.filter(draft);
const item=r=>({...r,id:++serial,runs:[]});
// Rascunhos da revisão ficam nesta aba, separados por lead e fora do histórico.
const reviewDrafts=new WeakMap();
function assess(l) {
  const msg=l.msg||"",reason=l.reason||"";
  // Uma parte de palavra ou uma negação explícita não confirma o motivo.
  const text=msg.toLowerCase(), term=reason.toLowerCase();
  let position=-1;
  for(let i=term?text.indexOf(term):-1;i>=0;i=text.indexOf(term,i+1)){
    const before=text[i-1]||"",after=text[i+term.length]||"";
    if(/[\p{L}\p{N}]/u.test(before)||/[\p{L}\p{N}]/u.test(after))continue;
    position=i;
    break;
  }
  const match=position>=0;
  const denied=match&&(
    /\b(?:nao|nunca)(?: foi| era| e| houve| seria| foi por| foi pelo| foi pela| foi por causa de| considero| achei)?(?: o| a| por| pelo| pela)?$/.test(norm(text.slice(0,position).split(/[.!?;]/).pop())) ||
    /^(?:nao|nunca)\b/.test(norm(text.slice(position+term.length).split(/[.!?;]/)[0]))
  );
  return {result:!msg||!reason?"Não auditável":match&&!denied?"Confirmado":"Inconclusivo",evidence:match?reason:"",position,
    explanation:!msg?"Sem mensagem autorizada para conferir o motivo.":!reason?"O registro não informa o motivo a conferir.":denied?"A mensagem pode negar o motivo registrado. Confira o trecho e o contexto antes de decidir.":match?"O motivo registrado aparece na mensagem. Confira o trecho destacado.":"O motivo não aparece literalmente na mensagem. Isso, por si só, não comprova divergência.",
    decision:"",note:""};
}
const inbox=window.LeadInbox({main,esc,icon,face,dialog,toast,leads:()=>data,
 viewLead:id=>{active="all";query="";page=0;openLead(data.find(v=>v.id===id));}});
let journey;
function reset(){
  journey?.unmount();
  journey=createJourney({demo:true,loadSummary:(sla,days)=>window.journeyDemoSummary(data,batches,sla,days)});
  data=[];serial=0;batch=null;selection=null;query="";page=0;version=0;readId++;busy=false;importError="";
  for(const [i,[person,company,status,reason,msg,source]] of seeds.entries()){
    const l=item({...window.journeyExample(i),lossReason:reason,person,company,status,reason,msg,source,stage:category(status,""),email:"exemplo"+(i+1)+"@example.invalid",ref:"DEMO-"+(i+1)});
    if(i>=6&&i<10){const s=assess(l);s.decision=s.result;s.note="Revisão fictícia de exemplo.";l.runs=[s];}
    data.push(l);
  }
  inbox.reset();
  batches=[{name:"Base de demonstração",count:data.length,duplicate:0,error:0}];
}
function toast(msg){
  const t=$("#toast");clearTimeout(notification);t.textContent=msg;t.hidden=false;
  notification=setTimeout(()=>{t.hidden=true;},4200);
}
function btn(act,text,ico="",type="btn",id=null){
 return `<button type="button" class="${type}" data-act="${act}"${id!=null?` data-id="${id}"`:""}>${ico?icon(ico,16):""}${esc(text)}</button>`;
}
const pill=(t,c="")=>`<span class="pill ${c}">${esc(t)}</span>`;
function face(l){return `<span class="face c${(l.id-1)%5}">${esc(l.person.split(/\s+/).filter(Boolean).slice(0,2).map(v=>Array.from(v)[0]).join("").toUpperCase())}</span>`;}
const name=l=>`<span class="person">${face(l)}<span><b>${esc(l.person)}</b><small>${l.opportunity?esc(l.opportunity)+" · ":""}${esc(l.company||l.source||l.ref||"Sem empresa")}</small></span></span>`;
function nav(){
  $("#crumb").textContent=sections[active][1];
  menu.innerHTML=Object.entries(sections).map(([key,[ico,t]])=>
    (key==="overview"||key==="audit"?`<div class="label">${key==="overview"?"Organização":"Gestão comercial"}</div>`:"")+
    `<button data-act="${key}" ${active===key?'aria-current="page"':''}>${icon(ico)}${t}${key==="audit"?`<b>${waiting().length}</b>`:""}</button>`).join("");
}
const heading=(title,desc,actions="")=>`<div class="heading"><div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div>${actions}</div>`;
const uploadBtn=()=>btn("imports","Importar leads","upload","btn primary");
function start(){
  const todo=waiting(),done=finished(),inScope=todo.length+done.length;
  const pct=inScope?Math.round(100*done.length/inScope):0;
  const stats=[["all","Leads na base",data.length,"Registros importados"],["audit","Na fila de auditoria",todo.length,"Aguardando revisão"],["done","Revisados",done.length,"Com decisão humana"],["drafts","Rascunhos de contato",contacts().length,"Envio desativado"]];
  const stages=new Map();
  data.forEach(l=>stages.set(l.stage,(stages.get(l.stage)||0)+1));
  const bars=[...stages].sort((a,b)=>b[1]-a[1]);
  return `<section class="prism" aria-labelledby="pergunta">
    <div class="prism-intro"><span>Lead Intelligence AI</span> <i aria-hidden="true">·</i> Demonstração</div>
    <h1 id="pergunta">O lead perdeu <em>o interesse?</em></h1>
    <p>Compare o motivo da perda com a conversa e veja o que ficou sem resposta. Use os dados fictícios ou importe um exemplo.</p>
    <div class="prism-actions">${todo.length?btn("next","Auditar próximo lead","queue","btn primary"):btn("done","Ver revisões","check","btn primary")}${btn("journey","Auditar jornada","filter","btn")}${btn("imports","Importar leads","upload","btn")}</div>
   </section>`+
    `<div class="stats">${stats.map(([id,title,n,hint],i)=>`<button class="panel stat" data-act="${id}"><span class="bubble c${i}">${icon(sections[id][0],19)}</span><span>${title}</span><strong>${n}</strong><small>${hint}</small></button>`).join("")}</div>
     <div class="charts"><section class="panel chart"><div class="row"><h2>Leads por etapa</h2>${icon("filter")}</div><div class="bars">${bars.map(([title,n],i)=>`<div class="bar c${i%6}"><span>${esc(title)}</span><progress value="${n}" max="${data.length}" aria-label="${esc(title)}"></progress><b>${n}</b></div>`).join("")}</div></section>
     <section class="panel chart ringbox"><div class="row"><h2>Progresso da auditoria</h2>${icon("queue")}</div>
       <div class="progress"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="51"/><circle cx="60" cy="60" r="51" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 60 60)"/></svg><strong>${pct}%<small>revisados</small></strong></div>
       <div class="legend"><div><i></i>Revisados<b>${done.length}</b></div><div><i></i>Pendentes<b>${todo.length}</b></div><small>Negócios ganhos ficam fora da fila.</small></div></div>
       ${todo.length?btn("audit","Abrir fila de auditoria","right","btn next"):btn("done","Ver revisões","check","btn next")}</section></div>
     <section class="panel"><div class="row phead"><h2>Próximas auditorias</h2>${btn("audit","Ver fila","","link")}</div>
     ${todo.length?todo.slice(0,4).map(l=>leadRow(l,"audit")).join(""):empty("Todas as revisões foram concluídas.")}</section>`;
}
function empty(t){return `<p class="empty">${esc(t)}</p>`;}
function leadRow(l,section){
 const last=latest(l);
 const label=section==="drafts"?"Rascunho":l.stage==="Ganho"?"Ganho":closed(l)?last.decision:last?"Revisar":"Pendente";
 const labelClass=section==="drafts"?"":closed(l)||l.stage==="Ganho"?"ok":"wait";
 return `<button class="leadrow" data-act="detail" data-id="${l.id}">${name(l)}<span class="status">${esc(l.stage)}</span><span class="reason">${esc(l.reason||"Sem motivo registrado")}</span>${pill(label,labelClass)}${icon("trail",16)}</button>`;
}
function listPage(){
 const desc={all:"Consulte os registros e acompanhe o andamento de cada análise.",audit:"Escolha um lead para comparar o motivo registrado com a conversa.",done:"Consulte as decisões humanas e reabra um caso para uma nova análise.",drafts:"A fila de contato é independente da auditoria. Nenhuma mensagem será enviada."};
 return heading(sections[active][1],desc[active],active==="all"?uploadBtn():active==="audit"?btn("done","Ver revisados","check"):btn("audit","Ver fila","queue"))+
 `<section class="panel"><div class="row phead browse"><h2 id="count"></h2><label class="search">${icon("search",16)}<input type="search" id="q" placeholder="Nome, empresa ou ID" aria-label="Buscar leads" value="${esc(query)}"></label></div><div id="results"></div></section>`;
}
function pager(count){
 const pages=Math.ceil(count/10);
 return pages>1?`<div class="pages">${page?btn("prevPage","Anterior","left","link"):""}<span>${page+1} de ${pages}</span>${page+1<pages?btn("nextPage","Próxima","right","link"):""}</div>`:"";
}
function listRows(){
 const list={all:data,audit:waiting(),done:finished(),drafts:contacts()}[active];
 const filtered=list.filter(l=>norm([l.person,l.company,l.ref,l.opportunity,l.email,l.stage,l.reason,l.source,l.phone].join(" ")).includes(norm(query)));
 page=Math.min(page,Math.max(0,Math.ceil(filtered.length/10)-1));
 $("#count").setAttribute("aria-live","polite");
 $("#count").textContent=filtered.length===1?"1 registro":filtered.length+" registros";
 $("#results").innerHTML=filtered.slice(page*10,page*10+10).map(l=>leadRow(l,active)).join("")+pager(filtered.length)||empty(query?"Nenhum resultado para esta busca.":"Não há registros nesta lista.");
}

function importPage(){
 const guide=`<div class="tip">${icon("info")}<span><b>Experimente com dados fictícios.</b> A planilha é lida nesta aba. Nada é enviado ao servidor. Recarregar apaga as alterações.</span></div>`;
 const area=`<div class="two import-grid"><section class="panel pad">
   <h2>Nova importação</h2><p>Use o exemplo ou escolha seu próprio arquivo fictício.</p>
   <div id="drop"><span class="bubble c0">${icon("upload",24)}</span><b>Arraste seu arquivo aqui</b><small>CSV ou XLSX · até 2 MB e 1.000 linhas</small>
   <input id="file" type="file" accept=".csv,.xlsx" aria-label="Arquivo de demonstração" hidden>${btn("file","Selecionar arquivo")}</div>
   <p class="help">Use dados fictícios. Inclua Nome, Empresa, E-mail, Status e Motivo de perda. Para simular a conversa, adicione “Mensagem fictícia”. No Excel, usamos a primeira aba.</p><p class="help">Se um contato tiver vários negócios, use um “ID da oportunidade” diferente para cada um. Repetir o ID não atualiza o registro.</p>
   </section>
   <div><section class="panel pad template"><span class="bubble c1">${icon("file",21)}</span><h2>Planilha de exemplo</h2><p>Seis linhas para testar a classificação, com uma duplicata e um e-mail inválido.</p>
   ${btn("sample","Usar exemplo","spark","btn primary")}${btn("download","Baixar modelo CSV","download","link")}</section>
   <section class="panel pad"><h2>Histórico de importações</h2>${batches.map(b=>`<div class="batch"><b>${esc(b.name)}</b><small>${b.count} ${b.count===1?"adição":"adições"} · ${b.duplicate} ${b.duplicate===1?"duplicata":"duplicatas"} · ${b.error} ${b.error===1?"erro":"erros"}</small></div>`).join("")}</section></div></div>`;
 return heading("Importação","Valide as linhas antes de adicionar dados à demonstração.")+guide+
   (importError?`<p class="failure" role="alert">${esc(importError)}</p>`:"")+
   (busy?`<div class="panel pad" role="status">Lendo as linhas da planilha…</div>`:batch?previewPage():area);
}
function previewPage(){
 const b=batch;
 return `<section class="panel preview"><div class="pad"><div class="row"><h2>Revisão do arquivo</h2>${btn("cancel","Trocar arquivo","","link")}</div>
 <p>${esc(b.name)} · ${b.rows.length} linhas</p>
 <div class="counts">${pill(b.valid+" para importar","ok")}${pill(b.duplicate+(b.duplicate===1?" duplicada":" duplicadas"),"wait")}${pill(b.error+" com erro","bad")}</div>
 <p>Colunas reconhecidas · ${esc(b.fields.join(", "))}</p></div>
 <div class="table"><table><thead><tr><th>Linha</th><th>Lead</th><th>Etapa</th><th>Validação</th></tr></thead><tbody>
 ${b.rows.slice(page*10,page*10+10).map(row=>`<tr><td>${row.no}</td><td>${esc(row.r.person||"Sem nome")}${row.r.opportunity?"<br><small>"+esc(row.r.opportunity)+"</small>":""}<span class="compact-stage">${esc(row.r.stage)}</span></td><td>${esc(row.r.stage)}</td><td>${pill(row.detail,row.state==="error"?"bad":row.state==="ok"&&row.detail==="Pronto"?"ok":"wait")}</td></tr>`).join("")}
 </tbody></table></div>${pager(b.rows.length)}
 <div class="confirm"><p>${b.valid?"Linhas com erros e duplicatas serão ignoradas.":"Nenhuma linha nova e válida para importar."}</p>
 ${b.valid?btn("confirm","Confirmar importação","check","btn primary"):btn("cancel","Escolher outra planilha","left","btn")}</div></section>`;
}
async function load(file){
 if(busy||!file)return;
 const id=++readId;busy=true;batch=null;page=0;importError="";render();
 try {const preview=await read(file,data);if(readId===id)batch=preview;}
 catch(error){if(readId===id)importError=error.message;}
 finally{if(readId===id){busy=false;if(active==="imports")render();}}
}
function confirm(){
 if(!batch?.valid||active!=="imports")return;
 const {name,rows,duplicate,error}=batch;
 const fresh=rows.filter(row=>row.state==="ok").map(row=>item(row.r));
 batch=null;data.unshift(...fresh);batches.unshift({name,count:fresh.length,duplicate,error});
 go(fresh.some(pending)?"audit":"all");
 toast(`Importação concluída. ${fresh.length} ${fresh.length===1?"novo registro":"novos registros"}. Duplicatas ignoradas: ${duplicate}. Linhas inválidas: ${error}.`);
}
function quote(l,a){
 const p=a?.position??-1;
 if(p===-1)return esc(l.msg);
 return esc(l.msg.slice(0,p))+"<mark>"+esc(l.msg.slice(p,p+a.evidence.length))+"</mark>"+esc(l.msg.slice(p+a.evidence.length));
}
function auditResult(l,a){
 const reviewed=!!a.decision;
 const history=version>0, current=!reviewed&&!history;
 const saved=reviewDrafts.get(l);
 return `<div class="row"><h2 tabindex="-1">Resultado simulado</h2>${pill(a.result,a.result==="Confirmado"?"ok":"wait")}</div><p>${esc(a.explanation)}</p>
   ${current?`<form id="review"><fieldset><legend>Decisão do auditor</legend><div class="choices">${decisions.map((d,i)=>`<label><input name="decision" type="radio" value="${i}" required${saved?.choice===String(i)?" checked":""}>${d}</label>`).join("")}</div></fieldset>
   <label for="notes">Observação <small>(opcional)</small></label><textarea id="notes" maxlength="1000" rows="3" placeholder="Registre a justificativa da revisão">${esc(saved?.note)}</textarea>
   <p id="review-draft" role="status"${saved?"":" hidden"}>Rascunho mantido nesta aba até recarregar. Salve para concluir a revisão.</p>
   <button type="submit" class="btn primary">${icon("check",17)}Salvar revisão</button></form>`:
   `<div class="decision"><small>${history?"REVISÃO ANTERIOR":"REVISÃO HUMANA"}</small><h3>${esc(a.decision||"Sem decisão registrada")}</h3>${a.note?`<p>${esc(a.note)}</p>`:""}</div>`}
   <div class="row end">${history?btn("latest","Voltar à análise atual","left","link"):btn("redo","Reprocessar","reset","link")}
   ${!history&&reviewed&&waiting().length?btn("next","Auditar próximo","right","btn"):""}</div>`;
}
function detailPage(){
 const l=selection,a=l.runs[version],won=l.stage==="Ganho";
 return btn("list","Voltar para "+sections[active][1],"left","link trail")+
 `<div class="heading detailhead"><div><h1>${name(l)}</h1><p>${esc(l.stage)} · ${esc(l.source||"Origem não informada")}</p></div>
 ${pill(won?"Fora da fila":closed(l)?"Revisado":"Pendente",won?"":closed(l)?"ok":"wait")}</div>
 <div class="two detail"><div><section class="panel pad">
   <h2>Dados do lead</h2><dl>${[["ID do lead",l.ref],...(l.opportunity?[["ID da oportunidade",l.opportunity]]:[]),["E-mail",l.email],["Telefone",l.phone],["Motivo registrado",l.reason]].map(([k,v])=>`<dt>${k}</dt><dd>${esc(v||"Não informado")}</dd>`).join("")}</dl>
   <hr><div class="row"><h2>Histórico da conversa</h2>${btn("chatLead","Ver conversa","chats","link",l.id)}</div>${l.msg?`<blockquote>${quote(l,a)}</blockquote><small>Mensagem fictícia · Apenas para esta simulação</small>`:`<p>O arquivo não contém uma mensagem fictícia. A análise fica limitada aos campos importados.</p>`}
   </section>
   ${l.runs.length?`<section class="panel pad"><h2>Histórico da auditoria</h2>${l.runs.map((r,i)=>`<button class="history ${i===version?"selected":""}"${i===version?' aria-current="true"':""} data-act="version" data-id="${i}"><b>Análise ${l.runs.length-i}${i===0?" · atual":""}</b><span>${r.decision?esc(r.decision):i===0?"Revisão pendente":"Sem decisão"}</span>${icon("trail",14)}</button>`).join("")}</section>`:""}
 </div>
 <section class="panel pad decisionblock">${won?`<h2>Negócio ganho</h2><p>Leads ganhos ficam fora das filas de auditoria e contato.</p>`:a?auditResult(l,a):`<span class="bubble c1">${icon("spark",23)}</span><h2>Auditoria por evidências</h2><p>A simulação procura o motivo registrado no texto da conversa. Você confere a evidência e registra sua decisão.</p>
 ${btn("run","Simular auditoria","spark","btn primary")}`}
 <p class="help">Esta demonstração usa regras locais, sem chamar uma IA externa ou enviar mensagens.</p></section></div>`;
}
function openLead(l){if(!l)return;selection=l;version=0;render();}
function render(){
 $("#toast").hidden=true;
 nav();
 journey.unmount();
 if(active==="chats"){inbox.show();return;}
 if(active==="journey"){
   main.innerHTML=heading("Auditoria da jornada","Identifique gargalos, confira evidências e priorize as correções.")+'<div id="journey"></div>';
   journey.mount(main.querySelector("#journey"));
   main.focus({preventScroll:true});window.scrollTo(0,0);return;
 }
 main.innerHTML=selection?detailPage():active==="overview"?start():active==="imports"?importPage():listPage();
 if($("#results"))listRows();
 main.focus({preventScroll:true});window.scrollTo(0,0);
}
function renderAnalysis(){
 render();
 const title=$(".decisionblock h2");
 title?.focus({preventScroll:true});
 if(matchMedia("(max-width:820px)").matches)$(".decisionblock")?.scrollIntoView({block:"start"});
}
function go(view){active=view;query="";page=0;selection=null;version=0;render();}
function showMenu(on){
 document.body.classList.toggle("open",on);
 $("#openNav").setAttribute("aria-expanded",String(on));
 if(on){$(".body").inert=true;$("#closeNav").focus();}
 else{$(".body").inert=false;}
}
function askReset(){
 dialog.innerHTML=`<h2 id="dialog-title">Restaurar os dados de exemplo?</h2><p>As importações, revisões, cenários, planos de ação e conversas simuladas nesta aba serão apagadas. A plataforma da equipe não será alterada.</p><div class="row end">${btn("stay","Cancelar")}${btn("restore","Restaurar","","btn primary")}</div>`;
 dialog.showModal();
}
document.addEventListener("click",e=>{
 const target=e.target.closest("button[data-act]");
 if(!target)return;
 const {act,id}=target.dataset;
 if(act==="openNav"){showMenu(true);return;}
 // Keep the trigger visible so the native dialog restores focus on cancel.
 if(act==="reset"){askReset();return;}
 if(act==="stay"){dialog.close();return;}
 if(document.body.classList.contains("open"))showMenu(false);
 if(Object.hasOwn(sections,act)){go(act);return;}
 switch(act){
   case "closeNav":$("#openNav").focus();break;
   case "chatLead":inbox.select(Number(id));go("chats");break;
   case "sample":load(sample());break;
   case "download":{
     const f=sample(),url=URL.createObjectURL(f),a=document.createElement("a");
     a.href=url;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);break;
   }
   case "file":$("#file").click();break;
   case "cancel":batch=null;importError="";page=0;render();break;
   case "confirm":confirm();break;
   case "restore":dialog.close();reset();go("overview");toast("Exemplos restaurados.");break;
   case "next":active="audit";query="";page=0;openLead(waiting()[0]);break;
   case "detail":openLead(data.find(l=>l.id===Number(id)));break;
   case "list":selection=null;render();break;
   case "run":case "redo":
     if(selection && selection.stage!=="Ganho" && !version && (act==="redo"||!selection.runs.length)){
       selection.runs.unshift(assess(selection));active="audit";query="";page=0;renderAnalysis();
       if(act==="redo")toast("Nova análise criada. O lead voltou para a fila de revisão.");
     }break;
   case "version":case "latest":version=Number(id||0);renderAnalysis();break;
   case "prevPage":case "nextPage":page+=act==="nextPage"?1:-1;render();break;
 }
});
document.addEventListener("submit",e=>{
 if(e.target.id!=="review")return;
 e.preventDefault();
 if(!selection||version!==0||closed(selection))return;
 const value=new FormData(e.target).get("decision");
 if(value===null||!decisions[Number(value)])return;
 const run=latest(selection);run.decision=decisions[Number(value)];run.note=$("#notes").value.trim();
 reviewDrafts.delete(selection);
 active="done";page=0;query="";renderAnalysis();toast("Revisão salva. Lead movido para Revisados.");
});
document.addEventListener("change",e=>{if(e.target.id==="file")load(e.target.files[0]);});
document.addEventListener("input",e=>{
 if(e.target.id==="q"){query=e.target.value;page=0;listRows();return;}
 const form=e.target.closest("#review");
 if(!form||!selection||version||closed(selection))return;
 const choice=new FormData(form).get("decision"),note=$("#notes").value;
 if(choice!==null||note)reviewDrafts.set(selection,{choice,note});
 else reviewDrafts.delete(selection);
 $("#review-draft").hidden=!reviewDrafts.has(selection);
});
document.addEventListener("keydown",e=>{
 if(e.key==="Tab" && document.body.classList.contains("open") && !dialog.open){
   const focusable=[...$("#side").querySelectorAll("a[href], button:not([disabled])")].filter(el=>el.getClientRects().length);
   const first=focusable[0],last=focusable.at(-1);
   if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus();}
   if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus();}
 }
 if(e.key==="Escape"&&!dialog.open&&document.body.classList.contains("open")){showMenu(false);$("#openNav").focus();}});
for(const event of ["dragover","dragleave","drop"]){
 document.addEventListener(event,e=>{
   e.preventDefault();
   const drop=e.target.closest("#drop");if(!drop)return;
   drop.classList.toggle("drag",event==="dragover");
   if(event==="drop")load(e.dataTransfer.files[0]);
 });
}
matchMedia("(min-width:961px)").addEventListener("change",()=>showMenu(false));
reset();go(location.hash==="#jornada"?"journey":location.hash==="#conversas"?"chats":"overview");
})();
