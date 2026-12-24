import { requireOptionalNativeModule } from 'expo'
import { File, Paths } from 'expo-file-system'
import { memo, useLayoutEffect, useState } from 'react'
import { Alert, AppRegistry, ScrollView, StyleSheet, Text, View } from 'react-native'
import { services } from 'blood-native'
import { CompiledEngine, NativeEngine } from '../../packages/blood-native/src/engine'
import { Host } from '../../packages/blood-native/src/host'
import { Phone } from '../../packages/blood-native/src/phone'

const source = require('blood-native/app')
const native = requireOptionalNativeModule('BloodNative')
const ROWS = 500
const LAST = 241
const SUBJECTS = ['Blood Native', 'React Native, rows in memo', 'React Native, plain rows', 'Blood Native as JavaScript']

const file = new File(Paths.document, 'launches')
const launch = file.exists ? Number(file.textSync()) : 0
file.write(String(launch + 1))
const subject = SUBJECTS[launch % SUBJECTS.length]

const times = { 'Open 500 rows': [], 'Close': [], 'Change 1 row': [], 'Change 500 rows': [] }
const kind = (step) => (step > 141 ? 'Change 500 rows' : step > 41 ? 'Change 1 row' : step % 2 ? 'Open 500 rows' : 'Close')
const rest = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 4))))

function report() {
  const lines = Object.entries(times).filter(([name]) => name !== 'Close').map(([name, list]) => {
    const sorted = list.sort((a, b) => a - b)
    return `${name}: ${sorted[Math.floor((sorted.length - 1) / 2)].toFixed(1)} ms`
  })
  if (__DEV__) lines.push('A development build is slower. Compare release builds.')
  Alert.alert(subject, lines.join('\n'))
}

async function runBlood(rootTag) {
  const compiled = subject === 'Blood Native as JavaScript'
  if (!compiled && native?.hash !== source.hash) return Alert.alert(subject, 'This needs a build of its own: npm run ios, or npm run android.')
  const setTimer = globalThis.setTimeout
  let holding = false
  let next = null
  globalThis.setTimeout = (run, ms, ...rest) => {
    if (!holding) return setTimer(run, ms, ...rest)
    next = run
    return 0
  }
  const held = (run) => {
    holding = true
    run()
    holding = false
  }
  const engine = compiled ? new CompiledEngine(source.open(), 'javascript') : new NativeEngine(native)
  const host = new Host(rootTag, engine, new Phone(services), (error) => Alert.alert(subject, String(error)), null)
  held(() => host.start())
  for (let step = 1; step <= LAST; step++) {
    await rest()
    held(() => {
      const from = performance.now()
      next()
      times[kind(step)].push(performance.now() - from)
    })
  }
  report()
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: '#fff' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, backgroundColor: '#fff' },
  name: { flex: 1, fontSize: 17, color: '#16090C' },
  count: { fontSize: 17, fontWeight: '700', color: '#C4122F' },
})

function PlainRow({ index, count }) {
  return (
    <View style={styles.row}>
      <Text style={styles.name}>{`Row ${index}`}</Text>
      <Text style={styles.count}>{`${count}`}</Text>
    </View>
  )
}
const Row = subject === 'React Native, rows in memo' ? memo(PlainRow) : PlainRow

function change({ step: last, counts }) {
  const step = last + 1
  if (step > 141) return { step, counts: counts.map((count) => count + 1) }
  if (step <= 41) return { step, counts: step % 2 ? Array(ROWS).fill(0) : [] }
  const copy = counts.slice()
  copy[(step * 7) % ROWS] += 1
  return { step, counts: copy }
}

let current = { step: 0, counts: [] }
let asked = 0
let begun = 0

function List() {
  begun = performance.now()
  const [state, setState] = useState(current)
  useLayoutEffect(() => {
    if (state.step > 0) times[kind(state.step)].push(asked + performance.now() - begun)
    if (state.step === LAST) return report()
    rest().then(() => {
      const from = performance.now()
      current = change(current)
      setState(current)
      asked = performance.now() - from
    })
  }, [state])
  return (
    <ScrollView style={styles.list}>
      {state.counts.map((count, i) => (
        <Row key={i} index={i} count={count} />
      ))}
    </ScrollView>
  )
}

if (subject.startsWith('React')) AppRegistry.registerComponent('main', () => List)
else AppRegistry.registerRunnable('main', ({ rootTag }) => void runBlood(Number(rootTag)))
