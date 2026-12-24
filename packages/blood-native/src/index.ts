import { requireOptionalNativeModule } from 'expo'
import { AppRegistry, Platform, TurboModuleRegistry } from 'react-native'
import { getFabricUIManager } from 'blood-native/react-events'
import { CompiledEngine, NativeEngine, type CompiledApp, type Engine, type NativeApp } from './engine'
import { openFabric } from './fabric'
import { Host, type Root, type Stats } from './host'
import { Phone } from './phone'
import { showProblem } from './problem'
import { Services } from './services'

export type { Engine } from './engine'
export type { Stats } from './host'

declare const __DEV__: boolean

export interface AppSource {
  hash?: string
  engine?: 'auto' | 'native' | 'javascript'
  assets?: Record<string, number>
  code?: string
  open?: () => CompiledApp
  error?: string
}

export const services = new Services()

const android = Platform.OS === 'android'
const fabric = openFabric((keep) => {
  Object.defineProperty(getFabricUIManager(), 'registerEventHandler', { value: keep })
})
TurboModuleRegistry.get('RNSModule')

class Surface {
  private host: Host | null = null
  private engine: Engine | null = null
  private broken = false
  private kept: string | null = null
  private readonly phone = new Phone(services)

  constructor(
    private readonly rootTag: number,
    private source: AppSource,
  ) {
    this.start(null)
  }

  get stats(): SurfaceStats | undefined {
    return this.host && this.engine ? { engine: this.engine.kind, ...this.host.stats } : undefined
  }

  private start(state: string | null, root: Root | null = null): void {
    this.broken = false
    if (this.source.error) return this.show('Your Blood code does not compile', this.source.error)
    try {
      const engine = openEngine(this.source)
      if (state !== null) engine.load(state)
      this.engine = engine
      this.phone.assets = this.source.assets ?? {}
      this.host = new Host(this.rootTag, engine, this.phone, (error) => this.fail(error), root)
      this.host.start()
    } catch (error) {
      this.fail(error as Error)
    }
  }

  private fail(error: Error): void {
    this.broken = true
    console.error(error)
    if (__DEV__) this.show('Your app stopped', error.message)
  }

  private show(title: string, message: string): void {
    this.host?.stop()
    this.host = null
    showProblem(fabric, this.rootTag, title, message, android)
  }

  swap(source: AppSource): void {
    if (!this.broken && this.host) {
      try {
        this.kept = this.engine?.save() ?? null
      } catch {
        this.kept = null
      }
    }
    this.source = source
    if (source.error) return this.show('Your Blood code does not compile', source.error)
    const root = this.host?.root ?? null
    this.host?.stop()
    this.start(this.kept, root)
  }

  stop(): void {
    this.host?.stop()
    this.host = null
  }
}

function openEngine(source: AppSource): Engine {
  const choice = source.engine ?? 'auto'
  if (choice === 'native' || (choice === 'auto' && !__DEV__)) {
    const native = requireOptionalNativeModule<NativeApp>('BloodNative')
    if (native?.hash && native.hash === source.hash) return new NativeEngine(native)
  }
  const open = source.open ?? (source.code ? (new Function(source.code) as () => CompiledApp) : null)
  if (!open) throw new Error('This bundle carries no JavaScript copy of the Blood code, and the native library in this app was built from other code. Build the app again.')
  return new CompiledEngine(open(), 'javascript')
}

const surfaces = new Map<number, Surface>()
let current: AppSource | null = null

function stopSurface(rootTag: number): void {
  surfaces.get(rootTag)?.stop()
  surfaces.delete(rootTag)
}

function followStops(): void {
  const scope = globalThis as unknown as Record<string, unknown>
  const before = scope.RN$stopSurface as ((surfaceId: number) => void) | undefined
  scope.RN$stopSurface = (surfaceId: number) => {
    stopSurface(surfaceId)
    before?.(surfaceId)
  }
}

export function run(source: AppSource): void {
  const first = current === null
  current = source
  if (!first) {
    for (const surface of surfaces.values()) surface.swap(source)
    return
  }
  followStops()
  AppRegistry.registerRunnable('main', (parameters: { rootTag: unknown }) => {
    const rootTag = Number(parameters.rootTag)
    stopSurface(rootTag)
    surfaces.set(rootTag, new Surface(rootTag, current!))
  })
}

export interface SurfaceStats extends Stats {
  engine: Engine['kind']
}

export function stats(): SurfaceStats | undefined {
  for (const surface of surfaces.values()) return surface.stats
  return undefined
}
