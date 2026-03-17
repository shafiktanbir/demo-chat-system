# Realtime Chat System

Node.js (Express, Prisma, Socket.io) backend and React frontend. Messages are stored in PostgreSQL; when a user is offline, messages are persisted and shown when they open the conversation (last 8 messages, with "See Older Messages" to load more).

## Architecture docs

- Detailed backend/frontend data flow: `docs/chat-service-architecture.md`

## Prerequisites

- Node.js 18+
- Docker (for local Postgres)

## Quick start

1. **Start Postgres**
   ```bash
   docker compose up -d
   ```

2. **Install and run backend**
   ```bash
   cd server && npm install && npx prisma generate
   npm run dev
   ```
   Server runs at http://localhost:3001.

3. **Run frontend** (from project root)
   ```bash
   cd client && npm install && npm run dev
   ```
   Client runs at http://localhost:5173 (proxies API and Socket.io to the server).

## Environment

- `server/.env`: `DATABASE_URL="postgresql://chatsystem:chatsystem@localhost:5432/chatsystem"`
- Root `.env`: same URL if you run Prisma from root.

## Features

- **1:1 conversations**: List, create (New chat), select conversation.
- **Last 8 messages** shown; **See Older Messages** loads more.
- **Real-time**: Send via Socket.io; new messages appear live. If the recipient is offline, messages are stored and appear when they open the chat.
- **Rich messaging**: Bold (markdown `**text**`), emoji picker, GIF (URL), image upload (local `server/uploads`).

## API (MVP, no auth)

- `GET /api/users` – list users
- `GET /api/conversations` – list conversations (header `X-User-Id`)
- `POST /api/conversations` – create conversation (body `{ otherUserId }`)
- `GET /api/conversations/:id/messages?limit=8&before=<id>` – messages (cursor pagination)
- `POST /api/upload` – multipart image upload

Socket.io: connect with `auth: { userId }` or `query: { userId }`. Emit `message` with `{ conversationId, content, type?, attachmentPath?, attachmentUrl?, attachmentKind? }`; listen for `message:new`.
# demo-chat-system
