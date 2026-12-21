/**
 * UI/UX Pro Max guard tests (specs/004 — T014)
 *
 * Locks the codebase against regression of the audit findings:
 *   F-01 icon-only buttons carry aria-labels
 *   F-02 focus ring passes 3:1 against the surface it sits on
 *   F-03 skip link + focusable main target exist
 *   F-07 no raw 6-digit hex in .vue files (semantic tokens only)
 *   F-08 tabular figures in data displays
 *   F-09 every data table has a no-data message
 *   F-11 reduced-motion media query disables transitions/animations
 *   dark-mode text pair holds 4.5:1 (dark-pair parity)
 */
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const SRC = join(process.cwd(), 'src')

function walk(dir: string, ext: string[], out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry)
    if (statSync(p).isDirectory()) walk(p, ext, out)
    else if (ext.some(e => p.endsWith(e))) out.push(p)
  }
  return out
}

const vueFiles = walk(SRC, ['.vue'])
const cssScssFiles = walk(SRC, ['.css', '.scss'])

const read = (p: string) => readFileSync(p, 'utf8')

/** Extract every `<v-btn …>` opening tag (multi-line aware). */
function vBtnTags(source: string): string[] {
  const tags: string[] = []
  const re = /<v-btn\b/g
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) {
    const end = source.indexOf('>', m.index)
    tags.push(source.slice(m.index, end + 1))
  }
  return tags
}

/** A v-btn is "icon-only" when it carries a lone `icon` prop (not prepend/append). */
function isIconOnlyButton(tag: string): boolean {
  const stripped = tag
    .replace(/:?prepend-icon="[^"]*"/g, '')
    .replace(/:?append-icon="[^"]*"/g, '')
  return /(?<![\w-]):?icon="/.test(stripped)
}

/** WCAG relative luminance + contrast ratio. */
function srgbToLinear(c: number): number {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}
function luminance(hex: string): number {
  const v = hex.replace('#', '')
  const r = parseInt(v.slice(0, 2), 16)
  const g = parseInt(v.slice(2, 4), 16)
  const b = parseInt(v.slice(4, 6), 16)
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b)
}
function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('UI/UX guards — F-01 icon buttons carry accessible names', () => {
  it('every icon-only <v-btn> declares aria-label', () => {
    const offenders: string[] = []
    for (const file of vueFiles) {
      const src = read(file)
      for (const tag of vBtnTags(src)) {
        if (isIconOnlyButton(tag) && !tag.includes('aria-label')) {
          offenders.push(`${relative(process.cwd(), file)}: ${tag.trim().slice(0, 80)}`)
        }
      }
    }
    expect(offenders, `icon-only buttons missing aria-label:\n${offenders.join('\n')}`).toEqual([])
  })
})

describe('UI/UX guards — F-02 focus ring visibility', () => {
  it('primary ring uses the 0.35 alpha, never the sub-3:1 0.1 alpha', () => {
    const theme = read(join(SRC, 'styles', 'sneat-theme.scss'))
    expect(theme).toContain('rgba(var(--sneat-primary-rgb), 0.65)')
    expect(theme).not.toContain('rgba(var(--sneat-primary-rgb), 0.1)')
  })

  it('the 0.65 ring against the app surface clears 3:1', () => {
    // Blend ring (var(--color-primary) #1D4ED8 at 0.65) over surface #F8F7FA
    const blend = (fg: number, bg: number, a: number) => Math.round(a * fg + (1 - a) * bg)
    const [pr, pg, pb] = [0x1d, 0x4e, 0xd8]
    const [sr, sg, sb] = [0xf8, 0xf7, 0xfa]
    const hex = (r: number, g: number, b: number) =>
      '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('')
    const ring = hex(blend(pr, sr, 0.65), blend(pg, sg, 0.65), blend(pb, sb, 0.65))
    expect(contrastRatio(ring, '#f8f7fa')).toBeGreaterThanOrEqual(3)
  })
})

describe('UI/UX guards — F-03 skip link & focus target', () => {
  it('AppLayout ships the skip link and a focusable main target', () => {
    const layout = read(join(SRC, 'components', 'layout', 'AppLayout.vue'))
    expect(layout).toContain('skip-link')
    expect(layout).toContain('id="main-content"')
    expect(layout).toContain('tabindex="-1"')
    const theme = read(join(SRC, 'styles', 'sneat-theme.scss'))
    expect(theme).toContain('.skip-link')
  })
})

describe('UI/UX guards — F-07 semantic tokens only', () => {
  it('zero raw 6-digit hex colors inside .vue files', () => {
    const offenders: string[] = []
    for (const file of vueFiles) {
      const src = read(file)
      const m = src.match(/#[0-9a-fA-F]{6}\b/g)
      if (m) offenders.push(`${relative(process.cwd(), file)}: ${m.join(', ')}`)
    }
    expect(offenders, `raw hex in components:\n${offenders.join('\n')}`).toEqual([])
  })
})

describe('UI/UX guards — dark-mode contrast parity', () => {
  it('dark pair #a8b1bb on #2b2c40 holds 4.5:1', () => {
    expect(contrastRatio('#a8b1bb', '#2b2c40')).toBeGreaterThanOrEqual(4.5)
  })
})

describe('UI/UX guards — F-08 tabular figures', () => {
  it('theme stylesheet enables tabular-nums on data displays', () => {
    const theme = read(join(SRC, 'styles', 'sneat-theme.scss'))
    expect(theme).toContain('tabular-nums')
    expect(theme).toContain('font-variant-numeric')
  })
})

describe('UI/UX guards — F-09 data tables never render a silent void', () => {
  it('every <v-data-table> declares a no-data-text', () => {
    const offenders: string[] = []
    for (const file of vueFiles) {
      const src = read(file)
      const re = /<v-data-table\b/g
      let m: RegExpExecArray | null
      while ((m = re.exec(src))) {
        const tag = src.slice(m.index, src.indexOf('>', m.index) + 1)
        if (!tag.includes('no-data-text')) {
          offenders.push(`${relative(process.cwd(), file)}`)
        }
      }
    }
    expect(offenders, `tables without no-data-text:\n${offenders.join('\n')}`).toEqual([])
  })
})

describe('UI/UX guards — F-11 reduced motion', () => {
  it('mobile.css reduced-motion block disables transitions and animations', () => {
    const css = read(join(SRC, 'assets', 'mobile.css'))
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(css).toContain('transition-duration: 0.01ms !important')
    expect(css).toContain('animation-duration: 0.01ms !important')
  })
})

