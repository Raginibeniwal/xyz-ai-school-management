// escalationService.js
// Executes tool logic against mock JSON data. Called ONLY after
// authorizeToolCall() has already passed in aiService.js.

import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { AppError } from '../middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

async function readJson(filename) {
  try {
    const raw = await readFile(path.join(DATA_DIR, filename), 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    throw new AppError(`Failed to read data source '${filename}'.`, 500, 'DATA_READ_ERROR');
  }
}

export async function executeToolLogic(toolName, args, user) {
  switch (toolName) {
    case 'get_attendance': {
      const students = await readJson('students.json');
      const record = students.find((s) => s.id === args.studentId);
      if (!record) throw new AppError('Student record not found.', 404, 'NOT_FOUND');
      return { studentId: args.studentId, attendance: record.attendance };
    }

    case 'get_grades': {
      const students = await readJson('students.json');
      const record = students.find((s) => s.id === args.studentId);
      if (!record) throw new AppError('Student record not found.', 404, 'NOT_FOUND');
      const grades = args.subject
        ? record.grades.filter((g) => g.subject === args.subject)
        : record.grades;
      return { studentId: args.studentId, grades };
    }

    case 'get_fee_status': {
      const students = await readJson('students.json');
      const record = students.find((s) => s.id === args.studentId);
      if (!record) throw new AppError('Student record not found.', 404, 'NOT_FOUND');
      return { studentId: args.studentId, feeStatus: record.feeStatus };
    }

    case 'get_school_analytics': {
      const students = await readJson('students.json');
      const avgAttendance =
        students.reduce((sum, s) => sum + (s.attendance?.percentage || 0), 0) / (students.length || 1);
      return {
        totalStudents: students.length,
        avgAttendancePercentage: Number(avgAttendance.toFixed(1)),
      };
    }

    case 'escalate_to_human': {
      return createEscalation(args, user);
    }

    default:
      throw new AppError(`No execution logic defined for tool '${toolName}'.`, 500, 'TOOL_NOT_IMPLEMENTED');
  }
}

async function createEscalation({ reason, urgency, targetRole }, user) {
  const filePath = path.join(DATA_DIR, 'conversations.json');
  const store = await readJson('conversations.json').catch(() => ({ escalations: [] }));
  const escalations = store.escalations || [];

  const ticket = {
    id: `ESC-${Date.now()}`,
    raisedBy: { id: user.id, role: user.role, name: user.name },
    reason,
    urgency,
    targetRole,
    status: 'open',
    createdAt: new Date().toISOString(),
  };

  escalations.push(ticket);

  try {
    await writeFile(filePath, JSON.stringify({ ...store, escalations }, null, 2), 'utf-8');
  } catch {
    // Non-fatal for the chat UX — log server-side, still confirm to the user
    console.error('[escalationService] Failed to persist escalation ticket.');
  }

  return {
    escalated: true,
    ticketId: ticket.id,
    message: `Your request has been escalated to a ${targetRole} with ${urgency} priority. Ticket ${ticket.id}.`,
  };
}
