// Verifies relative Markdown links and heading anchors under docs/. Fails on any broken link.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const DOCS = resolve(import.meta.dirname, '..', 'docs')
const LINK = /\[[^\]]*\]\(([^)\s]+)\)/g

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : []
  })
}
const slug = (h) =>
  h.toLowerCase().replace(/`/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-')

function anchors(file) {
  const out = new Set()
  const text = readFileSync(file, 'utf8')
  for (const m of text.matchAll(/^#{1,6}\s+(.+)$/gm)) out.add(slug(m[1]))
  for (const m of text.matchAll(/<a id="([^"]+)"/g)) out.add(m[1])
  return out
}

let bad = 0
const files = walk(DOCS)
for (const file of files) {
  const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '')
  for (const m of text.matchAll(LINK)) {
    const target = m[1]
    if (/^(https?:|mailto:)/.test(target)) continue
    const [path, anchor] = target.split('#')
    const resolved = path ? resolve(dirname(file), path) : file
    if (!existsSync(resolved)) { console.error(`${file}: missing file ${target}`); bad++; continue }
    if (anchor && resolved.endsWith('.md') && !anchors(resolved).has(anchor)) {
      console.error(`${file}: missing anchor ${target}`); bad++
    }
  }
}
if (bad > 0) process.exit(1)
console.log(`docs:check ok (${files.length} files)`)
