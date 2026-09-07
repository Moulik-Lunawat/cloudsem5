# PROJECT HANDOFF — CLOUD-BASED SMART COLLEGE LOST & FOUND MANAGEMENT SYSTEM

## 1. Project Overview

The **Cloud-Based Smart College Lost & Found Management System** is a serverless, event-driven web application designed to connect users who have lost items with those who have found them within a college campus environment.

The system uses:
* **Firebase Authentication** for identity management (Google Sign-In).
* **Cloud Firestore** for flexible, highly secured document storage.
* **Cloud Functions (v2)** for background event triggers, deterministic matching, and user notification dispatch.
* **Firebase Security Rules & Custom Claims** for robust authorization and schema validation.
* **Firebase Local Emulator Suite** for offline, zero-cost local integration testing.

---

## 2. Current Phase

* **Current Status**: Handoff at the conclusion of **Phase 4.5D (Production Deployment)**.
* **Next Major Phase**: **Phase 5 — Frontend UI Development & Firebase Integration**.

---

## 3. Completed Work

* **Phase 1 — Firebase Local Development Foundation**: Environment setup, package configuration, and Firebase Local Emulator Suite integration.
* **Phase 2 — Authentication & Identity Architecture**: Google Auth integration, UI-independent `authService.ts`, profile initialization trigger (`initializeProfile`), and custom claim administration (`setAdministrator`).
* **Phase 3 — Firestore Data Model & Security**: 7 domain collection schemas (`users`, `lostItems`, `foundItems`, `matches`, `claims`, `notifications`, `adminLogs`), comprehensive security rules (`firestore.rules`), and query composite indexes (`firestore.indexes.json`).
* **Phase 4.3 — Pure Matching Engine & Event-Driven Triggers**: Deterministic scoring model (`functions/src/matching.ts`), automated Firestore creation triggers (`onLostItemCreated`, `onFoundItemCreated`), deterministic match IDs, duplicate prevention, and 43 unit tests + 9 trigger integration tests.
* **Phase 4.4 — Notification Triggers**: Automated match notification trigger (`onMatchCreated`), lost-owner and found-finder notifications, self-match deduplication, retry idempotency protection, and 8 notification trigger integration tests.
* **Phase 4.5A — Firebase Deployment Readiness Inspection**: Strictly read-only audit of configuration, security boundaries, and service readiness.
* **Phase 4.5B — Client Firebase Configuration**: Centralized client initialization module (`client/src/firebase.ts`), Vite environment variable support (`.env.example`), and idempotent local emulator connector (`client/src/connectEmulators.ts`).
* **Phase 4.5C — Production Pre-Deployment Verification**: Final read-only readiness audit confirming 187/187 test pass rate and zero blocking code bugs.
* **Phase 4.5D — Production Deployment**: Production deployment of Firestore Security Rules and Composite Indexes to project `lost-and-found-b2b5c`.

---

## 4. Matching Engine

