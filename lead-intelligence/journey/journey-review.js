import { pillars } from './journey-catalog.js';
import { validScenarios } from './journey-funnel.js';

export const reviews = pillars.flatMap(p => p.checks.map((check, index) => ({
  ...check, key: `${p.id}-${index+1}`, pillar: p.id, title: p.title, area: p.area,
})));
export const byKey = new Map(reviews.map(item => [item.key, item]));
export const outcomes = {open:"Pendente", fix:"A corrigir", ok:"Conforme", done:"Corrigido", na:"Não se aplica"};
export const levels = {1:"Baixo",2:"Médio",3:"Alto"};
export const teams = ["Marketing","Dados","Vendas","Tecnologia","Operações","Privacidade","Finanças","Gestão"];
export function rank(plan) { return plan.impact / plan.effort; }
export function actions(records) {
  return reviews.filter(c => ["fix","done"].includes(records[c.key]?.outcome))
    .map(c => ({...c,...records[c.key]}))
    .sort((a,b) => (a.outcome==="done") - (b.outcome==="done") ||
      rank(b)-rank(a) || b.impact-a.impact || a.due.localeCompare(b.due));
}
const bounded = (s, max) => typeof s === "string" && s.trim().length > 0 && s.length <= max;
const level = n => [1,2,3].includes(n);
const date = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
export function recordOf(item) {
  if (!item || !["ok","fix","na","done"].includes(item.outcome) || !bounded(item.note,400))
    throw Error("Registre a evidência ou a justificativa antes de salvar.");
  const {outcome,note,team,impact,effort,due,task,retest} = item;
  const entry = {outcome,note:note.trim()};
  if (["fix","done"].includes(outcome)) {
    if (!teams.includes(team) || !date(due) || !level(impact) || !level(effort) || !bounded(task,240))
      throw Error("Confira a ação, a equipe, o prazo, o impacto e o esforço.");
    Object.assign(entry,{team,impact,effort,due,task:task.trim()});
    if (outcome === "done") {
      if (!bounded(retest,400)) throw Error("Descreva o que comprovou a correção.");
      entry.retest = retest.trim();
    }
  }
  return entry;
}

// A portable review contains no lead rows, login, tenant, tokens or imported messages.
export function restoreReview(raw, demo) {
  const obj = JSON.parse(raw);
  if (obj?.version !== "li-journey-1" || obj.demo !== demo ||
      !obj.records || typeof obj.records !== 'object' || Array.isArray(obj.records) ||
      !validScenarios(obj.scenarios) ||
      !Number.isInteger(obj.sla) || obj.sla<1 || obj.sla>10080 ||
      !Number.isInteger(obj.days) || obj.days<1 || obj.days>3650)
    throw Error("Use uma cópia desta área.");
  const records = {};
  for (const [key,value] of Object.entries(obj.records)) {
    if (!byKey.has(key)) throw Error("Verificação desconhecida.");
    records[key] = recordOf(value);
  }
  return {version:obj.version,demo,records,scenarios:obj.scenarios,sla:obj.sla,days:obj.days};
}

export function reviewCsv(records, summary) {
  const observed = new Map(summary ? signals(summary).map(m=>[m.key,m]) : []);
  const cell = v => {
    const plain = String(v??"").replace(/[\u0000-\u001f\u007f]/g," ");
    const safe = /^[\s\u200b-\u200f]*[=+@\-＝＋－＠]/u.test(plain) ? "'"+plain : plain;
    return '"'+safe.replaceAll('"','""')+'"';
  };
  const rows = [["Ordem","Área","Pilar","Verificação","Situação","Evidência","Ação","Equipe","Prazo","Impacto","Esforço","Reteste",
    "Como verificar","Ação sugerida","Indicador atual","Ocorrências","Base de cálculo","Critério"]];
  const ordered = actions(records);
  const index = new Map(ordered.map((a,i)=>[a.key,i+1]));
  for(const check of [...ordered,...reviews.filter(c=>!index.has(c.key))]) {
    const r = records[check.key] || {};
    const metric=observed.get(check.key);
    rows.push([index.get(check.key),check.area,check.title,check.label,outcomes[r.outcome||"open"],r.note,
      r.task,r.team,r.due,levels[r.impact],levels[r.effort],r.retest,check.how,check.action,metric?.label,
      metric?.base ? metric.n : undefined,metric?.base || (metric ? "Sem base" : undefined),metric?.hint]);
  }
  return "\uFEFF"+rows.map(row=>row.map(cell).join(";")).join("\r\n");
}

export function signals(s) {
  // A denominator only includes records where the signal can actually be observed.
  return [
    ["3-1","Respostas fora do prazo",s.late,s.response_observed,`Primeiro atendimento acima de ${s.sla_minutes} min.${s.pending_response ? ` Outras ${s.pending_response} linhas têm o campo vazio.` : ""}`],
    ["3-2","Sem responsável",s.unassigned,s.owner_observed,"O campo de responsável ficou em branco."],
    ["4-1","Oportunidades paradas",s.stale,s.stale_observed,`Oportunidades abertas com mais de ${s.stale_days} dias na etapa.`],
    ["4-2","Perdas sem motivo claro",s.weak_loss,s.loss_observed,"Motivo ausente ou genérico entre as perdas avaliáveis."],
    ["1-2","UTMs incompletas",s.utm_observed-s.utm_complete,s.utm_observed,"Falta origem, mídia, campanha ou conteúdo. Confira se a campanha usa os quatro."],
    ["1-1","Sem origem",s.source_observed-s.sourced,s.source_observed,"Entrada com campo de origem em branco."],
    ["8-1","Sem ID de clique",s.click_observed-s.click_present,s.click_observed,"Sem gclid ou fbclid informado. Verifique se veio de um anúncio compatível."],
    ["2-1","Sem contato utilizável",s.contact_observed-s.contactable,s.contact_observed,"Sem e-mail ou telefone normalizado. A existência do contato exige conferência."],
    ["2-2","Duplicatas detectadas",s.import_duplicates,s.import_rows,"Linhas repetidas nos lotes confirmados."],
    ["21-1","Erros na importação",s.import_errors,s.import_rows,"Linhas com erro nos lotes confirmados."],
  ].map(([key,label,n,base,hint])=>({key,label,n,base,hint}));
}
