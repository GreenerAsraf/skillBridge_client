# SkillBridge (NexaMentor) — Hiring Task Gap-Closure Plan

> **Goal:** Bring the existing SkillBridge full-stack project to 100% compliance with the **Web Instructor Trainee Hiring Task** requirements before **December 24, 11:59 PM**.
> **Stack:** Next.js (Frontend) · Node.js + Express + TypeScript (Backend) · PostgreSQL + Prisma (Database) · SSLCommerz (Sandbox Payments)

---

## 1. Mandatory Gap Checklist & Action Plan

### Phase 1: Security, Role Middleware & Admin User Management (Backend + Frontend)
- [x] **Protect Admin GET routes with role-checking middleware**
  - **File:** `backend/src/modules/User/user.route.ts`
  - **Gap:** `GET /users` and `GET /tutors` currently lack `authMiddleware('ADMIN')`.
  - **Fix:** Added `authMiddleware('ADMIN')` to both routes so non-admin users are blocked (`403 Forbidden`) even with a valid token.
- [x] **Fix `BANNED` vs `BLOCKED` status mismatch**
  - **Files:** `backend/src/modules/User/user.controller.ts`, `backend/src/modules/User/user.service.ts`, `skillbridge-client/src/app/(dashboardLayout)/admin/users/page.tsx`
  - **Gap:** Frontend sent `status: 'BANNED'`, while Prisma's `UserStatus` enum only defines `ACTIVE` and `BLOCKED`.
  - **Fix:** Normalized `'BANNED'` -> `'BLOCKED'` on input, standardized frontend to send `'BLOCKED'`, and updated `authMiddleware` to reject blocked users immediately from DB.
- [x] **Add Admin "Change User Role" capability**
  - **Files:** `backend/src/modules/User/user.service.ts`, `backend/src/modules/User/user.controller.ts`, `backend/src/modules/User/user.validation.ts`, `skillbridge-client/src/app/(dashboardLayout)/admin/users/page.tsx`
  - **Gap:** Admin could block/unblock users, but could not change a user's role (`STUDENT`, `TUTOR`, `ADMIN`).
  - **Fix:** Added Zod-validated `role` & `status` update support in `PATCH /api/admin/users/:id` and a role selector dropdown in the Admin Users table.

---

