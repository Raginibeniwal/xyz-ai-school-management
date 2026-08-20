import { useEffect, useState } from "react";
import ChatInterface from "./components/ChatInterface";
import {
  mockLogin,
  getAttendance,
  updateAttendance,
  getGrades,
  updateGrade,
} from "./services/apiService";

const SESSION_ID = "staff-session-001";

const STAFF = {
  id: "staff-001",
  name: "Mr. Verma",
  subject: "Mathematics",
  classes: ["10-B", "9-A"],
};

const navigation = [
  { icon: "⌂", label: "Dashboard" },
  { icon: "◉", label: "Students" },
  { icon: "✓", label: "Attendance" },
  { icon: "▣", label: "Academics" },
  { icon: "◫", label: "Schedule" },
  { icon: "◌", label: "Notices" },
  { icon: "✦", label: "AI Assistant" },
];

const students = [
  {
    id: "stu-001",
    name: "Ragini Sharma",
    className: "10-B",
    roll: "10B-01",
  },
  {
    id: "stu-002",
    name: "Arjun Mehta",
    className: "9-A",
    roll: "9A-01",
  },
];

const schedules = [
  {
    day: "Monday",
    period: 1,
    className: "10-B",
    subject: "Mathematics",
  },
  {
    day: "Monday",
    period: 3,
    className: "9-A",
    subject: "Mathematics",
  },
  {
    day: "Wednesday",
    period: 2,
    className: "10-B",
    subject: "Mathematics",
  },
];

const notices = [
  {
    title: "Annual Day Practice",
    detail:
      "Practice schedule for participating students has been published.",
  },
  {
    title: "Mathematics Assessment",
    detail:
      "The next mathematics assessment is scheduled for Friday.",
  },
  {
    title: "Faculty Meeting",
    detail:
      "All teaching staff are requested to attend the upcoming faculty meeting.",
  },
];

