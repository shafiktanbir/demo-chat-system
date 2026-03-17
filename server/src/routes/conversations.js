import { Router } from 'express';
import {
  listConversationsForUser,
  getOrCreateConversation,
} from '../services/chatService.js';

const router = Router();

function getUserId(req) {
  const id = req.headers['x-user-id'] || req.query.userId;
  if (!id) {
    throw new Error('x-user-id header or userId query required');
  }
  return id;
}

router.get('/', async (req, res) => {
  try {
    const userId = getUserId(req);
    const list = await listConversationsForUser(userId);
    res.json(list);
  } catch (err) {
    if (err.message.includes('x-user-id')) {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { otherUserId } = req.body;
    if (!otherUserId) {
      return res.status(400).json({ error: 'otherUserId required' });
    }
    const conversation = await getOrCreateConversation(userId, otherUserId);
    res.status(201).json(conversation);
  } catch (err) {
    if (err.message.includes('x-user-id')) {
      return res.status(400).json({ error: err.message });
    }
    if (err.message.includes('yourself')) {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: err.message });
  }
});

export default router;
