import { Output, type Writer } from './wire'

export interface Engine {
  readonly kind: 'native' | 'javascript' | 'wasm'
  step(input: Writer, output: Output): Output
  save(): string | null
  load(state: string): boolean
  close(): void
}

export interface CompiledApp {
  memory: { buffer: ArrayBuffer }
  __wasm_call_ctors(): void
  blood_alloc(size: number, align: number): number
  blood_free(pointer: number, size: number): void
  __blood_last_trap_ptr?(): number
  bn_open(out: number, outLength: number): number
  bn_step(lo: number, hi: number, input: number, inputLength: number, out: number, outLength: number): number
  bn_rest(lo: number, hi: number, out: number, outLength: number): number
  bn_save(lo: number, hi: number, out: number, outLength: number): number
  bn_load(lo: number, hi: number, input: number, inputLength: number): number
  bn_close(lo: number, hi: number): number
}

export interface NativeApp {
  readonly hash: string
  open(out: Uint8Array): number
  step(lo: number, hi: number, input: Uint8Array, length: number, out: Uint8Array): number
  rest(lo: number, hi: number, out: Uint8Array): number
  save(lo: number, hi: number, out: Uint8Array): number
  load(lo: number, hi: number, input: Uint8Array): number
  close(lo: number, hi: number): number
}

const START = 64 * 1024

function readAscii(bytes: Uint8Array, size: number): string {
  let text = ''
  for (let i = 0; i < size; i++) text += String.fromCharCode(bytes[i])
  return text
}

function writeAscii(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
  return bytes
}

export class NativeEngine implements Engine {
  readonly kind = 'native'
  private readonly lo: number
  private readonly hi: number

  constructor(private readonly app: NativeApp) {
    const box = new Uint32Array(2)
    app.open(new Uint8Array(box.buffer))
    this.lo = box[0]
    this.hi = box[1]
  }

  step(input: Writer, output: Output): Output {
    let target = output
    let size = this.app.step(this.lo, this.hi, input.bytes, input.length * 4, target.bytes)
    if (size > target.bytes.length) {
      target = new Output(size * 2)
      size = this.app.rest(this.lo, this.hi, target.bytes)
    }
    target.begin(size)
    return target
  }

  save(): string | null {
    let bytes = new Uint8Array(START)
    let size = this.app.save(this.lo, this.hi, bytes)
    if (size > bytes.length) {
      bytes = new Uint8Array(size)
      size = this.app.save(this.lo, this.hi, bytes)
    }
    return size ? readAscii(bytes, size) : null
  }

  load(state: string): boolean {
    return this.app.load(this.lo, this.hi, writeAscii(state)) !== 0
  }

  close(): void {
    this.app.close(this.lo, this.hi)
  }
}

export class CompiledEngine implements Engine {
  private input = 0
  private inputSize = START
  private output = 0
  private outputSize = START * 2
  private lo = 0
  private hi = 0

  constructor(
    private readonly app: CompiledApp,
    readonly kind: 'javascript' | 'wasm',
  ) {
    app.__wasm_call_ctors()
    this.input = app.blood_alloc(this.inputSize, 16) >>> 0
    this.output = app.blood_alloc(this.outputSize, 16) >>> 0
    this.guard(() => app.bn_open(this.output, 8))
    const words = new Uint32Array(app.memory.buffer, this.output, 2)
    this.lo = words[0]
    this.hi = words[1]
  }

  private guard<T>(run: () => T): T {
    try {
      return run()
    } catch (error) {
      throw new Error(this.trapMessage() ?? String((error as Error)?.message ?? error))
    }
  }

  private trapMessage(): string | null {
    const at = this.app.__blood_last_trap_ptr?.() ?? 0
    if (!at) return null
    const bytes = new Uint8Array(this.app.memory.buffer)
    let text = ''
    for (let i = at >>> 0; bytes[i] && text.length < 400; i++) text += String.fromCharCode(bytes[i])
    return text ? `Blood trapped: ${text}` : null
  }

  private put(source: Uint8Array): void {
    if (source.length > this.inputSize) {
      this.app.blood_free(this.input, this.inputSize)
      this.inputSize = source.length * 2
      this.input = this.app.blood_alloc(this.inputSize, 16) >>> 0
    }
    new Uint8Array(this.app.memory.buffer).set(source, this.input)
  }

  private grow(size: number): void {
    this.app.blood_free(this.output, this.outputSize)
    this.outputSize = size * 2
    this.output = this.app.blood_alloc(this.outputSize, 16) >>> 0
  }

  step(input: Writer, output: Output): Output {
    this.put(input.bytes.subarray(0, input.length * 4))
    let size = this.guard(() =>
      this.app.bn_step(this.lo, this.hi, this.input, input.length * 4, this.output, this.outputSize),
    )
    if (size > this.outputSize) {
      this.grow(size)
      size = this.app.bn_rest(this.lo, this.hi, this.output, this.outputSize)
    }
    const length = size & ~3
    const target = length > output.bytes.length ? new Output(length * 2) : output
    target.bytes.set(new Uint8Array(this.app.memory.buffer, this.output, length))
    target.begin(length)
    return target
  }

  save(): string | null {
    let size = this.app.bn_save(this.lo, this.hi, this.output, this.outputSize)
    if (size > this.outputSize) {
      this.grow(size)
      size = this.app.bn_save(this.lo, this.hi, this.output, this.outputSize)
    }
    if (!size) return null
    return readAscii(new Uint8Array(this.app.memory.buffer, this.output, size), size)
  }

  load(state: string): boolean {
    const bytes = writeAscii(state)
    this.put(bytes)
    return this.app.bn_load(this.lo, this.hi, this.input, bytes.length) !== 0
  }

  close(): void {
    this.app.bn_close(this.lo, this.hi)
  }
}
