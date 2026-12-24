import { StyleSheet } from 'react-native'

export const TALL = 44
export const TONES = ['#E8233F', '#E6233F', '#E0223D', '#D7213B', '#CA1F38', '#BA1E34', '#A81C30', '#95192B', '#811726', '#6D1522', '#5A121D', '#481019', '#380F15', '#2B0D12', '#220C10', '#1C0B0E', '#1A0B0E', '#1C0B0E', '#220C10', '#2B0D12', '#380F15', '#481019', '#5A121D', '#6D1522', '#811726', '#95192B', '#A81C30', '#BA1E34', '#CA1F38', '#D7213B', '#E0223D', '#E6233F']

const row = { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: TALL, gap: 12 }

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fff' },
  row: { ...row, backgroundColor: '#fff' },
  picked: { ...row, backgroundColor: '#F8D7DC' },
  id: { width: 64, fontSize: 17, color: '#8A7478' },
  pick: { flex: 1 },
  label: { fontSize: 17, color: '#16090C' },
  remove: { alignItems: 'center', justifyContent: 'center' },
  cross: { fontSize: 17, color: '#C4122F' },
  name: { flex: 1, fontSize: 17, color: '#16090C' },
  dark: { flex: 1, paddingTop: 70, backgroundColor: '#0C0607' },
  field: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, paddingHorizontal: 18, height: 60, borderRadius: 16, gap: 2, backgroundColor: '#2A1519' },
  query: { fontSize: 24, fontWeight: '600', color: '#FBE9EB' },
  caret: { width: 2, height: 28, backgroundColor: '#E8233F' },
  found: { fontSize: 15, color: '#B9A7AB', paddingHorizontal: 22, paddingTop: 14, paddingBottom: 8 },
  hit: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, height: 44, gap: 12, backgroundColor: '#0C0607' },
  place: { width: 64, fontSize: 17, color: '#8E7F83' },
  match: { flex: 1, fontSize: 17, color: '#FBE9EB' },
  count: { fontSize: 17, fontWeight: '700', color: '#C4122F' },
})
