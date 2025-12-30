# Changelog

## [0.2.16] - 2025-12-30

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