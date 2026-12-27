// Scans tracked and staged-candidate files for obvious secret material. Real scanning (gitleaks) runs in CI.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const PATTERNS = [
  [/-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/, 'private key block'],
  [/AKIA[0-9A-Z]{16}/, 'AWS access key id'],
  [/xox[abp]-[0-9A-Za-z-]{10,}/, 'Slack token'],
  [/ghp_[0-9A-Za-z]{30,}/, 'GitHub token'],
  [/sk-[A-Za-z0-9]{32,}/, 'API secret key'],
]
const SKIP = /(^|\/)(package-lock\.json|node_modules\/)/

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
  encoding: 'utf8',
}).split('\n').filter((f) => f && !SKIP.test(f))

const findings = []
for (const file of files) {
  let text
  try { text = readFileSync(file, 'utf8') } catch { continue }
  for (const [pattern, label] of PATTERNS) if (pattern.test(text)) findings.push(`${file}: ${label}`)
}
if (findings.length > 0) {
  console.error('Potential secrets found:\n' + findings.join('\n'))
  process.exit(1)
}
console.log(`secrets:check ok (${files.length} files scanned)`)
