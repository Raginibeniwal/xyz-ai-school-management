// auth.js
// Application-layer authentication + Role-Based Access Control (RBAC).
// Every downstream tool/function call re-validates role here — the LLM
// is NEVER trusted to self-report or enforce permissions.

import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-insecure-secret-change-me';

export const ROLES = Object.freeze({
  STUDENT: 'student',
  PARENT: 'parent',
  STAFF: 'staff',
  MANAGEMENT: 'management',
});

/**
 * Verifies the bearer JWT and attaches a minimal, trusted identity object
 * to req.user. Nothing from the request body/query is trusted for identity —
 * only claims signed into the token.
 */
export function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

    if (!token) {
      throw new AppError('Missing authentication token.', 401, 'NO_TOKEN');
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    if (!decoded.sub || !decoded.role || !Object.values(ROLES).includes(decoded.role)) {
      throw new AppError('Malformed or invalid token claims.', 401, 'INVALID_CLAIMS');
    }

    // Minimal trusted identity — nothing else from the token is propagated.
    req.user = {
      id: decoded.sub,
      role: decoded.role,
      scopeId: decoded.scopeId || null, // e.g. studentId for a parent's linked child
      name: decoded.name || 'User',
    };

    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Session expired. Please log in again.', 401, 'TOKEN_EXPIRED'));
    }
    return next(new AppError('Invalid authentication token.', 401, 'INVALID_TOKEN'));
  }
}

/**
 * Route-level guard factory. Usage: router.get('/x', requireRole(ROLES.STAFF), handler)
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Unauthenticated.', 401, 'NO_TOKEN'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Role '${req.user.role}' is not permitted to access this resource.`,
          403,
          'FORBIDDEN_ROLE'
        )
      );
    }
    next();
  };
}

/**
 * FUNCTION-CALL-LEVEL guard — this is the critical layer that prevents
 * prompt injection from escalating privileges. Even if a malicious prompt
 * convinces the LLM to "call" a tool it shouldn't, this function is the
 * ground truth check executed in plain application code, never inside
 * the model's reasoning.
 *
 * @param {object} user - req.user (trusted, from JWT only)
 * @param {string} toolName - name of the function/tool the model wants to call
 * @param {object} toolArgs - arguments the model proposed
 * @throws {AppError} if the call is not authorized
 */
export function authorizeToolCall(user, toolName, toolArgs = {}) {
  const policy = TOOL_PERMISSIONS[toolName];

  if (!policy) {
    throw new AppError(`Unknown tool '${toolName}' rejected by policy.`, 403, 'UNKNOWN_TOOL');
  }

  if (!policy.roles.includes(user.role)) {
    throw new AppError(
      `Tool '${toolName}' is not authorized for role '${user.role}'.`,
      403,
      'TOOL_FORBIDDEN'
    );
  }

  // Data-scoping check: e.g. a parent can only query grades for their OWN
  // linked child (user.scopeId), never an arbitrary studentId supplied
  // by the model/prompt.
  if (policy.scopedField) {
    const requestedId = toolArgs[policy.scopedField];
    if (user.role === ROLES.PARENT && requestedId && requestedId !== user.scopeId) {
      throw new AppError(
        'Access denied: you may only access records linked to your own account.',
        403,
        'SCOPE_VIOLATION'
      );
    }
  }

  return true;
}

// Central declarative policy table — single source of truth for tool RBAC.
export const TOOL_PERMISSIONS = Object.freeze({
  get_attendance: { roles: [ROLES.STUDENT, ROLES.PARENT, ROLES.STAFF, ROLES.MANAGEMENT], scopedField: 'studentId' },
  get_grades: { roles: [ROLES.STUDENT, ROLES.PARENT, ROLES.STAFF, ROLES.MANAGEMENT], scopedField: 'studentId' },
  get_fee_status: { roles: [ROLES.PARENT, ROLES.MANAGEMENT], scopedField: 'studentId' },
  update_staff_schedule: { roles: [ROLES.STAFF, ROLES.MANAGEMENT] },
  get_school_analytics: { roles: [ROLES.MANAGEMENT] },
  escalate_to_human: { roles: [ROLES.STUDENT, ROLES.PARENT, ROLES.STAFF, ROLES.MANAGEMENT] },
});
