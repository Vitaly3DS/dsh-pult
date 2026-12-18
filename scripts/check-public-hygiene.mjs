#!/usr/bin/env node
// ПУЛЬТ public hygiene guard.
// Fails if tracked text files contain real user paths, obvious credentials,
// or if the design package accidentally pulls remote assets / upstream hosts.
//
// Usage: node scripts/check-public-hygiene.mjs [--tracked]
//   --tracked  scan only files tracked or staged in git (what a release would contain)

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const ROOT = process.cwd()
const trackedOnly = process.argv.includes('--tracked')
const SKIP_DIRS = new Set(['.git', 'node_modules', '.pnpm-store', '.venv', 'dist', 'artifacts', '.turbo', '.expo', 'build', '.gradle', '.cxx', '.kotlin'])
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip|tgz|gz|apk|jar|so|dylib|dll|exe|node|wasm|db|sqlite3?)$/i
const MAX_BYTES = 2 * 1024 * 1024

// Upstream tests intentionally embed fake token-shaped fixtures.
const SECRET_FIXTURE_ALLOWLIST = new Set([
  'packages/plugin/tests/session-upstream-failure.test.ts',
  'packages/plugin/tests/redaction.test.ts',
  'packages/plugin/tests/codex-turn-end-reason.test.ts',
])

const RULES = [
  {
    id: 'windows-user-path',
    message: 'real Windows user path (use a neutral demo path such as C:\\Projects\\dsh-pult or a <placeholder>)',
    // Skips documentation placeholders like C:\Users\<user>.
    pattern: /[A-Za-z]:\\Users\\[^\\\s"'`<>]+/g,
  },
  {
    id: 'private-key',
    message: 'private key material',
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g,
  },
  {
    id: 'github-token',
    message: 'GitHub token-like string',
    pattern: /\b(?:ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|gho_[A-Za-z0-9]{30,})\b/g,
  },
  {
    id: 'npm-token',
    message: 'npm token-like string',
    pattern: /\bnpm_[A-Za-z0-9]{30,}\b/g,
  },
  {
    id: 'provider-api-key',
    message: 'API key-like string',
    pattern: /\b(?:sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{35})\b/g,
  },
  {
    id: 'stripe-or-slack-token',
    message: 'payment/chat token-like string',
    pattern: /\b(?:sk_live_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{20,})\b/g,
  },
  {
    id: 'aws-access-key',
    message: 'AWS access key-like string',
    pattern: /\bAKIA[0-9A-Z]{16}\b/g,
  },
]

// Files and folders we never scan.
const PATH_ALLOWLIST = [/^apps\/server\/\.env\.example$/, /^deploy\/selfhosted\/\.env\.example$/, /^design\/preview\//]

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const full = join(dir, name)
    const rel = relative(ROOT, full).split(sep).join('/')
    // Generated native project (ignored by git) contains absolute local paths in intermediates.
    if (rel === 'apps/android/android' || rel === '.deps') continue
    let st
    try { st = statSync(full) } catch { continue }
    if (st.isDirectory()) walk(full, out)
    else if (st.isFile()) out.push(rel)
  }
  return out
}

function trackedFiles() {
  const raw = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' })
  // --cached = tracked; --others --exclude-standard also checks new files before commit.
  return [...new Set(raw.split('\0').filter(Boolean))]
}

function scan(files) {
  const violations = []
  for (const rel of files) {
    if (!existsSync(join(ROOT, rel))) continue
    if (BINARY.test(rel)) continue
    if (PATH_ALLOWLIST.some(re => re.test(rel))) continue
    const full = join(ROOT, rel)
    let size
    try { size = statSync(full).size } catch { continue }
    if (size > MAX_BYTES) continue
    const isSecretFixture = SECRET_FIXTURE_ALLOWLIST.has(rel)
    let text
    try { text = readFileSync(full, 'utf8') } catch { continue }
    if (text.includes('\0')) continue // binary-ish
    const lines = text.split(/\r?\n/)
    for (const rule of RULES) {
      if (isSecretFixture && rule.id !== 'windows-user-path') continue
      const re = new RegExp(rule.pattern.source, rule.pattern.flags)
      for (let i = 0; i < lines.length; i++) {
        let m
        while ((m = re.exec(lines[i]))) {
          const hit = m[0]
          // Ignore normal placeholder/example strings used in documentation.
          if (/^C:\\Users\\(?:<|%|\$|\.\.\.|user\b|username\b)/i.test(hit)) continue
          if (hit.length > 24) {
            // Do not echo the full potential secret in CI logs.
            violations.push(`${rel}:${i + 1}: [${rule.id}] ${rule.message} (match length ${hit.length})`)
          } else {
            violations.push(`${rel}:${i + 1}: [${rule.id}] ${rule.message} (${hit})`)
          }
        }
      }
    }
  }
  return violations
}

function checkDesign() {
  const violations = []
  const designDir = join(ROOT, 'design')
  if (!existsSync(designDir)) return ['design/ is missing']
  const required = ['design/mockup.html', 'design/UI-TZ.md', 'design/SPEC.md', 'design/assets/mockup.css', 'design/assets/mockup.js', 'design/assets/i18n.js']
  for (const rel of required) {
    if (!existsSync(join(ROOT, rel))) violations.push(`missing design file: ${rel}`)
  }
  // The public mockup must be self-contained: no CDN or upstream service hosts, and no
  // tracking pixels or third-party scripts.
  const designTextFiles = ['design/mockup.html', 'design/assets/mockup.css', 'design/assets/mockup.js', 'design/assets/i18n.js', 'design/assets/fonts.css']
  const forbidden = [/r2049\.cn/i, /googleapis\.com/i, /gstatic\.com/i, /unpkg\.com/i, /cdn\.jsdelivr\.net/i, /fonts\.google/i, /<script[^>]+\bsrc\s*=\s*["']https?:/i]
  for (const rel of designTextFiles) {
    if (!existsSync(join(ROOT, rel))) continue
    const text = readFileSync(join(ROOT, rel), 'utf8')
    for (const re of forbidden) {
      if (re.test(text)) violations.push(`${rel}: forbidden external host or remote script (${re.source})`)
    }
  }
  return violations
}

const files = trackedOnly ? trackedFiles() : walk(ROOT)
const violations = [...scan(files), ...checkDesign()]
if (violations.length) {
  console.error(`Public hygiene check failed with ${violations.length} issue(s):`)
  for (const v of violations) console.error('  - ' + v)
  process.exit(1)
}
console.log(`Public hygiene check passed (${files.length} files scanned).`)
