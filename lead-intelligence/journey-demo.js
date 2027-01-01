"use strict";
(() => {
  // Mesmo contrato de /api/journey/summary. A demonstração não envia a planilha
  // e devolve apenas totais e nomes de canais da lista fixa.
  // A jornada usa os dois rótulos completos, sem inferir uma perda de "não perdido".
  const stages = new Map();
  for (const [stage, labels] of Object.entries({
    won:["ganho","ganha","won","closed won","venda ganha","fechado ganho"],
    lost:["lost","perdido","perdida","closed lost","qualified lost","qualificado perdido",
      "qualificado perdida","venda perdida","fechado perdido","qualificada perdida"],
    disqualified:[
      "disqualified","disqualificado","desqualificado","desqualificada","nao qualificado",
      "nao qualificada","unqualified","not qualified","nao qualificado perdido",
      "nao qualificada perdida","unqualified lost","not qualified lost","desqualificado perdido",
      "desqualificada perdida","disqualified lost","disqualified formerly qualified"
    ],
    negotiating:["negotiation","negociacao","proposal","proposta","contract","contrato"],
    sql:["sql","sales qualified lead","qualificado por vendas"],
    mql:["mql","marketing qualified lead","qualificado pelo marketing"],
    open:["hand raised","levantada de mao","levantou a mao","nurture","nutricao","nurturing",
      "connected","em conexao","contacted","contatado","connection","conexao","contato",
      "research","pesquisa","new","novo","nova","em contato","qualification","qualificacao"]
  })) {
    for (const label of labels) stages.set(label,stage);
  }
  const closed = new Set(["won","lost","disqualified"]);
  const open = ["negotiating","sql","mql","open"];
  function stageFrom(label) {
    const ascii=String(label??"").normalize("NFKD").replace(/[^\x00-\x7f]/g,"");
    return stages.get(ascii.toLowerCase().replace(/[^a-z0-9]+/g," ").trim());
  }
  function currentStage(lead) {
    const labels=[lead.status,lead.phase].filter(label=>String(label??"").trim());
    if(!labels.length) return stageFrom(lead.stage);
    const matches=labels.map(stageFrom);
    const outcomes=matches.filter(stage=>closed.has(stage));
    // Uma perda genérica não substitui uma desqualificação explícita.
    if(outcomes.includes("disqualified") && outcomes.includes("lost")) return "disqualified";
    // Uma venda ganha em conflito com outro encerramento precisa de revisão.
    if(outcomes.length) return outcomes.every(stage=>stage===outcomes[0])?outcomes[0]:undefined;
    return open.find(stage=>matches.includes(stage));
  }
  const generic = new Set(["","outro","outros","other","n a","nao informado","sem motivo",
    "nao sabe","sem informacao","nao especificado","indefinido"]);
  const nonNegative = value => Number.isFinite(value) && value >= 0;
  const limit = (value, max, fallback) => {
    const n=Number(value);
    return Number.isInteger(n)&&n>0&&n<=max?n:fallback;
  };
  const counts = () => ({total:0,contactable:0,won:0,lost:0,mql:0,sql:0});

  window.journeyDemoSummary = (data=[],batches=[],sla=15,days=30) => {
    const {norm,channelName,knownChannel}=window.PlanilhaDemo;
    const result={
      ...counts(),sla_minutes:limit(sla,10080,15),stale_days:limit(days,3650,30),
      sourced:0,source_observed:0,contact_observed:0,utm_observed:0,utm_complete:0,
      click_observed:0,click_present:0,owner_observed:0,unassigned:0,
      response_observed:0,pending_response:0,late:0,stale_observed:0,stale:0,
      loss_observed:0,weak_loss:0,disqualified:0,negotiating:0,
      import_rows:0,import_errors:0,import_duplicates:0,imported:0,sources:[]
    };
    for(const batch of batches){
      result.imported+=batch.count||0;
      result.import_duplicates+=batch.duplicate||0;
      result.import_errors+=batch.error||0;
    }
    result.import_rows=result.imported+result.import_duplicates+result.import_errors;
    const channels=new Map();
    for(const lead of data){
      const s=lead.journey_v1||{};
      let source=channelName(s.campaign_only?null:lead.source);
      const fallback=knownChannel(s.channel);
      if(source==="Sem origem"&&fallback) source=s.channel;
      if(!channels.has(source)) channels.set(source,{source,...counts()});
      const contactable=!!(lead.email||lead.phone);
      const stage=currentStage(lead);
      const lost=stage==="lost";
      const won=stage==="won";
      const disqualified=stage==="disqualified";
      const negotiating=stage==="negotiating";
      const sql=stage==="sql";
      const mql=stage==="mql";
      for(const group of [result,channels.get(source)]){
        group.total++;
        group.contactable+=contactable;
        group.won+=won;
        group.lost+=lost;
        group.sql+=sql;
        group.mql+=mql;
      }
      result.disqualified+=disqualified;
      result.negotiating+=negotiating;
      result.sourced+=source!=="Sem origem";
      result.source_observed+=source!=="Sem origem"||fallback||s.source_observed===true;
      result.contact_observed+=contactable||s.email_observed===true||s.phone_observed===true;
      if(lost && s.loss_reason_observed===true){
        result.loss_observed++;
        result.weak_loss+=generic.has(norm(lead.lossReason));
      }
      if(typeof s.utm_complete==="boolean"){
        result.utm_observed++;
        result.utm_complete+=s.utm_complete;
      }
      if(typeof s.click_present==="boolean"){
        result.click_observed++;
        result.click_present+=s.click_present;
      }
      if(typeof s.assigned==="boolean"){
        result.owner_observed++;
        result.unassigned+=!s.assigned;
      }
      if(nonNegative(s.response_minutes)){
        result.response_observed++;
        result.late+=s.response_minutes>result.sla_minutes;
      }else if(s.response_pending===true) result.pending_response++;
      if(open.includes(stage)&&nonNegative(s.days_in_stage)){
        result.stale_observed++;
        result.stale+=s.days_in_stage>result.stale_days;
      }
    }
    result.sources=[...channels.values()].sort((a,b)=>b.total-a.total||(a.source<b.source?-1:a.source>b.source?1:0));
    return result;
  };

  // Mesma ordem dos exemplos de demo.js. Campos ausentes ficam fora das bases de cálculo.
  const examples=[
    {assigned:true,response_minutes:12},
    {assigned:true,response_minutes:22,utm_complete:false,click_present:true},
    {assigned:true,response_minutes:36,days_in_stage:45,utm_complete:false},
    {assigned:false,response_pending:true,days_in_stage:3,utm_complete:true,click_present:false},
    {assigned:true,response_minutes:15},
    {assigned:false,response_pending:true,days_in_stage:2,utm_complete:true},
    {assigned:true,response_minutes:62,utm_complete:true,click_present:true},
    {assigned:true,response_minutes:13},
    {assigned:true,response_minutes:8,days_in_stage:6,utm_complete:true,click_present:false},
    {assigned:true,response_minutes:26,days_in_stage:11,utm_complete:false,click_present:true},
    {assigned:true,response_minutes:3,utm_complete:true,click_present:true},
    {assigned:true,response_minutes:7}
  ];
  window.journeyExample = i => ({journey_v1:{loss_reason_observed:true,...examples[i]}});
})();
