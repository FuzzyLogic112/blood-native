import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { fake, files, openExample, wait } from './open.mts'

const app = await openExample('examples/pint', { os: 'android' })
after(() => setTimeout(() => process.exit(), 300))
const screens = () => {
  let count = 0
  app.node((node) => void (node.view === 'RNSScreen' && count++))
  return count
}

test('starts on the home screen', async () => {
  await app.until(() => app.says('City Hospital'))
  assert.equal(screens(), 1)
  assert.ok(app.says('9 pints'))
})

test('a push adds a native screen and the back button removes it', async () => {
  await app.tap('Who can use it')
  assert.equal(screens(), 2)
  assert.ok(app.says('O+ can give to O+, A+, B+ and AB+'))
  await app.tap('Can receive from')
  assert.ok(app.says('O+ can receive from O+ and O−'))
  fake.listeners.back.at(-1)!()
  await wait(20)
  assert.equal(screens(), 1)
})

test('a donation is typed and saved from the sheet', async () => {
  await app.tap('Log')
  assert.equal(app.node((node) => node.props.stackPresentation === 'formSheet') !== null, true)
  await app.type('Blood bank')
  await app.tap('Save')
  assert.equal(screens(), 1)
  assert.deepEqual(Object.keys(app.fabric.animation!).sort(), ['create', 'duration', 'update'])
  assert.ok(app.says('Blood bank'))
  assert.ok(app.says('10 pints'))
  await wait(150)
  assert.match(files.get('documents/blood-native.json')!, /Blood bank/)
})

test('removing asks first', async () => {
  await app.tap('Blood bank')
  await app.tap('Remove this donation')
  const [title, , choices] = fake.alerts.at(-1)!
  assert.equal(title, 'Remove this donation?')
  choices.find((choice: { text: string }) => choice.text === 'Remove').onPress()
  await wait(20)
  assert.ok(!app.says('Blood bank'))
  assert.ok(app.says('9 pints'))
})
