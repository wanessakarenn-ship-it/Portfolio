// Os casos usam a mesma sequência de eventos e as mesmas expectativas do arquivo .feature.
(() => {
  'use strict'
  const root = document.querySelector('[data-bdd]')
  if (!root) return
  const el = key => root.querySelector('[data-' + key + ']')
  const dez = { revisao: 1, hora: '10h' }
  const quinze = { revisao: 2, hora: '15h' }
  const nove = { revisao: 3, hora: '09h' }
  const cancelado = { revisao: 3, hora: null }
  const casos = {
    atraso: {
      eventos: [dez, quinze, { ...dez }], esperado: '15h',
      quando: 'o CRM recebe novamente a confirmação original das 10h',
      dica: 'A mensagem que chegou por último é a mais antiga. A cliente já havia confirmado as 15h.'
    },
    cedo: {
      eventos: [dez, quinze, nove], esperado: '09h',
      quando: 'Ana confirma um novo horário para as 09h',
      dica: 'Ana antecipou a ligação. As 15h são o horário mais tarde do dia, mas as 09h são o compromisso atual.'
    },
    copia: {
      eventos: [dez, quinze, { ...quinze }], esperado: '15h',
      quando: 'o CRM recebe outra cópia da confirmação das 15h',
      dica: 'A cópia mantém o mesmo horário. As três regras acertam este caso. Experimente uma confirmação antiga.'
    },
    cancelar: {
      eventos: [dez, quinze, cancelado, { ...quinze }], esperado: null,
      quando: 'o CRM recebe outra cópia da confirmação das 15h',
      dica: 'A revisão 3 cancelou a ligação. Guardar essa revisão evita que uma cópia da revisão 2 reative o lembrete.'
    }
  }
  const regras = {
    chegada: (_, evento) => evento,
    hora: (atual, evento) => !atual || (evento.hora || '') > (atual.hora || '') ? evento : atual,
    revisao: (atual, evento) => !atual || evento.revisao > atual.revisao ? evento : atual
  }
  function atualizar() {
    const caso = casos[el('event').value]
    const regra = regras[el('rule').value]
    const calcular = c => c.eventos.reduce(regra, null).hora
    const obtido = calcular(caso)
    const passou = obtido === caso.esperado
    const total = Object.values(casos).filter(c => calcular(c) === c.esperado).length
    el('given').textContent = 'que Ana remarcou a ligação das 10h para as 15h' +
      (caso.esperado === null ? ' e depois cancelou a ligação,' : ',')
    el('when').textContent = caso.quando + ','
    el('then').textContent = caso.esperado ? 'o vendedor vê um único lembrete para as ' + caso.esperado + '.' :
      'o vendedor não vê lembretes para essa ligação.'
    el('expected').textContent = caso.esperado || 'Sem lembrete'
    el('result').textContent = obtido || 'Sem lembrete'
    el('verdict').toggleAttribute('data-error', !passou)
    el('verdict').textContent = passou ? 'Passou.' : 'Falhou.'
    el('reason').textContent = caso.dica
    el('score').textContent = 'A regra escolhida passa em ' + total + ' de 4 cenários.'
  }
  root.addEventListener('change', atualizar)
  el('reset').addEventListener('click', () => {
    el('event').selectedIndex = 0
    el('rule').selectedIndex = 0
    atualizar()
    el('event').focus()
  })
  window.addEventListener('pageshow', atualizar)
  atualizar()
  root.hidden = false
})()
