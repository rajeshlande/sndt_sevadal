#!/usr/bin/env node
/**
 * Sync Developer Logs into Obsidian from:
 *   1. @docs block comments in src/ and supabase/
 *   2. CHANGELOG.md version sections
 *   3. VERSIONING.md + VERSION + README.md reference summary
 *
 * Usage:
 *   npm run obsidian:sync
 *
 * Optional env:
 *   OBSIDIAN_VAULT_SEVADAL=C:\Users\Rajesh\Documents\Obsidian Vault\sevadal-app
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const REPO_ROOT = path.resolve(__dirname, '..')
const SRC_ROOT = path.join(REPO_ROOT, 'src')
const DEFAULT_VAULT = path.join(
  process.env.USERPROFILE || process.env.HOME || '',
  'Documents',
  'Obsidian Vault',
  'sevadal-app'
)
const VAULT_ROOT = process.env.OBSIDIAN_VAULT_SEVADAL || DEFAULT_VAULT
const LOGS_DIR = path.join(VAULT_ROOT, 'Developer Logs')

const SOURCE_EXTS = new Set(['.ts', '.tsx', '.vue', '.js', '.jsx', '.sql'])
const DOCS_BLOCK = /\/\*\*[\s\S]*?@docs\s+([^\n*]+)[\s\S]*?\*\//g

/**
 * @param {string} dir
 * @param {(file: string) => void} visit
 */
function walk(dir, visit) {
  if (!fs.existsSync(dir)) return
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue
      walk(full, visit)
    } else if (SOURCE_EXTS.has(path.extname(entry.name))) {
      visit(full)
    }
  }
}

/**
 * @param {string} block
 * @param {string} titleFromDocs
 */
function parseMeta(block, titleFromDocs) {
  const title = titleFromDocs.trim()
  const dateMatch = block.match(/@date\s+(\d{4}-\d{2}-\d{2})/)
  const tagsMatch = block.match(/@tags\s+([^\n*]+)/)
  const date = dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10)
  const tags = tagsMatch
    ? tagsMatch[1]
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : ['developer-log']

  const bodyLines = block
    .replace(/^\/\*\*?/, '')
    .replace(/\*\/$/, '')
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, '').trimEnd())
    .filter((line) => {
      const t = line.trim()
      if (!t) return false
      if (t.startsWith('@docs')) return false
      if (t.startsWith('@date')) return false
      if (t.startsWith('@tags')) return false
      return true
    })

  return { title, date, tags, body: bodyLines.join('\n').trim() }
}

/**
 * @param {{ title: string, date: string, tags: string[], body: string, source: string }} entry
 */
