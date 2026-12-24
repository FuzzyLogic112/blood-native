type Listener = (...values: any[]) => unknown

interface Fake {
  os: string
  dark: boolean
  width: number
  height: number
  bar?: string
  listeners: { change: Listener[]; appearance: Listener[]; keyboard: Record<string, Listener[]>; back: Listener[] }
  runnables: Record<string, Listener>
  opened: string[]
  alerts: any[][]
}

const listeners: Fake['listeners'] = { change: [], appearance: [], keyboard: {}, back: [] }
export const fake: Fake = { os: 'ios', dark: false, width: 393, height: 852, listeners, runnables: {}, opened: [], alerts: [] }
const subscribe = (list: Listener[], listener: Listener) => {
  list.push(listener)
  return { remove: () => void list.splice(list.indexOf(listener), 1) }
}
export const Platform = {
  get OS() {
    return fake.os
  },
  get Version() {
    return fake.os === 'ios' ? '27.2' : 36
  },
}
export const Dimensions = {
  get: () => ({ width: fake.width, height: fake.height, fontScale: 1 }),
  addEventListener: (_: string, listener: Listener) => subscribe(listeners.change, listener),
}
export const PixelRatio = { get: () => 3 }
export const Appearance = {
  getColorScheme: () => (fake.dark ? 'dark' : 'light'),
  addChangeListener: (listener: Listener) => subscribe(listeners.appearance, listener),
}
export const Keyboard = { addListener: (name: string, listener: Listener) => subscribe((listeners.keyboard[name] ??= []), listener) }
export const AccessibilityInfo = {
  addEventListener: () => ({ remove() {} }),
  isReduceMotionEnabled: async () => false,
}
export const BackHandler = { addEventListener: (_: string, listener: Listener) => subscribe(listeners.back, listener) }
export const AppRegistry = { registerRunnable: (name: string, run: Listener) => void (fake.runnables[name] = run) }
export const TurboModuleRegistry = { get: () => null }
export const Alert = { alert: (...args: unknown[]) => void fake.alerts.push(args) }
export const Linking = { openURL: async (url: string) => void fake.opened.push(url) }
export const Share = { sharedAction: 'sharedAction', share: async () => ({ action: 'sharedAction' }) }
export const Vibration = { vibrate() {} }
export const StatusBar = { setBarStyle: (style: string) => void (fake.bar = style) }
export const Image = { resolveAssetSource: (id: number) => ({ uri: `asset-${id}`, width: 1, height: 1, scale: 1 }) }
const wrapper = {}
export const getFabricUIManager = () => wrapper
