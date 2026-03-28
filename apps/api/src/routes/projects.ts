import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { eq, and, isNull, desc, asc } from 'drizzle-orm';
import { db } from '../db';
import {
  projects,
  tasks,
  taskComments,
  taskActivityLog,
} from '../db/schema';
import { authenticate } from '../middleware/auth';
import { requirePermission } from '../middleware/rbac';
import { extractOrgContext } from '../middleware/org-context';

const createProjectSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  assessmentId: z.string().uuid().optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  startDate: z.string().datetime().optional(),
  targetCompletionDate: z.string().datetime().optional(),
});

const updateProjectSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  status: z.enum(['planning', 'active', 'on_hold', 'completed', 'cancelled']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  startDate: z.string().datetime().optional(),
  targetCompletionDate: z.string().datetime().optional(),
});

const createTaskSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  safeguardId: z.string().uuid().optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  assigneeId: z.string().uuid().optional(),
  dueDate: z.string().datetime().optional(),
  estimatedHours: z.number().min(0).optional(),
  tags: z.array(z.string()).optional(),
});

const updateTaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().optional(),
  status: z.enum(['backlog', 'todo', 'in_progress', 'in_review', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  estimatedHours: z.number().min(0).nullable().optional(),
  actualHours: z.number().min(0).nullable().optional(),
  tags: z.array(z.string()).optional(),
});

const addCommentSchema = z.object({
  content: z.string().min(1),
});

const reorderTasksSchema = z.object({
  taskIds: z.array(z.string().uuid()).min(1),
  statuses: z.array(z.string()).optional(),
});

