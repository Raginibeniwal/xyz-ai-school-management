import express from "express";
import { readFile, writeFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const router = express.Router();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(
  __dirname,
  "..",
  "data",
  "students.json"
);

async function readStudents() {
  const raw = await readFile(DATA_FILE, "utf-8");
  return JSON.parse(raw);
}

async function writeStudents(students) {
  await writeFile(
    DATA_FILE,
    JSON.stringify(students, null, 2),
    "utf-8"
  );
}

/*
 * GET /api/students
 * Management / Staff can view students.
 */
router.get("/", async (req, res, next) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication required.",
        },
      });
    }

    if (!["staff", "management"].includes(user.role)) {
      return res.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: "Only staff or management can access this endpoint.",
        },
      });
    }

    const students = await readStudents();

    res.json({
      students,
      total: students.length,
    });
  } catch (error) {
    next(error);
  }
});

/*
 * POST /api/students
 * Management can add a student.
 */
router.post("/", async (req, res, next) => {
  try {
    const user = req.user;

    if (!user || user.role !== "management") {
      return res.status(403).json({
        error: {
          code: "ROLE_FORBIDDEN",
          message: "Only management can add students.",
        },
      });
    }

    const {
      id,
      name,
      class: studentClass,
      parentId,
    } = req.body;

    if (!id || !name || !studentClass) {
      return res.status(400).json({
        error: {
          code: "INVALID_STUDENT",
          message: "id, name and class are required.",
        },
      });
    }

    const students = await readStudents();

    if (students.some((student) => student.id === id)) {
      return res.status(409).json({
        error: {
          code: "STUDENT_EXISTS",
          message: "A student with this ID already exists.",
        },
      });
    }

    const student = {
      id,
      name,
      class: studentClass,
      parentId: parentId || null,

      attendance: {
        percentage: 0,
        presentDays: 0,
        totalDays: 0,
      },

      grades: [],

      feeStatus: {
        totalDue: 0,
        paid: 0,
        pending: 0,
        nextDueDate: null,
      },
    };

    students.push(student);

    await writeStudents(students);

    res.status(201).json({
      message: "Student added successfully.",
      student,
    });
  } catch (error) {
    next(error);
  }
});

/*
 * PUT /api/students/:studentId
 * Management can edit basic student details.
 */
router.put("/:studentId", async (req, res, next) => {
  try {
    const user = req.user;

    if (!user || user.role !== "management") {
      return res.status(403).json({
        error: {
          code: "ROLE_FORBIDDEN",
          message: "Only management can update students.",
        },
      });
    }

    const { studentId } = req.params;
    const { name, class: studentClass, parentId } = req.body;

    const students = await readStudents();

    const index = students.findIndex(
      (student) => student.id === studentId
    );

    if (index === -1) {
      return res.status(404).json({
        error: {
          code: "STUDENT_NOT_FOUND",
          message: "Student not found.",
        },
      });
    }

    if (name !== undefined) {
      students[index].name = name;
    }

    if (studentClass !== undefined) {
      students[index].class = studentClass;
    }

    if (parentId !== undefined) {
      students[index].parentId = parentId;
    }

    await writeStudents(students);

    res.json({
      message: "Student updated successfully.",
      student: students[index],
    });
  } catch (error) {
    next(error);
  }
});

/*
 * PUT /api/students/:studentId/grades
 * Management can add/update a subject grade.
 */
router.put("/:studentId/grades", async (req, res, next) => {
  try {
    const user = req.user;

    if (!user || user.role !== "management") {
      return res.status(403).json({
        error: {
          code: "ROLE_FORBIDDEN",
          message: "Only management can update grades.",
        },
      });
    }

    const { studentId } = req.params;
    const { subject, score, grade } = req.body;

    if (!subject || score === undefined || !grade) {
      return res.status(400).json({
        error: {
          code: "INVALID_GRADE",
          message: "subject, score and grade are required.",
        },
      });
    }

    const numericScore = Number(score);

    if (
      Number.isNaN(numericScore) ||
      numericScore < 0 ||
      numericScore > 100
    ) {
      return res.status(400).json({
        error: {
          code: "INVALID_SCORE",
          message: "Score must be between 0 and 100.",
        },
      });
    }

    const students = await readStudents();

    const student = students.find(
      (item) => item.id === studentId
    );

    if (!student) {
      return res.status(404).json({
        error: {
          code: "STUDENT_NOT_FOUND",
          message: "Student not found.",
        },
      });
    }

    if (!Array.isArray(student.grades)) {
      student.grades = [];
    }

    const existingIndex = student.grades.findIndex(
      (item) =>
        item.subject.toLowerCase() === subject.toLowerCase()
    );

    const newGrade = {
      subject,
      score: numericScore,
      grade,
    };

    if (existingIndex >= 0) {
      student.grades[existingIndex] = newGrade;
    } else {
      student.grades.push(newGrade);
    }

    await writeStudents(students);

    res.json({
      message: "Grade updated successfully.",
      studentId,
      grades: student.grades,
    });
  } catch (error) {
    next(error);
  }
});

export default router;