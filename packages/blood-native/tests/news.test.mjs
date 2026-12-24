import assert from 'node:assert/strict'
import { after, test } from 'node:test'

const asked = []
let stopped = 0
globalThis.fetch = (url, { signal } = {}) =>
  new Promise((done, failed) => {
    asked.push(url)
    const say = (value) => done({ ok: true, status: 200, text: async () => JSON.stringify(value) })
    if (url.endsWith('topstories.json')) return setTimeout(() => say(Array.from({ length: 200 }, (_, i) => i + 1)), 5)
    const id = Number(/(\d+)\.json$/.exec(url)[1])
    const timer = setTimeout(() => say({ id, title: `Story ${id}`, url: 'https://example.com/a', score: 3, kids: [9] }), 30)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      stopped++
      failed(new Error('aborted'))
    })
  })

const { openExample } = await import('./open.mjs')
const app = await openExample('examples/news')
after(() => setTimeout(() => process.exit(), 300))
const list = () => app.node((node) => node.view === 'ScrollView')
const scrollTo = (y) =>
  app.fabric.send(list(), 'topScroll', { contentOffset: { x: 0, y }, layoutMeasurement: { width: 393, height: 852 } })

test('only the rows on screen are drawn and ask for their story', async () => {
  await app.until(() => app.says('Story 1'))
  assert.ok(asked.length < 40, `${asked.length} requests`)
  assert.ok(!app.says('Story 60'))
})

test('rows that scroll away stop their request', async () => {
  const before = stopped
  scrollTo(98 * 60)
  scrollTo(98 * 120)
  await app.until(() => app.says('Story 122'))
  assert.ok(stopped > before)
  assert.ok(!app.says('Story 62'))
})
