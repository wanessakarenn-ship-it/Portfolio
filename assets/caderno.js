// Simulações locais. Nenhuma resposta é persistida ou enviada pelo caderno.
(() => {
  'use strict';
  const root = document.querySelector('[data-caderno]');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const controls = [...root.querySelectorAll('input,select:not([data-preset])')];
  const preset = find('[data-preset]');
  const copyButton = find('[data-copy]');
  const feedback = find('[data-feedback]');
  const fallback = find('[data-fallback]');
  const answer = find('.ed-answer strong');
  const detail = find('.ed-answer p');
  const format = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
  const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmt = n => format.format(n);
  const value = i => controls[i].selectedOptions[0].text;
  const questions = [
    [
      "Revisar a captação",
      "Confronte a região, a oferta e a segmentação do anúncio. Antes de mudar a campanha, confira se o desencontro aparece em outros pedidos."
    ],
    [
      "Verificar a distribuição",
      "Localize a fila de entrada e defina quem acompanha os casos sem responsável. Repita o trajeto com um contato fictício."
    ],
    [
      "Rever o prazo de resposta",
      "Confira a hora de entrada, a carga da fila e as tentativas registradas. Combine um prazo que a equipe consiga acompanhar."
    ],
    [
      "Registrar a próxima ação",
      "Confira o que o cliente pediu. Se combinou uma ligação, registre data, canal e responsável. Se recusou novo contato, respeite a decisão."
    ],
    [
      "Reunir evidências",
      "Falta uma informação para escolher o próximo passo. Consulte o histórico e a referência do envio antes de classificar a perda."
    ],
    [
      "Conferir a classificação final",
      "Há evidência para revisar o motivo registrado. Valide o desfecho com a equipe e veja se o mesmo padrão se repete em outros casos."
    ]
  ];
  const exercises = {
    perdas(...responses) {
      const gap = responses.findIndex(x => x !== 1);
      return questions[gap === -1 ? 5 : responses[gap] === 0 ? 4 : gap];
    },
    distribuicao(region, after, absent) {
      const team = region === 2 ? 'Fila de revisão' : 'Equipe ' + value(0);
      const owner = region === 2 ? 'Coordenação, para validar o bairro e encaminhar o pedido' :
        absent ? 'Cobertura do turno' : 'Pessoa na escala da equipe';
      return [team, owner + '. ' + (after ? 'Conferir nos primeiros 15 minutos do próximo expediente. Informar o horário de atendimento.' :
        'Conferir em até 15 minutos da entrada. Se o pedido ficar sem responsável, avisar a coordenação.')];
    },
    promessa(ad, button, result) {
      if (ad === result && button === result) return ['A promessa acompanha a entrega', result ?
        'Informe o prazo de retorno antes do envio e repita o combinado na tela final.' :
        'Teste no celular se a estimativa aparece na tela e se a pessoa entende como o valor foi calculado.'];
      const points = [ad !== result && 'o anúncio',button !== result && 'o botão'].filter(Boolean).join(' e ');
      return ['Revisar ' + points, result ?
        'A pessoa vai receber uma ligação. Use “Peça uma análise por telefone” e “Solicitar ligação”. Informe quem liga e em que prazo antes de pedir o contato.' :
        'A estimativa aparece na tela. Experimente “Simule o valor agora” e “Calcular agora”. Deixe a ligação como escolha posterior.'];
    },
    custos(a, la, oa, b, lb, ob) {
      if (oa > la || ob > lb) return ['Confira as oportunidades', 'Neste exercício a quantidade de oportunidades não pode ultrapassar a de leads.', false];
      const cost = (total,count) => count ? currency.format(total/count) : 'sem base para calcular';
      const row = (name,investment,leads,opps) => 'Campanha ' + name + ' · Por lead, ' + cost(investment,leads) + '. Por oportunidade, ' + cost(investment,opps) + '.';
      // Compare em centavos sem dividir. Com os limites do formulário, os produtos podem ultrapassar Number.MAX_SAFE_INTEGER.
      const cents = amount => BigInt(Math.round(amount * 100));
      const difference = cents(a) * BigInt(ob) - cents(b) * BigInt(oa);
      const title = !oa || !ob ? 'Comparação parcial' : difference === 0n ? 'Mesmo custo por oportunidade' :
        'Menor custo por oportunidade na campanha ' + (difference < 0n ? 'A' : 'B');
      return [title, [row('A',a,la,oa),row('B',b,lb,ob),'Para avaliar rentabilidade, confira vendas, margem e custos de atendimento.'].join('\n')];
    },
    duplicata(next) {
      return [
        ['Reenvio técnico de P41','A origem, o conteúdo e a referência conferem. Registre a repetição e mantenha uma única tarefa para o pedido já processado.'],
        ['Novo pedido para a filial','Vincule P42 à mesma compradora após conferir a identidade. A unidade e a verba são independentes. Preserve P41 e P42.'],
        ['Pedir a referência do envio','O e-mail sozinho não identifica o pedido. Compare origem, unidade e histórico antes de unir fichas.'],
        ['Conferir a divergência','A referência P41 reaparece com outra unidade. Preserve os dois registros para revisão e confira a origem antes de atualizar.']
      ][next];
    },
    campos(...steps) {
      const list = n => controls.filter((_,i) => steps[i] === n).map(c => c.parentElement.firstChild.textContent.toLowerCase()).join(', ') || 'nenhum campo';
      const gaps = ['a cobertura','a equipe responsável','como responder'].filter((_,i) => steps[i] !== 0);
      return ['Proposta para a primeira tela', 'Pedir agora — ' + list(0) + '.\nAdiar — ' + list(1) + '.\nRetirar — ' + list(2) + '.\n' +
        (gaps.length ? 'Antes de reduzir, confirme como identificar ' + gaps.join(' e ') + '.' :
          steps.slice(3).includes(0) ? 'Neste exemplo, bairro, serviço e um contato bastam para o retorno. Reveja os campos adicionais.' :
          'A equipe consegue verificar a cobertura, encaminhar o serviço e responder. Teste a versão curta no celular.')];
    },
    contagem(events, repeated, created, updated) {
      if (repeated > events) return ['Confira as repetições','O total repetido não pode superar o número de eventos.',false];
      const total = events - repeated, balance = total - created - updated;
      const title = balance === 0 ? 'Saldo zero' : balance < 0 ? 'Excesso no CRM · ' + fmt(-balance) :
        balance === 1 ? '1 pedido pendente' : fmt(balance) + ' pedidos pendentes';
      return [title,'Pedidos únicos no site — ' + fmt(total) + '. Registros no CRM — ' + fmt(created + updated) + '.\n' +
        (balance < 0 ? 'Confira o período, a origem e possíveis registros duplicados no CRM.' :
          balance > 0 ? 'Busque as referências que faltam e confira filas, rejeições e atrasos antes de concluir que houve perda.' :
          'Os totais coincidem. Confira cada referência, pois uma repetição pode esconder uma ausência. Atribuição de mídia exige outra análise.')];
    },
    retorno(speech, action) {
      const [title,note] = [
        ['Ligação confirmada','Marina liga em 5 de abril, às 10h, para confirmar a verba. Rever a proposta anterior e conferir se o pedido continua válido.'],
        ['Pendência de confirmação','Registrar uma revisão interna para Marina. A possibilidade de verba em abril não confirma uma ligação. Aguardar a combinação de data e canal.'],
        ['Encerrar sem novo contato','Registrar a recusa, cancelar tarefas de contato e suspender mensagens automáticas dessa negociação.']
      ][speech];
      return [(speech === action ? '' : 'Rever a ação · ') + title,note];
    },
    campanha(...marks) {
      const pending = controls.filter((_,i) => !marks[i]);
      return pending.length ? ['Conferências pendentes · ' + pending.length,
        pending.map(c => '□ ' + c.parentElement.innerText.trim()).join('\n')] :
        ['Todas as etapas conferidas','Guarde a referência de teste e a mensagem final. Repita o percurso se a oferta ou a turma mudar.'];
    },
    evidencias(...answers) {
      const reasons = ['O pedido de envio está explícito.','A participação na aprovação é plausível, mas conferir o pagamento pode ser a única atribuição do financeiro.','O trecho não registra decisão da diretoria. Não encerre a oportunidade por desinteresse.'];
      const comments = answers.map((x,i) => {
        if (!x) return '';
        const title = controls[i].options[i+1].text;
        if (x === 4) return 'Contexto necessário — ' + ['Confira a fala original e quem fez o pedido.','Pergunte quem aprova as condições.','Busque uma decisão explícita no restante da conversa.'][i];
        return (x === i+1 ? 'Correto' : 'Reveja a frase') + ' · ' + title + '. ' + reasons[i];
      }).filter(Boolean);
      return [comments.length ? 'Revisão das afirmações' : 'Qual frase comprova a perda?',
        comments.length ? comments.join('\n') + '\nA decisão de compra continua em aberto.' : 'Escolha uma opção por frase. Se faltar informação, peça mais contexto.'];
    },
    tempo(volume, manual, reviews, duration, maintenance, setup) {
      if (reviews > volume) return ['Confira as revisões','Neste exemplo, cada pedido passa por até uma revisão.',false];
      const before = volume * manual, after = reviews * duration + maintenance;
      const net = Math.round((before-after)*100)/100;
      const title = net > 0 ? fmt(net) + ' min livres por mês' : net === 0 ? 'O tempo mensal é o mesmo' : 'A rotina exige mais ' + fmt(-net) + ' min por mês';
      const current = 'Antes, ' + fmt(before) + ' min. Com revisão e manutenção, ' + fmt(after) + ' min.\n';
      if (net <= 0) return [title,current + 'Sem economia mensal, não há prazo de recuperação em horas. Tente simplificar a etapa manual.'];
      const months = setup*60/net;
      const estimate = months < .01 ? 'menos de 0,01 mês' : fmt(months) + (months === 1 ? ' mês' : ' meses');
      return [title,current +
        (net >= 60 ? 'Isso libera cerca de ' + fmt(net/60) + ' h por mês. ' : '') +
        (setup ? 'O esforço inicial equivale a ' + estimate + ' de tempo poupado. Confira a estimativa no piloto.' : 'Nenhum esforço inicial informado.')];
    },
    feedback(...choices) {
      const missing = ['responsável','prazo','evidência'].filter((_,i) => choices[i] === 2);
      return [missing.length ? 'Falta definir ' + missing.join(', ') : 'Acordo para a próxima reunião',
        'Revisar cinco pedidos sem retorno e conferir a ação combinada em cada ficha.\nResponsável — ' + value(0) + '.\nPrazo — ' + value(1) + '.\nEvidência — ' + value(2) + '.\nNa reunião, conferir os retornos vencidos e respeitar as recusas registradas.'];
    }
  };
  const calculate = exercises[root.dataset.lab];
  const longChoices = controls.filter(c => c.options && [...c.options].some(o => o.text.length > 23));
  for (const control of longChoices) {
    const preview = document.createElement('span');
    preview.setAttribute('data-long','');
    preview.setAttribute('aria-hidden','true');
    control.after(preview);
  }
  function refresh() {
    for (const control of longChoices) {
      const option = control.selectedOptions[0].text;
      control.nextElementSibling.textContent = option.length > 23 ? option : '';
    }
    const invalid = controls.some(c => !c.validity.valid);
    const values = controls.map(c => c.type === 'checkbox' ? c.checked : c.type === 'number' ? c.valueAsNumber : c.selectedIndex);
    const [title, note, ready = true] = invalid ?
      ['Revise os valores', 'Preencha todos os campos com números entre 0 e 1 bilhão. Use quantidades inteiras nas contagens e até duas casas decimais nos demais campos.',false] :
      calculate(...values);
    answer.textContent = title;
    detail.textContent = note;
    feedback.textContent = '';
    fallback.hidden = true;
    copyButton.disabled = !ready;
  }
  function scenario(populate) {
    const {pick,desc} = preset.selectedOptions[0].dataset;
    find('[data-scenario]').textContent = desc;
    if (pick && populate) controls.forEach((c,i) => { c.selectedIndex = Number(pick[i]); });
  }
  root.addEventListener('input', event => {
    if (preset) {
      if (event.target !== preset) preset.selectedIndex = preset.length - 1;
      scenario(true);
    }
    refresh();
  });
  find('[data-reset]').onclick = () => {
    controls.forEach(c => {
      if (c.type === 'checkbox') c.checked = c.defaultChecked;
      else if (c.type === 'number') c.value = c.defaultValue;
      else c.selectedIndex = [...c.options].findIndex(o => o.defaultSelected);
    });
    if (preset) { preset.selectedIndex = 0; scenario(true); }
    refresh();
    (preset || controls[0]).focus();
  };
  copyButton.onclick = async () => {
    const text = [find('h2').textContent,answer.textContent,detail.textContent].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = 'Resultado copiado.';
    } catch {
      fallback.value = text;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      feedback.textContent = 'Texto selecionado. Use a opção Copiar do dispositivo.';
    }
  };
  function start() { if (preset) scenario(false); refresh(); }
  window.addEventListener('pageshow',start);
  start();
  root.hidden = false;
})();
