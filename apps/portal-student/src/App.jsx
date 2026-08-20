import { useEffect, useMemo, useState } from "react";
import ChatInterface from "./components/ChatInterface";
import {
  getAttendance,
  mockLogin,
  getGrades,
} from "./services/apiService";

const SESSION_ID = "student-session-001";

const STUDENT = {
  id: "stu-001",
  name: "Ragini Sharma",
  className: "10-B",
  parent: "Mrs. Sharma",
};

const navigation = [
  { label: "Overview", icon: "⌂" },
  { label: "My Attendance", icon: "◉" },
  { label: "Assignments", icon: "▣" },
  { label: "Timetable", icon: "◫" },
  { label: "School Notices", icon: "◌" },
  { label: "AI Study Buddy", icon: "✦" },
];

const assignments = [
  {
    subject: "Mathematics",
    title: "Practice worksheet: Linear equations",
    due: "Due Friday",
    status: "In progress",
  },
  {
    subject: "Science",
    title: "Prepare notes: Human digestive system",
    due: "Due Saturday",
    status: "Not started",
  },
  {
    subject: "English",
    title: "Read Chapter 6 and write a summary",
    due: "Due Monday",
    status: "Not started",
  },
];

const timetable = [
  {
    time: "09:00 AM",
    subject: "English",
    teacher: "Ms. Nair",
  },
  {
    time: "10:00 AM",
    subject: "Science",
    teacher: "Mr. Khan",
  },
  {
    time: "10:30 AM",
    subject: "Mathematics",
    teacher: "Mr. Verma",
  },
  {
    time: "12:00 PM",
    subject: "Social Studies",
    teacher: "Ms. Das",
  },
];

const notices = [
  {
    title: "Annual day practice",
    detail:
      "Practice schedule for participating students has been published.",
  },
  {
    title: "Mathematics assessment",
    detail:
      "The next class assessment is scheduled for Friday.",
  },
  {
    title: "Library update",
    detail:
      "New books have been added to the student library collection.",
  },
];

