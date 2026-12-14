import assert from 'node:assert/strict';

export async function checkLeadDemo(browser, base, ignoreHTTPSErrors) {
  const url = new URL('/lead-intelligence/', base);
  for (const width of [320,390,768,1024,1360]) {
    const page = await browser.newPage({viewport:{width,height:850},ignoreHTTPSErrors,serviceWorkers:'block'});
    const failures = [];
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>failures.push(e.message));
    page.on('request',r=>{
      const request = new URL(r.url());
      if(request.protocol==='blob:') return;
      if(request.origin!==url.origin || r.method()!=='GET' || !['document','script','stylesheet','font'].includes(r.resourceType()))
        failures.push('unexpected request '+request.pathname);
    });
    const click = act=>page.locator('[data-act="'+act+'"]:visible').first().click();
    const checkLayout = async step=>{
      const spill = await page.evaluate(()=>document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(spill<=1, step+' at '+width+' overflows by '+spill);
    };
    const nav=async act=>{
      if(width<=960)await click('openNav');
      await page.locator('#side [data-act="'+act+'"]').click();
    };
    const counts=async()=>page.locator('.stat strong').allTextContents();
    const pending=()=>page.locator('#menu b').textContent();
    try {
      await page.goto(url.href);
      await page.locator('.stat').first().waitFor();
      await page.evaluate(()=>document.fonts.ready);
      assert.deepEqual(await counts(),['12','6','4','5']);
      assert.equal(await page.locator('input[type=password]').count(),0);
      assert.equal(await page.locator('#signin').getAttribute('href'),'/lead-intelligence/entrar/');
      await checkLayout('dashboard');
      await page.getByRole('button',{name:'Importar leads',exact:true}).click();
      await checkLayout('upload');
      await click('sample');
      await page.locator('.preview').waitFor();
      assert.deepEqual(await page.locator('.counts .pill').allTextContents(),['4 para importar','1 duplicada','1 com erro']);
      assert.equal(await page.locator('tbody tr').count(),6);
      await checkLayout('preview');
      await click('confirm');
      assert.equal(await pending(),'9');
      assert.equal(await page.locator('.leadrow').count(),9);
      assert.equal(await page.locator('.leadrow').filter({hasText:'Hugo Luz'}).count(),0);
      await checkLayout('audit queue');
      await page.locator('.leadrow').filter({hasText:'Luana Flores'}).click();
      await click('run');
      assert.equal(await page.locator('mark').textContent(),'preço alto');
      await checkLayout('decision');
      await page.getByLabel('Confirmado',{exact:true}).check();
      await page.locator('#notes').fill('Conferi o motivo no trecho destacado.');
      await page.locator('#review button').click();
      assert.equal(await pending(),'8');
      assert.match(await page.locator('.decision').innerText(),/Conferi o motivo/);
      await checkLayout('reviewed');
      await click('list');
      await page.locator('#q').fill('luana');
      assert.equal(await page.locator('.leadrow').count(),1);
      await click('detail');
      await click('redo');
      assert.equal(await pending(),'9');
      await page.locator('.history').last().click();
      assert.match(await page.locator('.decision').innerText(),/Conferi o motivo/);
      assert.equal(await page.locator('#review').count(),0);
      await click('latest');
      await page.getByLabel('Divergente',{exact:true}).check();
      await page.locator('#review button').click();
      assert.equal(await pending(),'8');
      assert.equal(await page.locator('.history').count(),2);
      await nav('overview');
      assert.deepEqual(await counts(),['16','8','5','7']);
      await nav('imports');
      await click('sample');
      await page.locator('.preview').waitFor();
      assert.equal(await page.locator('[data-act=confirm]').count(),0);
      await click('cancel');
      const csv='Nome,E-mail,Status,Motivo de perda\r\n"Teste, CSV",csv@example.invalid,Perdido,Sem retorno\n';
      await page.locator('#file').setInputFiles({name:'teste.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
      await click('confirm');
      await page.locator('.leadrow').filter({hasText:'Teste, CSV'}).click();
      await click('run');
      assert.equal(await page.locator('.decisionblock .pill').textContent(),'Não auditável');
      await nav('reset');
      await click('restore');
      assert.deepEqual(await counts(),['12','6','4','5']);
      await click('next');
      await click('run');
      await page.getByLabel('Inconclusivo',{exact:true}).check();
      await page.locator('#review button').click();
      assert.equal(await pending(),'5');
      await page.reload();
      await page.locator('.stat').first().waitFor();
      assert.deepEqual(await counts(),['12','6','4','5']);
      assert.deepEqual(failures,[]);
    } finally {
      await page.close();
    }
  }
  console.log('PASS Lead Intelligence demo, 5 viewports, import, review, retry, history, reset and no API requests');
}
