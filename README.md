# Sevadal Member Management System

![Version](https://img.shields.io/badge/version-0.2.16-blue.svg)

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
- **Vuetify 3**: Material Design component framework for Vue.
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

### SevadalMembers.vue
List and manage all Sevadal members. Search, filter, and view all members.

### Home.vue
Home or landing page for the app. Welcome message and quick stats.

### SignUp.vue
User registration page. Allows new users to create an account.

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
