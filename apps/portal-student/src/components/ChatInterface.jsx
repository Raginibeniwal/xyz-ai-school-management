// ChatInterface.jsx
// XYZ AI Student Portal
// AI chat with categories, subcategories, quick actions,
// voice input and spoken AI responses.

import { useState, useRef, useEffect, useCallback } from "react";
import { sendChatMessage } from "../services/apiService";

const SpeechRecognition =
  typeof window !== "undefined" &&
  (window.SpeechRecognition || window.webkitSpeechRecognition);

const MAIN_CATEGORIES = [
  {
    id: "attendance",
    icon: "📊",
    title: "My Attendance",
    description: "Check attendance and attendance history.",
    options: [
      {
        id: "current-attendance",
        title: "Current Attendance",
        icon: "📈",
        message: "What is my current attendance percentage?",
      },
      {
        id: "attendance-history",
        title: "Attendance History",
        icon: "📅",
        message: "Show me my attendance history.",
      },
      {
        id: "present-days",
        title: "Present Days",
        icon: "✅",
        message: "How many days have I been present?",
      },
      {
        id: "absent-days",
        title: "Absent Days",
        icon: "❌",
        message: "How many days have I been absent?",
      },
      {
        id: "attendance-help",
        title: "Attendance Guidance",
        icon: "💡",
        message:
          "Explain my attendance and tell me what I can do to improve it.",
      },
    ],
  },

  {
    id: "academics",
    icon: "📚",
    title: "Academics",
    description: "Grades, subjects and academic performance.",
    options: [
      {
        id: "my-grades",
        title: "My Grades",
        icon: "📊",
        message: "Show me all my grades.",
      },
      {
        id: "mathematics",
        title: "Mathematics",
        icon: "➗",
        message: "Show me my Mathematics grade and explain my performance.",
      },
      {
        id: "science",
        title: "Science",
        icon: "🔬",
        message: "Show me my Science grade and explain my performance.",
      },
      {
        id: "english",
        title: "English",
        icon: "📖",
        message: "Show me my English grade and explain my performance.",
      },
      {
        id: "performance",
        title: "Academic Performance",
        icon: "🎯",
        message:
          "Analyze my academic performance and tell me my strongest and weakest subjects.",
      },
    ],
  },

  {
    id: "assignments",
    icon: "📝",
    title: "Assignments",
    description: "Manage homework and assignments.",
    options: [
      {
        id: "all-assignments",
        title: "All Assignments",
        icon: "📋",
        message: "Show me all my assignments.",
      },
      {
        id: "pending",
        title: "Pending Assignments",
        icon: "⏳",
        message: "Show me my pending assignments.",
      },
      {
        id: "submitted",
        title: "Submitted Assignments",
        icon: "📤",
        message: "Show me the assignments I have submitted.",
      },
      {
        id: "completed",
        title: "Completed Assignments",
        icon: "✅",
        message: "Show me my completed assignments.",
      },
      {
        id: "homework-help",
        title: "Homework Help",
        icon: "🧠",
        message:
          "I need help with my homework. Ask me what subject or question I need help with.",
      },
    ],
  },

  {
    id: "timetable",
    icon: "🗓️",
    title: "Timetable",
    description: "View today's and weekly schedule.",
    options: [
      {
        id: "today",
        title: "Today's Schedule",
        icon: "📅",
        message: "What is my schedule for today?",
      },
      {
        id: "weekly",
        title: "Weekly Timetable",
        icon: "🗓️",
        message: "Show me my weekly timetable.",
      },
      {
        id: "upcoming",
        title: "Upcoming Classes",
        icon: "⏰",
        message: "What are my upcoming classes?",
      },
      {
        id: "next-class",
        title: "Next Class",
        icon: "➡️",
        message: "What is my next class?",
      },
    ],
  },

  {
    id: "notices",
    icon: "📢",
    title: "School Notices",
    description: "Important school announcements.",
    options: [
      {
        id: "important",
        title: "Important Notices",
        icon: "⚠️",
        message: "Show me the latest important school notices.",
      },
      {
        id: "academic-notices",
        title: "Academic Notices",
        icon: "📚",
        message: "Show me the latest academic notices.",
      },
      {
        id: "events",
        title: "Events",
        icon: "🎉",
        message: "What upcoming school events are there?",
      },
      {
        id: "all-notices",
        title: "All Notices",
        icon: "📢",
        message: "Show me the latest school notices.",
      },
    ],
  },

  {
    id: "study",
    icon: "🤖",
    title: "Study Help",
    description: "Learn concepts and prepare for exams.",
    options: [
      {
        id: "concept",
        title: "Explain a Concept",
        icon: "💡",
        message:
          "I want you to explain a concept. Ask me which subject and concept.",
      },
      {
        id: "exam",
        title: "Exam Preparation",
        icon: "🎯",
        message:
          "Help me create a study plan for my upcoming exams. Ask me about my subjects and exam dates.",
      },
      {
        id: "practice",
        title: "Practice Questions",
        icon: "✏️",
        message:
          "Give me practice questions for my current studies. Ask me which subject I want.",
      },
      {
        id: "study-plan",
        title: "Study Plan",
        icon: "📅",
        message:
          "Help me create a practical daily study plan based on my subjects.",
      },
    ],
  },

  {
    id: "voice",
    icon: "🎤",
    title: "Voice Assistant",
    description: "Talk naturally with your Study Buddy.",
    options: [
      {
        id: "start-voice",
        title: "Start Voice Chat",
        icon: "🎤",
        action: "voice",
      },
      {
        id: "spoken-answer",
        title: "Spoken Answers",
        icon: "🔊",
        message:
          "From now on, keep your answers short and conversational because I am using voice mode.",
      },
    ],
  },

  {
    id: "profile",
    icon: "👤",
    title: "My Profile",
    description: "Ask about your student information.",
    options: [
      {
        id: "student-info",
        title: "Student Information",
        icon: "👤",
        message: "Show me my student information.",
      },
      {
        id: "class-info",
        title: "My Class",
        icon: "🏫",
        message: "What class am I currently in?",
      },
    ],
  },
];

