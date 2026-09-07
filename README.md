# Cloud-Based Smart College Lost & Found Management System

## Current phase

**CURRENT PHASE: HANDOFF AT END OF PHASE 4.5D — PRODUCTION DEPLOYMENT**

Completed:

- Phase 1 — Firebase Foundation
- Phase 2 — Authentication & Identity
- Phase 3 — Firestore Data Model & Security
- Phase 4.3 — Matching Engine & Event-Driven Workflows
- Phase 4.4 — Notification Triggers
- Phase 4.5A — Firebase Deployment Readiness Inspection
- Phase 4.5B — Client Firebase Configuration
- Phase 4.5C — Production Pre-Deployment Verification
- Phase 4.5D — Production Deployment (Firestore Rules & Indexes Deployed)

Next:

- Phase 5 — Frontend UI Development & Firebase Integration (See `PROJECT_HANDOFF.md` for full details)

## Phase 1: Firebase foundation

This repository contains the local-first Firebase backend foundation for a future React + Vite application. Firebase Authentication, Cloud Firestore, Cloud Functions, and Cloud Storage are configured for local development with the Firebase Local Emulator Suite.

Firebase is used because the final architecture is serverless: the frontend will use the Firebase Web SDK for normal operations, while Cloud Functions will handle event-driven and privileged workflows. Firebase Storage will later hold item images.

## Phase 2: Authentication and identity

Phase 2 implements the Firebase Authentication architecture, Google Authentication, authentication state handling, and sign-out. Firebase Authentication establishes **identity**: its UID is the canonical user key. Authorization is separate: administrative access is determined only by the Firebase Authentication custom claim `admin: true`, never by frontend state, a client-controlled Firestore field, or browser storage.

After successful sign-in, the UI-independent `client/src/authService.ts` calls the `initializeProfile` callable Function. It reads the authenticated Firebase Auth record and creates `users/{uid}` only when absent.

`setAdministrator` is a callable Function guarded by `request.auth.token.admin == true`. It is the only role-management path and uses Firebase Admin SDK to set or remove the custom claim.

## Phase 3: Firestore data model & security

Phase 3 implements the Firestore database schemas, TypeScript domain types (`client/src/types/`), client Firestore service layer (`client/src/services/firestore/`), composite indexes (`firestore.indexes.json`), and Security Rules (`firestore.rules`) for all domain entities.

### Domain Collections

1. **`users/{uid}`**: User profiles created by Auth initialization (`uid`, `name`, `email`, `photoURL`, `department`, `role`, `createdAt`, `updatedAt`).
2. **`lostItems/{itemId}`**: Lost item reports (`id`, `ownerId`, `itemName`, `category`, `description`, `color`, `brand`, `dateLost`, `locationLost`, `imageUrl`, `keywords`, `status`, `createdAt`, `updatedAt`).
3. **`foundItems/{itemId}`**: Found item reports (`id`, `finderId`, `itemName`, `category`, `description`, `color`, `brand`, `dateFound`, `locationFound`, `imageUrl`, `keywords`, `status`, `createdAt`, `updatedAt`).
4. **`matches/{matchId}`**: Match definitions between lost and found items (`id`, `lostItemId`, `foundItemId`, `score`, `matchingFactors`, `status`, `createdAt`, `updatedAt`).
5. **`claims/{claimId}`**: Item claims submitted by claimants (`id`, `foundItemId`, `claimantId`, `proofText`, `proofImageUrls`, `status`, `reviewedBy`, `reviewedAt`, `rejectionReason`, `createdAt`, `updatedAt`).
6. **`notifications/{notificationId}`**: User notifications (`id`, `recipientId`, `type`, `title`, `message`, `relatedItemId`, `relatedMatchId`, `relatedClaimId`, `read`, `createdAt`).
7. **`adminLogs/{logId}`**: Audit trail records (`id`, `adminId`, `action`, `targetType`, `targetId`, `details`, `createdAt`).

### Identity Model & Security Policies

- **Canonical Identity**: All identity references (`ownerId`, `finderId`, `claimantId`, `recipientId`, `adminId`) strictly use Firebase Auth UIDs. Email addresses are not used as primary identity keys.
- **Schema & Field Validation**: All write operations validate required fields, field types, enum values, map key schemas, and reject arbitrary field injection.
- **Ownership & Status Restrictions**: Students create items with `status = "active"`. During student updates, `status` must remain `"active"`. Immutable fields (`ownerId`/`finderId`, `createdAt`, `id`) cannot be modified by students or admins.
- **Claim Security & Admin Update Integrity**: Students create claims with `status = "pending"`. Students cannot modify claims after creation. Admin updates are strictly limited to review transition fields (`status`, `reviewedBy`, `reviewedAt`, `rejectionReason`, `updatedAt`) while preserving `claimantId`, `foundItemId`, `createdAt`, and `id`.
- **Match Security**: Students can read match records only if they are an involved user (`ownerId` of the lost item or `finderId` of the found item). Students cannot create, update, or delete matches.
- **Append-Only Admin Logs**: Admin logs are strictly append-only (`create`, `read` allowed for admins; `update`, `delete` denied to all). `adminId` must match the authenticated admin's UID (`request.auth.uid`).
- **Read-Access Architecture**: Authenticated students can read/list lost and found reports to enable future item searching and discovery. Ownership is enforced for writes. Private data (`users`, `claims`, `notifications`, `adminLogs`) remains restricted to authorized owners/admins.
- **No Physical Deletion**: Physical `delete` operations are denied (`delete: if false`) across `lostItems`, `foundItems`, `claims`, `notifications`, and `adminLogs`. Lifecycle management relies on status transitions (e.g. `archived`).
- **Timestamps**: `serverTimestamp()` is used authoritatively for creation and update timestamps.

### Offline Compatibility Design

The data model avoids flags like `syncStatus` in Firestore documents. Synchronization state will be maintained locally by the client/IndexedDB offline engine in future phases, keeping server schemas clean and decoupled from transient client transport states.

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

## Required software

- Node.js 22 for Cloud Functions runtime compatibility
- npm
- Java (required by Firestore Emulator)
- Firebase CLI (provided locally by this repository)

## Emulator setup & testing

Install root tooling and Functions dependencies:

```powershell
npm install
npm --prefix functions install
```

Build Functions and run TypeScript compilation checks:

```powershell
npm run build
npm run typecheck
```

Start all emulators and execute integration tests (including Phase 3 Firestore security tests):

```powershell
npm run emulators:check
```

The Emulator UI is available at `http://127.0.0.1:4000`.

| Service | Port |
| --- | ---: |
| Emulator UI | 4000 |
| Functions | 5001 |
| Firestore | 8083 |
| Authentication | 9099 |
| Storage | 9199 |

## Security notes

Phase 3 implements comprehensive Firestore Security Rules protecting data integrity, user identity, field schemas, status lifecycles, and administrative privileges. Unauthenticated access is denied across all application collections. All tests run locally within the Firebase Emulator Suite. Production deployment is intentionally not performed in Phase 3.
