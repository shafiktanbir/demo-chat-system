import { Router } from 'express';
import { listUsers } from '../services/chatService.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const users = await listUsers();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
