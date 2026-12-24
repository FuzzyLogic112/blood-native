# Architecture

React Native's renderer is not tied to React. Fabric offers a small API on `global.nativeFabricUIManager`: create a node, clone it with other props or children, commit a tree. React's reconciler is one client of that API. [ng-native](https://github.com/coralogix/ng-native) showed that Angular can be another. Here the client is a Blood program. `react-native` and `expo` stay normal, unmodified dependencies.

```
your app          State, Msg, on, draw                      src/*.blood
      ↓  views, commands
native            tree, diff, presses, springs, timers      blood/native
      ↓  a list of operations, 32-bit words
host              decodes them, calls Fabric                packages/blood-native/src
      ↓  global.nativeFabricUIManager
Fabric, Yoga, iOS and Android views
```

## One step

Everything that happens reaches Blood through one function, `bn_step(input) -> output`. Both sides are lists of 32-bit words.

1. The phone reports something: a touch, a scroll, typed text, a timer, an answer from a module. The host writes it into the input with the time and the time zone.
2. Blood finds the view it belongs to and the message that view declared, and calls `on`. Commands from `on` are kept for step 5.
3. If anything changed, Blood calls `draw`, which fills a new tree of views.
4. The new tree is compared with the last one. Views match by path and native type. The result is a list of creates, clones and drops, children before parents, with one commit at the end. No change means no commit.
5. The operations, the commands and the changes to timers and requests go out. The host runs them in order.

The host keeps an array of Fabric nodes by number and knows nothing about the app. It has no diff and no layout of its own.

### Text and answers

A tap sends a message that was already made while drawing. A typed text can't be made ahead, so `v.field` takes a closure. When text arrives, `draw` runs once more in a mode where it only looks for that field and calls its closure. Branches that don't lead to the field are skipped. Answers from `v.fetch` and `v.call` work the same way. This is why `draw` must only read.

### Fields and switches

Native text fields own their text. Blood counts the field's edits, as React Native does, and sends its own text only when the state holds something else than what was typed. Switches and pull to refresh are set back the same way when `on` refuses a change.

## Three engines, one host

The same Blood sources are compiled in three ways, and all of them speak the words above.

| Engine | Made by | Used for |
| --- | --- | --- |
| JavaScript | `blood build` to WebAssembly, then `wasm2js` | Expo Go, development, hot reload, and updates sent over the air |
| Native | `blood build` to a static library (iOS) or a shared library (Android) | Release builds |
| WebAssembly | `blood build`, with a small DOM renderer as the host | `blood-native web`, the browser preview |

**Why JavaScript at all.** Hermes doesn't run WebAssembly, and Expo Go can't load your machine code. `wasm2js` turns the module into plain JavaScript, which runs in both. It is slower, and fine for writing an app.

**Which one runs.** The bundle and the native library both carry a hash of the Blood sources. In a release build the native library runs if the two hashes are equal. After an update over the air they are not, and the JavaScript copy in the bundle runs. `"engine"` in `package.json` can leave one of them out.

## Building

- `metro.js` wraps the Metro config. It compiles `src/` when a `.blood` file is saved and writes `.blood-native/app.js`. Metro sees one changed module and sends it to the phone.
- `app.plugin.js` is the Expo config plugin. It raises the minimum versions to iOS 17 and Android 9, because Blood's libraries need them.
- On iOS a CocoaPods script phase builds the static library before the app is compiled. On Android a Gradle task does the same before the native libraries are merged.
- `.blood-native/` in an app holds a copy of the library's Blood sources and a small generated package, `bn_host`, which exports the C functions. `workspace.blood` ties them to `src/`, so `blood check` and editors work.

**Hot reload.** The new module calls `run` again. The host asks the old engine for its state as JSON, starts the new engine, gives it the state and draws. The root view, the screen edges and the keyboard state are kept, so nothing blinks. If the state no longer fits, the app starts fresh. If the code doesn't compile, the phone shows the compiler's message until it does.

## Rules

Breaking one of these breaks the design.

- **React never renders.** The app registers itself with `AppRegistry.registerRunnable`. React components can't be used. Native modules can. Another library's native view needs an entry in `scripts/names.mjs` and a function on `View`.
- **At most one commit per step, and none without a change.** A scroll reports many times per second and most of those reports change nothing.
- **`draw` only reads.** It runs more often than the screen changes.
- **The host decides nothing.** A new behaviour goes into Blood, where all three engines and the tests get it.
- **The words are a contract.** `blood/native/wire.blood` and `src/host.ts` list the same operations with the same numbers. `testing.blood` reads them too.
- **View and prop names are React Native's.** They live in `names.blood`, which `npm run names` writes from one list in `scripts/names.mjs`.
- **Versions follow the Expo SDK.** `npx expo install --check` is the authority.
- **An event handle must be held.** Fabric keeps a view's handle weakly. The host holds one per node, or taps stop after a garbage collection.

## What Blood means here

- A trap in a native library doesn't throw. The function returns zero and `blood_last_trap_msg()` has the reason. The host turns that into an error. In development it is shown on the phone, in release it is logged and the last screen stays.
- Blood is young and changes without notice. Pin the version you ship with.
