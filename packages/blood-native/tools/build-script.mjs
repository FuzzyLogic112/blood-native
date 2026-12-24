import { resolve } from 'node:path'
import { buildScript } from './compile.mjs'
import { openProject, syncProject } from './project.mjs'

try {
  const project = openProject(resolve(process.argv[2] ?? '.'))
  const from = Date.now()
  const { hash } = syncProject(project)
  const { size } = await buildScript(project, { hash, release: true })
  console.log(`blood built in ${((Date.now() - from) / 1000).toFixed(1)} s (${Math.round(size / 1024)} KB)`)
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
