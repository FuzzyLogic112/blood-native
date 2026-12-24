import { existsSync, readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
import { transformSync } from 'esbuild'

const stand: Record<string, string> = {
  'react-native': './react-native.mts',
  'blood-native/react-events': './react-native.mts',
  expo: './expo.mts',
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
    const { code } = transformSync(readFileSync(fileURLToPath(url), 'utf8'), { loader: 'ts', format: 'esm' })
    return { format: 'module', source: code, shortCircuit: true }
  },
})
