import { useEffect, useState } from "react";
import ChatInterface from "./components/ChatInterface";
import { mockLogin } from "./services/apiService";

const SESSION_ID = "parent-session-001";

const navigation = [
  { icon: "▦", label: "Overview" },
  { icon: "◔", label: "Child Attendance" },
  { icon: "₹", label: "Fees & Payments" },
  { icon: "▤", label: "Documents" },
  { icon: "◉", label: "Contact Teacher" },
  { icon: "✦", label: "AI Assistant" }
];

const summaryCards = [
  {
    label: "Rahul's Attendance",
    value: "91.2%",
    description: "Good attendance standing",
    icon: "◔",
    tone: "green"
  },
  {
    label: "Fee Services",
    value: "Available",
    description: "Payment, receipts, and support",
    icon: "₹",
    tone: "blue"
  },
  {
    label: "School Notices",
    value: "2",
    description: "Unread school updates",
    icon: "◌",
    tone: "amber"
  },
  {
    label: "Teacher Contact",
    value: "Ready",
    description: "Prepare a message for review",
    icon: "✉",
    tone: "purple"
  }
];

const recentUpdates = [
  {
    title: "Attendance updated",
    detail: "Rahul's current attendance is 91.2%.",
    type: "success"
  },
  {
    title: "Fee assistance",
    detail: "Use the payment section to check receipts or report a fee issue.",
    type: "info"
  },
  {
    title: "School circular",
    detail: "Annual day practice schedule has been published.",
    type: "warning"
  }
];

const attendanceRows = [
  { date: "16 Aug 2026", status: "Present", subject: "Regular school day" },
  { date: "15 Aug 2026", status: "Present", subject: "Regular school day" },
  { date: "14 Aug 2026", status: "Absent", subject: "Absence recorded" },
  { date: "13 Aug 2026", status: "Present", subject: "Regular school day" }
];

