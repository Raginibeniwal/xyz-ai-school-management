// voice.routes.js
// Voice modality endpoint. STT is performed client-side via the Web Speech
// API (see ChatInterface.jsx) and the resulting transcript is sent here
// through the SAME authorized pipeline as text chat — no separate,
// weaker code path for voice input. This route additionally returns
// TTS-ready metadata (e.g. a suggested voice/lang) for client playback.

import { Router } from 'express';
import { processChatTurn } from '../services/aiService.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// Maps supported languages to a BCP-47 tag for client-side speechSynthesis.
const TTS_VOICE_MAP = {
  English: 'en-US',
  Hindi: 'hi-IN',
  Marathi: 'mr-IN',
  Bengali: 'bn-IN',
  Tamil: 'ta-IN',
  Telugu: 'te-IN',
  Gujarati: 'gu-IN',
  Kannada: 'kn-IN',
  Malayalam: 'ml-IN',
  Punjabi: 'pa-IN',
  Urdu: 'ur-IN',
  Odia: 'or-IN',
};

router.post('/', async (req, res, next) => {
  try {
    const { transcript, sessionId, language } = req.body;

    if (!sessionId || typeof sessionId !== 'string') {
      throw new AppError('sessionId is required.', 400, 'MISSING_SESSION');
    }
    if (!transcript || typeof transcript !== 'string') {
      throw new AppError('transcript is required.', 400, 'MISSING_TRANSCRIPT');
    }

    const result = await processChatTurn({
      user: req.user,
      message: transcript,
      sessionId,
      language,
    });

    res.status(200).json({
      ...result,
      ttsLang: TTS_VOICE_MAP[language] || 'en-US',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
