package dev.bloodnative

import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.typedarray.Uint8Array
import java.nio.ByteBuffer

class BloodTrap(message: String) : CodedException("Blood trapped: $message")

internal object Blood {
  val loaded = try {
    System.loadLibrary("bloodapp")
    System.loadLibrary("bloodnative")
    true
  } catch (_: UnsatisfiedLinkError) {
    false
  }

  external fun hash(): String
  external fun trap(): String
  external fun open(out: ByteBuffer): Long
  external fun step(lo: Long, hi: Long, input: ByteBuffer, length: Int, out: ByteBuffer): Long
  external fun rest(lo: Long, hi: Long, out: ByteBuffer): Long
  external fun save(lo: Long, hi: Long, out: ByteBuffer): Long
  external fun load(lo: Long, hi: Long, input: ByteBuffer): Long
  external fun close(lo: Long, hi: Long): Long
}

class BloodNativeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("BloodNative")

    Constant("hash") { if (Blood.loaded) Blood.hash() else "" }

    Function("open") { out: Uint8Array ->
      answer(Blood.open(out.toDirectBuffer()))
    }

    Function("step") { lo: Long, hi: Long, input: Uint8Array, length: Int, out: Uint8Array ->
      answer(Blood.step(lo, hi, input.toDirectBuffer(), length, out.toDirectBuffer()))
    }

    Function("rest") { lo: Long, hi: Long, out: Uint8Array ->
      answer(Blood.rest(lo, hi, out.toDirectBuffer()))
    }

    Function("save") { lo: Long, hi: Long, out: Uint8Array ->
      Blood.save(lo, hi, out.toDirectBuffer())
    }

    Function("load") { lo: Long, hi: Long, input: Uint8Array ->
      Blood.load(lo, hi, input.toDirectBuffer())
    }

    Function("close") { lo: Long, hi: Long ->
      Blood.close(lo, hi)
    }
  }

  private fun answer(value: Long): Long {
    if (value == 0L) throw BloodTrap(Blood.trap())
    return value
  }
}
