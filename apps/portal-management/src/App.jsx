import { useEffect, useState } from "react";
import ChatInterface from "./components/ChatInterface";
import {
  mockLogin,
  getStudents,
  addStudent,
  updateStudent,
  updateGrade,
  updateAttendance,
} from "./services/apiService";

const SESSION_ID = "management-session-001";

const navigation = [
  { icon: "▦", label: "Overview" },
  { icon: "👥", label: "Students" },
  { icon: "✓", label: "Attendance Analytics" },
  { icon: "⚠", label: "School Alerts" },
  { icon: "▣", label: "Management Reports" },
  { icon: "✦", label: "AI Assistant" },
];

const stats = [
  {
    label: "Overall Attendance",
    value: "89.4%",
    description: "School-wide average",
    icon: "↗",
    tone: "green",
  },
  {
    label: "Classes Below Target",
    value: "2",
    description: "Review recommended",
    icon: "!",
    tone: "amber",
  },
  {
    label: "Priority Requests",
    value: "4",
    description: "Need management attention",
    icon: "•",
    tone: "red",
  },
  {
    label: "Active Students",
    value: "1,248",
    description: "Across all classes",
    icon: "◉",
    tone: "blue",
  },
];

const attendanceByClass = [
  { className: "Grade 8-A", attendance: 93, status: "Healthy" },
  { className: "Grade 8-B", attendance: 90, status: "Healthy" },
  { className: "Grade 9-A", attendance: 87, status: "Review" },
  { className: "Grade 10-A", attendance: 84, status: "Review" },
];

const alerts = [
  {
    title: "Low attendance trend",
    detail: "Grade 10-A has remained below the target level.",
    type: "warning",
  },
  {
    title: "Urgent parent request",
    detail: "A request has been prepared for management review.",
    type: "danger",
  },
  {
    title: "Attendance report ready",
    detail: "The weekly attendance summary is available.",
    type: "success",
  },
];

