import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { buildLibrary } from './compile.mjs'
import { openProject, syncProject } from './project.mjs'

const { values } = parseArgs({
  options: {
    project: { type: 'string', default: '.' },
    target: { type: 'string' },
    out: { type: 'string' },
  },
})

try {
  const project = openProject(resolve(values.project))
  syncProject(project)
  const out = resolve(values.out ?? join(project.work, values.target))
  mkdirSync(out, { recursive: true })
  const from = Date.now()
  const file = await buildLibrary(project, values.target, out)
  console.log(`blood ${values.target} built in ${((Date.now() - from) / 1000).toFixed(1)} s: ${file}`)
} catch (error) {
  console.error(`error: ${error.message}`)
  process.exit(1)
}
