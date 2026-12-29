import { pillars } from './journey-catalog.js';
import { actions, byKey, levels, outcomes, recordOf, restoreReview, reviewCsv, reviews, signals, teams } from './journey-review.js';
import { mountFunnel, demoScenarios } from './journey-funnel.js';

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = text => text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const fmt = n => n.toLocaleString("pt-BR");
const percent = (v,n) => n ? (v/n).toLocaleString("pt-BR",{style:"percent",maximumFractionDigits:1}):"—";
const tabs = {summary:"Diagnóstico",checks:"Verificações",plan:"Plano de ação",funnel:"Funil e retorno"};
const areas = [...new Set(pillars.map(p=>p.area))];
const selectOptions = (map,value) => Object.entries(map).map(([key,title])=>
  `<option value="${esc(key)}" ${String(value)===key?"selected":""}>${esc(title)}</option>`).join("");
const optionsOf = list => Object.fromEntries(list.map(v=>[v,v]));
const act = (event,title,css="",attrs="") => `<button type="button" class="lj-button ${css}" data-lj="${event}" ${attrs}>${esc(title)}</button>`;
const reviewLink = (key, label, css="lj-text") => act("review",label,css,`data-key="${key}"`);
const statusBadge = status => `<span class="lj-tag lj-${status}">${outcomes[status]}</span>`;
const field = (name,label,values,selected) => `<label class="lj-field">${label}<select name="${name}">${selectOptions(values,selected)}</select></label>`;
function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data],{type}));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}

