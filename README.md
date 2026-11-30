# Chat Backend

A 1:1 chat REST API implemented using Node.js, Express, strict TypeScript,
PostgreSQL and Firebase Firestore.

## MVC folder structure

```text
src/
  config/
    database.ts
    firebase.ts
  model/
    chat.model.ts
    message.model.ts
  controller/
    chat.controller.ts
  router/
    chat.router.ts
    user.router.ts
  middleware/
    error.middleware.ts
  types.ts
  app.ts
  server.ts
```

Router maps HTTP endpoints, controller handles request validation and business logic,
model handles database operations, app.ts assembles Express, and server.ts starts
the server. TypeScript compilation produces dist/app.js and dist/server.js.

## Architecture

- PostgreSQL: users and chat membership. A unique canonical UUID pair prevents duplicate chats, including concurrent requests.
- Firestore: chats/{chatId}/messages/{messageId}, message readReceipts/{userId} subcollections, and chats/{chatId}/lastSeen/{userId}.
- Express: request validation (Zod), membership checks for writes and centralized errors.
- Messages are returned in chronological order, selecting the newest N first. Document ID breaks timestamp ties.
- Read receipts are idempotent and last-seen pointers cannot regress.

## Local setup

Install Node.js 20+ and PostgreSQL 16 (or Docker).

1. Run `npm ci`.
2. Run `docker compose up -d` to start PostgreSQL with the schema and two sample users. Alternatively, create a database called chat_db and execute sql/init.sql using pgAdmin or psql.
3. In Firebase Console create a project and enable Cloud Firestore. In Project Settings > Service Accounts, generate a private key and keep it outside this repository.
4. Copy .env.example to .env; configure DATABASE_URL, FIREBASE_PROJECT_ID and GOOGLE_APPLICATION_CREDENTIALS (absolute key path). For emulator use FIRESTORE_EMULATOR_HOST and omit credentials.
5. Run `npm run dev`. API listens on http://localhost:3000.
6. Run `npm run build` and `npm test`. Tests exercise all six API routes using in-memory repositories; they do not require external credentials.

## API examples

Use seeded UUIDs A = 11111111-1111-4111-8111-111111111111 and B = 22222222-2222-4222-8222-222222222222. Replace CHAT_ID and MESSAGE_ID with returned values. All POST requests use Content-Type: application/json.

| Method and route | JSON body | Successful result |
|---|---|---|
| POST /chat/create | {"userAId":"A","userBId":"B"} | 200 {"chatId":"..."} |
| POST /chat/CHAT_ID/message/send | {"senderId":"A","text":"Hello"} | 201 message (id, senderId, text, timestamp) |
| GET /chat/CHAT_ID/messages?limit=50 | None | 200 array of messages, oldest to newest |
| POST /chat/CHAT_ID/message/MESSAGE_ID/read | {"userId":"B"} | 200 {"success":true} |
| POST /chat/CHAT_ID/lastseen | {"userId":"B","messageId":"MESSAGE_ID"} | 200 {"success":true} |
| GET /user/A/chats | None | 200 array of {chatId, memberIds} |

Limit defaults to 50 and accepts 1–100. Empty messages and self-chats are rejected. Missing chat/message returns 404, invalid inputs 400, nonmember writes 403.

Example:
```bash
curl -X POST http://localhost:3000/chat/create \
  -H 'Content-Type: application/json' \
  -d '{"userAId":"11111111-1111-4111-8111-111111111111","userBId":"22222222-2222-4222-8222-222222222222"}'
```

## Firestore data model

Message: senderId, text, timestamp (Firestore Timestamp).
Read receipt: userId, readAt (server timestamp).
Last seen: userId, messageId, messageTimestamp, updatedAt (server timestamp).
No custom composite index is expected for the timestamp/document-ID ordering.

## Scope and security

The assignment specifies user IDs as request inputs but does not specify authentication.
This implementation validates membership for supplied IDs, but does not authenticate
callers. Do not deploy it publicly as-is: add verified identity, authorization for
all reads and writes, rate limiting and restrictive Firestore rules. The Firebase
Admin SDK bypasses client security rules. Keep credentials and .env out of Git.
Firestore/PostgreSQL live integration needs configured services. Tests here are
HTTP-level tests using in-memory doubles; they do not establish live DB behavior.
Optional group chat and edit/delete are outside this implementation's scope.

## Publish

Create a public repository on GitHub with no initial files, then run:
```bash
git init
git add .
git commit -m "Implement chat backend machine task"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/chat-backend.git
git push -u origin main
```
