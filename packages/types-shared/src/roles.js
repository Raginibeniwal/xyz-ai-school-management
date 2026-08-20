// Shared role/DTO constants — single source of truth across
// backend-core and all 4 portal frontends. Keep in sync with
// apps/backend-core/src/middleware/auth.js ROLES.
export const ROLES = Object.freeze({
  STUDENT: 'student',
  PARENT: 'parent',
  STAFF: 'staff',
  MANAGEMENT: 'management',
});
