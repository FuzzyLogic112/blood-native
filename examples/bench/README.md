# Bench

The same screens in Blood Native and in React Native, timed by the same code.

```sh
cd examples/bench
npm run measure    # hands out the tests and prints the results, leave it open
npm run ios        # in a second terminal: a release build on a simulator
```

All of it takes about half an hour. `npm run measure -- search,grid 3` runs two of the tests, three times each. The tests are `long`, `search`, `grid`, `table` and `counts`. `npm run measure -- results/2026-12-24.jsonl` prints the numbers of this page.

## Results

iPhone 18 Pro simulator with iOS 27.2 on an M4 Mac, 24 December 2026. Release builds with Blood 0.0.20, React Native 0.88.2 and React 19.3.0. The middle of 5 runs, the best in bold.

**`long`: a list of 10,000 rows**

| | Blood Native | React Native, `memo` | React Compiler | Tuned by hand |
| --- | --- | --- | --- | --- |
| Create | 28.5 ms | 28.1 ms | **25.9 ms** | 33.5 ms |
| Replace all rows | **25.6 ms** | 47.2 ms | 47.9 ms | 32.1 ms |
| Change every 10th row | **6.0 ms** | 19.4 ms | 23.0 ms | 9.0 ms |
| Select a row | **2.1 ms** | 16.7 ms | 17.9 ms | 4.2 ms |
| Swap two rows | **4.1 ms** | 21.7 ms | 22.2 ms | 6.7 ms |
| Remove a row | 16.8 ms | 31.1 ms | 28.7 ms | **10.4 ms** |
| Add 1,000 rows | **2.3 ms** | 8.8 ms | 9.7 ms | 3.5 ms |
| Clear | 6.1 ms | **3.8 ms** | 4.1 ms | 7.3 ms |

**`search`: type one letter, rank all names, show the best 20**

| | Blood Native | React Native, `memo` | React Compiler |
| --- | --- | --- | --- |
| 2,000 names | **4.7 ms** | 12.6 ms | 12.2 ms |
| 10,000 names | **4.9 ms** | 34.1 ms | 32.7 ms |
| 50,000 names | **7.2 ms** | 93.7 ms | 93.4 ms |

**`grid`: cells that change their color in every frame**

| | Blood Native | React Native, `memo` | React Compiler | Tuned by hand |
| --- | --- | --- | --- | --- |
| 1,000 cells | 59 fps | 59 fps | 59 fps | 59 fps |
| 2,000 cells | **59 fps** | 48 fps | 45 fps | 50 fps |
| 3,480 cells | **59 fps** | 26 fps | 25 fps | 29 fps |
| 6,000 cells | **23 fps** | 15 fps | 14 fps | 16 fps |

**`table`: 1,000 rows in a plain scroll view, 2 runs**

| | Blood Native | React Native, `memo` | React Compiler |
| --- | --- | --- | --- |
| Create | **304.8 ms** | 371.2 ms | 375.5 ms |
| Replace all rows | **879.7 ms** | 968.0 ms | 996.9 ms |
| Change every 10th row | **35.5 ms** | 46.0 ms | 43.1 ms |
| Select a row | **16.1 ms** | 18.9 ms | 26.8 ms |
| Swap two rows | **653.2 ms** | 662.8 ms | 674.3 ms |
| Remove a row | 59.7 ms | 58.1 ms | **54.9 ms** |
| Add 1,000 rows | **214.9 ms** | 386.8 ms | 298.3 ms |
| Clear | **582.7 ms** | 597.5 ms | 599.3 ms |

**`counts`: texts that all change, 2 runs**

| | Blood Native | React Native, `memo` | React Compiler |
| --- | --- | --- | --- |
| 100 texts | **29.3 ms**, 59 fps | 32.9 ms, 59 fps | 34.8 ms, 59 fps |
| 250 texts | 44.3 ms, **18 fps** | 51.7 ms, 17 fps | **42.9 ms**, 15 fps |
| 500 texts | **79.0 ms**, 12 fps | 85.3 ms, 12 fps | 88.1 ms, 12 fps |

The numbers of Blood Native move more from run to run than the others. One more round later that day had 10.2 ms for create, 11.0 ms for replace and 1.3 ms for every 10th row, and the rest as above.

Blood Native is far ahead where the app's own code has a lot to do, and in lists, where few views change. Where the time goes to the native views, as in the last two tests, the two are close, because that part is the same code in both.

## What is measured

**Milliseconds** go from the start of an update until the main thread has the new views, has laid them out and is done. For React Native an update is `dispatch`, the reducer, the render and the commit. For Blood Native it is `on`, `draw`, the comparison and the calls to Fabric. Each number is the middle of 5 to 29 updates in a run, and then the middle of the runs.

**fps** are the frames per second that brought new views, while the app starts a new update in every frame for 3 or 4 seconds. The simulator draws 60 frames per second.

The updates of the lists are the ones of [js-framework-benchmark](https://github.com/krausest/js-framework-benchmark). The order of the four versions changes with every run.

## The four versions

- **Blood Native**, `src/main.blood`. The long list is a `v.list`.
- **`memo`**, `memo.js`. Every row, cell and text is in `memo`, and the long list is a `FlatList` with `getItemLayout`.
- **React Compiler**, `compiled.js`. The same code without `memo`, compiled by React Compiler.
- **Tuned by hand**, in `memo.js`. A window written for this list instead of `FlatList`, and cells with styles that are made once.

A row, a cell and a search result have the same views and styles in all four. The data is the same too: `src/main_tests.blood` checks the values that `data.js` gives.

## What is not

A real phone, Android and the start of the app. FlashList and LegendList. Memory, because the app only starts its code again between two runs and stays in the same process.
