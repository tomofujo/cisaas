import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq, and, desc } from 'drizzle-orm';
import { db } from '../db';
import { notifications } from '../db/schema';
import { authenticate } from '../middleware/auth';
import { requirePermission } from '../middleware/rbac';

export default async function notificationRoutes(fastify: FastifyInstance) {
  // ─── LIST USER NOTIFICATIONS ──────────────────────
  fastify.get(
    '/api/notifications',
    {
      preHandler: [authenticate, requirePermission('view_notifications')],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const rows = await db
          .select()
          .from(notifications)
          .where(eq(notifications.userId, request.user.id))
          .orderBy(desc(notifications.createdAt))
          .limit(50);

        const unreadCount = rows.filter((n) => !n.isRead).length;

        return reply.send({
          notifications: rows,
          unreadCount,
        });
      } catch (error) {
        request.log.error(error, 'Error listing notifications');
        return reply.code(500).send({ error: 'Failed to list notifications' });
      }
    },
  );

  // ─── MARK NOTIFICATION AS READ ────────────────────
  fastify.patch(
    '/api/notifications/:id/read',
    {
      preHandler: [authenticate, requirePermission('view_notifications')],
    },
    async (
      request: FastifyRequest<{ Params: { id: string } }>,
      reply: FastifyReply,
    ) => {
      try {
        const { id } = request.params;

        const existing = await db
          .select({ id: notifications.id })
          .from(notifications)
          .where(
            and(
              eq(notifications.id, id),
              eq(notifications.userId, request.user.id),
            ),
          )
          .limit(1);

        if (existing.length === 0) {
          return reply.code(404).send({ error: 'Notification not found' });
        }

        const [updated] = await db
          .update(notifications)
          .set({
            isRead: true,
            readAt: new Date(),
          })
          .where(eq(notifications.id, id))
          .returning();

        return reply.send({ notification: updated });
      } catch (error) {
        request.log.error(error, 'Error marking notification as read');
        return reply.code(500).send({ error: 'Failed to update notification' });
      }
    },
  );

  // ─── MARK ALL NOTIFICATIONS AS READ ───────────────
  fastify.post(
    '/api/notifications/mark-all-read',
    {
      preHandler: [authenticate, requirePermission('view_notifications')],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await db
          .update(notifications)
          .set({
            isRead: true,
            readAt: new Date(),
          })
          .where(
            and(
              eq(notifications.userId, request.user.id),
              eq(notifications.isRead, false),
            ),
          );

        return reply.send({ message: 'All notifications marked as read' });
      } catch (error) {
        request.log.error(error, 'Error marking all notifications as read');
        return reply.code(500).send({ error: 'Failed to update notifications' });
      }
    },
  );
}
