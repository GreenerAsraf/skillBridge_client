# SkillBridge (NexaMentor) — Client

**SkillBridge (NexaMentor)** is a full-stack tutor booking and mentorship platform built with **Next.js**, **TypeScript**, and **Tailwind CSS**. Students can discover expert tutors with server-side search, filtering, sorting, and pagination, book available time slots without double-booking, pay online via SSLCommerz (sandbox), and leave reviews. Tutors manage their profiles, availability, and teaching sessions, while Admins oversee users, roles, tutor approvals, bookings, and platform revenue.

---

## Live Links & Repositories

- **Live Client (Vercel):** https://skill-bridge-client-pi.vercel.app
- **Live Server (Railway):** https://skillbridgebackend-production-19ba.up.railway.app
- **Client GitHub:** https://github.com/GreenerAsraf/skillBridge_client
- **Server GitHub:** https://github.com/GreenerAsraf/skillBridge_backend

---

## Problem Statement

Learners often struggle to find verified tutors with transparent hourly pricing, real-time availability, and secure online booking, while independent tutors lack a structured system to manage schedules, sessions, and payments. SkillBridge solves this by connecting **Students**, **Tutors**, and **Admins** in a single role-based platform with automated slot conflict prevention and server-verified online payments.

---

## Roles & Permissions

| Role | Dashboard | Key Permissions |
|---|---|---|
| **Student** | `/dashboard` | Browse/filter tutors, book time slots, pay via SSLCommerz, view booking & payment history, cancel bookings, leave reviews, manage profile & avatar |
| **Tutor** | `/tutor/dashboard` | Create/update tutor profile, set weekly availability slots, view assigned sessions, mark sessions `COMPLETED`, view earnings & ratings |
| **Admin** | `/admin` | View platform analytics, view all users, **change user roles**, **block/unblock users**, approve tutors, manage categories, and view all bookings & payments |

---

## Key Features

- **Authentication & Authorization:** Email/password registration & login (JWT), **Google OAuth** (`better-auth`), role-checking middleware (`authMiddleware`), and private route protection with automatic redirect back to the intended page after login (`?redirect=...`).
- **Server-Side Search, Filter, Sort & Pagination:** Browse tutors by keyword, category, price range, minimum rating, sort order (`price-asc`, `price-desc`, `rating-desc`), and page.
- **Booking & Payment Flow:** Browse -> Tutor Details -> Select Date & Time -> Server-side double-booking check -> Redirect to **SSLCommerz Sandbox** -> Server-verified transaction (`prisma.$transaction`) -> `CONFIRMED` booking + payment record.
- **Dashboards & Visualizations:** Real database stats and charts (`recharts`) tailored to each role, plus loading, empty, and error states across pages.
- **Validation:** Client-side validation (`zod` + `@tanstack/react-form`) and server-side validation (`zod` middleware).

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Lucide Icons, Recharts, TanStack Form, Zod, Sonner
- **Backend:** Node.js, Express 5, TypeScript, Prisma ORM, PostgreSQL (Neon), JWT (`jsonwebtoken`), `better-auth`, SSLCommerz (`sslcommerz-lts`), Cloudinary + Multer, Helmet, Express Rate Limit

---

## Test & Admin Login Details

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@example.com` | `password123` |
| **Tutor** | `teacher1@gmail.com` | `Asraf123` |
| **Student** | Register via `/register` or `/signup` | *(any 8+ char password)* |

---

## Token Storage & Why

- **Where tokens are stored:**
  - **Email/Password JWT:** Stored in browser `localStorage` under `skillbridge_token` and sent via `Authorization: Bearer <token>` headers on API requests (`lib/api.ts` and `lib/auth-client.ts`).
  - **Google OAuth Session:** Managed by `better-auth` using an `httpOnly`, `Secure`, `SameSite=None` (in production) session cookie, sent with `credentials: 'include'`.
- **Why this approach:** The frontend (Vercel) and backend (Railway) are hosted on separate domains (`cross-origin`). Using `Authorization: Bearer` headers avoids third-party cookie blocking in strict browsers for standard email/password login, while `httpOnly` cookies handle OAuth redirects securely. On the server, `authMiddleware` always verifies the user's latest `role` and `status` in PostgreSQL so blocked users are rejected immediately.

---

## Key Design Decision & Why

**Transactional Booking & Server-Side Payment Verification:**
When a student books a session, `createBooking` first enforces a server-side time-slot overlap check (`PENDING` and `CONFIRMED` bookings) to prevent double-booking, then creates the booking in `PENDING` status and initiates an SSLCommerz session. The booking only transitions to `CONFIRMED` (and the payment to `SUCCESS`) inside an atomic `prisma.$transaction` on the server callback/IPN handler. This guarantees that unverified or failed client redirects can never confirm a booking or corrupt payment records.

---

## Local Setup

```bash
npm install
# Configure .env.local with NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
npm run dev
```
