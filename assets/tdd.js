// O leitor pode trocar a regra mantendo as mesmas entradas e expectativas.
(() => {
  const root = document.querySelector('[data-tdd]')
  if (!root) return
  const matriz = { id: 'P41', email: 'ana@example.org' }
  const filial = { ...matriz, id: 'P42' }
  const casos = [
    ['Lista vazia', [], 0],
    ['Só a matriz · P41', [matriz], 1],
    ['Reenvio · P41, P41', [matriz, { ...matriz }], 1],
    ['Matriz e filial · P41, P42', [matriz, filial], 2],
    ['Reenvio tardio · P41, P42, P41', [matriz, filial, { ...matriz }], 2]
  ]
  const regras = {
    envio: pedidos => pedidos.length,
    email: pedidos => new Set(pedidos.map(pedido => pedido.email)).size,
    id: pedidos => new Set(pedidos.map(pedido => pedido.id)).size
  }
  const dicas = {
    envio: 'O sistema contou cada tentativa de entrega. Veja o que acontece ao usar o e-mail da compradora.',
    email: 'A matriz e a filial usam o mesmo e-mail. A contagem perdeu o segundo pedido. Tente separar os pedidos pelo ID.',
    id: 'Cada pedido aparece uma vez, mesmo quando o reenvio de P41 chega depois de P42. E se duas origens diferentes usarem o ID P41?'
  }
  const seletor = root.querySelector('select')
  const relatorio = root.querySelector('[data-cases]')
  function executar() {
    const regra = seletor.value
    let acertos = 0
    relatorio.replaceChildren()
    for (const [nome, entrada, esperado] of casos) {
      const recebido = regras[regra](entrada)
      const passou = recebido === esperado
      if (passou) acertos++
      const item = document.createElement('li')
      const resultado = document.createElement('b')
      item.append(nome, resultado)
      resultado.textContent = passou ? 'Passou · ' + recebido : 'Falhou · esperava ' + esperado + ', contou ' + recebido
      if (!passou) resultado.dataset.error = ''
      relatorio.append(item)
    }
    root.querySelector('strong').textContent = acertos + ' de ' + casos.length + ' testes passaram'
    root.querySelector('[data-note]').textContent = dicas[regra]
  }
  seletor.addEventListener('change', executar)
  root.querySelector('[data-reset]').addEventListener('click', () => {
    seletor.value = 'envio'
    executar()
    seletor.focus()
  })
  executar()
  root.hidden = false
})()
