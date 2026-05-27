# 💬 Pulse — Real-Time Chat

A full-stack, real-time chat application built with **Angular 21**, **Node.js / Express**, **Socket.IO**, and **MongoDB**. Users register, sign in, create channels, and exchange messages live — with typing indicators and presence events delivered over WebSockets.

> Built as a portfolio project to demonstrate full-stack architecture, real-time communication, authentication, and clean, typed code on both ends.

---

## ✨ Features

- **JWT authentication** — register / login with hashed passwords (bcrypt), token-based sessions, route guards.
- **Real-time messaging** — Socket.IO with JWT-authenticated handshakes; messages broadcast instantly to everyone in a channel.
- **Channels** — create channels and switch between them; message history is paginated and loaded on demand.
- **Typing indicators & presence** — see when others are typing or join a channel.
- **Reactive UI** — Angular **signals** for state, standalone components, lazy-loaded routes, reactive forms with validation.
- **Type-safe end to end** — TypeScript across client and server; Zod request validation on the API.
- **Zero-setup dev database** — falls back to an in-memory MongoDB when no `MONGODB_URI` is set, so the project runs with a single command.
- **Production-ready packaging** — multi-stage Dockerfiles + `docker-compose` (Mongo + API + nginx-served client).

---

## 🏗️ Architecture

```
┌─────────────────┐      REST (HTTP)        ┌──────────────────┐
│                 │ ─────────────────────▶ │                  │
│  Angular 21     │                         │  Express API     │
│  (signals,      │      WebSocket          │  + Socket.IO     │ ──▶ MongoDB
│   standalone)   │ ◀────────────────────▶ │  (JWT auth)      │     (Mongoose)
│                 │                         │                  │
└─────────────────┘                         └──────────────────┘
```

- **REST** handles auth and data fetching (channels, message history).
- **WebSockets** handle the live path (sending messages, typing, presence).
- Both layers share the same `createMessage` service so payloads are identical.

### Project layout

```
realtime-chat/
├── server/                  # Node + Express + Socket.IO + Mongoose (TypeScript)
│   └── src/
│       ├── config/          # env loading, DB connection (+ in-memory fallback)
│       ├── models/          # User, Channel, Message (Mongoose schemas)
│       ├── middleware/       # JWT auth, centralized error handling
│       ├── routes/          # /api/auth, /api/channels
│       ├── services/        # shared message creation
│       ├── sockets/         # Socket.IO gateway (auth, rooms, events)
│       ├── validation/      # Zod schemas
│       └── index.ts         # HTTP + WebSocket bootstrap
└── client/                  # Angular 21 single-page app
    └── src/app/
        ├── core/            # services, guards, interceptor, models
        └── features/        # auth (login/register) + chat
```

---

## 🚀 Getting started

### Prerequisites

- **Node.js ≥ 20.19** (Angular 21 requirement)
- npm
- MongoDB is **optional** in development — an in-memory instance starts automatically.

### Run it (two terminals)

```bash
# 1. Install dependencies for both apps
npm run install:all          # from the repo root

# 2a. Start the API + WebSocket server  →  http://localhost:3000
npm run dev:server

# 2b. Start the Angular client          →  http://localhost:4200
npm run dev:client
```

Or run both at once from the root (installs `concurrently` first):

```bash
npm install        # root dev dependency: concurrently
npm run dev
```

Open **http://localhost:4200**, create an account, and start chatting. Open a second browser (or incognito window) with a different account to watch messages arrive in real time.

### Environment

Copy the example file and adjust as needed:

```bash
cp server/.env.example server/.env
```

| Variable         | Default                  | Notes                                                        |
| ---------------- | ------------------------ | ------------------------------------------------------------ |
| `PORT`           | `3000`                   | API / WebSocket port                                         |
| `JWT_SECRET`     | `super-secret-change-me` | **Change in production**                                     |
| `JWT_EXPIRES_IN` | `7d`                     | Token lifetime                                               |
| `MONGODB_URI`    | _(empty)_                | Empty → in-memory MongoDB. Set to a real URI to persist data |
| `CLIENT_ORIGIN`  | `http://localhost:4200`  | Allowed CORS / Socket.IO origin                              |

To use a persistent database, set `MONGODB_URI` (local `mongodb://localhost:27017/realtime-chat` or a MongoDB Atlas URI) and optionally seed demo data:

```bash
npm run seed       # creates users alice/bob (password "password123") + channels
```

---

## 🐳 Run with Docker

```bash
docker compose up --build
```

- Client → **http://localhost:8080**
- API → **http://localhost:3000**
- MongoDB → persisted in a named volume

---

## 🧪 Testing & quality

```bash
npm test                       # server unit tests (Vitest)
npm --prefix server run typecheck
npm --prefix client run build  # type-checks templates + components
```

The server ships with tests for password hashing, JSON serialization (no leaked hashes), and JWT round-tripping. The real-time flow is exercised with a multi-client Socket.IO smoke test during development.

---

## 🔌 API reference

| Method | Endpoint                       | Auth | Description                          |
| ------ | ------------------------------ | ---- | ------------------------------------ |
| POST   | `/api/auth/register`           | —    | Create an account, returns JWT       |
| POST   | `/api/auth/login`              | —    | Log in, returns JWT                  |
| GET    | `/api/auth/me`                 | ✅   | Current user                         |
| GET    | `/api/channels`                | ✅   | List channels                        |
| POST   | `/api/channels`                | ✅   | Create a channel                     |
| GET    | `/api/channels/:id/messages`   | ✅   | Message history (paginated)          |
| GET    | `/api/health`                  | —    | Health check                         |

### Socket.IO events

| Event           | Direction        | Payload                          |
| --------------- | ---------------- | -------------------------------- |
| `channel:join`  | client → server  | `channelId`                      |
| `message:send`  | client → server  | `{ channelId, body }` (+ ack)    |
| `message:new`   | server → clients | the created `Message`            |
| `typing:start`  | both             | `{ username }`                   |
| `typing:stop`   | both             | `{ username }`                   |
| `presence:joined` | server → clients | `{ username }`                 |

---

## 🛠️ Tech stack

**Frontend:** Angular 21 · TypeScript · RxJS · Signals · SCSS · socket.io-client
**Backend:** Node.js · Express · Socket.IO · Mongoose · JWT · bcrypt · Zod · Helmet
**Tooling:** Vitest · tsx · Docker · nginx

---

## 📄 License

MIT
