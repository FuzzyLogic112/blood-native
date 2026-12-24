<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo.svg" width="460" alt="Blood Native">
  </picture>
</h1>

<p align="center"><b>Write iOS and Android apps in Blood. Real native views, run with Expo.</b></p>

<p align="center">
<a href="#license"><img src="https://img.shields.io/badge/license-MIT-C4122F?style=flat&labelColor=16090C" alt="MIT license"></a>
<a href="https://blood-lang.org"><img src="https://img.shields.io/badge/Blood-0.0.20-C4122F?style=flat&labelColor=16090C" alt="Blood 0.0.20"></a>
<a href="https://docs.expo.dev"><img src="https://img.shields.io/badge/Expo_SDK-58-C4122F?style=flat&labelColor=16090C" alt="Expo SDK 58"></a>
<a href="#where-it-runs"><img src="https://img.shields.io/badge/iOS_17%2B,_Android_9%2B-C4122F?style=flat" alt="iOS 17 and later, Android 9 and later"></a>
<a href="#limits"><img src="https://img.shields.io/badge/status-early_alpha-C4122F?style=flat&labelColor=16090C" alt="Early alpha"></a>
</p>

[Blood](https://blood-lang.org) is a young compiled language. Blood Native draws a Blood program straight onto React Native's Fabric renderer, so your screen is made of real iOS and Android views and React is never in the render path. You create, run, hot reload and build the app with Expo.

<table>
<tr>
<td width="33%" valign="top">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="docs/assets/pint-home-dark.png">
<img src="docs/assets/pint-home.png" width="250" alt="Pint, a blood donation diary, on Android: a blood bag, the days until the next donation and the list of past ones">
</picture><br>
<b>Pint</b><br>
A donation diary with screens, a sheet, a form and springs. The whole app is Blood.<br>
<a href="examples/pint">See the code</a>
</td>
<td width="33%" valign="top">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="docs/assets/pint-log-dark.png">
<img src="docs/assets/pint-log.png" width="250" alt="The sheet for a new donation, with the keyboard open">
</picture><br>
<b>Native parts</b><br>
The sheet, the text field and the switch are real controls, not drawings of them.<br>
<a href="docs/GUIDE.md#screens">Screens in the guide</a>
</td>
<td width="33%" valign="top">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="docs/assets/news-dark.png">
<img src="docs/assets/news.png" width="250" alt="A news reader with a long list of stories">
</picture><br>
<b>News</b><br>
500 stories in one list. Only the rows on screen exist, and only they ask for data.<br>
<a href="examples/news">See the code</a>
</td>
</tr>
</table>

[Start](#start) · [An app](#an-app) · [Hot reload](#hot-reload) · [What you get](#what-you-get) · [Where it runs](#where-it-runs) · [How it works](#how-it-works) · [Limits](#limits) · [Guide](docs/GUIDE.md)

## Start

You need [Node](https://nodejs.org) 22.13 or newer, [Blood](https://blood-lang.org), and a clang that can write WebAssembly (`brew install llvm lld`, or the NDK from Android Studio).

To build your own copy of the app instead of using Expo Go, you also need Xcode or Android Studio.

Blood Native isn't on npm yet, so make your app from this repository:

```sh
git clone https://github.com/erkamyaman/blood-native
cd blood-native && npm install
node packages/blood-native/bin/blood-native.mjs doctor
node packages/blood-native/bin/blood-native.mjs new ../my-app
```

`doctor` checks your tools and says what is missing. `new` writes the app and installs its packages. Then start it:

```sh
cd ../my-app
npx expo start
```

Scan the QR code with Expo Go, or press `i` or `a` for a simulator. The app is `src/main.blood`.

[Guide](docs/GUIDE.md) · [For coding agents](template/AGENTS.md) · [Architecture](docs/ARCHITECTURE.md)

## An app

```blood
namespace app

@derive(Eq, std.Json)
pub struct State { pints: u64 = 0 }

@derive(Eq)
pub enum Msg { Give }

const BUTTON: native.Style = native.Style {
    padding: 16.0, radius: 14.0, press_scale: 0.97
    background: native.rgb(0xC4122F), color: native.WHITE
}

pub fn on(mut s: State, move msg: Msg, mut cmds: native.Cmds<Msg>) {
    match move msg {
        .Give => {
            s.pints += 1
            cmds.haptic(.Success)
        }
    }
}

pub fn draw(s: State, mut v: native.View<Msg>) {
    let size = v.spring("size", 90.0 + s.pints.to_f32() * 10.0, native.BOUNCY)
    v.col("page", native.Style { flex: 1.0, justify: .Center, padding: 24.0, gap: 16.0 }) { v =>
        v.text("count", "${s.pints}", native.Style { font_size: size, weight: .Bold })
        v.text("label", "pints given", native.Style { font_size: 20.0 })
        v.button("give", "Give a pint", .Give, BUTTON)
    }
}
```

`State` is what the app remembers, `Msg` is what can happen, `on` changes the state and `draw` describes the screen. There are no hooks, no JSX and no JavaScript to write. Text without a color is black, or white in dark mode.

Its test runs on your computer, without a phone:

```blood
test "giving a pint counts it" {
    let t = native.Test.open<State, Msg>(State {}, draw, on)
    t.tap("page/give")
    assert t.text("page/count") == "1"
    assert t.called("haptics", "play") == "[\"success\"]"
}
```

## Hot reload

<p align="center">
  <img src="docs/assets/hot-reload.gif" width="880" alt="A title and a color are changed in the code. The phone follows after each save and the count stays at 3.">
</p>

Save a `.blood` file and the phone follows, with its state kept. In Expo Go on an Android emulator that took 0.9 to 1.5 seconds from the save to the screen. If the code doesn't compile, the phone shows the file, the line and the message until it does.

## What you get

- **Native views.** Text, images, scroll views, long lists, fields, switches, pull to refresh and spinners. A step sends only what changed.
- **Native screens.** Stacks, headers, modals and sheets with the system's own back gesture. A screen is open because you draw it.
- **Layout and style as values.** Flexbox, gradients, shadows and dark mode. A misspelled style is a compile error.
- **Requests and timers that clean up.** They live as long as you draw them. A row that scrolls away stops its request.
- **Expo modules by name.** `v.call("power", "ExpoBattery", "getBatteryLevelAsync", "[]")`, without glue code.
- **Motion in Blood.** Springs run in your compiled code, frame by frame, and follow "Reduce motion".
- **Tests without a phone.** Tap, type, answer a request, let time pass, and read the screen.
- **A browser preview.** `npm run web` opens the same app in a browser.

| Your question | Answer |
| --- | --- |
| Do I need to know React Native? | No. Its layout documentation helps, because the style names are nearly the same. |
| Can I use React components? | No. React never runs. Expo's native modules work. |
| Which apps should I read first? | [`counter`](examples/counter) is 34 lines, [`news`](examples/news) is 161, [`pint`](examples/pint) is 512. |
| Can my coding agent write this? | Every new app has an [`AGENTS.md`](template/AGENTS.md) that explains Blood and this library. |
| Do I need a Mac? | For iOS builds, yes. |

## Where it runs

What was tried so far, on one Mac:

| | Android | iOS |
| --- | --- | --- |
| Expo Go | Emulator, Android 16: a new app, Pint, hot reload | Not tried yet |
| Release build | Emulator, Android 16: Pint, News and Counter as machine code | Pint builds for the simulator. **Not run yet.** |
| A real phone | Not tried yet | Not tried yet |

In the release build of Pint, the compiled app with its logic, view tree, diff and springs is a library of 378 KB. The rest of the 30 MB is React Native, Expo and the JavaScript copy.

## How it works

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/how-it-works-dark.svg">
    <img src="docs/assets/how-it-works-light.svg" width="880" alt="Your Blood code is compiled to JavaScript for Expo Go and hot reload, to machine code for iOS and Android builds, and to WebAssembly for a browser preview. The first two draw native views through Fabric.">
  </picture>
</p>

React Native's renderer isn't tied to React. Blood compares two versions of your screen and sends a short list of operations, and a small host passes them to the renderer. The idea comes from [ng-native](https://github.com/coralogix/ng-native), which does this for Angular.

Expo Go can't load your machine code, and its JavaScript engine has no WebAssembly. So in development your code becomes JavaScript. A release build uses the machine code. [The whole story](docs/ARCHITECTURE.md)

<details>
<summary>Commands</summary>

In an app:

| Command | What it does |
| --- | --- |
| `npm start` | Expo's development server, for Expo Go or your own build |
| `npm test` | The app's tests |
| `npm run web` | The app in a browser, reloads when you save |
| `npm run doctor` | Checks what your computer needs |
| `npx expo run:ios`, `npx expo run:android` | Builds and opens your own app |
| `npx blood-native export <folder>` | Writes the browser version to a folder |

In this repository, `npm test` runs all tests and `npm run check` checks the types. [Contributing](CONTRIBUTING.md) has the rest.

</details>

## Limits

- **It is an early alpha,** made on 24 December 2026. Names can change. Blood itself is pre-alpha and says so.
- **iOS builds, but nobody has seen it run yet.**
- **Android needs a 64-bit ARM phone** with Android 9 or later. iOS needs 17 or later.
- **Rows of a long list share one height.**
- **There are no tabs, drag gestures or video yet,** and no way to use another library's native view.
- **Updates over the air** were tried by swapping the bundle by hand, not with EAS Update.

## Security and privacy

No account and no telemetry. Your code and your app's data stay on your computer and your phone. Expo's own tools send usage data unless you set `EXPO_NO_TELEMETRY=1`.

Don't build something that has to be safe on this yet: [what to know first, and how to report a problem](SECURITY.md).

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) has the setup and the tests. Please read the [code of conduct](CODE_OF_CONDUCT.md).

<p align="center">Made in Türkiye 🇹🇷 by <a href="https://github.com/erkamyaman">erKam Yaman</a></p>

## License

[MIT](LICENSE)

Blood Native is an independent project. It is not made or endorsed by the authors of Blood, or by Expo, Meta or the authors of ng-native.

### No crypto token

Blood Native has no coin or token and never will. A token using its name or mine is not ours. Please don't buy it.
