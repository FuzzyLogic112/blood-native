import { FlatList, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { styles, TALL, TONES } from './styles'

function Line({ item, selected, dispatch }) {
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
}

function Cell({ x, y, size, tone }) {
  return <View style={{ position: 'absolute', left: x * size, top: y * size, width: size, height: size, backgroundColor: TONES[tone] }} />
}

function Hit({ at, name }) {
  return (
    <View style={styles.hit}>
      <Text style={styles.place}>{at + 1}</Text>
      <Text style={styles.match}>{name}</Text>
    </View>
  )
}

function Count({ index, count }) {
  return (
    <View style={styles.row}>
      <Text style={styles.name}>{`Row ${index}`}</Text>
      <Text style={styles.count}>{count}</Text>
    </View>
  )
}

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
  const draw = ({ item }) => <Line item={item} selected={selected === item.id} dispatch={dispatch} />
  return <FlatList style={styles.page} data={rows} extraData={selected} keyExtractor={keyOf} getItemLayout={placeOf} initialNumToRender={Math.ceil(height / TALL)} renderItem={draw} />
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

export function Scene({ state, dispatch }) {
  const { scene, rows, selected } = state
  if (scene === 1) return <Grid rings={state.rings} across={state.across} tick={state.tick} />
  if (scene === 2) return <Search query={state.query} found={state.found} names={state.names} hits={state.hits} />
  if (scene === 3) return <Counts counts={state.counts} />
  const Kind = state.long ? LongTable : Table
  return <Kind rows={rows} selected={selected} dispatch={dispatch} />
}
