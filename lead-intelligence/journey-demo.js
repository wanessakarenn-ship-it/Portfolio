"use strict";
(() => {
  // Mesmo contrato de /api/journey/summary. A demonstração não envia a planilha
  // e devolve apenas totais e nomes de canais da lista fixa.
  const open = new Set(["Pesquisa","Em conexão","Nutrição","Levantada de mão","Negociação"]);
  const openAliases = new Set(["nova","contato","em contato","qualificacao","qualification","conexao"]);
  const wonLabels = new Set(["ganho","ganha","won","closed won","venda ganha","fechado ganho"]);
  const sqlLabels = new Set(["sql","sales qualified lead","qualificado por vendas"]);
  const mqlLabels = new Set(["mql","marketing qualified lead","qualificado pelo marketing"]);
  const generic = new Set(["","outro","outros","other","n a","nao informado","sem motivo",
    "nao sabe","sem informacao","nao especificado","indefinido"]);
  const nonNegative = value => Number.isFinite(value) && value >= 0;
  const limit = (value, max, fallback) => {
    const n=Number(value);
    return Number.isInteger(n)&&n>0&&n<=max?n:fallback;
  };
  const counts = () => ({total:0,contactable:0,won:0,lost:0,mql:0,sql:0});

  window.journeyDemoSummary = (data=[],batches=[],sla=15,days=30) => {
    const {norm,category,channelName,knownChannel}=window.PlanilhaDemo;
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
      const labels=[norm(lead.status),norm(lead.phase)].filter(Boolean);
      const stage=lead.stage||category(lead.status,lead.phase);
      const lost=stage==="Perdido"||stage==="Qualificado perdido";
      const won=stage==="Ganho" && (!labels.length||labels.some(v=>wonLabels.has(v)));
      const disqualified=stage==="Desqualificado";
      const negotiating=stage==="Negociação";
      const eligible=!lost&&!won&&!disqualified&&!negotiating;
      const sql=eligible&&labels.some(v=>sqlLabels.has(v));
      const mql=eligible&&!sql&&labels.some(v=>mqlLabels.has(v));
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
      const otherOpen=stage==="Revisão necessária" && labels.some(v=>openAliases.has(v));
      if((open.has(stage)||sql||mql||otherOpen)&&nonNegative(s.days_in_stage)){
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
