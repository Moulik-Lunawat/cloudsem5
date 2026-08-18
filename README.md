# Cloud-Based Smart College Lost & Found Management System

## Phase 1: Firebase foundation

This repository contains the local-first Firebase backend foundation for a future React + Vite application. Firebase Authentication, Cloud Firestore, Cloud Functions, and Cloud Storage are configured for local development with the Firebase Local Emulator Suite. No student/admin authentication, item reports, matching, claims, notifications, or frontend is implemented in this phase.

Firebase is used because the final architecture is serverless: the frontend will use the Firebase Web SDK for normal operations, while Cloud Functions will handle event-driven and privileged workflows. Firebase Storage will later hold item images.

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

Firestore and Storage rules deny all client reads and writes in Phase 1. There are no indexes or application collections yet. Do not commit service-account JSON, private keys, `.env` files, or Emulator state/log files.

Production deployment is intentionally not performed in Phase 1: the Firebase project has a blocked Google Cloud Billing setup. Do not run `npx firebase deploy` until that has been resolved. This foundation operates locally through emulators and does not require production credentials.

## Next phase

After billing and project association are confirmed, Phase 2 can add Firebase Authentication and role-based authorization foundations. It should preserve the deny-by-default rules until that model is designed and tested.
