# Auth-to-Dashboard Refactor Handoff Report

_Date: 2026-05-29 · Scope: full login → dashboard journey · Model: Claude Opus 4.8_

## Architecture decisions (confirmed with product lead before coding)

Two places where the source prompt assumed an idealized app that differs from the
shipped WorkVanta codebase. Both were resolved by **implementing the prompt's
intent on the existing architecture** rather than restructuring 40+ shipped routes:

1. **Workspace URLs — kept the cookie model.** The prompt specified
   `/app/[workspace]/dashboard`. The app uses a `/app/(workspace)/*` route group
   with a sticky `wv_workspace` cookie for the active workspace. We kept the
   cookie model (no path param) and added `/dashboard` + `/app/dashboard`
   aliases. Path-based workspace routing was explicitly rejected as high-risk
   route breakage.
2. **Onboarding — enhanced single-page in place.** The prompt specified an 8-step
   stepper with an `onboarding_steps` table. The app has a working single-page
   onboarding that creates workspace + business profile + default pipeline +
   owner membership in one transaction. We kept it, added the "Other" custom
   industry label, set the active-workspace cookie on creation, and wired it into
   the resolver. "Onboarding complete" == "has ≥1 workspace membership". The
   resolver returns a `nextStep` route so a true multi-step flow can be added
   later without changing the resolver contract.

## Scope Completed

Login · Signup · Email verification · Forgot password · Reset password · Invite
acceptance · Supabase auth callback · Session validation · Profile validation ·
Workspace detection · Onboarding routing · Dashboard redirect · Super Admin
separation · Open-redirect hardening · Auth/loading/permission UI states.

## Files Created

- `src/lib/auth/redirect-safe.ts` — `sanitizeNextPath()`, edge-safe open-redirect guard.
- `src/lib/auth/session.ts` — `getCurrentUser`, `getCurrentProfile`, `requireAuth`.
- `src/lib/auth/post-auth.ts` — `resolvePostAuthRedirect(userId)` + `getOnboardingStatus(userId)`.
- `src/app/(auth)/actions.ts` — `resolvePostLoginRedirect(next?)` server action.
- `src/app/dashboard/page.tsx` — alias → `/app`.
- `src/app/app/dashboard/page.tsx` — alias → `/app`.
- `src/app/app/(workspace)/loading.tsx` — dashboard loading state (Suspense fallback).
- `src/app/app/(workspace)/no-access/page.tsx` — permission-denied landing.
- `src/components/auth/auth-states.tsx` — `DashboardLoadingState`, `RedirectingToOnboardingState`, `PermissionDeniedState`.

## Files Modified

- `src/middleware.ts` — `/` → `/app` when authed; robust `sb-*-auth-token` cookie check; preserves `next`.
- `src/lib/workspace-context.ts` — added `getUserWorkspaceMemberships`, `getActiveWorkspace`, `setActiveWorkspaceCookie`; `requireWorkspaceContext` now sends super-admin-with-no-workspace to `/admin` (never tenant onboarding); centralized cookie options.
- `src/lib/supabase/server.ts` — added `createServerSupabaseClient` alias.
- `src/lib/auth/permissions.ts` — `requirePermission` redirects to `/app/no-access?perm=…`.
- `src/app/auth/callback/route.ts` — sanitizes `next`, exchanges code, honors safe `next` else runs resolver; never renders dashboard.
- `src/app/(auth)/login/login-form.tsx` — calls post-login resolver; dedicated **email-not-confirmed** state with resend.
- `src/app/(auth)/signup/signup-form.tsx` — preserves `next`; routes to `/verify-email` (confirmation) or resolver (auto-session).
- `src/app/(auth)/signup/page.tsx`, `verify-email/page.tsx`, `verify-email/resend-form.tsx` — thread `next` through.
- `src/app/actions/invitations.ts` — `acceptInviteAction` sets active workspace cookie; added `acceptWorkspaceInvite` alias.
- `src/app/actions/workspace.ts` — `switchWorkspaceAction` reuses `setActiveWorkspaceCookie` (de-dup).
- `src/app/app/onboarding/actions.ts` + `onboarding-form.tsx` — "Other" industry custom label → `business_profiles.business_type`; active-workspace cookie on create.

## Routes Fixed

`/login` `/signup` `/forgot-password` `/reset-password` `/verify-email`
`/auth/callback` `/invite/[token]` `/app/onboarding` `/app` (dashboard resolver)
`/admin` (separation) · new aliases `/dashboard`, `/app/dashboard` · new `/app/no-access`.

## Server Helpers Added/Refactored

| Prompt name | Status |
|---|---|
| `createServerSupabaseClient` | alias of existing `createServerClient` |
| `getCurrentUser` | **new** (session.ts) |
| `getCurrentProfile` | **new** (session.ts) |
| `requireAuth` | **new** (session.ts) |
| `requireWorkspaceContext` | refactored (super-admin aware) |
| `requireSuperAdmin` | existing, reused |
| `getActiveWorkspace` | **new** (workspace-context.ts) |
| `getUserWorkspaceMemberships` | **new** (workspace-context.ts) |
| `getOnboardingStatus` | **new** (post-auth.ts) |
| `resolvePostAuthRedirect` | **new** (post-auth.ts) |
| `acceptWorkspaceInvite` | alias of existing `acceptInviteAction` |

