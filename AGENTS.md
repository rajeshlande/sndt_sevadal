# AGENTS.md - Sevadal Member Management System

## Project Overview
Vue 3 + TypeScript app for managing Sevadal members, attendance, events, and ID cards.
Stack: Vue 3 · TypeScript · Pinia · Vuetify 3 · Vue Router · Supabase (PostgreSQL)

---

## ⚠️ Rules — Read Before Writing Any Code

1. **Version bump is mandatory** before committing any change inside `src/`. Run the correct command (see below). The pre-commit hook WILL reject your commit if you skip this.
2. **Never use the `any` type.** Define interfaces in `src/types/` instead.
3. **Never import Supabase directly.** Always use the centralized client: `import { supabase } from '@/lib/supabase'`
4. **Never hardcode user IDs or role strings.** Use the auth store and role constants.
5. **Never bypass RLS.** All queries run as the authenticated user — do not use service-role key in frontend code.
6. **Always handle Supabase errors.** Destructure `{ data, error }` and check `error` before using `data`.

---

## Dev Environment

### Setup
```bash
cp .env.example .env   # Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

### Key Commands
```bash
npm run dev             # Dev server (localhost:5173)
npm run build           # TypeScript check + production build ← run before every commit
npm run version:patch   # Bug fix bump:   0.5.1 → 0.5.2
npm run version:minor   # Feature bump:   0.5.1 → 0.6.0
npm run version:major   # Breaking bump:  0.5.1 → 1.0.0
npm run changelog:update
```

### Version Bump Decision Tree
- Fixed a bug? → `npm run version:patch`
- Added a new feature or page? → `npm run version:minor`
- Changed a public API, store shape, or route structure? → `npm run version:major`
- Changed only docs/AGENTS.md/README? → No bump needed

---

## Project Structure

```
src/
├── components/         # Reusable components, grouped by feature
│   ├── attendance/
│   ├── dashboard/
│   ├── idCards/
│   ├── events/
│   ├── members/
│   └── layout/         # AppLayout.vue lives here (nav/sidebar)
├── views/              # One file per route
├── stores/             # Pinia stores (one per domain)
├── services/           # Supabase calls + business logic (no UI here)
├── types/              # TypeScript interfaces only — no logic
├── lib/
│   └── supabase.ts     # ← THE ONLY place to import supabase-js
├── utils/              # Pure helper functions
└── router/
    └── index.ts        # Routes + auth guards
```

---

## Code Patterns

### Vue Component (always use this structure)
```vue
<script setup lang="ts">
import { ref, computed } from 'vue'
import type { SevadalMember } from '@/types/member'

interface Props {
  memberId: string
  readonly?: boolean
}

const props = withDefaults(defineProps<Props>(), { readonly: false })
const emit = defineEmits<{ (e: 'updated', member: SevadalMember): void }>()
</script>

<template>
  <!-- Vuetify 3 components only. No raw HTML equivalents (no <button>, use <v-btn>) -->
</template>
```

### Supabase Query (always this pattern)
```ts
// In a service file, NOT in a component
import { supabase } from '@/lib/supabase'
import type { SevadalMember } from '@/types/member'

export async function fetchMember(id: string): Promise<SevadalMember> {
  const { data, error } = await supabase
    .from('sevadal_members')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw new Error(`fetchMember failed: ${error.message}`)
  return data
}
```

### Pinia Store (always this structure)
```ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { SevadalMember } from '@/types/member'
import { fetchMember } from '@/services/memberService'

export const useMemberStore = defineStore('member', () => {
  const member = ref<SevadalMember | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function loadMember(id: string) {
    loading.value = true
    error.value = null
    try {
      member.value = await fetchMember(id)
    } catch (e) {
      error.value = (e as Error).message
    } finally {
      loading.value = false
    }
  }

  return { member, loading, error, loadMember }
})
```

### Auth Guard Pattern (in router/index.ts)
```ts
// Roles: 'admin' | 'sevadal_adhikari' | 'moderator'
router.beforeEach(async (to) => {
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { name: 'Login' }
  }
  if (to.meta.requiresRole && !authStore.hasRole(to.meta.requiresRole)) {
    return { name: 'Unauthorized' }
  }
})
```

---

## Database Schema

### `sevadal_members`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | auto-generated |
| name | text | full name |
| phone | text | |
| email | text | nullable |
| role | text | references roles |
| status | text | `'active'` \| `'inactive'` |
| created_at | timestamptz | |

### `events`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| title | text | |
| event_date | date | |
| location | text | nullable |
| status | text | via `list_events_enriched()` RPC |

### `sevadal_attendance`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| member_id | uuid FK | → sevadal_members.id |
| event_id | uuid FK | → events.id |
| marked_at | timestamptz | |

### `id_cards`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| member_id | uuid FK | → sevadal_members.id |
| issued_at | timestamptz | |
| status | text | |

### `id_card_transactions`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| id_card_id | uuid FK | → id_cards.id |
| action | text | |
| performed_at | timestamptz | |

### `users`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | matches auth.users.id |
| role | text | `'admin'` \| `'sevadal_adhikari'` \| `'moderator'` |
| created_at | timestamptz | |

### RPC Functions (call via `.rpc('fn_name', { params })`)
| Function | Returns | Use for |
|---|---|---|
| `get_event_attendance` | rows | Event attendance + member details |
| `get_attendance_report` | rows | Analytics |
| `get_dashboard_stats` | single row | Dashboard counters |
| `list_events_enriched` | rows | Events with computed status |

---

## Validation (before every commit)

```bash
npm run build           # Must pass with 0 errors and 0 warnings
```

If build fails: fix ALL TypeScript errors before committing. Do not use `// @ts-ignore`.

Manual checklist:
- [ ] All new Supabase queries destructure `{ data, error }` and check `error`
- [ ] All new components use `<script setup lang="ts">`
- [ ] All new props have explicit TypeScript types
- [ ] No `any` types introduced
- [ ] Version bumped if `src/` was modified

---

## Common Tasks

### Add a New Page
1. Create `src/views/NewPageView.vue`
2. Add route in `src/router/index.ts` with `meta: { requiresAuth: true }`
3. Add nav item in `src/components/layout/AppLayout.vue`
4. Run `npm run version:minor`
5. Update `CHANGELOG.md` under `## [Unreleased]` → Added
6. Update `README.md` with page description

### Add a New Store
1. Create `src/stores/featureStore.ts` using the Pinia pattern above
2. Define types in `src/types/feature.ts`
3. Create service in `src/services/featureService.ts` for all Supabase calls

### Add a Database Query
1. Write query in the appropriate `src/services/` file
2. Always destructure `{ data, error }` — never chain `.data` directly
3. If schema changes: update `src/types/` interfaces to match

### Add a New Route
1. Add route to `src/router/index.ts`
2. Create view component in `src/views/`
3. Add menu item to `src/components/layout/AppLayout.vue` if needed
4. Update `README.md` with page documentation

---

## PR Instructions

Title format: `[sevadal-app] <short description>`

Before opening a PR:
1. `npm run build` — must be clean (0 errors, 0 warnings)
2. Version bumped correctly
3. `CHANGELOG.md` updated under `## [Unreleased]`
4. `README.md` updated if a new page was added

### Changelog Format (Keep a Changelog)
```markdown
## [Unreleased]
### Added
- New feature description

### Changed
- Updated behaviour description

### Fixed
- Bug fix description
```