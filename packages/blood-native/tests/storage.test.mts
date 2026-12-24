import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { files, fileFaults, wait } from './open.mts'

const main = 'documents/blood-native.json'
const pending = `${main}.pending`
let next = 0
const fresh = async () => (await import(`../src/services.ts?storage=${next++}`)).store
const setup = (t: TestContext, initial: Record<string, string> = {}) => {
  files.clear()
  for (const [path, value] of Object.entries(initial)) files.set(path, value)
  t.after(() => {
    fileFaults.write = fileFaults.move = null
    files.clear()
  })
}
const saved = (name = main) => JSON.parse(files.get(name)!)
const kept = (text: string) => [...files].some(([name, value]) => name.includes('.corrupt-') && value === text)

test('a partial write leaves the readable save untouched', async (t) => {
  setup(t, { [main]: '{"name":"Old"}' })
  const store = await fresh()
  assert.equal(store.get('name'), 'Old')
  fileFaults.write = () => true
  store.set('theme', 'dark')
  await wait(150)
  assert.deepEqual(saved(), { name: 'Old' })
  fileFaults.write = null
  const reopened = await fresh()
  reopened.set('theme', 'light')
  await wait(150)
  assert.deepEqual(saved(), { name: 'Old', theme: 'light' })
})

test('an interruption after deleting the destination recovers the pending copy', async (t) => {
  setup(t, { [main]: '{"name":"Old"}' })
  const store = await fresh()
  fileFaults.move = (src, dst) => src === pending && dst === main
  store.set('theme', 'dark')
  await wait(150)
  assert.equal(files.has(main), false)
  assert.deepEqual(saved(pending), { name: 'Old', theme: 'dark' })
  fileFaults.move = null
  const reopened = await fresh()
  assert.equal(reopened.get('theme'), 'dark')
  reopened.set('other', 'new')
  await wait(150)
  assert.deepEqual(saved(), { name: 'Old', theme: 'dark', other: 'new' })
})

test('an unreadable main file is retained before a new save', async (t) => {
  const broken = '{"name":'
  setup(t, { [main]: broken })
  const store = await fresh()
  assert.equal(store.get('name'), undefined)
  store.set('theme', 'dark')
  await wait(150)
  assert.equal(kept(broken), true)
  assert.deepEqual(saved(), { theme: 'dark' })
})

test('a valid pending copy is recovered even if the main file is unreadable', async (t) => {
  setup(t, { [main]: 'null', [pending]: '{"name":"Still here"}' })
  const store = await fresh()
  assert.equal(store.get('name'), 'Still here')
  store.set('theme', 'dark')
  await wait(150)
  assert.equal(kept('null'), true)
  assert.deepEqual(saved(), { name: 'Still here', theme: 'dark' })
})

test('failed recovery never overwrites the only readable pending copy', async (t) => {
  setup(t, { [pending]: '{"name":"Only copy"}' })
  fileFaults.move = () => true
  const store = await fresh()
  assert.equal(store.get('name'), 'Only copy')
  store.set('theme', 'dark')
  await wait(150)
  assert.deepEqual(saved(pending), { name: 'Only copy' })
  assert.equal(files.has(main), false)
})