export default function App() {
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState(null);

  const [activeNav, setActiveNav] = useState("Overview");
  const [showAssistant, setShowAssistant] = useState(false);

  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState("");

  const [selectedStudent, setSelectedStudent] = useState(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [savingStudent, setSavingStudent] = useState(false);

  const [studentForm, setStudentForm] = useState({
    id: "",
    name: "",
    class: "",
    parentId: "",
  });

  const [gradeForm, setGradeForm] = useState({
    subject: "Mathematics",
    score: "",
    grade: "",
  });

  const [attendanceStatus, setAttendanceStatus] =
    useState("present");

  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        setAuthError(null);

          await mockLogin({
            userId: "mgmt-001",
            role: "management",
            name: "Dr. Kapoor (Principal)",
          });
        

        if (!mounted) return;

        setReady(true);
      } catch (error) {
        console.error(
          "[Management Portal] Initialization failed:",
          error
        );

        if (mounted) {
          setAuthError(
            error?.message ||
              "Unable to sign in to Management Portal."
          );
        }
      }
    }

    initialize();

    return () => {
      mounted = false;
    };
  }, []);

  async function loadStudents() {
    try {
      setStudentsLoading(true);
      setStudentsError("");

      const data = await getStudents();

      setStudents(data?.students || []);
    } catch (error) {
      console.error(
        "[Management Portal] Student loading failed:",
        error
      );

      setStudentsError(
        error?.message ||
          "Unable to load students."
      );
    } finally {
      setStudentsLoading(false);
    }
  }

  function openStudents() {
    setActiveNav("Students");
    setShowAssistant(false);
    setActionMessage("");
    loadStudents();
  }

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
    setShowAssistant(label === "AI Assistant");

    if (label === "Students") {
      loadStudents();
    }
  }

  function resetStudentForm() {
    setStudentForm({
      id: "",
      name: "",
      class: "",
      parentId: "",
    });
  }

  async function handleAddStudent(event) {
    event.preventDefault();

    if (
      !studentForm.id.trim() ||
      !studentForm.name.trim() ||
      !studentForm.class.trim()
    ) {
      setActionMessage(
        "Student ID, name and class are required."
      );
      return;
    }

    try {
      setSavingStudent(true);
      setActionMessage("");

      await addStudent({
        id: studentForm.id.trim(),
        name: studentForm.name.trim(),
        class: studentForm.class.trim(),
        parentId:
          studentForm.parentId.trim() || null,
      });

      setActionMessage(
        "Student added successfully."
      );

      resetStudentForm();
      setShowAddForm(false);

      await loadStudents();
    } catch (error) {
      console.error(
        "[Management Portal] Add student failed:",
        error
      );

      setActionMessage(
        error?.message ||
          "Unable to add student."
      );
    } finally {
      setSavingStudent(false);
    }
  }

  async function handleUpdateStudent() {
    if (!selectedStudent) return;

    try {
      setSavingStudent(true);
      setActionMessage("");

      await updateStudent(
        selectedStudent.id,
        {
          name: selectedStudent.name,
          class: selectedStudent.class,
          parentId:
            selectedStudent.parentId || null,
        }
      );

      setActionMessage(
        "Student details updated successfully."
      );

      await loadStudents();
    } catch (error) {
      console.error(
        "[Management Portal] Student update failed:",
        error
      );

      setActionMessage(
        error?.message ||
          "Unable to update student."
      );
    } finally {
      setSavingStudent(false);
    }
  }

  async function handleUpdateGrade() {
    if (!selectedStudent) {
      setActionMessage(
        "Select a student first."
      );
      return;
    }

    if (
      !gradeForm.subject.trim() ||
      gradeForm.score === "" ||
      !gradeForm.grade.trim()
    ) {
      setActionMessage(
        "Subject, score and grade are required."
      );
      return;
    }

    try {
      setSavingStudent(true);
      setActionMessage("");

      const result = await updateGrade({
        studentId: selectedStudent.id,
        subject: gradeForm.subject.trim(),
        score: Number(gradeForm.score),
        grade: gradeForm.grade.trim(),
      });

      setActionMessage(
        "Grade updated successfully."
      );

      setSelectedStudent((current) =>
        current
          ? {
              ...current,
              grades: result?.grades || current.grades,
            }
          : current
      );

      await loadStudents();
    } catch (error) {
      console.error(
        "[Management Portal] Grade update failed:",
        error
      );

      setActionMessage(
        error?.message ||
          "Unable to update grade."
      );
    } finally {
      setSavingStudent(false);
    }
  }

  async function handleUpdateAttendance() {
    if (!selectedStudent) {
      setActionMessage(
        "Select a student first."
      );
      return;
    }

    try {
      setSavingStudent(true);
      setActionMessage("");

      const today = new Date()
        .toISOString()
        .split("T")[0];

      await updateAttendance({
        studentId: selectedStudent.id,
        date: today,
        status: attendanceStatus,
        className: selectedStudent.class,
      });

      setActionMessage(
        "Attendance updated successfully."
      );

      await loadStudents();
    } catch (error) {
      console.error(
        "[Management Portal] Attendance update failed:",
        error
      );

      setActionMessage(
        error?.message ||
          "Unable to update attendance."
      );
    } finally {
      setSavingStudent(false);
    }
  }

  function renderDashboard() {
    return (
      <>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {stat.label}
                </p>

                <span
                  className={`grid h-9 w-9 place-items-center rounded-xl text-sm font-bold ${
                    stat.tone === "green"
                      ? "bg-emerald-50 text-emerald-600"
                      : stat.tone === "amber"
                      ? "bg-amber-50 text-amber-600"
                      : stat.tone === "red"
                      ? "bg-red-50 text-red-600"
                      : "bg-blue-50 text-blue-600"
                  }`}
                >
                  {stat.icon}
                </span>
              </div>

              <p className="mt-4 text-3xl font-bold tracking-tight">
                {stat.value}
              </p>

              <p
                className={`mt-2 text-xs font-medium ${
                  stat.tone === "green"
                    ? "text-emerald-600"
                    : stat.tone === "amber"
                    ? "text-amber-600"
                    : stat.tone === "red"
                    ? "text-red-600"
                    : "text-blue-600"
                }`}
              >
                {stat.description}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">
                  Attendance by class
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Latest school attendance overview
                </p>
              </div>

              <button
                type="button"
                onClick={openAssistant}
                className="text-sm font-semibold text-blue-600"
              >
                Ask AI
              </button>
            </div>

            <div className="mt-6 space-y-5">
              {attendanceByClass.map((item) => (
                <div key={item.className}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-medium">
                      {item.className}
                    </span>

                    <span
                      className={
                        item.status === "Healthy"
                          ? "font-semibold text-emerald-600"
                          : "font-semibold text-amber-600"
                      }
                    >
                      {item.attendance}% · {item.status}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={
                        item.status === "Healthy"
                          ? "h-full rounded-full bg-emerald-500"
                          : "h-full rounded-full bg-amber-500"
                      }
                      style={{
                        width: `${item.attendance}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-bold">
              School alerts
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Items that may need attention
            </p>

            <div className="mt-5 space-y-4">
              {alerts.map((alert) => (
                <div
                  key={alert.title}
                  className="flex gap-3 rounded-xl border border-slate-100 p-3"
                >
                  <span
                    className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                      alert.type === "success"
                        ? "bg-emerald-500"
                        : alert.type === "danger"
                        ? "bg-red-500"
                        : "bg-amber-500"
                    }`}
                  />

                  <div>
                    <p className="text-sm font-semibold">
                      {alert.title}
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {alert.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={openStudents}
              className="mt-5 w-full rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Manage Students
            </button>
          </article>
        </section>
      </>
    );
  }

  function renderStudents() {
    return (
      <section>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold">
              Student Management
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Add students and update their academic and attendance records.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              resetStudentForm();
              setShowAddForm((current) => !current);
              setActionMessage("");
            }}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {showAddForm ? "Close Form" : "+ Add Student"}
          </button>
        </div>

        {actionMessage && (
          <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">
            {actionMessage}
          </div>
        )}

        {showAddForm && (
          <form
            onSubmit={handleAddStudent}
            className="mb-6 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"
          >
            <h4 className="font-bold">
              Add New Student
            </h4>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Input
                label="Student ID"
                value={studentForm.id}
                onChange={(value) =>
                  setStudentForm({
                    ...studentForm,
                    id: value,
                  })
                }
                placeholder="stu-003"
              />

              <Input
                label="Student Name"
                value={studentForm.name}
                onChange={(value) =>
                  setStudentForm({
                    ...studentForm,
                    name: value,
                  })
                }
                placeholder="Aman Kumar"
              />

              <Input
                label="Class"
                value={studentForm.class}
                onChange={(value) =>
                  setStudentForm({
                    ...studentForm,
                    class: value,
                  })
                }
                placeholder="10-B"
              />

              <Input
                label="Parent ID"
                value={studentForm.parentId}
                onChange={(value) =>
                  setStudentForm({
                    ...studentForm,
                    parentId: value,
                  })
                }
                placeholder="parent-003"
              />
            </div>

            <button
              type="submit"
              disabled={savingStudent}
              className="mt-5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {savingStudent
                ? "Saving..."
                : "Add Student"}
            </button>
          </form>
        )}

        {studentsError && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {studentsError}
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <p className="font-semibold">
                Students ({students.length})
              </p>
            </div>

            {studentsLoading ? (
              <div className="p-6 text-sm text-slate-500">
                Loading students...
              </div>
            ) : students.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No students found.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {students.map((student) => (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudent({
                        ...student,
                      });

                      setGradeForm({
                        subject:
                          student.grades?.[0]?.subject ||
                          "Mathematics",
                        score:
                          student.grades?.[0]?.score ??
                          "",
                        grade:
                          student.grades?.[0]?.grade ||
                          "",
                      });

                      setAttendanceStatus("present");
                      setActionMessage("");
                    }}
                    className={`flex w-full items-center justify-between px-5 py-4 text-left hover:bg-slate-50 ${
                      selectedStudent?.id === student.id
                        ? "bg-blue-50"
                        : ""
                    }`}
                  >
                    <div>
                      <p className="font-semibold">
                        {student.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {student.id} · Class {student.class}
                      </p>
                    </div>

                    <span className="text-xs font-semibold text-blue-600">
                      Manage →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedStudent ? (
            <div className="space-y-5">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h4 className="font-bold">
                  Student Details
                </h4>

                <div className="mt-4 space-y-3">
                  <Input
                    label="Name"
                    value={selectedStudent.name}
                    onChange={(value) =>
                      setSelectedStudent({
                        ...selectedStudent,
                        name: value,
                      })
                    }
                  />

                  <Input
                    label="Class"
                    value={selectedStudent.class}
                    onChange={(value) =>
                      setSelectedStudent({
                        ...selectedStudent,
                        class: value,
                      })
                    }
                  />

                  <Input
                    label="Parent ID"
                    value={
                      selectedStudent.parentId || ""
                    }
                    onChange={(value) =>
                      setSelectedStudent({
                        ...selectedStudent,
                        parentId: value,
                      })
                    }
                  />
                </div>

                <button
                  type="button"
                  onClick={handleUpdateStudent}
                  disabled={savingStudent}
                  className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Save Student Details
                </button>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h4 className="font-bold">
                  Update Grade
                </h4>

                <div className="mt-4 space-y-3">
                  <Input
                    label="Subject"
                    value={gradeForm.subject}
                    onChange={(value) =>
                      setGradeForm({
                        ...gradeForm,
                        subject: value,
                      })
                    }
                  />

                  <Input
                    label="Score"
                    type="number"
                    value={gradeForm.score}
                    onChange={(value) =>
                      setGradeForm({
                        ...gradeForm,
                        score: value,
                      })
                    }
                    placeholder="95"
                  />

                  <Input
                    label="Grade"
                    value={gradeForm.grade}
                    onChange={(value) =>
                      setGradeForm({
                        ...gradeForm,
                        grade: value,
                      })
                    }
                    placeholder="A+"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleUpdateGrade}
                  disabled={savingStudent}
                  className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Save Grade
                </button>

                {selectedStudent.grades?.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {selectedStudent.grades.map(
                      (grade, index) => (
                        <div
                          key={`${grade.subject}-${index}`}
                          className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                        >
                          <span>{grade.subject}</span>
                          <span className="font-semibold">
                            {grade.score} · {grade.grade}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                )}
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h4 className="font-bold">
                  Update Attendance
                </h4>

                <select
                  value={attendanceStatus}
                  onChange={(event) =>
                    setAttendanceStatus(
                      event.target.value
                    )
                  }
                  className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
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

                <button
                  type="button"
                  onClick={handleUpdateAttendance}
                  disabled={savingStudent}
                  className="mt-3 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Save Today's Attendance
                </button>
              </article>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="font-semibold text-slate-700">
                Select a student
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Choose a student from the list to edit details,
                grades, or attendance.
              </p>
            </div>
          )}
        </div>
      </section>
    );
  }

  function renderAssistant() {
    return (
      <section className="h-[calc(100vh-152px)] min-h-[600px]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">
              Management AI Assistant
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Ask about analytics, attendance, reports, or urgent requests.
            </p>
          </div>

          <button
            type="button"
            onClick={goToDashboard}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Back to dashboard
          </button>
        </div>

        <div className="h-[calc(100%-68px)] rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <ChatInterface
            sessionId={SESSION_ID}
            language="en-US"
            persona="Administration Copilot"
          />
        </div>
      </section>
    );
  }

  function renderSimpleSection(title, description) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold">
          {title}
        </h3>

        <p className="mt-2 text-sm text-slate-500">
          {description}
        </p>

        <div className="mt-6 rounded-xl bg-slate-50 p-5">
          <p className="text-sm font-medium text-slate-700">
            This management section is ready for integration.
          </p>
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

      case "Attendance Analytics":
        return renderSimpleSection(
          "Attendance Analytics",
          "Review attendance performance across classes."
        );

      case "School Alerts":
        return renderSimpleSection(
          "School Alerts",
          "Review school-wide alerts and priority issues."
        );

      case "Management Reports":
        return renderSimpleSection(
          "Management Reports",
          "Generate and review management reports."
        );

      case "Overview":
      default:
        return renderDashboard();
    }
  }

  if (authError) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 p-6">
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
      <div className="min-h-screen grid place-items-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-blue-600 text-xl text-white">
            ✦
          </div>

          <p className="text-sm font-medium text-slate-700">
            Loading XYZ AI...
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Preparing your management workspace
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
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-lg font-bold text-white shadow-sm">
              ✦
            </div>

            <div>
              <h1 className="text-sm font-bold tracking-tight">
                XYZ School
              </h1>

              <p className="text-xs text-slate-400">
                Management Portal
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
                      ? "bg-blue-50 text-blue-700"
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

          <div className="mt-auto rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-900">
              Management AI
            </p>

            <p className="mt-1 text-xs leading-5 text-blue-700">
              Ask XYZ AI for analytics, attendance insights,
              reports, or school guidance.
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
            <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
              DK
            </div>

            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">
                Dr. Kapoor
              </p>

              <p className="text-xs text-slate-400">
                Principal
              </p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 p-5 lg:p-8">
          <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-blue-600">
                Management workspace
              </p>

              <h2 className="mt-1 text-2xl font-bold tracking-tight">
                {activeNav === "Overview"
                  ? "Good morning, Dr. Kapoor"
                  : activeNav}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage students, academics, attendance, and school operations.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {activeNav !== "Overview" &&
                !showAssistant && (
                  <button
                    type="button"
                    onClick={goToDashboard}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Dashboard
                  </button>
                )}

              {activeNav !== "Students" &&
                !showAssistant && (
                  <button
                    type="button"
                    onClick={openStudents}
                    className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50"
                  >
                    Manage Students
                  </button>
                )}

              <button
                type="button"
                onClick={openAssistant}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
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

function Input({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">
        {label}
      </span>

      <input
        type={type}
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </label>
  );
}