export default function App() {
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState(null);

  const [activeNav, setActiveNav] = useState("Overview");

  const [attendance, setAttendance] = useState(null);
  const [attendanceLoading, setAttendanceLoading] =
    useState(true);
  const [attendanceError, setAttendanceError] =
    useState(null);

    const [grades, setGrades] = useState([]);
const [gradesLoading, setGradesLoading] = useState(true);
const [gradesError, setGradesError] = useState(null);

useEffect(() => {
  let mounted = true;

  async function initialize() {
    try {
      setAuthError(null);

      console.log("[Student Portal] Starting authentication...");

      const existingToken = localStorage.getItem("xyz_ai_token");

      if (!existingToken) {
        console.log("[Student Portal] No token found. Logging in...");

        await mockLogin({
          userId: STUDENT.id,
          role: "student",
          name: STUDENT.name,
        });

        console.log("[Student Portal] Login successful.");
      } else {
        console.log("[Student Portal] Existing token found.");
      }

      if (!mounted) return;

      setReady(true);

      console.log("[Student Portal] Loading attendance...");

      await loadAttendance();
      await loadGrades();

      console.log("[Student Portal] Initialization complete.");
    } catch (error) {
      console.error(
        "[Student Portal] Initialization failed:",
        error
      );

      if (mounted) {
        setAuthError(
          error?.message ||
            "Unable to sign in to the Student Portal."
        );

        setReady(false);
      }
    }
  }

  initialize();

  return () => {
    mounted = false;
  };
}, []);

  async function loadAttendance() {
    try {
      setAttendanceLoading(true);
      setAttendanceError(null);

      const data = await getAttendance(STUDENT.id);

      setAttendance(data);
    } catch (error) {
      console.error(
        "[Student Portal] Attendance failed:",
        error
      );

      setAttendanceError(
        error?.message ||
          "Unable to load attendance."
      );
    } finally {
      setAttendanceLoading(false);
    }
  }

  async function loadGrades() {
  try {
    setGradesLoading(true);
    setGradesError(null);

    const data = await getGrades(STUDENT.id);

    setGrades(data?.grades || []);
  } catch (error) {
    console.error(
      "[Student Portal] Grades failed:",
      error
    );

    setGradesError(
      error?.message ||
        "Unable to load grades."
    );
  } finally {
    setGradesLoading(false);
  }
}

  const attendanceStats = useMemo(() => {
    const records = attendance?.records || [];

    const present = records.filter(
      (r) => r.status === "present"
    ).length;

    const absent = records.filter(
      (r) => r.status === "absent"
    ).length;

    const late = records.filter(
      (r) => r.status === "late"
    ).length;

    const leave = records.filter(
      (r) => r.status === "leave"
    ).length;

    const total = records.length;
const percentage =
  attendance?.percentage ??
  (total > 0
    ? Math.round((present / total) * 100)
    : 0);
    return {
      records,
      present,
      absent,
      late,
      leave,
      total,
      percentage,
    };
  }, [attendance]);

  function selectNavigation(label) {
    setActiveNav(label);
  }

  function openAssistant() {
    setActiveNav("AI Study Buddy");
  }

  function renderContent() {
    switch (activeNav) {
      case "My Attendance":
        return <AttendancePage />;

      case "Assignments":
        return <AssignmentsPage />;

      case "Timetable":
        return <TimetablePage />;

      case "School Notices":
        return <NoticesPage />;

      case "AI Study Buddy":
        return (
          <AssistantPage
            onBack={() =>
              setActiveNav("Overview")
            }
          />
        );

      default:
        return (
          <Dashboard
            attendanceStats={attendanceStats}
            attendanceLoading={attendanceLoading}
            attendanceError={attendanceError}
            assignments={assignments}
            grades={grades}
gradesLoading={gradesLoading}
gradesError={gradesError}
            timetable={timetable}
            notices={notices}
            onAttendance={() =>
              setActiveNav("My Attendance")
            }
            onAssistant={openAssistant}
          />
        );
    }
  }

  if (authError) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-red-700">
            Sign-in failed
          </p>

          <p className="mt-2 text-sm text-slate-600">
            {authError}
          </p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-blue-600 text-xl text-white">
            ✦
          </div>

          <p className="text-sm font-medium text-slate-700">
            Loading XYZ School...
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Preparing your student workspace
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
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-lg font-bold text-white">
              ✦
            </div>

            <div>
              <h1 className="text-sm font-bold">
                XYZ School
              </h1>

              <p className="text-xs text-slate-400">
                Student Portal
              </p>
            </div>
          </div>

          <nav className="mt-7 space-y-1">
            {navigation.map((item) => {
              const active =
                activeNav === item.label;

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() =>
                    selectNavigation(item.label)
                  }
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                    active
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className="w-5 text-center">
                    {item.icon}
                  </span>

                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-900">
              Need help?
            </p>

            <p className="mt-1 text-xs leading-5 text-blue-700">
              Ask the AI Study Buddy about your
              studies, timetable or school information.
            </p>

            <button
              type="button"
              onClick={openAssistant}
              className="mt-3 w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Open AI Assistant
            </button>
          </div>

          <div className="mt-4 flex items-center gap-3 border-t border-slate-100 px-2 pt-4">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
              RS
            </div>

            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">
                {STUDENT.name}
              </p>

              <p className="text-xs text-slate-400">
                {STUDENT.className} · Student
              </p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 p-5 lg:p-8">
          <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-blue-600">
                Student workspace
              </p>

              <h2 className="mt-1 text-2xl font-bold">
                Good morning, {STUDENT.name.split(" ")[0]}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Class {STUDENT.className} · Keep track
                of your school activities.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  selectNavigation("My Attendance")
                }
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50"
              >
                My attendance
              </button>

              <button
                type="button"
                onClick={openAssistant}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
              >
                Ask AI
              </button>
            </div>
          </header>

          {renderContent()}
        </main>
      </div>
    </div>
  );
}

/* =========================================================
   DASHBOARD
========================================================= */

