import { Router } from 'express';
import { getMessages } from '../services/chatService.js';

const router = Router();

function getUserId(req) {
  const id = req.headers['x-user-id'] || req.query.userId;
  if (!id) {
    throw new Error('x-user-id header or userId query required');
  }
  return id;
}

router.get('/:conversationId/messages', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { conversationId } = req.params;
    const limit = parseInt(req.query.limit, 10) || 8;
    const before = req.query.before || undefined;
    const messages = await getMessages(conversationId, userId, { limit, before });
    res.json(messages);
  } catch (err) {
    if (err.message.includes('x-user-id')) {
      return res.status(400).json({ error: err.message });
    }
    if (err.message.includes('Not a participant')) {
      return res.status(403).json({ error: err.message });
    }
    res.status(500).json({ error: err.message });
  }
});

export default router;
