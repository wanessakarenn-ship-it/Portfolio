import assert from 'node:assert/strict';

// Reproduz a origem de produção com os arquivos do servidor de teste.
// Nenhuma chamada é enviada ao Google ou ao site de produção.
export async function checkConsent(browser, base) {
  const origin='https://creativedigitallab.com.br';
  const ctx=await browser.newContext({viewport:{width:360,height:760},locale:'pt-BR'});
  let containers=0;
  await ctx.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin===origin){
      const copy=new URL(base);
      copy.pathname=url.pathname;
      const response=await route.fetch({url:copy.href});
      return route.fulfill({response});
    }
    if(url.href==='https://www.googletagmanager.com/gtm.js?id=GTM-5GL9ZX7W') containers++;
    await route.fulfill({status:204});
  });
  const page=await ctx.newPage();
  page.setDefaultTimeout(5000);
  const state=frame=>frame.evaluate(()=>window.dataLayer.filter(a=>a[0]==='consent').map(a=>[
    a[1], ['analytics_storage','ad_storage','ad_user_data','ad_personalization'].map(k=>a[2][k]).join(',')
  ]));
  const none='denied,denied,denied,denied';
  const analytics='granted,denied,denied,denied';
  const start=['default',none];
  try {
    await page.goto(origin+'/');
    assert.deepEqual(await state(page),[start]);
    assert.equal(containers,1);
    // Simular a primeira visita, sem dispensar o aviso nem gravar escolhas.
    for (const [width,height] of [[320,568],[360,740],[390,844],[768,1024],[1024,768],[1366,768],[1440,900],[1920,1080]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => {
        const banner = document.querySelector('#cdl-consent').shadowRoot.querySelector('aside');
        const box = banner.getBoundingClientRect();
        const menu = document.querySelector('#mobile-menu');
        const buttons = document.querySelectorAll('.wk-reference-actions a');
        return box.height > 0 && buttons.length === 2 && Array.from(buttons).every(el => {
          const r = el.getBoundingClientRect();
          return r.height >= 48 && r.bottom < box.top;
        }) && menu.hidden;
      }, null, {timeout:2500}).catch(() => assert.fail('Ações da capa cobertas em ' + width + '×' + height));
      await page.locator('#menu-toggle').click();
      await page.waitForFunction(() => {
        const banner = document.querySelector('#cdl-consent').shadowRoot.querySelector('aside');
        return document.querySelector('#mobile-menu').getBoundingClientRect().bottom < banner.getBoundingClientRect().top;
      }, null, {timeout:2500}).catch(() => assert.fail('Menu encoberto em ' + width + '×' + height));
      await page.keyboard.press('Escape');
    }
    console.log('PASS first-visit home actions and menu above privacy choices at eight viewport sizes');
    await page.setViewportSize({width:360,height:760});

    await page.locator('#cdl-consent aside [data-open]').click();
    const dialog=page.locator('#cdl-consent dialog');
    assert.equal(await dialog.locator('input:checked').count(),0);
    await dialog.locator('input[name=analytics_storage]').check();
    await dialog.locator('.save').click();
    assert.deepEqual(await state(page),[start,['update',analytics]]);
    await page.goto(origin+'/contato/');
    assert.equal(containers,2);
    assert.deepEqual(await state(page),[start,['update',analytics]]);
    assert.equal(await page.locator('#cdl-consent aside').isVisible(),false);
    await page.locator('footer [data-cdl-cookies]').click();
    await dialog.locator('button[data-value="1111"]').click();
    assert.deepEqual((await state(page)).at(-1),['update','granted,granted,granted,granted']);
    await ctx.addCookies([{name:'_ga',value:'local',url:origin}]);
    await page.locator('footer [data-cdl-cookies]').click();
    await dialog.locator('button[data-value="0000"]').click();
    assert.deepEqual((await state(page)).at(-1),['update',none]);
    assert.ok(!(await ctx.cookies()).some(c=>c.name==='_ga'));
    assert.equal(containers,2);
    await page.goto(origin+'/privacidade/');
    assert.deepEqual(await state(page),[start,['update',none]]);
    await page.evaluate(()=>localStorage.setItem('cdl.consent.v1',JSON.stringify({bits:'1111',at:1})));
    await page.reload();
    assert.deepEqual(await state(page),[start]);
    assert.ok(await page.locator('#cdl-consent aside').isVisible());
    await page.evaluate(()=>localStorage.clear());
    await checkFocus(page, origin);
    await checkInteractions(page, origin);
    console.log('PASS consent defaults, granular selection, persistence, revocation and expiration');
  } finally {
    // As capas do blog carregam sob demanda. Termine os interceptadores antes
    // de destruir o contexto de rede compartilhado por route.fetch().
    await page.close();
    await ctx.unrouteAll({behavior:'wait'});
    await ctx.close();
  }
}

