import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inRepository, repository } from './project.mjs'

const own = fileURLToPath(new URL('..', import.meta.url))

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
}

export function createApp(folder, { install, say }) {
  if (existsSync(folder) && readdirSync(folder).length) throw new Error(`${folder} is not empty.`)
  const slug = basename(folder).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-app'
  const id = slug.replace(/-/g, '')
  cpSync(join(inRepository ? repository : own, 'template'), folder, {
    recursive: true,
    filter: (path) => !/\/(LICENSE|node_modules|\.blood|\.blood-native|\.expo|workspace\.blood|package-lock\.json)$/.test(path),
  })
  renameSync(join(folder, 'gitignore'), join(folder, '.gitignore'))

  const manifest = readJson(join(folder, 'package.json'))
  manifest.name = slug
  manifest.version = '1.0.0'
  delete manifest.description
  delete manifest.license
  delete manifest.repository
  manifest.private = true
  manifest.dependencies['blood-native'] = inRepository ? packInto(folder) : `^${readJson(join(own, 'package.json')).version}`
  writeJson(join(folder, 'package.json'), manifest)

  const app = readJson(join(folder, 'app.json'))
  app.expo.name = basename(folder)
  app.expo.slug = slug
  app.expo.scheme = id
  app.expo.ios.bundleIdentifier = `com.example.${id}`
  app.expo.android.package = `com.example.${id}`
  writeJson(join(folder, 'app.json'), app)

  if (!install) return
  say('Installing packages...')
  const { status } = spawnSync('npm', ['install', '--no-audit', '--no-fund'], { cwd: folder, stdio: 'inherit' })
  if (status !== 0) throw new Error('npm install failed. Fix the message above, then run it again in the new folder.')
}

function packInto(folder) {
  mkdirSync(join(folder, 'vendor'), { recursive: true })
  const packed = execFileSync('npm', ['pack', '--silent', '--pack-destination', join(folder, 'vendor')], { cwd: own, encoding: 'utf8' })
  return `file:vendor/${packed.trim().split('\n').pop()}`
}