export default function App() {
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [activeNav, setActiveNav] = useState("Overview");
  const [showAssistant, setShowAssistant] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("xyz_ai_token")) {
      setReady(true);
      return;
    }

    mockLogin({
      userId: "par-001",
      role: "parent",
      scopeId: "stu-001",
      name: "Mrs. Sharma"
    })
      .then(() => setReady(true))
      .catch((err) => setAuthError(err.message));
  }, []);

  function openAssistant() {
    setActiveNav("AI Assistant");
    setShowAssistant(true);
  }

  function goToDashboard() {
    setActiveNav("Overview");
    setShowAssistant(false);
  }

  function selectNavigation(label) {
    setActiveNav(label);

    if (label === "AI Assistant") {
      setShowAssistant(true);
      return;
    }

    setShowAssistant(false);
  }

  if (authError) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-red-700">Sign-in failed</p>
          <p className="mt-2 text-sm text-slate-600">{authError}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-xl text-white shadow-sm">
            ✦
          </div>

          <p className="text-sm font-medium text-slate-700">
            Loading XYZ AI…
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Preparing your parent workspace
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="grid min-h-screen grid-cols-[250px_minmax(0,1fr)]">
        <aside className="flex min-h-screen flex-col border-r border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3 px-2 py-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-700 text-lg font-bold text-white shadow-sm">
              ✦
            </div>

            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-900">
                XYZ School
              </h1>
              <p className="text-xs text-slate-400">Parent Portal</p>
            </div>
          </div>

          <nav className="mt-7 space-y-1">
            {navigation.map((item) => {
              const isActive = activeNav === item.label;

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => selectNavigation(item.label)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                    isActive
                      ? "bg-violet-50 text-violet-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <span className="w-5 text-center text-base">{item.icon}</span>
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto rounded-2xl border border-violet-100 bg-violet-50 p-4">
            <p className="text-sm font-semibold text-violet-900">
              Need school support?
            </p>

            <p className="mt-1 text-xs leading-5 text-violet-700">
              Ask XYZ AI about attendance, fees, documents, admissions, or
              contacting the class teacher.
            </p>

            <button
              type="button"
              onClick={openAssistant}
              className="mt-3 w-full rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-700"
            >
              Ask XYZ AI
            </button>
          </div>

          <div className="mt-4 flex items-center gap-3 border-t border-slate-100 px-2 pt-4">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
              MS
            </div>

            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-700">
                Mrs. Sharma
              </p>
              <p className="text-xs text-slate-400">Parent of Rahul</p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 p-5 lg:p-8">
          <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-violet-600">
                Parent workspace
              </p>

              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Good morning, Mrs. Sharma
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Stay informed about Rahul’s attendance, school services, and
                important updates.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => selectNavigation("Child Attendance")}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
              >
                View attendance
              </button>

              <button
                type="button"
                onClick={openAssistant}
                className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
              >
                Ask XYZ AI
              </button>
            </div>
          </header>

          {!showAssistant && (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {summaryCards.map((card) => (
                  <article
                    key={card.label}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between">
                      <p className="text-sm font-medium text-slate-500">
                        {card.label}
                      </p>

                      <span
                        className={`grid h-9 w-9 place-items-center rounded-xl text-sm font-bold ${
                          card.tone === "green"
                            ? "bg-emerald-50 text-emerald-600"
                            : card.tone === "amber"
                              ? "bg-amber-50 text-amber-600"
                              : card.tone === "purple"
                                ? "bg-violet-50 text-violet-600"
                                : "bg-blue-50 text-blue-600"
                        }`}
                      >
                        {card.icon}
                      </span>
                    </div>

                    <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                      {card.value}
                    </p>

                    <p
                      className={`mt-2 text-xs font-medium ${
                        card.tone === "green"
                          ? "text-emerald-600"
                          : card.tone === "amber"
                            ? "text-amber-600"
                            : card.tone === "purple"
                              ? "text-violet-600"
                              : "text-blue-600"
                      }`}
                    >
                      {card.description}
                    </p>
                  </article>
                ))}
              </section>

              <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.8fr)]">
                <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Rahul’s attendance
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        Current attendance: 91.2%
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={openAssistant}
                      className="text-sm font-semibold text-violet-600 hover:text-violet-700"
                    >
                      Ask AI about attendance
                    </button>
                  </div>

                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: "91.2%" }}
                    />
                  </div>

                  <div className="mt-2 flex justify-between text-xs text-slate-500">
                    <span>0%</span>
                    <span className="font-semibold text-emerald-600">
                      91.2% attendance
                    </span>
                    <span>100%</span>
                  </div>

                  <div className="mt-6 overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                          <th className="pb-3 font-medium">Date</th>
                          <th className="pb-3 font-medium">Status</th>
                          <th className="pb-3 font-medium">Details</th>
                        </tr>
                      </thead>

                      <tbody>
                        {attendanceRows.map((row) => (
                          <tr
                            key={row.date}
                            className="border-b border-slate-50 last:border-0"
                          >
                            <td className="py-3 font-medium text-slate-700">
                              {row.date}
                            </td>

                            <td className="py-3">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  row.status === "Present"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-red-700"
                                }`}
                              >
                                {row.status}
                              </span>
                            </td>

                            <td className="py-3 text-slate-500">
                              {row.subject}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>

                <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Recent updates
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Helpful school information for you
                    </p>
                  </div>

                  <div className="mt-5 space-y-4">
                    {recentUpdates.map((update) => (
                      <div
                        key={update.title}
                        className="flex gap-3 rounded-xl border border-slate-100 p-3"
                      >
                        <span
                          className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                            update.type === "success"
                              ? "bg-emerald-500"
                              : update.type === "warning"
                                ? "bg-amber-500"
                                : "bg-blue-500"
                          }`}
                        />

                        <div>
                          <p className="text-sm font-semibold text-slate-700">
                            {update.title}
                          </p>

                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            {update.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 grid gap-2">
                    <button
                      type="button"
                      onClick={openAssistant}
                      className="rounded-xl bg-violet-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
                    >
                      Contact class teacher
                    </button>

                    <button
                      type="button"
                      onClick={openAssistant}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Get fee assistance
                    </button>
                  </div>
                </article>
              </section>

              <section className="mt-6 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50 to-purple-50 p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-violet-900">
                      Need help with a school service?
                    </p>

                    <p className="mt-1 text-sm text-violet-700">
                      Ask about fees, documents, admissions, attendance, or
                      prepare a message for the class teacher.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={openAssistant}
                    className="shrink-0 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
                  >
                    Open XYZ AI
                  </button>
                </div>
              </section>
            </>
          )}

          {showAssistant && (
            <section className="h-[calc(100vh-152px)] min-h-[600px]">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Parent AI Assistant
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Ask about Rahul’s attendance, fees, documents, admissions,
                    or teacher contact.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={goToDashboard}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Back to dashboard
                </button>
              </div>

              <div className="h-[calc(100%-68px)] rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <ChatInterface
                  sessionId={SESSION_ID}
                  language="en-US"
                  persona="Family Liaison"
                />
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}