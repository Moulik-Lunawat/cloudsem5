# Cloud-Based Smart College Lost & Found Management System

## Current phase

**CURRENT PHASE: PHASE 2 — AUTHENTICATION & IDENTITY**

Completed:

- Phase 1 — Firebase Foundation
- Phase 2 — Authentication & Identity

Next:

- Phase 3 — Firestore Data Model & Security

## Phase 1: Firebase foundation

This repository contains the local-first Firebase backend foundation for a future React + Vite application. Firebase Authentication, Cloud Firestore, Cloud Functions, and Cloud Storage are configured for local development with the Firebase Local Emulator Suite. Phase 1 established the Firebase foundation; Phase 2 now implements authentication and identity. Item reports, matching, claims, notifications, and the frontend application are not implemented yet.

Firebase is used because the final architecture is serverless: the frontend will use the Firebase Web SDK for normal operations, while Cloud Functions will handle event-driven and privileged workflows. Firebase Storage will later hold item images.

## Phase 2: Authentication and identity

Phase 2 implements the Firebase Authentication architecture, Google Authentication, authentication state handling, and sign-out. Firebase Authentication establishes **identity**: its UID is the canonical user key. Authorization is separate: administrative access is determined only by the Firebase Authentication custom claim `admin: true`, never by frontend state, a client-controlled Firestore field, or browser storage.

Google is the configured sign-in provider. Enable Google in Firebase Authentication before using it outside the emulator. The local Auth Emulator does not perform real Google OAuth; Auth Emulator integration tests use disposable email/password users solely to validate authenticated tokens and protected backend behaviour.

After successful sign-in, the UI-independent `client/src/authService.ts` calls the `initializeProfile` callable Function. It reads the authenticated Firebase Auth record and creates `users/{uid}` only when absent:

```text
uid, name, email, photoURL, role, department, createdAt, updatedAt
```

New profiles always receive the default student role, `student`. Existing profile roles are never overwritten at login. Students may read their own profile and update only `name`, `department`, `photoURL`, and `updatedAt`. They cannot create profiles directly, change role/identity fields, or read another profile. Administrators may read profiles through their admin custom claims.

`setAdministrator` is a callable Function guarded by `request.auth.token.admin == true`. It is the only role-management path and uses Firebase Admin SDK to set or remove the custom claim. This provides server-side administrator authorization after Firebase Authentication verifies the user token. There is intentionally no public admin bootstrap endpoint; establish the first administrator through a controlled, out-of-band administrative process.

For a future frontend, pass initialized Firebase `Auth` and `Functions` instances to `createAuthService`. Call `connectLocalEmulators` only with an explicit local-development flag; it connects Auth, Firestore, and Functions to localhost and never changes production configuration. Authentication-related tests cover profile initialization, authentication state, sign-out, callable authorization, custom claims, and protected Firestore access.

## Authentication and authorization

Authentication answers: **“Who is the user?”** Firebase Authentication establishes the verified identity and supplies the UID and token claims.

Authorization answers: **“What is the user allowed to do?”** Frontend authentication state is not trusted for authorization. Firestore Security Rules and Cloud Functions enforce access using the verified authentication context; administrator authorization uses Firebase Authentication custom claims and server-side verification.

## Local architecture

```text
React frontend (later)
        |
   Firebase Web SDK
   /       |        \
Auth Emulator  Firestore Emulator  Storage Emulator
                    |
             Functions Emulator
```

The Emulator UI shows the local Firebase state; it never creates production data.

## Required software

- Node.js 22 for Cloud Functions runtime compatibility (the configured runtime)
- npm
- Java (required by Firestore Emulator)
- Firebase CLI (provided locally by this repository after `npm install`)

The developer machine currently uses Node 24. It is intentionally not changed. Node 22 remains the deployed Functions target, and a Node 22 local runtime is recommended if Firebase tooling reports a compatibility warning.

## Firebase project association

This repository is associated with the developer-selected Firebase project in `.firebaserc`. The association was made through Firebase CLI; it does not contain credentials and does not deploy anything. Confirm the active project with:

```powershell
npm run firebase:config
```

## Emulator setup

Install root tooling and Functions dependencies:

```powershell
npm install
npm --prefix functions install
```

Build Functions:

```powershell
npm run build
npm run typecheck
```

Start all local emulators:

```powershell
npm run emulators
```

Stop them with `Ctrl+C`. The Emulator UI is available at `http://127.0.0.1:4000`.

| Service | Port |
| --- | ---: |
| Emulator UI | 4000 |
| Functions | 5001 |
| Firestore | 8083 |
| Authentication | 9099 |
| Storage | 9199 |

To build and test the compiled Functions module:

```powershell
npm test
```

To start all emulators and invoke the health check automatically:

```powershell
npm run emulators:check
```

The endpoint is available while the suite is running at `http://127.0.0.1:5001/<project-id>/us-central1/healthCheck`.

## Security and production notes

Phase 2 includes authentication-related Firestore Security Rules with intentionally restricted access to `users/{uid}`. Unauthenticated users have no access to user profiles. An authenticated student can access only their own profile and cannot access another user's profile, modify `role`, `uid`, or `createdAt`, or inject arbitrary fields. Administrators are recognized through Firebase Authentication custom claims. All future application collections remain locked down until their respective phases are implemented. Storage remains deny-by-default, and there are no application collections beyond the Phase 2 user profile.

Do not commit service-account JSON, private keys, `.env` files, or Emulator state/log files.

Production deployment is intentionally not performed in Phase 2: the Firebase project has a blocked Google Cloud Billing setup. Do not run `npx firebase deploy` until that has been resolved. This project operates locally through emulators and does not require production credentials.

## Phase 3 preview

Phase 3 — Firestore Data Model & Security will implement the database structure for `users`, `lostItems`, `foundItems`, `matches`, `claims`, `notifications`, and `adminLogs`. It will define their schemas, indexes where required, and security rules. These collections and their application logic are not implemented in Phase 2.
