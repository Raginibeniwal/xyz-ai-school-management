// memoryService.js
// Simple per-session conversation memory backed by the mock JSON DB.
// In production this would be Redis/Postgres — interface is kept identical.

import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE_PATH = path.join(__dirname, '..', 'data', 'conversations.json');
const MAX_HISTORY_TURNS = 20; // sliding window to bound token usage

async function loadStore() {
  try {
    const raw = await readFile(FILE_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return { sessions: {}, escalations: [] };
  }
}

async function saveStore(store) {
  await writeFile(FILE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

export async function getConversationHistory(sessionId, userId) {
  const store = await loadStore();
  const key = `${userId}:${sessionId}`;
  return store.sessions?.[key] || [];
}

export async function appendToHistory(sessionId, userId, turns) {
  const store = await loadStore();
  const key = `${userId}:${sessionId}`;
  store.sessions = store.sessions || {};
  const existing = store.sessions[key] || [];
  const updated = [...existing, ...turns].slice(-MAX_HISTORY_TURNS);
  store.sessions[key] = updated;
  await saveStore(store);
  return updated;
}
