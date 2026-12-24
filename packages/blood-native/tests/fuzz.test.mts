import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { fake, openExample } from './open.mts'

const rounds = Number(process.env.ROUNDS ?? 300)
const app = await openExample('packages/blood-native/tests/fuzz', { os: process.env.OS ?? 'ios' })
after(() => setTimeout(() => process.exit(), 300))

const seed = (rootTag: number, value: number) => {
  const field = app.fabric.find((node) => /TextInput$/.test(node.view), rootTag)!
  app.fabric.send(field, 'topChange', { text: String(value), eventCount: 1 })
}

test(`${rounds} random changes end in the same tree as a fresh start`, () => {
  for (let round = 1; round <= rounds; round++) {
    const next = (round * 7919) % 100003
    seed(1, next)
    fake.runnables.main({ rootTag: 2 })
    seed(2, next)
    assert.equal(app.fabric.sketch(1), app.fabric.sketch(2), `seed ${next}, round ${round}`)
  }
  assert.ok(app.fabric.sketch(1).length > 500)
})