function Dashboard({
  attendanceStats,
  attendanceLoading,
  attendanceError,
  assignments,
  timetable,
  notices,
  onAttendance,
  onAssistant,
}) {
  return (
    <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="My Attendance"
          value={
            attendanceLoading
              ? "..."
              : `${attendanceStats.percentage}%`
          }
          description={
            attendanceError
              ? "Unable to load"
              : "From live attendance records"
          }
        />

        <SummaryCard
          label="Assignments Due"
          value={assignments.length}
          description="Current assignments"
        />

        <SummaryCard
          label="Classes Today"
          value={timetable.length}
          description="Scheduled classes"
        />

        <SummaryCard
          label="School Notices"
          value={notices.length}
          description="Recent updates"
        />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold">
                My Attendance
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Live data from the school system
              </p>
            </div>

            <button
              type="button"
              onClick={onAttendance}
              className="text-sm font-semibold text-blue-600"
            >
              View details
            </button>
          </div>

          {attendanceLoading ? (
            <p className="mt-6 text-sm text-slate-400">
              Loading attendance...
            </p>
          ) : attendanceError ? (
            <p className="mt-6 text-sm text-red-500">
              {attendanceError}
            </p>
          ) : (
            <>
              <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{
                    width: `${attendanceStats.percentage}%`,
                  }}
                />
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                <AttendanceStat
                  label="Present"
                  value={attendanceStats.present}
                />

                <AttendanceStat
                  label="Absent"
                  value={attendanceStats.absent}
                />

                <AttendanceStat
                  label="Late"
                  value={attendanceStats.late}
                />

                <AttendanceStat
                  label="Leave"
                  value={attendanceStats.leave}
                />
              </div>
            </>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold">
            Upcoming Assignments
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Your current academic work
          </p>

          <div className="mt-5 space-y-3">
            {assignments.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-100 p-4"
              >
                <p className="text-xs font-semibold uppercase text-blue-600">
                  {item.subject}
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {item.title}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {item.due} · {item.status}
                </p>
              </div>
            ))}
          </div>
        </section>
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-2">
        <SimpleList
          title="Today's Timetable"
          items={timetable.map(
            (item) =>
              `${item.time} · ${item.subject} · ${item.teacher}`
          )}
        />

        <SimpleList
          title="School Notices"
          items={notices.map(
            (item) => `${item.title} — ${item.detail}`
          )}
        />
      </section>

      <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-5">
        <p className="font-semibold text-blue-900">
          Need help?
        </p>

        <p className="mt-1 text-sm text-blue-700">
          Ask the AI Study Buddy about your academics
          or school information.
        </p>

        <button
          type="button"
          onClick={onAssistant}
          className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Open AI Assistant
        </button>
      </div>
    </>
  );
}

/* =========================================================
   ATTENDANCE
========================================================= */

function AttendancePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const result = await getAttendance(STUDENT.id);
        setData(result);
      } catch (err) {
        setError(
          err?.message ||
            "Unable to load attendance."
        );
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const records = data?.records || [];

  const present = records.filter(
    (r) => r.status === "present"
  ).length;

  const absent = records.filter(
    (r) => r.status === "absent"
  ).length;

  const late = records.filter(
    (r) => r.status === "late"
  ).length;

  const leave = records.filter(
    (r) => r.status === "leave"
  ).length;

  const percentage =
    records.length > 0
      ? Math.round(
          (present / records.length) * 100
        )
      : 0;

  return (
    <section>
      <PageTitle
        title="My Attendance"
        description="Your attendance records from the school system."
      />

      {loading && (
        <Card>
          <p className="text-sm text-slate-500">
            Loading attendance...
          </p>
        </Card>
      )}

      {error && (
        <Card>
          <p className="text-sm text-red-600">
            {error}
          </p>
        </Card>
      )}

      {!loading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              label="Attendance"
              value={`${percentage}%`}
              description="Based on records"
            />

            <SummaryCard
              label="Present"
              value={present}
              description="Days present"
            />

            <SummaryCard
              label="Absent"
              value={absent}
              description="Days absent"
            />

            <SummaryCard
              label="Late / Leave"
              value={late + leave}
              description={`${late} late · ${leave} leave`}
            />
          </div>

          <Card>
            <h3 className="font-bold">
              Attendance History
            </h3>

            <div className="mt-5 overflow-hidden rounded-xl border border-slate-100">
              {records.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">
                  No attendance records available.
                </p>
              ) : (
                records.map((record) => (
                  <div
                    key={record.id}
                    className="flex items-center justify-between border-b border-slate-100 px-4 py-4 last:border-b-0"
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        {record.date}
                      </p>

                      <p className="text-xs text-slate-500">
                        Class {record.class || STUDENT.className}
                      </p>
                    </div>

                    <StatusBadge
                      status={record.status}
                    />
                  </div>
                ))
              )}
            </div>
          </Card>
        </>
      )}
    </section>
  );
}

