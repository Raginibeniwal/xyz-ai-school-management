// auth.routes.js — MOCK login endpoint for local development/testing only.
// In production this delegates to a real IdP (SSO/OAuth).
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../middleware/errorHandler.js';
import { ROLES } from '../middleware/auth.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-insecure-secret-change-me';

router.post('/mock-login', (req, res, next) => {
  try {
    const { userId, role, scopeId, name } = req.body;

    if (!userId || !Object.values(ROLES).includes(role)) {
      throw new AppError('userId and a valid role are required.', 400, 'INVALID_LOGIN_PAYLOAD');
    }

    const token = jwt.sign({ sub: userId, role, scopeId: scopeId || null, name: name || 'User' }, JWT_SECRET, {
      expiresIn: '8h',
    });

    res.status(200).json({ token });
  } catch (err) {
    next(err);
  }
});

export default router;