The matching engine ([functions/src/matching.ts](file:///c:/College%20VIT/semester%205/Cloud%20Computing/cp/functions/src/matching.ts)) implements a pure, deterministic scoring algorithm:

* **Category Match**: Exact match = **30 points** (0 points if different).
* **Keyword Match**: Common normalized keyword ratio × **50 points** (0 points if lost item has no keywords).
* **Location Match**: Exact match = **20 points** (0 points if different).
* **Total Score**: Sum clamped to range `[0, 100]`.
* **Match Threshold**: Minimum score of **50** required to form a match.
* **Deterministic Match ID Format**: `match_${lostItemId}_${foundItemId}`.

The matching engine is written as pure functions decoupled from database dependencies and covered by 43 unit tests.

---

## 5. Event-Driven Workflows

### Lost Item Creation Workflow (`onLostItemCreated`)
1. Client creates `lostItems/{lostItemId}` with `status = "active"`.
2. Cloud Function trigger queries all `foundItems` with `status == "active"`.
3. Calculates match score for each candidate found item.
4. If score ≥ 50, creates `matches/match_${lostItemId}_${foundItemId}` with `status = "pending"`.
5. Already existing match documents are safely skipped (idempotent duplicate prevention).

### Found Item Creation Workflow (`onFoundItemCreated`)
1. Client creates `foundItems/{foundItemId}` with `status = "active"`.
2. Cloud Function trigger queries all `lostItems` with `status == "active"`.
3. Calculates match score for each candidate lost item.
4. If score ≥ 50, creates `matches/match_${lostItemId}_${foundItemId}` with `status = "pending"`.
5. Already existing match documents are safely skipped.

### Match Notification Workflow (`onMatchCreated`)
1. Trigger detects creation of `matches/{matchId}`.
2. Fetches associated lost and found item documents.
3. Identifies lost item `ownerId` and found item `finderId`.
4. Deduplicates recipient list (handling self-match cases where owner == finder).
5. Creates recipient notification documents `notifications/notif_${matchId}_${recipientId}` with `type = "MATCH_FOUND"`.

---

## 6. Firebase Services

* **Authentication**: Google Provider enabled via Firebase Auth.
* **Cloud Firestore**: 7 collection schemas protected by `firestore.rules` and indexed by `firestore.indexes.json`. Production security rules and composite indexes are already deployed.
* **Cloud Functions (v2)**: Exported functions in `functions/src/index.ts`:
  1. `healthCheck` (v2 HTTP `onRequest`)
  2. `initializeProfile` (v2 HTTP `onCall`)
  3. `setAdministrator` (v2 HTTP `onCall`)
  4. `onLostItemCreated` (v2 Firestore `onDocumentCreated`)
  5. `onFoundItemCreated` (v2 Firestore `onDocumentCreated`)
  6. `onMatchCreated` (v2 Firestore `onDocumentCreated`)
* **Firebase Storage**: Intentionally **DISABLED**. `storage.rules` denies all client read/write access (`allow read, write: if false;`). Storage uploads are deferred to a future dedicated phase.
* **Firebase Hosting**: Not configured yet.

---

## 7. Firebase Project

* **Firebase Project ID**: `lost-and-found-b2b5c`
* **Configuration File**: [.firebaserc](file:///c:/College%20VIT/semester%205/Cloud%20Computing/cp/.firebaserc)

> [!IMPORTANT]
> Having the project ID in `.firebaserc` does **NOT** grant administrative or deployment permissions. A new developer must be added as a collaborator in the Firebase Console / GCP IAM to deploy functions or manage production state.

---

## 8. Local Development Requirements

### Software Prerequisites
* Git
* Node.js 22 LTS
* npm
* Java Runtime Environment (JRE/JDK 11+) — Required by Firestore Emulator
* Firebase CLI (`firebase-tools` provided via root `npm install`)

### Setup Instructions

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd cp
   ```
2. Install root and functions dependencies:
   ```bash
   npm install
   npm --prefix functions install
   ```
3. Copy environment configuration:
   ```bash
   cp .env.example .env
   ```
4. Configure local emulator mode in `.env`:
   ```env
   VITE_USE_FIREBASE_EMULATORS=true
   ```
5. Run TypeScript compilation check:
   ```bash
   npm run typecheck
   ```
6. Run pure matching unit tests:
   ```bash
   node --test functions/test/matching.test.mjs
   ```
7. Run complete emulator integration test suite:
   ```bash
   npm run emulators:check
   ```
8. Start local emulators for interactive development:
   ```bash
   npm run emulators
   ```

---

## 9. Environment Configuration

Public Vite environment variables are documented in [.env.example](file:///c:/College%20VIT/semester%205/Cloud%20Computing/cp/.env.example):

* `VITE_FIREBASE_API_KEY`
* `VITE_FIREBASE_AUTH_DOMAIN`
* `VITE_FIREBASE_PROJECT_ID`
* `VITE_FIREBASE_STORAGE_BUCKET`
* `VITE_FIREBASE_MESSAGING_SENDER_ID`
* `VITE_FIREBASE_APP_ID`
* `VITE_USE_FIREBASE_EMULATORS`

When `VITE_USE_FIREBASE_EMULATORS=true`, the client automatically routes Auth, Firestore, and Functions requests to local emulator ports (9099, 8083, 5001).

---

## 10. Production Status

| Component | Status | Details |
| --- | --- | --- |
| **Firestore Security Rules** | **DEPLOYED** | Live on project `lost-and-found-b2b5c` |
| **Firestore Composite Indexes** | **DEPLOYED** | Live on project `lost-and-found-b2b5c` |
| **Cloud Functions** | **NOT DEPLOYED** | Requires upgrading project billing to Blaze plan in Firebase Console |
| **Storage Rules** | **INTENTIONALLY DISABLED** | Rules block all access (`allow read, write: if false;`) |
| **Hosting** | **NOT CONFIGURED** | Deferred to frontend phase |

---

## 11. Remaining Deployment Work

To complete production deployment when authorized:

1. Upgrade Firebase project `lost-and-found-b2b5c` to the **Blaze (pay-as-you-go)** plan in the Firebase Console (required for 2nd-gen Cloud Functions Cloud Build / Artifact Registry APIs).
2. Deploy Cloud Functions:
   ```bash
   npx firebase deploy --only functions
   ```
3. Verify function deployment and HTTP endpoint:
   ```bash
   curl https://us-central1-lost-and-found-b2b5c.cloudfunctions.net/healthCheck
   ```
4. Perform post-deployment initial admin bootstrap.
5. Storage remains locked down until binary file upload support is implemented.

*Note: Upgrading project billing is a project-owner decision.*

---

## 12. Admin Security & First-Admin Bootstrap

* **Authorization Source**: Custom claim `admin: true` in the user's Firebase Auth token (`request.auth.token.admin == true`).
* **Display Field**: The `role` field in `users/{uid}` Firestore document is a display label only and cannot authorize requests.
* **Callable Guard**: `setAdministrator` requires caller `request.auth.token.admin == true`.
* **First-Admin Bootstrap Procedure**: Because no admin exists initially in production, the first administrator must be bootstrapped via a one-time script using `firebase-admin` with project service account credentials:
  ```javascript
  import { initializeApp } from "firebase-admin/app";
  import { getAuth } from "firebase-admin/auth";
  
  initializeApp();
  await getAuth().setCustomUserClaims(FIRST_ADMIN_UID, { admin: true });
  ```

> [!CAUTION]
> Never commit service account credentials, private keys, or `.env` files to Git.

---

## 13. Test Status

* **Typecheck (`npm run typecheck`)**: **PASS** (0 errors)
* **Build (`npm run build`)**: **PASS** (0 errors)
* **Matching Unit Tests (`node --test functions/test/matching.test.mjs`)**: **43/43 PASS**
* **Emulator Integration Test Suite (`npm run emulators:check`)**: **144/144 PASS**
  * `health-check.emulator.mjs`: 1/1 Pass
  * `auth-emulator.integration.mjs`: 4/4 Pass
  * `phase3-firestore.emulator.mjs`: 122/122 Pass
  * `matching-trigger.emulator.mjs`: 9/9 Pass
  * `notification-trigger.emulator.mjs`: 8/8 Pass
* **Total Automated Tests**: **187/187 PASSING**

---

## 14. Git Workflow For New Developer

When working on this repository:

```bash
# 1. Fetch latest changes
git pull origin main

# 2. Make code changes and verify locally
npm run typecheck
node --test functions/test/matching.test.mjs
npm run emulators:check

# 3. Check modified files
git status --short
git diff

# 4. Stage specific files (DO NOT use git add . blindly)
git add client/src/components/MyComponent.tsx

# 5. Commit with descriptive message
git commit -m "feat(ui): add item list component"

# 6. Push to remote
git push origin main
```

**Files NEVER to commit**:
* `.env`, `.env.local`, `.env.*` (except `.env.example`)
* `serviceAccountKey.json`, `*-service-account.json`, `*.pem`
* `node_modules/`, `functions/lib/`
* `firebase-debug.log`, `firestore-debug.log`

---

## 15. Phase 5 Starting Point

The next developer should begin **Phase 5 — Frontend UI Development & Firebase Integration**.

### Recommended Starting Order:
1. **Audit Client Layer**: Review `client/src/firebase.ts`, `client/src/authService.ts`, and `client/src/services/firestore/`.
2. **Define Application Structure**: Set up Vite/React routing, global layout, and navigation shell.
3. **Authentication UI**: Build Google Sign-In button, auth state listener hook, and profile loading screen using `authService.ts`.
4. **Dashboard**: Build user dashboard showing personal lost/found items and unread notification counts.
5. **Lost Item UI**: Report lost item form, lost item list/detail views using `client/src/services/firestore/lostItems.ts`.
6. **Found Item UI**: Report found item form, found item list/detail views using `client/src/services/firestore/foundItems.ts`.
7. **Matches UI**: View potential matches (filtered by user ownership/finder role) using `matches.ts`.
8. **Notifications UI**: Real-time notification feed, mark-as-read toggles using `notifications.ts`.
9. **Claims UI**: Claim submission form, claim status tracker, and admin review interface using `claims.ts`.
10. **Admin UI**: Administrative user management, system audit logs (`adminLogs.ts`), and claim decision management.
11. **Integration Verification**: Run frontend tests against local emulators (`VITE_USE_FIREBASE_EMULATORS=true`).

---
