'use no memo'
import { memo, useCallback, useMemo, useState } from 'react'
import { FlatList, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { styles, TALL, TONES } from './styles'

const paints = TONES.map((backgroundColor) => ({ backgroundColor }))

const Line = memo(function Line({ item, selected, dispatch }) {
  return (
    <View style={selected ? styles.picked : styles.row}>
      <Text style={styles.id}>{item.id}</Text>
      <Pressable style={styles.pick} onPress={() => dispatch({ type: 'select', id: item.id })}>
        <Text style={styles.label}>{item.label}</Text>
      </Pressable>
      <Pressable style={styles.remove} onPress={() => dispatch({ type: 'remove', id: item.id })}>
        <Text style={styles.cross}>×</Text>
      </Pressable>
    </View>
  )
})

const Cell = memo(function Cell({ x, y, size, tone }) {
  return <View style={{ position: 'absolute', left: x * size, top: y * size, width: size, height: size, backgroundColor: TONES[tone] }} />
})

const Hit = memo(function Hit({ at, name }) {
  return (
    <View style={styles.hit}>
      <Text style={styles.place}>{at + 1}</Text>
      <Text style={styles.match}>{name}</Text>
    </View>
  )
})

const Count = memo(function Count({ index, count }) {
  return (
    <View style={styles.row}>
      <Text style={styles.name}>{`Row ${index}`}</Text>
      <Text style={styles.count}>{count}</Text>
    </View>
  )
})

const keyOf = (item) => String(item.id)
const placeOf = (_, index) => ({ length: TALL, offset: TALL * index, index })

function Table({ rows, selected, dispatch }) {
  return (
    <ScrollView style={styles.page}>
      {rows.map((item) => (
        <Line key={item.id} item={item} selected={selected === item.id} dispatch={dispatch} />
      ))}
    </ScrollView>
  )
}

function LongTable({ rows, selected, dispatch }) {
  const { height } = useWindowDimensions()
  const draw = useCallback(({ item }) => <Line item={item} selected={selected === item.id} dispatch={dispatch} />, [selected, dispatch])
  return <FlatList style={styles.page} data={rows} extraData={selected} keyExtractor={keyOf} getItemLayout={placeOf} initialNumToRender={Math.ceil(height / TALL)} renderItem={draw} />
}

const SPARE = 6

function WindowTable({ rows, selected, dispatch }) {
  const { height } = useWindowDimensions()
  const [first, move] = useState(0)
  const seen = Math.floor(height / TALL) + 2
  const last = Math.min(first + seen + SPARE * 2, rows.length)
  const scrolled = ({ nativeEvent }) => {
    const top = Math.max(0, Math.floor(nativeEvent.contentOffset.y / TALL))
    if (top < first || top + seen > last || first + SPARE * 3 < top) move(Math.max(0, top - SPARE))
  }
  const list = []
  for (let i = first; i < last; i++) {
    const item = rows[i]
    list.push(
      <View key={item.id} style={{ position: 'absolute', left: 0, right: 0, height: TALL, top: i * TALL }}>
        <Line item={item} selected={selected === item.id} dispatch={dispatch} />
      </View>,
    )
  }
  return (
    <ScrollView style={styles.page} onScroll={scrolled} scrollEventThrottle={1}>
      <View style={{ height: rows.length * TALL }}>{list}</View>
    </ScrollView>
  )
}

function Grid({ rings, across, tick }) {
  const { width } = useWindowDimensions()
  const size = width / across
  const from = 32 - (tick % 32)
  const list = []
  for (let i = 0; i < rings.length; i++) {
    list.push(<Cell key={i} x={i % across} y={Math.floor(i / across)} size={size} tone={(rings[i] + from) % 32} />)
  }
  return <View style={styles.page}>{list}</View>
}

const TunedCell = memo(function TunedCell({ place, paint }) {
  return <View style={[place, paint]} />
})

function TunedGrid({ rings, across, tick }) {
  const { width } = useWindowDimensions()
  const places = useMemo(() => {
    const size = width / across
    return rings.map((_, i) => ({ position: 'absolute', left: (i % across) * size, top: Math.floor(i / across) * size, width: size, height: size }))
  }, [rings, across, width])
  const from = 32 - (tick % 32)
  return (
    <View style={styles.page}>
      {rings.map((ring, i) => (
        <TunedCell key={i} place={places[i]} paint={paints[(ring + from) % 32]} />
      ))}
    </View>
  )
}

function Search({ query, found, names, hits }) {
  return (
    <View style={styles.dark}>
      <View style={styles.field}>
        <Text style={styles.query}>{query}</Text>
        <View style={styles.caret} />
      </View>
      <Text style={styles.found}>{`${found} of ${names.length} names`}</Text>
      {hits.map(({ at }, i) => (
        <Hit key={i} at={at} name={names[at]} />
      ))}
    </View>
  )
}

function Counts({ counts }) {
  return (
    <ScrollView style={styles.page}>
      {counts.map((count, i) => (
        <Count key={i} index={i} count={count} />
      ))}
    </ScrollView>
  )
}

export function Scene({ state, dispatch, tuned }) {
  const { scene, rows, selected } = state
  if (scene === 1 && tuned) return <TunedGrid rings={state.rings} across={state.across} tick={state.tick} />
  if (scene === 1) return <Grid rings={state.rings} across={state.across} tick={state.tick} />
  if (scene === 2) return <Search query={state.query} found={state.found} names={state.names} hits={state.hits} />
  if (scene === 3) return <Counts counts={state.counts} />
  const Kind = state.long ? (tuned ? WindowTable : LongTable) : Table
  return <Kind rows={rows} selected={selected} dispatch={dispatch} />
}
