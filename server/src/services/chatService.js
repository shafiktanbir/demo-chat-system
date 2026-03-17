import { prisma } from '../db.js';

const DEFAULT_MESSAGE_LIMIT = 8;

export async function listUsers() {
  return prisma.user.findMany({
    orderBy: { displayName: 'asc' },
    select: { id: true, displayName: true, email: true },
  });
}

export async function listConversationsForUser(userId) {
  const participants = await prisma.conversationParticipant.findMany({
    where: { userId },
    include: {
      conversation: {
        include: {
          participants: {
            include: { user: { select: { id: true, displayName: true, email: true } } },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: {
              sender: { select: { id: true, displayName: true } },
            },
          },
        },
      },
    },
  });

  return participants.map((p) => {
    const conv = p.conversation;
    const other = conv.participants.find((x) => x.userId !== userId)?.user;
    const lastMessage = conv.messages[0] || null;
    return {
      id: conv.id,
      otherUser: other,
      lastMessage: lastMessage
        ? {
            id: lastMessage.id,
            content: lastMessage.content,
            type: lastMessage.type,
            createdAt: lastMessage.createdAt,
            sender: lastMessage.sender,
          }
        : null,
      updatedAt: lastMessage?.createdAt ?? conv.createdAt,
    };
  });
}

export async function getOrCreateConversation(userId, otherUserId) {
  if (userId === otherUserId) {
    throw new Error('Cannot create conversation with yourself');
  }
  const existing = await prisma.conversation.findFirst({
    where: {
      AND: [
        { participants: { some: { userId } } },
        { participants: { some: { userId: otherUserId } } },
      ],
    },
    include: {
      participants: {
        include: { user: { select: { id: true, displayName: true, email: true } } },
      },
    },
  });

  const participantUserIds = existing?.participants.map((p) => p.userId) ?? [];
  const hasBoth =
    participantUserIds.includes(userId) && participantUserIds.includes(otherUserId);
  if (existing && hasBoth && participantUserIds.length === 2) {
    return existing;
  }

  return prisma.conversation.create({
    data: {
      participants: {
        create: [{ userId }, { userId: otherUserId }],
      },
    },
    include: {
      participants: {
        include: { user: { select: { id: true, displayName: true, email: true } } },
      },
    },
  });
}

export async function getMessages(conversationId, userId, { limit = DEFAULT_MESSAGE_LIMIT, before } = {}) {
  const participant = await prisma.conversationParticipant.findFirst({
    where: { conversationId, userId },
  });
  if (!participant) {
    throw new Error('Not a participant');
  }

  const order = 'desc';
  const take = Math.min(Math.max(limit, 1), 50);

  const where = { conversationId };
  if (before) {
    const beforeMsg = await prisma.message.findFirst({
      where: { id: before, conversationId },
    });
    if (beforeMsg) {
      where.createdAt = { lt: beforeMsg.createdAt };
    }
  }

  const messages = await prisma.message.findMany({
    where,
    orderBy: { createdAt: order },
    take,
    include: {
      sender: { select: { id: true, displayName: true } },
      attachments: true,
    },
  });

  return messages.reverse();
}

export async function createMessage({
  conversationId,
  senderId,
  content,
  type = 'text',
  metadata = null,
  attachmentPath = null,
  attachmentUrl = null,
  attachmentKind = null,
}) {
  const participant = await prisma.conversationParticipant.findFirst({
    where: { conversationId, userId: senderId },
  });
  if (!participant) {
    throw new Error('Not a participant');
  }

  const message = await prisma.message.create({
    data: {
      conversationId,
      senderId,
      content: content ?? '',
      type,
      metadata: metadata ?? undefined,
      attachments:
        attachmentPath || attachmentUrl
          ? {
              create: {
                kind: attachmentKind || (attachmentUrl ? 'gif' : 'image'),
                filePath: attachmentPath ?? undefined,
                url: attachmentUrl ?? undefined,
              },
            }
          : undefined,
    },
    include: {
      sender: { select: { id: true, displayName: true } },
      attachments: true,
    },
  });

  return message;
}

export async function getConversationIdsForUser(userId) {
  const participants = await prisma.conversationParticipant.findMany({
    where: { userId },
    select: { conversationId: true },
  });
  return participants.map((p) => p.conversationId);
}
