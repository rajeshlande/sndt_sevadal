# Production-Ready Telegram Bot for Supabase Attendance System

You are a **senior backend engineer**.  

Build a **production-ready Telegram bot** in Node.js that integrates with a Supabase backend for an attendance management system. Use **Supabase Database Webhooks** instead of polling the database. The bot must strictly follow the existing database schema, including `public.telegram_users`, and mirror the business logic used in the web application.

---

## 🧱 Tech Stack

* Node.js (latest LTS)
* Express (for webhook handling)
* Telegram Bot API (use telegraf library)
* Supabase JS client (@supabase/supabase-js)
* Environment variables for all secrets

---

## 🗄️ Database Schema (DO NOT MODIFY)

### events

* `event_id` (uuid, PK)
* `event_name`
* `event_date`
* `location`
* `remarks`

### sevadal_members

* `id` (uuid, PK)
* `full_name`
* `gender`
* `status` ('Active', 'Inactive', 'Deleted')
* `group_local`
* `user_id` (uuid → users.id)

### users

* `id` (uuid, PK → auth.users.id)
* `role` ('admin', 'sevadal_adhikari', 'moderator')

### sevadal_attendance

* `id` (uuid, PK)
* `member_id` (uuid → sevadal_members.id)
* `event_id` (uuid → events.event_id)
* `attendance_status` ('Present', 'Present on Vardi', 'Absent')
* `attendance_date`
* `attendance_time` (nullable)
* `remarks`
* `check_in_method` ('manual', 'qr_scan')
* `qr_scanned_at`
* UNIQUE(`member_id`, `event_id`)

### public.telegram_users

* `telegram_user_id` BIGINT NOT NULL (Primary key, Telegram user ID, usually mobile number)  
* `member_id` UUID NOT NULL → FK `sevadal_members.id`  
* `member_full_name` TEXT NOT NULL (auto-populated from `sevadal_members`)  
* `member_role` TEXT NULL (auto-populated from `sevadal_members.status`)  
* `app_user_id` UUID NOT NULL → FK `users.id` (via `sevadal_members.user_id`)  
* `app_user_full_name` TEXT NOT NULL (auto-populated from `users.full_name`)  
* `app_user_role` TEXT NOT NULL (auto-populated from `users.role`)  
* `linked_at` TIMESTAMPTZ NOT NULL DEFAULT now()  
* `created_by` UUID NULL → FK `users.id`  
* UNIQUE(`member_id`)  
* Indexes: `telegram_user_id` PK, `member_id`, `app_user_id`, `created_by`  
* Trigger: `trg_fill_telegram_user_details` → auto-populates member/app user details on insert  

### telegram_link_codes

* `code` (text, PK)
* `member_id` (uuid)
* `expires_at` (timestamp)
* `used` (boolean)

---

## 🔐 Role-Based Access Control

* Only roles **admin / sevadal_adhikari / moderator** may mark attendance.  
* Flow: `telegram_user_id → public.telegram_users.member_id → sevadal_members.user_id → users.role`  
* Deny message for unauthorized users:  
  `"❌ You are not authorized to mark attendance."`

---

## 🎯 Core Features (Webhook-Driven)

### 1. /start

* If not linked → `"Use /link <code>"`  
* If linked, validate role via `public.telegram_users → sevadal_members → users`  
* Show buttons for authorized users:
  * "Mark Attendance"
  * "View Summary"

### 2. /link <code>

* Validate code from `telegram_link_codes`  
* Check expiry and `used` flag  
* Insert into `public.telegram_users` table (trigger auto-populates member/app user fields)  
* Mark code as used  
* Prevent duplicate linking

### 3. Attendance Flow (ADMIN ONLY)

#### Step 1: Supabase Webhook

* Listen to **`INSERT` and `UPDATE` events** on `sevadal_attendance` table  
* Webhook payload includes full row after change  
* Verify webhook secret before processing

#### Step 2: Bot Backend Processing

* Validate `marked_by` role using `public.telegram_users → sevadal_members → users`  
* Ensure only authorized roles can mark attendance  
* Optional: Send real-time Telegram notification to linked users

#### Step 3: Attendance Validation Rules

* `attendance_status`: "Present" | "Present on Vardi" | "Absent"  
* `attendance_time`:
  * Auto-fill current time for Present / Vardi  
  * Null if Absent  
* `attendance_date = event_date` from `events` table  
* `check_in_method = "manual"`  
* `qr_scanned_at = null`  
* Use **UPSERT on (`member_id`, `event_id`)**  

### 4. View Summary

* Call RPC: `get_event_attendance_data(p_event_id, p_gender_filter)`  
* Display totals, present/absent counts, attendance %  
* Include gender split and unit-wise breakdown if available  

---

## ⚙️ Backend Architecture


/src
bot.js
routes/webhook.js -- Receives Supabase DB webhook
middleware/authMiddleware.js
services/
supabaseClient.js
attendanceService.js
userService.js
handlers/
startHandler.js
linkHandler.js
attendanceHandler.js


---

## Supabase Rules

* Use **SERVICE ROLE key** (server-side only)  
* `async/await` for all operations  
* Bulk UPSERT for attendance updates  
* Ensure role-based authorization on every webhook event  

---

## 🔒 Security

* Verify webhook secret from Supabase headers  
* Deny requests from unknown sources  
* Only accept authorized roles  

---

## Environment Variables

* TELEGRAM_BOT_TOKEN  
* SUPABASE_URL  
* SUPABASE_SERVICE_ROLE_KEY  
* SUPABASE_WEBHOOK_SECRET  

---

## ⚠️ Constraints

* Do not modify the schema  
* Follow the exact attendance status and validation rules  
* Must enforce role-based access  
* Use UPSERT (`member_id`, `event_id`) only  
* Real-time updates via Supabase webhooks (no polling)  

---

## 🎯 Goal

The Telegram bot should function as a **real-time, admin/moderator/adhikari-only attendance management tool** that mirrors the web app’s manual attendance feature:  

* Bulk attendance marking  
* Same validation rules and data structure  
* Same reporting compatibility  
* Secure, role-validated access  
* Triggered by database events in real-time  
* Fully integrated with `public.telegram_users` for mapping Telegram IDs → members → users  