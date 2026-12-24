import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { fake, openExample, wait } from './open.mts'

const app = await openExample('template')
after(() => setTimeout(() => process.exit(), 300))

test('draws real view names and counts taps', async () => {
  assert.equal(app.node((node) => node.view === 'RNCSafeAreaProvider') !== null, true)
  assert.ok(app.says('0'))
  await app.tap('Tap')
  await app.tap('Tap')
  assert.ok(app.says('2'))
})

test('a tap still works after the garbage collector ran', async () => {
  globalThis.gc!()
  await wait(5)
  globalThis.gc!()
  await app.tap('Tap')
  assert.ok(app.says('3'))
})

test('hot reload keeps the state, the root view and the measured edges', async () => {
  const root = () => app.node((node) => node.view === 'RNCSafeAreaProvider')!
  const { tag } = root()
  app.fabric.send(root(), 'topInsetsChange', { insets: { top: 11, right: 0, bottom: 22, left: 0 }, frame: { width: 500, height: 900 } })
  await app.until(() => !app.fabric.sketch().includes('scale'))
  const before = app.fabric.sketch()
  assert.ok(before.includes('"paddingBottom":46'))
  app.reload()
  await wait(20)
  assert.equal(root().tag, tag)
  assert.equal(app.fabric.sketch(), before)
  await app.tap('Tap')
  assert.ok(app.says('4'))
})

test('a compile error is shown, and the state comes back after it', async () => {
  app.breakWith('src/main.blood:3:1 nothing here is called foo')
  await wait(20)
  assert.ok(app.texts().some((text) => text.includes('nothing here is called foo')))
  app.reload()
  await wait(20)
  assert.ok(app.says('4'))
})

test('dark mode is followed', async () => {
  const page = () => app.node((node) => node.view === 'View' && node.props.backgroundColor !== undefined)!.props.backgroundColor
  const light = page()
  fake.dark = true
  fake.listeners.appearance.forEach((changed) => changed())
  await wait(20)
  assert.notEqual(page(), light)
})
