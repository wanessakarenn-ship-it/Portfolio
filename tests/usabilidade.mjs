import assert from 'node:assert/strict';

export async function checkUsability(browser, base, ignoreHTTPSErrors = false) {
  const page = await browser.newPage({
    viewport: {width: 320, height: 568}, reducedMotion: 'reduce', ignoreHTTPSErrors
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(6000);
  const go = path => page.goto(new URL(path, base).href);
  const one = selector => page.locator(selector).first();
  const click = selector => one(selector).click();
  const width = w => page.setViewportSize({width: w, height: w === 320 ? 568 : 850});
  const focus = selector => page.locator(selector + ':focus').waitFor();
  try {
    for (const [project, target] of [['lead-intelligence','lead-card-title'],['studio-visual','studio-card-title']]) {
      await go('demos/' + project + '/index.html');
      await page.keyboard.press('Tab');
      await focus('.skip');
      await page.keyboard.press('Enter');
      await focus('#conteudo');
      await click('.back-to-work');
      await page.waitForURL('**/projetos/#' + target);
      await one('#' + target).waitFor();
    }
    const fallback = await browser.newPage({javaScriptEnabled:false, ignoreHTTPSErrors});
    try {
      await fallback.goto(new URL('projetos/',base).href);
      for (const route of ['lead-intelligence','studio-visual','cda']) {
        assert.ok(await fallback.locator('a[href="/' + route + '/"]').first().isVisible());
      }
    } finally { await fallback.close(); }
    console.log('PASS case skip links, project anchors and no-script project links');

    await go('blog/');
    await click('[data-filter="Código"]');
    await page.fill('input[type="search"]', 'bdd');
    for (const via of ['history', 'link', 'sections']) {
      await click('[data-entry]:visible a.ed-btn');
      await click('[data-size]');
      assert.equal(await one('[data-size]').getAttribute('aria-label'), 'Restaurar tamanho do texto');
      if (via === 'sections') {
        await click('.ed-sidebar a[href="#inicio-do-texto"]');
        await click('.ed-sidebar a[href="#pratica"]');
        await page.waitForURL('**/blog/bdd-e-tdd-na-pratica/#pratica');
      }
      if (via === 'history') await page.goBack();
      else await click('.post-lead .back');
      await page.waitForURL('**/blog/');
      await one('[data-entry]:visible').waitFor();
      assert.equal(await one('[data-filter][aria-pressed=true]').getAttribute('data-filter'), 'Código');
      assert.equal(await one('input[type="search"]').inputValue(), 'bdd');
      assert.equal(await page.locator('[data-entry]:visible').count(), 1);
    }
    await click('[data-reset-search]');
    await focus('input[type="search"]');
    assert.equal(await page.locator('[data-entry]:visible').count(), 17);

    for (const [path, start, tab] of [['servicos', 'automacoes', 'ia'], ['competencias','software','design']]) {
      await width(390);
      await go(path + '/?ref=teste#' + start);
      await click('#dados summary');
      await page.waitForFunction(() => location.hash === '#dados');
      await width(1280);
      await click('#tab-' + tab);
      assert.equal(new URL(page.url()).hash, '#' + tab);
      assert.equal(new URL(page.url()).search, '?ref=teste');
      await page.reload();
      await page.locator('#' + tab + '[role=tabpanel]').waitFor();
      await one('#tab-' + tab).press('Home');
      const selected = await one('[role=tab][aria-selected=true]').getAttribute('aria-controls');
      assert.equal(new URL(page.url()).hash, '#' + selected);
    }

    await width(320);
    await go('demos/studio-visual/index.html');
    for (const id of ['hero','espaco','palestrantes','quando','formulario']) {
      await click('[data-section=' + id + ']');
      await page.fill('#buttontext', 'Ver detalhes ' + id);
      await click('#show-preview');
      await focus('[data-preview=' + id + ']');
      assert.ok((await one('#' + id + '-button').innerText()).includes('Ver detalhes ' + id));
      await click('.selected .resume-edit');
      await focus('#title');
    }
    await page.fill('#buttontext', '');
    assert.equal(await one('#formulario-button').isVisible(), false);
    await click('#undo');
    assert.equal(await one('#formulario-button').isVisible(), true);
    await click('#redo');
    assert.equal(await one('#formulario-button').isVisible(), false);
    await click('#visible');
    assert.equal(await one('#show-preview').isDisabled(), true);
    await click('#undo');
    await page.selectOption('#template','horizon_one');
    await page.fill('#accent','#030303');
    assert.equal(await one('#template').inputValue(), 'custom');
    assert.equal(await one('#hero-button').evaluate(el => getComputedStyle(el).color), 'rgb(255, 255, 255)');
    await page.fill('#title','A'.repeat(125));
    assert.equal(await one('.date-number').evaluate(el => el.offsetHeight < 70), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);

    await go('demos/lead-intelligence/index.html');
    await click('#tab-karen');
    for (let n = 0; n < 12 && await one('#advance').isEnabled(); n++) await click('#advance');
    assert.equal(await one('#advance').isDisabled(), true);
    await click('#restart');
    assert.equal(await one('#advance').isEnabled(), true);

    await go('studio-visual/');
    const login = one('button.mos-request');
    await login.press('Enter');
    await page.locator('dialog.mos-request-box').waitFor();
    await page.keyboard.press('Escape');
    await focus('button.mos-request');
    await page.getByRole('link',{name:'Novo artigo'}).click();
    const menu = one('.mos-nav-toggle');
    await menu.waitFor();
    assert.ok(await one('.shell > aside').evaluate(el => el.offsetHeight < 215));
    await menu.click();
    await page.keyboard.press('Escape');
    await focus('.mos-nav-toggle');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    await menu.click();
    await page.getByRole('button',{name:'Calendário editorial',exact:true}).first().click();
    await focus('main h2');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert.deepEqual(errors, []);
    console.log('PASS blog, service and skill links, studio previews, lead timeline, editor navigation and focus');
  } finally {
    await page.close();
  }
}