function writeLog(entry) {
  fs.mkdirSync(LOGS_DIR, { recursive: true })
  const safeTitle = entry.title.replace(/[<>:"/\\|?*]/g, '').trim().slice(0, 120)
  const fileName = `${entry.date} - ${safeTitle}.md`
  const outPath = path.join(LOGS_DIR, fileName)
  const relSource = path.isAbsolute(entry.source)
    ? path.relative(REPO_ROOT, entry.source).replace(/\\/g, '/')
    : entry.source.replace(/\\/g, '/')

  const content = `---
title: "${entry.title.replace(/"/g, "'")}"
type: developer-log
date: ${entry.date}
tags:
${entry.tags.map((t) => `  - ${t}`).join('\n')}
source: ${relSource}
synced_at: ${new Date().toISOString()}
---

# ${entry.title}

**Source:** \`${relSource}\`  
**Date:** ${entry.date}

${entry.body || '_No body text._'}

---
Related: [[Developer Logs]] · [[00 - Project Overview]] · [[04 - Development & Guidelines]]
`

  fs.writeFileSync(outPath, content, 'utf8')
  return outPath
}

/**
 * @param {string} root
 * @param {Array<object>} entries
 */
function collectFrom(root, entries) {
  walk(root, (file) => {
    const text = fs.readFileSync(file, 'utf8')
    const re = new RegExp(DOCS_BLOCK.source, 'g')
    let match
    while ((match = re.exec(text)) !== null) {
      entries.push({ ...parseMeta(match[0], match[1]), source: file })
    }
  })
}

/**
 * Parse CHANGELOG.md → one Developer Log per non-empty version section.
 * @returns {Array<object>}
 */
function collectFromChangelog() {
  const changelogPath = path.join(REPO_ROOT, 'CHANGELOG.md')
  if (!fs.existsSync(changelogPath)) return []

  const text = fs.readFileSync(changelogPath, 'utf8')
  const sectionRe =
    /## \[([^\]]+)\]\s*-\s*(\d{4}-\d{2}-\d{2})\s*\n([\s\S]*?)(?=\n## \[|$)/g

  /** @type {Array<object>} */
  const entries = []
  let match
  while ((match = sectionRe.exec(text)) !== null) {
    const version = match[1].trim()
    const date = match[2]
    const body = match[3]
      .split('\n')
      .map((l) => l.trimEnd())
      .filter((l) => l.trim() !== '' && l.trim() !== '---')
      .join('\n')
      .trim()

    // Skip empty placeholder sections (e.g. 0.4.7 with blank bullets only)
    const hasContent = /^- \S/m.test(body) || /\*\*[^*]+\*\*/.test(body)
    if (!hasContent) continue

    entries.push({
      title: `Release ${version}`,
      date,
      tags: ['changelog', 'release', `v${version}`],
      body: `Synced from \`CHANGELOG.md\`.\n\n${body}`,
      source: 'CHANGELOG.md',
    })
  }
  return entries
}

/**
 * Build a single reference note from VERSION, VERSIONING.md, and README features.
 * @returns {object | null}
 */
function collectFromVersioningAndReadme() {
  const versionPath = path.join(REPO_ROOT, 'VERSION')
  const versioningPath = path.join(REPO_ROOT, 'VERSIONING.md')
  const readmePath = path.join(REPO_ROOT, 'README.md')

  const version = fs.existsSync(versionPath)
    ? fs.readFileSync(versionPath, 'utf8').trim()
    : 'unknown'
  const today = new Date().toISOString().slice(0, 10)

  const versioning = fs.existsSync(versioningPath)
    ? fs.readFileSync(versioningPath, 'utf8')
    : ''
  const readme = fs.existsSync(readmePath)
    ? fs.readFileSync(readmePath, 'utf8')
    : ''

  const bumpCmds = [
    '`npm run version:patch` — bug fixes',
    '`npm run version:minor` — new features',
    '`npm run version:major` — breaking changes',
    '`npm run changelog:update` — sync CHANGELOG / VERSION',
    '`npm run build` — must pass before commit',
  ]

  const features = []
  const featureBlocks = readme.match(/### .+\n([\s\S]*?)(?=\n### |\n## |$)/g) || []
  for (const block of featureBlocks.slice(0, 12)) {
    const titleLine = block.split('\n')[0].replace(/^###\s+/, '').trim()
    if (/Versioning|Prerequisites|Installation|Environment/i.test(titleLine)) continue
    if (titleLine.startsWith('[')) continue // page changelog sections
    features.push(`- ${titleLine}`)
  }

  const semverBlurb = versioning.includes('MAJOR')
    ? 'SemVer: MAJOR = breaking, MINOR = features, PATCH = fixes. Pre-commit enforces bump when `src/` changes. See VERSIONING.md for CI/release flow.'
    : 'See VERSIONING.md for SemVer workflow.'

  const body = [
    `**Current version:** \`${version}\` (from \`VERSION\` file)`,
    '',
    '### Versioning rules (from VERSIONING.md)',
    semverBlurb,
    '',
    '### Commands',
    ...bumpCmds.map((c) => `- ${c}`),
    '',
    '### Feature areas (from README.md)',
    ...(features.length ? features : ['- See README.md Features section']),
    '',
    '### Obsidian sync',
    '- Run `npm run obsidian:sync` after documenting decisions with `@docs` or after CHANGELOG updates.',
  ].join('\n')

  return {
    title: `Project versioning & docs reference (v${version})`,
    date: today,
    tags: ['versioning', 'readme', 'reference'],
    body,
    source: 'VERSION + VERSIONING.md + README.md',
  }
}

/**
 * Refresh Developer Logs index note in the vault.
 * @param {string[]} writtenPaths
 */
function updateLogsIndex(writtenPaths) {
  const indexPath = path.join(LOGS_DIR, 'README.md')
  const links = writtenPaths
    .map((p) => path.basename(p, '.md'))
    .sort()
    .reverse()
    .slice(0, 80)
    .map((name) => `- [[${name}]]`)
    .join('\n')

  const content = `---
title: Developer Logs Index
type: index
tags:
  - developer-logs
synced_at: ${new Date().toISOString()}
---

# Developer Logs

Synced from the sevadal-app repo via \`npm run obsidian:sync\`.

Sources: \`@docs\` comments in \`src/\` + \`supabase/\`, plus \`CHANGELOG.md\`, \`VERSION\`, \`VERSIONING.md\`, and \`README.md\`.

## Recent entries

${links || '_No entries yet._'}

---
Hub: [[Developer Logs]] · [[00 - Project Overview]]
`
  fs.writeFileSync(indexPath, content, 'utf8')
}

function main() {
  if (!fs.existsSync(VAULT_ROOT)) {
    console.error(`Vault folder not found:\n  ${VAULT_ROOT}`)
    console.error('Create sevadal-app notes first, or set OBSIDIAN_VAULT_SEVADAL.')
    process.exit(1)
  }

  /** @type {Array<{title: string, date: string, tags: string[], body: string, source: string}>} */
  const entries = []
  collectFrom(SRC_ROOT, entries)
  collectFrom(path.join(REPO_ROOT, 'supabase'), entries)

  const fromChangelog = collectFromChangelog()
  entries.push(...fromChangelog)

  const ref = collectFromVersioningAndReadme()
  if (ref) entries.push(ref)

  if (entries.length === 0) {
    console.log('Nothing to sync.')
    process.exit(0)
  }

  console.log(`Vault: ${VAULT_ROOT}`)
  console.log(
    `Found ${entries.length} entries (@docs: ${entries.length - fromChangelog.length - (ref ? 1 : 0)}, changelog: ${fromChangelog.length}, reference: ${ref ? 1 : 0})\n`
  )

  const written = entries.map((e) => writeLog(e))
  written.forEach((p) => console.log(`  → ${p}`))
  updateLogsIndex(written)
  console.log(`\nUpdated Developer Logs index.`)
  console.log('Done. Open sevadal-app/Developer Logs in Obsidian to review.')
}

main()
