# Changelog

## [0.9.0] - 2026-10-30

### Added
- **Vite 8 & Rolldown Bundler**: Migrated build toolchain to Vite 8 with next-generation Rolldown engine, slashing production build time from ~16s to ~2.4s.
- **Vue Router 5 & Modern Navigation Guards**: Upgraded to Vue Router 5 and refactored `beforeEach` navigation guards from the deprecated `next()` callback pattern to the standard direct `return` pattern.
- **Pinia 4 & VueUse 15**: Upgraded state management to Pinia 4 and composables to VueUse 15.

### Changed
- **Vite Configuration**: Migrated `manualChunks` in `vite.config.ts` and `vite.config.js` to Rolldown-compatible function syntax for isolated vendor bundling (`vue-vendor`, `vuetify-vendor`, `supabase-vendor`, `pdf-vendor`).
- **Core Framework Dependencies**: Upgraded `vue` to `3.5.44`, `vuetify` to `4.3.1`, `@vitejs/plugin-vue` to `6.0.10`, and `vite-plugin-vue-devtools` to `8.2.1`.
- **Utility & Dev Dependencies**: Upgraded `chart.js` (4.6.1), `vue-chartjs` (5.3.4), `date-fns` (4.4.0), `jspdf` (4.2.1), `jspdf-autotable` (5.0.9), `qrcode.vue` (3.11.0), `sass` (1.107.0), `terser` (5.51.2), and `@vue/devtools` (8.2.1).

### Fixed
- **Vue Router Deprecation Warning**: Eliminated `[VUE_ROUTER_R0025]` runtime warning on route navigation.
- **TypeScript & Type Checker Alignment**: Pinned `typescript` (`^5.8.3`) and `vue-tsc` (`^2.2.12`) to maintain zero-error type checking across all 21 view templates.

---



## [0.8.3] - 2026-10-30

### Fixed
- **Mobile Bottom Sheet Dialog Display**: Fixed mobile bottom-sheet CSS layout where `align-self: flex-end` on `.mobile-bottom-sheet` collapsed the `VOverlay` flex container in `.v-application`, pushing the event dialog content off-screen and leaving only a blank gray scrim. Corrected target selector to style `.v-overlay__content` and nested `.v-card`.
- **Event Creation & Edit Dialog Transitions**: Added native smooth bottom-slide transitions (`dialog-bottom-transition`) and full-width sheet sizing for mobile screens.
- **Delete Event Confirmation**: Fixed variable mismatch where `deleteEvent` updated `showDeleteDialog` instead of the bound `deleteDialog` ref.

---



## [0.8.2] - 2026-10-17

### Added
- **`public/robots.txt`**: Added static robots.txt to prevent SPA fallback serving HTML on crawler requests.
- **`public/sw.js` Service Worker**: Added lightweight caching service worker controlling page and `start_url` for complete PWA compliance and offline support.

### Changed
- **Async Font Loading**: Optimized Google Fonts in `index.html` with asynchronous stylesheet loading to eliminate ~1,050ms render-blocking time.
- **Font Display Swap**: Added `font-display: swap` for Material Design Icons so icons and text remain visible during font load.
- **Meta Description & Viewport**: Added meta description for SEO and cleaned up viewport tag attributes.
- **Accessibility Contrast**: Enhanced text contrast for `.text-medium-emphasis`, field labels, and `on-surface-variant` to comply with WCAG AA standards.

---



## [0.8.1] - 2026-10-17

### Fixed
- **Blank Screen on App Load:** Wrapped `AppLayout.vue` in a single root `<v-layout class="app-layout">` element to satisfy Vue Router 4 single-root component requirements and prevent layout fragments from collapsing into a blank screen.
- **Auth Store Profile & Error Resilience:** Handled non-existent user profile records safely using `.maybeSingle()`, added fallbacks for user metadata role and full name, and prevented uncaught errors in `initialize()` and `onAuthStateChange`.
- **User Role Subtitle Display:** Added user role subtitle ("Administrator", "Sevadal Adhikari", "Moderator", "Member") under user profile name in both the rail navigation drawer header and the user account popup menu in `AppLayout.vue`.
- **Window Scrolling Across Layouts:** Verified non-locking vertical window scrolling (`overflow-y: auto`, `min-height: 100dvh`) without nested `<v-app>` containers.

---



## [0.8.0] - 2026-10-17

