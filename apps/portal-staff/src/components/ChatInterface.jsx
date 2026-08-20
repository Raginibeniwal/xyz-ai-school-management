// ChatInterface.jsx
// Staff AI chat with text + voice input.
// Voice is preserved using the browser Web Speech API.

import {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";

import {
  sendChatMessage,
  mockLogin,
} from "../services/apiService";

const SpeechRecognition =
  typeof window !== "undefined"
    ? window.SpeechRecognition ||
      window.webkitSpeechRecognition
    : null;

export default function ChatInterface({
  sessionId,
  language = "en-US",
  persona = "Faculty Assistant",
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Voice state
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState(null);

  // General API error
  const [error, setError] = useState(null);

  const scrollRef = useRef(null);
  const recognitionRef = useRef(null);

  // --------------------------------------------------
  // AUTO SCROLL
  // --------------------------------------------------

  useEffect(() => {
    scrollRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isLoading]);

  // --------------------------------------------------
  // VOICE RECOGNITION SETUP
  // --------------------------------------------------

  useEffect(() => {
    if (!SpeechRecognition) {
      setVoiceError(
        "Voice input is not supported in this browser. Please use Google Chrome."
      );

      return undefined;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = language;

    recognition.onstart = () => {
      console.log("[Voice] Listening started");

      setIsListening(true);
      setVoiceError(null);
      setError(null);
    };

    recognition.onresult = (event) => {
      const transcript =
        event.results?.[0]?.[0]?.transcript || "";

      console.log(
        "[Voice] Transcript:",
        transcript
      );

      if (transcript.trim()) {
        setInput((previous) =>
          previous
            ? `${previous} ${transcript}`
            : transcript
        );
      }
    };

    recognition.onerror = (event) => {
      console.error(
        "[Voice] Recognition error:",
        event.error
      );

      setIsListening(false);

      switch (event.error) {
        case "not-allowed":
        case "permission-denied":
          setVoiceError(
            "Microphone permission was denied. Allow microphone access for this site."
          );
          break;

        case "no-speech":
          setVoiceError(
            "I didn't hear anything. Please try speaking again."
          );
          break;

        case "audio-capture":
          setVoiceError(
            "No microphone was detected. Check your microphone."
          );
          break;

        case "network":
          setVoiceError(
            "Voice recognition could not connect to the browser speech service. Check your internet connection and try again."
          );
          break;

        case "aborted":
          // User stopped the microphone.
          setVoiceError(null);
          break;

        default:
          setVoiceError(
            `Voice input failed: ${event.error}`
          );
      }
    };

    recognition.onend = () => {
      console.log("[Voice] Listening ended");
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      try {
        recognition.abort();
      } catch {
        // Ignore cleanup errors.
      }

      recognitionRef.current = null;
    };
  }, [language]);

  // --------------------------------------------------
  // VOICE BUTTON
  // --------------------------------------------------

  const toggleListening = useCallback(() => {
    if (!SpeechRecognition) {
      setVoiceError(
        "Voice input is not supported in this browser. Please use Google Chrome."
      );

      return;
    }

    const recognition = recognitionRef.current;

    if (!recognition) {
      setVoiceError(
        "Voice recognition is not initialized."
      );

      return;
    }

    // Stop listening
    if (isListening) {
      try {
        recognition.stop();
      } catch (err) {
        console.error(
          "[Voice] Stop failed:",
          err
        );
      }

      setIsListening(false);

      return;
    }

    // Start listening
    try {
      setVoiceError(null);
      setError(null);

      recognition.start();
    } catch (err) {
      console.error(
        "[Voice] Start failed:",
        err
      );

      setIsListening(false);

      setVoiceError(
        "Could not start voice input. Please try again."
      );
    }
  }, [isListening]);

  // --------------------------------------------------
  // SEND MESSAGE
  // --------------------------------------------------

  const handleSend = useCallback(async () => {
    const trimmed = input.trim();

    if (!trimmed || isLoading) {
      return;
    }

    // Stop voice if it is still listening
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore.
      }

      setIsListening(false);
    }

    setError(null);
    setVoiceError(null);

    // Add user message immediately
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
    setIsLoading(true);

    try {
      let result;

      try {
        result = await sendChatMessage({
          message: trimmed,
          sessionId,
          language,
        });
      } catch (firstError) {
        /*
         * JWT may have expired.
         * Refresh the staff login once and retry.
         */

        if (
          firstError?.status === 401 ||
          firstError?.code === "TOKEN_EXPIRED" ||
          firstError?.code === "INVALID_TOKEN"
        ) {
          console.log(
            "[Staff AI] Refreshing staff session..."
          );

          await mockLogin({
            userId: "staff-001",
            role: "staff",
            name: "Mr. Verma",
          });

          result = await sendChatMessage({
            message: trimmed,
            sessionId,
            language,
          });
        } else {
          throw firstError;
        }
      }

      const reply =
        result?.reply ??
        result?.message ??
        result?.response ??
        result?.text;

      if (!reply) {
        throw new Error(
          "The AI returned an empty response."
        );
      }

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "model",
          text: reply,
        },
      ]);
    } catch (err) {
      console.error(
        "[Staff AI] Send failed:",
        err
      );

      const errorMessage =
        err?.message ||
        "Unable to connect to XYZ AI.";

      setError(errorMessage);

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "model",
          text:
            "I couldn't process that request. " +
            errorMessage,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [
    input,
    isLoading,
    isListening,
    sessionId,
    language,
  ]);

  // --------------------------------------------------
  // ENTER KEY
  // --------------------------------------------------

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();

      handleSend();
    }
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="grid h-[520px] min-h-0 grid-rows-[auto_1fr_auto] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

      {/* HEADER */}

      <header className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">

        <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-lg text-emerald-700">
          ✦
        </div>

        <div>
          <h2 className="text-sm font-semibold text-slate-800">
            {persona}
          </h2>

          <p className="text-xs text-slate-400">
            XYZ AI Faculty Assistant
          </p>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />

          <span className="text-xs text-emerald-600">
            Online
          </span>
        </div>

      </header>


      {/* MESSAGES */}

      <div className="min-h-0 overflow-y-auto px-5 py-4">

        {messages.length === 0 && (
          <div className="flex h-full items-center justify-center">

            <div className="max-w-md text-center">

              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-2xl text-emerald-600">
                ✦
              </div>

              <h3 className="mt-4 text-base font-bold text-slate-800">
                How can I help you?
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Ask me about attendance,
                grades, students, teaching,
                classes, parents, or school
                procedures.
              </p>

            </div>

          </div>
        )}

        <div className="space-y-3">

          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              role={message.role}
              text={message.text}
              isError={message.isError}
            />
          ))}

          {isLoading && (
            <TypingIndicator />
          )}

          <div ref={scrollRef} />

        </div>

      </div>


      {/* ERRORS */}

      {(error || voiceError) && (
        <div className="border-t border-slate-100 px-5 py-2">

          {error && (
            <p className="text-xs text-red-600">
              AI: {error}
            </p>
          )}

          {voiceError && (
            <p className="text-xs text-amber-600">
              Voice: {voiceError}
            </p>
          )}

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
            placeholder="Type or speak your message..."
            rows={2}
            disabled={isLoading}
            className="flex-1 resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 disabled:opacity-60"
          />


          {/* MICROPHONE */}

          <button
            type="button"
            onClick={toggleListening}
            disabled={isLoading}
            aria-pressed={isListening}
            aria-label={
              isListening
                ? "Stop voice input"
                : "Start voice input"
            }
            title={
              isListening
                ? "Stop listening"
                : "Speak to XYZ AI"
            }
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border text-lg transition ${
              isListening
                ? "animate-pulse border-red-300 bg-red-50 text-red-600"
                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            } disabled:opacity-40`}
          >
            🎤
          </button>


          {/* SEND */}

          <button
            type="button"
            onClick={handleSend}
            disabled={
              isLoading ||
              !input.trim()
            }
            className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading
              ? "..."
              : "Send"}
          </button>

        </div>

        <p className="mt-2 text-[11px] text-slate-400">
          Enter to send · Shift + Enter for a new line · 🎤 Voice input supported
        </p>

      </footer>

    </div>
  );
}


// --------------------------------------------------
// MESSAGE BUBBLE
// --------------------------------------------------

function MessageBubble({
  role,
  text,
  isError,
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
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm leading-relaxed ${
          isUser
            ? "rounded-br-sm bg-emerald-600 text-white"
            : isError
            ? "rounded-bl-sm bg-red-50 text-red-700"
            : "rounded-bl-sm bg-slate-100 text-slate-800"
        }`}
      >
        {text}
      </div>
    </div>
  );
}


// --------------------------------------------------
// TYPING INDICATOR
// --------------------------------------------------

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