# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Pulse — a real-time chat app. Monorepo with two npm projects: `server/` (Node + Express + Socket.IO + Mongoose, ESM TypeScript) and `client/` (Angular 21 standalone, signals). REST handles auth and data fetching; WebSockets handle the live path (sending messages, typing, presence).

## Commands

Run from the repo root unless noted:

```bash
npm run install:all          # install deps for both server and client
npm run dev                  # run server (:3000) + client (:4200) together
npm run dev:server           # server only (tsx watch)
npm run dev:client           # client only (ng serve)
npm run build                # build server (tsc) then client (ng build)
npm test                     # server unit tests (Vitest)
npm run seed                 # seed alice/bob (password "password123") — needs a persistent MONGODB_URI
```

Server-specific (`npm --prefix server run <script>`): `typecheck` (`tsc --noEmit`).
Client-specific (`npm --prefix client run <script>`): `build` type-checks templates + components; `test` runs `ng test`.

Run a single server test: `npm --prefix server exec vitest run src/__tests__/auth.test.ts` (or `-t "<name>"` to match by test name).

Node ≥ 20.19 required (Angular 21).

## Architecture

### Zero-setup database (server/src/config/database.ts)
If `MONGODB_URI` is empty and not in production, an in-memory MongoDB (`mongodb-memory-server`) is started automatically — the app runs with no local DB install. **Data does not persist across restarts in this mode**, so `npm run seed` requires a real `MONGODB_URI`. In production an empty `MONGODB_URI` throws.

### Shared message creation (server/src/services/message.service.ts)
`createMessage()` is the single source of truth for persisting + populating a message. Both the REST path and the Socket.IO `message:send` handler call it so broadcast payloads are byte-identical. Add message-shaping logic here, not in the route or socket handler.

### Dual auth surfaces, one JWT
- REST: `authInterceptor` (client) attaches the bearer token; server `middleware/auth.ts` verifies it.
- WebSocket: the client passes the JWT in the Socket.IO handshake `auth.token`; the server authenticates **every** connection in `io.use(...)` (server/src/sockets/index.ts) before any event handler runs, stashing the decoded payload on `socket.data.user`.
- Tokens are signed/verified via `server/src/utils/jwt.ts` (`TokenPayload` has `sub` = user id and `username`).

### Socket rooms & events (server/src/sockets/index.ts)
Each channel maps to a room named `channel:<id>`. `message:send` validates the body with Zod, persists via `createMessage`, then `io.to(room).emit('message:new', …)` to everyone **including** the sender (the client does not optimistically append). `typing:start/stop` and `presence:joined` broadcast to others in the room only (`socket.to(room)`). `message:send` supports an ack callback `{ ok, error }`.

### Client state with signals (client/src/app/core/services/auth.service.ts)
`AuthService` holds auth state in signals; `isAuthenticated` is a computed signal. Token + user are persisted to `localStorage` under `rc.token` / `rc.user` and rehydrated on construction. `SocketService` is a thin RxJS wrapper that connects lazily using `AuthService.token` and exposes server events via `on<T>(event)` observables.

### Models & serialization (server/src/models/)
Mongoose schemas. `User.passwordHash` is `select: false` (never returned by default) and the `toJSON` transform additionally strips `passwordHash`/`__v` and maps `_id` → `id`. Password hashing/compare live as schema statics/methods (`User.hashPassword`, `doc.comparePassword`). When adding models, mirror this `toJSON` transform so clients receive `id` (not `_id`).

### Validation
Request bodies are validated with Zod schemas in `server/src/validation/schemas.ts`. Errors flow through `utils/ApiError.ts` + `middleware/errorHandler.ts` for consistent JSON error responses.

## Conventions

- Server is **ESM** (`"type": "module"`): relative imports must use the `.js` extension even in `.ts` source (e.g. `import { env } from './config/env.js'`).
- API base path is `/api`; routes mounted in `server/src/app.ts`. `createApp()` returns the Express app; HTTP + Socket.IO are wired together in `server/src/index.ts`.
- Client config is in `client/src/environments/` (`apiUrl`, `socketUrl`).

## Environment (server/.env, see server/.env.example)

`PORT` (3000), `CLIENT_ORIGIN` (CORS + Socket.IO origin, default `http://localhost:4200`), `JWT_SECRET`, `JWT_EXPIRES_IN` (7d), `MONGODB_URI` (empty → in-memory).
