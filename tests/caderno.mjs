import assert from 'node:assert/strict';

// Do índice aos exercícios, sem usar dados de produção.
export async function checkNotebook(page, base) {
  await page.goto(new URL('/blog/',base).href);
  const deck=page.locator('[data-entry]');
  assert.equal(await deck.count(),17);
  await page.locator('[data-filter="Código"]').click();
  assert.deepEqual(await page.locator('[data-entry]:visible').evaluateAll(rows=>rows.map(el=>el.dataset.entry)),['bdd-e-tdd-na-pratica','tdd-na-pratica']);
  await page.locator('[data-filter="Todos"]').click();
  const stories=await deck.evaluateAll(items => items.map(item=>({
    href:item.querySelector('.story').getAttribute('href'),
    lab:item.querySelector('a[href$="#pratica"]').getAttribute('href')
  })));
  const article=page.locator('[data-caderno]');
  const output=article.locator('.ed-answer');
  const answer=async phrase=>assert.ok((await output.innerText()).includes(phrase),page.url()+' • '+phrase+' • '+await output.innerText());
  const choose=(i,index)=>article.locator('select').nth(i).selectOption({index});
  const fill=(i,n)=>article.locator('input').nth(i).fill(String(n));
  const seen=new Set();
  for (const story of stories) {
    assert.equal(story.lab,story.href+'#pratica');
    await page.goto(new URL(story.lab,base).href,{waitUntil:'load'});
    if (story.href==='/blog/bdd-e-tdd-na-pratica/') {
      const lab=page.locator('[data-bdd]');
      assert.ok(await lab.isVisible());
      assert.equal(await page.locator('[data-address]').inputValue(),'https://creativedigitallab.com.br'+story.href);
      const expected=['15h','09h','15h','Sem lembrete'];
      const checks={
        chegada:['10h','09h','15h','15h'],
        hora:['15h','15h','15h','15h'],
        revisao:expected
      };
      for (const [rule,results] of Object.entries(checks)) {
        await lab.locator('[data-rule]').selectOption(rule);
        for (let i=0;i<4;i++) {
          await lab.locator('[data-event]').selectOption({index:i});
          assert.equal(await lab.locator('[data-expected]').innerText(),expected[i]);
          assert.equal(await lab.locator('[data-result]').innerText(),results[i]);
          assert.equal(await lab.locator('[data-verdict]').innerText(),expected[i]===results[i]?'Passou.':'Falhou.');
          assert.ok((await lab.locator('[data-score]').innerText()).includes((rule==='revisao'?4:2)+' de 4'));
        }
      }
      await lab.locator('[data-reset]').click();
      assert.equal(await lab.locator('[data-event]').inputValue(),'atraso');
      assert.equal(await lab.locator('[data-rule]').inputValue(),'chegada');
      assert.equal(await page.locator('a[download]').getAttribute('href'),'/assets/retornos-crm.zip');
      continue;
    }
    if (story.href==='/blog/tdd-na-pratica/') {
      const lab=page.locator('[data-tdd]');
      assert.ok(await lab.isVisible());
      assert.equal(await page.locator('[data-address]').inputValue(),'https://creativedigitallab.com.br'+story.href);
      for (const [rule,errors] of [['envio',[2,4]],['email',[3,4]],['id',[]]]) {
        await lab.locator('select').selectOption(rule);
        assert.equal(await lab.locator('[data-cases] li').count(),5);
        assert.deepEqual(await lab.locator('li').evaluateAll(rows=>rows.flatMap((item,i)=>item.querySelector('[data-error]')?[i]:[])),errors);
        assert.equal(await lab.locator('strong').innerText(),(5-errors.length)+' de 5 testes passaram');
      }
      await lab.locator('[data-reset]').click();
      assert.equal(await lab.locator('select').inputValue(),'envio');
      assert.equal(await page.locator('a[download]').getAttribute('href'),'/assets/pedidos.test.mjs');
      continue;
    }
    if (!await article.count()) continue;
    const id=await article.getAttribute('data-lab');
    assert.ok(await article.isVisible(),id);
    assert.equal(await page.locator('[data-address]').inputValue(),'https://creativedigitallab.com.br'+story.href);
    const initial=await output.innerText();
    assert.ok(initial.trim());
    switch(id) {
      case 'perdas':
        await answer('Revisar a captação');
        await choose(0,1); await answer('Rever o prazo');
        await choose(0,2); await answer('Registrar a próxima ação');
        await choose(0,3); await answer('Reunir evidências');
        await choose(2,2); await answer('Verificar a distribuição');
        for (let i=1;i<=4;i++) await choose(i,1);
        await answer('Conferir a classificação final');
        break;
      case 'distribuicao':
        await answer('Equipe Centro');
        await choose(2,1); await answer('Cobertura');
        await choose(0,2); await answer('Coordenação');
        await choose(1,1); await answer('próximo expediente');
        break;
      case 'promessa':
        await answer('Revisar o anúncio e o botão');
        await choose(2,0); await answer('acompanha a entrega');
        await choose(2,1); await choose(0,1); await choose(1,1); await answer('prazo de retorno');
        break;
      case 'custos':
        for(const amount of ['20,00','40,00','200,00','120,00']) await answer(amount);
        // R$ 0,30 / 3 e R$ 0,10 / 1 devem empatar, mesmo com divisão inexata em ponto flutuante.
        await fill(0,'0.30'); await fill(2,3); await fill(3,'0.10'); await fill(5,1);
        await answer('Mesmo custo por oportunidade');
        await fill(0,'0.29'); await answer('Menor custo por oportunidade na campanha A');
        await fill(0,'0.31'); await answer('Menor custo por oportunidade na campanha B');
        await fill(2,0); await answer('Comparação parcial'); await answer('sem base para calcular');
        await fill(5,35); await answer('Confira as oportunidades');
        await fill(5,''); assert.ok(await article.locator('[data-copy]').isDisabled());
        await fill(5,'2.5'); await answer('Revise os valores');
        break;
      case 'duplicata':
        await answer('Reenvio técnico');
        await choose(0,1); await answer('Novo pedido');
        await choose(0,2); await answer('referência');
        await choose(0,3); await answer('divergência');
        break;
      case 'campos':
        await answer('A equipe consegue');
        await choose(2,2); await answer('como responder');
        break;
      case 'contagem':
        await answer('Saldo zero');
        await fill(3,1); await answer('1 pedido pendente');
        await fill(3,3); await answer('Excesso no CRM');
        await fill(1,13); await answer('Confira as repetições');
        break;
      case 'retorno':
        await answer('Marina liga');
        await choose(0,1); await answer('Pendência de confirmação');
        await choose(0,2); await answer('Encerrar sem novo contato');
        assert.ok(!(await output.innerText()).includes('Marina liga'));
        break;
      case 'campanha': {
        const boxes=article.locator('input[type=checkbox]');
        for (const item of await boxes.all()) await item.check();
        await answer('Todas as etapas conferidas');
        await boxes.nth(4).uncheck(); await answer('mensagem recebida');
        await boxes.nth(4).check(); await boxes.nth(1).uncheck(); await answer('O botão');
        break;
      }
      case 'evidencias':
        await choose(0,1); await choose(1,2); await choose(2,3);
        assert.equal((await output.innerText()).match(/Correto/g)?.length,3);
        await choose(2,4); await answer('decisão explícita');
        break;
      case 'tempo':
        await answer('420 min'); await answer('7 h'); await answer('2 meses');
        await fill(4,480); await answer('não há prazo');
        await fill(4,510); await answer('mais 30 min');
        await fill(0,-1); await answer('Revise os valores');
        break;
      case 'feedback':
        await answer('Líder do turno');
        await choose(0,2); await answer('Falta definir responsável');
        break;
      default: assert.fail(id);
    }
    assert.doesNotMatch(await output.innerText(),/NaN|Infinity|undefined/);
    await article.locator('[data-reset]').click();
    assert.equal(await output.innerText(),initial);
    assert.ok(await article.locator('[data-copy]').isEnabled());
    seen.add(id);
  }
  assert.equal(seen.size,12);
}
