# AGENTS

## Project Purpose
Backend API for DevAnswers, built with Express + Mongoose using a layered architecture.

## Fast Start
- Install dependencies: `npm install`
- Run dev server: `npm run dev`
- Run production server: `npm start`
- Run tests: `npm test`
- Seed database: `npm run populate`

## Runtime and Environment
- Module system is ESM. Use import/export syntax and keep `.js` in local import paths.
- API base path is `/api`, configured in `src/app.js`.
- Security middleware is enabled globally (`helmet`, rate limit, `cors`) in `src/app.js`.
- Database is MongoDB via Mongoose (startup wiring in `main.js` and `db.js`).

## Architecture Boundaries
- Routes layer:
Map endpoints to controllers and attach middleware only.
Use patterns from `src/routes/tags.js` and `src/routes/index.js`.
- Controllers layer:
Handle request/response only. Delegate business logic to services.
Use response envelope conventions shown in `src/controllers/tagController.js`.
- Services layer:
Own business logic, validation, queries, and transformations.
Throw application errors with `createAppError`.
- Models layer:
Define schemas/relations and persistence concerns.
- Middleware:
Centralized auth and error handling in `src/middleware/authHandler.js` and `src/middleware/errorHandler.js`.

Do not move business logic into routes/controllers unless explicitly required by the task.

## Response Contract
Prefer this JSON envelope for successful endpoints:
- `success`: `true`
- `message`: short human-readable status
- `data`: payload object or array

For failures, error middleware returns:
- `success`: `false`
- `message`: error message
- `stack`: only when `NODE_ENV` is `development`

Reference: `src/middleware/errorHandler.js`

## Error Handling Contract
- Create application errors with `createAppError(message, statusCode)` from `src/utils/createAppError.js`.
- Throw `createAppError` from services and middleware for expected client errors (`400`/`401`/`404`).
- Let unexpected exceptions propagate to centralized error middleware.

## Auth Contract
- Auth middleware expects `Authorization: Bearer <token>`.
- On success, `req.user` is set to:
`id`, `isAdmin`
- Reference: `src/middleware/authHandler.js`

## Data and Domain Notes
- Core models: `User`, `Question`, `Answer`, `Tag` in `src/models`.
- Common relation patterns:
`Question` references `author` and `tags`.
`Answer` references `question` and `author`.
- Keep vote arrays and `voteCount` consistent after vote operations.

## Voting Rules
- Reuse `handleVote` in `src/services/voteService.js` for vote transitions.
- Ensure `upvotes`/`downvotes` arrays and `voteCount` remain synchronized.

## Known Incomplete Areas

The following files are implementation targets for this assignment:

- src/services/questionService.js
- src/services/answerService.js
- src/controllers/questionController.js
- src/controllers/answerController.js
- src/routes/questions.js
- src/routes/answers.js
- src/routes/index.js
- tests/

Also note partial route registration status in `src/routes/index.js` (question/answer mounting comments).

## Testing Guidance
- Test runner: Vitest via `npm test`.
- Test infra uses in-memory MongoDB in `tests/setup.js`.
- `MongoMemoryServer` startup can be slow (timeouts are already tuned in setup).
- When changing one area, run focused tests first, then full test suite before finalizing.

## Safe Change Workflow for Agents
1. Confirm target layer and follow existing file patterns before editing.
2. Make minimal diffs and avoid unrelated refactors.
3. Preserve existing response and error contracts.
4. Add or update tests for behavior changes.
5. Run `npm test` before completing work.
6. If modifying auth, votes, or schema relations, verify end-to-end behavior with realistic payloads.

## High-Value Reference Files
- App wiring and middleware stack: `src/app.js`
- Error contract utility: `src/utils/createAppError.js`
- Error response formatting: `src/middleware/errorHandler.js`
- Auth extraction and user context: `src/middleware/authHandler.js`
- Route conventions: `src/routes/tags.js`
- Controller response style: `src/controllers/tagController.js`
- Vote behavior: `src/services/voteService.js`
- Test environment setup: `tests/setup.js`

## Assignment Expectations

When implementing this graded project:

- Preserve the existing project architecture and coding conventions.
- Keep controllers focused on request/response handling.
- Keep business logic in the service layer.
- Populate referenced Mongoose documents where required.
- Perform ownership and authorization checks in the service layer.
- Reuse existing helper functions (such as voteService.handleVote()) instead of duplicating logic.
- Throw createAppError() for expected errors instead of returning error responses directly.
- Return the standard response envelope for all successful endpoints.
- Prefer extending existing code over introducing new patterns.

## Code Style

- Make the smallest change necessary to satisfy the requirement.
- Follow the formatting and naming conventions already present in the project.
- Preserve existing comments unless replacing placeholder implementations.
- Do not introduce new dependencies or libraries unless explicitly required.
- Before creating new helper functions, look for existing utilities that accomplish the same task.