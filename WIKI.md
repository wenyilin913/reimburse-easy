# ReimburseEasy — Project Wiki

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Authentication & Security](#authentication--security)
- [Component Architecture](#component-architecture)
- [Data Flow & Interactions](#data-flow--interactions)
- [API Routes](#api-routes)
- [Core Workflows](#core-workflows)
- [File Reference](#file-reference)

---

## Overview

ReimburseEasy is a **multi-tenant SaaS expense reimbursement platform** built for startups and growing companies. Each company signs up independently, manages their own employees, tracks expenses by monthly folders, uploads receipts, runs bank reconciliation, and follows a structured approval workflow.

### Key Capabilities

| Feature | Description |
|---------|-------------|
| Multi-tenancy | Complete data isolation between companies via Row Level Security |
| Role-based access | 3 roles: Admin, Approver, Employee — each with scoped permissions |
| Expense tracking | CRUD with 9 currencies, auto FX conversion, category tagging |
| Approval workflow | Pending → Submitted → Approved → Paid / Rejected |
| Receipt management | Cloud storage with drag-and-drop upload and signed URL access |
| Bank reconciliation | CSV/Excel import with configurable date and amount tolerance matching |
| Audit trail | Immutable log of every action for compliance |
| Notifications | In-app alerts for approval workflow state changes |

---

## Tech Stack

```
┌─────────────────────────────────────────────────────┐
│                    USER'S BROWSER                    │
│                                                     │
│  Next.js Frontend (React 19 + TypeScript)           │
│  Tailwind CSS for styling                           │
│  Zod for client-side validation                     │
│  XLSX (SheetJS) for CSV/Excel parsing               │
└──────────────────────┬──────────────────────────────┘
                       │ HTTPS
                       ▼
┌─────────────────────────────────────────────────────┐
│                  NEXT.JS SERVER                      │
│                (Hosted on Vercel)                    │
│                                                     │
│  Server Components — data fetching, HTML rendering  │
│  API Routes — file uploads, reconciliation, exports │
│  Middleware — auth guard on every request            │
│  ExcelJS — server-side Excel generation             │
└──────────────────────┬──────────────────────────────┘
                       │ Supabase SDK
                       ▼
┌─────────────────────────────────────────────────────┐
│                    SUPABASE                          │
│             (Hosted on AWS / SOC2)                   │
│                                                     │
│  PostgreSQL ─── 10 tables with RLS policies         │
│  Auth ───────── Email/password + Google SSO          │
│  Storage ────── Private bucket for receipt files     │
│  Realtime ───── (available, not yet used)            │
└─────────────────────────────────────────────────────┘
```

### Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `next` | 16.2.x | Full-stack React framework (App Router) |
| `react` | 19.x | UI library |
| `typescript` | 5.x | Type safety |
| `tailwindcss` | 4.x | Utility-first CSS |
| `@supabase/supabase-js` | 2.x | Supabase client (DB, auth, storage) |
| `@supabase/ssr` | 0.x | Server-side Supabase for Next.js (cookie handling) |
| `zod` | 4.x | Schema validation (forms, API input) |
| `exceljs` | 4.x | Server-side Excel generation (claim forms, reports) |
| `xlsx` | 0.18.x | Client-side CSV/Excel parsing (bank statements) |
| `clsx` + `tailwind-merge` | — | CSS class name utilities |

---

## Architecture

### High-Level Architecture

```
                    ┌──────────────┐
                    │   Browser    │
                    └──────┬───────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
     ┌────────────┐ ┌───────────┐ ┌──────────┐
     │   Pages    │ │    API    │ │Middleware│
     │  (Server   │ │  Routes   │ │  (Auth   │
     │Components) │ │ (Server)  │ │  Guard)  │
     └─────┬──────┘ └─────┬─────┘ └────┬─────┘
           │              │             │
           │   ┌──────────┼─────────────┘
           │   │          │
           ▼   ▼          ▼
     ┌─────────────────────────────┐
     │     Supabase Clients        │
     │                             │
     │  client.ts  ← Browser      │
     │  server.ts  ← Server       │
     │  admin.ts   ← Admin (no RLS)│
     └─────────────┬───────────────┘
                   │
        ┌──────────┼──────────┐
        ▼          ▼          ▼
   ┌────────┐ ┌────────┐ ┌────────┐
   │PostgreSQL│ │  Auth  │ │Storage │
   │(10 tables│ │(users, │ │(receipt│
   │ + RLS)  │ │sessions│ │ files) │
   └─────────┘ └────────┘ └────────┘
```

### Server vs Client Components

Next.js App Router uses two types of components:

```
Server Components (default)          Client Components ("use client")
─────────────────────────           ────────────────────────────────
• Run on the server only            • Run in the browser
• Can directly query Supabase       • Manage user interaction state
• Cannot use useState/useEffect     • Handle forms, clicks, modals
• Faster page loads (no JS sent)    • Can call API routes
• Used for: pages, layouts          • Used for: forms, tables, galleries

       ┌─────────────────┐
       │   Server Page    │  ← Fetches data from Supabase
       │  (page.tsx)      │
       └────────┬─────────┘
                │ passes data as props
                ▼
       ┌─────────────────┐
       │ Client Component │  ← Handles user interaction
       │ ("use client")   │  ← Calls Supabase or API routes on submit
       └─────────────────┘
```

### Three Supabase Clients

```
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│  client.ts (Browser)                                            │
│  ├─ Used in: Client Components (forms, modals, buttons)          │
│  ├─ Auth: Reads cookies from document.cookie                     │
│  └─ RLS: Enforced (user can only see their company's data)      │
│                                                                  │
│  server.ts (Server)                                              │
│  ├─ Used in: Server Components, API routes, middleware           │
│  ├─ Auth: Reads cookies from HTTP request headers                │
│  └─ RLS: Enforced (same as browser, but runs server-side)       │
│                                                                  │
│  admin.ts (Admin — DANGEROUS)                                    │
│  ├─ Used in: Employee invite API only                            │
│  ├─ Auth: Uses service_role key (no user session)                │
│  └─ RLS: BYPASSED (can read/write any data in any company)      │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
reimburse-easy/
│
├── middleware.ts                         # Auth guard — runs before every request
├── .env.local                           # Supabase credentials (never committed)
│
├── lib/                                 # Shared code used everywhere
│   ├── supabase/
│   │   ├── client.ts                    # Browser Supabase client
│   │   ├── server.ts                    # Server Supabase client
│   │   └── admin.ts                     # Admin client (bypasses RLS)
│   ├── types/
│   │   └── database.ts                  # TypeScript types for all 10 tables
│   ├── constants.ts                     # Currencies, categories, statuses, roles
│   ├── utils.ts                         # formatCurrency, formatDate, cn()
│   ├── validators.ts                    # Zod schemas for form validation
│   └── audit.ts                         # Audit logging helper
│
├── supabase/
│   └── migrations/                      # SQL files that create the database
│       ├── 001_create_companies.sql
│       ├── 002_create_profiles.sql
│       ├── 003_create_exchange_rates.sql
│       ├── 004_create_folders.sql
│       ├── 005_create_receipts.sql
│       ├── 006_create_expenses.sql
│       ├── 007_create_bank_reconciliations.sql
│       ├── 008_create_audit_logs.sql
│       ├── 009_create_notifications.sql
│       ├── 010_create_rls_policies.sql  # Row Level Security (multi-tenant isolation)
│       ├── 011_create_auth_trigger.sql  # Auto-create company on signup
│       ├── 012_create_storage_bucket.sql
│       └── FULL_MIGRATION.sql           # All above combined into one file
│
├── app/                                 # Next.js App Router pages
│   ├── layout.tsx                       # Root HTML layout
│   ├── page.tsx                         # "/" → redirects to /login
│   │
│   ├── (auth)/                          # Auth pages (no sidebar)
│   │   ├── layout.tsx                   # Centered card layout
│   │   ├── login/page.tsx               # Login page
│   │   ├── signup/page.tsx              # Signup page
│   │   └── callback/route.ts           # OAuth/email callback handler
│   │
│   ├── (app)/                           # Main app pages (with sidebar)
│   │   ├── layout.tsx                   # Sidebar + topbar layout
│   │   ├── dashboard/page.tsx           # KPI cards + charts
│   │   ├── folders/
│   │   │   ├── page.tsx                 # Folder grid browser
│   │   │   └── [folderId]/page.tsx      # Folder detail (expenses + receipts)
│   │   ├── reconciliation/page.tsx      # Bank reconciliation
│   │   ├── notifications/page.tsx       # Notification center
│   │   └── settings/
│   │       ├── layout.tsx               # Settings tab bar
│   │       ├── page.tsx                 # Redirects to /settings/company
│   │       ├── company/page.tsx         # Company name + currency
│   │       ├── employees/page.tsx       # Employee CRUD
│   │       ├── exchange-rates/page.tsx  # FX rate editor
│   │       └── audit-log/page.tsx       # Immutable action log
│   │
│   └── api/                             # Server-side API routes
│       ├── employees/route.ts           # POST: invite employee
│       ├── receipts/
│       │   ├── upload/route.ts          # POST: upload receipt file
│       │   └── [receiptId]/url/route.ts # GET: get signed view URL
│       └── reconciliation/
│           └── run/route.ts             # POST: run matching algorithm
│
└── components/                          # Reusable UI components
    ├── ui/
    │   └── badge.tsx                    # Status badge (Pending, Approved, etc.)
    ├── layout/
    │   ├── sidebar.tsx                  # Navigation sidebar (role-filtered)
    │   └── topbar.tsx                   # Top bar with notification bell
    ├── auth/
    │   ├── login-form.tsx               # Login form + Google SSO
    │   └── signup-form.tsx              # Signup form + Google SSO
    ├── dashboard/
    │   ├── kpi-cards.tsx                # 4 KPI summary cards
    │   ├── category-chart.tsx           # Horizontal bar chart by category
    │   └── employee-chart.tsx           # Horizontal bar chart by employee
    ├── folders/
    │   ├── folder-grid.tsx              # Searchable grid of folder cards
    │   ├── new-folder-modal.tsx         # Create folder (employee + month)
    │   ├── expense-table.tsx            # Expense list + workflow buttons
    │   ├── expense-form-modal.tsx       # Add/edit expense form
    │   └── receipt-gallery.tsx          # Drag-and-drop receipt upload + viewer
    ├── reconciliation/
    │   └── reconciliation-form.tsx      # CSV upload + column mapper + results
    └── settings/
        ├── company-form.tsx             # Edit company name + currency
        ├── employee-table.tsx           # Employee CRUD table
        └── exchange-rate-editor.tsx     # Inline FX rate editor
```

---

## Database Schema

### Entity Relationship Diagram

```
┌──────────────┐       ┌──────────────┐
│  companies   │◄──────│   profiles   │
│──────────────│  1:N  │──────────────│
│ id (PK)      │       │ id (PK/FK)   │──► auth.users
│ name         │       │ company_id   │
│ slug         │       │ full_name    │
│ base_currency│       │ email        │
│ created_at   │       │ role         │  ← admin | approver | employee
│ updated_at   │       │ department   │
└──────┬───────┘       │ bank_name    │
       │               │ bank_account │
       │               │ is_active    │
       │               └──────┬───────┘
       │                      │
       │    ┌─────────────────┼──────────────────┐
       │    │                 │                  │
       │    ▼                 ▼                  ▼
       │  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐
       │  │exchange_rates│  │   folders     │  │ notifications │
       │  │──────────────│  │──────────────│  │───────────────│
       │  │ company_id   │  │ company_id   │  │ company_id    │
       │  │ currency     │  │ employee_id  │  │ user_id       │
       │  │ rate_to_usd  │  │ month        │  │ type          │
       │  │ effective_date│  │ status       │  │ title         │
       │  └──────────────┘  │ approved_by  │  │ message       │
       │                    │ rejection_   │  │ is_read       │
       │                    │   reason     │  └───────────────┘
       │                    └──────┬───────┘
       │                           │
       │              ┌────────────┼────────────┐
       │              ▼                         ▼
       │   ┌──────────────────┐     ┌──────────────┐
       │   │    expenses      │     │   receipts   │
       │   │──────────────────│     │──────────────│
       │   │ company_id       │     │ company_id   │
       │   │ folder_id        │     │ folder_id    │
       │   │ employee_id      │     │ uploaded_by  │
       │   │ date             │     │ file_name    │
       │   │ category         │     │ file_path    │──► Supabase Storage
       │   │ description      │     │ file_size    │
       │   │ currency         │     │ mime_type    │
       │   │ original_amount  │     └──────────────┘
       │   │ exchange_rate    │
       │   │ usd_amount       │
       │   │ card_type        │
       │   │ receipt_id ──────┼──► receipts.id
       │   │ status           │  ← pending|submitted|approved|paid|rejected
       │   │ remarks          │
       │   └────────┬─────────┘
       │            │
       │            ▼
       │  ┌──────────────────────┐     ┌──────────────────┐
       │  │ bank_reconciliations │     │  bank_transactions│
       │  │──────────────────────│     │──────────────────│
       │  │ company_id           │     │ reconciliation_id│
       │  │ created_by           │     │ company_id       │
       │  │ name                 │     │ date             │
       │  │ date_tolerance       │     │ description      │
       │  │ amount_tolerance     │     │ amount           │
       │  │ status               │     │ matched_expense_id──► expenses.id
       │  │ summary (JSONB)      │     └──────────────────┘
       │  └──────────────────────┘
       │
       ▼
┌──────────────┐
│  audit_logs  │  ← IMMUTABLE (insert only, no update/delete)
│──────────────│
│ company_id   │
│ user_id      │
│ action       │  ← "expense.created", "folder.approved", etc.
│ entity_type  │
│ entity_id    │
│ metadata     │  ← JSONB: { old_status, new_status, reason, ... }
│ ip_address   │
│ created_at   │
└──────────────┘
```

### Row Level Security (RLS) Model

Every table with `company_id` has RLS enabled. Two helper functions power all policies:

```sql
get_my_company_id()  → Returns the logged-in user's company_id
get_my_role()        → Returns the logged-in user's role
```

**Access matrix:**

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| companies | Own company | — | Admin only | — |
| profiles | Same company | Admin only | Own profile / Admin | — |
| exchange_rates | Same company | Admin | Admin | Admin |
| folders | Same company | Any user | Owner (open/rejected) or Approver/Admin | Admin |
| expenses | Same company | Own expenses | Owner (pending/rejected) or Approver/Admin | Admin |
| receipts | Same company | Any user | — | Admin |
| bank_reconciliations | Same company | Admin | Admin | — |
| bank_transactions | Same company | Admin | Admin | — |
| audit_logs | Same company | Any user | **NONE** (immutable) | **NONE** |
| notifications | Own only | Any user | Own only (mark read) | — |

---

## Authentication & Security

### Signup Flow

```
User fills signup form
        │
        ▼
┌─────────────────────┐
│ Supabase Auth        │
│ creates auth.users   │
│ row                  │
└──────────┬──────────┘
           │ triggers
           ▼
┌─────────────────────┐
│ handle_new_user()    │
│ PostgreSQL trigger   │
│                     │
│ 1. Creates company  │
│ 2. Creates profile  │
│    (role: admin)    │
│ 3. Seeds FX rates   │
└──────────┬──────────┘
           │
           ▼
   User receives email
   confirmation link
        │
        ▼
   Clicks link → /callback
        │
        ▼
   Session created → /dashboard
```

### Request Lifecycle

```
Browser request → http://localhost:3000/dashboard
        │
        ▼
┌──────────────────┐
│   middleware.ts    │
│                  │
│ 1. Read cookies  │
│ 2. Validate      │
│    session       │
│ 3. If no user →  │
│    redirect to   │
│    /login        │
│ 4. Refresh       │
│    session cookie│
└────────┬─────────┘
         │ authenticated
         ▼
┌──────────────────┐
│  (app)/layout.tsx │
│                  │
│ 1. Fetch profile │
│ 2. Fetch company │
│ 3. Render sidebar│
│    (role-based)  │
│ 4. Render topbar │
│    (notif count) │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  dashboard/       │
│  page.tsx         │
│                  │
│ 1. Fetch expenses│
│ 2. Calculate KPIs│
│ 3. Render HTML   │
│    (server-side) │
└──────────────────┘
```

### Security Layers

```
Layer 1: HTTPS (Vercel)
   ↓  All traffic encrypted in transit
Layer 2: Auth Middleware (middleware.ts)
   ↓  Unauthenticated users blocked
Layer 3: Supabase Auth (JWT tokens)
   ↓  Every DB query carries user identity
Layer 4: Row Level Security (PostgreSQL)
   ↓  Database enforces company isolation
Layer 5: Role checks (RLS policies)
   ↓  Admin/approver/employee scoped
Layer 6: Input validation (Zod)
   ↓  Invalid data rejected before DB
Layer 7: Audit logging
   ↓  Every action recorded immutably
```

---

## Component Architecture

### Component Dependency Graph

```
app/(app)/layout.tsx
├── components/layout/sidebar.tsx ──────── lib/supabase/client.ts
│                                          lib/utils.ts
└── components/layout/topbar.tsx ───────── lib/supabase/client.ts

app/(app)/dashboard/page.tsx
├── components/dashboard/kpi-cards.tsx ─── lib/utils.ts
├── components/dashboard/category-chart.tsx
└── components/dashboard/employee-chart.tsx

app/(app)/folders/page.tsx
└── components/folders/folder-grid.tsx
    ├── components/folders/new-folder-modal.tsx ── lib/supabase/client.ts
    └── components/ui/badge.tsx ──────────────── lib/constants.ts

app/(app)/folders/[folderId]/page.tsx
├── components/folders/expense-table.tsx
│   ├── components/folders/expense-form-modal.tsx
│   │   ├── lib/constants.ts (CATEGORIES, CURRENCIES, CARD_TYPES)
│   │   └── lib/supabase/client.ts
│   ├── components/ui/badge.tsx
│   └── lib/supabase/client.ts
└── components/folders/receipt-gallery.tsx ─── lib/supabase/client.ts
                                               ├── POST /api/receipts/upload
                                               └── GET  /api/receipts/[id]/url

app/(app)/reconciliation/page.tsx
└── components/reconciliation/reconciliation-form.tsx
    ├── xlsx (SheetJS) ── CSV/Excel parsing
    └── POST /api/reconciliation/run

app/(app)/settings/company/page.tsx
└── components/settings/company-form.tsx ─── lib/supabase/client.ts

app/(app)/settings/employees/page.tsx
└── components/settings/employee-table.tsx
    ├── POST /api/employees
    └── lib/supabase/client.ts

app/(app)/settings/exchange-rates/page.tsx
└── components/settings/exchange-rate-editor.tsx ── lib/supabase/client.ts
```

### Shared Libraries

```
lib/
├── supabase/          ← Database connection layer
│   ├── client.ts      ← Every Client Component that writes data
│   ├── server.ts      ← Every Server Component (pages) + API routes
│   └── admin.ts       ← Only /api/employees (elevated privileges)
│
├── types/database.ts  ← Every file that touches Supabase data
├── constants.ts       ← Components with dropdowns, badges, status displays
├── utils.ts           ← Components that format currencies, dates, CSS classes
├── validators.ts      ← Auth forms, expense forms, settings forms
└── audit.ts           ← API routes that modify data (not yet wired to all routes)
```

---

## Data Flow & Interactions

### Expense CRUD — Full Data Flow

```
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  1. USER CLICKS "Add Expense"                                │
│     └── expense-table.tsx: setModalOpen(true)                │
│                                                              │
│  2. FILLS FORM + CLICKS "Save"                               │
│     └── expense-form-modal.tsx:                              │
│         ├── Validates with Zod                               │
│         ├── Calculates USD: original_amount × exchange_rate  │
│         └── Calls supabase.from('expenses').insert(...)      │
│              │                                               │
│              ▼                                               │
│  3. SUPABASE receives INSERT                                 │
│     ├── RLS check: company_id = get_my_company_id() ✓       │
│     ├── RLS check: employee_id = auth.uid() ✓               │
│     └── Row inserted into expenses table                     │
│              │                                               │
│  4. CLIENT calls router.refresh()                            │
│     └── Next.js re-renders the Server Component              │
│         └── page.tsx re-fetches expenses from Supabase       │
│             └── Updated table shown to user                  │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Receipt Upload — Full Data Flow

```
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  1. USER DRAGS FILE onto upload zone                         │
│     └── receipt-gallery.tsx: handleDrop()                    │
│                                                              │
│  2. CLIENT sends file to API                                 │
│     └── fetch('POST /api/receipts/upload', FormData)         │
│              │                                               │
│              ▼                                               │
│  3. API ROUTE validates + uploads                            │
│     └── /api/receipts/upload/route.ts:                       │
│         ├── Verify auth (getUser)                            │
│         ├── Validate file type (JPEG/PNG/WebP/PDF)           │
│         ├── Validate file size (≤ 10MB)                      │
│         ├── Upload to Supabase Storage                       │
│         │   path: {company_id}/{folder_id}/{uuid}.{ext}      │
│         └── Insert metadata into receipts table              │
│              │                                               │
│  4. USER CLICKS receipt thumbnail to view                    │
│     └── fetch('GET /api/receipts/{id}/url')                  │
│         └── API generates signed URL (1-hour expiry)         │
│             └── Browser loads image from signed URL           │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Approval Workflow — Interaction Diagram

```
  EMPLOYEE                    APPROVER/ADMIN              DATABASE
     │                             │                         │
     │ 1. Add expenses             │                         │
     │─────────────────────────────┼────────────────────────►│
     │                             │              expenses inserted
     │                             │              (status: pending)
     │                             │                         │
     │ 2. Click "Submit            │                         │
     │    for Approval"            │                         │
     │─────────────────────────────┼────────────────────────►│
     │                             │         expenses → status: submitted
     │                             │         folder → status: submitted
     │                             │         notification created ──┐
     │                             │                         │     │
     │                             │◄──────────────────────────────┘
     │                             │    (bell shows unread count)
     │                             │                         │
     │                             │ 3. Review + click       │
     │                             │    "Approve"            │
     │                             │────────────────────────►│
     │                             │         expenses → status: approved
     │                             │         folder → status: approved
     │◄────────────────────────────┼──── notification: "approved"
     │ (bell shows unread count)   │                         │
     │                             │                         │
     │                             │ 4. Click "Mark as Paid" │
     │                             │  (admin only)           │
     │                             │────────────────────────►│
     │                             │         expenses → status: paid
     │                             │         folder → status: paid
     │◄────────────────────────────┼──── notification: "paid"
     │                             │                         │
```

### Bank Reconciliation — Algorithm Flow

```
INPUT                           ALGORITHM                      OUTPUT
─────                           ─────────                      ──────

Bank CSV:                    ┌──────────────────┐
│ Date  │ Desc   │ Amount │  │ For each bank tx:│
│ 03-01 │ AMAZON │ 45.99  │  │                  │        ┌─────────────┐
│ 03-02 │ UBER   │ 12.50  │──│ 1. Find expenses │       │ MATCHED (3) │
│ 03-05 │ STAPLES│ 89.00  │  │    where:        │       │ Amazon↔Exp1 │
│ 03-07 │ ATM    │ 200.00 │  │    |amount diff|  │       │ Uber↔Exp2   │
└────────────────┴────────┘  │    ≤ tolerance    │──────►│ Staples↔Exp3│
                             │    ($0.10)        │       └─────────────┘
Logged Expenses:             │                  │       ┌─────────────┐
│ Date  │ Desc     │ USD   │ │ 2. |date diff|   │       │ BANK ONLY(1)│
│ 03-01 │ Amazon   │ 45.99 │ │    ≤ tolerance   │──────►│ ATM $200    │
│ 03-02 │ Uber ride│ 12.50 │ │    (5 days)      │       └─────────────┘
│ 03-05 │ Supplies │ 89.00 │ │                  │       ┌─────────────┐
│ 03-10 │ Dinner   │ 35.00 │ │ 3. Pick closest  │       │ LOG ONLY (1)│
└────────────────┴────────┘  │    date match    │──────►│ Dinner $35  │
                             └──────────────────┘       └─────────────┘

                             Greedy matching:
                             Each expense used once
                             Best date match wins
```

---

## API Routes

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | `/api/receipts/upload` | Any user | Upload receipt file to cloud storage |
| GET | `/api/receipts/[id]/url` | Any user | Generate 1-hour signed URL for viewing |
| POST | `/api/reconciliation/run` | Admin/Approver | Run bank reconciliation matching |
| POST | `/api/employees` | Admin only | Invite new employee to company |

### API: Receipt Upload

```
POST /api/receipts/upload
Content-Type: multipart/form-data

Body:
  file: <binary>          (required, max 10MB, JPEG/PNG/WebP/PDF)
  folderId: <uuid>        (required, links receipt to folder)

Response 200:
  { receipt: { id, file_name, file_path, ... } }

Response 400:
  { error: "Invalid file type" }
  { error: "File too large" }
```

### API: Reconciliation

```
POST /api/reconciliation/run
Content-Type: application/json

Body:
  {
    name: "March 2026 DBS",
    bankTransactions: [
      { date: "2026-03-01", description: "AMAZON", amount: 45.99 },
      ...
    ],
    dateTolerance: 5,       (days, default 5)
    amountTolerance: 0.10   (USD, default $0.10)
  }

Response 200:
  {
    reconciliationId: "<uuid>",
    summary: { matched: 12, bankOnly: 3, loggedOnly: 1 },
    matched: [...],
    bankOnly: [...],
    loggedOnly: [...]
  }
```

---

## Core Workflows

### User Roles & Permissions

```
┌─────────────┬───────────────┬───────────────┬───────────────┐
│   Feature   │   Employee    │   Approver    │     Admin     │
├─────────────┼───────────────┼───────────────┼───────────────┤
│ Dashboard   │ View all      │ View all      │ View all      │
│ Folders     │ View all      │ View all      │ View all      │
│ Own expense │ Create/Edit*  │ Create/Edit*  │ Create/Edit   │
│ All expense │ View only     │ View + status │ Full CRUD     │
│ Approve     │ —             │ ✓             │ ✓             │
│ Mark paid   │ —             │ —             │ ✓             │
│ Receipts    │ Upload own    │ Upload own    │ Upload + Del  │
│ Reconcile   │ —             │ View          │ Full access   │
│ Settings    │ —             │ —             │ Full access   │
│ Employees   │ —             │ —             │ Full CRUD     │
│ Audit log   │ —             │ —             │ View          │
├─────────────┴───────────────┴───────────────┴───────────────┤
│  * Edit only when folder status is "open" or "rejected"     │
└─────────────────────────────────────────────────────────────┘
```

### Expense Status State Machine

```
                  ┌─────────┐
         create   │         │
        ────────► │ pending │
                  │         │
                  └────┬────┘
                       │ submit
                       ▼
                  ┌───────────┐
                  │           │
                  │ submitted │
                  │           │
                  └─────┬─────┘
                   ┌────┴────┐
            approve│         │reject
                   ▼         ▼
            ┌──────────┐ ┌──────────┐
            │          │ │          │
            │ approved │ │ rejected │───► employee can edit
            │          │ │          │     and re-submit
            └────┬─────┘ └──────────┘
                 │ mark paid
                 ▼
            ┌──────────┐
            │          │
            │   paid   │  (terminal state)
            │          │
            └──────────┘
```

### Notification Triggers

```
Event                        │ Who gets notified  │ Message
─────────────────────────────┼────────────────────┼──────────────────
Employee submits folder      │ All approvers +    │ "Jamie submitted
                             │ admins             │  March expenses"
Approver approves folder     │ The employee       │ "Your March expenses
                             │                    │  have been approved"
Approver rejects folder      │ The employee       │ "Your March expenses
                             │                    │  were rejected: ..."
Admin marks folder paid      │ The employee       │ "Your March expenses
                             │                    │  have been paid"
```

---

## File Reference

### Pages (Server Components)

| File | Route | Data Sources | Components Used |
|------|-------|-------------|-----------------|
| `app/(auth)/login/page.tsx` | `/login` | — | LoginForm |
| `app/(auth)/signup/page.tsx` | `/signup` | — | SignupForm |
| `app/(app)/dashboard/page.tsx` | `/dashboard` | expenses, profiles | KpiCards, CategoryChart, EmployeeChart |
| `app/(app)/folders/page.tsx` | `/folders` | folders, expenses, receipts, profiles | FolderGrid |
| `app/(app)/folders/[folderId]/page.tsx` | `/folders/:id` | folder, expenses, receipts, exchange_rates | ExpenseTable, ReceiptGallery, Badge |
| `app/(app)/reconciliation/page.tsx` | `/reconciliation` | bank_reconciliations | ReconciliationForm |
| `app/(app)/notifications/page.tsx` | `/notifications` | notifications | — |
| `app/(app)/settings/company/page.tsx` | `/settings/company` | company | CompanyForm |
| `app/(app)/settings/employees/page.tsx` | `/settings/employees` | profiles | EmployeeTable |
| `app/(app)/settings/exchange-rates/page.tsx` | `/settings/exchange-rates` | exchange_rates | ExchangeRateEditor |
| `app/(app)/settings/audit-log/page.tsx` | `/settings/audit-log` | audit_logs, profiles | — |

### Client Components

| File | Used By | Key Interactions |
|------|---------|-----------------|
| `components/auth/login-form.tsx` | Login page | supabase.auth.signInWithPassword, signInWithOAuth |
| `components/auth/signup-form.tsx` | Signup page | supabase.auth.signUp (with company metadata) |
| `components/layout/sidebar.tsx` | App layout | Navigation, role-filtered links, sign out |
| `components/layout/topbar.tsx` | App layout | Notification count polling (30s interval) |
| `components/dashboard/kpi-cards.tsx` | Dashboard | Pure display (no state) |
| `components/dashboard/category-chart.tsx` | Dashboard | Pure display (CSS bar chart) |
| `components/dashboard/employee-chart.tsx` | Dashboard | Pure display (CSS bar chart) |
| `components/folders/folder-grid.tsx` | Folders page | Search filter, new folder modal toggle |
| `components/folders/new-folder-modal.tsx` | Folder grid | supabase.from('folders').insert |
| `components/folders/expense-table.tsx` | Folder detail | CRUD + status workflow (submit/approve/reject/pay) |
| `components/folders/expense-form-modal.tsx` | Expense table | supabase.from('expenses').insert/update, FX calc |
| `components/folders/receipt-gallery.tsx` | Folder detail | fetch /api/receipts/upload, /api/receipts/[id]/url |
| `components/reconciliation/reconciliation-form.tsx` | Reconciliation | XLSX parsing, fetch /api/reconciliation/run |
| `components/settings/company-form.tsx` | Settings | supabase.from('companies').update |
| `components/settings/employee-table.tsx` | Settings | fetch /api/employees, role changes |
| `components/settings/exchange-rate-editor.tsx` | Settings | supabase.from('exchange_rates').insert/update |

### Shared Libraries

| File | Exports | Used By |
|------|---------|---------|
| `lib/supabase/client.ts` | `createClient()` | All client components that write data |
| `lib/supabase/server.ts` | `createServerClient()` | All pages, API routes, middleware |
| `lib/supabase/admin.ts` | `createAdminClient()` | /api/employees only |
| `lib/types/database.ts` | 10 row types + joined types + Database type | Every file touching Supabase |
| `lib/constants.ts` | CURRENCIES, CATEGORIES, STATUSES, ROLES, configs | Components with dropdowns/badges |
| `lib/utils.ts` | cn, formatCurrency/Date/DateTime/Month, slugify | Display formatting everywhere |
| `lib/validators.ts` | 9 Zod schemas + inferred types | Auth forms, expense forms |
| `lib/audit.ts` | logAudit() | API routes (action logging) |