`resolvePostAuthRedirect` returns `{ destination, reason }` where reason ∈
`no_profile | no_workspace | onboarding_incomplete | dashboard_ready |
super_admin | invite_pending`.

## Auth Flows Fixed

- **Login** — Supabase password sign-in → server resolver decides destination (no blind `/app`). Email-not-confirmed surfaced with resend. Magic link → callback → resolver.
- **Signup** — confirmation required → `/verify-email`; auto-session → resolver. `next` (invite) preserved through email confirmation.
- **Forgot/Reset** — unchanged (already correct): no account-existence leak; recovery-session + strength validation; reset → `/app` (self-resolves).
- **Invite** — token/expiry/email-match validated; on accept, membership created, joined workspace set active, redirect to dashboard. Logged-out invitees pass `next=/invite/[token]` through login/signup.
- **Callback** — code exchange → safe `next` (invites) else resolver. Provider errors surfaced to `/login`.

## Onboarding Flows Fixed

Single-page onboarding kept; added "Other" → custom label stored in
`business_profiles.business_type`; new workspace becomes active via cookie;
resume is handled by the resolver (no workspace → `/app/onboarding`).

## Dashboard Guard Changes

`requireWorkspaceContext` validates, in order: configured → session (`getUser`)
→ profile → active workspace membership (cookie validated against real
memberships) → role. No membership ⇒ redirect (admin for super admins, onboarding
otherwise). Reaching the dashboard therefore guarantees session + profile +
membership + `workspace_id` + role + completed onboarding. `loading.tsx` shows
`DashboardLoadingState` during navigation.

## Super Admin Guard Changes

- `/admin` still protected by two-factor `requireSuperAdmin` (`SUPER_ADMIN_EMAIL` **and** `profiles.is_super_admin`). Normal users → `/app`.
- Resolver + `requireWorkspaceContext`: a super admin with **no** workspace goes to `/admin`, never tenant onboarding. A super admin who also owns a workspace is treated as a normal user (lands on dashboard).
- `super_admin` reason is only ever produced for `is_super_admin` profiles, so normal users are never routed into admin.

## UI/UX Improvements

Email-not-confirmed state (login), `DashboardLoadingState`,
`RedirectingToOnboardingState`, `PermissionDeniedState` (+ `/app/no-access`
page), onboarding "Other" custom-label field. Existing premium auth shell (navy
brand panel + gradient CTA) retained.

## Tests/Checks Run

- `npm run typecheck` — **pass** (0 errors).
- `npm run lint` — **pass** (only pre-existing `<img>` warnings; none in new files).
- `npm run build` — **pass** (full route manifest; `/dashboard`, `/app/dashboard`, `/app/no-access` compiled).
- Static safety audit — **no** service-role key / admin client imported by any `"use client"` file; `admin.ts` is `server-only`.

## Passed

Build · typecheck · lint · service-role isolation · super-admin separation logic
· open-redirect sanitization · workspace-membership validation path.

## Failed

None.

## Remaining Gaps

- **Live end-to-end run not executed** — no Supabase session was driven through the browser in this environment. The flows are verified by static analysis + build; a manual pass against a real Supabase project is recommended (see Test Cases in the source prompt).
- **`invite_pending` reason is part of the contract but not auto-emitted by the resolver.** Pending invites are handled explicitly via the invite link / `next` param. Auto-detecting a pending invite by email at login would require a service-role read (RLS blocks the invitee from reading their own invitation row); deferred intentionally.
- **8-step onboarding stepper not built** (per decision — single-page kept). The resolver's `getOnboardingStatus.nextStep` is the seam to add it later.

## Risks

- **Client→server cookie timing on login**: after browser `signInWithPassword`, the post-login server action reads the freshly-set cookie. This is the standard `@supabase/ssr` pattern (cookie written synchronously before the promise resolves) and is reliable; if a deployment ever shows a race, the fallback is `/app` self-resolution via `requireWorkspaceContext`.
- **Middleware homepage redirect** uses a coarse cookie presence check (not full validation). An expired-but-present cookie causes one extra hop (`/` → `/app` → `/login`). Acceptable; real validation happens in the server guards.

## Can This Flow Be Marked Complete?

**Yes, for the implemented scope** — login/signup/verify/forgot/reset/invite/
callback/onboarding/dashboard-guard/super-admin separation are wired correctly,
with no fake auth, no hardcoded workspace IDs, no service-role key in the
browser, no open redirects, and clean typecheck/lint/build. **One caveat:** mark
it production-complete only after a manual end-to-end pass against a live
Supabase project, since no live session was exercised in this environment.
