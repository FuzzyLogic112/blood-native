import assert from 'node:assert/strict'
import { after, test } from 'node:test'

const asked: string[] = []
let stopped = 0
globalThis.fetch = ((url: string, { signal }: RequestInit = {}) =>
  new Promise((done, failed) => {
    asked.push(url)
    const say = (value: unknown) => done({ ok: true, status: 200, text: async () => JSON.stringify(value) } as Response)
    if (url.endsWith('topstories.json')) return setTimeout(() => say(Array.from({ length: 200 }, (_, i) => i + 1)), 5)
    const id = Number(/(\d+)\.json$/.exec(url)![1])
    const timer = setTimeout(() => say({ id, title: `Story ${id}`, url: 'https://example.com/a', score: 3, kids: [9] }), 30)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      stopped++
      failed(new Error('aborted'))
    })
  })) as typeof fetch

const { openExample } = await import('./open.mts')
const app = await openExample('examples/news')
after(() => setTimeout(() => process.exit(), 300))
const list = () => app.node((node) => node.view === 'ScrollView')!
const scrollTo = (y: number) =>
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