export default function ChatInterface({
  sessionId,
  language = "en-US",
  persona = "Study Buddy",
  studentId = "stu-001",
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState(null);

  const scrollRef = useRef(null);
  const recognitionRef = useRef(null);

  // ---------------------------------------------------------
  // AUTO SCROLL
  // ---------------------------------------------------------

  useEffect(() => {
    scrollRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isLoading]);

  // ---------------------------------------------------------
  // TEXT TO SPEECH
  // ---------------------------------------------------------

  const speakResponse = useCallback(
    (text) => {
      if (
        typeof window === "undefined" ||
        !window.speechSynthesis ||
        !text
      ) {
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);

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

      window.speechSynthesis.speak(utterance);
    },
    [language]
  );

  // ---------------------------------------------------------
  // SPEECH RECOGNITION
  // ---------------------------------------------------------

  useEffect(() => {
    if (!SpeechRecognition) {
      return undefined;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = language;

    recognition.onresult = (event) => {
      const transcript =
        event.results?.[0]?.[0]?.transcript || "";

      setInput((previous) =>
        previous
          ? `${previous} ${transcript}`
          : transcript
      );
    };

    recognition.onerror = (event) => {
      console.error(
        "[ChatInterface] Speech recognition error:",
        event.error
      );

      setError(
        "Voice input failed. Please try again."
      );

      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      try {
        recognition.stop();
      } catch {
        // Ignore cleanup errors.
      }
    };
  }, [language]);

  // ---------------------------------------------------------
  // VOICE INPUT
  // ---------------------------------------------------------

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) {
      setError(
        "Voice input is not supported in this browser."
      );
      return;
    }

    try {
      if (isListening) {
        recognitionRef.current.stop();
        setIsListening(false);
        return;
      }

      setError(null);

      recognitionRef.current.start();

      setIsListening(true);
    } catch (err) {
      console.error(
        "[ChatInterface] Microphone error:",
        err
      );

      setError(
        "Could not access the microphone."
      );

      setIsListening(false);
    }
  }, [isListening]);

  // ---------------------------------------------------------
  // SEND MESSAGE
  // ---------------------------------------------------------

  const sendMessage = useCallback(
    async (messageText) => {
      const trimmed = messageText?.trim();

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
      setIsLoading(true);
      setError(null);

      try {
        /*
         * Include the student ID for the demo student.
         *
         * Later this should come from the authenticated
         * user/JWT instead of being supplied by the frontend.
         */
        const enrichedMessage =
          `${trimmed}\n\n[Authenticated student ID: ${studentId}]`;

        const result = await sendChatMessage({
          message: enrichedMessage,
          sessionId,
          language,
        });

        const reply =
          result?.reply ||
          "I received your request, but I couldn't generate an answer.";

        setMessages((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            role: "model",
            text: reply,
          },
        ]);

        // Automatically speak AI response.
        speakResponse(reply);
      } catch (err) {
        console.error(
          "[ChatInterface] Send failed:",
          err
        );

        const errorMessage =
          err?.message ||
          "Something went wrong. Please try again.";

        setError(errorMessage);

        setMessages((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            role: "model",
            text:
              "I couldn't process that right now. Please try again in a moment.",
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
      studentId,
      speakResponse,
    ]
  );

  // ---------------------------------------------------------
  // SEND TYPED MESSAGE
  // ---------------------------------------------------------

  const handleSend = useCallback(() => {
    sendMessage(input);
  }, [input, sendMessage]);

  // ---------------------------------------------------------
  // ENTER KEY
  // ---------------------------------------------------------

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();

      handleSend();
    }
  };

  // ---------------------------------------------------------
  // CATEGORY CLICK
  // ---------------------------------------------------------

  const openCategory = (category) => {
    setSelectedCategory(category);
    setError(null);
  };

  // ---------------------------------------------------------
  // QUICK ACTION
  // ---------------------------------------------------------

  const handleQuickAction = (option) => {
    if (option.action === "voice") {
      toggleListening();
      return;
    }

    if (!option.message) {
      return;
    }

    sendMessage(option.message);
  };

  // ---------------------------------------------------------
  // BACK TO CATEGORIES
  // ---------------------------------------------------------

  const goBackToCategories = () => {
    setSelectedCategory(null);
    setError(null);
  };

  // ---------------------------------------------------------
  // STOP SPEAKING
  // ---------------------------------------------------------

  const stopSpeaking = () => {
    if (
      typeof window !== "undefined" &&
      window.speechSynthesis
    ) {
      window.speechSynthesis.cancel();
    }

    setIsSpeaking(false);
  };

  // ---------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------

  return (
    <div className="grid h-full min-h-0 grid-rows-[auto_1fr_auto] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

      {/* =====================================================
          HEADER
      ====================================================== */}

      <header className="flex items-center justify-between border-b border-slate-100 px-5 py-3">

        <div className="flex items-center gap-3">

          <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-xl">
            🤖
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {persona}
            </h2>

            <div className="flex items-center gap-2 text-xs text-slate-400">

              <span className="h-2 w-2 rounded-full bg-emerald-500" />

              Online

            </div>
          </div>

        </div>

        {isSpeaking && (
          <button
            type="button"
            onClick={stopSpeaking}
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
          >
            🔊 Stop speaking
          </button>
        )}

      </header>

      {/* =====================================================
          MESSAGE AREA
      ====================================================== */}

      <div className="min-h-0 overflow-y-auto px-5 py-5">

        {/* ---------------------------------------------------
            WELCOME / CATEGORY MENU
        ---------------------------------------------------- */}

        {messages.length === 0 && !selectedCategory && (
          <div className="space-y-5">

            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Hi! I'm your Study Buddy 👋
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                What would you like help with?
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">

              {MAIN_CATEGORIES.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  onClick={() =>
                    openCategory(category)
                  }
                />
              ))}

            </div>

          </div>
        )}

        {/* ---------------------------------------------------
            CATEGORY SUBMENU
        ---------------------------------------------------- */}

        {messages.length === 0 &&
          selectedCategory && (
            <div className="space-y-5">

              <button
                type="button"
                onClick={goBackToCategories}
                className="text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                ← Back to categories
              </button>

              <div className="flex items-center gap-3">

                <div className="grid h-12 w-12 place-items-center rounded-xl bg-blue-50 text-2xl">
                  {selectedCategory.icon}
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {selectedCategory.title}
                  </h3>

                  <p className="text-sm text-slate-500">
                    {selectedCategory.description}
                  </p>
                </div>

              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">

                {selectedCategory.options.map(
                  (option) => (
                    <QuickActionCard
                      key={option.id}
                      option={option}
                      onClick={() =>
                        handleQuickAction(option)
                      }
                    />
                  )
                )}

              </div>

            </div>
          )}

        {/* ---------------------------------------------------
            CHAT MESSAGES
        ---------------------------------------------------- */}

        {messages.length > 0 && (
          <div className="space-y-4">

            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                role={message.role}
                text={message.text}
                isError={message.isError}
              />
            ))}

            {isLoading && <TypingIndicator />}

            <div ref={scrollRef} />

          </div>
        )}

      </div>

      {/* =====================================================
          COMPOSER
      ====================================================== */}

      <footer className="border-t border-slate-100 p-3">

        {error && (
          <div className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
            {error}
          </div>
        )}

        <div className="flex items-end gap-2">

          <textarea
            value={input}
            onChange={(event) =>
              setInput(event.target.value)
            }
            onKeyDown={handleKeyDown}
            placeholder="Ask your Study Buddy..."
            rows={1}
            disabled={isLoading}
            className="min-h-[44px] flex-1 resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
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
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border text-lg transition ${
              isListening
                ? "animate-pulse border-red-300 bg-red-50 text-red-600"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {isListening ? "⏹️" : "🎤"}
          </button>

          {/* SEND */}

          <button
            type="button"
            onClick={handleSend}
            disabled={
              isLoading ||
              !input.trim()
            }
            className="h-11 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? "..." : "Send"}
          </button>

        </div>

        <div className="mt-2 text-center text-[11px] text-slate-400">

          {isListening
            ? "🎤 Listening... speak your question"
            : isSpeaking
            ? "🔊 Study Buddy is speaking..."
            : "Choose a topic above or type your question"}

        </div>

      </footer>

    </div>
  );
}

