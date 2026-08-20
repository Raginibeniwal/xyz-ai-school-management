// grades.routes.js
// Student grades API.

import { Router } from 'express';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DATA_FILE = path.join(
  __dirname,
  '..',
  'data',
  'students.json'
);

async function readStudents() {
  try {
    const raw = await readFile(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (error) {
    console.error(
      '[grades.routes] Failed to read students.json:',
      error
    );

    throw new AppError(
      'Unable to load student grade data.',
      500,
      'GRADE_DATA_ERROR'
    );
  }
}

router.get('/:studentId', async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const user = req.user;

    if (!studentId) {
      throw new AppError(
        'studentId is required.',
        400,
        'MISSING_STUDENT_ID'
      );
    }

    if (!user) {
      throw new AppError(
        'Authentication required.',
        401,
        'AUTH_REQUIRED'
      );
    }

    // Student can access only their own grades.
    if (
      user.role === 'student' &&
      user.id !== studentId
    ) {
      throw new AppError(
        'You can only access your own grades.',
        403,
        'GRADE_ACCESS_DENIED'
      );
    }

    // Parent can access only their linked child.
    if (
      user.role === 'parent' &&
      user.scopeId !== studentId
    ) {
      throw new AppError(
        'You can only access grades for your linked child.',
        403,
        'GRADE_ACCESS_DENIED'
      );
    }

    const allowedRoles = [
      'student',
      'parent',
      'staff',
      'management',
    ];

    if (!allowedRoles.includes(user.role)) {
      throw new AppError(
        'Your account is not authorized to view grades.',
        403,
        'GRADE_ROLE_DENIED'
      );
    }

    const students = await readStudents();

    const student = students.find(
      (item) => item.id === studentId
    );

    if (!student) {
      throw new AppError(
        'Student record not found.',
        404,
        'STUDENT_NOT_FOUND'
      );
    }

    res.status(200).json({
      studentId: student.id,
      studentName: student.name,
      class: student.class,
      grades: student.grades || [],
    });
  } catch (error) {
    next(error);
  }
});

export default router;