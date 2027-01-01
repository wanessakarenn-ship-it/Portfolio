/* Entrada local da demonstração. Somente campos conhecidos, sem execução de fórmulas. */
"use strict";
window.PlanilhaDemo = (() => {
  const norm = value => String(value ?? "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const fail = msg => { throw new Error(msg); };
  const defs = {
    opportunity:["opportunity id","opportunityid","id da oportunidade","id oportunidade","oportunidade id"],
    ref:["id","lead id","salesforce id","record id","contact id","id do lead"],
    person:["nome","name","nome completo","full name","lead name","contact name"],
    first:["first name","firstname","primeiro nome"], last:["last name","lastname","sobrenome"],
    company:["empresa","company","account name"], email:["email","e mail","email address"], phone:["telefone","celular","mobile","mobile phone","phone","telephone"],
    status:["status","status do lead","lead status","leadstatus","lead status name"], phase:["fase","phase","stage","stage name","lead phase","funnel stage"],
    reason:["motivo de perda","motivo da perda","motivo","loss reason","closed lost reason","motivo de desqualificacao","disqualification reason","reason description"],
    msg:["mensagem ficticia","mensagem de exemplo","historico ficticio"],
    source:["lead source","leadsource","source","origem do lead"]
  };
  // As colunas opcionais só geram indicadores. Valores de rastreamento, datas
  // e nomes de responsáveis ficam fora das linhas devolvidas pela prévia.
  const optional = {
    loss:["motivo de perda","motivo da perda","loss reason","closed lost reason"],
    origin:["origem","canal de origem"], campaign:["campanha","campaign","campaign name","campanha bc"],
    owner:["owner","owner id","owner name","lead owner","responsavel","vendedor","proprietario do lead","responsavel pelo lead"],
    minutes:["first response minutes","first response time minutes","tempo de primeira resposta min","primeira resposta min","tempo de primeira resposta em minutos","primeira resposta em minutos"],
    response:["first response at","first response date","primeira resposta","data da primeira resposta","data e hora da primeira resposta"],
    created:["created date","createddate","data de criacao","data criacao"],
    days:["days in stage","dias na etapa","dias na fase","dias no estagio"],
    gclid:["gclid"],fbclid:["fbclid"],
    utmSource:["utm source"],utmMedium:["utm medium"],utmCampaign:["utm campaign"],utmContent:["utm content"]
  };
  const labels = {opportunity:"ID da oportunidade",ref:"ID",person:"Nome",first:"Nome",last:"Sobrenome",company:"Empresa",email:"E-mail",phone:"Telefone",status:"Status",phase:"Fase",reason:"Motivo",msg:"Mensagem fictícia",source:"Origem",
    loss:"Motivo de perda",origin:"Origem",campaign:"Campanha",owner:"Responsável",minutes:"Primeira resposta (min)",response:"Data da primeira resposta",created:"Data de criação",days:"Dias na etapa",gclid:"GCLID",fbclid:"FBCLID",utmSource:"utm_source",utmMedium:"utm_medium",utmCampaign:"utm_campaign",utmContent:"utm_content"};
  const channels = {
    "Google Ads":["google ads","google adwords","adwords"], "Meta Ads":["meta ads","facebook ads","instagram ads","fb ads"],
    Google:["google"],Meta:["meta","facebook","instagram","fb","ig"],LinkedIn:["linkedin","linkedin ads"],
    WhatsApp:["whatsapp","whats app","wa"],"Indicação":["indicacao","referencia","referral"],
    "Orgânico":["organico","organica","organic","seo","busca organica"],"E-mail":["email","e mail","email marketing"],
    Site:["site","website","web","formulario","landing page"],Direto:["direct","direto","trafego direto"],
    Exemplo:["exemplo ficticio"],Pesquisa:["pesquisa","search"],Evento:["evento","event"]
  };
  const knownChannel = value => typeof value==="string" &&
    (Object.hasOwn(channels,value)||value==="Outros"||value==="Sem origem");
  const missingTracking=new Set(["na","n a","null","none","sem origem","nao informado","not set"]);
  function trackingValue(value) {
    if(!value||["-","--","—"].includes(value)||missingTracking.has(norm(value)))return "";
    return value;
  }
  function channelName(source) {
    const key=norm(source);
    if(!key||missingTracking.has(key))return "Sem origem";
    return Object.keys(channels).find(name=>channels[name].includes(key)) || "Outros";
  }
  const distance = v => /^\d{1,9}(?:[.,]\d{1,8})?$/.test(v) ? Number(v.replace(",",".")) : undefined;
  function timestamp(value) {
    // Uma data sem hora não comprova resposta à meia-noite. Rejeite também
    // datas inexistentes que o Date.parse ajustaria para o mês seguinte.
    const iso=value.match(/^(\d{4}-\d{2}-\d{2})[ T]([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:[.,]\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/);
    if(!iso) return;
    const day=Date.parse(iso[1]+"T00:00:00Z");
    if(!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==iso[1]) return;
    const hasZone=Boolean(iso[4]);
    const time=Date.parse(value.replace(" ","T").replace(",",".")+(hasZone?"":"Z"));
    if(Number.isFinite(time)) return {time,hasZone};
  }
  function trackingColumns(headers) {
    const keys=["origin","utmSource","utmMedium","utmCampaign","utmContent","gclid","fbclid"];
    const columns={};
    headers.forEach((name,col)=>{
      const alias=norm(name).replace(/ c$/,"");
      const key=keys.find(k=>optional[k].includes(alias));
      if(key)(columns[key]??=[]).push(col);
    });
    return columns;
  }
  function signals(fields,cell,tracking) {
    const out={};
    for(const key of ["source","email","phone","loss"]){
      if(key in fields) out[(key==="loss"?"loss_reason":key)+"_observed"]=true;
    }
    if("origin" in fields||"utmSource" in fields) out.channel=channelName(tracking("origin")||tracking("utmSource"));
    const utms=["utmSource","utmMedium","utmCampaign","utmContent"];
    if(utms.every(k=>k in fields)) out.utm_complete=utms.every(k=>!!tracking(k));
    if("gclid" in fields||"fbclid" in fields) out.click_present=!!(tracking("gclid")||tracking("fbclid"));
    if("owner" in fields) out.assigned=!["","sem responsavel","nao atribuido","unassigned","null","none","n a"].includes(norm(cell("owner")));
    if("minutes" in fields||"response" in fields){
      let minutes=distance(cell("minutes"));
      if(minutes===undefined){
        const start=timestamp(cell("created")),reply=timestamp(cell("response"));
        if(start&&reply&&start.hasZone===reply.hasZone&&reply.time>=start.time) minutes=(reply.time-start.time)/60000;
      }
      if(minutes!==undefined) out.response_minutes=minutes;
      else if(!cell("minutes")&&!cell("response")) out.response_pending=true;
    }
    const days=distance(cell("days"));
    if(days!==undefined) out.days_in_stage=days;
    return out;
  }
  function mapped(row) {
    const fields = {};
    row.forEach((cell,col) => {
      const title=norm(cell), alias=title.replace(/ c$/,"");
      const key=Object.keys(defs).find(k=>defs[k].includes(title))||Object.keys(optional).find(k=>optional[k].includes(alias));
      if(key && fields[key]===undefined) fields[key]=col;
      if(optional.loss.includes(title) && fields.loss===undefined) fields.loss=col;
    });
    return fields;
  }
  function header(matrix) {
    let index=-1,fields={},score=0;
    for (let i=0;i<Math.min(30,matrix.length);i++) {
      const hit=mapped(matrix[i]), size=Object.keys(hit).length-Number("loss" in hit);
      if (size>score) {score=size; index=i; fields=hit;}
    }
    return {index, fields,score};
  }
  function csv(s,delim,limit=1040) {
    let escaped=false, v="", row=[], out=[];
    const add=()=>{if(row.length>=100) fail("A demonstração aceita até 100 colunas.");row.push(v.trim());v="";};
    for(let i=0;i<s.length;i++){
      const ch=s[i];
      if (ch==='"') {
        if (escaped && s[i+1]==='"'){ v+='"'; i++; }
        else if(escaped || !v)escaped=!escaped;
        else v+=ch;
      } else if(!escaped && ch===delim) add();
      else if(!escaped && (ch==="\r"||ch==="\n")){
        add(); out.push(row);row=[];
        if(ch==="\r"&&s[i+1]==="\n") i++;
        if(out.length>=limit){
          if(limit===30)return out;
          fail("Use até 1.000 linhas de dados na demonstração.");
        }
      } else v+=ch;
    }
    if(escaped) fail("Há um campo com aspas abertas no CSV.");
    if(v || row.length){add();out.push(row);}
    return out;
  }
  function parseCSV(bytes) {
    let raw;
    try {raw=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}
    catch {raw=new TextDecoder("windows-1252").decode(bytes);}
    const options=[";",",","\t","|"].map(d=>{
      try {return {d,n:header(csv(raw,d,30)).score};}catch{return {d,n:-1};}
    });
    const best=options.sort((a,b)=>b.n-a.n)[0];
    return csv(raw,best.d);
  }
  // Leitura limitada ao XML da primeira aba de um XLSX local.
  async function excel(buffer){
    const problem="Não foi possível ler o Excel. Salve a primeira aba em XLSX ou CSV.";
    const view=new DataView(buffer),u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
    const decode=b=>new TextDecoder("utf-8",{fatal:true}).decode(b);
    let e=buffer.byteLength-22;
    for(;e>=Math.max(0,buffer.byteLength-65557)&&u32(e)!==0x06054b50;e--){}
    if(e<0||u32(e)!==0x06054b50||u16(e+10)>650)fail(problem);
    const entries=new Map();
    let pos=u32(e+16),remain=8*1024*1024;
    for(let n=0;n<u16(e+10);n++){
      if (u32(pos)!==0x02014b50) fail(problem);
      const name=decode(buffer.slice(pos+46,pos+46+u16(pos+28)));
      entries.set(name,{method:u16(pos+10),compressed:u32(pos+20),length:u32(pos+24),offset:u32(pos+42)});
      pos+=46+u16(pos+28)+u16(pos+30)+u16(pos+32);
    }
    async function xml(name){
      if(!entries.has(name))fail(problem);
      const {method,compressed,length,offset}=entries.get(name);
      if (u32(offset)!==0x04034b50 || ![0,8].includes(method) || length>remain)fail(problem);
      const at=offset+30+u16(offset+26)+u16(offset+28);
      if(at+compressed>buffer.byteLength)fail(problem);
      let stream=new Blob([buffer.slice(at,at+compressed)]).stream();
      if(method===8){
        if(typeof DecompressionStream!=="function")fail("Este navegador precisa da versão em CSV.");
        stream=stream.pipeThrough(new DecompressionStream("deflate-raw"));
      }
      const reader=stream.getReader(),parts=[];
      let n=0;
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        n+=value.byteLength;
        if(n>length||n>remain){await reader.cancel();fail(problem);}
        parts.push(value);
      }
      if(n!==length)fail(problem);
      remain-=n;
      const src=decode(await new Blob(parts).arrayBuffer());
      if(/<!DOCTYPE|<!ENTITY/i.test(src))fail(problem);
      const doc=new DOMParser().parseFromString(src,"application/xml");
      if(doc.querySelector("parsererror"))fail(problem);
      return doc;
    }
    const book=await xml("xl/workbook.xml");
    const id=book.querySelector("sheet")?.getAttribute("r:id");
    const rels=await xml("xl/_rels/workbook.xml.rels");
    const rel=[...rels.querySelectorAll("Relationship")].find(el=>el.getAttribute("Id")===id);
    const part=rel?.getAttribute("Target")?.replace(/^\/?xl\//,"");
    if(!part||!/^worksheets\/[A-Za-z0-9_.-]+\.xml$/.test(part))fail(problem);
    const shared=entries.has("xl/sharedStrings.xml")?[...(await xml("xl/sharedStrings.xml")).querySelectorAll("si")].map(si=>si.textContent):[];
    const sheet=await xml("xl/"+part),result=[];
    for(const row of sheet.querySelectorAll("sheetData > row")){
      if(result.length>=1040)fail("Use até 1.000 linhas de dados na demonstração.");
      const values=[];
      for(const cell of row.querySelectorAll("c")){
        const ref=cell.getAttribute("r")?.match(/^[A-Z]+/)?.[0]??"";
        const col=ref?[...ref].reduce((a,v)=>a*26+v.charCodeAt(0)-64,0)-1:values.length;
        if(col<0 || col>=100)fail("A demonstração aceita até 100 colunas.");
        const type=cell.getAttribute("t"),v=cell.querySelector("v")?.textContent||"";
        if(cell.querySelector("f"))fail("Substitua as fórmulas por valores antes de importar.");
        values[col]=type==="s" ? shared[Number(v)]??"" : type==="inlineStr"?cell.querySelector("is")?.textContent??"":v;
      }
      result.push(values);
    }
    return result;
  }
  // IA-01. Comparar rótulos inteiros e resolver status e fase antes de montar as filas.
  const stageLabels = new Map();
  for(const [stage, aliases] of Object.entries({
    won:["won","ganho","ganha","closed won","venda ganha","fechado ganho"],
    lost:["lost","perdido","perdida","closed lost","venda perdida","fechado perdido"],
    qualified_lost:["qualified lost","qualificado perdido","qualificado perdida","qualificada perdida"],
    disqualified:[
      "disqualified","disqualificado","desqualificado","desqualificada","nao qualificado",
      "nao qualificada","unqualified","not qualified","nao qualificado perdido",
      "nao qualificada perdida","unqualified lost","not qualified lost","desqualificado perdido",
      "desqualificada perdida","disqualified lost","disqualified formerly qualified"
    ],
    commercial_negotiation:["negotiation","negociacao","proposal","proposta","contract","contrato"],
    sql:["sql","sales qualified lead","qualificado por vendas"],
    mql:["mql","marketing qualified lead","qualificado pelo marketing"],
    hand_raised:["hand raised","levantada de mao","levantou a mao"],
    connecting:["connected","em conexao","contacted","contatado","connection","conexao","contato","em contato"],
    nurture:["nurture","nutricao","nurturing"],
    research:["research","pesquisa","new","novo","nova","qualification","qualificacao"]
  })) {
    for(const label of aliases) stageLabels.set(label,stage);
  }
  const stageNames = {
    won:"Ganho",lost:"Perdido",qualified_lost:"Qualificado perdido",disqualified:"Desqualificado",
    commercial_negotiation:"Negociação",sql:"Revisão necessária",mql:"Levantada de mão",
    hand_raised:"Levantada de mão",connecting:"Em conexão",nurture:"Nutrição",
    research:"Pesquisa",unknown:"Revisão necessária"
  };
  const qualifiedLabels = new Set(["qualified","qualificado","qualificada",
    "qualification","qualificacao","sales qualified lead"]);
  const activeStages = ["commercial_negotiation","sql","mql","hand_raised","connecting","nurture","research"];
  const stageLabel=value=>String(value??"").normalize("NFKD").replace(/[^\x00-\x7f]/g,"")
    .toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  function category(status,phase){
    const label=stageLabel(status);
    const stages=new Set([stageLabels.get(label),stageLabels.get(stageLabel(phase))]);
    if(stages.has("qualified_lost")) stages.add("lost");
    const outcomes=["won","lost","disqualified"].filter(stage=>stages.has(stage));
    if(stages.has("lost") && stages.has("disqualified")) return stageNames.disqualified;
    if(outcomes.length>1) return stageNames.unknown;
    if(stages.has("lost") && (stages.has("qualified_lost") || qualifiedLabels.has(label))){
      return stageNames.qualified_lost;
    }
    return stageNames[outcomes[0] ?? activeStages.find(stage=>stages.has(stage)) ?? "unknown"];
  }
  function keys(r){
    return ["opportunity","ref","email","phone"].filter(k=>r[k]).map(k=>k+":"+((k==="ref"||k==="opportunity")?r[k]:r[k].toLowerCase()));
  }
  function preview(matrix,leads,name){
    const {fields,index,score}=header(matrix);
    if(score<2 || !["opportunity","ref","person","first","last","email","phone","company"].some(k=>k in fields))
      fail("Cabeçalho não reconhecido. Inclua Nome ou ID e pelo menos mais uma coluna, como Status ou E-mail.");
    const titles=matrix[index].map(norm).filter(Boolean);
    if(new Set(titles).size!==titles.length)fail("Há cabeçalhos repetidos. Deixe apenas uma coluna por campo e tente novamente.");
    for(const k of ["opportunity","ref","person","email","phone","status","phase","company"]){
      if(titles.filter(t=>defs[k].includes(t)).length>1)fail("Mais de uma coluna para "+labels[k]+". Confira o arquivo.");
    }
    const seen=new Set(leads.flatMap(keys)),batch=new Set();
    const trackingCols=trackingColumns(matrix[index]);
    const rows=[];
    matrix.slice(index+1).forEach((line,n)=>{
      if(!line.some(v=>String(v??"").trim()))return;
      const r={},cell=k=>String(line[fields[k]]??"").trim();
      for(const k of Object.keys(defs))r[k]=cell(k);
      // "Origem" já é mostrada na ficha. Uma nova coluna "Canal de origem"
      // pode conter texto livre e por isso só contribui com o grupo fixo.
      if(!r.source&&norm(matrix[index][fields.origin])==="origem") r.source=cell("origin");
      const showCampaign=!r.source&&["campanha","campaign","campaign name"].includes(norm(matrix[index][fields.campaign]));
      if(showCampaign) r.source=cell("campaign");
      const errors=[],warnings=[];
      if(Object.entries(r).some(([key,val])=>val.length>(key==="msg"?2000:250)))errors.push("Campo muito longo");
      r.person=r.person||[r.first,r.last].filter(Boolean).join(" ")||r.company||r.ref||r.opportunity||r.email||r.phone;
      if(r.opportunity.length>148)errors.push("ID da oportunidade ultrapassa 148 caracteres");
      if(!r.person)errors.push("Sem identificação");
      if(r.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email))errors.push("E-mail inválido");
      if(r.phone){r.phone=r.phone.replace(/\D/g,"");if(!/^\d{7,15}$/.test(r.phone))errors.push("Telefone inválido");}
      if(!r.phone&&!r.email)warnings.push("Sem telefone e e-mail");
      r.stage=category(r.status,r.phase);
      // Manter colunas observadas e usar o primeiro valor informado entre aliases.
      const tracking=k=>(trackingCols[k]||[]).map(col=>trackingValue(String(line[col]??"").trim())).find(Boolean)||"";
      r.journey_v1=signals(fields,cell,tracking);
      // O motivo genérico continua na ficha, separado do campo de perda do CRM.
      if("loss" in fields) r.lossReason=cell("loss");
      // Compatibilidade com a ficha legada. Campanha sozinha não identifica o canal.
      if(showCampaign) r.journey_v1.campaign_only=true;
      if(r.stage==="Revisão necessária")warnings.push("Status não reconhecido");
      const reservations=keys(r);
      const ids=r.opportunity?["opportunity:"+r.opportunity]:reservations;
      if(r.opportunity&&reservations.some(k=>seen.has(k)||batch.has(k)))warnings.push("Confira o contato compartilhado e o ID da oportunidade");
      const duplicate=ids.some(k=>seen.has(k))?"Já está na base":ids.some(k=>batch.has(k))?"Repetido no arquivo":"";
      const state=errors.length?"error":duplicate?"duplicate":"ok";
      if(state==="ok") reservations.forEach(k=>batch.add(k));
      rows.push({r,no:n+index+2,state,detail:errors.join(", ")||duplicate||warnings.join(", ")||"Pronto"});
    });
    if(!rows.length)fail("O arquivo não tem registros abaixo do cabeçalho.");
    if(rows.length>1000||leads.length+rows.filter(x=>x.state==="ok").length>1100)fail("Use até 1.000 linhas por arquivo e 1.100 leads por sessão.");
    return {name,rows,fields:[...new Set(Object.keys(fields).map(k=>labels[k]))],
      valid:rows.filter(x=>x.state==="ok").length,duplicate:rows.filter(x=>x.state==="duplicate").length,error:rows.filter(x=>x.state==="error").length};
  }
  async function read(file,leads) {
    if(!file || !/\.(csv|xlsx)$/i.test(file.name))fail("Selecione um arquivo CSV ou XLSX.");
    if(!file.size||file.size>2097152)fail("Escolha um arquivo preenchido de até 2 MB.");
    const bytes=await file.arrayBuffer();
    let matrix;
    if(/\.csv$/i.test(file.name))matrix=parseCSV(bytes);
    else {
      try {matrix=await excel(bytes);}
      catch(e){fail(e.message?.match(/^(Use |A demonstração|Substitua |Este navegador)/)?e.message:"Não foi possível abrir o Excel. Salve a primeira aba em XLSX ou CSV.");}
    }
    return preview(matrix,leads,file.name);
  }
  return {read,norm,category,channelName,knownChannel};
})();
