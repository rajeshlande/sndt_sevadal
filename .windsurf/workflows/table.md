---
description: 
---

---
description: Supabase-aware schema handling rules for Sevadal project
globs: 
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.js"
  - "**/*.sql"
alwaysApply: true
---

## 🧩 Supabase Schema Rules – Sevadal Tables

**Tag:** `[SUPA-SEVADAL]` — Supabase Sevadal Table Schema Utilization

---

### ✅ Core Table Schema Handling

- **[SUPA-SEVADAL-1] Field Awareness:**  
  Parse and enforce schema-level field types, nullability, and default values from:
  - `sevadal_members`
  - `sevadal_attendance`
  - `users`
  - `events`
  - `units`

- **[SUPA-SEVADAL-2] Enum + Constraint Awareness:**  
  Enforce enums and status constraints:
  - `sevadal_members.status`: `'Active' | 'Inactive' | 'Deleted'`
  - `sevadal_attendance.attendance_status`: `'Present on Vardi' | 'Present' | 'Absent'`
  - `users.role`: `'admin' | 'sevadal_adhikari' | 'moderator'`

- **[SUPA-SEVADAL-3] Relationships & Foreign Keys:**  
  Respect foreign key references in joins and queries. Use Supabase's dot-notation syntax where applicable.

---

### 📚 CRUD & Query Rules

- **[SUPA-SEVADAL-4] Inserts:**  
  Ensure required fields are present. Include `created_by`, `created_at`, etc. as per schema defaults.

- **[SUPA-SEVADAL-5] Updates:**  
  Always update `updated_at` and `updated_by`. Use patch-style updates, not full overwrites.

- **[SUPA-SEVADAL-6] RLS & Auth Context:**  
  Assume Row Level Security is on. Always query with awareness of `auth.uid()` for insert/update access.

---

### 📈 Indexes & Performance

- **[SUPA-SEVADAL-7] Efficient Queries:**  
  Prefer indexed fields (`attendance_date`, `member_id`, `event_id`) in filters. Use `.range()` or `.limit()` for pagination.

---

### 📦 Bonus Rule: Supabase Types Integration

- **[SUPA-SEVADAL-8] Use Auto-Generated Supabase Types:**  
  Always prefer using `Database['public']['Tables']['table_name']['Row']` types from `supabase gen types typescript`.

```ts
type Member = Database['public']['Tables']['sevadal_members']['Row']
