import { getConversationIdsForUser, createMessage } from './services/chatService.js';

const ROOM_PREFIX = 'conversation:';

export function attachSocketHandlers(io) {
  io.on('connection', async (socket) => {
    const userId = socket.handshake.auth?.userId || socket.handshake.query?.userId;
    if (!userId) {
      socket.emit('error', { message: 'userId required in auth or query' });
      socket.disconnect(true);
      return;
    }

    socket.userId = userId;

    try {
      const conversationIds = await getConversationIdsForUser(userId);
      for (const cid of conversationIds) {
        socket.join(ROOM_PREFIX + cid);
      }
    } catch (err) {
      socket.emit('error', { message: err.message });
    }

    socket.on('message', async (payload, ack) => {
      const { conversationId, content, type, metadata, attachmentPath, attachmentUrl, attachmentKind } =
        payload || {};
      if (!conversationId) {
        ack?.({ error: 'conversationId required' });
        return;
      }
      try {
        const message = await createMessage({
          conversationId,
          senderId: userId,
          content: content ?? '',
          type: type || 'text',
          metadata: metadata ?? null,
          attachmentPath: attachmentPath ?? null,
          attachmentUrl: attachmentUrl ?? null,
          attachmentKind: attachmentKind ?? null,
        });
        const room = ROOM_PREFIX + conversationId;
        io.to(room).emit('message:new', message);
        ack?.({ ok: true, message });
      } catch (err) {
        ack?.({ error: err.message });
        socket.emit('error', { message: err.message });
      }
    });

    socket.on('typing', (payload) => {
      const { conversationId } = payload || {};
      if (conversationId) {
        socket.to(ROOM_PREFIX + conversationId).emit('typing', {
          userId,
          conversationId,
        });
      }
    });
  });
}
