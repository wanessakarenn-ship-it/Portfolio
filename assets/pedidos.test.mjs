// Uma única origem. Cada pedido confirmado tem um ID estável e não vazio.
// Execute com Node.js 22 ou mais recente usando node --test pedidos.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'

function contar(pedidos) {
  const ids = pedidos.map(pedido => pedido.id)
  return new Set(ids).size
}

const matriz = { id: 'P41', email: 'ana@example.org' }
const filial = { ...matriz, id: 'P42' }

test('sem pedidos, o total é zero', () => {
  assert.equal(contar([]), 0)
})

test('um pedido confirmado conta uma vez', () => {
  assert.equal(contar([matriz]), 1)
})

test('reenviar P41 mantém um pedido', () => {
  assert.equal(contar([matriz, { ...matriz }]), 1)
})

test('um e-mail pode ter dois pedidos', () => {
  assert.equal(contar([matriz, filial]), 2)
})

test('um reenvio tardio de P41 preserva P42', () => {
  assert.equal(contar([matriz, filial, { ...matriz }]), 2)
})
