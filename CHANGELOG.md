# Changelog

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