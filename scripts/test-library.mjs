import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { findBlood } from '../packages/blood-native/tools/toolchain.mjs'
import { repository } from '../packages/blood-native/tools/project.mjs'

const { status } = spawnSync(findBlood(), ['test', ...process.argv.slice(2)], { cwd: join(repository, 'blood'), stdio: 'inherit' })
process.exitCode = status ?? 1
