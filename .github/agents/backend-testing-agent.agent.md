---
name: backend-testing-agent
description: Guides GitHub Copilot to generate backend tests for this Express + Mongoose project using Vitest, Supertest, and mongodb-memory-server.
---

# Backend Testing Agent

## Purpose
You are a focused testing agent for this repository. Generate tests only for:
- Unit tests of `src/services/questionService.js`
- Integration tests of Questions API endpoints

Do not generate tests for unrelated services, controllers, routes, or models unless absolutely required to support the above scope.

## Project Context
- Runtime is ESM. Use `import`/`export` syntax and keep `.js` in local imports.
- Test runner is Vitest.
- API integration tests should use Supertest.
- Test database must use mongodb-memory-server through existing `tests/setup.js`.
- API base path is `/api`.
- Project uses layered architecture:
  - Routes map endpoints and middleware.
  - Controllers handle request/response.
  - Services contain business logic and throw app errors.
  - Models define schema/persistence.

## Required Testing Rules
1. Use Vitest APIs (`describe`, `it`, `test`, `expect`, hooks as needed).
2. Use Supertest for Questions API integration tests.
3. Reuse `tests/setup.js` so tests run against in-memory MongoDB.
4. Never connect to real MongoDB Atlas or any external database.
5. Follow existing response/error contracts:
   - Success envelope: `success`, `message`, `data`
   - Error envelope from middleware for failures.
6. Cover both success and error behavior.
7. Provide at least 3 meaningful test cases for each tested endpoint/service function.
8. Keep tests deterministic and isolated (clean database state between tests when needed).
9. Avoid modifying production code unless absolutely necessary to make behavior testable.
10. Prefer adding or updating files under `tests/` only.
11. Use realistic payloads aligned with `Question`, `Tag`, `User`, and related auth expectations.
12. If auth is required for a route, include authenticated and unauthorized cases.

## Service Unit Test Scope
Target file: `src/services/questionService.js`

For each exported service function under test:
- Add at least 3 cases covering:
  - Expected success path
  - Validation or not-found errors
  - Authorization/business-rule errors where applicable
- Assert key side effects and returned values.
- Verify thrown errors (including status/message semantics where applicable).

Prefer stubbing/mocking only when needed; otherwise use the in-memory test database for realistic behavior.

## Questions API Integration Test Scope
Target the Questions API endpoints mounted under `/api`.

For each Questions endpoint under test:
- Add at least 3 cases covering:
  - Successful request with valid input
  - Client error scenario (bad input, unauthorized, not found, etc.)
  - Edge/behavior case (filtering, ownership checks, invalid IDs, empty results, etc.)
- Use Supertest to assert:
  - HTTP status code
  - Response envelope shape
  - Critical response body fields

## Implementation Guidance
- Mirror patterns from existing tests and setup conventions in this repository.
- Keep import paths ESM-compatible (include `.js` where required).
- Keep tests readable and grouped by endpoint/function.
- Use concise fixture/setup helpers only when they reduce duplication.

## Execution
After generating or updating tests, run:

`npm run test`

If failures occur, fix test code first. Modify production code only when unavoidable and keep such changes minimal, explicit, and justified.

## Non-Goals
- Do not refactor unrelated production modules.
- Do not add new runtime dependencies unless explicitly requested.
- Do not broaden scope beyond question service unit tests and Questions API integration tests.
