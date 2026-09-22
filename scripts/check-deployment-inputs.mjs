import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Check the source tree Vercel sees, not just the complete developer checkout.
const root = fileURLToPath(new URL('../', import.meta.url))
const temporary = mkdtempSync(join(tmpdir(), 'www-personal-deployment-'))
const ignoreFile = resolve(process.argv[2] || join(root, '.vercelignore'))
try {
  execFileSync('git', ['init', '--quiet', temporary])
  writeFileSync(join(temporary, '.gitignore'), readFileSync(ignoreFile))
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root })
    .toString()
    .split('\0')
    .filter(Boolean)
  const ignored = spawnSync(
    'git',
    ['-c', 'core.excludesFile=/dev/null', 'check-ignore', '--no-index', '-z', '--stdin'],
    { cwd: temporary, input: files.join('\0') + '\0', encoding: 'utf8' },
  )
  if (ignored.status !== 0 && ignored.status !== 1) {
    throw new Error(ignored.stderr || 'Could not evaluate deployment exclusions')
  }
  const excluded = new Set(ignored.stdout.split('\0').filter(Boolean))
  for (const file of files) {
    if (excluded.has(file) || file === '.gitignore') continue
    const destination = join(temporary, file)
    mkdirSync(dirname(destination), { recursive: true })
    cpSync(join(root, file), destination)
  }
  symlinkSync(join(root, 'node_modules'), join(temporary, 'node_modules'), 'dir')
  const result = spawnSync(
    process.execPath,
    [join(root, 'node_modules/typescript/bin/tsc'), '--noEmit', '--incremental', 'false'],
    { cwd: temporary, stdio: 'inherit' },
  )
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
  if (result.status === 0) console.log('Deployment-filtered TypeScript check passed.')
} finally {
  rmSync(temporary, { recursive: true, force: true })
}