/* ============================================================
   CATEGORY CARD
============================================================ */

function CategoryCard({ category, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-sm"
    >
      <div className="flex items-start gap-3">

        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-50 text-xl transition group-hover:bg-blue-100">
          {category.icon}
        </div>

        <div className="min-w-0 flex-1">

          <div className="flex items-center justify-between">

            <h4 className="text-sm font-semibold text-slate-900">
              {category.title}
            </h4>

            <span className="text-slate-400 transition group-hover:translate-x-1">
              →
            </span>

          </div>

          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            {category.description}
          </p>

          <p className="mt-2 text-[11px] font-medium text-blue-600">
            {category.options.length} options
          </p>

        </div>

      </div>
    </button>
  );
}

/* ============================================================
   QUICK ACTION CARD
============================================================ */

function QuickActionCard({ option, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-sm"
    >
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-50 text-lg transition group-hover:bg-blue-100">
        {option.icon}
      </div>

      <div className="min-w-0 flex-1">

        <div className="flex items-center justify-between">

          <span className="text-sm font-medium text-slate-800">
            {option.title}
          </span>

          <span className="text-slate-400 transition group-hover:translate-x-1">
            →
          </span>

        </div>

        <p className="mt-1 text-xs text-slate-400">
          Ask Study Buddy
        </p>

      </div>

    </button>
  );
}

/* ============================================================
   MESSAGE BUBBLE
============================================================ */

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
        className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "rounded-br-sm bg-blue-600 text-white"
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

/* ============================================================
   TYPING INDICATOR
============================================================ */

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