import { existsSync, readFileSync } from 'node:fs'
import { registerHooks, stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'

const stand = {
  'react-native': './react-native.mjs',
  'blood-native/react-events': './react-native.mjs',
  expo: './expo.mjs',
}

registerHooks({
  resolve(name, context, next) {
    if (stand[name]) return { url: new URL(stand[name], import.meta.url).href, shortCircuit: true }
    if (name.startsWith('.') && context.parentURL) {
      const url = new URL(`${name}.ts`, context.parentURL)
      if (existsSync(fileURLToPath(url))) return { url: url.href, format: 'module', shortCircuit: true }
    }
    return next(name, context)
  },
  load(url, context, next) {
    if (!url.endsWith('.ts')) return next(url, context)
    const source = stripTypeScriptTypes(readFileSync(fileURLToPath(url), 'utf8'), { mode: 'transform' })
    return { format: 'module', source, shortCircuit: true }
  },
})
