import './hooks.mts'
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { fake } from './react-native.mts'

const { Services } = await import('../src/services.ts')

const ask = (t: TestContext, os: string, labels: string[]) => {
  const warnings: string[] = []
  t.mock.method(console, 'warn', (line: string) => void warnings.push(line))
  t.after(() => (fake.os = 'ios'))
  fake.os = os
  const answers: unknown[][] = []
  const choices = labels.map((label) => [label, 'default'])
  new Services().call('alert', 'ask', JSON.stringify(['Title', 'Message', choices]), (...answer) => void answers.push(answer))
  return { buttons: fake.alerts.at(-1)![2], warnings, answers }
}

test('a question without choices gets the button of the system', (t) => {
  for (const os of ['ios', 'android']) assert.equal(ask(t, os, []).buttons, undefined)
})

test('a choice answers with its number', (t) => {
  const { buttons, answers } = ask(t, 'android', ['Keep', 'Remove'])
  buttons[1].onPress()
  assert.deepEqual(answers, [[true, 1, 'Remove']])
})

test('Android says which choices it has no room for', (t) => {
  assert.deepEqual(ask(t, 'ios', ['A', 'B', 'C', 'D', 'E']).warnings, [])
  assert.deepEqual(ask(t, 'android', ['A', 'B', 'C']).warnings, [])
  assert.match(ask(t, 'android', ['A', 'B', 'C', 'D', 'E']).warnings[0], /Missing: D, E$/)
})
