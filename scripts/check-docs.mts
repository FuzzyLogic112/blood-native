import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { blood } from '../packages/blood-native/tools/compile.mjs'
import { openProject, repository, syncProject } from '../packages/blood-native/tools/project.mjs'
import { runTests } from '../packages/blood-native/tools/test.mjs'

const PAGES = ['README.md', 'packages/blood-native/README.md', 'docs/GUIDE.md', 'template/AGENTS.md']
const work = join(repository, '.build/docs')

export function readPage(text: string) {
  const setup = /<!-- blood\n([^]*?)\n-->/.exec(text)?.[1] ?? ''
  const apps: string[] = []
  const pieces: string[] = []
  for (const [, code] of text.matchAll(/^```blood\n([^]*?)^```$/gm)) {
    if (code.includes('pub struct State')) apps.push(code)
    else pieces.push(code)
  }
  return { setup: setup || (apps[0] ?? ''), apps, pieces }
}

function assemble(setup: string, pieces: string[]) {
  const parts = [setup]
  pieces.forEach((code, index) => {
    if (/^(pub |priv |const |test |@|enum |struct )/m.test(code)) parts.push(code)
    else if (/^\s*cmds\./m.test(code)) parts.push(`priv fn piece_${index}(mut s: State, mut cmds: native.Cmds<Msg>) {\n${code}}`)
    else parts.push(`priv fn piece_${index}(s: State, mut v: native.View<Msg>) {\n${code}}`)
  })
  return parts.join('\n\n')
}

async function check(name: string, source: string) {
  const root = join(work, name)
  rmSync(root, { recursive: true, force: true })
  mkdirSync(join(root, 'src'), { recursive: true })
  writeFileSync(join(root, 'package.json'), '{ "name": "docs" }\n')
  writeFileSync(join(root, 'src/package.blood'), readFileSync(join(repository, 'template/src/package.blood')))
  writeFileSync(join(root, 'src/main.blood'), source.startsWith('namespace') ? source : `namespace app\n\n${source}\n`)
  const project = openProject(root)
  syncProject(project)
  await blood(project, ['check'])
  if (!/^test "/m.test(source)) return
  if (runTests(project, []) !== 0) throw new Error('its tests fail')
}

for (const page of PAGES) {
  const { setup, apps, pieces } = readPage(readFileSync(join(repository, page), 'utf8'))
  const jobs = apps.map((code, index) => [`app ${index + 1}`, code])
  if (pieces.length) jobs.push([`${pieces.length} examples`, assemble(setup, pieces)])
  for (const [label, source] of jobs) {
    const name = `${page.replace(/\W+/g, '-')}-${label.replace(/\W+/g, '-')}`.toLowerCase()
    try {
      await check(name, source)
      console.log(`ok   ${page}, ${label}`)
    } catch (error) {
      console.log(`bad  ${page}, ${label}\n${(error as Error).message}`)
      process.exitCode = 1
    }
  }
}