### Added
- **Restored Permanent Rail Navigation Drawer:** Restored original side menu behavior from `sndt_sevadal` repository with `:rail="rail"`, `permanent`, hover-to-expand (`@mouseenter="rail = false"`, `@mouseleave="rail = true"`), chevron toggle button, and header hamburger toggle (`@click="drawer = !drawer"`), with `0.2s` width transition.
- **Fluid Mobile Bottom Sheets:** Upgraded modals across `EditSevadalMember`, `MemberDetailModal`, `EventForm`, `Events` (edit and delete confirmation), `IDCardOperations` (collect, replace, lost, damaged), `QRScannerDialog`, `Login` (password reset), and `SignUp` (terms) to slide up as responsive bottom sheets with grab handles on touch screens.
- **Multimodal Audio-Haptic Feedback:** Created `src/utils/haptics.ts` implementing Apple Design Principle: Causality & Utility via Web Vibration API (40ms success pulse, [60, 40, 60] error buzz, 20ms tap), integrated into `QRScanner.vue`, `QRAttendance.vue`, and `QRScannerDialog.vue`.
- **Adaptive Touch Ergonomics (Cards vs. Tables):** Implemented mobile card stack with pagination in `SevadalMembers.vue` on `smAndDown` while keeping dense `v-data-table` on `mdAndUp`. Configured `Events.vue` to default to cards view on mobile devices.
- **PWA Assets:** Added `manifest.webmanifest` and high-resolution icons (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) to `public/icons/`.
- **Active Touch Feedback:** Added `:active` press scale (`0.97`) with 100ms ease-out timing on buttons, tabs, and interactive controls.

### Changed
- **Unified Single App Shell:** Removed nested `<v-app>` in `AppLayout.vue`, establishing `App.vue` as the single root shell with proper `100dvh` viewport handling.
- **Modern Viewport Units:** Replaced remaining `100vh` occurrences with `100dvh` in `sneat-theme.scss`, `AccessDenied.vue`, `QRCodeManagement.vue`, and `IDCardOperations.vue`.
- **Translucent Chrome:** Added backdrop blur and safe-area insets (`env(safe-area-inset-top)` / `env(safe-area-inset-bottom)`) to `AppLayout` app bar and mobile navigation.
- **Typography & Button Styling:** Set `system-ui` font priority in `style.css` and removed uppercase button default in `main.ts` for clean sentence-case labels.
- **Aligned Theme Colors:** Updated `index.html` theme-color meta tags to `#f5f5f9` (light) and `#25293c` (dark) matching the Sneat header surfaces, dynamically synchronized via Vuetify theme watcher in `App.vue`.
- **Accessible Form Touch Targets:** Replaced dense `density="compact"` inputs with `density="comfortable"` and added `min-height: 44px` on coarse pointers across `RegisterSevadal.vue`, `QRAttendance.vue`, `EventAttendanceReport.vue`, `MorningSatsangAttendance.vue`, and `Events.vue`. Added virtual keyboard optimization (`enterkeyhint="next|done"`, `inputmode="tel|numeric|email|search"`).

### Fixed
- **User Role Subtitle Display:** Added user role subtitle ("Administrator" / "Sevadal Adhikari" / "Moderator" / "Member") directly below the user's name in both the permanent rail drawer header and the user account menu dropdown. Fixed `isUserProfile` type guard in `src/stores/auth.ts` to support nullable `full_name` and fallback to user metadata.
- **Content Letterboxing:** Removed redundant safe-area padding stacking on `#app`, `.v-application`, and `.app-shell`.
- **UA Sniffing Removed:** Deleted user-agent sniffing and innerWidth checks in `main.ts`, `App.vue`, and `qrScanner.ts` in favor of capability media queries `(hover)` and `(pointer: coarse/fine)`.
- **Sticky Hover on Mobile:** Gated ungated `:hover` styles behind `@media (hover: hover) and (pointer: fine)` across `sneat-theme.scss`, `Home.vue`, `DashboardStats.vue`, `AnalyticsCard.vue`, `EventsSection.vue`, `AttendanceReport.vue`, `IDCardOperations.vue`, `About.vue`, `CardIssueForm.vue`, and `SevadalMembers.vue`.
- **Reduced Motion Feedback:** Replaced 0.01ms instant motion kill in `mobile.css` with 200ms opacity cross-fades that preserve essential visual state feedback.
- **Input Auto-Zoom:** Enforced 16px minimum font size for form inputs across `mobile.css` and `SevadalMembers.vue` to eliminate unwanted page zoom on touch focus.
- **Page Scrolling Across Desktop & Mobile:** Resolved locked scroll containers:
  - Removed redundant nested `<v-layout fill-height>` wrapper from `AppLayout.vue` so layout components attach directly to the root `<v-app>` shell.
  - Removed `overscroll-behavior-y: none` from `body` and `overscroll-behavior-y: contain` from `.v-main`, restoring smooth, uninterrupted window wheel and touch scrolling.
  - Removed conflicting flex overrides on `#app`, `.v-application`, and `.v-container` in `style.css`.
  - Removed root `scroll-behavior: smooth` to eliminate trackpad and wheel event stuttering.
  - Refined router navigation guard to preserve public access to child routes (`/about`, `/register-sevadal`) while enforcing auth on protected pages.

---



## [0.7.2] - 2026-10-17

### Added
- **Mobile Native Optimization (Phase 1):** Added mobile-specific meta tags (`viewport-fit=cover`, `apple-mobile-web-app-capable`, theme color support) for native app experience on iOS and Android
- New `src/assets/mobile.css` with mobile optimizations: tap highlight removal, safe area insets, touch-action controls, reduced-motion accessibility support
- Mobile detection in `src/main.ts` with responsive body class assignment (`is-mobile`, `is-desktop`)

