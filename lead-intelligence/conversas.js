"use strict";
// Fictional conversations only. No transport, file storage or account credentials.
window.LeadInbox = ({
  main,
  esc,
  icon,
  face,
  dialog,
  toast,
  leads,
  viewLead,
}) => {
  const samples = [
    [
      6,
      0,
      [
        "Olá, João! Sou a Ana, da equipe comercial. Conseguiu revisar o material?",
        "Recebi o material ontem e preciso entender o contrato.",
        "Posso reservar a condição até hoje. Vamos fechar?",
        "Antes disso, qual é a multa se eu precisar cancelar?",
      ],
      "Dúvida em aberto",
      "Há intenção de avaliar",
      3,
      "Perguntar sobre a multa indica que João está avaliando o risco. A compra continua em aberto.",
      "Pergunta sem resposta",
      2,
      "O pedido de fechamento veio antes da explicação do contrato.",
      "Explique a multa com um exemplo e confirme se a condição ficou clara.",
    ],
    [
      3,
      1,
      [
        "Oi, Lara. Recebeu o cronograma?",
        "O prazo longo inviabiliza a implantação neste mês.",
        "Que data funcionaria para a equipe?",
        "Outra empresa prometeu começar na próxima semana. Ainda estou comparando.",
      ],
      "Outra proposta",
      "Comparando propostas",
      3,
      "Há uma proposta concorrente. A decisão ainda está aberta.",
      "Boa investigação",
      2,
      "A pergunta ajudou a entender a restrição de prazo.",
      "Confirme a data possível antes de prometer uma antecipação.",
    ],
    [
      1,
      0,
      [
        "Oi, Beatriz! Como ficou a avaliação da proposta?",
        "Gostei da proposta. Estou sem orçamento neste trimestre. Podemos falar em julho?",
        "Claro! Vou aguardar até lá.",
      ],
      "Retomar depois",
      "Interesse com prazo",
      1,
      "A restrição é de orçamento neste trimestre. Há um pedido de retorno futuro.",
      "Prazo respeitado",
      2,
      "A vendedora aceitou a pausa proposta.",
      "Registre julho como preferência e confirme a autorização antes de retomar.",
      "Pausa solicitada. Respeite o prazo indicado.",
    ],
    [
      5,
      2,
      [
        "Oi, Bárbara! É sobre o pedido de orçamento. Você tem alguns minutos?",
        "Posso tirar alguma dúvida?",
        "Conseguiu ver minha mensagem?",
      ],
      "Sem retorno",
      "Interesse incerto",
      null,
      "A ausência de resposta não permite concluir que o lead perdeu o interesse.",
      "Contatos repetidos",
      2,
      "Há três abordagens seguidas sem participação do lead.",
      "Pause as tentativas. Revise o canal e o momento do contato.",
      "Nenhuma resposta do lead. Contato suspenso.",
    ],
    [
      7,
      1,
      [
        "Bom dia, Vitória. O que achou da proposta?",
        "O preço alto está acima do que planejamos.",
        "Gostaria de comparar os planos?",
        "Não tenho interesse. Por favor, não me mande mais mensagens.",
      ],
      "Contato bloqueado",
      "Recusa explícita",
      3,
      "A cliente pediu o encerramento do contato.",
      "Respeitar a recusa",
      2,
      "A última pergunta foi seguida de um pedido para parar.",
      "Encerre o atendimento. Nenhuma ação comercial adicional.",
      "A cliente pediu para parar. Bloqueio aplicado a todos os números.",
    ],
    [
      2,
      2,
      [
        "Olá, Mateus. Que tipo de atendimento sua equipe precisa?",
        "Estamos em Vitória e precisamos de atendimento remoto.",
        "Vou confirmar a cobertura para a sua cidade.",
      ],
      "Em análise",
      "Precisa de confirmação",
      1,
      "O pedido é de atendimento remoto. Ainda não há evidência de incompatibilidade.",
      "Retorno combinado",
      2,
      "O vendedor se comprometeu a confirmar a cobertura.",
      "Cheque a disponibilidade e ofereça um horário para o retorno.",
    ],
    [
      9,
      0,
      [
        "Bom dia, Júlia. Quero entender melhor o prazo que vocês têm em mente.",
        "É um prazo longo para o nosso time.",
        "Podemos fazer uma entrega parcial. Em qual semana a equipe começa?",
        "Quero continuar. Pode pedir para a Ana me ligar?",
      ],
      "Atendimento humano",
      "Quer continuar",
      3,
      "A cliente pediu atendimento pessoal.",
      "Alternativa oferecida",
      2,
      "A vendedora investigou a data e sugeriu uma alternativa.",
      "Passe o contexto para a Ana e combine o horário de ligação.",
      "A cliente já solicitou atendimento humano.",
    ],
  ];
  const choices = [
    [
      "Continuar",
      "Quero continuar, mas preciso falar com alguém da equipe.",
      "Atendimento humano",
      "Interesse confirmado",
      "Encaminhe a conversa ao vendedor com a dúvida em aberto.",
    ],
    [
      "Outra proposta",
      "Recebi outra proposta e ainda estou comparando.",
      "Outra proposta",
      "Comparando propostas",
      "Registre a concorrência e aguarde a decisão, sem pressionar.",
    ],
    [
      "Mais tarde",
      "Prefiro deixar para outro mês.",
      "Retomar depois",
      "Pausa solicitada",
      "Suspenda novas abordagens. Aguarde a data combinada.",
    ],
    [
      "Sem interesse",
      "Não tenho mais interesse, obrigada.",
      "Sem interesse",
      "Recusa explícita",
      "Encerre o acompanhamento comercial.",
    ],
    [
      "Parar contatos",
      "Não quero mais receber mensagens.",
      "Contato bloqueado",
      "Pedido para parar",
      "Bloqueie novos contatos em todos os números da empresa.",
    ],
  ];
  const ask =
    "Olá! Sou a Karen, assistente virtual da Empresa Exemplo. Você prefere continuar com a equipe, conversar em outro momento ou encerrar o atendimento? Se recebeu outra proposta, só precisa comentar se quiser. Para falar com uma pessoa, responda ATENDENTE. Para parar, responda SAIR.";
  let lines, threads, selected, q, filter;
  const clean = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const get = (id) => leads().find((l) => l.id === id);
  function reset() {
    lines = [
      ["Comercial", "Ana Torres", "01"],
      ["Novos negócios", "Bruno Lima", "02"],
      ["Consultoria", "Caio Reis", "03"],
    ].map(([label, seller, end]) => ({ label, seller, end, on: true }));
    threads = samples.map(
      (
        [id, line, body, status, intent, i, why, quality, j, how, next, stop],
        k,
      ) => ({
        id,
        line,
        status,
        intent,
        i,
        why,
        quality,
        j,
        how,
        next,
        stop,
        entries: body.map((v, m) => ({
          who: id === 5 || m % 2 === 0 ? "rep" : "lead",
          body: v,
          time: ["09:12", "09:16", "09:24", "09:28"][m],
        })),
      }),
    );
    selected = threads[0];
    q = "";
    filter = "all";
  }
  function select(id) {
    filter = "all";
    q = "";
    selected = threads.find((t) => t.id === id);
    if (!selected) {
      const lead = get(id);
      if (!lead) return;
      selected = {
        id,
        line: -1,
        status: "Importação",
        intent: "A confirmar",
        why: "Uma mensagem isolada não confirma a intenção.",
        quality: "Sem histórico do vendedor",
        how: "Sem abordagem para avaliar.",
        next: "Confira a conversa autorizada antes da revisão.",
        entries: lead.msg
          ? [{ who: "lead", body: lead.msg, time: "Planilha" }]
          : [],
        stop: "O arquivo não comprova autorização para contato.",
      };
      threads.push(selected);
    }
  }
  const wa = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21.8 11.6A9.7 9.7 0 0 1 7.5 20L2 21.5 3.5 16A9.7 9.7 0 1 1 21.8 11.6Z"/><path d="M8.1 7.4c-1.6 2.3 2.1 7.7 6.6 8.5 1.4.2 2.2-1.2 2.2-1.2l-2.8-1.6-1.1 1M8 7.5l1.5-.4 1.3 2.6-1 1.2"/></svg>`;
  const action = (act, title, cls = "btn", ico = "") =>
    `<button type="button" class="${cls}" data-wa="${act}">${ico}${esc(title)}</button>`;
  const tag = (t) =>
    `<span class="wa-tag ${t.stop ? "hold" : ""}">${esc(t.status)}</span>`;
  function rows() {
    const matches = threads.filter(
      (t) =>
        (filter === "all" || t.line === Number(filter)) &&
        clean(
          [
            get(t.id).person,
            get(t.id).company,
            lines[t.line]?.seller,
            ...t.entries.map((e) => e.body),
          ].join(" "),
        ).includes(clean(q)),
    );
    return (
      matches
        .map(
          (t) =>
            `<button type="button" data-wa="pick" data-id="${t.id}" aria-pressed="${t === selected}">${face(get(t.id))}<span><b>${esc(get(t.id).person)}</b><small>${esc(lines[t.line]?.seller || "Arquivo")} · ${esc(lines[t.line]?.end ? "Linha " + lines[t.line].end : "Manual")}</small>${tag(t)}</span></button>`,
        )
        .join("") || '<p class="wa-none">Nenhuma conversa encontrada.</p>'
    );
  }
  function detail() {
    const t = selected,
      l = get(t.id),
      line = lines[t.line];
    const quote = (section, i) =>
      Number.isInteger(i)
        ? action(
            "source-" + i,
            "Ver trecho " + section,
            "wa-ref",
            icon("search", 13),
          )
        : "";
    const author = {
      rep: line?.seller || "Equipe",
      lead: l.person,
      karen: "Karen · IA",
    };
    return `<div class="wa-thread">
      <div class="wa-top">${face(l)}<div><h2>${esc(l.person)}</h2><small>${esc(l.company || l.source || "Lead")}</small></div>${action("lead", "Ver lead", "link", icon("trail", 15))}</div>
      <div class="wa-context">${line ? wa + esc(line.label) + " · " + esc(line.seller) : "Arquivo importado"}</div>
      <div class="wa-log" role="region" aria-label="Histórico da conversa" tabindex="0">${t.entries.map((e, i) => `<div class="wa-msg ${e.who}" id="msg-${i}" tabindex="-1"><div>${esc(author[e.who])}<time>${esc(e.time)}</time></div><p>${esc(e.body)}</p></div>`).join("") || "<p>Sem mensagens neste arquivo.</p>"}</div>
      <div class="wa-foot">${icon("lock", 15)}<span>${t.device ? "Cópia da empresa preservada após a exclusão local simulada." : "Histórico fictício da empresa"}${line && !t.device ? action("device", "Simular exclusão no celular", "link") : ""}</span></div>
    </div>
    <div class="wa-read">
      <div class="wa-title">${icon("spark", 20)}<h2>Análise da conversa</h2></div>
      <div class="wa-signal"><small>Interesse do lead</small><h3>${esc(t.intent)}</h3><p>${esc(t.why)}</p>${quote("do lead", t.i)}</div>
      <div class="wa-signal rep"><small>Abordagem do vendedor</small><h3>${esc(t.quality)}</h3><p>${esc(t.how)}</p>${quote("do vendedor", t.j)}</div>
      <div class="wa-signal"><small>Próximo passo</small><p>${esc(t.next)}</p></div>
      <div class="wa-karen"><div><b>K</b><h3>Karen · Assistente virtual</h3></div>
      ${t.stop ? `<p>${esc(t.stop)}</p>` : !line?.on ? "<p>Linha pausada. O histórico continua disponível.</p>" : t.sent ? `<p>Aguardando o lead, sem insistir.</p>${action("answers", "Simular resposta", "btn")}` : `<p>Confirme a preferência do lead sem pressionar.</p>${action("ask", "Revisar mensagem", "btn", icon("draft", 16))}`}</div>
      <small class="wa-fine">Simulação por regras locais. Revise o contexto antes de tirar conclusões.</small>
    </div>`;
  }
  function show() {
    main.innerHTML = `<div class="heading"><div><h1>Conversas</h1><p>Acompanhe a troca entre vendedores e leads. Os exemplos são fictícios.</p></div>${action("lines", "WhatsApps (" + lines.filter((x) => x.on).length + ")", "btn wa-manage", wa)}</div>
    <div class="wa-layout"><section class="wa-left panel" aria-label="Lista de conversas">
    <label class="wa-search">${icon("search", 16)}<input type="search" id="wa-find" aria-label="Buscar conversas" placeholder="Lead, vendedor ou trecho" value="${esc(q)}"></label>
    <select id="wa-filter" aria-label="Filtrar WhatsApp"><option value="all">Todos os WhatsApps</option>${lines.map((v, i) => `<option value="${i}" ${filter === String(i) ? "selected" : ""}>${esc(v.label)} · ${esc(v.seller)}${v.on ? "" : " (pausado)"}</option>`).join("")}</select>
    <div class="wa-list"></div></section><section id="wa-view" aria-label="Conversa e análise"></section></div>`;
    update();
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function update(scroll = false) {
    const list = main.querySelector(".wa-list");
    list.innerHTML = rows();
    const view = main.querySelector("#wa-view");
    if (!list.querySelector('button[aria-pressed="true"]')) {
      const first = list.querySelector("button");
      if (!first) {
        view.innerHTML =
          '<p class="panel wa-none">Ajuste a busca ou o filtro para ver o histórico.</p>';
        return;
      }
      selected = threads.find((t) => t.id === Number(first.dataset.id));
      list.innerHTML = rows();
    }
    view.innerHTML = detail();
    if (scroll && matchMedia("(max-width:760px)").matches)
      view.scrollIntoView({ block: "start" });
    const log = view.querySelector(".wa-log");
    if (selected.sent) log.scrollTop = log.scrollHeight;
  }
  function popup(title, html) {
    dialog.innerHTML = `<div class="wa-pop"><div><h2 id="dialog-title">${esc(title)}</h2>${action("close", "Fechar", "link")}</div>${html}</div>`;
    if (!dialog.open) dialog.showModal();
  }
  function channels() {
    popup(
      "WhatsApps da equipe",
      `<p>Simule a conexão de números comerciais. Nenhum aparelho será conectado.</p>
      ${lines.map((line, i) => `<div class="wa-chan">${wa}<span><b>${esc(line.label)}</b><small>${esc(line.seller)} · Linha ${line.end}${line.on ? "" : " · Pausada"}</small></span>${action("line-" + i, line.on ? "Pausar" : "Ativar", "link")}</div>`).join("")}
      ${lines.length < 8 ? `<form id="wa-add"><label>Nome da linha<input name="label" placeholder="Ex. Vendas Sul" required maxlength="28" pattern=".*\\S.*"></label><label>Vendedor fictício<input name="seller" placeholder="Ex. André Luz" required maxlength="32" pattern=".*\\S.*"></label><button class="btn primary">Simular conexão</button><p id="wa-error" role="alert"></p></form>` : "<p>Limite de exemplos atingido.</p>"}`,
    );
  }
  function answers() {
    popup(
      "Simular resposta do lead",
      `<p>Escolha uma resposta para conferir a orientação da Karen. Nenhuma mensagem sai desta página.</p><div class="wa-choices">${choices.map(([title], i) => action("answer-" + i, title)).join("")}</div>`,
    );
  }
  main.addEventListener("input", (e) => {
    if (e.target.id === "wa-find") {
      q = e.target.value;
      update();
    }
  });
  main.addEventListener("change", (e) => {
    if (e.target.id === "wa-filter") {
      filter = e.target.value;
      update();
    }
  });
  dialog.addEventListener("submit", (event) => {
    if (event.target.id !== "wa-add") return;
    event.preventDefault();
    const form = new FormData(event.target),
      label = form.get("label").trim(),
      seller = form.get("seller").trim();
    if (
      !label ||
      !seller ||
      lines.some((x) => clean(x.label) === clean(label))
    ) {
      dialog.querySelector("#wa-error").textContent =
        "Use um nome de linha diferente e informe um vendedor.";
      return;
    }
    const line = lines.length;
    lines.push({
      label,
      seller,
      end: String(line + 1).padStart(2, "0"),
      on: true,
    });
    const id = [4, 8, 10, 11, 12][line - 3];
    const t = {
      id,
      line,
      status: "Nova conversa",
      entries: [
        {
          who: "rep",
          body: "Olá! Como posso ajudar com a proposta?",
          time: "10:01",
        },
        { who: "lead", body: "Quais são os prazos de entrega?", time: "10:05" },
      ],
      intent: "Em avaliação",
      why: "O cliente pediu detalhes da entrega.",
      i: 1,
      quality: "Pergunta aberta",
      how: "A abordagem dá espaço para a dúvida do lead.",
      j: 0,
      next: "Confirme o prazo antes de negociar.",
      stop: "O contato já é atendido pela equipe.",
    };
    // A lead may already have been previewed manually, before a line existed.
    threads = threads.filter(
      (previous) => previous.id !== t.id || previous.line >= 0,
    );
    threads.unshift(t);
    select(id);
    filter = String(line);
    dialog.close();
    show();
    toast("Linha fictícia adicionada com uma conversa de exemplo.");
  });
  document.addEventListener("click", (e) => {
    const target = e.target.closest("[data-wa]");
    if (!target) return;
    const act = target.dataset.wa,
      t = selected,
      line = lines[t.line];
    if (act === "close") {
      dialog.close();
      return;
    }
    if (act === "lead") {
      viewLead(t.id);
      return;
    }
    if (act === "lines") {
      channels();
      return;
    }
    if (act.startsWith("line-")) {
      const item = lines[Number(act.split("-")[1])];
      item.on = !item.on;
      show();
      channels();
      dialog.querySelector(`[data-wa="${act}"]`)?.focus();
      return;
    }
    if (act === "pick") {
      selected = threads.find((t) => t.id === Number(target.dataset.id));
      update(true);
      main.querySelector('.wa-list [aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (act === "device") {
      t.device = true;
      update();
      main.querySelector(".wa-log")?.focus({ preventScroll: true });
      toast("Simulação concluída. O histórico desta aba foi preservado.");
      return;
    }
    if (act.startsWith("source-")) {
      const m = main.querySelector("#msg-" + Number(act.split("-")[1]));
      m.focus({ preventScroll: true });
      m.scrollIntoView({ block: "nearest" });
      return;
    }
    if (t.stop || !line?.on) return;
    if (act === "ask" && !t.sent)
      popup(
        "Revisar mensagem da Karen",
        `<p>${esc(get(t.id).person)} · ${esc(line.label)}</p><p class="wa-draft">${esc(ask)}</p><small>Simulação com autorização fictícia. Não haverá envio pelo WhatsApp.</small>${action("send", "Simular envio", "btn primary", icon("draft", 16))}`,
      );
    if (act === "send" && !t.sent) {
      t.sent = true;
      t.status = "Aguardando resposta";
      t.entries.push({ who: "karen", body: ask, time: "10:10" });
      dialog.close();
      update();
      answers();
      return;
    }
    if (act === "answers" && t.sent) answers();
    if (act.startsWith("answer-") && t.sent) {
      const [, body, status, intent, next] = choices[Number(act.split("-")[1])];
      t.i = t.entries.length;
      t.entries.push({ who: "lead", body, time: "10:12" });
      Object.assign(t, {
        intent,
        status,
        next,
        why: "Preferência informada em resposta à Karen.",
        stop: status + ". Nenhuma outra mensagem será enviada.",
      });
      dialog.close();
      update();
      main.querySelector(".wa-log")?.focus();
      toast(status);
    }
  });
  return { show, reset, select };
};
