# Security policy

Please report a vulnerability privately, not in a public issue: open the repository's Security tab and choose "Report a vulnerability". Say what you found, how to reproduce it, and which version and system you used. You'll get a reply within a few days.

## Before you build on it

- Blood is pre-alpha. Its authors say that the ownership checker has known gaps and that its cryptography has not been audited. An app built with Blood Native inherits that. Don't use it for anything that has to be safe yet.
- An app runs its own code with the app's permissions. `v.call` and `cmds.call` can reach every native module in the app by name, so never build a module or method name from data that came from outside.
- `cmds.save` writes a plain file in the app's folder. Keep passwords and tokens in the system's keychain, with a module made for it such as `expo-secure-store`.

## In scope

- The host, the Expo module or the library reading or writing memory they shouldn't.
- The tools (`blood-native`, the Metro wrapper, the build scripts) running commands or touching files outside the project.
- The browser preview serving files outside the app.
- A package on npm that doesn't match the source.
