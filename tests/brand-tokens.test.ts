import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')

function relLuminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [relLuminance(a), relLuminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

function* walk(dir: string): Generator<string> {
  for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`
    if (e.isDirectory()) {
      if (!['node_modules', 'dist', 'test', 'tests', 'audits'].includes(e.name)) yield* walk(p)
    } else if (/\.(ts|vue|css|scss|html|webmanifest|js)$/.test(e.name)) {
      yield p
    }
  }
}

describe('brand accent tokens (spec 003 R1)', () => {
  it('token surfaces carry the vardi family', () => {
    const ts = read('src/styles/tokens.ts')
    expect(ts).toContain("primary: '#1D4ED8'")
    const css = read('src/styles/tokens.css')
    expect(css).toContain('--color-primary: #1D4ED8')
    const scss = read('src/styles/sneat-theme.scss')
    expect(scss).toContain('--sneat-primary: #1D4ED8;')
    expect(scss).toContain('--sneat-primary-light: #4B74E8;')
    expect(scss).toContain('--sneat-primary-dark: #1A3FB0;')
    expect(scss).toContain('--sneat-primary-rgb: 29, 78, 216;')
  })

  it('has zero stock-indigo leftovers in src/ and web root', () => {
    const banned = ['#696cff', '#8084ff', '#5f61e6', '105, 108, 255', '105,108,255']
    const offenders: string[] = []
    for (const f of walk('src')) {
      const txt = read(f).toLowerCase()
      for (const pat of banned) {
        if (txt.includes(pat.toLowerCase())) offenders.push(`${f}: ${pat}`)
      }
    }
    for (const f of ['index.html', 'public/manifest.webmanifest']) {
      try {
        const txt = read(f).toLowerCase()
        for (const pat of banned) {
          if (txt.includes(pat.toLowerCase())) offenders.push(`${f}: ${pat}`)
        }
      } catch {
        /* optional files */
      }
    }
    expect(offenders).toEqual([])
  })

  it('white on primary passes WCAG AA for normal text (>= 4.5:1)', () => {
    expect(contrast('#ffffff', '#1D4ED8')).toBeGreaterThanOrEqual(4.5)
  })
})
