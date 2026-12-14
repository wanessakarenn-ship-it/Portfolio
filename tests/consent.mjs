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
    console.log('PASS consent defaults, granular selection, persistence, revocation and expiration');
  } finally {
    await ctx.close();
  }
}
