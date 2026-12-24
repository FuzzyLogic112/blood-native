import './hooks.mjs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildScript, errorModule } from '../tools/compile.mjs'
import { openProject, repository, syncProject } from '../tools/project.mjs'
import { FakeFabric } from './fake-native.mjs'
import { fake } from './react-native.mjs'

export { fake }
export const wait = (ms) => new Promise((done) => setTimeout(done, ms))

export const files = new Map()
export const fileFaults = { write: null, move: null }

const packages = {
  'expo-file-system': {
    Paths: { document: 'documents' },
    File: class {
      constructor(...parts) {
        this.path = parts.join('/')
      }
      get exists() {
        return files.has(this.path)
      }
      textSync() {
        return files.get(this.path)
      }
      write(text) {
        if (fileFaults.write?.(this.path, text)) {
          files.set(this.path, text.slice(0, 5))
          throw new Error('Interrupted write')
        }
        files.set(this.path, text)
      }
      moveSync(destination, { overwrite = false } = {}) {
        if (!this.exists) throw new Error('Missing file')
        if (destination.exists && !overwrite) throw new Error('Destination exists')
        if (overwrite) files.delete(destination.path)
        if (fileFaults.move?.(this.path, destination.path)) throw new Error('Interrupted move')
        files.set(destination.path, files.get(this.path))
        files.delete(this.path)
        this.path = destination.path
      }
    },
  },
  'react-native-safe-area-context': { initialWindowMetrics: { insets: { top: 59, right: 0, bottom: 34, left: 0 } } },
}

const { run, stats } = await prepare()

async function prepare() {
  globalThis.__DEV__ = true
  globalThis.require = (name) => packages[name]
  globalThis.nativeFabricUIManager = new FakeFabric()
  globalThis.requestAnimationFrame = (frame) => setTimeout(frame, 4)
  return import('../src/index.ts')
}

function load(source) {
  const module = { exports: {} }
  new Function('require', 'module', 'exports', source)(() => ({ run }), module, module.exports)
}

export async function openExample(name, { os = 'ios' } = {}) {
  fake.os = os
  const project = openProject(join(repository, name))
  const { hash } = syncProject(project)
  await buildScript(project, { hash })
  const source = readFileSync(join(project.work, 'app.js'), 'utf8')
  load(source)
  fake.runnables.main({ rootTag: 1 })
  const fabric = globalThis.nativeFabricUIManager

  const holds = (node, text) => {
    const own = node.children.filter((child) => child.view === 'Paragraph')
    return own.some((child) => said(child) === text) || node.props.accessibilityLabel === text
  }
  const app = {
    fabric,
    source,
    stats,
    reload: (next = source) => load(next),
    breakWith: (message) => load(errorModule(message)),
    texts: () => fabric.text(),
    says: (text) => fabric.text().includes(text),
    node: (match) => fabric.find(match),
    async tap(text) {
      const node = fabric.find((each) => holds(each, text))
      if (!node) throw new Error(`Nothing to tap says ${JSON.stringify(text)}. On screen: ${fabric.text().join(' | ')}`)
      fabric.touch(node, 'topTouchStart')
      fabric.touch(node, 'topTouchEnd')
      await wait(20)
    },
    async type(text) {
      const field = fabric.find((each) => /TextInput$/.test(each.view))
      fabric.send(field, 'topChange', { text, eventCount: 1 })
      await wait(5)
    },
    async until(check, ms = 3000) {
      const end = Date.now() + ms
      while (!check()) {
        if (Date.now() > end) throw new Error(`Waited ${ms} ms. On screen: ${fabric.text().join(' | ')}`)
        await wait(10)
      }
    },
  }
  return app
}

function said(node) {
  if (node.view === 'RawText') return node.props.text
  return node.children.map(said).join('')
}

export const here = fileURLToPath(new URL('.', import.meta.url))
