import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq, and, isNull } from 'drizzle-orm';
import { db } from '../db';
import { cisControls, cisSafeguards } from '../db/schema';
import { authenticate } from '../middleware/auth';

export default async function cisRoutes(fastify: FastifyInstance) {
  // ─── LIST ALL CONTROLS WITH SAFEGUARD COUNTS ────────
  fastify.get(
    '/api/cis/controls',
    { preHandler: [authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const controls = await db
          .select()
          .from(cisControls)
          .where(isNull(cisControls.deletedAt))
          .orderBy(cisControls.controlNumber);

        const safeguards = await db
          .select({
            controlId: cisSafeguards.controlId,
            id: cisSafeguards.id,
          })
          .from(cisSafeguards)
          .where(isNull(cisSafeguards.deletedAt));

        const safeguardCountMap = new Map<string, number>();
        for (const s of safeguards) {
          safeguardCountMap.set(
            s.controlId,
            (safeguardCountMap.get(s.controlId) || 0) + 1,
          );
        }

        const result = controls.map((control) => ({
          ...control,
          safeguardCount: safeguardCountMap.get(control.id) || 0,
        }));

        return reply.send({ controls: result });
      } catch (error) {
        request.log.error(error, 'Error listing CIS controls');
        return reply.code(500).send({ error: 'Failed to list controls' });
      }
    },
  );

  // ─── GET SINGLE CONTROL WITH SAFEGUARDS ─────────────
  fastify.get(
    '/api/cis/controls/:controlId',
    { preHandler: [authenticate] },
    async (
      request: FastifyRequest<{ Params: { controlId: string } }>,
      reply: FastifyReply,
    ) => {
      try {
        const { controlId } = request.params;

        const controlRows = await db
          .select()
          .from(cisControls)
          .where(
            and(eq(cisControls.id, controlId), isNull(cisControls.deletedAt)),
          )
          .limit(1);

        if (controlRows.length === 0) {
          return reply.code(404).send({ error: 'Control not found' });
        }

        const safeguards = await db
          .select()
          .from(cisSafeguards)
          .where(
            and(
              eq(cisSafeguards.controlId, controlId),
              isNull(cisSafeguards.deletedAt),
            ),
          )
          .orderBy(cisSafeguards.safeguardNumber);

        return reply.send({
          control: controlRows[0],
          safeguards,
        });
      } catch (error) {
        request.log.error(error, 'Error fetching CIS control');
        return reply.code(500).send({ error: 'Failed to fetch control' });
      }
    },
  );

  // ─── GET SAFEGUARDS FOR A CONTROL ───────────────────
  fastify.get(
    '/api/cis/controls/:controlId/safeguards',
    { preHandler: [authenticate] },
    async (
      request: FastifyRequest<{ Params: { controlId: string } }>,
      reply: FastifyReply,
    ) => {
      try {
        const { controlId } = request.params;

        // Verify control exists
        const controlRows = await db
          .select({ id: cisControls.id })
          .from(cisControls)
          .where(
            and(eq(cisControls.id, controlId), isNull(cisControls.deletedAt)),
          )
          .limit(1);

        if (controlRows.length === 0) {
          return reply.code(404).send({ error: 'Control not found' });
        }

        const safeguards = await db
          .select()
          .from(cisSafeguards)
          .where(
            and(
              eq(cisSafeguards.controlId, controlId),
              isNull(cisSafeguards.deletedAt),
            ),
          )
          .orderBy(cisSafeguards.safeguardNumber);

        return reply.send({ safeguards });
      } catch (error) {
        request.log.error(error, 'Error fetching safeguards for control');
        return reply.code(500).send({ error: 'Failed to fetch safeguards' });
      }
    },
  );

  // ─── LIST ALL SAFEGUARDS (WITH IG FILTER) ───────────
  fastify.get(
    '/api/cis/safeguards',
    { preHandler: [authenticate] },
    async (
      request: FastifyRequest<{ Querystring: { ig?: string } }>,
      reply: FastifyReply,
    ) => {
      try {
        const igParam = (request.query as { ig?: string }).ig;

        let conditions = [isNull(cisSafeguards.deletedAt)];

        if (igParam === '1') {
          conditions.push(eq(cisSafeguards.implementationGroup1, true));
        } else if (igParam === '2') {
          conditions.push(eq(cisSafeguards.implementationGroup2, true));
        } else if (igParam === '3') {
          conditions.push(eq(cisSafeguards.implementationGroup3, true));
        }

        const safeguards = await db
          .select()
          .from(cisSafeguards)
          .where(and(...conditions))
          .orderBy(cisSafeguards.safeguardNumber);

        return reply.send({ safeguards });
      } catch (error) {
        request.log.error(error, 'Error listing safeguards');
        return reply.code(500).send({ error: 'Failed to list safeguards' });
      }
    },
  );

  // ─── GET SINGLE SAFEGUARD ──────────────────────────
  fastify.get(
    '/api/cis/safeguards/:safeguardId',
    { preHandler: [authenticate] },
    async (
      request: FastifyRequest<{ Params: { safeguardId: string } }>,
      reply: FastifyReply,
    ) => {
      try {
        const { safeguardId } = request.params;

        const rows = await db
          .select({
            safeguard: cisSafeguards,
            control: cisControls,
          })
          .from(cisSafeguards)
          .innerJoin(cisControls, eq(cisSafeguards.controlId, cisControls.id))
          .where(
            and(
              eq(cisSafeguards.id, safeguardId),
              isNull(cisSafeguards.deletedAt),
            ),
          )
          .limit(1);

        if (rows.length === 0) {
          return reply.code(404).send({ error: 'Safeguard not found' });
        }

        return reply.send({
          safeguard: rows[0].safeguard,
          control: rows[0].control,
        });
      } catch (error) {
        request.log.error(error, 'Error fetching safeguard');
        return reply.code(500).send({ error: 'Failed to fetch safeguard' });
      }
    },
  );
}
