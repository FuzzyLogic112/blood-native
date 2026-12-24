# AGENTS.md

This is the Blood Native workspace: apps written in Blood that render real iOS and Android views through React Native's Fabric renderer, built and run with Expo. React is never in the render path.

`template/AGENTS.md` is a different file. It ships with new apps and is about using the library, not about working on it.

## Read before a change

- [Architecture](docs/ARCHITECTURE.md): the rules the design depends on. A change that would break one needs a different approach, not an exception.
- [Words](docs/CONTEXT.md): use its terms (state, message, draw, step, operation, command, host, engine).
- [Contributing](CONTRIBUTING.md): setup, and where tests live.
- `blood guide` and `blood guide std`: the language. It is young, so check the guide rather than memory.

## Where things are

| Folder | What |
| --- | --- |
| `blood/native` | The library in Blood: views, diff, presses, springs, screens, and `Test` |
| `packages/blood-native/src` | The host: decodes operations and calls Fabric |
| `packages/blood-native/web` | The browser preview's host |
| `packages/blood-native/tools`, `bin`, `metro.js` | Compiling, the `blood-native` command, Metro |
| `packages/blood-native/ios`, `android` | The Expo module around the native library |
| `template` | What a new app starts as |
| `examples` | `tour` (one feature per page), `pint` (a full app), `news` (requests and a long list), `counter`, `speed` and `bench` (measured against React Native) |

## Commands

```sh
npm install
npm test               # everything below, about a minute
npm run test:blood     # the library, in Blood
npm run test:host      # the compiled template and examples on a fake Fabric, in Node
npm run test:examples  # each app's own tests
npm run test:docs      # the Blood examples in the docs
npm run check          # TypeScript
npm run names          # writes blood/native/names.blood after a change to scripts/names.mjs
```

## Rules that are easy to get wrong

- **Behaviour goes into Blood, not into the host.** The host only decodes. Whatever is decided there has to be written again for the browser and can't be tested in Blood.
- **Operations have the same numbers everywhere they are listed:** `wire.blood` writes them, `src/host.ts` and `testing.blood` read them.
- **iOS and Android are both checked.** Views, props and event names differ between them. A test opens the app with `Env { platform: .Android }` where they do.
- **A prop that goes away is sent as null.** Leaving it out keeps the old native value.
- **Test the change and its undoing:** a view that appears and goes, a request that is cancelled, a reload after an error.
- **A test must fail without the change it covers.** Take the change out once and look.
- **Files that tools write are not edited:** `.blood-native/`, `workspace.blood` in an app, `blood/native/names.blood`.
- **No comments in code.** Names and small functions carry the meaning, and reasons go into `docs/ARCHITECTURE.md`.
- **Writing is plain and short,** and claims only what was tried. Say which phone or simulator.
