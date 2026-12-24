const ADJECTIVES = ['pretty', 'large', 'big', 'small', 'tall', 'short', 'long', 'handsome', 'plain', 'quaint', 'clean', 'elegant', 'easy', 'angry', 'crazy', 'helpful', 'mushy', 'odd', 'unsightly', 'adorable', 'important', 'inexpensive', 'cheap', 'expensive', 'fancy']
const COLORS = ['red', 'yellow', 'blue', 'green', 'pink', 'brown', 'purple', 'brown', 'white', 'black', 'orange']
const NOUNS = ['table', 'chair', 'house', 'bbq', 'desk', 'car', 'pony', 'cookie', 'sandwich', 'burger', 'pizza', 'mouse', 'keyboard']
const PHRASE = 'small red table'

let seed = 7
let next = 1

function random(max) {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff
  return (seed >> 8) % max
}

const name = () => `${ADJECTIVES[random(25)]} ${COLORS[random(11)]} ${NOUNS[random(13)]}`

function build(count) {
  const rows = new Array(count)
  for (let i = 0; i < count; i++) rows[i] = { id: next++, label: name() }
  return rows
}

function score(text, query) {
  let at = 0
  let total = 0
  let run = 0
  for (let i = 0; i < text.length && at < query.length; i++) {
    if (text.charCodeAt(i) === query.charCodeAt(at)) {
      run++
      total += run * 2
      if (i === 0 || text.charCodeAt(i - 1) === 32) total += 8
      at++
    } else run = 0
  }
  return at === query.length ? total * 10 - text.length + 1000 : 0
}

function search(names, query) {
  const hits = []
  for (let i = 0; i < names.length; i++) {
    const points = score(names[i], query)
    if (points > 0) hits.push({ at: i, score: points })
  }
  hits.sort((a, b) => b.score - a.score || a.at - b.at)
  return { query, found: hits.length, hits: hits.slice(0, 20) }
}

const apart = (a, b) => Math.abs(a - b)

function root(n) {
  let r = 0
  while ((r + 1) * (r + 1) <= n) r++
  return r
}

function circles(count, across) {
  const down = Math.floor(count / across)
  const rings = new Array(count)
  for (let i = 0; i < count; i++) {
    const x = apart((i % across) * 2, across)
    const y = apart(Math.floor(i / across) * 2, down)
    rings[i] = root(x * x + y * y)
  }
  return rings
}

export const first = { scene: 0, rows: [], selected: 0, long: false, across: 20, rings: [], tick: 0, names: [], query: '', hits: [], found: 0, counts: [] }

export function reducer(state, action) {
  const { rows } = state
  switch (action.type) {
    case 'select':
      return { ...state, selected: action.id }
    case 'remove': {
      const at = rows.findIndex((row) => row.id === action.id)
      return { ...state, rows: [...rows.slice(0, at), ...rows.slice(at + 1)] }
    }
  }
  const { code, n } = action
  switch (code) {
    case 1:
      return { ...state, scene: 0, rows: build(n), selected: 0 }
    case 2:
      return { ...state, rows: rows.concat(build(n)) }
    case 3: {
      const copy = rows.slice(0)
      for (let i = 0; i < copy.length; i += 10) copy[i] = { id: copy[i].id, label: `${copy[i].label} !!!` }
      return { ...state, rows: copy }
    }
    case 4:
      return { ...state, selected: rows[n].id }
    case 5: {
      const copy = [...rows]
      const last = copy.length - 2
      const a = copy[1]
      copy[1] = copy[last]
      copy[last] = a
      return { ...state, rows: copy }
    }
    case 6:
      return { ...state, rows: [...rows.slice(0, n), ...rows.slice(n + 1)] }
    case 7:
      return { ...state, rows: [], selected: 0 }
    case 8:
      return { ...state, scene: 1, rings: circles(n, state.across) }
    case 9:
      return { ...state, tick: state.tick + 1 }
    case 10: {
      const names = Array.from({ length: n }, name)
      return { ...state, scene: 2, names, ...search(names, '') }
    }
    case 11:
      return { ...state, ...search(state.names, PHRASE.slice(0, n)) }
    case 12:
      return { ...state, scene: 3, counts: Array(n).fill(0) }
    case 13:
      return { ...state, counts: state.counts.map((count) => count + 1) }
    case 14:
      return { ...state, across: n }
    case 16:
      return { ...state, long: n !== 0 }
    default:
      return state
  }
}
