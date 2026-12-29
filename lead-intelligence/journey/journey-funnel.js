import { evaluateChannel } from './journey-finance.js';

const jfLimit = 24;
const jfFields = {
  visitors: "Visitantes", leads: "Leads no CRM", mql: "MQL", sql: "SQL",
  proposals: "Propostas", sales: "Novos clientes", adConversions: "Conversões de anúncios",
  analytics: "Conversões no Analytics", spend: "Mídia", otherCosts: "Outros custos de aquisição",
  revenue: "Receita", variableCosts: "Custos variáveis e impostos", ltv: "LTV por cliente",
};
const jfKeys = Object.keys(jfFields);
const jfNames = {channel: "Canal", period: "Período"};
const jfMoneyKeys = new Set(["spend", "otherCosts", "revenue", "variableCosts", "ltv"]);

export function demoScenarios() {
  return [
    {channel:"Google Ads", period:"Novembro", visitors:3280, leads:486, mql:214, sql:92, proposals:57,
      sales:19, adConversions:512, analytics:498, spend:7200, otherCosts:2250, revenue:22800,
      variableCosts:5640, ltv:1850},
    {channel:"Meta Ads", period:"Novembro", visitors:5120, leads:636, mql:160, sql:68, proposals:25,
      sales:10, adConversions:695, analytics:628, spend:5200, otherCosts:1860, revenue:11200,
      variableCosts:2390, ltv:1670},
  ];
}

function jfLabel(value, max) {
  return typeof value === "string" && value === value.trim() && value.length <= max &&
    /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,&+/()_–—-]*$/u.test(value) && !/\d{9}/.test(value);
}

function jfIdentity(row) {
  return [row.channel, row.period].map(s =>
    s.normalize("NFC").toLowerCase().replace(/ +/g, " ")).join("|");
}

