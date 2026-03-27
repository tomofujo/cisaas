import { FastifyRequest, FastifyReply } from 'fastify';

// Role hierarchy and permission matrix
const ROLE_PERMISSIONS: Record<string, Set<string>> = {
  owner: new Set([
    'all',
  ]),
  admin: new Set([
    'all',
  ]),
  manager: new Set([
    'create_assessment',
    'edit_assessment',
    'view_assessment',
    'manage_projects',
    'create_project',
    'edit_project',
    'view_project',
    'create_task',
    'edit_task',
    'view_task',
    'approve_documents',
    'view_documents',
    'edit_documents',
    'create_documents',
    'generate_documents',
    'edit_company_profile',
    'view_dashboard',
    'view_reports',
    'export_reports',
    'manage_users',
    'view_notifications',
    'use_ai',
    'view_audit_log',
  ]),
  analyst: new Set([
    'perform_assessment',
    'view_assessment',
    'edit_assessment',
    'upload_evidence',
    'generate_policies',
    'create_task',
    'edit_task',
    'view_task',
    'view_project',
    'use_ai',
    'view_dashboard',
    'view_documents',
    'create_documents',
    'generate_documents',
    'view_notifications',
    'view_reports',
  ]),
  viewer: new Set([
    'view_dashboard',
    'view_assessment',
    'view_project',
    'view_task',
    'view_documents',
    'view_notifications',
    'view_reports',
  ]),
  auditor: new Set([
    'view_dashboard',
    'view_assessment',
    'review_assessment',
    'lock_assessment',
    'export_reports',
    'view_reports',
    'view_audit_log',
    'view_project',
    'view_task',
    'view_documents',
    'view_notifications',
  ]),
};

export function hasPermission(role: string, permission: string): boolean {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) return false;
  if (permissions.has('all')) return true;
  return permissions.has(permission);
}

/**
 * Returns a preHandler that checks the authenticated user has one of the given roles.
 */
export function requireRole(...roles: string[]) {
  return async function checkRole(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    if (!request.user) {
      reply.code(401).send({ error: 'Authentication required' });
      return;
    }

    if (!roles.includes(request.user.role)) {
      reply.code(403).send({
        error: 'Insufficient permissions',
        requiredRoles: roles,
        currentRole: request.user.role,
      });
      return;
    }
  };
}

/**
 * Returns a preHandler that checks the authenticated user has one of the given permissions.
 */
export function requirePermission(...permissions: string[]) {
  return async function checkPermission(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    if (!request.user) {
      reply.code(401).send({ error: 'Authentication required' });
      return;
    }

    const userHasPermission = permissions.some((perm) =>
      hasPermission(request.user.role, perm),
    );

    if (!userHasPermission) {
      reply.code(403).send({
        error: 'Insufficient permissions',
        requiredPermissions: permissions,
        currentRole: request.user.role,
      });
      return;
    }
  };
}
