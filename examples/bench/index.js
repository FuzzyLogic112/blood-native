import { reloadAppAsync, requireNativeModule, requireOptionalNativeModule } from 'expo'
import { useLayoutEffect, useReducer } from 'react'
import { AppRegistry } from 'react-native'
import { first, reducer } from './data'
import * as memo from './memo'
import * as compiled from './compiled'

const SERVER = 'http://localhost:9099'
const meter = requireNativeModule('Meter')
const native = requireOptionalNativeModule('BloodNative')
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const frame = () => new Promise((done) => requestAnimationFrame(done))

let job = null
let send = null
let committed = null
let host = null

function startBlood(rootTag) {
  const { services } = require('blood-native')
  const { NativeEngine } = require('../../packages/blood-native/src/engine')
  const { Host } = require('../../packages/blood-native/src/host')
  const { Phone } = require('../../packages/blood-native/src/phone')
  const source = require('blood-native/app')
  if (native.hash !== source.hash) throw new Error('The Blood library is older than its source. Build again.')
  class BenchPhone extends Phone {
    call(module, method, json, answer) {
      if (module !== 'bench') return super.call(module, method, json, answer)
      send = (code, n) => answer(true, code, String(n))
    }
  }
  host = new Host(rootTag, new NativeEngine(native), new BenchPhone(services), fail, null)
  host.start()
}

const fail = (error) => fetch(`${SERVER}/problem`, { method: 'POST', body: `${error?.stack ?? error}` })

async function apply(code, n) {
  const engine = host?.stats.engineMs ?? 0
  const from = performance.now()
  meter.begin()
  let script
  if (host) {
    send(code, n)
    script = performance.now() - from
  } else {
    const done = new Promise((end) => (committed = end))
    send(code, n)
    script = (await done) - from
  }
  const [mounted, shown] = await meter.shown()
  return { script, mounted, shown, engine: host ? host.stats.engineMs - engine : 0 }
}

async function flood(code, seconds) {
  await meter.watch()
  const base = meter.mounts()
  const until = performance.now() + seconds * 1000
  let steps = 0
  while (performance.now() < until) {
    await frame()
    if (steps - (meter.mounts() - base) > 1) continue
    if (host) send(code, 0)
    else {
      const done = new Promise((end) => (committed = end))
      send(code, 0)
      await done
    }
    steps++
  }
  return { ...(await meter.unwatch()), steps }
}

async function run() {
  const samples = []
  await wait(300)
  for (const [name, code, n, option] of job.plan) {
    if (name === 'flood') samples.push([option, await flood(code, n)])
    else if (name === 'set') send(code, n)
    else if (name === 'wait') await wait(n)
    else if (name === 'views') samples.push([option, await meter.views()])
    else {
      await wait(job.gap)
      const sample = await apply(code, n)
      if (name) samples.push([name, sample])
    }
  }
  await fetch(`${SERVER}/result`, { method: 'POST', body: JSON.stringify({ ...job, plan: undefined, dev: __DEV__, samples }) })
  await reloadAppAsync('next')
}

function App() {
  const [state, dispatch] = useReducer(reducer, first)
  send = (code, n) => dispatch({ code, n })
  useLayoutEffect(() => {
    committed?.(performance.now())
    committed = null
  })
  const { Scene } = job.subject === 'compiler' ? compiled : memo
  return <Scene state={state} dispatch={dispatch} tuned={job.subject === 'tuned'} />
}

async function start(rootTag) {
  while (!job) {
    try {
      job = await (await fetch(`${SERVER}/next`)).json()
    } catch {}
    if (!job) await wait(500)
  }
  if (job.subject === 'blood') startBlood(rootTag)
  else {
    AppRegistry.registerComponent('react', () => App)
    AppRegistry.runApplication('react', { rootTag, initialProps: {} })
  }
  run().catch(fail)
}

AppRegistry.registerRunnable('main', ({ rootTag }) => void start(Number(rootTag)))
