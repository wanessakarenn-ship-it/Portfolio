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
      (!url.pathname.startsWith('/cda/') && url.pathname !== '/assets/fonts/inter.woff2')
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
    await page.getByRole('searchbox').fill('andre');
    await see('André Ribeiro');
    assert.equal(await page.getByText('Clara Martins', { exact: true }).count(), 0);
    await page.getByRole('searchbox').fill('');
    await page.getByLabel('Ciclo de avaliação').selectOption('1');
    await see('Encerrado');
    await page.getByLabel('Ciclo de avaliação').selectOption('2');
    await see('Em andamento');
    await page.getByRole('link', { name: 'Clara Martins', exact: true }).click();
    await page.getByLabel('Progresso (%)', { exact: true }).first().fill('92');
    await button('Salvar medição').first().click();
    await see('92%');
    await page.getByRole('link', { name: 'Avaliar e enviar feedback' }).click();
    await page.locator('input[name=entrega]').fill('9');
    await page.locator('input[name=comportamento]').fill('8');
    await button('Enviar avaliação do colaborador').click();
    await see('Avaliação registrada');
    const message = 'Demonstração local de feedback sobre a apresentação dos resultados.';
    await page.locator('textarea[name=texto]').fill(message);
    await button('Publicar feedback').click();
    await see('Publicações · 2');
    await button('Colaborador').click();
    await visit('Feedback');
    await see(message);
    await visit('Avaliação');
    await see('Avaliação do gestor');
    await page.locator('input[name=entrega]').fill('8');
    await page.locator('input[name=comportamento]').fill('8');
    await button('Enviar autoavaliação').click();
    await see('Autoavaliação enviada');
    await visit('Carreira e PDI');
    await page.getByRole('link', { name: 'Abrir PDI' }).first().click();
    await page.locator('textarea[name=texto]').first().fill('Síntese apresentada à equipe.');
    await button('Enviar evidência').first().click();
    await see('Aguardando análise');
    await button('Gestor').click();
    await visit('Carreira e PDI');
    await page.getByRole('link', { name: 'Abrir PDI' }).first().click();
    const card = page.locator('article').filter({ hasText: 'Aguardando análise' }).first();
    await card.locator('textarea').fill('Entrega validada.');
    await button('Aprovar conclusão').click();
    await see('67%');
    await visit('Matriz Nine Box');
    await button('Lista').click();
    await page.getByRole('link', { name: 'Clara Martins', exact: true }).first().click();
    await page.getByLabel('Aprendizagem (0 a 10)').fill('8');
    await page.getByLabel('Complexidade (0 a 10)').fill('9');
    await page.locator('textarea[name=evidencia]').fill('Apresentação dos indicadores.');
    await page.getByRole('checkbox').check();
    await button('Confirmar posição').click();
    await see('Apresentação dos indicadores.');
    await visit('Relatórios');
    const save = page.waitForEvent('download');
    await button('Baixar CSV de Avaliações').click();
    assert.match((await save).suggestedFilename(), /^cda-avaliacoes-ciclo-2\.csv$/);
    await visit('CDA Copilot');
    await page.getByRole('button', { name: /Interpretar o ciclo/ }).click();
    await button('Enviar').click();
    await page.getByText(/Neste ciclo, 7 de 8/).waitFor();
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
      await button('Colaborador').click();
    }
    await page.reload();
    await page.getByRole('heading', { name: 'Meu painel' }).waitFor();
    assert.deepEqual(await page.evaluate(() => [sessionStorage.length, localStorage.length]), [0, 0]);
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
    console.log(
      'PASS CDA · profiles, cycle, grades, goals, feedback, PDI, Nine Box, CSV, local suggestions, mobile and isolation',
    );
  } finally {
    await context.close();
  }
}