### Changed
- Updated `index.html` with comprehensive mobile meta tags for viewport configuration and home screen support
- Optimized `src/views/Login.vue` with mobile-first layout, safe area padding, and `inputmode` attributes for better mobile keyboard handling
- Refactored `src/views/RegisterSevadal.vue` with collapsible form sections (v-expansion-panels) to reduce mobile screen clutter
- Updated `src/App.vue` to track mobile state and apply safe area padding dynamically
- **Build System:** Switched minifier from Terser to esbuild for better memory efficiency; increased Node memory allocation to 4096MB to handle large bundle
- Increased `chunkSizeWarningLimit` in `vite.config.ts` to 1500KB for more realistic bundle size reporting

### Fixed
- CSS import order in `src/style.css`: Moved `@import` statements before other CSS declarations to comply with CSS specification
- Build failures caused by memory exhaustion during minification by switching to esbuild minifier
- `scripts/build.cjs` wrapper script to handle Node memory flags correctly on Windows

### Removed
- 

---



## [0.7.1] - 2026-09-08

### Fixed
- Restored pre-v4 button and menu colors. Vuetify 4 no longer resets native `button`/`a` styles, so Vite’s default dark buttons (`#1a1a1a`) and purple links (`#646cff`) were covering Vuetify. Removed those global rules, set `on-primary`/`on-error` (etc.) to white, uppercase buttons, and Sneat gray nav/menu text.

---



## [0.7.0] - 2026-09-08

### Added
- Vuetify 4 compatibility styles (`src/styles/layers.css`, `src/styles/vuetify-v3-compat.css`) so existing `text-h*` and `elevation-*` classes keep working during the v3 → v4 upgrade.

