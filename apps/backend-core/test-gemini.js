import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const key = process.env.GEMINI_API_KEY;
console.log('Key loaded from .env:', key ? `${key.slice(0, 10)}...` : 'MISSING');

if (!key) {
  console.error('❌ GEMINI_API_KEY is empty in .env — stopping.');
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: key });

try {
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: [{ role: 'user', parts: [{ text: 'Say hello in one sentence.' }] }],
  });

  console.log('✅ SUCCESS');
  console.log(JSON.stringify(response, null, 2));
} catch (err) {
  console.error('❌ FAILED');
  console.error('Message:', err.message);
  console.error('Full error:', err);
}