/**
 * Schema drift check — keeps `schema.sql` (DB source of truth) and
 * `src/types/database.ts` (typed mirror) in agreement.
 *
 * Constitution rule: "Schema is Law". If this test fails, one of the two files
 * changed without the other. Update both, then bump the schema.sql version.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const schemaSql = readFileSync(resolve(__dirname, '../schema.sql'), 'utf8')
const databaseTs = readFileSync(resolve(__dirname, '../src/types/database.ts'), 'utf8')

/** Functions that exist only in the live database (documented in schema.sql §13.6) */
const LIVE_ONLY_FUNCTIONS: string[] = [] // no live-only objects since schema.sql v1.3.1

function schemaSqlTables(): string[] {
  return [...schemaSql.matchAll(/^CREATE TABLE IF NOT EXISTS public\.([a-z_]+)/gm)].map(m => m[1])
}

function schemaSqlViews(): string[] {
  return [...schemaSql.matchAll(/^CREATE (?:OR REPLACE )?VIEW public\.([a-z_]+)/gm)].map(m => m[1])
}

function schemaSqlFunctions(): string[] {
  return [...schemaSql.matchAll(/^CREATE (?:OR REPLACE )?FUNCTION (?:public\.)?([a-z_]+)/gm)].map(m => m[1])
}

function databaseTsSection(kind: 'Tables' | 'Views' | 'Functions'): string {
  const start = databaseTs.indexOf(`${kind}: {`)
  expect(start, `database.ts is missing the ${kind} section`).toBeGreaterThan(-1)
  // naive brace matching from the section start
  let depth = 0
  let i = databaseTs.indexOf('{', start)
  const open = i
  for (; i < databaseTs.length; i++) {
    if (databaseTs[i] === '{') depth++
    if (databaseTs[i] === '}') {
      depth--
      if (depth === 0) break
    }
  }
  return databaseTs.slice(open, i)
}

function databaseTsKeys(kind: 'Tables' | 'Views' | 'Functions'): string[] {
  const section = databaseTsSection(kind)
  return [...section.matchAll(/^\s{6}([a-z_]+):\s/gm)].map(m => m[1])
}

describe('schema.sql ⇄ src/types/database.ts drift', () => {
  it('every table exists in both files', () => {
    const sql = schemaSqlTables().sort()
    const ts = databaseTsKeys('Tables').sort()
    expect(sql.length).toBeGreaterThan(5)
    expect(ts).toEqual(sql)
  })

  it('every view exists in both files', () => {
    const sql = schemaSqlViews().sort()
    const ts = databaseTsKeys('Views').sort()
    expect(ts).toEqual(sql)
  })

  it('every function exists in both files (allowing documented live-only entries)', () => {
    const sql = schemaSqlFunctions().sort()
    const ts = databaseTsKeys('Functions').filter(f => !LIVE_ONLY_FUNCTIONS.includes(f)).sort()
    expect(ts).toEqual(sql)
    // live-only functions must stay documented in schema.sql notes
    for (const fn of LIVE_ONLY_FUNCTIONS) {
      expect(databaseTsKeys('Functions')).toContain(fn)
      expect(schemaSql).toContain(fn) // referenced in the §13/§10 documentation
    }
  })

  it('schema.sql is versioned and tracks schema_version', () => {
    expect(schemaSql).toMatch(/--\s+Version:\s+\d+\.\d+\.\d+/)
    expect(schemaSql).toContain('CREATE TABLE IF NOT EXISTS public.schema_version')
    expect(databaseTsKeys('Tables')).toContain('schema_version')
  })

  it('security corrections stay in place (regression guard)', () => {
    // strip line comments so historical BEFORE/AFTER notes don't trip the guard
    const code = schemaSql.replace(/--.*$/gm, '')
    // SEC-01: the dead role check must never come back
    expect(code).not.toContain('u.role IS NOT NULL OR')
    // SEC-02: no anon grants on PII tables
    expect(code).not.toMatch(/GRANT\s+(SELECT|ALL)[^\n]*id_cards[^\n]*TO\s+anon/i)
    // H-03: the union view must keep security_invoker
    expect(code).toMatch(/CREATE VIEW public\.all_attendance\s*\nWITH \(security_invoker = true\)/)
  })

  it('skills-audit fixes stay in place (specs/002 regression guard)', () => {
    const code = schemaSql.replace(/--.*$/gm, '')
    // SB-A: the self-elevation policy must never be created again
    expect(code).not.toMatch(/CREATE POLICY "users_authenticated_all"/)
    expect(code).toContain('users_manage_admin')
    // SB-C: function EXECUTE surface stays locked down
    expect(code).toContain('REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM anon, PUBLIC')
    // SB-D: deprecated auth.role() stays out; uid() stays wrapped
    expect(code).not.toContain('auth.role()')
    expect(code).not.toMatch(/USING \(auth\.uid\(\)/)
    // SB-E: FK indexes stay present
    expect(code).toContain('idx_attendance_member_id')
    // Idempotency: every schema_version stamp must be re-apply safe
    const stamps = (code.match(/INSERT INTO public\.schema_version/g) || []).length
    const guards = (code.match(/ON CONFLICT \(version\) DO NOTHING/g) || []).length
    expect(stamps).toBeGreaterThan(0)
    expect(guards).toBe(stamps)
    // Orphan-policy convergence sweep stays present
    expect(schemaSql).toContain('Convergence: drop any policy')
    // Nested aggregates are illegal (42803) — no json_agg may wrap COUNT/SUM
    // directly (live incident 2026-12-17: Event Attendance Report)
    {
      const re = /json_agg\(json_build_object\(/g
      let m: RegExpExecArray | null
      while ((m = re.exec(schemaSql)) !== null) {
        let depth = 0
        let inner = ''
        for (const ch of schemaSql.slice(m.index)) {
          if (ch === '(') depth++
          if (ch === ')') { depth--; if (depth === 0) break }
          inner += ch
        }
        expect(inner).not.toMatch(/\b(COUNT|SUM|MAX|MIN|AVG)\s*\(/)
      }
    }
    // View contract: AttendanceReport.vue's untyped cast selects '*' and
    // needs event_id / member_name / gender (live error 2026-12-17)
    const viewBody = schemaSql.slice(
      schemaSql.indexOf('CREATE VIEW public.sevadal_attendance_view'),
      schemaSql.indexOf('GRANT SELECT ON public.sevadal_attendance_view'))
    for (const col of ['AS event_id', 'AS member_name', 'AS gender', 'AS full_name']) {
      expect(viewBody).toContain(col)
    }
  })
})
