# Sevadal Member Management System

![Version](https://img.shields.io/badge/version-0.9.0-blue.svg)

A web application for managing Sevadal members, attendance, events, and reporting. Designed for organizations to efficiently register, track, and manage their Sevadal teams and activities.

## Versioning

This project uses Semantic Versioning (SemVer) with automated version bumping and changelog generation. See [VERSIONING.md](./VERSIONING.md) for detailed information about the versioning system.

### Quick Version Commands
```bash
npm run version:patch  # Bug fixes and minor improvements
npm run version:minor  # New features
npm run version:major  # Breaking changes
```

### Version Display
The current app version is automatically displayed in:
- **About page**: Shows version, build date, and environment
- **README.md**: Version badge in the header
- **CHANGELOG.md**: Detailed version history
- **VERSION file**: Centralized version tracking

The version is automatically updated across all locations when you run version bump commands.

## Tech Stack

- **Vue 3**: The core JavaScript framework for building the UI.
- **TypeScript**: Type-safe JavaScript for scalable app development.
- **Vite**: Fast build tool and development server.
- **Vuetify 4**: Material Design component framework for Vue.
- **Pinia**: State management for Vue 3.
- **Vue Router**: Official router for Vue.js for SPA navigation.
- **Supabase**: Backend-as-a-Service (BaaS) for authentication and database (PostgreSQL).
- **Chart.js & vue-chartjs**: Data visualization and charting.
- **date-fns & date-fns-tz**: Modern date utility library for formatting and manipulating dates.
- **jsPDF & jspdf-autotable**: PDF generation and table export.
- **PrismJS**: Syntax highlighting for code blocks.
- **XLSX**: Excel/CSV file parsing and export.
- **Sass**: CSS preprocessor for advanced styling.
- **@vueuse/core**: Collection of Vue composition utilities.

## Features

### 📊 Monthly Attendance Report (v0.6.0)
Full monthly report for Morning Satsang duties:

- **Summary statistics**: Members with duty, average attendance %, total duties, 100% attendance count
- **Searchable & sortable table**: Filter by name or gender, sort by any column
- **Color-coded percentages**: Green ≥80%, Orange 60–79%, Red <60%
- **Member detail modal**: Daily breakdown showing each duty date, status, and event name
- **Month/Year selector**: View any historical month
- **Error handling**: Retry button on load failure, skeleton loaders while fetching

Navigate to Morning Satsang Attendance → Monthly Report tab.

### 🆔 ID Card Management System (v0.4.0)
Complete ID card operations with modern UI and advanced features:

- **Card Issuance**: Issue new ID cards with QR code scanning and member search
- **Card Collection**: Collect cards with automatic status updates and transaction logging
- **Transaction History**: Comprehensive tracking of all card operations with detailed logs
- **QR Code Integration**: 
  - Live camera QR code detection using jsQR library
  - Manual QR code input as backup option
  - Automatic member lookup via QR codes
  - Smart workflow for already issued cards (triggers collection)
- **Bulk Operations**: Upload and process multiple cards efficiently
- **Real-time Statistics**: Dashboard with card status metrics and analytics
- **Export Functionality**: Export transaction data to CSV/Excel formats

### 📊 Member Management
- **Automated Registration Status**: Smart registration tracking based on SNSD number format
  - Automatic registration status determination (Registered/Unregistered)
  - SNSD pattern recognition: `SNSD` + year + number (e.g., `SNSD202012338`)
  - Database indexing for optimized registration status queries
- Member registration and profile management
- Attendance tracking and reporting
- Unit-wise organization and management
- Advanced search and filtering capabilities

### 📈 Analytics & Reporting
- Real-time dashboards with visual charts
- Attendance analytics and trends
- Export reports in multiple formats (PDF, Excel, CSV)
- Custom date range filtering

### 🔐 Security & Authentication
- Role-based access control
- Secure authentication with Supabase
- Row-level security policies
- Audit trail for all operations

### 📱 Mobile Native Optimization (Phase 1, v0.7.2)
- **Apple-style Home Screen Support**: Configurable app title, status bar styling, and home screen icons
- **Safe Area Insets**: Automatic padding and layout adjustments for notches and home indicators on iOS
- **Mobile-First CSS**: Tap highlight removal, enhanced touch interactions, reduced-motion accessibility
- **Viewport Optimization**: Dynamic viewport height (100dvh) for better UX on mobile browsers with address bars
- **Native Form Controls**: Mobile-optimized input types with proper `inputmode` attributes for better keyboard handling
- **Responsive Forms**: Collapsible form sections on mobile to reduce visual clutter (e.g., optional fields in registration)
- **Performance Optimized**: Built with esbuild minifier for efficient mobile bundle delivery

---

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Supabase account and project

### Installation
```bash
# Clone the repository
git clone <repository-url>
cd sevadal-app

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Update .env with your Supabase credentials

# Start development server
npm run dev
```

> **Database setup:** the canonical schema is `schema.sql` at the repo root
> (idempotent, versioned). Apply it to a Supabase project via the SQL editor or
> `psql`. The legacy `supabase/migrations/` directory has been consolidated into it.

### Environment Variables
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

This template should help get you started developing with Vue 3 and TypeScript in Vite. The template uses Vue 3 `<script setup>` SFCs, check out the [script setup docs](https://v3.vuejs.org/api/sfc-script-setup.html#sfc-script-setup) to learn more.

Learn more about the recommended Project Setup and IDE Support in the [Vue Docs TypeScript Guide](https://vuejs.org/guide/typescript/overview.html#project-setup).

---

## Sevadal Registration Page

A vertical registration form for Sevadal members, styled with the Sneat Vuetify VueJS Admin Template. Only the following fields are mandatory:
- Full Name
- Gender
- Unit

All other fields are optional. The form uses Vuetify's validation and compact field density for a modern, clean look.

---

## App Pages Overview

### RegisterSevadal.vue
Registration form for new Sevadal members. Only Full Name, Gender, and Unit are required. Other fields are optional. Data is saved to the `sevadal_members` table.

### SevadalMemberDetails.vue
View detailed information about a specific Sevadal member. Displays all member details (personal, contact, membership).

### EditSevadalMember.vue
Edit an existing Sevadal member's information. Allows authorized users to update member data.

### AttendanceReport.vue
Generate and view attendance reports for members. Filter attendance by date, event, or member. Export and view statistics.

### Dashboard.vue
Main dashboard for the application. Displays key statistics, recent activity, and quick links.

### Attendance.vue
Manage and record attendance for events. Mark, view, and edit attendance records.

### EventAttendanceReport.vue
Detailed attendance report for a specific event. Shows which members attended or were absent.

### Login.vue
User login page. Secure authentication for users.

### Profile.vue
User profile management. View and edit personal profile information.

### Events.vue
Manage events in the system. List, create, edit, and delete events. View event details and status.

### About.vue
Information about the app and organization. Describes the app's purpose and background.

### BulkUpload.vue
Bulk upload of Sevadal members. Upload members via Excel/CSV template with validation.

### QRCodeManagement.vue
Modern QR code assignment and management dashboard for members. Features include:
- **Modern Dashboard Layout**: Card-based design with real-time statistics and analytics
- **Member Search**: Fast search by name, ID, and designation with server-side filtering
- **QR Code Scanner**: Camera support with streamlined interface (manual entry removed)
- **Real-time Analytics**: Live coverage metrics, unit distribution, and recent activity
- **Export Functionality**: CSV export for QR data and analytics
- **Progress Indicators**: Visual feedback for loading states and operations
- **Mobile Responsive**: Optimized for all devices with touch-friendly interface

### QRAttendance.vue
Streamlined QR code attendance marking page with enhanced user experience. Features include:
- **Camera-Only Scanning**: Removed manual QR entry for cleaner, focused interface
- **Quick Check-in**: Scan QR codes for instant attendance marking
- **Auto Status**: QR scans automatically mark "Present on Vardi"
- **Flexible Validation**: Supports both JSON and raw QR code formats
- **Real-time Updates**: Live attendance statistics and recent check-ins
- **Mobile Optimized**: Works on all devices with camera support
- **Enhanced Error Handling**: Improved camera permission handling and retry functionality

### SevadalMembers.vue
List and manage all Sevadal members with enhanced performance. Features include:
- **Server-side Pagination**: Efficient data loading for large datasets using Supabase `.range()`
- **Advanced Search**: Server-side search across multiple fields (name, ID, contact, email) with debounced filtering
- **Smart Filtering**: Filter by status, gender, and other criteria with 300ms debounce
- **Performance Optimized**: Eliminates full-table fetches for better performance with large member lists
- **Responsive Design**: Mobile-friendly interface with touch-friendly controls

### Home.vue
Home or landing page for the app. Welcome message and quick stats.

### SignUp.vue
User registration page. Allows new users to create an account.

---

## Key Features

### 🔍 QR Code Management (Enhanced in v0.3.6)
- **Modern Dashboard**: Card-based layout with real-time analytics and visual progress indicators
- **Advanced Search**: Server-side search across multiple fields with debounced filtering
- **Real-time Statistics**: Live QR code coverage metrics and unit distribution analytics
- **Export Functionality**: CSV export for QR data and comprehensive analytics
- **Streamlined Interface**: Camera-only QR scanning with enhanced user experience
- **Mobile Optimized**: Responsive design with touch-friendly controls and micro-interactions
- **Performance Optimized**: Efficient data loading and visual feedback systems

### 📱 QR Attendance (Enhanced in v0.3.6)
- **Camera-Only Scanning**: Streamlined interface with manual QR entry removed
- **Quick Check-in**: Instant attendance marking via QR code scanning
- **Auto Status Assignment**: QR scans automatically mark "Present on Vardi"
- **Enhanced Validation**: Support for both JSON and raw QR code formats
- **Real-time Updates**: Live attendance statistics and recent check-in tracking
- **Mobile First**: Optimized camera access with improved error handling
- **Better UX**: Enhanced camera permission handling and retry functionality

### 📊 Member Management (Enhanced in v0.3.6)
- **Complete Registration**: Full member profile management with validation
- **Server-side Search**: Advanced search across multiple fields with debounced filtering (300ms)
- **Performance Optimized**: Server-side pagination eliminates full-table fetches for large datasets
- **Smart Filtering**: Filter by status, gender, and other criteria with efficient data loading
- **Bulk Operations**: Excel/CSV upload with comprehensive validation
- **Detailed Profiles**: Comprehensive member information display with QR code status
- **Responsive Design**: Mobile-friendly interface with touch-friendly controls

### 📅 Event & Attendance
- **Event Management**: Create, edit, and track events with status alignment
- **Attendance Tracking**: Manual and QR-based attendance marking
- **Comprehensive Reports**: Detailed attendance analytics
- **Export Options**: PDF, Excel, and CSV exports

### ⚡ Performance Improvements (v0.3.6)
- **Server-side Pagination**: Efficient data loading using Supabase `.range()` for large datasets
- **Debounced Search**: 300ms debounce on search inputs to reduce API calls
- **Optimized Filtering**: Server-side filtering across multiple fields using `ilike()`
- **Reduced Data Transfer**: Eliminates full-table fetches for better performance
- **Mobile Optimization**: Enhanced responsive design and touch-friendly interfaces
- **Real-time Feedback**: Loading states and progress indicators for better UX

---

## Changelog

### [Dashboard.vue]

#### 2025-06-27
- **Changed:** Updated percentage displays to show 2 decimal places for better precision
- **Fixed:** Recent Event Attendance percentage now displays with 2 decimal points (e.g., 16.35% instead of 16%)
- **Fixed:** Male/Female attendance percentages in Recent Events now display with 2 decimal points
- **Fixed:** Monthly Growth and Monthly Attendance Rate percentages now display with 2 decimal points
- **Changed:** Updated Total Members tile to show active members as the main count instead of total members
- **Added:** Gender-specific active member counts (Male/Female) display in the Total Members tile with appropriate icons

### [RegisterSevadal.vue]
- Added a vertical registration form for Sevadal members.
- Only Full Name, Gender, and Unit are required fields; all others are optional.
- Styled using Sneat Vuetify vertical form layout.

### [SevadalMembers.vue]

#### 2025-11-19
- **Added:** Server-side pagination with offset-based fetching using Supabase `.range()`
- **Added:** Server-side search using `ilike()` across multiple fields (full_name, new_p_no, contact_no, father_name, email)
- **Added:** Server-side filtering for status and gender with debounced search (300ms)
- **Changed:** Replaced client-side filtering with server-side filtering and pagination
- **Changed:** Data table now uses server-side pagination mode with `server-items-length` prop
- **Fixed:** Improved performance for large member datasets by eliminating full-table fetches
- **Removed:** "All" option from items-per-page selector (server-side pagination requires explicit page size)

### [Events.vue]

#### 2025-08-12
- **Changed:** Aligned status filter options with internal status keys: `['upcoming', 'ongoing', 'past']` (replaced `Completed` with `past`)
- **Added:** New event category option: "Annual Satsang Program" in event creation/editing

### [MorningSatsangAttendance.vue]

#### 2026-04-05
- **Changed:** Added clarifying comment to `filteredAssignable` computed property documenting that it must never mutate `selectedIds` or `preAssignedIds`, and that pre-selected IDs are retained regardless of visible filter state.

#### 2026-04-04
- **Changed:** Mark attendance tab offers three statuses — Present on Vardi, Present, Absent — matching `sevadal_attendance` / morning table constraints; roster reload preserves saved Present vs Present on Vardi.
- **Added:** Morning Satsang Attendance page (`/morning-satsang-attendance`) with tabs for duty assignment (search, gender/group filters, last duty date, auto rotation + multi-select assign), marking (card list defaulting to Present on Vardi, sticky submit), and monthly report cards with progress bars.
- **Added:** Pinia store `morningSatsang` calling only Supabase RPCs for list/assign/mark/report (no client-side business rules).

### [Backup]

#### 2025-08-12
- **Removed:** Backup feature (view, composable, routes, menu, Edge Functions, and migration)


#### 2025-06-27
- **Added:** Mobile responsive filter adjustments for screens up to 768px width
- **Fixed:** Filter input fields now resize to fit mobile screens without horizontal scrolling
- **Improved:** Mobile filter layout with proper spacing and touch-friendly sizing
- **Enhanced:** Chip sizes and font sizes optimized for mobile devices

#### 2025-06-27
- **Changed:** Renamed 'Seva Group' column to 'Group' and moved it after the Status column in the members table.

#### 2025-06-27
- **Added:** Seva Group column to the members table, styled like the status column using a chip.

#### 2025-06-27
- **Added:** Gender filter to the Sevadal Members page, allowing users to filter members by gender.

---

## Database schema (single source of truth)

The complete Supabase schema lives in **[`schema.sql`](./schema.sql)** — one
versioned, idempotent file (tables, functions, triggers, RLS, grants).

- **Apply:** `psql "$DATABASE_URL" -f schema.sql` (safe to re-run; converges to the same state)
- **Change it:** edit `schema.sql`, bump the version in its header, add a row to
  `public.schema_version`, note the change in the header CHANGELOG
- **History:** the old `supabase/migrations/` files were consolidated into
  `schema.sql` v1.0.0 (2026-12-16); provenance and corrections are in §13 of that file

## Project quality

Four machine-enforced gates run in CI (`.github/workflows/ci.yml`):

| Gate | Command | Target |
|------|---------|--------|
| A · Typecheck | `npx vue-tsc --noEmit` | 0 errors |
| B · Tests | `npm test` | 0 failures (incl. schema.sql ⇄ database.ts drift check) |
| C · Build | `npm run build` | production build passes |
| D · Design audit | `npx impeccable detect src/` | 0 blocking findings |

- `IMPROVEMENT_PLAN.md` — step-by-step improvement tracker (low → high complexity)
- `docs/audits/DESIGN_AUDIT.md` — design/UX/accessibility/performance audit
- Security audit artifacts live outside the repo (see `IMPROVEMENT_PLAN.md` §0.7)
