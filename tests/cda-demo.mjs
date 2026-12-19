import assert from 'node:assert/strict';

export async function checkDemo(browser, base, ignoreHTTPSErrors = false) {
  const target = new URL('/cda/', base);
  const context = await browser.newContext({ ignoreHTTPSErrors, viewport: { width: 1340, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(14000);
  const unexpected = [];
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol === 'blob:') return;
    if (
      url.origin !== target.origin ||
      request.method() !== 'GET' ||
      ['fetch', 'xhr', 'websocket', 'eventsource'].includes(request.resourceType()) ||
      (!url.pathname.startsWith('/cda/') && url.pathname !== '/assets/fonts/inter.woff2' &&
        !(request.resourceType() === 'script' && url.pathname === '/assets/gtm-public.js'))
    )
      unexpected.push(request.resourceType() + ' ' + url.pathname);
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const visit = (name) => page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const layouts = async () => {
    assert.equal(await page.locator('input[type=email],input[type=password]').count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  };
  try {
    await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await see('8 participantes');
    await layouts();
    assert.equal(await button('Gestor').getAttribute('aria-pressed'), 'true');
    await page.goto(target.href + '#/gestao/avaliar?cicloId=1&pessoa=1');
    await see('Período indisponível para avaliação');
    assert.equal(await page.locator('main textarea').count(), 0);
    await page.goto(target.href + '#/gestao/relatorios?cicloId=9999');
    await button('Voltar ao ciclo padrão').click();
    await page.getByRole('heading', { name: 'Evolução por ciclo' }).waitFor();
    await visit('Visão da equipe');
    await see('8 participantes');
    await button('Guia da demonstração').click();
    await page.getByRole('dialog', { name: 'Explore um ciclo completo' }).waitFor();
    await page.keyboard.press('Escape');
    await button('Recolher navegação').click();
    await button('Expandir navegação').click();
    await button('Notas').click();
    await page.getByRole('group', { name: 'Notas por pessoa' }).waitFor();
    await button('Metas').click();
    await page.getByLabel('Filtrar participantes').selectOption('unrated');
    assert.equal(await page.locator('.person-row').count(), 2);
    await page.getByLabel('Filtrar participantes').selectOption('all');
    await page.getByLabel('Ordenar participantes').selectOption('grade');
    assert.equal(await page.locator('.person-row').first().locator('.who strong').innerText(), 'Beatriz Rocha');
    assert.equal(await page.getByRole('link', {name:/^Beatriz Rocha .+/}).count(), 1);
    await page.getByRole('searchbox').fill('andre');
    await see('André Ribeiro');
    assert.equal(await page.getByText('Clara Martins', { exact: true }).count(), 0);
    await page.getByRole('searchbox').fill('');
    await page.getByLabel('Ciclo de avaliação').selectOption('1');
    await see('Encerrado');
    await page.getByLabel('Ciclo de avaliação').selectOption('2');
    await see('Em andamento');
    await page.getByRole('link', { name: /^Beatriz Rocha .+/ }).click();
    await see('8,5 × 60% + 9 × 40% = 8,7');
    await see('Fora do cálculo da nota');
    const reasons = page.locator('.grade-reason');
    assert.equal(await reasons.count(), 2);
    assert.match(await reasons.first().innerText(), /Beatriz automatizou/);
    assert.match(await reasons.last().innerText(), /avisou a equipe/);
    for (const width of [320, 390, 768, 1340]) {
      await page.setViewportSize({ width, height: 900 });
      await layouts();
    }
    await page.getByLabel('Ciclo de avaliação').selectOption('1');
    await see('Justificativa não registrada neste ciclo.');
    assert.equal(await page.getByText('Adicionar justificativas').count(), 0);
    await page.getByLabel('Ciclo de avaliação').selectOption('2');
    await see('8,5 × 60% + 9 × 40% = 8,7');
    await visit('Visão da equipe');
    await page.getByRole('link', { name: /^Felipe Ramos .+/ }).click();
    await see('5 × 60% + 6 × 40% = 5,4');
    await page.getByText('Adicionar justificativas').click();
    const delivery = page.locator('[name=justificativa_entrega]');
    const behavior = page.locator('[name=justificativa_comportamento]');
    await delivery.fill('Revisou parte dos cadastros. Ainda restam duplicidades.');
    assert(await button('Salvar justificativas').isDisabled());
    await behavior.fill('Comunicou os atrasos na reunião de acompanhamento.');
    await button('Salvar justificativas').click();
    await see('Comunicou os atrasos na reunião de acompanhamento.');
    await see('5 × 60% + 6 × 40% = 5,4');
    assert.equal(await page.getByText('Adicionar justificativas').count(), 0);
    await visit('Pendências');
    await page.getByLabel('Tipo de pendência').selectOption({ label: 'Avaliação do gestor' });
    assert.equal(await page.getByRole('link', { name: 'Registrar avaliação', exact: true }).count(), 2);
    await page.getByLabel('Tipo de pendência').selectOption({ label: 'Meta sem medição' });
    await see('Igor Freitas');
    assert.equal(await page.locator('main article').count(), 1);
    await visit('Visão da equipe');
    await page.getByRole('link', { name: /^Clara Martins .+/ }).click();
    await page.getByLabel('Progresso (%)', { exact: true }).first().fill('92');
    await button('Salvar medição').first().click();
    await see('92%');
    await page.getByRole('link', { name: 'Avaliar e enviar feedback' }).click();
    await button('Reconhecer uma entrega').click();
    const draft = await page.locator('textarea[name=texto]').inputValue();
    assert.match(draft, /Uma entrega/);
    await button('Entregas · nota 8').click();
    assert.equal(await page.locator('input[name=entrega]').inputValue(), '8');
    await page.locator('input[name=entrega]').fill('9');
    await page.locator('input[name=comportamento]').fill('8');
    await see('Prévia da média · 8,6 / 10');
    const sendReview = button('Enviar avaliação do colaborador');
    assert(await sendReview.isDisabled());
    const resultText = 'Revisou a jornada de boas-vindas no prazo combinado.';
    const behaviorText = 'Ouviu a equipe de suporte e compartilhou os ajustes.';
    await delivery.fill(resultText);
    await behavior.fill('   ');
    assert(await sendReview.isDisabled());
    await behavior.fill(behaviorText);
    await sendReview.click();
    await see('Avaliação registrada');
    assert.equal(await page.locator('textarea[name=texto]').inputValue(), draft);
    const message = 'Demonstração local de feedback sobre a apresentação dos resultados.';
    await page.locator('textarea[name=texto]').fill(message);
    await button('Publicar feedback').click();
    await see('Publicações · 2');
    await button('Colaborador').click();
    await visit('Feedback');
    await see(message);
    await page.getByLabel('Buscar texto ou data').fill('apresentacao');
    assert.equal(await page.locator('main article').count(), 1);
    await visit('Avaliação');
    await see('Avaliação do gestor');
    await see(resultText);
    await see(behaviorText);
    await see('9 × 60% + 8 × 40% = 8,6');
    await page.locator('input[name=entrega]').fill('8');
    await page.locator('input[name=comportamento]').fill('8');
    await button('Enviar autoavaliação').click();
    await see('Autoavaliação enviada');
    await see('Comparativo das médias');
    const upwards = 'A revisão semanal ajudou. Traga mais exemplos de prioridades.';
    await page.locator('textarea[name=comentario]').fill(upwards);
    await button('Suporte da liderança · nota 4').click();
    await button('Clareza das orientações · nota 5').click();
    await button('Enviar avaliação da liderança').click();
    await see('Avaliação da liderança enviada');
    await visit('Carreira e PDI');
    await page.getByRole('link', { name: 'Abrir PDI' }).first().click();
    await page.locator('textarea[name=texto]').first().fill('Síntese apresentada à equipe.');
    await button('Enviar evidência').first().click();
    await see('Aguardando análise');
    await button('Gestor').click();
    await visit('Carreira e PDI');
    await page.getByRole('link', { name: 'Abrir PDI' }).first().click();
    await button('Em análise').click();
    assert.equal(await page.locator('main article').count(), 1);
    const card = page.locator('article').filter({ hasText: 'Aguardando análise' }).first();
    await card.locator('textarea').fill('Entrega validada.');
    await button('Aprovar conclusão').click();
    await see('67%');
    await visit('Matriz Nine Box');
    await page.locator('button[aria-description^="Desempenho Alto, potencial Alto"]').click();
    await page.getByRole('heading', { name: /Alto \/ Alto · 1/ }).waitFor();
    await button('Lista').click();
    await page.getByRole('link', { name: 'Clara Martins', exact: true }).first().click();
    await see(resultText);
    await see(behaviorText);
    await page.getByLabel('Aprendizagem (0 a 10)').fill('8');
    await page.getByLabel('Complexidade (0 a 10)').fill('9');
    await page.locator('textarea[name=evidencia]').fill('Apresentação dos indicadores.');
    await page.getByRole('checkbox').check();
    await button('Confirmar posição').click();
    await see('Apresentação dos indicadores.');
    await visit('Relatórios');
    await page.getByRole('heading', { name: 'Evolução por ciclo' }).waitFor();
    assert.equal(await page.locator('.rp-point').count(), 6);
    await page.getByLabel('Participante do relatório').selectOption({ label: 'Beatriz Rocha' });
    for (const term of ['8,7', '8.7']) {
      await page.getByLabel('Buscar no relatório').fill(term);
      assert.match(await page.locator('.report-view tbody').innerText(), /Beatriz Rocha/);
    }
    await page.getByLabel('Buscar no relatório').fill('');
    assert.equal(await page.locator('.rp-point.current b').innerText(), '8,7');
    assert.equal(await page.locator('main tbody tr').count(), 1);
    await page.locator('button[aria-description="Mostrar Mérito no gráfico"]').filter({hasText:'Mérito'}).click();
    assert.equal(await page.locator('.rp-point.current b').innerText(), '8,89');
    await page.locator('button[aria-description^="Comparar com 2º semestre de 2024"]').click();
    assert.equal(await page.getByLabel('Ciclo de comparação').inputValue(), '5');
    await page.getByLabel('Período do gráfico').selectOption('3');
    assert.equal(await page.locator('.rp-point').count(), 3);
    const seriesFile = page.waitForEvent('download');
    await button('Exportar histórico').click();
    let timeline = '';
    for await (const chunk of await (await seriesFile).createReadStream()) timeline += chunk.toString('utf8');
    assert.equal(timeline.trim().split(/\r?\n/).length, 4);
    assert.match(timeline, /Beatriz Rocha/);
    assert.doesNotMatch(timeline, /Clara Martins|automatizou o relatório/);
    await page.getByLabel('Participante do relatório').selectOption('');
    await page.getByRole('button', { name: /Metas em atraso/ }).click();
    assert.equal(await page.locator('main tbody tr').count(), 1);
    assert.match(await page.locator('main tbody').innerText(), /Felipe Ramos/);
    await page.locator('button[aria-description="Visualizar Avaliações"]').filter({hasText:'Avaliações'}).click();
    const save = page.waitForEvent('download');
    await button('Baixar CSV de Avaliações').click();
    assert.match((await save).suggestedFilename(), /^cda-avaliacoes-ciclo-2\.csv$/);
    await page.locator('button[aria-description="Visualizar Metas"]').filter({hasText:'Metas'}).click();
    await page.getByLabel('Buscar no relatório').fill('clara');
    assert.equal(await page.locator('main tbody tr').count(), 2);
    const filtered = page.waitForEvent('download');
    await button('Exportar seleção').click();
    const file = await filtered;
    assert.equal(file.suggestedFilename(), 'cda-metas-ciclo-2.csv');
    let csv = '';
    for await (const chunk of await file.createReadStream()) csv += chunk.toString('utf8');
    assert.equal(csv.trim().split(/\r?\n/).length, 3);
    assert.match(csv, /Clara Martins/);
    assert.doesNotMatch(csv, /André Ribeiro/);
    await visit('CDA Copilot');
    await page.getByRole('button', { name: /Interpretar o ciclo/ }).click();
    await button('Enviar').click();
    await page.getByText(/Neste ciclo, 7 de 8/).waitFor();
    await button('Conferir a matriz').click();
    await button('Enviar').click();
    await page.getByText(/6 de 8 posições registradas/).waitFor();
    await visit('Mérito e progressão');
    await page.getByRole('button', { name: /Clara Martins/ }).click();
    assert.match(await page.locator('main article').filter({ hasText: 'Clara Martins' }).innerText(), /8,38/);
    await see('Áreas de afinidade');
    await see('Na mesma área');
    await see('Na mesma equipe');
    await see('No mesmo departamento');
    await button('Editar perfil de carreira').click();
    await page.locator('[name=naEquipe]').fill('Liderança de projeto de aquisição');
    await button('Salvar perfil de carreira').click();
    await see('Liderança de projeto de aquisição');
    await button('RH').click();
    await visit('Evolução da liderança');
    await see('Feedbacks dos colaboradores');
    const quotes = page.locator('.ld-feedback blockquote');
    assert.equal(await quotes.count(), 0);
    await button('Ver feedbacks').click();
    await page.getByLabel('Buscar nos feedbacks').fill('REVISAO SEMANAL');
    await see(upwards);
    assert.equal(await quotes.count(), 1);
    assert.doesNotMatch(await page.locator('.ld-feedback').innerText(), /Clara Martins|apresentação dos resultados/);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('.ld-feedback').isVisible(), false);
    await page.emulateMedia({ media: 'screen' });
    await page.getByLabel('Buscar nos feedbacks').fill('Busca sem nenhum resultado');
    await button('Limpar busca').click();
    await page.getByRole('button', { name: /^Mostrar mais [0-9]+$/ }).click();
    await see(upwards);
    for (const width of [320, 390, 768, 1340]) {
      await page.setViewportSize({ width, height: 900 });
      await layouts();
    }
    await page.getByLabel('Selecionar gestor').selectOption('91');
    await button('Ver feedbacks').waitFor();
    assert.equal(await quotes.count(), 0);
    await button('Ver feedbacks').click();
    await see('Conhecemos as prioridades da equipe.');
    assert.equal(await page.getByText(upwards, { exact: true }).count(), 0);
    await page.getByLabel('Ciclo de referência').selectOption('4');
    await see('Não há comentários compartilhados com o RH neste ciclo.');
    assert.equal(await page.locator('.ld-feedback').count(), 1);
    assert.equal(await quotes.count(), 0);
    assert.equal(await page.getByLabel('Buscar nos feedbacks').count(), 0);
    await page.getByLabel('Selecionar gestor').selectOption('90');
    await button('Ver feedbacks').click();
    await quotes.first().waitFor();
    for (const role of ['Gestor', 'Colaborador', 'Admin']) {
      await button(role).click();
      await page.locator('.ld-report').waitFor({ state: 'detached' });
      assert.equal(await page.getByText(upwards, { exact: true }).count(), 0);
      assert.equal(await page.getByRole('link', { name: 'Evolução da liderança' }).count(), 0);
    }
    await button('RH').click();
    await visit('Pessoas e evolução');
    await page.getByRole('button', { name: /Clara Martins/ }).click();
    await see('Evolução e dificuldades');
    await see(message);
    await page.getByLabel('Buscar mensagem ou pessoa').fill('Texto inexistente no histórico');
    assert.equal(await page.locator('.org-message').count(), 0);
    await button('Limpar filtros de feedback').click();
    await page.getByLabel('Origem do feedback').selectOption('Colaborador');
    await see(upwards);
    await see('Suporte · 4 / 5');
    assert.equal(await page.getByText(message, { exact: true }).count(), 0);
    await page.getByLabel('Indicador de evolução').selectOption('entrega');
    await see('Entregas por ciclo');
    for (const width of [320, 390, 768, 1340]) {
      await page.setViewportSize({ width, height: 900 });
      await layouts();
    }
    await button('Ver pessoas').click();
    await page.getByLabel('Departamento', { exact: true }).selectOption({ label: 'Marketing' });
    await page.getByLabel('Equipe', { exact: true }).selectOption({ label: 'Performance digital' });
    assert.match(await page.locator('main').innerText(), /Beatriz Rocha/);
    assert.doesNotMatch(await page.locator('main').innerText(), /André Ribeiro/);
    await button('Limpar filtros').click();
    await button('Novo colaborador').click();
    for (const [name, value] of Object.entries({
      nome: 'Lia Almeida',
      matricula: 'Z110',
      cargo: 'Analista de testes',
      area: 'Produto',
      equipe: 'Experiência',
      departamento: 'Tecnologia',
    }))
      await page.locator('input[name=' + name + ']').fill(value);
    await page.locator('select[name=gestor]').selectOption('90');
    await button('Cadastrar colaborador').click();
    await see('Lia Almeida');
    await button('Transferir').click();
    await page.locator('input[name=area]').fill('Pesquisa');
    await page.locator('textarea[name=motivo]').fill('Projeto novo de pesquisa.');
    await button('Salvar transferência').click();
    await see('Pesquisa');
    await see('Projeto novo de pesquisa.');
    await button('Inativar').click();
    await page.locator('textarea[name=motivo]').fill('Encerramento de projeto.');
    await page.locator('input[name=confirmar]').check();
    await button('Confirmar inativação').click();
    await button('Reativar').click();
    await page.locator('textarea[name=motivo]').fill('Retorno ao projeto.');
    await button('Reativar cadastro').click();
    await see('Retorno ao projeto.');
    await visit('Sucessão e regras');
    await page.locator('summary').filter({ hasText: 'Explorar a matriz' }).click();
    const cell = page.locator('button[aria-description^="Desempenho Alto, potencial Alto, 2"]');
    await cell.click();
    assert.equal(await page.locator('main article').count(), 2);
    await cell.click();
    await button('Configurar regras').click();
    await page.getByLabel('Trilha a liberar').selectOption('2');
    await see('3 de 8 atendem aos critérios atuais');
    assert.equal(await button('Ativar regra do ciclo').isDisabled(), true);
    await page.getByRole('checkbox').check();
    await button('Ativar regra do ciclo').click();
    await see('Trilha · Desenvolvimento de liderança');
    await page.getByLabel('Filtrar mérito').selectOption('released');
    assert.equal(await page.locator('main article').count(), 3);
    await button('Colaborador').click();
    await visit('Minha evolução');
    await see('Mérito por ciclo');
    await see('Trilha disponível · Desenvolvimento de liderança');
    assert.doesNotMatch(await page.locator('main').innerText(), /potencial|sucessão|André Ribeiro/i);
    await button('Admin').click();
    await button('Encerrar ciclo').click();
    await page.locator('[name=confirmacao]').fill('2º semestre de 2026');
    await button('Confirmar encerramento').click();
    await button('Colaborador').click();
    await visit('Minha evolução');
    await see('Conduzir uma entrega em parceria e apresentar os resultados à equipe.');
    await button('Admin').click();
    await visit('Perfis e permissões');
    await button('Novo perfil').click();
    await page.getByLabel('Nome do perfil').fill('Equipe de RH');
    await button('Salvar perfil').click();
    await see('Equipe de RH');
    await button('Pessoas').click();
    const access = page.locator('article').filter({ hasText: 'Clara Martins' });
    await access.locator('select').selectOption({ label: 'Equipe de RH' });
    await access.getByRole('button', { name: 'Aplicar' }).click();
    await button('Perfis').click();
    const profile = page.locator('article').filter({ hasText: 'Equipe de RH' });
    assert(await profile.getByRole('button', { name: 'Arquivar' }).isDisabled());
    await button('Pessoas').click();
    await access.locator('select').selectOption('');
    await access.getByRole('button', { name: 'Aplicar' }).click();
    await button('Perfis').click();
    await profile.getByRole('button', { name: 'Arquivar' }).click();
    await button('Confirmar arquivamento').click();
    await button('Histórico').click();
    await see('Perfil arquivado · Equipe de RH');
    await visit('Colaboradores');
    const fileInput = page.getByLabel('Arquivo CSV');
    const send = (lines) =>
      fileInput.setInputFiles({
        name: 'exemplo.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from('matricula;nome;cargo\n' + lines),
      });
    await send('A300;Joana Marques;Design\nA300;Alberto Lopes;Operações');
    await button('Confirmar importação').click();
    await page.getByText(/matrícula repetida/).waitFor();
    assert.equal(await page.locator('main article').count(), 9);
    await send('A300;Joana Marques;Design\nA301;Alberto Lopes;Operações');
    await button('Confirmar importação').click();
    await see('2 pessoas cadastradas.');
    assert.equal(await page.locator('main article').count(), 11);
    const newUser = page.locator('article').filter({ hasText: 'Joana Marques' });
    await newUser.getByRole('button', { name: 'Editar' }).click();
    await page.locator('main article [name=cargo]').fill('Pesquisa');
    await button('Salvar cadastro').click();
    await see('A300 · Pesquisa');
    await visit('Ciclos');
    await button('Novo ciclo').click();
    await page.locator('input[name=peso_entrega]').fill('55');
    await see('Total de 115%');
    assert(await button('Criar ciclo').isDisabled());
    await page.locator('input[name=peso_entrega]').fill('40');
    await page.locator('input[name=nome]').fill('Ciclo de integração');
    await page.locator('input[name=data_inicio]').fill('2026-12-13');
    await page.locator('input[name=data_fim]').fill('2027-04-01');
    await page.locator('select[name=incluir]').selectOption('todos');
    await button('Criar ciclo').click();
    await see('11 participantes');
    await layouts();
    await button('Reiniciar demonstração').click();
    await see('6 de 8');
    await button('Colaborador').click();
    await visit('Feedback');
    await see('Mensagens da gestão');
    assert.equal(await page.getByText(message).count(), 0);
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 840 });
      await layouts();
      await button('Abrir menu').click();
      await visit('Metas');
      await see('Metas concluídas');
      await layouts();
      await button('Gestor').click();
      await see('8 participantes');
      await layouts();
      const bars = await page
        .locator('.plot .bar')
        .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
      assert.equal(bars.length, 8);
      assert.ok(bars.every((w) => w > 5));
      await button('Abrir menu').click();
      await visit('Relatórios');
      await page.locator('main tbody tr').first().waitFor();
      await layouts();
      if (width < 760)
        assert.ok(await page.locator('.table-wrap').evaluate((el) => el.scrollWidth <= el.clientWidth));
      await button('Colaborador').click();
    }
    await page.reload();
    await page.getByRole('heading', { name: 'Meu painel' }).waitFor();
    assert.deepEqual(await page.evaluate(() => [sessionStorage.length, localStorage.length]), [0, 0]);
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
    console.log(
      'PASS CDA · access history, merit, succession, training, employee import and edits, profiles, cycle, grades, goals, feedback, PDI, Nine Box, CSV, local suggestions, mobile and isolation',
    );
  } finally {
    await context.close();
  }
}
