import { spawnSync } from 'node:child_process'
import { paint } from './color.mjs'
import { findBlood } from './toolchain.mjs'

export function describeTests(report) {
  const lines = []
  for (const { name, refusal, observation } of report.choices) {
    const passed = !refusal && observation.stop === 'Complete'
    lines.push(`${passed ? paint('green', '✓') : paint('red', '✗')} ${name.slice(name.indexOf('.') + 1)}`)
    if (passed) continue
    const [, place, rest] = /\(([^()]+:\d+)\)\n([^]*)/.exec(observation.detail) ?? [, '', observation.detail]
    for (const line of [place, ...`${rest}\n${observation.stdout}\n${observation.stderr}\n${refusal}`.split('\n')]) {
      if (line.trim()) lines.push(`    ${line}`)
    }
  }
  lines.push('', report.failed ? `${report.passed} passed, ${report.failed} failed` : `${report.passed} passed`)
  return lines.join('\n')
}

export function runTests(project, args) {
  const options = { cwd: project.root, encoding: 'utf8', maxBuffer: 1 << 26 }
  if (!args.length) {
    const { stdout } = spawnSync(findBlood(), ['test', '--json'], options)
    const line = stdout?.trim().split('\n').at(-1) ?? ''
    const report = line.startsWith('{') ? JSON.parse(line) : null
    if (report?.choices.length) {
      console.log(describeTests(report))
      return report.exit_code
    }
  }
  return spawnSync(findBlood(), ['test', ...args], { ...options, stdio: 'inherit' }).status ?? 1
}
