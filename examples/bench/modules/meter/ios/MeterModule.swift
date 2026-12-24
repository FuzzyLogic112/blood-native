import ExpoModulesCore
import QuartzCore
import UIKit

final class Meter: NSObject {
  static let shared = Meter()

  private let lock = NSLock()
  private var from: CFTimeInterval = 0
  private var mounted: CFTimeInterval = 0
  private var shown: CFTimeInterval = 0
  private var waiting: Promise?
  private var link: CADisplayLink?
  private var linkFrom: CFTimeInterval = 0
  private var last: CFTimeInterval = 0
  private var ticks = 0
  private var fresh = 0
  private var mounts = 0
  private var changed = false
  private var gaps: [Double] = []

  func install() {
    guard let type = NSClassFromString("RCTSurfacePresenter") else { return }
    let name = NSSelectorFromString("mountingManager:didMountComponentsWithRootTag:")
    guard let method = class_getInstanceMethod(type, name) else { return }
    typealias Call = @convention(c) (AnyObject, Selector, AnyObject, Int) -> Void
    let original = unsafeBitCast(method_getImplementation(method), to: Call.self)
    let block: @convention(block) (AnyObject, AnyObject, Int) -> Void = { me, manager, tag in
      original(me, name, manager, tag)
      Meter.shared.didMount()
    }
    method_setImplementation(method, imp_implementationWithBlock(block))
    let observer = CFRunLoopObserverCreateWithHandler(nil, CFRunLoopActivity.beforeWaiting.rawValue, true, CFIndex.max) { _, _ in
      Meter.shared.settled()
    }
    CFRunLoopAddObserver(CFRunLoopGetMain(), observer, .commonModes)
  }

  func begin() {
    lock.lock()
    mounted = 0
    shown = 0
    from = CACurrentMediaTime()
    lock.unlock()
  }

  private func didMount() {
    lock.lock()
    if from > 0 && mounted == 0 { mounted = CACurrentMediaTime() }
    mounts += 1
    changed = true
    lock.unlock()
  }

  private func settled() {
    lock.lock()
    guard mounted > 0 && shown == 0 else { return lock.unlock() }
    shown = CACurrentMediaTime()
    let promise = waiting
    let answer = result()
    waiting = nil
    lock.unlock()
    promise?.resolve(answer)
  }

  private func result() -> [Double] { [(mounted - from) * 1000, (shown - from) * 1000] }

  func wait(_ promise: Promise) {
    lock.lock()
    if shown > 0 {
      let answer = result()
      lock.unlock()
      return promise.resolve(answer)
    }
    waiting = promise
    lock.unlock()
  }

  func watch() {
    link?.invalidate()
    ticks = 0
    fresh = 0
    mounts = 0
    changed = false
    gaps = []
    last = 0
    linkFrom = CACurrentMediaTime()
    link = CADisplayLink(target: self, selector: #selector(tick))
    link?.preferredFrameRateRange = CAFrameRateRange(minimum: 60, maximum: 120, preferred: 120)
    link?.add(to: .main, forMode: .common)
  }

  @objc private func tick(_ link: CADisplayLink) {
    let now = CACurrentMediaTime()
    if last > 0 { gaps.append((now - last) * 1000) }
    last = now
    ticks += 1
    if changed { fresh += 1 }
    changed = false
  }

  func unwatch() -> [String: Any] {
    link?.invalidate()
    link = nil
    return ["seconds": CACurrentMediaTime() - linkFrom, "ticks": ticks, "fresh": fresh, "mounts": mounts, "gaps": gaps]
  }

  func count() -> Int {
    lock.lock()
    defer { lock.unlock() }
    return mounts
  }
}

private func windows() -> [UIWindow] {
  UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.windows }.flatMap { $0 }
}

private func views(_ view: UIView) -> Int { view.subviews.reduce(1) { $0 + views($1) } }

public final class MeterModule: Module {
  private static var installed = false

  public func definition() -> ModuleDefinition {
    Name("Meter")

    OnCreate {
      if !MeterModule.installed {
        MeterModule.installed = true
        DispatchQueue.main.async { Meter.shared.install() }
      }
    }

    Function("begin") { Meter.shared.begin() }
    AsyncFunction("shown") { (promise: Promise) in Meter.shared.wait(promise) }
    AsyncFunction("watch") { Meter.shared.watch() }.runOnQueue(.main)
    AsyncFunction("unwatch") { () -> [String: Any] in Meter.shared.unwatch() }.runOnQueue(.main)
    Function("mounts") { () -> Int in Meter.shared.count() }
    AsyncFunction("views") { () -> Int in windows().reduce(0) { $0 + views($1) } }.runOnQueue(.main)
  }
}
