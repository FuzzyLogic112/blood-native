import ExpoModulesCore

final class BloodTrap: GenericException<String> {
  override var reason: String { "Blood trapped: \(param)" }
}

public final class BloodNativeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BloodNative")

    Constant("hash") { () -> String in
      var bytes = [UInt8](repeating: 0, count: 64)
      let size = Int(bn_hash(&bytes, bytes.count))
      return String(decoding: bytes.prefix(size), as: UTF8.self)
    }

    Function("open") { (out: Uint8Array) throws -> Int in
      try answer(bn_open(bytes(out), out.byteLength))
    }

    Function("step") { (lo: Int, hi: Int, input: Uint8Array, length: Int, out: Uint8Array) throws -> Int in
      try answer(bn_step(UInt32(lo), UInt32(hi), bytes(input), length, bytes(out), out.byteLength))
    }

    Function("rest") { (lo: Int, hi: Int, out: Uint8Array) throws -> Int in
      try answer(bn_rest(UInt32(lo), UInt32(hi), bytes(out), out.byteLength))
    }

    Function("save") { (lo: Int, hi: Int, out: Uint8Array) -> Int in
      Int(bn_save(UInt32(lo), UInt32(hi), bytes(out), out.byteLength))
    }

    Function("load") { (lo: Int, hi: Int, input: Uint8Array) -> Int in
      Int(bn_load(UInt32(lo), UInt32(hi), bytes(input), input.byteLength))
    }

    Function("close") { (lo: Int, hi: Int) -> Int in
      Int(bn_close(UInt32(lo), UInt32(hi)))
    }
  }
}

private func bytes(_ array: Uint8Array) -> UnsafeMutablePointer<UInt8> {
  array.rawPointer.assumingMemoryBound(to: UInt8.self)
}

private func answer(_ value: UInt32) throws -> Int {
  guard value != 0 else {
    throw BloodTrap(blood_last_trap_msg().map { String(cString: $0) } ?? "no message")
  }
  return Int(value)
}