function snapshot(s) {
  if(!s) return "";
  const points = signals(s);
  const issues = points.filter(m=>m.base && m.n>0);
  const missing = points.filter(m=>!m.base).length;
  return `<div class="lj-insight">
    <div><span class="lj-kicker">Leitura da base</span>
    <h2>${s.total ? (points.length===missing ? "Sem indicadores disponíveis para esta base" : `${issues.length} de ${points.length-missing} indicadores com ocorrências`) : "Ainda não há leads na base"}</h2>
    <p>${s.total ? `${fmt(s.total)} leads cadastrados · ${fmt(s.won)} ganhos · ${fmt(s.lost)} perdidos` : "Importe um arquivo para começar. Você já pode revisar os processos."}</p></div>
    ${issues.length ? reviewLink(issues[0].key,"Revisar "+issues[0].label.toLowerCase(),"lj-light"):act("checks","Abrir verificações","lj-light")}
  </div>
  <div class="lj-box">
    <div class="lj-between"><h2>Pontos de atenção</h2><span class="lj-muted">${missing ? `${missing} sem base de cálculo` : "Todos com base de cálculo"}</span></div>
    <p class="lj-muted">Cada indicador usa os registros que têm o campo necessário. Um mesmo lead pode aparecer em várias linhas. Selecione uma para verificar a causa.</p>
    <div class="lj-readings">${points.map(m=>`<button type="button" data-lj="review" data-key="${m.key}" class="lj-reading">
      <span class="lj-dot ${m.base ? m.n?"lj-attn":"lj-good":""}"></span>
      <span>${esc(m.label)}<small>${esc(m.hint)}</small></span>
      <span class="lj-num">${m.base ? percent(m.n,m.base):"—"}<small>${m.base ? `${fmt(m.n)} de ${fmt(m.base)}` : "Sem base"}</small></span>
      <span aria-hidden="true">›</span></button>`).join("")}</div>
    <details><summary>Quais campos preciso importar?</summary>
    <p>Use Lead Source, Email, Phone, Status e Loss Reason. Para analisar rastreamento inclua utm_source, utm_medium, utm_campaign, utm_content e gclid ou fbclid. Use Owner para o responsável, first_response_minutes para minutos até a resposta e days_in_stage para dias na etapa.</p>
    <p>Para duplicatas e erros, a unidade é a linha dos lotes confirmados. Só registros com tempo mensurável entram no cálculo do prazo. Uma lacuna exige conferência antes de atribuir uma falha.</p></details>
  </div>
  <div class="lj-box"><h2>Resultados por origem</h2><p class="lj-muted">Situação atual dos registros. MQL e SQL mostram a etapa atual, sem presumir passagens anteriores.</p>
  ${s.sources.length ? `<div class="lj-scroll" role="region" tabindex="0" aria-label="Resultados por origem">
  <table><thead><tr>${["Canal","Leads","Com contato","MQL","SQL","Perdidos","Ganhos","% ganhos"].map(c=>`<th scope="col">${c}</th>`).join("")}</tr></thead>
  <tbody>${s.sources.map(c=>`<tr><th scope="row">${esc(c.source)}</th>${[c.total,c.contactable,c.mql,c.sql,c.lost,c.won,percent(c.won,c.total)].map(v=>`<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "<p>Sem origens para exibir.</p>"}
  </div>`;
}

function actionPanel(records) {
  const list=actions(records);
  if (!list.length) return `<div class="lj-box lj-empty"><h2>Qual é a primeira correção?</h2><p>Marque uma verificação como “A corrigir” e defina a equipe e o prazo para incluí-la aqui.</p>${act("checks","Abrir verificações","lj-primary")}</div>`;
  return `<div class="lj-between"><p class="lj-muted">Em aberto por impacto ÷ esforço. Em caso de empate, maior impacto e depois prazo mais próximo. As concluídas ficam no fim.</p>${act("csv","Exportar relatório CSV")}</div>
    ${list.map((r,i)=>`<article class="lj-box">
      <div class="lj-between"><span class="lj-kicker">${r.outcome==="fix"?`Prioridade ${i+1} · `:""}${esc(r.team)} · ${r.due.split("-").reverse().join("/")}</span>${statusBadge(r.outcome)}</div>
      <h3>${esc(r.label)}</h3><p>${esc(r.task)}</p>
      <p class="lj-muted">Impacto ${levels[r.impact].toLowerCase()} · Esforço ${levels[r.effort].toLowerCase()} · ${esc(r.area)}</p>
      <p class="lj-evidence"><b>Evidência</b> ${esc(r.note)}${r.retest?`<br><b>Reteste</b> ${esc(r.retest)}`:""}</p>
      ${reviewLink(r.key,r.outcome==="fix"?"Revisar ou registrar reteste":"Consultar correção")}
    </article>`).join("")}`;
}

function editor(check, old, summary) {
  const signal=summary && signals(summary).find(m=>m.key===check.key);
  const o=old?.outcome||"open";
  const choices={open:"Selecione o resultado",ok:"Conforme",fix:"A corrigir",na:"Não se aplica"};
  if (["fix","done"].includes(o)) choices.done="Corrigido";
  return `<form data-editor="${check.key}" class="lj-box lj-editor">
    <div class="lj-between"><span class="lj-kicker">${esc(check.area)} · Pilar ${check.pillar}</span>${act("back","Voltar","lj-text")}</div>
    <h2 tabindex="-1" id="lj-question">${esc(check.label)}</h2>
    <p>${esc(check.how)}</p>
    ${signal ? `<p class="lj-evidence"><b>${signal.base?`${signal.n} de ${signal.base} · ${percent(signal.n,signal.base)}`:"Sem base de cálculo"}</b> ${esc(signal.hint)}</p>` : ""}
    <p class="lj-muted"><b>Ação sugerida</b> ${esc(check.action)}</p>
    <label class="lj-field">Resultado<select name="outcome">${selectOptions(choices,o)}</select></label>
    <label class="lj-field">Evidência ou justificativa<textarea required name="note" maxlength="400" rows="3" placeholder="Ex. 4 de 18 registros ficaram sem responsável no lote de maio.">${esc(old?.note)}</textarea></label>
    <small>Use dados agregados. Evite nomes, contatos, mensagens ou credenciais.</small>
    <fieldset data-todo><legend>Plano de ação</legend>
    <label class="lj-field">O que vai mudar?<textarea required name="task" maxlength="240" rows="2">${esc(old?.task||check.action)}</textarea></label>
    <div class="lj-fields">${field("team","Equipe",optionsOf(teams),old?.team||({Vendas:"Vendas",Integrações:"Tecnologia",Aquisição:"Marketing",Experiência:"Marketing"}[check.area]||check.area))}
      <label class="lj-field">Prazo<input type="date" name="due" max="9999-12-31" required value="${esc(old?.due)}"></label>
      ${field("impact","Impacto",levels,old?.impact||2)}${field("effort","Esforço",levels,old?.effort||2)}
    </div><label data-test class="lj-field">Resultado do reteste<textarea required rows="2" name="retest" maxlength="400">${esc(old?.retest)}</textarea></label></fieldset>
    <p role="alert" class="lj-error"></p>
    <div class="lj-between"><div class="lj-row"><button type="submit" class="lj-button lj-primary">Salvar revisão</button>${act("back","Cancelar")}</div>
    ${old?act("clear","Voltar a pendente","lj-text"):""}</div>
    </form>`;
}

export function createJourney({loadSummary, demo = false}) {
  let root, controller, listeners, summary, error, busy;
  let tab="summary", editing="", filter="", area="", status="", hint="";
  let book={version:"li-journey-1",demo,records:{},sla:15,days:30,scenarios:demo ? demoScenarios() : []};
  const get = selector => root.querySelector(selector);
  const outcome = c => book.records[c.key]?.outcome || "open";
  const filtered = () => reviews.filter(c => (!area||area===c.area) && (!status||status===outcome(c)) &&
    norm([c.pillar,c.title,c.area,c.label,c.how,c.action].join(" ")).includes(norm(filter.trim())));
  function list() {
    const matching=filtered();
    const groups=new Map();
    for(const c of matching) {
      if(!groups.has(c.pillar))groups.set(c.pillar,[]);
      groups.get(c.pillar).push(c);
    }
    get("[data-size]").textContent=`${groups.size} de ${pillars.length} pilares · ${matching.length} de ${reviews.length} verificações`;
    get("[data-list]").innerHTML=[...groups.values()].map(group=>`<section class="lj-box">
      <span class="lj-kicker">${group[0].area} · Pilar ${group[0].pillar}</span><h3>${esc(group[0].title)}</h3>
      ${group.map(c=>`<button type="button" class="lj-line" data-lj="review" data-key="${c.key}"><span>${esc(c.label)}</span>${statusBadge(outcome(c))}<span aria-hidden="true">›</span></button>`).join("")}
    </section>`).join("") || `<div class="lj-empty lj-box">Sem resultados. ${act("resetFilters","Limpar filtros","lj-text")}</div>`;
  }
  function editorFlags() {
    const form=get("[data-editor]");
    const result=form.elements.outcome.value;
    const todo=get("[data-todo]");
    todo.hidden=todo.disabled=!["fix","done"].includes(result);
    get("[data-test]").hidden=form.elements.retest.disabled=result!=="done";
  }
  function render() {
    const {records,sla,days}=book;
    const count=Object.keys(records).length;
    const fixes=actions(records).filter(a=>a.outcome==="fix").length;
    root.innerHTML=`<div class="lj-wrap">
      <div class="lj-between lj-top">
        <div class="lj-overall"><span>${count} de ${reviews.length} verificações revisadas</span><progress value="${count}" max="${reviews.length}" aria-label="Itens revisados"></progress></div>
        <div class="lj-row">${act("save","Salvar cópia") + act("load","Abrir cópia") + act("csv","Relatório CSV")}
          <input type="file" accept=".json,application/json" aria-label="Abrir cópia da auditoria" hidden data-upload>
        </div>
      </div>
      <div class="lj-tabs" role="group" aria-label="Áreas da auditoria">${Object.entries(tabs).map(([k,name])=>act(k,name+(k==="plan"&&fixes?` (${fixes})`:""),"",`aria-pressed="${k===tab}"`)).join("")}</div>
      <div class="lj-note" role="status">${esc(hint)}</div>
      <div data-view class="lj-stack"></div>
      <p class="lj-footer">${demo?"Demonstração com dados fictícios. ":""}As revisões e os cenários ficam nesta sessão. Salve uma cópia para retomar em outro momento. A cópia não inclui a base de leads.</p>
    </div>`;

    if(!busy||editing||tab!=="summary")hint="";
    const dest=get("[data-view]");
    if(editing) {
      dest.innerHTML=editor(byKey.get(editing),records[editing],summary);
      editorFlags();
    } else if(tab==="checks") {
      dest.innerHTML=`<div class="lj-box">
        <div class="lj-filters">
          <label class="lj-field">Buscar<input name="q" type="search" maxlength="100" placeholder="Ex. WhatsApp, CAC, LGPD" value="${esc(filter)}"></label>
          ${field("area","Área",{"":"Todas as áreas",...optionsOf(areas)},area)}
          ${field("status","Resultado",{"":"Todos",...outcomes},status)}
        </div>
        <div class="lj-between"><span data-size role="status"></span>${act("resetFilters","Limpar filtros","lj-text")}</div>
      </div><div class="lj-catalog" data-list></div>`;
      list();
    } else if(tab==="plan") dest.innerHTML=actionPanel(records);
    else if(tab==="funnel") mountFunnel(dest,book.scenarios,demo,()=>{get(".lj-note").textContent="Cenários atualizados nesta sessão.";});
    else {
      dest.innerHTML=`<form class="lj-limits lj-row" data-limits>
        <label>Resposta em até <input name="sla" aria-label="Prazo de resposta em minutos" value="${sla}" type="number" min="1" max="10080" required> min</label>
        <label>Parado após <input name="days" aria-label="Limite de dias na etapa" value="${days}" type="number" min="1" max="3650" required> dias</label>
        <button type="submit" class="lj-button" ${busy?"disabled":""}>${busy?"Atualizando…":"Recalcular"}</button>
      </form>${error?`<p class="lj-error" role="alert">${esc(error)}</p>`:snapshot(summary)}`;
    }
  }
  async function refresh() {
    controller?.abort();
    const request=controller=new AbortController();
    busy=true;error="";summary=null;
    render();
    try {
      const value=await loadSummary(book.sla,book.days,request.signal);
      if(request.signal.aborted) return;
      if(!Array.isArray(value?.sources) || !Number.isInteger(value.total) ||
         signals(value).some(p=>![p.n,p.base].every(n=>Number.isInteger(n)&&n>=0)||p.n>p.base)) throw Error();
      summary=value;
    } catch {
      if(!request.signal.aborted)error="Não foi possível consultar os indicadores. Confira o acesso e tente recalcular.";
    } finally {
      if(!request.signal.aborted) {
        busy=false;
        if(!editing&&tab==="summary")render();
      }
    }
  }
  function show(focus) {
    render();
    const el=focus && get(focus);
    if(el)el.focus({preventScroll:true});
    (el||root).scrollIntoView({block:"nearest"});
  }
  function back() {
    const key=editing;
    editing="";
    render();
    const target=get(`[data-key="${key}"]`)||get('[aria-pressed="true"]');
    target?.focus();
    if(target)target.scrollIntoView({block:"nearest"});
  }
  function submit(event) {
    const form=event.target;
    if (form.matches("[data-limits]")) {
      event.preventDefault();
      book.sla=Number(form.elements.sla.value);
      book.days=Number(form.elements.days.value);
      refresh();
    } else if(form.matches("[data-editor]")) {
      event.preventDefault();
      const values=Object.fromEntries(new FormData(form));
      try {
        const record=recordOf({...values,impact:Number(values.impact),effort:Number(values.effort)});
        if(["fix","done"].includes(book.records[editing]?.outcome)&&!record.task&&
          !confirm("Remover a ação associada a esta verificação?"))return;
        book.records[editing]=record;
        hint=record.outcome==="fix"?"Revisão salva. A correção entrou no plano de ação.":"Revisão salva nesta sessão.";
        back();
      } catch(e) { form.querySelector(".lj-error").textContent=e.message; }
    }
  }
  async function change(event) {
    const input=event.target;
    if(input.matches("[data-upload]")) {
      const file=input.files?.[0], active=root;
      input.value="";
      if (!file) return;
      try {
        if(file.size>750000) throw Error();
        const restored=restoreReview(await file.text(),demo);
        if(!active?.contains(input) || !confirm("Substituir as revisões e os cenários desta sessão pela cópia? A base de leads permanece intacta."))return;
        book=restored;
        filter=status=area=editing="";
        tab="summary";
        hint="Cópia aberta. Os indicadores usam a base atual.";
        refresh();
      } catch {
        if(active?.contains(input)) get(".lj-note").textContent="Cópia inválida. Abra um JSON salvo nesta modalidade da auditoria.";
      }
    } else if(input.closest(".lj-filters")) {
      if(input.name==="area")area=input.value;
      if(input.name==="status")status=input.value;
      list();
    } else if(input.name==="outcome" && input.closest("[data-editor]")) editorFlags();
  }
  function click(event) {
    const button=event.target.closest("button[data-lj]");
    if(!button)return;
    const cmd=button.dataset.lj;
    if(cmd==="save"||cmd==="csv") {
      if(editing || get(".jf-editor[data-dirty]")) {get(".lj-note").textContent="Salve ou cancele a edição antes de exportar.";return;}
      if(cmd==="csv" && busy) {get(".lj-note").textContent="Aguarde a atualização dos indicadores.";return;}
      if(cmd==="save") download("auditoria-jornada.json",JSON.stringify(book,null,2),"application/json");
      else download("auditoria-jornada.csv",reviewCsv(book.records,summary),"text/csv;charset=utf-8");
      return;
    }
    if(cmd==="load") {get("[data-upload]").click();return;}
    if(cmd==="clear" && editing) {
      if(confirm("Voltar a pendente e retirar a evidência e a ação desta verificação?")) {
        delete book.records[editing];hint="A verificação voltou a pendente.";back();
      }
      return;
    }
    if(cmd==="back") {back();return;}
    if(Object.hasOwn(tabs,cmd)) {
      if((editing || get(".jf-editor[data-dirty]")) && !confirm("Sair sem salvar a edição aberta?"))return;
      editing="";tab=cmd;
      show('[aria-pressed="true"]');
    } else if(cmd==="review"&&byKey.has(button.dataset.key)) {
      editing=button.dataset.key;
      render();
      const heading=get("#lj-question");
      heading.focus({preventScroll:true});
      get(".lj-tabs").scrollIntoView({block:"start"});
    } else if(cmd==="resetFilters") {
      filter=status=area="";show('input[name=q]');
    }
  }
  function unmount() {
    controller?.abort();
    listeners?.abort();
    if(root)root.replaceChildren();
    summary=null;root=null;editing="";
  }
  return {
    mount(element) {
      unmount();
      root=element;root.classList.add("lj-root");
      listeners=new AbortController();
      const options={signal:listeners.signal};
      root.addEventListener("click",click,options);
      root.addEventListener("change",change,options);
      root.addEventListener("submit",submit,options);
      root.addEventListener("input",event=>{
        if(event.target.matches(".lj-filters input[name=q]")) {filter=event.target.value;list();}
      },options);
      refresh();
    },
    unmount,
  };
}