function SectionHeader({ eyebrow, title, description }) {
  return (
    <div className="mb-6">
      <p className="text-sm font-medium text-emerald-600">
        {eyebrow}
      </p>

      <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
        {title}
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

function StatCard({ label, value, description, icon, tone = "blue" }) {
  const toneClasses = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-violet-50 text-violet-600",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-500">
          {label}
        </p>

        <span
          className={`grid h-9 w-9 place-items-center rounded-xl text-sm font-bold ${
            toneClasses[tone] || toneClasses.blue
          }`}
        >
          {icon}
        </span>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-2 text-xs font-medium text-slate-500">
        {description}
      </p>
    </article>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState(null);

  const [activeNav, setActiveNav] = useState("Dashboard");
  const [showAssistant, setShowAssistant] = useState(false);
  const [selectedAISubpart, setSelectedAISubpart] = useState(null);
  const [attendance, setAttendance] = useState({});
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceSaving, setAttendanceSaving] = useState(false);
  const [attendanceMessage, setAttendanceMessage] = useState("");

  const [selectedStudent, setSelectedStudent] = useState(null);

  const [grades, setGrades] = useState([]);
  const [gradesLoading, setGradesLoading] = useState(false);
  const [gradesSaving, setGradesSaving] = useState(false);

  const [gradeForm, setGradeForm] = useState({
    studentId: "stu-001",
    subject: "Mathematics",
    score: "",
    grade: "",
  });

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        setAuthError(null);

        const existingToken =
          localStorage.getItem("xyz_ai_token");

        if (!existingToken) {
          await mockLogin({
            userId: STAFF.id,
            role: "staff",
            name: STAFF.name,
          });
        }

        if (!mounted) return;

        setReady(true);
      } catch (error) {
        console.error(
          "[Staff Portal] Initialization failed:",
          error
        );

        if (mounted) {
          setAuthError(
            error?.message ||
              "Unable to sign in to the Staff Portal."
          );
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
      setAttendanceMessage("");

      const result = {};

      for (const student of students) {
        try {
          const data = await getAttendance(student.id);

          const records = data?.records || [];

          const latest =
            records.length > 0
              ? records[records.length - 1]
              : null;

          result[student.id] =
            latest?.status || "present";
        } catch {
          result[student.id] = "present";
        }
      }

      setAttendance(result);
    } finally {
      setAttendanceLoading(false);
    }
  }

  async function loadGrades(studentId = gradeForm.studentId) {
    try {
      setGradesLoading(true);

      const data = await getGrades(studentId);

      setGrades(data?.grades || []);
    } catch (error) {
      console.error(
        "[Staff Portal] Grades failed:",
        error
      );

      setGrades([]);
    } finally {
      setGradesLoading(false);
    }
  }

  function openAssistant() {
    setActiveNav("AI Assistant");
    setShowAssistant(true);
  }

  function goToDashboard() {
    setActiveNav("Dashboard");
    setShowAssistant(false);
  }

  function selectNavigation(label) {
    setActiveNav(label);

    if (label === "AI Assistant") {
      setShowAssistant(true);
    } else {
      setShowAssistant(false);
    }

    if (label === "Attendance") {
      loadAttendance();
    }

    if (label === "Academics") {
      loadGrades();
    }
  }

  function setStudentAttendance(studentId, nextStatus) {
    setAttendance((current) => ({
      ...current,
      [studentId]: nextStatus,
    }));

    setAttendanceMessage("");
  }

  async function saveAttendance() {
    try {
      setAttendanceSaving(true);
      setAttendanceMessage("");

      const today = new Date()
        .toISOString()
        .split("T")[0];

      for (const student of students) {
        const status =
          attendance[student.id] || "present";

        await updateAttendance({
          studentId: student.id,
          date: today,
          status,
          className: student.className,
        });
      }

      setAttendanceMessage(
        "Attendance updated successfully."
      );
    } catch (error) {
      console.error(
        "[Staff Portal] Attendance save failed:",
        error
      );

      setAttendanceMessage(
        error?.message ||
          "Unable to update attendance."
      );
    } finally {
      setAttendanceSaving(false);
    }
  }

  async function handleStudentSelect(student) {
    setSelectedStudent(student);

    setGradeForm((current) => ({
      ...current,
      studentId: student.id,
    }));

    await loadGrades(student.id);
  }

  async function handleGradeSubmit(event) {
    event.preventDefault();

    if (
      !gradeForm.studentId ||
      !gradeForm.subject ||
      gradeForm.score === "" ||
      !gradeForm.grade
    ) {
      return;
    }

    try {
      setGradesSaving(true);

      await updateGrade(gradeForm);

      await loadGrades(gradeForm.studentId);

      setGradeForm((current) => ({
        ...current,
        score: "",
        grade: "",
      }));
    } catch (error) {
      console.error(
        "[Staff Portal] Grade update failed:",
        error
      );

      alert(
        error?.message ||
          "Unable to update grade."
      );
    } finally {
      setGradesSaving(false);
    }
  }

  function renderDashboard() {
    return (
      <>
        <SectionHeader
          eyebrow="Faculty workspace"
          title={`Good morning, ${STAFF.name}`}
          description="Manage your classes, students, attendance, academics, schedules and school updates."
        />

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Today's Classes"
            value="3"
            description="2 classes completed"
            icon="◫"
            tone="blue"
          />

          <StatCard
            label="Assigned Students"
            value={students.length}
            description="Across 10-B and 9-A"
            icon="◉"
            tone="emerald"
          />

          <StatCard
            label="Attendance"
            value="Live"
            description="Manage today's attendance"
            icon="✓"
            tone="amber"
          />

          <StatCard
            label="Updates"
            value={notices.length}
            description="School updates available"
            icon="◌"
            tone="purple"
          />
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Today's classes
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Your current teaching schedule
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  selectNavigation("Schedule")
                }
                className="text-xs font-semibold text-emerald-600"
              >
                View schedule
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {schedules.map((item) => (
                <div
                  key={`${item.day}-${item.period}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100 p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {item.subject}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {item.className}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-semibold text-slate-700">
                      {item.day}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Period {item.period}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Quick actions
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Frequently used staff operations
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  selectNavigation("Attendance")
                }
                className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-emerald-200 hover:bg-emerald-50"
              >
                <p className="text-sm font-semibold">
                  Mark attendance
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Update today's attendance
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  selectNavigation("Academics")
                }
                className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-200 hover:bg-blue-50"
              >
                <p className="text-sm font-semibold">
                  Manage grades
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Add or update student grades
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  selectNavigation("Students")
                }
                className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-violet-200 hover:bg-violet-50"
              >
                <p className="text-sm font-semibold">
                  View students
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Browse assigned students
                </p>
              </button>

              <button
                type="button"
                onClick={openAssistant}
                className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-emerald-200 hover:bg-emerald-50"
              >
                <p className="text-sm font-semibold">
                  Ask XYZ AI
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Get teaching assistance
                </p>
              </button>
            </div>
          </article>
        </section>
      </>
    );
  }

  function renderStudents() {
    return (
      <>
        <SectionHeader
          eyebrow="Student management"
          title="My Students"
          description="View students assigned to your classes."
        />

        <div className="grid gap-5 md:grid-cols-2">
          {students.map((student) => (
            <article
              key={student.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                  {student.name
                    .split(" ")
                    .map((name) => name[0])
                    .join("")}
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    {student.name}
                  </h3>

                  <p className="text-sm text-slate-500">
                    Class {student.className}
                  </p>

                  <p className="text-xs text-slate-400">
                    Roll {student.roll}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleStudentSelect(student)
                  }
                  className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  View grades
                </button>

                <button
                  type="button"
                  onClick={() =>
                    selectNavigation("Attendance")
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Attendance
                </button>
              </div>
            </article>
          ))}
        </div>
      </>
    );
  }

  function renderAttendance() {
    return (
      <>
        <SectionHeader
          eyebrow="Attendance management"
          title="Today's Attendance"
          description="Mark and update attendance for your assigned students."
        />

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-bold text-slate-900">
                Assigned students
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Changes are saved to the official backend records.
              </p>
            </div>

            {attendanceMessage && (
              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  attendanceMessage.includes(
                    "successfully"
                  )
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {attendanceMessage}
              </span>
            )}
          </div>

          {attendanceLoading ? (
            <p className="py-10 text-center text-sm text-slate-400">
              Loading attendance...
            </p>
          ) : (
            <>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="pb-3 font-medium">
                        Student
                      </th>
                      <th className="pb-3 font-medium">
                        Class
                      </th>
                      <th className="pb-3 font-medium">
                        Roll
                      </th>
                      <th className="pb-3 font-medium">
                        Status
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {students.map((student) => {
                      const status =
                        attendance[student.id] ||
                        "present";

                      return (
                        <tr
                          key={student.id}
                          className="border-b border-slate-50 last:border-0"
                        >
                          <td className="py-4 font-semibold text-slate-700">
                            {student.name}
                          </td>

                          <td className="py-4 text-slate-500">
                            {student.className}
                          </td>

                          <td className="py-4 text-slate-500">
                            {student.roll}
                          </td>

                          <td className="py-4">
                            <select
                              value={status}
                              onChange={(event) =>
                                setStudentAttendance(
                                  student.id,
                                  event.target.value
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-500"
                            >
                              <option value="present">
                                Present
                              </option>

                              <option value="absent">
                                Absent
                              </option>

                              <option value="late">
                                Late
                              </option>

                              <option value="leave">
                                Leave
                              </option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  disabled={attendanceSaving}
                  onClick={saveAttendance}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {attendanceSaving
                    ? "Saving..."
                    : "Save attendance"}
                </button>
              </div>
            </>
          )}
        </article>
      </>
    );
  }

  function renderAcademics() {
    const selected =
      students.find(
        (student) =>
          student.id === gradeForm.studentId
      ) || students[0];

    return (
      <>
        <SectionHeader
          eyebrow="Academic management"
          title="Grades & Performance"
          description="Add and update academic grades for your students."
        />

        <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-bold text-slate-900">
              Select student
            </h3>

            <div className="mt-4 space-y-2">
              {students.map((student) => (
                <button
                  key={student.id}
                  type="button"
                  onClick={() =>
                    handleStudentSelect(student)
                  }
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    selected.id === student.id
                      ? "border-emerald-200 bg-emerald-50"
                      : "border-slate-100 hover:bg-slate-50"
                  }`}
                >
                  <p className="text-sm font-semibold">
                    {student.name}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {student.className} · {student.roll}
                  </p>
                </button>
              ))}
            </div>
          </article>

          <div className="space-y-6">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <h3 className="font-bold text-slate-900">
                  {selected.name}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {selected.className} · Academic record
                </p>
              </div>

              {gradesLoading ? (
                <p className="py-8 text-sm text-slate-400">
                  Loading grades...
                </p>
              ) : grades.length === 0 ? (
                <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No grades available yet.
                </p>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                        <th className="pb-3">
                          Subject
                        </th>
                        <th className="pb-3">
                          Score
                        </th>
                        <th className="pb-3">
                          Grade
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {grades.map((item) => (
                        <tr
                          key={item.subject}
                          className="border-b border-slate-50 last:border-0"
                        >
                          <td className="py-3 font-medium">
                            {item.subject}
                          </td>

                          <td className="py-3">
                            {item.score}
                          </td>

                          <td className="py-3">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                              {item.grade}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">
                Add / Update Grade
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Updating an existing subject replaces its current
                grade.
              </p>

              <form
                onSubmit={handleGradeSubmit}
                className="mt-5 grid gap-4 sm:grid-cols-2"
              >
                <label className="text-sm">
                  <span className="mb-1.5 block font-medium text-slate-700">
                    Subject
                  </span>

                  <input
                    value={gradeForm.subject}
                    onChange={(event) =>
                      setGradeForm((current) => ({
                        ...current,
                        subject: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-emerald-500"
                    placeholder="Mathematics"
                  />
                </label>

                <label className="text-sm">
                  <span className="mb-1.5 block font-medium text-slate-700">
                    Score
                  </span>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={gradeForm.score}
                    onChange={(event) =>
                      setGradeForm((current) => ({
                        ...current,
                        score: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-emerald-500"
                    placeholder="95"
                  />
                </label>

                <label className="text-sm">
                  <span className="mb-1.5 block font-medium text-slate-700">
                    Grade
                  </span>

                  <input
                    value={gradeForm.grade}
                    onChange={(event) =>
                      setGradeForm((current) => ({
                        ...current,
                        grade: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-emerald-500"
                    placeholder="A+"
                  />
                </label>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={gradesSaving}
                    className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {gradesSaving
                      ? "Saving..."
                      : "Save grade"}
                  </button>
                </div>
              </form>
            </article>
          </div>
        </div>
      </>
    );
  }

  function renderSchedule() {
    return (
      <>
        <SectionHeader
          eyebrow="Teaching schedule"
          title="My Schedule"
          description="View your assigned teaching periods."
        />

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="space-y-3">
            {schedules.map((item) => (
              <div
                key={`${item.day}-${item.period}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-slate-800">
                    {item.subject}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Class {item.className}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-sm font-semibold text-slate-700">
                    {item.day}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Period {item.period}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }

  function renderNotices() {
    return (
      <>
        <SectionHeader
          eyebrow="Communication"
          title="School Notices"
          description="Important school and faculty updates."
        />

        <div className="space-y-4">
          {notices.map((notice) => (
            <article
              key={notice.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="font-bold text-slate-900">
                {notice.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                {notice.detail}
              </p>
            </article>
          ))}
        </div>
      </>
    );
  }

 function renderAssistant() {
  const aiSubparts = [
    {
      id: "attendance",
      icon: "✓",
      title: "Attendance",
      description: "Review attendance and identify students needing attention.",
      prompt:
        "Help me with student attendance. Explain how I can review attendance and identify students who need attention.",
    },
    {
      id: "academics",
      icon: "▣",
      title: "Academics & Grades",
      description: "Review student grades and academic performance.",
      prompt:
        "Help me review student academic performance and grades.",
    },
    {
      id: "classes",
      icon: "◫",
      title: "Classes & Timetable",
      description: "Get help with classes, periods and scheduling.",
      prompt:
        "Help me organize my classes and teaching timetable.",
    },
    {
      id: "parents",
      icon: "✉",
      title: "Parent Communication",
      description: "Handle parent questions and requests professionally.",
      prompt:
        "Help me respond professionally to a parent regarding a student.",
    },
    {
      id: "teaching",
      icon: "✦",
      title: "Teaching Assistant",
      description: "Lesson planning, activities and teaching ideas.",
      prompt:
        "Help me prepare an effective mathematics lesson plan and classroom activity.",
    },
    {
      id: "student-support",
      icon: "♡",
      title: "Student Support",
      description: "Support students with academic or school concerns.",
      prompt:
        "Help me support a student who is struggling academically.",
    },
    {
      id: "school",
      icon: "ⓘ",
      title: "School Procedures",
      description: "School notices, policies and procedures.",
      prompt:
        "Help me understand or explain a school procedure to a student or parent.",
    },
  ];

 const selectedPart = selectedAISubpart;

  const selected =
    aiSubparts.find(
      (item) => item.id === selectedPart
    ) || null;

  return (
    <section className="space-y-6">

      {/* AI HEADER */}
      <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-6">
        <div className="flex items-center gap-4">

          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-600 text-2xl text-white shadow-sm">
            ✦
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              AI Support
            </p>

            <h3 className="mt-1 text-2xl font-bold text-slate-900">
              Faculty AI Assistant
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Your intelligent teaching workspace
            </p>
          </div>

        </div>

        <p className="mt-5 max-w-3xl text-sm leading-6 text-slate-600">
          Select an area below to get focused assistance
          with attendance, academics, teaching, students,
          parents and school procedures.
        </p>
      </div>


      {/* AI SUBPARTS */}
      <div>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-slate-900">
            Faculty AI Tools
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Choose what you want XYZ AI to help you with.
          </p>
        </div>


        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

          {aiSubparts.map((part) => {
            const active =
              selectedPart === part.id;

            return (
              <button
                key={part.id}
                type="button"
                onClick={() =>
              setSelectedAISubpart(part.id)
                }
                className={`rounded-2xl border p-5 text-left transition ${
                  active
                    ? "border-emerald-400 bg-emerald-50 shadow-sm"
                    : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40"
                }`}
              >

                <div className="flex items-start gap-4">

                  <div
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg ${
                      active
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {part.icon}
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {part.title}
                    </h4>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {part.description}
                    </p>
                  </div>

                </div>

              </button>
            );
          })}

        </div>
      </div>


      {/* SELECTED TOOL */}
      {selected && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3">

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-600">
              Current AI focus
            </p>

            <p className="mt-1 text-sm font-bold text-emerald-900">
              {selected.title}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSelectedAISubpart(null)}
            className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Clear
          </button>

        </div>
      )}


      {/* CHAT */}
      <div>

        <div className="mb-3">
          <h3 className="text-lg font-bold text-slate-900">
            Chat with XYZ
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {selected
              ? `Ask questions about ${selected.title}.`
              : "Ask anything related to your faculty work."}
          </p>
        </div>


        <ChatInterface
          sessionId={SESSION_ID}
          language="en-US"
          persona={
            selected
              ? `Faculty Assistant · ${selected.title}`
              : "Faculty Assistant"
          }
          initialPrompt={
            selected
              ? selected.prompt
              : ""
          }
        />

      </div>

    </section>
  );
}

  function renderContent() {
    if (showAssistant) {
      return renderAssistant();
    }

    switch (activeNav) {
      case "Students":
        return renderStudents();

      case "Attendance":
        return renderAttendance();

      case "Academics":
        return renderAcademics();

      case "Schedule":
        return renderSchedule();

      case "Notices":
        return renderNotices();

      case "Dashboard":
      default:
        return renderDashboard();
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
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-xl text-white shadow-sm">
            ✦
          </div>

          <p className="text-sm font-medium text-slate-700">
            Loading XYZ AI...
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Preparing your faculty workspace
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
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-lg font-bold text-white shadow-sm">
              ✦
            </div>

            <div>
              <h1 className="text-sm font-bold tracking-tight">
                XYZ School
              </h1>

              <p className="text-xs text-slate-400">
                Staff Portal
              </p>
            </div>
          </div>

          <nav className="mt-7 space-y-1">
            {navigation.map((item) => {
              const isActive =
                activeNav === item.label;

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() =>
                    selectNavigation(item.label)
                  }
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                    isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <span className="w-5 text-center text-base">
                    {item.icon}
                  </span>

                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-900">
              Faculty support
            </p>

            <p className="mt-1 text-xs leading-5 text-emerald-700">
              Ask XYZ AI for attendance support, classroom
              guidance, student questions, or school procedures.
            </p>

            <button
              type="button"
              onClick={openAssistant}
              className="mt-3 w-full rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Ask XYZ AI
            </button>
          </div>

          <div className="mt-4 flex items-center gap-3 border-t border-slate-100 px-2 pt-4">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
              MV
            </div>

            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-700">
                {STAFF.name}
              </p>

              <p className="text-xs text-slate-400">
                {STAFF.subject} · 10-B / 9-A
              </p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 p-5 lg:p-8">
          <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-emerald-600">
                Faculty workspace
              </p>

              <h2 className="mt-1 text-2xl font-bold tracking-tight">
                {activeNav === "Dashboard"
                  ? `Good morning, ${STAFF.name}`
                  : activeNav}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Mathematics · Classes 10-B and 9-A
              </p>
            </div>

            <div className="flex items-center gap-3">
              {activeNav !== "Dashboard" &&
                !showAssistant && (
                  <button
                    type="button"
                    onClick={goToDashboard}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Dashboard
                  </button>
                )}

              <button
                type="button"
                onClick={openAssistant}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                Ask XYZ AI
              </button>
            </div>
          </header>

          {renderContent()}
        </main>
      </div>
    </div>
  );
}