### Changed
- **UI framework:** Upgraded [Vuetify](https://vuetifyjs.com/en/) from 3.8.8 to **4.2.0**. Kept light theme as default and restored v3 display breakpoints (`md` 960 / `lg` 1280 / `xl` 1920).
- Grid: `v-row` `justify`/`align`/`dense` replaced with utility classes and `density="compact"` per the [upgrade guide](https://vuetifyjs.com/en/getting-started/upgrade-guide/).
- Selects: `item.raw` in `#item` slots now uses `item` (v4 slot `item` is the raw value).
- Login/SignUp/AccessDenied: `v-container` uses `fill-height d-flex align-center flex-wrap` so vertical centering still works.

### Fixed
- Vite `optimizeDeps` now pre-bundles Vuetify overlay modules so dialogs/selects stack correctly in dev.

### Removed
- Unused `vuetify-use-dialog` (peer-locked to Vuetify 3).

---



## [0.6.1] - 2026-04-12

### Added
- **Morning Satsang — Assign tab pre-selection**: "Assigned" chip (success/tonal, x-small) now appears next to each member already in the duty roster for the selected date + event. Checkboxes are automatically pre-checked from DB state when date + event are selected. `preAssignedIds` keeps chip visible even when user unchecks.
- **Morning Satsang category in Event forms**: "Morning Satsang" added to the Category dropdown in both Create New Event (`EventForm.vue`) and Edit Event (`Events.vue`) forms.
- **Dashboard — Morning Satsang section**: New `MorningSatsangStats` card on the Dashboard showing current month's total duties, present count, absent count, average attendance %, and last 5 duty dates with per-date present/absent counts. Links to Morning Satsang Attendance page.
- **Database migration `20260412_exclude_morning_satsang_from_attendance_report.sql`**: Updated `get_attendance_report` RPC to exclude Morning Satsang category events from Member Attendance Report using both category and event name filters.

### Changed
- **`EventCategory` type**: Added `'Morning Satsang'` to the `EventCategory` union type in `src/types/event.ts`.
- **Dashboard Recent Events**: Morning Satsang events excluded from the Recent Events table on the Dashboard.
- **Attendance page event dropdown**: Morning Satsang events excluded from the Select Event dropdown on `/attendance`.
- **Event Attendance Report dropdown**: Morning Satsang events excluded from the Select Event dropdown on `/event-attendance-report`.
- **Member Attendance Report**: Morning Satsang attendance excluded from `/attendance-report` — both the RPC (`get_attendance_report`) and the direct Supabase queries in `AttendanceReport.vue` now filter out Morning Satsang events.

---

---

## [0.6.0] - 2026-04-12

### Added
- **Monthly Attendance Report** (`/morning-satsang-attendance` → Monthly Report tab): Full monthly report for Morning Satsang duties with summary statistics cards (members with duty, avg attendance, total duties, 100% attendance count), searchable and sortable member table, gender filter, color-coded attendance percentages (≥80% green, 60–79% orange, <60% red), and per-member daily breakdown modal.
- **Gender display in report table**: Member gender shown below name with gender-based avatar color (pink for female, blue for male).
- **Error handling with retry**: Report table shows error alert with Retry button on RPC failure.
- **Skeleton loaders**: Summary stat cards show skeleton loaders while data is fetching.
- **Month/Year selector**: Report tab includes month and year dropdowns to view any historical month.
- **Database (migration `20260412_morning_attendance_report.sql`)**: RPCs `get_monthly_morning_report(TEXT)`, `get_member_morning_detail(UUID, TEXT)`, `get_monthly_morning_summary_stats(TEXT)` with correct schema joins and gender column.
- **AGENTS.md**: Added project documentation for AI coding agents.

### Changed
- **`.gitignore`**: Excluded `.cursor/`, `.windsurf/`, and `.kiro/` AI tool folders from version control.
- **Migration `20260404_morning_satsang_attendance.sql`**: Removed old `get_monthly_morning_report(date)` overload to prevent Supabase PGRST203 function resolution errors.

### Fixed
- **PGRST203 overload conflict**: Resolved "could not choose best candidate function" error caused by two versions of `get_monthly_morning_report` with different parameter types (`date` vs `text`).
- **Empty report table**: `fetchMonthlyReport` was never called on mount — fixed by calling both report RPCs together in `loadData()`.
- **Non-reactive month prop**: Converted `monthFirstDay()` from a plain function to a `computed` ref so month/year selector changes reactively update the report.

---

## [0.5.1] - 2026-04-04

### Changed
- **Morning Satsang — Mark attendance**: Status choices now match event attendance: **Present on Vardi**, **Present**, and **Absent** (aligned with `sevadal_attendance` status check).

---

## [0.5.0] - 2026-04-04

### Added
- **Morning Satsang Attendance**: New module at `/morning-satsang-attendance` with duty assignment (auto rotation + multi-select), fast card-based marking (default Present on Vardi), and monthly analytics. All writes go through Supabase RPCs; menu item added in the app shell.
- **Database (migration `20260404_morning_satsang_attendance.sql`)**: Tables `morning_satsang_duty` and `morning_satsang_attendance`, RLS by role (assign vs mark), RPCs `list_morning_members_for_assignment`, `assign_morning_vardi`, `assign_morning_duty_selected`, `get_morning_marking_roster`, `mark_morning_attendance`, `get_monthly_morning_report`, view `all_attendance`, and attendance metadata trigger for the morning table.

---

## [0.4.8] - 2026-03-16

### Fixed
- **Excel Export Date Handling**: Fixed critical bug where custom date ranges were not applied correctly to Excel exports
  - Resolved `dateRange.value?.start?.split is not a function` TypeError when date objects were passed
  - Implemented strict IST timezone handling for all date operations using `formatDateIST()` utility
  - Updated `exportToExcel()` function to validate date ranges before processing
  - Fixed Supabase RPC parameters to use YYYY-MM-DD format in IST timezone consistently
  - Enhanced error handling with proper date validation and logging
  - Removed duplicate download fallback that was creating UUID-named files
- **Supabase Import Path**: Fixed broken import path from `@/lib/supabaseClient` to `@/lib/supabase`
  - Resolved Vite dev server "Failed to resolve import" error
  - Updated all Supabase imports to use correct file path
  - Verified Vite alias configuration points to `/src` directory correctly
- **Excel Export Filename**: Enhanced filename format to include filter type and date range
  - Changed from `attendance_report_YYYY-MM-DD.xlsx` to `attendance_report_FilterType_from_startDate_to_endDate.xlsx`
  - Added filter type (Custom, Monthly, Quarterly, etc.) to filename
  - Included actual date range in filename for better file organization
  - Applied same format to both Excel and CSV exports for consistency

### Changed
- **Date Utilities**: Consolidated and enhanced `formatDateIST()` function in `dateUtils.ts`
  - Removed duplicate function definitions and fixed TypeScript errors
  - Updated `getDateRangeForFilter()` to use IST timezone for all date ranges
  - Ensured all date operations return YYYY-MM-DD format in Asia/Kolkata timezone
- **Attendance Report Store**: Updated all date handling to use IST timezone
  - Modified `fetchAttendance()` and `fetchAllActiveMembersForReport()` to use `formatDateIST()`
  - Enhanced logging for better debugging of export processes
  - Improved error messages for invalid date ranges

---

## [0.4.7] - 2026-03-15

### Added
- 

### Changed
- 

### Fixed
- 

### Removed
- 

---



## [0.4.6] - 2026-03-15

### Fixed
- **Attendance Report Database Error**: Fixed critical SQL error in `get_attendance_report` RPC function causing quarterly filter to fail
  - Resolved "aggregate function calls cannot be nested" PostgreSQL error
  - Fixed "column must appear in GROUP BY clause" SQL syntax error  
  - Restructured query using Common Table Expressions (CTEs) to avoid nested aggregates
  - Separated pagination logic from aggregation context to prevent GROUP BY conflicts
  - Maintained backward compatibility with existing frontend data structure
  - Tested quarterly, monthly, and custom date range filters successfully

---

## [0.4.5] - 2026-02-09

### Added
- 

### Changed
- 

### Fixed
- **Attendance Duplicate Entries Bug**: Complete resolution of duplicate attendance entries created when marking attendance from both `/attendance` and `/qr-attendance` pages
  - Implemented database-level unique constraint on `(member_id, event_id)` combination to prevent duplicates
  - Added PostgreSQL `upsert_attendance_record` RPC function for atomic insert/update operations
  - Fixed QR attendance logic to use upsert function instead of direct INSERT, preventing race conditions
  - Added automatic metadata trigger for consistent attendance record updates
  - Enhanced error handling with clear user feedback for duplicate prevention
  - Tested both manual and QR attendance workflows to ensure consistent behavior
  - Database constraint prevents simultaneous duplicate entries from multiple sources

### Removed
- 

---


## [0.4.4] - 2026-02-02

### Added
- Complete ID card reissue functionality with automatic detection
- Database-level business rules enforcement for ID card operations
- Comprehensive transaction logging and audit trail
- Automatic reissue handling when duplicate card numbers are detected

### Changed
- Simplified frontend service to trust database validation (80% code reduction)
- Consolidated ID card documentation into single comprehensive guide
- Moved all ID card validation logic to database triggers
- Enhanced error handling with clear user feedback

### Fixed
- UUID validation error in reissue functionality
- Data inconsistency issues with JSON array card numbers
- Race conditions in card issuance validation
- Duplicate key constraint violations with proper error messages

### Removed
- Redundant ID card documentation files (consolidated into single guide)
- Outdated SQL files merged into comprehensive migration
- Complex frontend validation logic replaced by database constraints

---



## [0.4.3] - 2026-01-22

### Added
- 

### Changed
- 

### Fixed
- **QR Card Duplicate Issue**: Complete resolution of QR card scanning constraint errors
  - Implemented multi-method conflict resolution for database constraint violations
  - Added intelligent reissuance vs genuine duplicate detection
  - Enhanced error handling with proper TypeScript typing
  - Added UPSERT fallback approach for edge cases
  - Improved transaction logging for audit trail
- **ID Card Operations**: Enhanced QR scanning workflow
  - First QR scan now properly issues new cards
  - Second QR scan automatically triggers collection dialog
  - Third QR scan allows reissuance of existing cards
  - Support for multiple issue/collection cycles
- **Documentation**: Consolidated all ID card operations documentation
  - Merged multiple documentation files into comprehensive guide
  - Added complete database schema with constraints and indexes
  - Included manual workflow procedures for reliable operations
  - Added troubleshooting guides and best practices
- **Code Quality**: Removed debug logs and improved error messages
  - Enhanced TypeScript type safety throughout ID card services
  - Optimized database queries with proper indexing
  - Improved user experience with clear error messages 

### Removed
- 

---



## [0.4.2] - 2026-01-15

### Added
- **Registration Status Enhancement**: Automated member registration tracking
  - Added `registration_status` column to `sevadal_members` table
  - Automatic registration status determination based on SNSD number format
  - SNSD pattern recognition: `SNSD` + year + number (e.g., `SNSD202012338`)
  - Two registration states: 'Registered' and 'Unregistered'
  - Database indexing for optimized registration status queries
  - TypeScript interface updates for type safety

### Changed
- **Member Data Logic**: Enhanced member registration tracking
  - Registration status automatically derived from `new_p_no` format
  - Simplified registration workflow with automated status assignment
  - Improved data integrity with database constraints
  - Enhanced member filtering capabilities by registration status

### Fixed
- 

### Removed
- 

---



## [0.4.1] - 2026-01-13

### Added
- **PDF Export Enhancement**: Advanced PDF export with gender-based tables
  - Separate male and female ID card tables with serial numbering
  - Gender field integration from sevadal_members table
  - Automatic gender population during card issuance
  - Case-insensitive gender filtering for accurate data separation
  - Latest status filtering to show only current card status per member
  - Enhanced debugging with detailed console logging for troubleshooting

### Fixed
- **PDF Export Data Issues**: Resolved empty tables and data filtering problems
  - Fixed case-sensitivity issue in gender filtering (male/Male, female/Female)
  - Resolved TypeScript compilation errors with proper type annotations
  - Fixed data source to use latest cards instead of duplicate entries
  - Added comprehensive debugging for data visibility
- **Database Migration**: Added gender field to id_cards table
  - Proper gender field synchronization from sevadal_members table
  - Database indexing for improved gender-based queries
  - Automatic data migration for existing records

## [0.4.0] - 2026-01-13

### Added
- **Complete ID Card Management System**: Full-featured ID card operations with modern UI
  - Card issuance with QR code scanning and member search
  - Card collection with automatic status updates
  - Transaction history tracking with detailed logs
  - Bulk upload functionality for multiple cards
  - Real-time statistics dashboard
- **Advanced QR Code Integration**: Camera-based scanning with fallback options
  - Live camera QR code detection using jsQR library
  - Manual QR code input as backup
  - Automatic member lookup via QR codes
  - Smart workflow for already issued cards (triggers collection)
- **Enhanced Transaction Management**: Comprehensive transaction tracking
  - Issue, collect, reissue, and replace operations
  - Detailed transaction history with filtering
  - Transaction summary cards with statistics
  - Export functionality for transaction data
- **Database Schema & Migrations**: Robust backend infrastructure
  - ID cards table with status tracking
  - Transactions table with audit trail
  - Member data synchronization
  - Row-level security policies

### Changed
- **UI/UX Improvements**: Enhanced user interface across all components
  - Modern card-based layouts with hover effects
  - Improved button visibility and accessibility
  - Better loading states and empty state handling
  - Responsive design for mobile compatibility
- **Performance Optimizations**: Faster data loading and smoother interactions
  - Optimized database queries with proper indexing
  - Efficient state management with Pinia stores
  - Reduced API calls through smart caching
  - Improved error handling and user feedback

### Fixed
- **Database Issues**: Resolved critical database conflicts and errors
  - Fixed Supabase PGRST109 errors with explicit query ordering
  - Resolved duplicate card number constraint violations
  - Fixed database trigger conflicts causing data overwrites
  - Proper handling of 406 Not Acceptable errors
- **JavaScript/TypeScript Issues**: Clean code and error-free execution
  - Fixed JavaScript hoisting errors in Vue components
  - Resolved all TypeScript build errors
  - Fixed Vue template compilation issues
  - Proper async/await error handling
- **UI/UX Bugs**: Polished interface and smooth interactions
  - Fixed icon visibility issues in action buttons
  - Resolved dialog size and scrolling problems
  - Fixed transaction history display issues
  - Improved QR scanner video integration

### Removed
- **Debug Elements**: Clean production-ready interface
  - Removed debug buttons and test components
  - Eliminated console logging and debug alerts
  - Cleaned up development-only UI elements
  - Streamlined user-facing interface

---

## [0.3.6] - 2026-01-05

### Added
- **Modern QR Code Management Dashboard**: Complete UI overhaul with enhanced user experience
  - Card-based statistics layout with hover effects and animations
  - Real-time QR code coverage metrics with visual progress bars
  - Unit-wise distribution analytics with coverage percentages
  - Recent activity timeline with visual indicators
  - Export functionality for QR data (CSV format)
  - Enhanced search and filtering capabilities
- **Enhanced QR Attendance Experience**: Streamlined camera-only scanning
  - Removed Manual QR Code Entry for cleaner interface
  - Improved camera-focused user guidance
  - Enhanced error handling with retry functionality
  - Updated UI messages for better user experience

### Changed
- **QR Code Management Page**: Complete redesign with modern dashboard layout
  - Responsive design optimized for all devices
  - Micro-interactions and smooth transitions
  - Better visual hierarchy and information architecture
  - Real-time statistics with loading indicators
- **QR Attendance Scanner**: Simplified to camera-only operation
  - Streamlined user flow focused on QR code scanning
  - Enhanced camera permission handling
  - Improved error messages and user guidance

### Fixed
- **Template Structure**: Fixed missing closing div tags in QRScanner component
- **TypeScript Errors**: Resolved type issues in QRCodeManagement component
- **Build Issues**: Eliminated Vue template validation errors
- **UI Consistency**: Standardized component styling and interactions

### Improved
- **Performance**: Optimized component rendering and data loading
- **Mobile Experience**: Enhanced responsive design for mobile devices
- **Accessibility**: Improved WCAG compliance and keyboard navigation
- **User Experience**: Added loading states, progress indicators, and feedback

---

### Added
- **QR Code Field in Member Details**: Display QR code information in member profile
  - Added QR code field to SevadalMemberDetails page
  - Visual indicator for QR code status (assigned/not assigned)
  - Copy-to-clipboard functionality for QR codes
  - Success feedback when QR code is copied
  - Icons to show QR code availability status

### Changed
- Enhanced member details view to include QR code information
- Improved user experience with interactive QR code field

### Fixed
- Added missing QR code display in member details page

---

## [0.3.4] - 2026-01-05

### Added
- **Enhanced QR Attendance Instructions**: Comprehensive user guidance for QR attendance
  - Detailed step-by-step instructions with visual icons
  - QR code requirements section with best practices
  - Mobile device tips for better scanning experience
  - Important notes about attendance rules and time selection
  - Pro tips for optimal QR code scanning conditions
  - Contextual scanner instructions when event is selected

### Changed
- Improved QR attendance page layout with better visual hierarchy
- Enhanced user experience with clear, actionable instructions
- Added contextual guidance throughout the attendance workflow

### Fixed
- Enhanced QR attendance user interface for better usability
- Improved instruction clarity and organization

---

## [0.3.3] - 2026-01-05

### Added
- **Role-Based Access Control**: Complete admin-only feature restrictions
  - Admin-only protection for Bulk Upload and QR Code Management features
  - Professional Access Denied page with clear messaging and navigation options
  - Navigation menu filtering based on user roles
  - Security audit logging for unauthorized access attempts
  - Direct URL access protection with automatic redirect to access denied page

### Changed
- Enhanced router navigation guard to support role-based access control
- Updated AppLayout navigation to dynamically show/hide admin features
- Improved security logging for access control monitoring

### Fixed
- Resolved TypeScript build errors in QR scanner components
- Fixed navigation menu rendering for role-based access control

### Security
- Implemented comprehensive role-based access control (RBAC) system
- Added protection against unauthorized direct URL access
- Enhanced security audit trail for admin feature access attempts

---

## [0.3.2] - 2026-01-05

### Added
- **QR Attendance Time Selection**: Enhanced QR attendance with time confirmation dialog
  - Time selection dialog after successful QR scan validation
  - Option to use current device time or set custom time
  - Improved user control over attendance marking time
  - Mobile-friendly time picker interface

### Changed
- Updated QR attendance flow to include time confirmation step
- Enhanced attendance store to support custom time parameters
- Improved QR scanner UI with better time selection workflow

### Fixed
- Fixed TypeScript build errors in QR scanner components
- Resolved type mismatches in QR code management components
- Enhanced error handling for QR attendance time selection

---

## [0.3.1] - 2026-01-05

### Added
- **QR Code Management System**: Complete QR code assignment and management for members
  - New QR Code Management page (`/qr-code-management`) for assigning QR codes to members
  - Member search functionality with filtering by name, ID, and designation
  - QR code scanner with camera support and manual entry fallback
  - QR code replacement functionality with confirmation dialog
  - Real-time QR code status display showing assigned/unassigned members
- **Enhanced QR Attendance**: Improved QR code validation and attendance marking
  - Support for both JSON format and raw QR code validation
  - QR scans now automatically mark attendance as "Present on Vardi"
  - Fixed QR code display issues in management page
  - Mobile-friendly camera access with HTTPS/local network support
- **Database Updates**: Added `qr_code` field to `sevadal_members` table
- **Navigation**: Added "QR Code Management" menu item to sidebar navigation

### Changed
- QR attendance always sets status to "Present on Vardi" when scanned via QR code
- Updated QR service to handle both structured JSON and raw QR code formats
- Enhanced member data transformation to include QR code field
- Improved QR scanner UI with better error handling and fallback options

### Fixed
- Fixed QR codes not displaying in management page despite being stored in database
- Resolved "Invalid QR format" errors for raw QR codes stored in database
- Fixed TypeScript errors in QR service validation methods
- Enhanced camera API detection for better mobile device compatibility

### Removed
- QR code validation restrictions - now accepts any QR code format for assignment

---



## [0.2.17] - 2025-12-30

### Added
- 

### Changed
- 

### Fixed
- Fixed aggregate function errors in get_event_attendance_with_units RPC function
- Fixed nested aggregate function calls in get_attendance_report RPC function
- Resolved "column must appear in GROUP BY clause" errors in attendance reporting
- Implemented CTE approach to avoid complex nested aggregations 

### Removed
- 

---



## [0.2.15] - 2025-12-30

### Added
- 

### Changed
- Updated event sorting to show upcoming events first, followed by ongoing and past events, with each group sorted by most recent date first

### Fixed
- 

### Removed
- 

---



## [0.2.14] - 2025-11-19

### Added
- Explicit chunk names for route-based code splitting
- Grouped related routes into logical chunks (auth, dashboard, members, events, attendance, reports, admin)

### Changed
- Router now uses explicit chunk names for better caching and code splitting
- Related routes grouped together (e.g., all member-related routes in "members" chunk)
- Replaced console.log with logger utility in router

### Fixed
- Improved initial bundle size by better code splitting
- Better browser caching with named chunks
- Faster page loads for subsequent visits due to chunk caching

---

## [0.2.13] - 2025-11-19

### Added
- PostgreSQL RPC function `get_event_attendance_with_units` for server-side event attendance aggregation
- Server-side unit statistics calculation and member attendance aggregation
- Comprehensive event attendance data including event info, summary, unit breakdown, and member list

### Changed
- EventAttendanceReport view now uses `get_event_attendance_with_units` RPC instead of fetching all members and attendance separately
- Moved all unit-wise calculations and aggregations to PostgreSQL server-side
- Replaced console.log statements with logger utility in EventAttendanceReport

### Fixed
- Eliminated full-table member fetch for every event attendance report
- Reduced network overhead by 80%+ for event reports
- Improved performance by processing unit statistics server-side
- Reduced memory usage by avoiding client-side data processing and calculations

### Removed
- Separate database queries for members and attendance records
- Client-side unit statistics calculation logic
- Client-side member attendance aggregation

---

## [0.2.12] - 2025-11-19

### Added
- PostgreSQL RPC function `get_attendance_report` for server-side attendance report aggregation
- Server-side aggregation of member statistics, event summaries, and attendance details
- Pagination support in attendance report RPC function

### Changed
- Attendance report store now uses `get_attendance_report` RPC instead of fetching all members, events, and attendance records
- Moved all attendance calculations and aggregations to PostgreSQL server-side
- Replaced console.log statements with logger utility in attendance report store

### Fixed
- Eliminated full-table fetches in attendance reports (previously fetched ALL active members, ALL events, and ALL attendance records)
- Reduced network overhead by 90%+ for attendance reports
- Improved performance for large date ranges by processing data server-side
- Reduced memory usage by avoiding client-side data processing

### Removed
- Multiple separate database queries for members, events, and attendance records
- Client-side attendance calculation and aggregation logic

---

## [0.2.11] - 2025-11-19

### Added
- Environment-aware `logger` utility with centralized setup to keep production logs clean

### Changed
- `vite.config.ts` now drops `console.*`/`debugger` calls and splits vendor chunks for faster loads
- Application bootstrap invokes `setupLogger()` to silence noisy logs outside development

### Fixed
- Prevented production bundles from shipping high-volume `console.log` output, reducing runtime overhead

---

## [0.2.10] - 2025-11-19

### Added
- Server-side pagination for member listing with `fetchMembersPaginated` function
- Server-side search using Supabase `ilike()` across multiple fields (name, P.No, contact, father name, email)
- Server-side filtering for status and gender filters
- Debounced search input (300ms) to reduce API calls

### Changed
- Member listing now uses offset-based pagination with `.range()` instead of fetching all members
- Search and filters are processed server-side instead of client-side JavaScript filtering
- Data table uses server-side pagination mode with `server-items-length` prop

### Fixed
- Improved performance for large member datasets by eliminating full-table fetches
- Reduced memory usage by only loading paginated results
- Faster search response with server-side filtering

### Removed
- Client-side filtering logic from `filteredMembers` computed property
- "All" option from items-per-page selector (server-side pagination requires explicit page size)

---

## [0.2.9] - 2025-11-19

### Fixed
- Attendance Summary cards now stack vertically on desktop to maintain "Today's Attendance" followed by "Monthly Trend" layout

---

## [0.2.8] - 2025-11-19

### Added
- Supabase RPC function `get_dashboard_stats` to compute dashboard KPIs server-side via a single query

### Changed
- Dashboard store now fetches KPIs through the `get_dashboard_stats` RPC instead of multiple full-table reads

### Fixed
- Reduced dashboard load time and memory churn by avoiding large client-side aggregations

### Removed
- 

---

## [0.2.7] - 2025-10-23

### Added
- 

### Changed
- 

### Fixed
- 

### Removed
- 

---

## [0.2.6] - 2025-10-23

### Added
- Supabase RPC function `list_attendance_records` for optimized attendance records listing
- Server-side date formatting (DD Mon YYYY format) and time formatting (HH24:MI format)
- SQL-based filtering for date, status, and gender filters
- Pagination support with LIMIT and OFFSET parameters
- Flexible sorting by event_date, full_name, or event_name columns

### Changed
- Updated attendance store to use RPC function instead of direct view queries
- Moved date formatting from frontend JavaScript to backend SQL
- Improved performance by reducing frontend processing

### Fixed
- Optimized attendance records fetching with server-side filtering and sorting
- Reduced client-side data processing overhead

### Removed
- Frontend `formatDateIST` calls for attendance records
- Unused `DatabaseAttendanceRecord` and `DatabaseAttendance` interfaces
- Direct `sevadal_attendance_view` queries in attendance store

---

## [0.2.5] - 2025-08-12



## [0.2.4] - 2025-07-20

### Added
- 

### Changed
- 

### Fixed
- 

### Removed
- 

---



All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.3] - 2025-06-27

### Added
- Mobile responsive filter adjustments for screens up to 768px width
- Dynamic filter widths that adjust according to screen size
- Gender-specific active member counts display in Dashboard
- Seva Group column to the members table
- Gender filter to the Sevadal Members page

### Changed
- Updated Total Members tile to show active members as main count instead of total members
- Improved mobile responsiveness for filters and input fields
- Renamed 'Seva Group' column to 'Group' and moved it after the Status column
- Filter alignment and width optimization for single-line display on desktop

### Fixed
- Filter input fields now resize to fit mobile screens without horizontal scrolling
- Button text and spacing adjustments for better mobile experience
- Mobile filter layout with proper spacing and touch-friendly sizing
- Chip sizes and font sizes optimized for mobile devices

### Removed
- 

---

## [0.2.2] - 2025-06-26

### Added
- Seva Group (group_local) display on member attendance card
- Enhanced dashboard analytics with gender-based attendance tracking

### Fixed
- Layout overflow issue on small mobile screens
- Attendance status label styling

### Changed
- Updated attendance status label styling

---

## [0.2.1] - 2025-06-20

### Added
- Initial mobile responsiveness improvements
- Basic filter functionality

### Fixed
- Minor UI layout issues
- Form validation improvements

---

## [0.2.0] - 2025-06-15

### Added
- Dashboard with analytics and statistics
- Attendance tracking system
- Event management functionality
- Member registration and management
- User authentication and authorization

### Changed
- Complete UI redesign using Vuetify 3
- Improved database schema and relationships

---

## [0.1.0] - 2025-06-01

### Added
- Initial project setup
- Basic Vue 3 + TypeScript configuration
- Supabase integration
- Basic routing and navigation

--- 