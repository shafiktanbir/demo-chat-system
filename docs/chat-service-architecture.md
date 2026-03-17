# Chat Service Architecture and Data Flow

This document explains how the current chat system works end-to-end, with focus on real-time messaging, database persistence, and offline behavior.

## 1) System Overview

The app has three main layers:

- Frontend: React app in `client/`
- Backend API + Realtime: Express + Socket.IO in `server/src/`
- Database: PostgreSQL via Prisma ORM (`server/prisma/schema.prisma`)

At a high level:

1. Frontend fetches users/conversations/messages using REST APIs.
2. Frontend sends new messages via Socket.IO.
3. Backend saves every message in PostgreSQL first.
4. Backend broadcasts the saved message to the related conversation room.
5. If a user is offline, they see missed messages later through REST fetch.

## 2) Backend Entry Points

Server bootstrap is in `server/src/index.js`:

- `GET /health`
- `GET /api/users`
- `GET /api/conversations`
- `POST /api/conversations`
- `GET /api/conversations/:conversationId/messages`
- `POST /api/upload`
- static file serving from `/uploads`

Socket.IO server is also created there and handlers are attached from `server/src/socket.js`.

## 3) Data Model (Prisma)

Core entities in `server/prisma/schema.prisma`:

- `User`: chat user profile
- `Conversation`: container for a 1:1 chat
- `ConversationParticipant`: user-to-conversation membership
- `Message`: message body, sender, type, timestamp
- `MessageAttachment`: image/GIF attachment metadata

Important relationship rules:

- A message belongs to one conversation and one sender.
- A user can only read/send messages in conversations they participate in.
- `ConversationParticipant` has a unique pair (`userId`, `conversationId`).

## 4) Frontend Connection and Initialization Flow

Frontend main container is `client/src/App.jsx`.

On app load:

1. Fetch users (`GET /api/users`).
2. Pick current user (saved in local storage key `chatsystem-userId`).
3. Fetch conversation list (`GET /api/conversations` with `X-User-Id`).
4. Open Socket.IO connection using `userId` (`client/src/useSocket.js`).
5. Listen for `message:new` events to update UI in real time.

When user opens a conversation:

1. Frontend calls `GET /api/conversations/:id/messages?limit=8`.
2. Messages are rendered in `client/src/ChatPane.jsx`.
3. "See Older Messages" uses cursor pagination with `before=<oldestMessageId>`.

## 5) Realtime Message Flow (Online Users)

Message sending flow:

1. User submits message in `client/src/MessageInput.jsx`.
2. Frontend emits socket event:
   - event name: `message`
   - payload: `{ conversationId, content, type, attachmentPath, attachmentUrl, attachmentKind }`
3. Backend `server/src/socket.js` receives event and validates input.
4. Backend calls `createMessage(...)` in `server/src/services/chatService.js`.
5. `createMessage` verifies sender is a participant in that conversation.
6. Message is persisted in DB through Prisma.
7. Backend broadcasts to `conversation:<conversationId>` room:
   - event name: `message:new`
8. Connected participants in the room immediately see the new message.

## 6) How Conversation Rooms Work

When a socket connects:

1. Backend reads `userId` from socket handshake (`auth` or `query`).
2. Backend loads all conversation IDs for that user (`getConversationIdsForUser`).
3. Socket joins each room with prefix `conversation:`.

This room strategy ensures only participants in the same conversation receive that conversation's real-time updates.

## 7) Offline User Behavior

If recipient is offline/unavailable at send time:

- Sender message still succeeds if sender is valid participant.
- Message is saved to database first.
- Offline recipient does not receive live socket event at that moment.
- Later, when recipient opens the conversation, frontend fetches messages through REST and sees missed messages.

This is a persistence-first offline strategy:

- No message loss while DB is healthy.
- Offline delivery depends on later history fetch, not push queue.

## 8) Attachment Flow (Image and GIF)

### Image

1. Frontend uploads file to `POST /api/upload` (multipart).
2. Backend stores file under `server/uploads`.
3. API returns path like `/uploads/<filename>`.
4. Frontend sends chat message with `attachmentPath` and type `image`.

### GIF

1. Frontend accepts a URL input from user.
2. Frontend sends message with `attachmentUrl` and type `gif`.
3. Backend stores URL reference in `MessageAttachment`.

## 9) API Contract Used by Frontend

REST:

- `GET /api/users`
- `GET /api/conversations` (`X-User-Id`)
- `POST /api/conversations` (`X-User-Id`, body `{ otherUserId }`)
- `GET /api/conversations/:id/messages?limit=8&before=<id>` (`X-User-Id`)
- `POST /api/upload` (multipart image)

Socket:

- Connect with `auth: { userId }` or `query: { userId }`
- Emit: `message`
- Listen: `message:new`
- (Optional event exists in backend): `typing`

## 10) Error Handling Behavior

Current backend behavior includes:

- Missing user identity header/query: `400`
- Non-participant message access/send: `403`
- Generic unexpected errors: `500`
- Upload validations:
  - invalid MIME type -> `400`
  - > 5MB -> `400`

## 11) Current Limitations (Important for Team Planning)

- No authentication/authorization token system (MVP uses client-provided `userId`).
- No delivery/read receipts (`sent`, `delivered`, `read` states absent).
- No true online presence API (UI online dot is not backed by presence service).
- No guaranteed room refresh after conversation membership changes during active sockets.
- Limited operational telemetry (no structured tracing/metrics in current code).

## 12) Suggested Team Design Direction

To evolve this into production-grade architecture:

1. Add token-based auth (JWT/session) for REST and socket handshake.
2. Add message status events (`delivered`, `read`) and persistence fields.
3. Add presence service (`online`, `lastSeen`) with heartbeat.
4. Add conversation membership update event and room rejoin logic.
5. Add input sanitization and stricter URL validation for rich content.
6. Add observability (request IDs, socket metrics, structured logs, alerts).

---

## Quick Sequence Summary

### Send (online)

Frontend -> Socket `message` -> Backend validate -> DB save -> Room broadcast `message:new` -> UI update

### Send (recipient offline)

Frontend -> Socket `message` -> Backend validate -> DB save -> (recipient not connected) -> Later REST fetch on open

### Fetch older history

Frontend `GET /messages?limit=8&before=<messageId>` -> Backend participant check -> DB query ordered desc -> reverse -> response