// O banner deve continuar opcional, sem cobrir links durante a leitura.
async function checkFocus(page, origin) {
  let stops = 0;
  for (const [width,height] of [[320,568],[390,844],[1440,950]]) {
    await page.setViewportSize({width,height});
    for (const path of ['/','/contato/','/blog/','/projetos/','/servicos/']) {
      await page.goto(origin + path);
      await page.locator('#cdl-consent aside').waitFor();
      const seen = [];
      for (let step=0; step<160; step++) {
        await page.keyboard.press('Tab');
        const item = await page.evaluate(() => {
          const el = document.activeElement;
          const host = document.querySelector('#cdl-consent');
          if (el === document.body) return {end:true};
          if (el === host) return {control:host.shadowRoot.activeElement?.textContent};
          const b = host.shadowRoot.querySelector('aside').getBoundingClientRect();
          const r = el.getBoundingClientRect();
          return {skip:el.classList.contains('skip-link'),
            covered:r.top < b.bottom && r.bottom > b.top && r.left < b.right && r.right > b.left,
            label:el.innerText?.slice(0,45)};
        });
        if (item.end || (item.skip && step>0)) break;
        if (step === 0) assert.ok(item.skip);
        if (item.control) seen.push(item.control);
        else {
          assert.ok(!item.covered, width + path + ' — ' + item.label);
          stops++;
        }
        if (step===4) assert.deepEqual(seen,['Política de privacidade','Recusar todos','Aceitar todos','Personalizar']);
        assert.ok(step<159, 'Tab não concluiu a página ' + path);
      }
      assert.equal(seen.length,4);
      assert.equal(await page.evaluate(()=>localStorage.getItem('cdl.consent.v1')),null);
    }
  }
  assert.ok(stops>600);
  console.log('PASS visible keyboard focus across 15 paths, '+stops+' stops outside cookie controls');
}

// Intercepte no último ponto da propagação para não abrir um endereço ou aplicativo.
async function checkInteractions(page, origin) {
  const events = () => page.evaluate(() => window.dataLayer.filter(a=>a[0]==='event').map(a=>[a[1],a[2]]));
  const simulateLink = selector => page.evaluate(selector=>{
    window.addEventListener('click',e=>e.preventDefault(),{once:true});
    document.querySelector(selector).click();
  },selector);
  const allow = async () => {
    await page.locator('#cdl-consent aside [data-open]').click();
    await page.locator('#cdl-consent input[name=analytics_storage]').check();
    await page.locator('#cdl-consent .save').click();
    await page.locator('#cdl-consent dialog').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>document.body.style.paddingBottom),'');
  };
  await page.goto(origin+'/contato/?origem=privada#teste');
  await simulateLink('#studio-email');
  assert.deepEqual(await events(),[]);
  await allow();
  await simulateLink('#studio-email');
  await simulateLink('a.contact-link[href^="https://wa.me/"]');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{}}}));
  await page.locator('.copy-email').click();
  const location = origin + '/contato/';
  assert.deepEqual(await events(),[
    ['contact_intent',{page_location:location,channel:'email'}],
    ['contact_intent',{page_location:location,channel:'whatsapp'}],
    ['copy_email',{page_location:location}]
  ]);
  await page.evaluate(()=>{
    navigator.clipboard.writeText=async()=>{throw new Error('clipboard unavailable')};
    document.execCommand=()=>false;
  });
  await page.locator('.copy-email').click();
  await page.locator('footer [data-cdl-cookies]').click();
  await page.locator('#cdl-consent dialog [data-value="0000"]').click();
  await simulateLink('#studio-email');
  assert.equal((await events()).length,3);
  await page.evaluate(()=>localStorage.clear());
  await page.goto(origin+'/servicos/');
  await allow();
  await simulateLink('#web a[href^="https://wa.me/"]');
  assert.deepEqual(await events(),[['contact_intent',{page_location:origin+'/servicos/',channel:'whatsapp',service:'web'}]]);
  await page.goto(origin+'/blog/');
  const button = page.locator('[data-save]').first();
  const slug = await button.getAttribute('data-save');
  await button.click();
  assert.match(await button.getAttribute('aria-label'),/^Salvo/);
  await button.click();
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('blocked')}});
  await button.click();
  assert.deepEqual(await events(),[['save_article',{page_location:origin+'/blog/',article_id:slug}]]);
  await page.waitForLoadState('networkidle',{timeout:15000});
  console.log('PASS consent-only contact intent, successful copy and persisted save, no duplicates or personal fields');
}
