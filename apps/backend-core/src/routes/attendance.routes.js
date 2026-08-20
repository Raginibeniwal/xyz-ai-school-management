// attendance.routes.js
// Shared attendance API for Student, Parent, Staff and Management portals.

import express from 'express';
import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, '..', 'data', 'attendance.json');

async function readAttendance() {
  const raw = await readFile(DATA_FILE, 'utf-8');
  return JSON.parse(raw);
}

async function writeAttendance(records) {
  await writeFile(
    DATA_FILE,
    JSON.stringify(records, null, 2),
    'utf-8'
  );
}

/*
 * GET /api/attendance/:studentId
 *
 * Returns attendance records for a student.
 *
 * Student:
 *   Can access only their own records.
 *
 * Parent:
 *   Can access only their linked child's records.
 *
 * Staff / Management:
 *   Can access the requested student's records.
 */
router.get('/:studentId', async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required.',
        },
      });
    }

    // Students can only see their own attendance.
    if (user.role === 'student' && user.id !== studentId) {
      return res.status(403).json({
        error: {
          code: 'SCOPE_VIOLATION',
          message: 'You can only access your own attendance.',
        },
      });
    }

    // Parents can only see their linked child's attendance.
    if (user.role === 'parent' && user.scopeId !== studentId) {
      return res.status(403).json({
        error: {
          code: 'SCOPE_VIOLATION',
          message: 'You can only access your linked child\'s attendance.',
        },
      });
    }

    const records = await readAttendance();

    const studentRecords = records.filter(
      (record) => record.studentId === studentId
    );

    return res.json({
      studentId,
      records: studentRecords,
      totalRecords: studentRecords.length,
    });
  } catch (error) {
    next(error);
  }
});

/*
 * POST /api/attendance
 *
 * Staff and Management can mark attendance.
 *
 * Body:
 * {
 *   studentId: "stu-001",
 *   date: "2026-08-20",
 *   status: "present"
 * }
 */
router.post('/', async (req, res, next) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required.',
        },
      });
    }

   if (!['staff', 'management', 'parent'].includes(user.role)) {
  return res.status(403).json({
    error: {
      code: 'ROLE_FORBIDDEN',
      message: 'You are not authorized to update attendance.',
    },
  });
}

    const {
      studentId,
      date,
      status,
      class: studentClass,
    } = req.body;

    if (!studentId || !date || !status) {
      return res.status(400).json({
        error: {
          code: 'INVALID_ATTENDANCE',
          message: 'studentId, date and status are required.',
        },
      });
    }
    

    if (!['present', 'absent', 'late', 'leave'].includes(status)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_STATUS',
          message: 'Invalid attendance status.',
        },
      });
    }

    const records = await readAttendance();

    // Prevent duplicate attendance for the same student/date.
    const existingIndex = records.findIndex(
      (record) =>
        record.studentId === studentId &&
        record.date === date
    );

    const attendanceRecord = {
      id:
        existingIndex >= 0
          ? records[existingIndex].id
          : `att-${Date.now()}`,
      studentId,
      date,
      status,
      markedBy: user.id,
      class: studentClass || null,
    };

    if (existingIndex >= 0) {
      records[existingIndex] = attendanceRecord;
    } else {
      records.push(attendanceRecord);
    }

    await writeAttendance(records);

    return res.status(existingIndex >= 0 ? 200 : 201).json({
      message:
        existingIndex >= 0
          ? 'Attendance updated successfully.'
          : 'Attendance marked successfully.',
      attendance: attendanceRecord,
    });
  } catch (error) {
    next(error);
  }
});

export default router;