export default async function projectRoutes(fastify: FastifyInstance) {
  // ─── LIST PROJECTS ────────────────────────────────
  fastify.get(
    '/api/organisations/:orgId/projects',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_project'),
      ],
    },
    async (
      request: FastifyRequest<{ Params: { orgId: string } }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId } = request.params;

        const rows = await db
          .select()
          .from(projects)
          .where(
            and(
              eq(projects.organisationId, orgId),
              isNull(projects.deletedAt),
            ),
          )
          .orderBy(desc(projects.createdAt));

        // Get task counts per project
        const allTasks = await db
          .select({
            projectId: tasks.projectId,
            status: tasks.status,
          })
          .from(tasks)
          .where(
            and(
              eq(tasks.organisationId, orgId),
              isNull(tasks.deletedAt),
            ),
          );

        const taskCountMap = new Map<string, { total: number; completed: number }>();
        for (const t of allTasks) {
          const counts = taskCountMap.get(t.projectId) || { total: 0, completed: 0 };
          counts.total++;
          if (t.status === 'done') counts.completed++;
          taskCountMap.set(t.projectId, counts);
        }

        const result = rows.map((project) => ({
          ...project,
          taskCounts: taskCountMap.get(project.id) || { total: 0, completed: 0 },
        }));

        return reply.send({ projects: result });
      } catch (error) {
        request.log.error(error, 'Error listing projects');
        return reply.code(500).send({ error: 'Failed to list projects' });
      }
    },
  );

  // ─── CREATE PROJECT ───────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/projects',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('create_project'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string };
        Body: z.infer<typeof createProjectSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = createProjectSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId } = request.params;
        const data = parsed.data;

        const [project] = await db
          .insert(projects)
          .values({
            organisationId: orgId,
            name: data.name,
            description: data.description || null,
            assessmentId: data.assessmentId || null,
            priority: data.priority,
            status: 'planning',
            startDate: data.startDate ? new Date(data.startDate) : null,
            targetCompletionDate: data.targetCompletionDate
              ? new Date(data.targetCompletionDate)
              : null,
            ownerId: request.user.id,
          })
          .returning();

        return reply.code(201).send({ project });
      } catch (error) {
        request.log.error(error, 'Error creating project');
        return reply.code(500).send({ error: 'Failed to create project' });
      }
    },
  );

  // ─── GET PROJECT ──────────────────────────────────
  fastify.get(
    '/api/organisations/:orgId/projects/:projectId',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_project'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; projectId: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId, projectId } = request.params;

        const rows = await db
          .select()
          .from(projects)
          .where(
            and(
              eq(projects.id, projectId),
              eq(projects.organisationId, orgId),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1);

        if (rows.length === 0) {
          return reply.code(404).send({ error: 'Project not found' });
        }

        // Get task summary
        const projectTasks = await db
          .select({
            status: tasks.status,
          })
          .from(tasks)
          .where(
            and(
              eq(tasks.projectId, projectId),
              isNull(tasks.deletedAt),
            ),
          );

        const statusCounts: Record<string, number> = {};
        for (const t of projectTasks) {
          statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
        }

        return reply.send({
          project: rows[0],
          taskSummary: {
            total: projectTasks.length,
            statusCounts,
          },
        });
      } catch (error) {
        request.log.error(error, 'Error fetching project');
        return reply.code(500).send({ error: 'Failed to fetch project' });
      }
    },
  );

  // ─── UPDATE PROJECT ───────────────────────────────
  fastify.patch(
    '/api/organisations/:orgId/projects/:projectId',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('edit_project'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; projectId: string };
        Body: z.infer<typeof updateProjectSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = updateProjectSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId, projectId } = request.params;

        const existing = await db
          .select({ id: projects.id })
          .from(projects)
          .where(
            and(
              eq(projects.id, projectId),
              eq(projects.organisationId, orgId),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1);

        if (existing.length === 0) {
          return reply.code(404).send({ error: 'Project not found' });
        }

        const data = parsed.data;
        const updateData: Record<string, unknown> = { updatedAt: new Date() };

        if (data.name !== undefined) updateData.name = data.name;
        if (data.description !== undefined) updateData.description = data.description;
        if (data.status !== undefined) {
          updateData.status = data.status;
          if (data.status === 'completed') {
            updateData.completedAt = new Date();
          }
        }
        if (data.priority !== undefined) updateData.priority = data.priority;
        if (data.startDate !== undefined) updateData.startDate = new Date(data.startDate);
        if (data.targetCompletionDate !== undefined) {
          updateData.targetCompletionDate = new Date(data.targetCompletionDate);
        }

        const [updated] = await db
          .update(projects)
          .set(updateData)
          .where(eq(projects.id, projectId))
          .returning();

        return reply.send({ project: updated });
      } catch (error) {
        request.log.error(error, 'Error updating project');
        return reply.code(500).send({ error: 'Failed to update project' });
      }
    },
  );

  // ─── LIST TASKS ───────────────────────────────────
  fastify.get(
    '/api/organisations/:orgId/projects/:projectId/tasks',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_task'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; projectId: string };
        Querystring: { status?: string; assigneeId?: string };
      }>,
      reply: FastifyReply,
    ) => {
      try {
        const { orgId, projectId } = request.params;
        const query = request.query as { status?: string; assigneeId?: string };

        // Verify project exists
        const projectRows = await db
          .select({ id: projects.id })
          .from(projects)
          .where(
            and(
              eq(projects.id, projectId),
              eq(projects.organisationId, orgId),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1);

        if (projectRows.length === 0) {
          return reply.code(404).send({ error: 'Project not found' });
        }

        const conditions = [
          eq(tasks.projectId, projectId),
          isNull(tasks.deletedAt),
        ];

        if (query.status) {
          conditions.push(eq(tasks.status, query.status));
        }
        if (query.assigneeId) {
          conditions.push(eq(tasks.assigneeId, query.assigneeId));
        }

        const rows = await db
          .select()
          .from(tasks)
          .where(and(...conditions))
          .orderBy(asc(tasks.createdAt));

        return reply.send({ tasks: rows });
      } catch (error) {
        request.log.error(error, 'Error listing tasks');
        return reply.code(500).send({ error: 'Failed to list tasks' });
      }
    },
  );

  // ─── CREATE TASK ──────────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/projects/:projectId/tasks',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('create_task'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; projectId: string };
        Body: z.infer<typeof createTaskSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = createTaskSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId, projectId } = request.params;

        // Verify project exists
        const projectRows = await db
          .select({ id: projects.id })
          .from(projects)
          .where(
            and(
              eq(projects.id, projectId),
              eq(projects.organisationId, orgId),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1);

        if (projectRows.length === 0) {
          return reply.code(404).send({ error: 'Project not found' });
        }

        const data = parsed.data;

        const [task] = await db
          .insert(tasks)
          .values({
            projectId,
            organisationId: orgId,
            title: data.title,
            description: data.description || null,
            safeguardId: data.safeguardId || null,
            priority: data.priority,
            status: 'backlog',
            assigneeId: data.assigneeId || null,
            reporterId: request.user.id,
            dueDate: data.dueDate ? new Date(data.dueDate) : null,
            estimatedHours: data.estimatedHours
              ? String(data.estimatedHours)
              : null,
            tags: data.tags || [],
          })
          .returning();

        // Log activity
        await db.insert(taskActivityLog).values({
          taskId: task.id,
          userId: request.user.id,
          action: 'created',
          newValue: task.title,
        });

        return reply.code(201).send({ task });
      } catch (error) {
        request.log.error(error, 'Error creating task');
        return reply.code(500).send({ error: 'Failed to create task' });
      }
    },
  );

  // ─── UPDATE TASK ──────────────────────────────────
  fastify.patch(
    '/api/organisations/:orgId/projects/:projectId/tasks/:taskId',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('edit_task'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; projectId: string; taskId: string };
        Body: z.infer<typeof updateTaskSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = updateTaskSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId, projectId, taskId } = request.params;

        const existing = await db
          .select()
          .from(tasks)
          .where(
            and(
              eq(tasks.id, taskId),
              eq(tasks.projectId, projectId),
              eq(tasks.organisationId, orgId),
              isNull(tasks.deletedAt),
            ),
          )
          .limit(1);

        if (existing.length === 0) {
          return reply.code(404).send({ error: 'Task not found' });
        }

        const oldTask = existing[0];
        const data = parsed.data;
        const updateData: Record<string, unknown> = { updatedAt: new Date() };

        if (data.title !== undefined) updateData.title = data.title;
        if (data.description !== undefined) updateData.description = data.description;
        if (data.status !== undefined) {
          updateData.status = data.status;
          if (data.status === 'done') {
            updateData.completedAt = new Date();
          }
        }
        if (data.priority !== undefined) updateData.priority = data.priority;
        if (data.assigneeId !== undefined) updateData.assigneeId = data.assigneeId;
        if (data.dueDate !== undefined) {
          updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
        }
        if (data.estimatedHours !== undefined) {
          updateData.estimatedHours = data.estimatedHours !== null
            ? String(data.estimatedHours)
            : null;
        }
        if (data.actualHours !== undefined) {
          updateData.actualHours = data.actualHours !== null
            ? String(data.actualHours)
            : null;
        }
        if (data.tags !== undefined) updateData.tags = data.tags;

        const [updated] = await db
          .update(tasks)
          .set(updateData)
          .where(eq(tasks.id, taskId))
          .returning();

        // Log status changes
        if (data.status !== undefined && data.status !== oldTask.status) {
          await db.insert(taskActivityLog).values({
            taskId,
            userId: request.user.id,
            action: 'status_changed',
            oldValue: oldTask.status,
            newValue: data.status,
          });
        }

        // Log assignee changes
        if (data.assigneeId !== undefined && data.assigneeId !== oldTask.assigneeId) {
          await db.insert(taskActivityLog).values({
            taskId,
            userId: request.user.id,
            action: 'assignee_changed',
            oldValue: oldTask.assigneeId || 'unassigned',
            newValue: data.assigneeId || 'unassigned',
          });
        }

        return reply.send({ task: updated });
      } catch (error) {
        request.log.error(error, 'Error updating task');
        return reply.code(500).send({ error: 'Failed to update task' });
      }
    },
  );

  // ─── ADD TASK COMMENT ─────────────────────────────
  fastify.post(
    '/api/organisations/:orgId/projects/:projectId/tasks/:taskId/comments',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('view_task'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; projectId: string; taskId: string };
        Body: z.infer<typeof addCommentSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = addCommentSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId, projectId, taskId } = request.params;

        // Verify task exists
        const taskRows = await db
          .select({ id: tasks.id })
          .from(tasks)
          .where(
            and(
              eq(tasks.id, taskId),
              eq(tasks.projectId, projectId),
              eq(tasks.organisationId, orgId),
              isNull(tasks.deletedAt),
            ),
          )
          .limit(1);

        if (taskRows.length === 0) {
          return reply.code(404).send({ error: 'Task not found' });
        }

        const [comment] = await db
          .insert(taskComments)
          .values({
            taskId,
            userId: request.user.id,
            content: parsed.data.content,
          })
          .returning();

        // Log activity
        await db.insert(taskActivityLog).values({
          taskId,
          userId: request.user.id,
          action: 'comment_added',
          newValue: comment.id,
        });

        return reply.code(201).send({ comment });
      } catch (error) {
        request.log.error(error, 'Error adding comment');
        return reply.code(500).send({ error: 'Failed to add comment' });
      }
    },
  );

  // ─── REORDER TASKS ────────────────────────────────
  fastify.patch(
    '/api/organisations/:orgId/projects/:projectId/tasks/reorder',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requirePermission('edit_task'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string; projectId: string };
        Body: z.infer<typeof reorderTasksSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = reorderTasksSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const { orgId, projectId } = request.params;
        const { taskIds, statuses } = parsed.data;

        // Verify project exists
        const projectRows = await db
          .select({ id: projects.id })
          .from(projects)
          .where(
            and(
              eq(projects.id, projectId),
              eq(projects.organisationId, orgId),
              isNull(projects.deletedAt),
            ),
          )
          .limit(1);

        if (projectRows.length === 0) {
          return reply.code(404).send({ error: 'Project not found' });
        }

        // Update each task's status if provided (for drag-and-drop between columns)
        for (let i = 0; i < taskIds.length; i++) {
          const updateData: Record<string, unknown> = { updatedAt: new Date() };
          if (statuses && statuses[i]) {
            updateData.status = statuses[i];
          }

          await db
            .update(tasks)
            .set(updateData)
            .where(
              and(
                eq(tasks.id, taskIds[i]),
                eq(tasks.projectId, projectId),
                eq(tasks.organisationId, orgId),
              ),
            );
        }

        return reply.send({ message: 'Tasks reordered successfully' });
      } catch (error) {
        request.log.error(error, 'Error reordering tasks');
        return reply.code(500).send({ error: 'Failed to reorder tasks' });
      }
    },
  );
}
