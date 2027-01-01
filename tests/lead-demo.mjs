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
      if(request.origin===url.origin && r.method()==='GET' && r.resourceType()==='image'
        && ['/assets/wk-editorial.svg','/assets/obsidian-hero-luz.webp'].includes(request.pathname)) return;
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
      assert.equal(await page.getByRole('link',{name:'Teste grátis por 15 dias'}).getAttribute('href'),'/lead-intelligence/teste/');
      assert.ok(await page.evaluate(()=>[...document.fonts].every(f=>f.status==='loaded')));
      assert.equal(await page.locator('#signin').innerText(),'Acesso da equipe');
      if (width<=960) await click('openNav');
      const contact=page.getByRole('link',{name:'Falar com a equipe',exact:true});
      await contact.waitFor({state:'visible'});
      assert.equal(await contact.getAttribute('href'),'/contato/');
      if (width<=960) await click('closeNav');
      await checkLayout('dashboard');
      const measures = await page.locator('.stat').evaluateAll(cards => cards.map(card => {
        const box = selector => card.querySelector(selector).getBoundingClientRect();
        const icon = box('.bubble'), value = box('strong'), hint = box('small');
        return {y:Math.round(value.y), collision:icon.bottom>hint.top || icon.left<value.right};
      }));
      assert.equal(measures[0].y,measures[1].y);
      assert.equal(measures[2].y,measures[3].y);
      assert.ok(measures.every(m=>!m.collision));
      for (const dismiss of ['Escape','Cancelar']) {
        await nav('reset');
        if (dismiss==='Escape') await page.keyboard.press('Escape');
        else await click('stay');
        await page.locator('#reset:focus').waitFor();
        if (width<=960) {
          await page.keyboard.press('Escape');
          await page.locator('#openNav:focus').waitFor();
        }
      }
      const wa = act=>page.locator('[data-wa="'+act+'"]:visible').first().click();
      await nav("chats");
      await page.locator('.wa-log').waitFor();
      await checkLayout("conversas");
      await page.getByLabel("Buscar conversas").fill("busca-vazia-404");
      await nav('overview');
      await nav('chats');
      assert.equal(await page.locator(".wa-thread").count(),0);
      await page.getByLabel("Buscar conversas").fill("");
      await wa('pick');
      assert.equal(await page.locator('.wa-list [aria-pressed=true]:focus').count(),1);
      const thread=page.locator('.wa-log');
      const saved=await thread.innerText();
      await wa("source-2");
      assert.equal(await page.locator("#msg-2:focus").count(),1);
      await wa("device");
      assert.equal(await page.locator(".wa-log:focus").count(),1);
      assert.equal(await thread.innerText(),saved);
      await page.getByLabel("Filtrar WhatsApp").selectOption("1");
      assert.match(await thread.innerText(),/Outra empresa/);
      await page.getByLabel("Buscar conversas").fill("VITORIA");
      assert.match(await thread.innerText(),/não me mande/);
      assert.equal(await page.locator('[data-wa="ask"]').count(),0);
      await page.getByLabel("Buscar conversas").fill("");
      await page.getByLabel("Filtrar WhatsApp").selectOption("0");
      await wa("ask");
      await wa("send");
      await wa("answer-4");
      assert.equal(await page.locator(".wa-log:focus").count(),1);
      assert.match(await thread.innerText(),/assistente virtual/);
      assert.match(await thread.innerText(),/Não quero mais/);
      assert.equal(await page.locator('[data-wa="ask"]').count(),0);
      await wa("lines");
      await wa("line-1");
      await page.locator('#wa-add [name="label"]').fill("Exemplo Sul");
      await page.locator('#wa-add [name="seller"]').fill("Rita");
      await page.locator('#wa-add button').click();
      assert.match(await thread.innerText(),/Rita/);
      await checkLayout("nova linha");
      await nav('overview');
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
      const draftNote='Conferir outro trecho <antes> & depois.';
      await page.getByLabel('Divergente',{exact:true}).check();
      await page.locator('#notes').fill(draftNote);
      assert.ok(await page.locator('#review-draft').isVisible());
      await page.locator('.history').last().click();
      assert.match(await page.locator('.decision').innerText(),/Conferi o motivo/);
      assert.equal(await page.locator('#review').count(),0);
      await click('latest');
      assert.equal(await page.locator('.decisionblock h2:focus').count(),1);
      assert.ok(await page.getByLabel('Divergente',{exact:true}).isChecked());
      assert.equal(await page.locator('#notes').inputValue(),draftNote);
      await click('list');
      await page.locator('.leadrow').filter({hasText:'Ricardo Sá'}).click();
      await click('run');
      assert.equal(await page.locator('#notes').inputValue(),'');
      assert.equal(await page.locator('#review :checked').count(),0);
      await click('list');
      await page.locator('.leadrow').filter({hasText:'Luana Flores'}).click();
      assert.ok(await page.getByLabel('Divergente',{exact:true}).isChecked());
      assert.equal(await page.locator('#notes').inputValue(),draftNote);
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
      const cases=[
        ['Negação','Preço alto','Não foi o preço alto. Precisamos de outro prazo.',true],
        ['Outra ordem','Preço alto','O preço alto não é o problema.',true],
        ['Parte de palavra','Prazo','Os prazos foram aceitos.',false]
      ];
      const input=['Nome;Status;Motivo;Mensagem fictícia',...cases.map(([name,reason,msg])=>[name,'Perdido',reason,msg].join(';'))].join('\n');
      await nav('imports');
      await page.locator('#file').setInputFiles({name:'motivos.csv',mimeType:'text/csv',buffer:Buffer.from(input)});
      await click('confirm');
      for (const [name,,,highlight] of cases) {
        await page.locator('.leadrow').filter({hasText:name}).click();
        await click('run');
        assert.equal(await page.locator('.decisionblock .pill').textContent(),'Inconclusivo');
        assert.equal(await page.locator('blockquote mark').count(),Number(highlight));
        await click('list');
      }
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
