# Speed

Measures the work for one update in Blood Native and in React Native, on the same screen: 500 rows in a plain scroll view.

```sh
cd examples/speed
npm run ios        # a release build, or npm run android
```

Each time you open the app it measures the next of four, and shows the medians after about 15 seconds:

1. Blood Native
2. React Native, rows in `memo`
3. React Native, plain rows
4. Blood Native as JavaScript, which is what Expo Go runs

| Update | How often |
| --- | --- |
| Open 500 rows on an empty page | 21 times |
| Change the number in 1 row | 100 times |
| Change the number in all 500 rows | 100 times |

The results of a release build on an iPhone 18 Pro simulator on an M4 Mac, the middle of three to six launches:

| | Open 500 rows | Change 1 row | Change all 500 rows |
| --- | --- | --- | --- |
| **Blood Native** | 12.8 ms | 5.9 ms | 8.4 ms |
| React Native, rows in `memo` | 21.1 ms | 8.3 ms | 18.6 ms |
| React Native, plain rows | 21.3 ms | 14.4 ms | 18.2 ms |
| Blood Native as JavaScript, as in Expo Go | 50.4 ms | 28.6 ms | 39.4 ms |

[`examples/bench`](../bench) has more: a long list, a search and moving cells.

**What is measured.** Time on the JavaScript thread, from the change until React Native has the new tree, with its layout done. For React Native that is `setState`, the render and the commit, up to `useLayoutEffect`. For Blood Native it is one step: `on`, `draw`, the comparison and the calls to Fabric. Every update waits until the one before it is on the screen.

**What is not.** Drawing the views and scrolling, which is the same native code in both. The start of the app, memory and a real phone.

**What varies.** One launch of six needed only 1.4 ms to change 1 row in Blood Native, the others 4.3 to 6.0 ms. React Native's renderer usually lays out all 500 rows again after such a change, and sometimes only the one. The other numbers stay within a tenth from launch to launch.

An app would use `v.list` or `FlatList` for 500 rows, and both draw only the ones on screen. This page draws all of them on purpose, to give the two enough to do.