export function validScenarios(list) {
  if (!Array.isArray(list) || list.length > jfLimit) return false;
  const seen = new Set();
  for (const row of list) {
    if (!row || typeof row !== "object" || Array.isArray(row) ||
        !jfLabel(row.channel, 48) || !jfLabel(row.period, 32) ||
        !Object.keys(row).every(k => k === "channel" || k === "period" || jfKeys.includes(k)) ||
        !jfKeys.some(k => row[k] != null) || evaluateChannel(row).errors.length) return false;
    const key = jfIdentity(row);
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

const jfNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const jfBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const jfFormat = (n, suffix = "") => n == null ? "—" : jfNumber.format(n) + suffix;
const jfMoney = n => n == null ? "—" : jfBRL.format(n);
const jfSigned = n => (n > 0 ? "+" : "") + jfFormat(n);
const jfSafe = value => String(value ?? "").replace(/[&<>"']/g, c =>
  ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));

function jfReadNumber(text, money) {
  if (!text) return null;
  // Rendering and grouped input follow pt-BR. A single dot may also separate cents.
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(text)) text = text.replaceAll(".", "");
  if (!(money ? /^\d+(?:[.,]\d{1,2})?$/ : /^\d+$/).test(text)) return NaN;
  return Number(text.replace(",", "."));
}

function jfEditor(row, empty) {
  const field = key => {
    const money = jfMoneyKeys.has(key);
    const text = money && row?.[key] != null ? row[key].toFixed(2).replace(".", ",") : row?.[key];
    return `<label class="lj-field"><span>${jfFields[key]}</span>
      <input name="${key}" maxlength="22" inputmode="${money ? "decimal" : "numeric"}"
        placeholder="${money ? "0,00" : "—"}" value="${jfSafe(text)}"></label>`;
  };
  return `<form class="lj-box jf-editor" autocomplete="off" novalidate>
    <div class="lj-between">
      <h3>${row ? "Editar cenário" : "Novo cenário"}</h3>
      ${empty ? "" : '<button type="button" class="lj-button" data-jf="back">Cancelar</button>'}
    </div>
    <p class="lj-muted">Preencha apenas dados agregados. Deixe em branco o que não foi medido. Use zero para uma contagem confirmada.</p>
    <div class="jf-fields jf-meta">
      <label class="lj-field">Canal<input name="channel" required maxlength="48" placeholder="Google Ads" value="${jfSafe(row?.channel)}"></label>
      <label class="lj-field">Período<input name="period" required maxlength="32" placeholder="Novembro de 2026" value="${jfSafe(row?.period)}"></label>
    </div>
    <h4>Pessoas que chegaram a cada etapa</h4>
    <p class="lj-muted">Acompanhe o mesmo grupo desde a origem. Conte cada pessoa uma vez por etapa alcançada, incluindo quem já avançou. MQL indica qualificação por marketing e SQL, por vendas.</p>
    <div class="jf-fields">${jfKeys.slice(0,6).map(field).join("")}</div>
    <h4>Conversões de cadastro</h4>
    <p class="lj-muted">Compare as plataformas com os leads do CRM usando o mesmo evento e a mesma janela de atribuição.</p>
    <div class="jf-fields jf-meta">${jfKeys.slice(6,8).map(field).join("")}</div>
    <h4>Receita e custos em reais</h4>
    <p class="lj-muted">Separe a verba de mídia dos outros custos para evitar dupla contagem. LTV é o valor estimado por cliente ao longo da relação.</p>
    <div class="jf-fields">${jfKeys.slice(8).map(field).join("")}</div>
    <div class="jf-error" role="alert" tabindex="-1" hidden></div>
    <div class="lj-row jf-save"><button type="submit" class="lj-button lj-primary">Salvar cenário</button>
      ${empty ? "" : '<button type="button" class="lj-button" data-jf="back">Voltar sem salvar</button>'}
    </div>
  </form>`;
}

function jfCompare(list, selected) {
  const columns = ["Leads", "Clientes", "CPL", "CAC", "ROAS", "ROI"];
  return `<div class="jf-table">
    <div class="jf-line jf-head" aria-hidden="true"><span>Canal e período</span>
      ${columns.map(col => `<span>${col}</span>`).join("")}</div>
    ${list.map((row, index) => {
      const m = evaluateChannel(row);
      const cells = [jfFormat(row.leads), jfFormat(row.sales), jfMoney(m.cpl), jfMoney(m.cac),
        jfFormat(m.roas, "×"), jfFormat(m.roi, "%")];
      return `<button class="jf-line jf-choice" type="button" data-jf="select" data-id="${index}"
        aria-pressed="${index === selected}">
        <span class="jf-name"><strong>${jfSafe(row.channel)}</strong><small>${jfSafe(row.period)}</small></span>
        ${cells.map((value,i) => `<span><span class="jf-unit">${columns[i]} </span>${value}</span>`).join("")}
      </button>`;
    }).join("")}
  </div>`;
}

function jfRate(row, rate, worst) {
  const { from, to, value, drop } = rate;
  const label = `${jfFields[from]} → ${jfFields[to]}`;
  return `<li class="jf-rate${worst ? ' jf-worst' : ''}">
    <div><span>${label}</span><strong>${jfFormat(value, "%")}</strong></div>
    ${value == null ? "" : `<progress aria-label="${label}" value="${value}" max="100"></progress>`}
    <small>${jfFormat(row[from])} → ${jfFormat(row[to])} · ${drop == null ? "Dados incompletos" :
      drop === 0 ? (row[from] ? "Sem perda" : "Sem base de cálculo") : `${jfFormat(drop)} sem avanço`}</small>
  </li>`;
}

function jfDetails(row) {
  const m = evaluateChannel(row);
  const point = m.bottleneck;
  const gap = (label, value, difference) =>
    `<div><span>${label} · ${jfFormat(value)}</span><strong>${jfSigned(difference)}</strong></div>`;
  const values = [
    ["CPL de mídia", jfMoney(m.cpl)], ["CAC total", jfMoney(m.cac)],
    ["ROAS", jfFormat(m.roas, "×")], ["LTV / CAC", jfFormat(m.ltvCac, "×")],
    ["Saldo líquido", jfMoney(m.net)], ["ROI líquido", jfFormat(m.roi, "%")],
  ];
  return `<section class="lj-box jf-detail">
    <div class="lj-between">
      <div><span class="lj-kicker">${jfSafe(row.period)}</span><h3>${jfSafe(row.channel)}</h3></div>
      <div class="lj-row jf-tools">
        <button type="button" class="lj-button" data-jf="edit">Editar cenário</button>
        <button type="button" class="lj-button jf-delete" data-jf="delete">Excluir</button>
      </div>
    </div>
    <div class="jf-confirm" hidden>
      <p>Excluir este cenário da comparação?</p>
      <div class="lj-row"><button type="button" class="lj-button" data-jf="keep">Cancelar</button>
        <button type="button" class="lj-button jf-delete" data-jf="remove">Confirmar exclusão</button></div>
    </div>
    <div class="jf-panes">
      <div>
        <h4>Conversão entre etapas</h4>
        <p class="jf-insight">${point ?
          `<b>Maior perda proporcional</b> · ${jfFields[point.from]} → ${jfFields[point.to]}. ${jfFormat(100 - point.value, "%")} sem avanço entre essas etapas.` :
          m.rates.some(rate => rate.value != null) ? "Sem perda nas etapas comparáveis." :
          "Preencha duas etapas seguidas com uma base inicial maior que zero."}</p>
        <ol class="jf-rates">${m.rates.map(rate => jfRate(row,rate,point===rate)).join("")}</ol>
      </div>
      <div>
        <h4>Retorno do canal</h4>
        <dl class="jf-values">${values.map(([label, value]) =>
          `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
        <details class="jf-method">
          <summary>Como calculamos o retorno</summary>
          <p>O CPL divide a mídia pelos leads. O CAC divide a mídia e os demais custos de aquisição pelos novos clientes. O ROAS divide a receita pela mídia. LTV / CAC compara o valor do cliente ao custo de aquisição.</p>
          <p>O saldo líquido desconta da receita a mídia, os demais custos de aquisição, os custos variáveis e os impostos. O ROI divide esse saldo pelo custo total de aquisição, em percentual. O traço indica dados insuficientes ou divisão por zero.</p>
        </details>
        <h4>Diferenças em relação ao CRM</h4>
        <p class="lj-muted">Base de ${jfFormat(row.leads)} leads no CRM. Valores positivos indicam mais conversões na plataforma.</p>
        <div class="jf-gaps">${gap("Anúncios",row.adConversions,m.adGap)}${gap("Analytics",row.analytics,m.analyticsGap)}</div>
        <p class="lj-muted">Antes de concluir que houve perda, confira duplicatas, datas e critérios de atribuição.</p>
      </div>
    </div>
  </section>`;
}

export function mountFunnel(el, state, demo, changed) {
  const root = document.createElement("div");
  root.className = "jf-app";
  el.replaceChildren(root);
  let selected = 0;
  let editing = -1;
  function draw(notice = "") {
    editing = -1;
    root.innerHTML = `<section class="lj-box">
      <div class="lj-between"><h3>Comparar canais</h3>
        ${state.length && state.length < jfLimit ? '<button type="button" class="lj-button lj-primary" data-jf="add">Novo cenário</button>' : ""}
      </div>
      <p class="lj-muted">${demo ? "Simulação com dados fictícios." : "Cenários preenchidos manualmente."}
        ${state.length ? "Selecione um canal para ver as etapas. Compare períodos equivalentes." : "Adicione um canal para começar."}</p>
      ${notice ? `<p role="status">${notice}</p>` : ""}
      ${state.length === jfLimit ? '<p role="status">Limite de 24 cenários. Edite ou exclua um deles para continuar.</p>' : ""}
      ${state.length ? jfCompare(state, selected) : ""}
    </section>${state.length ? jfDetails(state[selected]) : jfEditor(null, true)}`;
  }
  function focusChoice() {
    const choice = root.querySelector('[aria-pressed="true"],input[name="channel"]');
    choice?.focus({preventScroll:true});
    choice?.scrollIntoView({block:"nearest"});
  }
  root.addEventListener("input", event => {
    if (event.target.form) event.target.form.dataset.dirty = "";
  });
  root.addEventListener("click", event => {
    const trigger = event.target.closest("button[data-jf]");
    if (!trigger) return;
    switch (trigger.dataset.jf) {
      case "add":
      case "edit":
        editing = trigger.dataset.jf === "add" ? -1 : selected;
        root.innerHTML = jfEditor(state[editing], false);
        root.querySelector('input[name="channel"]').focus();
        break;
      case "back":
        draw();
        focusChoice();
        break;
      case "select":
        selected = Number(trigger.dataset.id);
        root.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
        trigger.setAttribute("aria-pressed", "true");
        root.querySelector(".jf-detail").outerHTML = jfDetails(state[selected]);
        break;
      case "delete":
      case "keep": {
        const show = trigger.dataset.jf === "delete";
        root.querySelector(".jf-confirm").hidden = !show;
        root.querySelector(".jf-tools").hidden = show;
        root.querySelector(show ? '[data-jf="keep"]' : '[data-jf="delete"]').focus();
        break;
      }
      case "remove":
        state.splice(selected, 1);
        selected = Math.max(0, selected - 1);
        draw("Cenário excluído.");
        focusChoice();
        changed();
        break;
    }
  });
  root.addEventListener("submit", event => {
    event.preventDefault();
    const form = event.target;
    const error = form.querySelector(".jf-error");
    const values = new FormData(form);
    const row = {};
    const fail = message => {
      error.hidden = false;
      error.textContent = message;
      error.focus();
    };
    for (const key of ["channel", "period"]) {
      row[key] = values.get(key).trim();
      if (!jfLabel(row[key], key === "channel" ? 48 : 32))
        return fail(`Preencha “${jfNames[key]}” com um texto curto, sem dados pessoais ou links.`);
    }
    for (const key of jfKeys) {
      row[key] = jfReadNumber(values.get(key).trim(), jfMoneyKeys.has(key));
      if (Number.isNaN(row[key])) return fail(`Confira “${jfFields[key]}”. ${jfMoneyKeys.has(key) ?
        "Use reais e centavos, como 1.250,90." : "Use um número inteiro não negativo."}`);
    }
    if (!jfKeys.some(key => row[key] != null)) return fail("Preencha pelo menos uma medida.");
    const {errors} = evaluateChannel(row);
    if (errors.length) return fail(errors.join(" "));
    if (state.some((v,i) => i !== editing && jfIdentity(v) === jfIdentity(row))) {
      return fail("Já existe um cenário para esse canal e período. Edite o cenário salvo ou informe outro período.");
    }
    if (editing < 0 && state.length >= jfLimit) return fail("Limite de 24 cenários atingido.");
    selected = editing < 0 ? state.length : editing;
    state[selected] = row;
    draw("Cenário salvo.");
    focusChoice();
    changed();
  });
  draw();
}