### Phase 2: Authentication, Google Login & Private Route Redirects
- [x] **Add Google Login button to the UI**
  - **Files:** `skillbridge-client/src/componant/modules/authentication/login-form.tsx`, `skillbridge-client/lib/auth-client.ts`, `backend/src/lib/auth.ts`
  - **Gap:** `better-auth` was configured with Google OAuth in `backend/src/lib/auth.ts`, but the frontend login UI had no Google sign-in button and `useSession` ignored cookie sessions when `localStorage` had no JWT.
  - **Fix:** Added a **"Continue with Google"** button wired to `signIn.google()`, updated `useSession`/`signOut` to support `better-auth` cookie sessions alongside JWT, and added `trustedOrigins` in `backend/src/lib/auth.ts`. (Still verify `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `BETTER_AUTH_URL` are set in Railway & Google Cloud Console.)
- [x] **Redirect back to the intended page after login**
  - **Files:** `skillbridge-client/src/app/(dashboardLayout)/layout.tsx`, `skillbridge-client/src/componant/modules/authentication/login-form.tsx`
  - **Gap:** Unauthenticated users visiting a private route were redirected to `/login` without preserving the intended destination.
  - **Fix:** Passed `?redirect=<currentPathname>` when redirecting to `/login`, and navigated back to the `redirect` query param after login (falling back to the role's default dashboard).

---

### Phase 3: Booking Business Rules & Admin Payments Visibility
- [x] **Enforce server-side double-booking prevention**
  - **File:** `backend/src/modules/Booking/booking.service.ts`
  - **Gap:** `createBooking` created a booking without checking if the tutor already had an active (`PENDING` or `CONFIRMED`) booking on the same `date` and overlapping `startTime`/`endTime`.
  - **Fix:** Added date/time validation and an overlapping slot check (`PENDING`/`CONFIRMED`) before creating a booking, throwing `409 Conflict` via `AppError`.
- [x] **Display all payments in the Admin dashboard**
  - **Files:** `backend/src/modules/Booking/booking.service.ts` (`getAllBookingsForAdmin`), `skillbridge-client/src/app/(dashboardLayout)/admin/bookings/page.tsx`
  - **Gap:** `getAllBookingsForAdmin` did not include `payment: true`, and the Admin Bookings table did not show payment status, amount, or transaction ID.
  - **Fix:** Included `payment: true` in `getAllBookingsForAdmin` and added Total Paid Revenue, Amount, Payment Status, and Transaction ID columns (plus error state) to the Admin Bookings page.

---

### Phase 4: Documentation, Deployment & Final Verification
- [x] **Update Client & Server READMEs**
  - **Files:** `skillbridge-client/README.md`, `backend/README.md`
  - **Gap:** `skillbridge-client/README.md` contained starter template instructions (`NexaMentor` spec).
  - **Fix:** Documented all required sections: problem statement, roles & permissions, features, tech stack, live links, test/admin login credentials, token storage explanation (`localStorage` + `httpOnly` cookie), and transactional booking/payment design decision.
- [ ] **Verify Live Deployment & Private Route Reloading**
  - Push all Phase 1–4 commits to GitHub (`skillBridge_client` and `skillBridge_backend`) so Vercel and Railway redeploy.
  - Confirm `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_URL`, `FRONTEND_URL`, `BACKEND_URL`, and `SSLCOMMERZ_*` env vars are set in Railway/Vercel.
  - Verify reloading private routes (`/dashboard`, `/dashboard/bookings`, `/tutor/dashboard`, `/admin/users`) on the live site does not break or 404.
  - Test end-to-end flows on live URLs: Register -> Login -> Browse/Search/Filter/Sort/Paginate Tutors -> Book Slot -> SSLCommerz Sandbox Payment -> Verify Booking & Payment History -> Tutor Complete -> Student Review -> Admin Manage Users & Payments.

---

## 2. Hiring Task 2: Teaching & Code Demonstration Videos (8–12 mins each, Bangla)

Choose **one core concept** from this project so you can explain every line confidently:
- **Recommended Topic:** *JWT Authentication & Role-Based Authorization Middleware* (`auth.ts`, `authMiddleware`, `auth-client.ts`), **OR** *Server-Side Double-Booking Prevention & Payment Verification* (`booking.service.ts`, `payment.service.ts`).

- [ ] **Video 1: Theoretical Explanation (8–12 min, Bangla + English technical terms)**
  - What the concept is and how it works
  - Why it matters in real-world production apps
  - How and why you used it in SkillBridge
  - At least one real-life analogy (e.g., hotel room keycard / airport boarding pass for JWT & role checks, or cinema seat reservation for double-booking prevention)
- [ ] **Video 2: Hands-On Coding & Code Explanation (8–12 min, Bangla + English technical terms)**
  - Step-by-step live implementation / walkthrough of the same feature
  - How frontend, middleware, service, and database work together
  - Common beginner mistakes (e.g., trusting client-side role checks, skipping server validation, not checking time-slot overlaps) and how to avoid them
- [ ] **Upload & Permissions:** Upload to YouTube (Unlisted) or Google Drive (Anyone with the link can view) and verify access in an incognito window.

---

## 3. Potential Improvements to Implement Later (Post-Submission / Bonus)

Once the mandatory requirements and videos are submitted, these enhancements can elevate the project further:

1. **HttpOnly Cookie-Only JWT Storage & Refresh Token Rotation**
   - Move custom JWT storage out of `localStorage` into `httpOnly`, `Secure`, `SameSite` cookies with short-lived access tokens and refresh token rotation to eliminate XSS token theft risk.
2. **Email Notifications & Downloadable PDF Invoices**
   - Send automated emails (via Resend or Nodemailer) on registration, booking confirmation, cancellation, and payment success, plus generate downloadable PDF receipts for students.
3. **TanStack Query Migration**
   - Replace manual `useEffect` + `apiFetch` calls across dashboard and listing pages with `@tanstack/react-query` for request caching, background refetching, loading/error state consistency, and optimistic UI updates.
4. **Real-Time Updates**
   - Add WebSockets or Server-Sent Events (SSE) so tutors receive instant notifications when a student books or pays for a session.
5. **Tutor Availability Slot Picker & Dynamic Timezone Support**
   - Replace free-text/basic time inputs on the booking page with selectable available slots derived directly from `TutorAvailability` minus already-booked slots, with timezone awareness.
6. **Automated Backend & Frontend Testing**
   - Add integration tests (Vitest / Jest + Supertest) covering RBAC middleware, double-booking rejection, and SSLCommerz payment state transitions.
7. **Admin Analytics Charts & Audit Logs**
   - Add revenue/booking trend charts (e.g., Recharts) on `/admin` and an audit log for admin actions (role changes, user blocks, tutor approvals).
