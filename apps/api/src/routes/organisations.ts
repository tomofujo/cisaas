import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { eq, and, isNull } from 'drizzle-orm';
import { db } from '../db';
import { organisations, users } from '../db/schema';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { extractOrgContext } from '../middleware/org-context';

const updateOrgSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  industry: z.string().max(100).optional(),
  employeeCount: z.number().int().positive().optional(),
  primaryContactEmail: z.string().email().max(255).optional(),
  settings: z.record(z.unknown()).optional(),
});

export default async function organisationRoutes(fastify: FastifyInstance) {
  // ─── GET CURRENT USER'S ORGANISATION ─────────────────
  fastify.get(
    '/api/organisations/current',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const orgRows = await db
          .select()
          .from(organisations)
          .where(
            and(
              eq(organisations.id, request.user.organisationId),
              isNull(organisations.deletedAt),
            ),
          )
          .limit(1);

        if (orgRows.length === 0) {
          return reply.code(404).send({ error: 'Organisation not found' });
        }

        return reply.send({ organisation: orgRows[0] });
      } catch (error) {
        request.log.error(error, 'Error fetching organisation');
        return reply.code(500).send({ error: 'Failed to fetch organisation' });
      }
    },
  );

  // ─── GET ORGANISATION BY ID ──────────────────────────
  fastify.get(
    '/api/organisations/:orgId',
    { preHandler: [authenticate, extractOrgContext] },
    async (
      request: FastifyRequest<{ Params: { orgId: string } }>,
      reply: FastifyReply,
    ) => {
      try {
        const orgRows = await db
          .select()
          .from(organisations)
          .where(
            and(
              eq(organisations.id, request.params.orgId),
              isNull(organisations.deletedAt),
            ),
          )
          .limit(1);

        if (orgRows.length === 0) {
          return reply.code(404).send({ error: 'Organisation not found' });
        }

        return reply.send({ organisation: orgRows[0] });
      } catch (error) {
        request.log.error(error, 'Error fetching organisation');
        return reply.code(500).send({ error: 'Failed to fetch organisation' });
      }
    },
  );

  // ─── UPDATE ORGANISATION ─────────────────────────────
  fastify.patch(
    '/api/organisations/:orgId',
    {
      preHandler: [
        authenticate,
        extractOrgContext,
        requireRole('owner', 'admin', 'manager'),
      ],
    },
    async (
      request: FastifyRequest<{
        Params: { orgId: string };
        Body: z.infer<typeof updateOrgSchema>;
      }>,
      reply: FastifyReply,
    ) => {
      const parsed = updateOrgSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
      }

      try {
        const updateData: Record<string, unknown> = {
          ...parsed.data,
          updatedAt: new Date(),
        };

        const [updated] = await db
          .update(organisations)
          .set(updateData)
          .where(eq(organisations.id, request.params.orgId))
          .returning();

        return reply.send({ organisation: updated });
      } catch (error) {
        request.log.error(error, 'Error updating organisation');
        return reply.code(500).send({ error: 'Failed to update organisation' });
      }
    },
  );

  // ─── LIST ORGANISATION MEMBERS ───────────────────────
  fastify.get(
    '/api/organisations/:orgId/members',
    { preHandler: [authenticate, extractOrgContext] },
    async (
      request: FastifyRequest<{ Params: { orgId: string } }>,
      reply: FastifyReply,
    ) => {
      try {
        const members = await db
          .select({
            id: users.id,
            email: users.email,
            name: users.name,
            role: users.role,
            avatarUrl: users.avatarUrl,
            jobTitle: users.jobTitle,
            department: users.department,
            isActive: users.isActive,
            lastLoginAt: users.lastLoginAt,
            createdAt: users.createdAt,
          })
          .from(users)
          .where(
            and(
              eq(users.organisationId, request.params.orgId),
              isNull(users.deletedAt),
            ),
          );

        return reply.send({ members });
      } catch (error) {
        request.log.error(error, 'Error fetching members');
        return reply.code(500).send({ error: 'Failed to fetch members' });
      }
    },
  );

  // ─── DELETE (SOFT) ORGANISATION ──────────────────────
  fastify.delete(
    '/api/organisations/:orgId',
    {
      preHandler: [authenticate, extractOrgContext, requireRole('owner')],
    },
    async (
      request: FastifyRequest<{ Params: { orgId: string } }>,
      reply: FastifyReply,
    ) => {
      try {
        await db
          .update(organisations)
          .set({ deletedAt: new Date(), updatedAt: new Date() })
          .where(eq(organisations.id, request.params.orgId));

        return reply.send({ message: 'Organisation deleted' });
      } catch (error) {
        request.log.error(error, 'Error deleting organisation');
        return reply.code(500).send({ error: 'Failed to delete organisation' });
      }
    },
  );
}