/* =========================================================
   OTHER SECTIONS
========================================================= */

function AssignmentsPage() {
  return (
    <section>
      <PageTitle
        title="Assignments"
        description="Your current academic assignments."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {assignments.map((item) => (
          <Card key={item.title}>
            <p className="text-xs font-semibold uppercase text-blue-600">
              {item.subject}
            </p>

            <h3 className="mt-2 font-bold">
              {item.title}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {item.due}
            </p>

            <span className="mt-4 inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {item.status}
            </span>
          </Card>
        ))}
      </div>
    </section>
  );
}

function TimetablePage() {
  return (
    <section>
      <PageTitle
        title="Timetable"
        description={`Class ${STUDENT.className} schedule.`}
      />

      <div className="space-y-3">
        {timetable.map((item) => (
          <Card key={`${item.time}-${item.subject}`}>
            <div className="flex items-center gap-5">
              <p className="w-24 text-sm font-bold text-blue-600">
                {item.time}
              </p>

              <div>
                <p className="font-semibold">
                  {item.subject}
                </p>

                <p className="text-sm text-slate-500">
                  {item.teacher}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

function NoticesPage() {
  return (
    <section>
      <PageTitle
        title="School Notices"
        description="Recent school updates."
      />

      <div className="space-y-4">
        {notices.map((notice) => (
          <Card key={notice.title}>
            <h3 className="font-bold">
              {notice.title}
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {notice.detail}
            </p>
          </Card>
        ))}
      </div>
    </section>
  );
}

function AssistantPage({ onBack }) {
  return (
    <section className="h-[calc(100vh-152px)] min-h-[600px]">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold">
            AI Study Buddy
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Ask questions about your studies and
            school information.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Back
        </button>
      </div>

      <div className="h-[calc(100%-68px)] rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <ChatInterface
          sessionId={SESSION_ID}
          language="en-US"
          persona="Study Buddy"
          studentId="stu-001"
        />
      </div>
    </section>
  );
}

/* =========================================================
   REUSABLE UI
========================================================= */

function SummaryCard({
  label,
  value,
  description,
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">
        {label}
      </p>

      <p className="mt-4 text-3xl font-bold tracking-tight">
        {value}
      </p>

      <p className="mt-2 text-xs font-medium text-blue-600">
        {description}
      </p>
    </article>
  );
}

function AttendanceStat({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-lg font-bold">
        {value}
      </p>

      <p className="text-xs text-slate-500">
        {label}
      </p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    present:
      "bg-emerald-50 text-emerald-700",
    absent:
      "bg-red-50 text-red-700",
    late:
      "bg-amber-50 text-amber-700",
    leave:
      "bg-blue-50 text-blue-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] ||
        "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

function PageTitle({ title, description }) {
  return (
    <div className="mb-6">
      <p className="text-sm font-medium text-blue-600">
        Student Portal
      </p>

      <h2 className="mt-1 text-2xl font-bold">
        {title}
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

function Card({ children }) {
  return (
    <article className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {children}
    </article>
  );
}

function SimpleList({ title, items }) {
  return (
    <Card>
      <h3 className="font-bold">{title}</h3>

      <div className="mt-4 space-y-3">
        {items.map((item, index) => (
          <div
            key={`${item}-${index}`}
            className="rounded-xl border border-slate-100 p-3 text-sm text-slate-600"
          >
            {item}
          </div>
        ))}
      </div>
    </Card>
  );
}