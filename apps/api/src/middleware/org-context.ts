import { FastifyRequest, FastifyReply } from 'fastify';
import { eq, and, isNull } from 'drizzle-orm';
import { db } from '../db';
import { organisations, users } from '../db/schema';

declare module 'fastify' {
  interface FastifyRequest {
    organisation: {
      id: string;
      name: string;
      slug: string;
      subscriptionTier: string;
      subscriptionStatus: string;
    };
  }
}

/**
 * Extracts orgId from route params, validates the user belongs to that org,
 * and attaches the organisation context to the request.
 */
export async function extractOrgContext(
  request: FastifyRequest<{ Params: { orgId?: string } }>,
  reply: FastifyReply,
): Promise<void> {
  const { orgId } = request.params;

  if (!orgId) {
    reply.code(400).send({ error: 'Organisation ID is required' });
    return;
  }

  if (!request.user) {
    reply.code(401).send({ error: 'Authentication required' });
    return;
  }

  // Validate UUID format
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(orgId)) {
    reply.code(400).send({ error: 'Invalid organisation ID format' });
    return;
  }

  try {
    // Fetch the organisation
    const orgRows = await db
      .select({
        id: organisations.id,
        name: organisations.name,
        slug: organisations.slug,
        subscriptionTier: organisations.subscriptionTier,
        subscriptionStatus: organisations.subscriptionStatus,
      })
      .from(organisations)
      .where(and(eq(organisations.id, orgId), isNull(organisations.deletedAt)))
      .limit(1);

    if (orgRows.length === 0) {
      reply.code(404).send({ error: 'Organisation not found' });
      return;
    }

    // Check the authenticated user belongs to this organisation
    if (request.user.organisationId !== orgId) {
      // Additional check: verify the user is actually a member
      const memberRows = await db
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            eq(users.id, request.user.id),
            eq(users.organisationId, orgId),
            isNull(users.deletedAt),
          ),
        )
        .limit(1);

      if (memberRows.length === 0) {
        reply.code(403).send({
          error: 'You are not a member of this organisation',
        });
        return;
      }
    }

    request.organisation = orgRows[0];
  } catch (error) {
    request.log.error(error, 'Error extracting org context');
    reply.code(500).send({ error: 'Failed to validate organisation context' });
  }
}
