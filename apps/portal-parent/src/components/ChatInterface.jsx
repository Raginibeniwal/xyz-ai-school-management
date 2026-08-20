// ChatInterface.jsx
// Reusable chat UI: message bubbles, loading state, STT mic input.
// Designed for a desktop grid layout (drop into a grid cell as-is).

import { useState, useRef, useEffect, useCallback } from 'react';
import { sendChatMessage } from '../services/apiService';

const SpeechRecognition =
  typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

export default function ChatInterface({ sessionId, language = 'en-US', persona = 'Assistant' }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState(null);

  const scrollRef = useRef(null);
  const recognitionRef = useRef(null);

  // Auto-scroll to newest message
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Set up Web Speech API recognition once on mount
  useEffect(() => {
    if (!SpeechRecognition) return undefined;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = language;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };

    recognition.onerror = (event) => {
      console.error('[ChatInterface] Speech recognition error:', event.error);
      setError('Voice input failed. Please try typing instead.');
      setIsListening(false);
    };

    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
    };
  }, [language]);

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) {
      setError('Voice input is not supported in this browser.');
      return;
    }
    try {
      if (isListening) {
        recognitionRef.current.stop();
        setIsListening(false);
      } else {
        setError(null);
        recognitionRef.current.start();
        setIsListening(true);
      }
    } catch (err) {
      console.error('[ChatInterface] Failed to toggle mic:', err);
      setError('Could not access microphone.');
      setIsListening(false);
    }
  }, [isListening]);

  const handleSend = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMessage = { id: crypto.randomUUID(), role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const { reply } = await sendChatMessage({ message: trimmed, sessionId, language });
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: 'model', text: reply }]);
    } catch (err) {
      console.error('[ChatInterface] Send failed:', err);
      setError(err.message || 'Something went wrong. Please try again.');
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'model',
          text: "I couldn't process that. Please try again in a moment.",
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, sessionId, language]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="grid grid-rows-[auto_1fr_auto] h-full min-h-0 rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <header className="flex items-center gap-2 border-b border-slate-100 px-5 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-slate-800">{persona}</h2>
      </header>

      {/* Message stream */}
      <div className="min-h-0 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-sm text-slate-400">Ask me anything — I'm here to help.</p>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg.id} role={msg.role} text={msg.text} isError={msg.isError} />
        ))}

        {isLoading && <TypingIndicator />}
        <div ref={scrollRef} />
      </div>

      {/* Composer */}
      <footer className="border-t border-slate-100 p-3">
        {error && <p className="mb-2 text-xs text-red-500">{error}</p>}
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            rows={1}
            disabled={isLoading}
            className="flex-1 resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400 disabled:opacity-60"
          />

          <button
            type="button"
            onClick={toggleListening}
            aria-pressed={isListening}
            aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
            className={`grid h-9 w-9 place-items-center rounded-lg border text-sm transition-colors ${
              isListening
                ? 'border-red-300 bg-red-50 text-red-600 animate-pulse'
                : 'border-slate-200 text-slate-500 hover:bg-slate-50'
            }`}
          >
            🎤
          </button>

          <button
            type="button"
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="h-9 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition-opacity disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </footer>
    </div>
  );
}

function MessageBubble({ role, text, isError }) {
  const isUser = role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm leading-relaxed ${
          isUser
            ? 'bg-slate-900 text-white rounded-br-sm'
            : isError
            ? 'bg-red-50 text-red-700 rounded-bl-sm'
            : 'bg-slate-100 text-slate-800 rounded-bl-sm'
        }`}
      >
        {text}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}
