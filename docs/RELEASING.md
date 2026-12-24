# Releasing

Nothing has been released yet. This is the plan for the first version and the ones after it.

Two packages go out together, with one version number:

| Package | From | What it is |
| --- | --- | --- |
| `blood-native` | `packages/blood-native` | The library: Blood sources, the host, the Expo module and the `blood-native` command |
| `@blood-native/template` | `template` | The app `create-expo-app --template` copies |

`npm pack` in `packages/blood-native` copies the Blood sources, the template, the licence and the README into the package and removes them again. `scripts/pack.mjs` does it.

## Once, before the first release

1. Make the repository public, so that the links on npm work, and turn on private vulnerability reporting in its settings. `SECURITY.md` points there. `assets/social.png` is the picture for its social preview.
2. Own the names: `blood-native` and the `@blood-native` organization on npm.
3. Publish the first version by hand. Then set up trusted publishing for both packages, so that no npm token is stored anywhere.

## Each release

1. `npm test` and `npm run check` pass.
2. Set the version in both `package.json` files, in the template's dependency on `blood-native`, and in `android/build.gradle`.
3. Build Pint for release on both systems and use it: `npx expo run:ios --configuration Release` and `npx expo run:android --variant release` in `examples/pint`.
4. `npm pack --dry-run` in both folders, and read the file list.
5. `npm publish --access public` in both folders.
6. Make an app from npm in an empty folder with `npx create-expo-app@latest my-app --template @blood-native/template`, run its tests, and open it in Expo Go.
7. Tag the commit and write the release notes: what changed for someone with an app, and what they have to do.

## Versions

Below 1.0 a breaking change raises the middle number. Say which Blood version a release was tested with, because Blood itself still changes without notice.
