import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'

type Step = [name: string | null, code: number, n: number, label?: string]
type Sample = number | { shown: number } | { shown?: undefined; fresh: number; seconds: number }

interface Job {
  subject: string
  label: string
  round: number
  gap: number
  plan: Step[]
}

interface Run {
  subject: string
  label: string
  samples: [name: string, sample: Sample][]
}

const SUBJECTS = ['blood', 'memo', 'compiler', 'tuned']
const RESULTS = new URL('results/latest.jsonl', import.meta.url)

const times = (count: number, make: (i: number) => Step[]) => Array.from({ length: count }, (_, i) => make(i)).flat()
const op = (name: string | null, code: number, n = 0): Step => [name, code, n]
const list = (count: number): Step[] => [
  op('first create', 1, count),
  ['views', 0, 0, 'views'],
  op(null, 7),
  ...times(5, () => [op('create', 1, count), op('clear', 7)]),
  op(null, 1, count),
  ...times(5, () => [op('replace', 1, count)]),
  ...times(10, () => [op('update 10th', 3)]),
  ...times(10, (i) => [op('select', 4, 3 + i)]),
  ...times(10, () => [op('swap', 5)]),
  ...times(10, (i) => [op('remove', 6, 5 + i)]),
  ...times(5, () => [op(null, 1, count), op('append', 2, 1000)]),
]
const tests: Record<string, Step[]> = {
  long: [op(null, 16, 1), ...list(10000)],
  search: [2000, 10000, 50000].flatMap((n) => [
    op(null, 10, n),
    op(null, 11, 1),
    op(null, 11, 0),
    ...times(15, (i) => [op(`search ${n}`, 11, i + 1)]),
    ...times(14, (i) => [op(`search ${n}`, 11, 14 - i)]),
  ]),
  grid: [[1000, 25], [2000, 32], [3480, 40], [6000, 52]].flatMap(([n, across]) => [
    ['set', 14, across],
    ['wait', 0, 100],
    op(null, 8, n),
    ...times(3, () => [op(null, 9)]),
    ['wait', 0, 500],
    ['flood', 9, 4, `fps ${n} cells`],
    ['wait', 0, 500],
  ]),
  table: list(1000),
  counts: [100, 250, 500].flatMap((n) => [
    op(null, 12, n),
    ...times(3, () => [op(null, 13)]),
    ...times(12, () => [op(`counts ${n}`, 13)]),
    ['flood', 13, 3, `fps ${n} texts`],
  ]),
}

const middle = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)]
const number = (value: Sample) => (typeof value === 'number' ? value : (value.shown ?? value.fresh / value.seconds))

function print(file: string | URL) {
  const runs = readFileSync(file, 'utf8').trim().split('\n').map((line): Run => JSON.parse(line))
  const table: Record<string, Record<string, number[]>> = {}
  for (const { label, subject, samples } of runs) {
    for (const name of new Set(samples.map(([name]) => name))) {
      const row = (table[`${label}: ${name}`] ??= {})
      ;(row[subject] ??= []).push(middle(samples.filter((sample) => sample[0] === name).map((sample) => number(sample[1]))))
    }
  }
  console.log(['', ...SUBJECTS].map((name, i) => (i ? name.padStart(16) : name.padEnd(26))).join(''))
  for (const [name, row] of Object.entries(table)) {
    const unit = name.includes('fps') ? 'fps' : name.endsWith('views') ? '' : 'ms'
    const cell = (values?: number[]) => (values ? `${middle(values).toFixed(unit === 'ms' ? 1 : 0)} ${unit} (${values.length})` : '')
    console.log(name.padEnd(26) + SUBJECTS.map((subject) => cell(row[subject]).padStart(16)).join(''))
  }
}

const [what = Object.keys(tests).join(','), runs = '5'] = process.argv.slice(2)
if (what.endsWith('.jsonl')) {
  print(what)
  process.exit()
}

const jobs: Job[] = []
for (let round = 0; round < Number(runs); round++) {
  for (const label of what.split(',')) {
    if (!tests[label]) throw new Error(`No test "${label}". There are ${Object.keys(tests).join(', ')}.`)
    for (const subject of round % 2 ? [...SUBJECTS].reverse() : SUBJECTS) {
      if (subject === 'tuned' && !['long', 'grid'].includes(label)) continue
      jobs.push({ subject, label, round, gap: label === 'search' ? 150 : 100, plan: tests[label] })
    }
  }
}

let done = 0
writeFileSync(RESULTS, '')
createServer(async (request, response) => {
  let body = ''
  for await (const part of request) body += part
  if (request.url === '/next') return response.end(JSON.stringify(jobs[done] ?? null))
  response.end('ok')
  if (request.url === '/problem') return console.log(body)
  appendFileSync(RESULTS, `${body}\n`)
  const { label, subject } = jobs[done++]
  console.log(`${done} of ${jobs.length}  ${label}, ${subject}`)
  if (done < jobs.length) return
  print(RESULTS)
  process.exit()
}).listen(9099, '127.0.0.1', () => console.log(`${jobs.length} runs. Now open the app: npm run ios`))
