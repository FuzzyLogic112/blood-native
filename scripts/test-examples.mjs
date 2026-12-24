import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { openProject, repository, syncProject } from '../packages/blood-native/tools/project.mjs'
import { findBlood } from '../packages/blood-native/tools/toolchain.mjs'

const examples = readdirSync(join(repository, 'examples')).map((name) => join('examples', name))
for (const name of ['template', ...examples]) {
  const root = join(repository, name)
  if (!existsSync(join(root, 'package.json'))) continue
  const project = openProject(root)
  syncProject(project)
  console.log(`\n${name}`)
  const { status } = spawnSync(findBlood(), ['test'], { cwd: root, stdio: 'inherit' })
  if (status !== 0) process.exitCode = 1
}
