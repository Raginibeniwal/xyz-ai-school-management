import {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";

import { sendChatMessage } from "../services/apiService";

const SpeechRecognition =
  typeof window !== "undefined"
    ? window.SpeechRecognition ||
      window.webkitSpeechRecognition
    : null;

const SpeechSynthesis =
  typeof window !== "undefined"
    ? window.speechSynthesis
    : null;

export default function ChatInterface({
  sessionId,
  language = "en-US",
  persona = "Administration Copilot",
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  const [isLoading, setIsLoading] =
    useState(false);

  const [isListening, setIsListening] =
    useState(false);

  const [isSpeaking, setIsSpeaking] =
    useState(false);

  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);
  const recognitionActiveRef = useRef(false);

  const bottomRef = useRef(null);

  /* =========================================================
     AUTO SCROLL
  ========================================================= */

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isLoading]);

  /* =========================================================
     TEXT TO SPEECH
  ========================================================= */

  const speak = useCallback(
    (text) => {
      if (!SpeechSynthesis || !text) {
        return;
      }

      try {
        SpeechSynthesis.cancel();

        const utterance =
          new SpeechSynthesisUtterance(text);

        utterance.lang = language;
        utterance.rate = 1;
        utterance.pitch = 1;
        utterance.volume = 1;

        utterance.onstart = () => {
          setIsSpeaking(true);
        };

        utterance.onend = () => {
          setIsSpeaking(false);
        };

        utterance.onerror = () => {
          setIsSpeaking(false);
        };

        SpeechSynthesis.speak(utterance);
      } catch (error) {
        console.error(
          "[Management AI] Speech synthesis failed:",
          error
        );

        setIsSpeaking(false);
      }
    },
    [language]
  );

  /* =========================================================
     SPEECH RECOGNITION
  ========================================================= */

  useEffect(() => {
    if (!SpeechRecognition) {
      console.warn(
        "[Management AI] Speech recognition unavailable."
      );

      return undefined;
    }

    const recognition =
      new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = language;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log(
        "[Management AI] Microphone started."
      );

      recognitionActiveRef.current = true;
      setIsListening(true);
      setError(null);
    };

    recognition.onresult = (event) => {
      const transcript =
        Array.from(event.results)
          .map(
            (result) =>
              result?.[0]?.transcript || ""
          )
          .join(" ")
          .trim();

      console.log(
        "[Management AI] Transcript:",
        transcript
      );

      if (!transcript) {
        setError(
          "I couldn't hear anything. Please try again."
        );
        return;
      }

      setInput(transcript);
    };

    recognition.onerror = (event) => {
      console.error(
        "[Management AI] Speech recognition error:",
        event.error
      );

      recognitionActiveRef.current = false;
      setIsListening(false);

      if (event.error === "not-allowed") {
        setError(
          "Microphone permission was denied. Allow microphone access in the browser."
        );
      } else if (event.error === "no-speech") {
        setError(
          "No speech detected. Please speak again."
        );
      } else if (event.error === "audio-capture") {
        setError(
          "No microphone was detected."
        );
      } else if (event.error === "network") {
        setError(
          "Browser speech recognition needs a network connection."
        );
      } else {
        setError(
          "Voice input failed. Please try again."
        );
      }
    };

    recognition.onend = () => {
      recognitionActiveRef.current = false;
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognitionActiveRef.current = false;

      try {
        recognition.stop();
      } catch {
        // Ignore cleanup errors.
      }
    };
  }, [language]);

  /* =========================================================
     START / STOP MICROPHONE
  ========================================================= */

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) {
      setError(
        "Voice recognition is not supported in this browser. Use Google Chrome."
      );
      return;
    }

    if (recognitionActiveRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors.
      }

      return;
    }

    setError(null);

    try {
      recognitionRef.current.lang = language;
      recognitionRef.current.start();
    } catch (error) {
      console.error(
        "[Management AI] Could not start microphone:",
        error
      );

      setIsListening(false);
      recognitionActiveRef.current = false;

      setError(
        "Could not start the microphone. Please try again."
      );
    }
  }, [language]);

  /* =========================================================
     SEND MESSAGE
  ========================================================= */

  const handleSend = useCallback(
    async (messageOverride = null) => {
      const trimmed = (
        messageOverride ?? input
      ).trim();

      if (!trimmed || isLoading) {
        return;
      }

      const userMessage = {
        id: crypto.randomUUID(),
        role: "user",
        text: trimmed,
      };

      setMessages((previous) => [
        ...previous,
        userMessage,
      ]);

      setInput("");
      setError(null);
      setIsLoading(true);

      try {
        const result =
          await sendChatMessage({
            message: trimmed,
            sessionId,
            language,
          });

        const reply =
          result?.reply ||
          result?.message ||
          "I could not generate a response.";

        setMessages((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            role: "model",
            text: reply,
          },
        ]);

        // Read AI response aloud.
        speak(reply);
      } catch (error) {
        console.error(
          "[Management AI] Chat failed:",
          error
        );

        const message =
          error?.message ||
          "The AI assistant is temporarily unavailable.";

        setError(message);

        setMessages((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            role: "model",
            text:
              "I couldn't process that request right now.",
            isError: true,
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [
      input,
      isLoading,
      sessionId,
      language,
      speak,
    ]
  );

  /* =========================================================
     ENTER KEY
  ========================================================= */

  function handleKeyDown(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      handleSend();
    }
  }

  /* =========================================================
     STOP AI SPEECH
  ========================================================= */

  function stopSpeaking() {
    if (SpeechSynthesis) {
      SpeechSynthesis.cancel();
    }

    setIsSpeaking(false);
  }

  /* =========================================================
     UI
  ========================================================= */

  return (
    <div className="grid h-full min-h-0 grid-rows-[auto_1fr_auto] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

      {/* HEADER */}

      <header className="flex items-center justify-between border-b border-slate-100 px-5 py-3">

        <div className="flex items-center gap-3">

          <span
            className={`h-2.5 w-2.5 rounded-full ${
              isListening
                ? "animate-pulse bg-red-500"
                : isSpeaking
                ? "animate-pulse bg-blue-500"
                : "bg-emerald-500"
            }`}
          />

          <div>
            <h2 className="text-sm font-semibold text-slate-800">
              {persona}
            </h2>

            <p className="text-[11px] text-slate-400">
              {isListening
                ? "Listening..."
                : isSpeaking
                ? "Speaking..."
                : "Ready"}
            </p>
          </div>
        </div>

        {isSpeaking && (
          <button
            type="button"
            onClick={stopSpeaking}
            className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            Stop voice
          </button>
        )}

      </header>

      {/* MESSAGES */}

      <div className="min-h-0 space-y-3 overflow-y-auto px-5 py-4">

        {messages.length === 0 && (
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">

            <p className="text-sm font-semibold text-emerald-900">
              Administration Copilot
            </p>

            <p className="mt-1 text-xs leading-5 text-emerald-700">
              Ask about attendance, student
              performance, school analytics, or
              administrative operations.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">

              {[
                "Give me a school attendance overview.",
                "Show me students with low attendance.",
                "Give me an academic performance overview.",
              ].map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={isLoading}
                  onClick={() =>
                    handleSend(question)
                  }
                  className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                >
                  {question}
                </button>
              ))}

            </div>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            role={message.role}
            text={message.text}
            isError={message.isError}
            onSpeak={
              message.role === "model"
                ? () => speak(message.text)
                : undefined
            }
          />
        ))}

        {isLoading && (
          <TypingIndicator />
        )}

        <div ref={bottomRef} />
      </div>

      {/* ERROR */}

      {error && (
        <div className="border-t border-red-100 bg-red-50 px-5 py-2">
          <p className="text-xs text-red-600">
            {error}
          </p>
        </div>
      )}

      {/* COMPOSER */}

      <footer className="border-t border-slate-100 p-3">

        <div className="flex items-end gap-2">

          <textarea
            value={input}
            onChange={(event) =>
              setInput(event.target.value)
            }
            onKeyDown={handleKeyDown}
            placeholder={
              isListening
                ? "Listening..."
                : "Type or speak your message..."
            }
            rows={2}
            disabled={isLoading}
            className="flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 disabled:opacity-60"
          />

          {/* MICROPHONE */}

          <button
            type="button"
            onClick={toggleListening}
            disabled={isLoading}
            aria-label={
              isListening
                ? "Stop microphone"
                : "Start microphone"
            }
            aria-pressed={isListening}
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border text-lg transition ${
              isListening
                ? "border-red-300 bg-red-50 text-red-600"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            🎤
          </button>

          {/* SEND */}

          <button
            type="button"
            onClick={() => handleSend()}
            disabled={
              isLoading ||
              !input.trim()
            }
            className="h-10 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading
              ? "..."
              : "Send"}
          </button>

        </div>

        <p className="mt-2 text-[11px] text-slate-400">
          🎤 Speak → AI processes → 🔊 AI responds aloud
        </p>

      </footer>
    </div>
  );
}

/* =========================================================
   MESSAGE BUBBLE
========================================================= */

function MessageBubble({
  role,
  text,
  isError,
  onSpeak,
}) {
  const isUser = role === "user";

  return (
    <div
      className={`flex ${
        isUser
          ? "justify-end"
          : "justify-start"
      }`}
    >
      <div className="flex max-w-[80%] items-end gap-2">

        {!isUser && (
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
            AI
          </div>
        )}

        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            isUser
              ? "rounded-br-sm bg-slate-900 text-white"
              : isError
              ? "rounded-bl-sm bg-red-50 text-red-700"
              : "rounded-bl-sm bg-slate-100 text-slate-800"
          }`}
        >
          {text}

          {!isUser && !isError && onSpeak && (
            <button
              type="button"
              onClick={onSpeak}
              className="mt-2 block text-[11px] font-semibold text-emerald-700 hover:underline"
            >
              🔊 Read aloud
            </button>
          )}
        </div>

      </div>
    </div>
  );
}

/* =========================================================
   TYPING
========================================================= */

function TypingIndicator() {
  return (
    <div className="flex justify-start">

      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-3">

        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
            style={{
              animationDelay:
                `${index * 0.15}s`,
            }}
          />
        ))}

      </div>

    </div>
  );
}
