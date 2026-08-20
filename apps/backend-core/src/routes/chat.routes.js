// chat.routes.js
import { Router } from 'express';
import { processChatTurn } from '../services/aiService.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const { message, sessionId, language } = req.body;

    if (!sessionId || typeof sessionId !== 'string') {
      throw new AppError('sessionId is required.', 400, 'MISSING_SESSION');
    }

    const result = await processChatTurn({
      user: req.user, // set by authenticateToken — never trust body for identity
      message,
      sessionId,
      language,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
