---
description: Plan for sevadal-app codebase exploration
---

# Plan for sevadal-app codebase exploration

## Notes
- Project root: `c:\Users\Rajesh\Desktop\SNDT_APP\New folder\sevadal-app`
- Tech stack: Vue 3, TypeScript, Vite, Pinia, Vuetify, Supabase, Chart.js, date-fns, jsPDF, XLSX.
- User asked to **scan the codebase** to gain an overview.
- Key `src` folders discovered: assets, components/, composables/, lib/, router/, services/, stores/, styles/, types/, utils/, views/

## Task List
- [x] Scan full project directory tree (via `find_by_name`).
- [x] Review root `package.json` and capture dependencies.
- [x] Locate and list key folders (`src/components`, `src/views`, `src/stores`, etc.).
- [x] Identify router configuration and registered routes.
- [ ] Analyze Pinia stores and summarize state modules.
- [ ] Summarize architecture & key libraries in report for user.
- [ ] Await further user instructions after scan.

## Code Structure

```
src/
├── assets/          # Static assets
├── components/      # Reusable Vue components
│   ├── attendance/  # Attendance-related components
│   ├── common/      # Shared components
│   ├── dashboard/   # Dashboard components
│   ├── date/        # Date-related components
│   ├── events/      # Event-related components
│   ├── layout/      # Layout components
│   ├── notifications/ # Notification components
│   └── sevadal/     # Member management components
├── composables/     # Vue composables
├── lib/             # Library code
├── router/          # Vue Router configuration
├── services/        # API and service layer
├── stores/          # Pinia stores
│   ├── attendance.ts
│   ├── auth.ts
│   ├── dashboard.ts
│   ├── events.ts
│   ├── message.ts
│   ├── sevadalMembers.ts
│   └── units.ts
├── styles/          # Global styles
├── types/           # TypeScript type definitions
├── utils/           # Utility functions
└── views/           # Page components
    └── attendance/  # Attendance views
```

## Database Schema

### 1. sevadal_members
```sql
create table public.sevadal_members (
  id uuid not null default gen_random_uuid(),
  new_p_no text null,
  full_name text not null,
  date_of_admission date null,
  father_name text null,
  date_of_birth date null,
  qualification text null,
  occupation text null,
  address text null,
  contact_no text null,
  blood_group text null,
  date_of_belt_badges date null,
  remarks text null,
  date_of_enrollment date null,
  date_of_deletion date null,
  unit_id uuid null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  gender text null,
  email text null,
  status text null,
  designation text null,
  created_by uuid null,
  updated_by uuid null,
  group_local text null,
  constraint sevadal_members_pkey primary key (id),
  constraint sevadal_members_email_key unique (email),
  constraint sevadal_members_created_by_fkey foreign KEY (created_by) references users (id),
  constraint sevadal_members_unit_id_fkey foreign KEY (unit_id) references units (id) on delete set null,
  constraint sevadal_members_updated_by_fkey foreign KEY (updated_by) references users (id),
  constraint sevadal_members_status_check check (
    (status = any (array['Active'::text, 'Inactive'::text, 'Deleted'::text]))
  )
);
```

### 2. sevadal_attendance
```sql
create table public.sevadal_attendance (
  id uuid not null default gen_random_uuid(),
  member_id uuid null,
  attendance_date date not null,
  attendance_status text not null,
  remarks text null,
  created_at timestamp with time zone null default now(),
  marked_by uuid null default auth.uid(),
  event_id uuid null,
  attendance_time time without time zone null,
  updated_at timestamp with time zone null,
  updated_by uuid null default auth.uid(),
  absent_reason text null,
  constraint sevadal_attendance_pkey primary key (id),
  constraint fk_event foreign KEY (event_id) references events (event_id) on delete CASCADE,
  constraint sevadal_attendance_member_id_fkey foreign KEY (member_id) references sevadal_members (id) on delete CASCADE,
  constraint sevadal_attendance_status_check check (
    (attendance_status = any (array['Present on Vardi'::text, 'Present'::text, 'Absent'::text]))
  )
);

-- Indexes
create index IF not exists idx_sevadal_attendance_event_id on public.sevadal_attendance using btree (event_id);
create index IF not exists idx_sevadal_attendance_member_id on public.sevadal_attendance using btree (member_id);
create index IF not exists idx_sevadal_attendance_attendance_date on public.sevadal_attendance using btree (attendance_date);
create index IF not exists idx_sevadal_attendance_marked_by on public.sevadal_attendance using btree (marked_by);
create index IF not exists idx_sevadal_attendance_updated_by on public.sevadal_attendance using btree (updated_by);
```

### 3. units
```sql
create table public.units (
  id uuid not null default gen_random_uuid(),
  number integer not null,
  name text null,
  kshetra_id uuid null,
  created_at timestamp with time zone null default now(),
  constraint units_pkey primary key (id),
  constraint units_number_kshetra_id_key unique (number, kshetra_id),
  constraint units_kshetra_id_fkey foreign KEY (kshetra_id) references kshetras (id) on delete CASCADE,
  constraint units_number_check check ((number >= 0))
);
```

### 4. events
```sql
create table public.events (
  event_id uuid not null default gen_random_uuid(),
  event_name text not null,
  event_date date not null,
  location text null,
  created_by uuid null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  remarks text null,
  category uuid null,
  constraint events_pkey primary key (event_id)
);
```

### 5. users
```sql
create table public.users (
  id uuid not null,
  full_name text null,
  role text not null,
  unit_id uuid null,
  created_at timestamp with time zone null default now(),
  constraint users_pkey primary key (id),
  constraint users_id_fkey foreign KEY (id) references auth.users (id) on delete CASCADE,
  constraint users_unit_id_fkey foreign KEY (unit_id) references units (id) on delete set null,
  constraint users_role_check check (
    (role = any (array['admin'::text, 'sevadal_adhikari'::text, 'moderator'::text]))
  )
);
```

## Current Goal
Draft architecture summary report.