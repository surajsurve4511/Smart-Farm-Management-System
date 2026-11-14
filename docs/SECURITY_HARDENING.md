# Security follow-up

Implemented after the visual redesign on 2026-10-26.

## Changes

- Session signing and verification share one contract. `AUTH_SECRET` is required, must contain at least 32 bytes, and cannot use the prior fallback or documented placeholder. JWT verification restricts the signing algorithm and requires expiration, issued-at, and valid identity claims.
- Server authentication verifies that the signed account still exists. Auth-page redirects use this same account check, avoiding a redirect loop for deleted accounts.
- Chat reads, writes, and deletes verify session ownership. Reads additionally join through the owner-scoped session; deletion removes the owned parent and lets its existing foreign key cascade the messages.
- Plot insertion uses an owner-scoped `INSERT … SELECT` from farms. Daily logs verify plot ownership before invoking AI.
- Login and signup validate runtime input. Signup uses one checked-out connection for account and profile creation, with rollback on either insert failure or session-signing failure. Auth errors no longer expose database exception messages.
- Image analysis requires an existing authenticated account, checks browser origin and JSON content type, counts actual request bytes up to four MiB, and validates base64 JPEG headers. Provider errors are replaced with generic responses.
- Image requests are limited to twelve per account per minute. This is a bounded in-memory limiter for the current local/single-process deployment. It resets on restart and is not coordinated across processes; use a shared limiter before horizontal deployment.

## Validation

```sh
npm run test:security
npm run test:security-db
npm run test:ui
npm run build -- --webpack
```

The database runner creates a uniquely named temporary database on local PostgreSQL, executes its integration tests, then drops only that generated database. It rejects non-local hosts and requires local database-creation permission. It never truncates application tables.

The isolated suite contains 52 security tests; five PostgreSQL integration tests exercise real SQL. Coverage percentage has not been measured.

The security suite tests signatures and identity claims, ownership failures, registration validation and rollback, image input/size/origin checks, generic provider errors, and rate-window behavior. PostgreSQL tests cover two distinct farm owners, cascading deletion, owner-scoped plot insertion, failed registration rollback, successful signup, and duplicate email handling. Browser tests use the existing demo account; they do not send valid images to Gemini.

## Limits

This is a targeted fix for the review findings, not a complete production-security audit. It does not add distributed rate limiting, login throttling, revocable session storage, or harden every other AI/server action. Existing sessions retain their seven-day lifetime. Dependency advisories and unrelated whole-repository lint failures require separate work.

## Latest verification result

- 52 isolated security tests passed.
- Five tests against disposable PostgreSQL passed; cleanup confirmed zero remaining temporary security databases.
- Seven browser cases passed across the final run and one targeted rerun. The first final run timed out on inventory navigation while the production build was also running; that same case passed unchanged in 8.8 seconds once the build finished. The other six cases passed in the original run.
- Production build and TypeScript passed with `npm run build -- --webpack`.
- ESLint passed for the security changes, their tests, and the updated auth layout.
