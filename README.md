# Expense Voucher Management System

A full-stack web app that digitizes the manual expense-voucher approval process for **Employees**, a **Director** (approver), and the **Accounts Team**.

Stack: **React (Vite)** frontend · **Node.js / Express** backend · **MySQL** database · JWT auth · Multer file uploads.

---

## 1. Project Structure

```
expense-voucher-system/
├── backend/
│   ├── migrations/schema.sql      # DB schema + seed users
│   ├── src/
│   │   ├── config/db.js           # MySQL connection pool
│   │   ├── middleware/auth.js      # JWT verify + role guard
│   │   ├── middleware/upload.js    # Multer signature upload
│   │   ├── controllers/            # auth, voucher, dashboard logic
│   │   ├── routes/                 # Express routers
│   │   ├── uploads/                # signature images land here
│   │   ├── app.js / server.js
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/axios.js            # axios instance + auth interceptor
    │   ├── context/AuthContext.jsx
    │   ├── components/             # Navbar, ProtectedRoute, tables, filters
    │   └── pages/
    │       ├── Login.jsx
    │       ├── VoucherDetails.jsx  # shared, role-aware detail/approval view
    │       ├── employee/           # Dashboard, CreateVoucher, EditVoucher, MyVouchers
    │       ├── director/           # Dashboard, PendingApprovals, AllVouchers
    │       └── accounts/           # Dashboard, AllVouchers
    └── vite.config.js              # dev proxy → backend :5000
```

## 2. Database Setup (MySQL)

```bash
mysql -u root -p < backend/migrations/schema.sql
```

This creates the `expense_voucher_db` database, `users` and `vouchers` tables, and seeds three demo accounts (see below).

### Schema summary

- **users** — `id, name, email, password_hash, role(employee|director|accounts), employee_code, department, timestamps`
- **vouchers** — basic info (voucher/expense date, department, title, category, description, amount), employee info (employee_id, signature path), approval info (status, director_id, director signature, approval date, rejection reason), and audit timestamps. `status` is an enum: `draft → pending → approved | rejected`.

## 3. Backend Setup

```bash
cd backend
cp .env.example .env      # edit DB_PASSWORD, JWT_SECRET, etc.
npm install
npm run dev                # nodemon, http://localhost:5000
```

## 4. Frontend Setup

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

The Vite dev server proxies `/api` and `/uploads` to `http://localhost:5000`, so no CORS config is needed locally beyond `CLIENT_URL` in the backend `.env`.

## 5. Demo Accounts (password for all: `Password123!`)

| Role     | Email                  |
|----------|-------------------------|
| Employee | employee@company.com   |
| Director | director@company.com   |
| Accounts | accounts@company.com   |

## 6. API Documentation

All endpoints (except `/api/auth/login`) require `Authorization: Bearer <token>`.

### Auth
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | Any authenticated user | Returns decoded token payload |

### Vouchers
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/vouchers` | Employee | Create voucher (multipart, field `employeeSignature`). Add `?action=submit` to submit immediately (else saved as Draft). |
| PUT | `/api/vouchers/:id` | Employee (owner, draft only) | Edit a draft voucher |
| DELETE | `/api/vouchers/:id` | Employee (owner, draft only) | Delete a draft voucher |
| POST | `/api/vouchers/:id/submit` | Employee (owner, draft only) | Submit a draft for approval (requires employee signature) |
| GET | `/api/vouchers/mine` | Employee | List own vouchers, supports search/filter/sort query params |
| GET | `/api/vouchers` | Director, Accounts | List all vouchers, supports search/filter/sort |
| GET | `/api/vouchers/pending` | Director | List vouchers awaiting approval |
| GET | `/api/vouchers/:id` | Role-based | Voucher detail (employees can only view their own) |
| POST | `/api/vouchers/:id/approve` | Director | Approve (multipart, field `directorSignature`, required) |
| POST | `/api/vouchers/:id/reject` | Director | Reject, body `{ rejectionReason }` (required) |

**Search/filter/sort query params** (all optional, combinable): `voucherNumber, employeeName, department, category, status, dateFrom, dateTo, amountMin, amountMax, sortBy (createdAt|expenseDate|amount|voucherNumber|status|employeeName), sortDir (asc|desc)`.

### Dashboards
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/dashboard/employee` | Employee — totals, draft/pending/approved/rejected counts, total amount claimed |
| GET | `/api/dashboard/director` | Director — pending count, approved/rejected today, total pending amount, recent activity |
| GET | `/api/dashboard/accounts` | Accounts — totals, approved expense amount, recent approved vouchers |

Uploaded signature images are served statically at `/uploads/<filename>`.

## 7. Verified Demo Flow

The API was exercised end-to-end during development:

1. Employee logs in, creates a voucher with a signature and submits it → status `pending`, auto-generated number `VCH-2026-000001`.
2. Director logs in, sees it in `/vouchers/pending`, approves it with a signature → status `approved`, appears on the Director and Accounts dashboards.
3. A second voucher was submitted and **rejected** with a reason, to exercise that branch.
4. A third voucher was saved as **Draft** only (not submitted), to exercise employee edit/delete.

All four voucher states (draft, pending, approved, rejected) and all three dashboards were confirmed working against a live MySQL instance.

## 8. Assumptions

- The workflow diagram's **Submitted → Pending Approval** is implemented as a single transition (one "Submit" action moves a voucher directly from `draft` to `pending`), since no distinct employee action separates the two states in the spec.
- Employee ID is optional per the spec; stored as `employee_code` on the user record rather than per-voucher.
- Only PNG/JPG/WEBP images up to 2 MB are accepted for signatures (configurable via `MAX_FILE_SIZE_MB`).
- Voucher numbers are generated as `VCH-<year>-<zero-padded id>` at creation time.
- "Download or print vouchers" for Accounts (marked optional in the spec) was not implemented; the browser's native print (Ctrl/Cmd+P) works against the voucher detail page as a stand-in.
- Search/filter/sort (marked bonus) is implemented for both Director and Accounts voucher lists.

## 9. Known Limitations / Next Steps

- No automated test suite yet (would add Jest + Supertest for the API).
- No password-reset or user-registration screens — users are seeded directly in the database, consistent with an internal, admin-provisioned tool.
- File storage is local disk (`backend/src/uploads`); swap for S3/Cloud storage for production.
